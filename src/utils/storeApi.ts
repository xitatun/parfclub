// Клиентская реализация API магазинов для настольной версии (Tauri).
// В браузере используется обычный Express-сервер (server.ts).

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
} from '../../shared/storeScraping';

const MAX_BODY_BYTES = 2 * 1024 * 1024;

const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
};

type TauriFetch = (
  input: string,
  init?: RequestInit & { connectTimeout?: number; maxRedirections?: number }
) => Promise<Response>;

let cachedTauriFetch: TauriFetch | null = null;

async function getTauriFetch(): Promise<TauriFetch> {
  if (!cachedTauriFetch) {
    const mod = await import('@tauri-apps/plugin-http');
    cachedTauriFetch = mod.fetch as TauriFetch;
  }
  return cachedTauriFetch;
}

function abortError(): DOMException {
  return new DOMException('Aborted', 'AbortError');
}

function createContext(signal?: AbortSignal): ScrapeContext {
  return {
    fetchPage: async (url, options): Promise<FetchedPage> => {
      const tauriFetch = await getTauriFetch();
      const timeoutMs = options?.timeoutMs ?? 9000;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const onAbort = () => controller.abort();
      signal?.addEventListener('abort', onAbort);
      try {
        const resp = await tauriFetch(url, {
          method: 'GET',
          headers: BROWSER_HEADERS,
          signal: controller.signal,
          connectTimeout: timeoutMs,
          maxRedirections: 3,
        });
        const raw = await resp.text();
        const text = raw.length > MAX_BODY_BYTES ? raw.slice(0, MAX_BODY_BYTES) : raw;
        return {
          status: resp.status,
          ok: resp.ok,
          text: async () => text,
        };
      } catch (err) {
        if (signal?.aborted || controller.signal.aborted) throw abortError();
        throw err;
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
      }
    },
  };
}

export interface RfShopLocalSearchResponse {
  query: string;
  usedQuery: string;
  results: RfShopProductMatch[];
  error?: string;
}

export async function searchRfShopLocal(
  query: string,
  cas?: string,
  signal?: AbortSignal
): Promise<RfShopLocalSearchResponse> {
  const cleanQ = normalizeQueryText(query);
  const cleanCas = extractCasToken(cas || '');
  if (!cleanQ && !cleanCas) return { query: '', usedQuery: '', results: [] };

  try {
    const { usedQuery, results } = await searchRfShop(cleanQ, cleanCas, createContext(signal));
    return { query: cleanQ || cleanCas, usedQuery, results };
  } catch (err) {
    if (signal?.aborted || (err as Error)?.name === 'AbortError') throw abortError();
    return {
      query: cleanQ || cleanCas,
      usedQuery: cleanQ || cleanCas,
      results: [],
      error: 'upstream_unavailable',
    };
  }
}

export async function searchStoresLocal(
  query: string,
  cas: string | undefined,
  stores: StoreInputSpec[],
  signal?: AbortSignal
): Promise<StoreSearchResult[]> {
  const cleanQ = normalizeQueryText(query);
  const cleanCas = extractCasToken(cas || '');
  if ((!cleanQ && !cleanCas) || stores.length === 0) return [];

  try {
    return await searchStores(stores, cleanQ, cleanCas, createContext(signal));
  } catch (err) {
    if (signal?.aborted || (err as Error)?.name === 'AbortError') throw abortError();
    return [];
  }
}

export async function fetchStoreProductLocal(
  productUrl: string,
  signal?: AbortSignal
): Promise<StoreProductDetails | null> {
  try {
    return await fetchProductDetails(productUrl, createContext(signal));
  } catch (err) {
    if (signal?.aborted || (err as Error)?.name === 'AbortError') throw abortError();
    return null;
  }
}
