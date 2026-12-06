import express from 'express';
import type { Request, Response } from 'express';
import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import {
  extractCasToken,
  fetchProductDetails,
  normalizeQueryText,
  searchRfShop,
  searchStores,
  type FetchedPage,
  type RfShopProductMatch,
  type ScrapeContext,
  type StoreInputSpec,
  type StoreProductDetails,
  type StoreSearchResult,
} from './shared/storeScraping';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;

interface CacheEntry {
  expiresAt: number;
  usedQuery: string;
  results: RfShopProductMatch[];
}

const searchCache = new Map<string, CacheEntry>();

interface NativeHttpResult {
  status: number;
  ok: boolean;
  headers: Record<string, string | string[] | undefined>;
  text: () => Promise<string>;
}

function nativeHttpRequestOnce(
  targetUrl: string,
  timeoutMs: number,
  maxBytes = 2 * 1024 * 1024
): Promise<NativeHttpResult> {
  return new Promise((resolve, reject) => {
    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      reject(new Error('invalid_url'));
      return;
    }

    const client = parsed.protocol === 'http:' ? http : https;
    const req = client.request(
      parsed,
      {
        method: 'GET',
        family: 4,
        timeout: timeoutMs,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const headers = res.headers;
        if (status >= 300 && status < 400) {
          res.resume();
          resolve({
            status,
            ok: false,
            headers,
            text: async () => '',
          });
          return;
        }

        const encoding = String(headers['content-encoding'] || '').toLowerCase();
        let stream: NodeJS.ReadableStream = res;
        if (encoding.includes('br')) {
          stream = res.pipe(zlib.createBrotliDecompress());
        } else if (encoding.includes('gzip')) {
          stream = res.pipe(zlib.createGunzip());
        } else if (encoding.includes('deflate')) {
          stream = res.pipe(zlib.createInflate());
        }

        const chunks: Buffer[] = [];
        let totalBytes = 0;
        let settled = false;

        const finish = (err?: Error) => {
          if (settled) return;
          settled = true;
          if (err) {
            reject(err);
          } else {
            const body = Buffer.concat(chunks).toString('utf8');
            resolve({
              status,
              ok: status >= 200 && status < 300,
              headers,
              text: async () => body,
            });
          }
        };

        stream.on('data', (chunk: Buffer | string) => {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          totalBytes += buf.byteLength;
          if (totalBytes <= maxBytes) {
            chunks.push(buf);
          } else {
            const excess = totalBytes - maxBytes;
            if (buf.byteLength > excess) {
              chunks.push(buf.subarray(0, buf.byteLength - excess));
            }
            res.destroy();
            finish();
          }
        });
        stream.on('end', () => finish());
        stream.on('error', (err) => finish(err instanceof Error ? err : new Error(String(err))));
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('timeout'));
    });
    req.on('error', (err) => {
      reject(err);
    });
    req.end();
  });
}

const MAX_UPSTREAM_BODY_BYTES = 2 * 1024 * 1024; // 2 MB cap for scraped store pages
const MAX_REDIRECT_HOPS = 3;

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8 private
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24 IETF
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isBlockedIpAddress(rawIp: string): boolean {
  const ip = (rawIp || '').trim().toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  const version = net.isIP(ip);
  if (version === 4) return isBlockedIpv4(ip);
  if (version !== 6) return true;

  if (ip === '::' || ip === '::1') return true;
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice('::ffff:'.length);
    if (net.isIP(mapped) === 4) return isBlockedIpv4(mapped);
    const hexMatch = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const v4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      return isBlockedIpv4(v4);
    }
    return true;
  }
  const firstHextet = parseInt(ip.split(':')[0] || '0', 16);
  if (Number.isNaN(firstHextet)) return true;
  // fc00::/7 (unique local), fe80::/10 (link-local), ff00::/8 (multicast)
  if ((firstHextet & 0xfe00) === 0xfc00) return true;
  if ((firstHextet & 0xffc0) === 0xfe80) return true;
  if ((firstHextet & 0xff00) === 0xff00) return true;
  return false;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL((rawUrl || '').trim());
  } catch {
    throw new Error('invalid_url');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('invalid_url');
  }
  if (parsed.username || parsed.password) {
    throw new Error('invalid_url');
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!hostname) {
    throw new Error('invalid_url');
  }
  if (
    hostname === 'localhost' ||
    hostname === 'metadata' ||
    hostname === 'metadata.google.internal' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.home.arpa')
  ) {
    throw new Error('blocked_host');
  }

  const literalVersion = net.isIP(hostname.replace(/^\[|\]$/g, ''));
  if (literalVersion !== 0) {
    if (isBlockedIpAddress(hostname)) {
      throw new Error('blocked_host');
    }
    return parsed;
  }

  let addresses: Array<{ address: string }>;
  try {
    addresses = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new Error('dns_failed');
  }
  if (!addresses || addresses.length === 0) {
    throw new Error('dns_failed');
  }
  for (const entry of addresses) {
    if (isBlockedIpAddress(entry.address)) {
      throw new Error('blocked_host');
    }
  }
  return parsed;
}

async function readResponseTextWithLimit(
  resp: globalThis.Response,
  maxBytes = MAX_UPSTREAM_BODY_BYTES
): Promise<string> {
  const declaredLength = Number(resp.headers.get('content-length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new Error('response_too_large');
  }
  if (!resp.body) {
    const fallbackText = await resp.text();
    return fallbackText.length > maxBytes ? fallbackText.slice(0, maxBytes) : fallbackText;
  }
  const reader = resp.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        const overflow = totalBytes - maxBytes;
        const allowedLen = value.byteLength - overflow;
        if (allowedLen > 0) {
          chunks.push(value.subarray(0, allowedLen));
        }
        await reader.cancel().catch(() => {});
        break;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(chunks.reduce((acc, c) => acc + c.byteLength, 0));
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(merged);
}

async function fetchSingleUrlWithTimeout(
  targetUrl: string,
  timeoutMs = 9000
): Promise<globalThis.Response> {
  let currentUrl = (await assertSafeExternalUrl(targetUrl)).toString();
  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop++) {
    let resp: NativeHttpResult | null = null;
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        resp = await nativeHttpRequestOnce(currentUrl, timeoutMs, MAX_UPSTREAM_BODY_BYTES);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 350));
        }
      }
    }
    if (!resp) {
      throw lastErr instanceof Error ? lastErr : new Error('network_error');
    }
    if (resp.status >= 300 && resp.status < 400) {
      const rawLoc = resp.headers['location'];
      const location = Array.isArray(rawLoc) ? rawLoc[0] : rawLoc;
      if (!location || hop === MAX_REDIRECT_HOPS) {
        return new Response('', { status: resp.status });
      }
      const resolvedNext = new URL(location, currentUrl).toString();
      currentUrl = (await assertSafeExternalUrl(resolvedNext)).toString();
      continue;
    }
    const body = await resp.text();
    const ctRaw = resp.headers['content-type'];
    const contentType = Array.isArray(ctRaw) ? ctRaw[0] : ctRaw || 'text/html; charset=utf-8';
    return new Response(body, {
      status: resp.status || 200,
      headers: { 'content-type': contentType },
    });
  }
  throw new Error('too_many_redirects');
}

const scrapeContext: ScrapeContext = {
  fetchPage: async (targetUrl, options): Promise<FetchedPage> => {
    const resp = await fetchSingleUrlWithTimeout(targetUrl, options?.timeoutMs ?? 9000);
    return {
      status: resp.status,
      ok: resp.ok,
      text: () => readResponseTextWithLimit(resp),
    };
  },
};

interface MultiStoreCacheEntry {
  expiresAt: number;
  entry: StoreSearchResult;
}

const multiStoreCache = new Map<string, MultiStoreCacheEntry>();

const productDetailsCache = new Map<
  string,
  { expiresAt: number; details: StoreProductDetails }
>();

export interface StartServerOptions {
  port?: number;
  host?: string;
}

export async function startServer(options: StartServerOptions = {}): Promise<http.Server> {
  const port = options.port ?? PORT;
  const host = options.host ?? '0.0.0.0';
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/rf-shop/search', async (req: Request, res: Response) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q : '';
    const rawCas = typeof req.query.cas === 'string' ? req.query.cas : '';
    const cleanedQ = normalizeQueryText(rawQ);
    const cas = extractCasToken(rawCas);

    if (!cleanedQ && !cas) {
      res.json({ query: '', usedQuery: '', results: [] });
      return;
    }

    const cacheKey = `${cleanedQ.toLowerCase()}|${cas.toLowerCase()}`;
    const cached = searchCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({
        query: cleanedQ || cas,
        usedQuery: cached.usedQuery,
        results: cached.results,
        cached: true,
      });
      return;
    }

    try {
      const { usedQuery, results } = await searchRfShop(cleanedQ, cas, scrapeContext);
      if (searchCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = searchCache.keys().next().value;
        if (oldestKey !== undefined) searchCache.delete(oldestKey);
      }
      searchCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        usedQuery,
        results,
      });
      res.json({
        query: cleanedQ || cas,
        usedQuery,
        results,
      });
    } catch {
      res.json({
        query: cleanedQ || cas,
        usedQuery: cleanedQ || cas,
        results: [],
        error: 'upstream_unavailable',
      });
    }
  });

  app.post('/api/stores/search', async (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      query?: unknown;
      cas?: unknown;
      stores?: unknown;
      force?: unknown;
    };
    const rawQ = typeof body.query === 'string' ? body.query : '';
    const rawCas = typeof body.cas === 'string' ? body.cas : '';
    const force = Boolean(body.force);
    const cleanedQ = normalizeQueryText(rawQ);
    const cas = extractCasToken(rawCas);

    const rawStores = Array.isArray(body.stores) ? body.stores : [];
    const stores: StoreInputSpec[] = rawStores
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
      .map((s): StoreInputSpec => {
        const rawPlatform = s.platform;
        const platform: StoreInputSpec['platform'] =
          rawPlatform === 'parfclub' || rawPlatform === 'ozon' || rawPlatform === 'custom'
            ? rawPlatform
            : undefined;
        return {
          id: String(s.id || ''),
          name: String(s.name || ''),
          platform,
          baseUrl: String(s.baseUrl || ''),
          searchTemplate: typeof s.searchTemplate === 'string' ? s.searchTemplate : undefined,
        };
      })
      .filter((s) => Boolean(s.id && s.name && s.baseUrl))
      .slice(0, 12);

    if ((!cleanedQ && !cas) || stores.length === 0) {
      res.json({ query: cleanedQ || cas, stores: [] });
      return;
    }

    const results = await Promise.all(
      stores.map(async (store) => {
        const cacheKey = `${store.id}|${store.baseUrl}|${cleanedQ.toLowerCase()}|${cas.toLowerCase()}`;
        const cached = !force ? multiStoreCache.get(cacheKey) : undefined;
        if (cached && cached.expiresAt > Date.now()) {
          return cached.entry;
        }
        const [entry] = await searchStores([store], cleanedQ, cas, scrapeContext);
        if (multiStoreCache.size >= MAX_CACHE_ENTRIES * 2) {
          const oldestKey = multiStoreCache.keys().next().value;
          if (oldestKey !== undefined) multiStoreCache.delete(oldestKey);
        }
        multiStoreCache.set(cacheKey, {
          expiresAt: Date.now() + (entry.status === 'offline' ? 60_000 : CACHE_TTL_MS),
          entry,
        });
        return entry;
      })
    );

    res.json({
      query: cleanedQ || cas,
      stores: results,
    });
  });

  app.post('/api/stores/product', async (req: Request, res: Response) => {
    const body = (req.body || {}) as { url?: unknown; force?: unknown };
    const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
    const force = Boolean(body.force);

    let safeUrl: string;
    try {
      safeUrl = (await assertSafeExternalUrl(rawUrl)).toString();
    } catch {
      res.status(400).json({ ok: false, error: 'invalid_url' });
      return;
    }

    const cached = !force ? productDetailsCache.get(safeUrl) : undefined;
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ ok: true, product: cached.details });
      return;
    }

    try {
      const details = await fetchProductDetails(safeUrl, scrapeContext);
      if (productDetailsCache.size >= MAX_CACHE_ENTRIES) {
        const oldest = productDetailsCache.keys().next().value;
        if (oldest !== undefined) productDetailsCache.delete(oldest);
      }
      productDetailsCache.set(safeUrl, {
        expiresAt: Date.now() + 15 * 60 * 1000,
        details,
      });
      res.json({ ok: true, product: details });
    } catch {
      res.json({ ok: false, error: 'upstream_unavailable' });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV === 'production') {
    const distDir = process.env.DIST_DIR
      ? path.resolve(process.env.DIST_DIR)
      : path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  return new Promise<http.Server>((resolve, reject) => {
    const onError = (err: Error) => reject(err);
    httpServer.once('error', onError);
    httpServer.listen(port, host, () => {
      httpServer.off('error', onError);
      const address = httpServer.address();
      const actualPort = address && typeof address === 'object' ? address.port : port;
      console.log(`Server listening on http://${host}:${actualPort}`);
      resolve(httpServer);
    });
  });
}

const isDirectRun = (() => {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return path.resolve(entry) === __filename;
  } catch {
    return false;
  }
})();

if (isDirectRun) {
  void startServer();
}
