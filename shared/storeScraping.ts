// Общая логика поиска по магазинам-поставщикам.
// Используется и Express-сервером (server.ts), и настольным приложением (Tauri),
// где HTTP-запросы выполняются через Rust-бэкенд.

export interface RfShopPackOption {
  id: number;
  sizeLabel: string;
  quantity: number;
  price: number;
  regularPrice: number;
  inStock: boolean;
}

export interface RfShopProductMatch {
  id: number;
  slug: string;
  title: string;
  url: string;
  cas?: string;
  inStock: boolean;
  minPrice: number;
  maxPrice: number;
  tier?: 'top' | 'heart' | 'base' | 'solvent';
  packs: RfShopPackOption[];
}

export interface StoreInputSpec {
  id: string;
  name: string;
  platform?: 'parfclub' | 'ozon' | 'custom';
  baseUrl: string;
  searchTemplate?: string;
}

export interface StoreSearchResult {
  storeId: string;
  storeName: string;
  platform: 'parfclub' | 'ozon' | 'custom';
  status: 'found' | 'not_found' | 'offline';
  searchUrl: string;
  usedQuery: string;
  results: RfShopProductMatch[];
  error?: string;
}

export interface StoreProductDetails {
  url: string;
  title: string;
  cas?: string;
  synonyms?: string[];
  description?: string;
  tier?: 'top' | 'heart' | 'base' | 'solvent';
  origin?: 'natural' | 'synthetic' | 'base' | 'solvent';
  longevityLabel?: string;
  substantivityHours?: number;
  recommendedUse?: string;
  ifraLimitPercent?: number;
  ifraNote?: string;
  manufacturer?: string;
  solubility?: string;
  category?: string;
  packUnit?: 'г' | 'мл';
  packs: RfShopPackOption[];
  inStock: boolean;
  minPrice: number;
  maxPrice: number;
}

export interface FetchedPage {
  status: number;
  ok: boolean;
  text: () => Promise<string>;
}

export interface FetchPageOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
}

export type PageFetcher = (url: string, options?: FetchPageOptions) => Promise<FetchedPage>;

export interface ScrapeContext {
  fetchPage: PageFetcher;
}

export const RF_SHOP_BASE_URL = 'https://parfclub.shop/shop/';
const MAX_UPSTREAM_BODY_BYTES = 2 * 1024 * 1024;

export function normalizeQueryText(input: string): string {
  return (input || '')
    .replace(/\([^)]*%[^)]*\)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function extractCasToken(input: string): string {
  const m = (input || '').match(/\b\d{2,7}-\d{2}-\d\b/);
  return m ? m[0] : '';
}

export function mapNoteTier(noteIds?: unknown): 'top' | 'heart' | 'base' | undefined {
  if (!Array.isArray(noteIds)) return undefined;
  if (noteIds.includes(808)) return 'top';
  if (noteIds.includes(809)) return 'heart';
  if (noteIds.includes(807)) return 'base';
  return undefined;
}

function extractBalancedJsonArray(text: string, arrayStartIdx: number): string | null {
  if (arrayStartIdx < 0 || text[arrayStartIdx] !== '[') return null;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = arrayStartIdx; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '[') {
      depth += 1;
    } else if (ch === ']') {
      depth -= 1;
      if (depth === 0) {
        return text.slice(arrayStartIdx, i + 1);
      }
    }
  }
  return null;
}

export function parseParfclubHtml(html: string): RfShopProductMatch[] {
  const chunkRegex = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/gs;
  const parts: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = chunkRegex.exec(html)) !== null) {
    try {
      parts.push(JSON.parse('"' + match[1] + '"') as string);
    } catch {
      // Skip malformed chunk
    }
  }

  const combined = parts.join('');
  const initialIdx = combined.indexOf('"initial":{');
  if (initialIdx === -1) return [];

  const itemsKeyIdx = combined.indexOf('"items":[', initialIdx);
  if (itemsKeyIdx === -1) return [];

  const arrayStart = itemsKeyIdx + '"items":'.length;
  const rawJson = extractBalancedJsonArray(combined, arrayStart);
  if (!rawJson) return [];

  let parsedItems: unknown;
  try {
    parsedItems = JSON.parse(rawJson);
  } catch {
    return [];
  }

  if (!Array.isArray(parsedItems)) return [];

  const results: RfShopProductMatch[] = [];

  for (const raw of parsedItems) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const id = Number(item.i);
    const slug = typeof item.s === 'string' ? item.s.trim() : '';
    const title = typeof item.t === 'string' ? item.t.trim() : '';
    if (!id || !slug || !title) continue;

    const rawCas = typeof item.cs === 'string' ? item.cs.trim() : undefined;
    const cas = rawCas && rawCas.toLowerCase() !== 'mix' ? rawCas : undefined;

    const packs: RfShopPackOption[] = [];
    if (Array.isArray(item.pk)) {
      for (const pkRow of item.pk) {
        if (!Array.isArray(pkRow) || pkRow.length < 5) continue;
        const packId = Number(pkRow[0]) || 0;
        const sizeLabel = String(pkRow[1] ?? '').trim();
        const quantity = Number(sizeLabel.replace(',', '.'));
        const price = Number(pkRow[2]) || 0;
        const regularPrice = Number(pkRow[3]) || price;
        const inStock = Number(pkRow[4]) === 1;
        if (!sizeLabel || !Number.isFinite(quantity) || quantity <= 0) continue;
        packs.push({
          id: packId,
          sizeLabel,
          quantity,
          price,
          regularPrice,
          inStock,
        });
      }
      packs.sort((a, b) => a.quantity - b.quantity);
    }

    const facets =
      item.f && typeof item.f === 'object' ? (item.f as Record<string, unknown>) : undefined;

    results.push({
      id,
      slug,
      title,
      url: `https://parfclub.shop/product/${slug}/`,
      cas,
      inStock: Number(item.st) === 1 || packs.some((p) => p.inStock),
      minPrice: Number(item.p) || 0,
      maxPrice: Number(item.px) || Number(item.p) || 0,
      tier: mapNoteTier(facets?.notes),
      packs,
    });
  }

  return results;
}

export function isBotChallengeOrBlockedHtml(html: string): boolean {
  const sample = html.slice(0, 12000).toLowerCase();
  return (
    /fabrique|antibot|captcha|just a moment|checking your browser|access denied|доступ ограничен|подтвердите,\s*что\s*вы\s*не\s*бот|enable javascript and cookies to continue/i.test(
      sample
    ) || sample.trim().length < 200
  );
}

export function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractJsonLdProducts(
  html: string,
  baseUrl: string,
  query: string
): RfShopProductMatch[] {
  const results: RfShopProductMatch[] = [];
  const seenUrls = new Set<string>();
  const scriptRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  const queryWords = normalizeQueryText(query)
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  let m: RegExpExecArray | null;
  let seq = 1;
  while ((m = scriptRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(m[1].trim()) as unknown;
      const queue: unknown[] = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (queue.length > 0) {
        const node = queue.shift();
        if (!node || typeof node !== 'object') continue;
        const obj = node as Record<string, unknown>;
        if (Array.isArray(obj['@graph'])) queue.push(...obj['@graph']);
        if (Array.isArray(obj.itemListElement)) queue.push(...obj.itemListElement);
        if (obj.item && typeof obj.item === 'object') queue.push(obj.item);

        const nodeType = String(obj['@type'] || '').toLowerCase();
        if (!nodeType.includes('product')) continue;

        const title = decodeHtmlEntities(String(obj.name || ''));
        if (!title) continue;
        if (queryWords.length > 0 && !queryWords.some((w) => title.toLowerCase().includes(w))) {
          continue;
        }

        let productUrl = String(obj.url || baseUrl);
        if (productUrl && !/^https?:\/\//i.test(productUrl)) {
          try {
            productUrl = new URL(productUrl, baseUrl).toString();
          } catch {
            productUrl = baseUrl;
          }
        }
        if (seenUrls.has(productUrl)) continue;
        seenUrls.add(productUrl);

        let minPrice = 0;
        let inStock = true;
        const offers = obj.offers as
          | Record<string, unknown>
          | Array<Record<string, unknown>>
          | undefined;
        const firstOffer = Array.isArray(offers) ? offers[0] : offers;
        if (firstOffer && typeof firstOffer === 'object') {
          const rawPrice = Number(firstOffer.price ?? firstOffer.lowPrice ?? 0);
          if (Number.isFinite(rawPrice) && rawPrice > 0) minPrice = rawPrice;
          const avail = String(firstOffer.availability || '').toLowerCase();
          if (avail.includes('outofstock')) inStock = false;
        }

        results.push({
          id: 900000 + seq++,
          slug: `ext-${seq}`,
          title,
          url: productUrl,
          inStock,
          minPrice,
          maxPrice: minPrice,
          packs: [],
        });
      }
    } catch {
      // Ignore malformed JSON-LD
    }
  }
  return results.slice(0, 12);
}

export function parseOzonStoreHtml(
  html: string,
  baseUrl: string,
  query: string
): RfShopProductMatch[] {
  const fromLd = extractJsonLdProducts(html, baseUrl, query);
  if (fromLd.length > 0) return fromLd;

  const results: RfShopProductMatch[] = [];
  const seen = new Set<string>();
  const linkRegex = /<a[^>]+href=["'](\/product\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const queryWords = normalizeQueryText(query)
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  let m: RegExpExecArray | null;
  let seq = 1;
  while ((m = linkRegex.exec(html)) !== null && results.length < 10) {
    const relHref = m[1];
    const cleanText = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' '));
    if (!cleanText || cleanText.length < 4) continue;
    if (queryWords.length > 0 && !queryWords.some((w) => cleanText.toLowerCase().includes(w))) {
      continue;
    }
    const fullUrl = `https://www.ozon.ru${relHref.split('?')[0]}`;
    if (seen.has(fullUrl)) continue;
    seen.add(fullUrl);
    results.push({
      id: 800000 + seq++,
      slug: `ozon-${seq}`,
      title: cleanText,
      url: fullUrl,
      inStock: true,
      minPrice: 0,
      maxPrice: 0,
      packs: [],
    });
  }
  return results;
}

export function parseDomaromatovHtml(html: string, baseUrl: string): RfShopProductMatch[] {
  const results: RfShopProductMatch[] = [];
  const seenUrls = new Set<string>();
  const origin = (() => {
    try {
      return new URL(baseUrl).origin;
    } catch {
      return 'https://domaromatov.ru';
    }
  })();

  const itemRegex =
    /<li[^>]*itemtype\s*=\s*["']https?:\/\/schema\.org\/Product["'][^>]*>([\s\S]*?)<\/li>/gi;
  let m: RegExpExecArray | null;
  let seq = 1;
  while ((m = itemRegex.exec(html)) !== null && results.length < 15) {
    const block = m[1];
    const hrefMatch =
      block.match(/<a[^>]+href=["']([^"']+)["'][^>]*>\s*<h5/i) ||
      block.match(/<a[^>]+href=["'](\/[^"'?#]+\/)["']/i);
    const nameMatch = block.match(/itemprop=["']name["'][^>]*>([\s\S]*?)<\/span>/i);
    if (!hrefMatch || !nameMatch) continue;

    const title = decodeHtmlEntities(nameMatch[1].replace(/<[^>]+>/g, ' '));
    if (!title) continue;

    const relUrl = hrefMatch[1].trim();
    const productUrl = /^https?:\/\//i.test(relUrl)
      ? relUrl
      : `${origin}${relUrl.startsWith('/') ? '' : '/'}${relUrl}`;
    if (seenUrls.has(productUrl)) continue;
    seenUrls.add(productUrl);

    const idMatch = block.match(/name=["']product_id["']\s+value=["'](\d+)["']/i);
    const priceMatch = block.match(/itemprop=["']price["']\s+content=["']([0-9.]+)["']/i);
    const descMatch = block.match(/itemprop=["']description["'][^>]*>([\s\S]*?)<\/span>/i);
    const descText = descMatch ? decodeHtmlEntities(descMatch[1].replace(/<[^>]+>/g, ' ')) : '';
    const cas = extractCasToken(descText) || extractCasToken(title) || undefined;
    const minPrice = priceMatch ? Math.round(Number(priceMatch[1]) || 0) : 0;
    const isOutOfStock = /OutOfStock|Нет в наличии/i.test(block);

    results.push({
      id: idMatch ? Number(idMatch[1]) : 700000 + seq++,
      slug: relUrl.replace(/^\/+|\/+$/g, '').split('/').pop() || `dom-${seq}`,
      title,
      url: productUrl,
      cas,
      inStock: !isOutOfStock,
      minPrice,
      maxPrice: minPrice,
      packs: [],
    });
  }
  return results;
}

export function detectStorePlatform(
  url: string,
  explicit?: string
): 'parfclub' | 'ozon' | 'custom' {
  if (explicit === 'parfclub' || explicit === 'ozon' || explicit === 'custom') return explicit;
  const low = (url || '').toLowerCase();
  if (/ozon\.ru\b/.test(low)) return 'ozon';
  if (/parfclub\.shop\b/.test(low)) return 'parfclub';
  return 'custom';
}

export function buildStoreSearchUrl(store: StoreInputSpec, query: string): string {
  const cleanBase = (store.baseUrl || '').trim();
  const template = (store.searchTemplate || '').trim();
  const encoded = encodeURIComponent(query);
  if (template) {
    if (template.includes('{query}')) {
      return template.replace(/\{query\}/g, encoded);
    }
    return template;
  }
  const platform = detectStorePlatform(cleanBase, store.platform);
  const baseNoQuery = cleanBase.split('?')[0].replace(/\/+$/, '');
  if (platform === 'ozon') return `${baseNoQuery}/?text=${encoded}`;
  if (platform === 'parfclub') return `${baseNoQuery}/?s=${encoded}&post_type=product`;
  if (/domaromatov\.ru\b/i.test(cleanBase)) return `${baseNoQuery}/search/?query=${encoded}`;
  return cleanBase;
}

export function htmlToCleanLines(fragment: string): string[] {
  const withBreaks = fragment
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return withBreaks
    .split('\n')
    .map((line) => decodeHtmlEntities(line).trim())
    .filter(Boolean);
}

export function inferNoteTierFromText(
  raw?: string
): 'top' | 'heart' | 'base' | 'solvent' | undefined {
  const s = (raw || '').toLowerCase();
  if (!s) return undefined;
  if (/растворител|solvent/i.test(s)) return 'solvent';
  if (/верхн|top\s*note|\bголовн/i.test(s)) return 'top';
  if (/сердц|сердеч|средн|heart\s*note|middle\s*note/i.test(s)) return 'heart';
  if (/базов|base\s*note|нижн|шлейф/i.test(s)) return 'base';
  return undefined;
}

export function inferOriginFromText(
  raw?: string
): 'natural' | 'synthetic' | 'base' | 'solvent' | undefined {
  const s = (raw || '').toLowerCase();
  if (!s) return undefined;
  if (/растворител|solvent|дпг|dpg|дипропиленгликол/i.test(s)) return 'solvent';
  if (/парфюмерн\w*\s+баз|аккорд|fragrance\s+base|\bбаза\b/i.test(s)) return 'base';
  if (/сдв|синтетич|молекул|synthetic|aroma\s*chemical/i.test(s)) return 'synthetic';
  if (
    /эфирн|абсолют|натуральн|резиноид|смол|экстракт|co2|natural|essential\s*oil|absolute/i.test(s)
  ) {
    return 'natural';
  }
  return undefined;
}

export function extractSubstantivityHoursFromText(raw?: string): number | undefined {
  const m = (raw || '').match(/(\d+(?:[.,]\d+)?)\s*(?:ч(?:ас(?:а|ов)?)?|hours?|hrs?|h\b)/i);
  if (m) {
    const val = Number(m[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0 && val <= 5000) return Math.round(val);
  }
  const dayM = (raw || '').match(/(\d+(?:[.,]\d+)?)\s*(?:дн(?:ей|я)?|сут(?:ок|ки)?|days?)/i);
  if (dayM) {
    const val = Number(dayM[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0 && val <= 180) return Math.round(val * 24);
  }
  return undefined;
}

export function extractIfraFromText(raw?: string): {
  ifraLimitPercent?: number;
  ifraNote?: string;
} {
  const text = (raw || '').trim();
  if (!text) return {};
  if (/не\s*ограничен|no\s*limit|unrestricted/i.test(text)) {
    return { ifraNote: text };
  }
  const pctM = text.match(/(\d+(?:[.,]\d+)?)\s*%/);
  if (pctM) {
    const num = Number(pctM[1].replace(',', '.'));
    if (Number.isFinite(num) && num >= 0 && num <= 100) {
      return { ifraLimitPercent: num, ifraNote: text };
    }
  }
  return { ifraNote: text };
}

export function parsePackLabel(
  label: string
): { quantity: number; sizeLabel: string; unit?: 'г' | 'мл' } | null {
  const clean = decodeHtmlEntities(label);
  const m = clean.match(/(\d+(?:[.,]\d+)?)\s*(мл|ml|г|гр|g)?/i);
  if (!m) return null;
  const qty = Number(m[1].replace(',', '.'));
  if (!Number.isFinite(qty) || qty <= 0) return null;
  const rawUnit = (m[2] || '').toLowerCase();
  const unit: 'г' | 'мл' | undefined =
    rawUnit === 'мл' || rawUnit === 'ml'
      ? 'мл'
      : rawUnit === 'г' || rawUnit === 'гр' || rawUnit === 'g'
        ? 'г'
        : undefined;
  return { quantity: qty, sizeLabel: m[1].replace(',', '.'), unit };
}

export function parseDomaromatovProductPage(html: string, productUrl: string): StoreProductDetails {
  const h1Match =
    html.match(
      /<h1[^>]*>[\s\S]*?<span[^>]*itemprop=["']name["'][^>]*>([\s\S]*?)<\/span>[\s\S]*?<\/h1>/i
    ) || html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const ogTitle = html.match(
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i
  )?.[1];
  const title = decodeHtmlEntities((h1Match?.[1] || ogTitle || '').replace(/<[^>]+>/g, ' '));

  const packs: RfShopPackOption[] = [];
  let detectedPackUnit: 'г' | 'мл' | undefined;
  const skuSectionMatch = html.match(
    /<ul[^>]+class=["'][^"']*skus[^"']*["'][^>]*>([\s\S]*?)<\/ul>/i
  );
  if (skuSectionMatch) {
    const liRegex = /<li[^>]*itemtype=["']https?:\/\/schema\.org\/Offer["'][^>]*>([\s\S]*?)<\/li>/gi;
    let liM: RegExpExecArray | null;
    while ((liM = liRegex.exec(skuSectionMatch[1])) !== null) {
      const liHtml = liM[1];
      const skuId = Number(
        liHtml.match(/name=["']sku_id["'][^>]*value=["'](\d+)["']/i)?.[1] || 0
      );
      const skuName =
        liHtml.match(/<span[^>]*itemprop=["']name["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] || '';
      const priceAttr =
        liHtml.match(/data-price=["']([0-9.]+)["']/i)?.[1] ||
        liHtml.match(/itemprop=["']price["'][^>]*content=["']([0-9.]+)["']/i)?.[1];
      const price = Math.round(Number(priceAttr || 0));
      const inStock = !/OutOfStock/i.test(liHtml);
      const parsedPack = parsePackLabel(skuName);
      if (parsedPack && price > 0) {
        if (parsedPack.unit && !detectedPackUnit) detectedPackUnit = parsedPack.unit;
        packs.push({
          id: skuId || packs.length + 1,
          sizeLabel: parsedPack.sizeLabel,
          quantity: parsedPack.quantity,
          price,
          regularPrice: price,
          inStock,
        });
      }
    }
    packs.sort((a, b) => a.quantity - b.quantity);
  }

  let minPrice = packs.length > 0 ? Math.min(...packs.map((p) => p.price)) : 0;
  let maxPrice = packs.length > 0 ? Math.max(...packs.map((p) => p.price)) : 0;
  if (minPrice === 0) {
    const singlePrice = html.match(/itemprop=["']price["'][^>]*content=["']([0-9.]+)["']/i)?.[1];
    if (singlePrice) {
      minPrice = Math.round(Number(singlePrice) || 0);
      maxPrice = minPrice;
    }
  }
  const inStock =
    packs.length > 0
      ? packs.some((p) => p.inStock)
      : !/OutOfStock|Нет в наличии/i.test(html.slice(0, 40000));

  const descBlockMatch =
    html.match(
      /<div[^>]+id=["']product-description["'][^>]*>([\s\S]*?)<\/div>\s*(?:<\/div>|<!--\s*product features)/i
    ) ||
    html.match(
      /<div[^>]+class=["'][^"']*product-info--wrapper[^"']*["'][^>]*>([\s\S]*?)<\/div>/i
    );
  const lines = descBlockMatch ? htmlToCleanLines(descBlockMatch[1]) : [];

  const catMatch = html.match(/Категории:\s*<\/span>\s*([\s\S]*?)(?:<\/p>|<\/div>)/i);
  const category = catMatch ? decodeHtmlEntities(catMatch[1].replace(/<[^>]+>/g, ' ')) : undefined;

  const featuresMatch = html.match(/<ul[^>]+id=["']product-features["'][^>]*>([\s\S]*?)<\/ul>/i);
  const featuresText = featuresMatch ? htmlToCleanLines(featuresMatch[1]).join(' | ') : '';

  type DescSection =
    | 'none'
    | 'synonyms'
    | 'cas'
    | 'desc'
    | 'use'
    | 'subst'
    | 'solubility'
    | 'ifra'
    | 'extra'
    | 'formulas';
  const parseState: { section: DescSection } = { section: 'none' };
  const synonyms: string[] = [];
  const descParts: string[] = [];
  const useParts: string[] = [];
  const substParts: string[] = [];
  const solubilityParts: string[] = [];
  const ifraParts: string[] = [];
  let cas = '';
  let tier: StoreProductDetails['tier'];

  const handleHeadingLine = (line: string): boolean => {
    const low = line.toLowerCase();
    const afterColon = (re: RegExp) => line.replace(re, '').trim();

    if (/^о товаре$/i.test(line)) return true;
    const inlineTier = inferNoteTierFromText(line);
    if (inlineTier && line.length < 40 && !/описан/i.test(low)) {
      tier = tier || inlineTier;
      if (/нота/i.test(low)) return true;
    }
    if (/^синонимы\s*:?/i.test(low)) {
      parseState.section = 'synonyms';
      const rest = afterColon(/^синонимы\s*:?\s*/i);
      if (rest) synonyms.push(rest);
      return true;
    }
    if (/^(?:номер\s+)?cas\s*:?/i.test(low)) {
      parseState.section = 'cas';
      const rest = afterColon(/^(?:номер\s+)?cas\s*:?\s*/i);
      const tok = extractCasToken(rest);
      if (tok) cas = cas || tok;
      return true;
    }
    if (/^(?:описание|аромат)\s*:?/i.test(low)) {
      parseState.section = 'desc';
      const rest = afterColon(/^(?:описание|аромат)\s*:?\s*/i);
      if (rest) descParts.push(rest);
      return true;
    }
    if (/^(?:уровень\s+ввода|рекомендуемый\s+ввод|дозировка)\s*:?/i.test(low)) {
      parseState.section = 'use';
      const rest = afterColon(/^(?:уровень\s+ввода|рекомендуемый\s+ввод|дозировка)\s*:?\s*/i);
      if (rest) useParts.push(rest);
      return true;
    }
    if (/^(?:субстантивность|стойкость)\s*:?/i.test(low)) {
      parseState.section = 'subst';
      const rest = afterColon(/^(?:субстантивность|стойкость)\s*:?\s*/i);
      if (rest) substParts.push(rest);
      return true;
    }
    if (/^растворимость\s*:?/i.test(low)) {
      parseState.section = 'solubility';
      const rest = afterColon(/^растворимость\s*:?\s*/i);
      if (rest) solubilityParts.push(rest);
      return true;
    }
    if (/ifra/i.test(low) && low.includes(':')) {
      parseState.section = 'ifra';
      const rest = line.split(':').slice(1).join(':').trim();
      if (rest) ifraParts.push(rest);
      return true;
    }
    if (/^дополнительно\s*:?/i.test(low)) {
      parseState.section = 'extra';
      const rest = afterColon(/^дополнительно\s*:?\s*/i);
      if (rest) descParts.push(rest);
      return true;
    }
    if (/^возможная\s+составляющая\s+в\s+формулах|^применение\s+в\s+формулах/i.test(low)) {
      parseState.section = 'formulas';
      return true;
    }
    return false;
  };

  for (const line of lines) {
    if (handleHeadingLine(line)) continue;
    const sec = parseState.section;
    if (sec === 'synonyms') synonyms.push(line);
    else if (sec === 'cas') {
      const tok = extractCasToken(line);
      if (tok) cas = cas || tok;
    } else if (sec === 'desc' || sec === 'extra' || sec === 'none') {
      descParts.push(line);
    } else if (sec === 'use') {
      useParts.push(line);
    } else if (sec === 'subst') {
      substParts.push(line);
    } else if (sec === 'solubility') {
      solubilityParts.push(line);
    } else if (sec === 'ifra') {
      ifraParts.push(line);
    }
  }

  if (!cas) {
    cas = extractCasToken(lines.join(' ')) || extractCasToken(title);
  }
  if (!tier) {
    tier = inferNoteTierFromText(lines.join(' '));
  }
  const longevityLabel = substParts.join(' ').trim() || undefined;
  const substantivityHours = extractSubstantivityHoursFromText(longevityLabel);
  const { ifraLimitPercent, ifraNote } = extractIfraFromText(ifraParts.join(' '));
  const origin =
    inferOriginFromText(category) || inferOriginFromText(featuresText) || inferOriginFromText(title);

  const metaDesc = html.match(
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
  )?.[1];
  const description =
    descParts.join(' ').trim() || (metaDesc ? decodeHtmlEntities(metaDesc) : undefined);

  return {
    url: productUrl,
    title: title || productUrl,
    cas: cas || undefined,
    synonyms: synonyms.length > 0 ? synonyms : undefined,
    description,
    tier,
    origin,
    longevityLabel,
    substantivityHours,
    recommendedUse: useParts.join(' ').trim() || undefined,
    ifraLimitPercent,
    ifraNote,
    solubility: solubilityParts.join(' ').trim() || undefined,
    category,
    packUnit: detectedPackUnit,
    packs,
    inStock,
    minPrice,
    maxPrice,
  };
}

export function parseParfclubProductPage(
  html: string,
  productUrl: string
): StoreProductDetails {
  const chunkRegex = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/gs;
  const chunks: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = chunkRegex.exec(html)) !== null) {
    try {
      chunks.push(JSON.parse('"' + match[1] + '"') as string);
    } catch {
      // skip malformed chunk
    }
  }
  const combined = chunks.join('');

  // Extract JSON-LD blocks both from raw HTML and decoded Next.js chunks
  const ldCandidates: Record<string, unknown>[] = [];
  const rawLdRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = rawLdRegex.exec(html)) !== null) {
    try {
      const obj = JSON.parse(m[1].trim()) as unknown;
      if (obj && typeof obj === 'object') ldCandidates.push(obj as Record<string, unknown>);
    } catch {
      // skip
    }
  }
  // Also search Next.js stream for embedded Product JSON-LD ("@type":"Product")
  let searchFrom = 0;
  while (true) {
    const prodIdx = combined.indexOf('"@type":"Product"', searchFrom);
    if (prodIdx === -1) break;
    const objStart = combined.lastIndexOf('{', prodIdx);
    if (objStart !== -1) {
      // Balance braces
      let depth = 0;
      let inStr = false;
      let esc = false;
      for (let i = objStart; i < combined.length; i++) {
        const ch = combined[i];
        if (inStr) {
          if (esc) esc = false;
          else if (ch === '\\') esc = true;
          else if (ch === '"') inStr = false;
          continue;
        }
        if (ch === '"') inStr = true;
        else if (ch === '{') depth++;
        else if (ch === '}') {
          depth--;
          if (depth === 0) {
            try {
              const parsed = JSON.parse(combined.slice(objStart, i + 1)) as Record<string, unknown>;
              ldCandidates.push(parsed);
            } catch {
              // ignore
            }
            break;
          }
        }
      }
    }
    searchFrom = prodIdx + 16;
  }

  let productObj: Record<string, unknown> | null = null;
  for (const cand of ldCandidates) {
    if (String(cand['@type'] || '').toLowerCase() === 'product') {
      productObj = cand;
      break;
    }
    if (Array.isArray(cand['@graph'])) {
      for (const g of cand['@graph']) {
        if (
          g &&
          typeof g === 'object' &&
          String((g as Record<string, unknown>)['@type'] || '').toLowerCase() === 'product'
        ) {
          productObj = g as Record<string, unknown>;
          break;
        }
      }
    }
    if (productObj) break;
  }

  const h1Title = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const metaDesc = html.match(
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
  )?.[1];
  const ogTitle = html.match(
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i
  )?.[1];

  const title = decodeHtmlEntities(
    String(productObj?.name || ogTitle || h1Title || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s*[-–—]\s*PARFCLUB.*$/i, '')
  );

  let cas = '';
  const ident = productObj?.identifier as Record<string, unknown> | undefined;
  if (ident && String(ident.propertyID || '').toUpperCase() === 'CAS') {
    cas = extractCasToken(String(ident.value || ''));
  }

  const brandObj = productObj?.brand as Record<string, unknown> | undefined;
  let manufacturer =
    brandObj && typeof brandObj.name === 'string' ? brandObj.name.trim() : undefined;
  const category =
    typeof productObj?.category === 'string' ? productObj.category.trim() : undefined;

  let description: string | undefined;
  let longevityLabel: string | undefined;
  let tier: StoreProductDetails['tier'];
  let ifraNote: string | undefined;
  let ifraLimitPercent: number | undefined;
  let recommendedUse: string | undefined;

  const props = Array.isArray(productObj?.additionalProperty)
    ? (productObj?.additionalProperty as Array<Record<string, unknown>>)
    : [];
  for (const prop of props) {
    const pName = String(prop.name || '')
      .trim()
      .toLowerCase();
    const pVal = decodeHtmlEntities(String(prop.value || '').trim());
    if (!pVal) continue;
    if (pName === 'аромат' || pName === 'описание') description = pVal;
    else if (pName === 'производитель') manufacturer = manufacturer || pVal;
    else if (pName === 'cas') cas = cas || extractCasToken(pVal);
    else if (pName.includes('субстантивность') || pName.includes('стойкость'))
      longevityLabel = pVal;
    else if (pName === 'нота') tier = tier || inferNoteTierFromText(pVal);
    else if (pName.includes('ifra')) {
      const parsedIfra = extractIfraFromText(pVal);
      ifraNote = parsedIfra.ifraNote;
      ifraLimitPercent = parsedIfra.ifraLimitPercent;
    } else if (pName.includes('рекомендуемый ввод') || pName.includes('ввод')) {
      recommendedUse = pVal;
    }
  }

  if (!description && metaDesc) {
    description =
      decodeHtmlEntities(metaDesc)
        .replace(/^Купить со склада в Москве\.?\s*/i, '')
        .trim() || undefined;
  }

  const packs: RfShopPackOption[] = [];
  let packUnit: 'г' | 'мл' | undefined;
  const offersRoot = productObj?.offers as Record<string, unknown> | undefined;
  const offerList = Array.isArray(offersRoot?.offers)
    ? (offersRoot.offers as Array<Record<string, unknown>>)
    : offersRoot && typeof offersRoot === 'object'
      ? [offersRoot]
      : [];

  for (const off of offerList) {
    const offName = String(off.name || '');
    const parsedPack = parsePackLabel(offName);
    const price = Math.round(Number(off.price ?? off.lowPrice ?? 0));
    const avail = String(off.availability || '').toLowerCase();
    const offInStock = !avail.includes('outofstock');
    if (parsedPack && price > 0) {
      if (parsedPack.unit && !packUnit) packUnit = parsedPack.unit;
      packs.push({
        id: packs.length + 1,
        sizeLabel: parsedPack.sizeLabel,
        quantity: parsedPack.quantity,
        price,
        regularPrice: price,
        inStock: offInStock,
      });
    }
  }
  packs.sort((a, b) => a.quantity - b.quantity);

  const minPrice =
    packs.length > 0
      ? Math.min(...packs.map((p) => p.price))
      : Math.round(Number(offersRoot?.lowPrice ?? offersRoot?.price ?? 0)) || 0;
  const maxPrice =
    packs.length > 0
      ? Math.max(...packs.map((p) => p.price))
      : Math.round(Number(offersRoot?.highPrice ?? minPrice)) || minPrice;
  const inStock =
    packs.length > 0
      ? packs.some((p) => p.inStock)
      : !String(offersRoot?.availability || '')
          .toLowerCase()
          .includes('outofstock');

  return {
    url: productUrl,
    title: title || productUrl,
    cas: cas || undefined,
    description,
    tier,
    origin: inferOriginFromText(category) || inferOriginFromText(title),
    longevityLabel,
    substantivityHours: extractSubstantivityHoursFromText(longevityLabel),
    recommendedUse,
    ifraLimitPercent,
    ifraNote,
    manufacturer,
    category,
    packUnit,
    packs,
    inStock,
    minPrice,
    maxPrice,
  };
}

export function parseGenericProductPage(
  html: string,
  productUrl: string
): StoreProductDetails {
  const ld = extractJsonLdProducts(html, productUrl, '');
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const ogTitle = html.match(
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i
  )?.[1];
  const metaDesc =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
    html.match(
      /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i
    )?.[1];

  const title = decodeHtmlEntities(
    (ld[0]?.title || ogTitle || h1 || productUrl).replace(/<[^>]+>/g, ' ')
  );
  const description = metaDesc ? decodeHtmlEntities(metaDesc) : undefined;
  const combined = `${title} ${description || ''}`;
  const cas = extractCasToken(combined) || undefined;
  const tier = inferNoteTierFromText(combined);
  const origin = inferOriginFromText(combined);
  const longevityHours = extractSubstantivityHoursFromText(combined);
  const minPrice = ld[0]?.minPrice || 0;

  return {
    url: productUrl,
    title,
    cas,
    description,
    tier,
    origin,
    substantivityHours: longevityHours,
    packs: [],
    inStock: ld[0]?.inStock ?? true,
    minPrice,
    maxPrice: minPrice,
  };
}

async function fetchSearchPage(
  queryTerm: string,
  ctx: ScrapeContext
): Promise<RfShopProductMatch[]> {
  const url = `${RF_SHOP_BASE_URL}?s=${encodeURIComponent(queryTerm)}&post_type=product`;
  const page = await ctx.fetchPage(url, { timeoutMs: 12000 });
  if (!page.ok) {
    throw new Error(`HTTP ${page.status}`);
  }
  const html = (await page.text()).slice(0, MAX_UPSTREAM_BODY_BYTES);
  return parseParfclubHtml(html);
}

export async function searchRfShop(
  rawQuery: string,
  rawCas: string,
  ctx: ScrapeContext
): Promise<{ usedQuery: string; results: RfShopProductMatch[] }> {
  const cleanedQ = normalizeQueryText(rawQuery);
  const cas = extractCasToken(rawCas);
  const candidates: string[] = [];

  if (cleanedQ) candidates.push(cleanedQ);
  if (cas && !candidates.includes(cas)) candidates.push(cas);

  // If multi-word name gives 0 matches, try dropping trailing descriptors (e.g. "(IFF)", "FCF", etc.)
  const withoutParens = cleanedQ.replace(/\([^)]*\)/g, '').replace(/\s{2,}/g, ' ').trim();
  if (withoutParens && !candidates.includes(withoutParens)) {
    candidates.push(withoutParens);
  }
  const words = withoutParens.split(/\s+/).filter((w) => w.length >= 3);
  if (words.length >= 2) {
    const firstTwo = `${words[0]} ${words[1]}`;
    if (!candidates.includes(firstTwo)) candidates.push(firstTwo);
  }
  if (words.length >= 1 && words[0].length >= 4 && !candidates.includes(words[0])) {
    candidates.push(words[0]);
  }

  for (const candidate of candidates) {
    const results = await fetchSearchPage(candidate, ctx);
    if (results.length > 0) {
      return { usedQuery: candidate, results };
    }
  }

  return { usedQuery: cleanedQ || cas, results: [] };
}

export async function searchStore(
  store: StoreInputSpec,
  cleanedQ: string,
  cas: string,
  ctx: ScrapeContext
): Promise<StoreSearchResult> {
  const platform = detectStorePlatform(store.baseUrl, store.platform);
  const queryTerm = cleanedQ || cas;
  const searchUrl = buildStoreSearchUrl(store, queryTerm);

  if (platform === 'parfclub') {
    try {
      const { usedQuery, results } = await searchRfShop(cleanedQ, cas, ctx);
      return {
        storeId: store.id,
        storeName: store.name,
        platform,
        status: results.length > 0 ? 'found' : 'not_found',
        searchUrl,
        usedQuery,
        results,
      };
    } catch {
      return {
        storeId: store.id,
        storeName: store.name,
        platform,
        status: 'offline',
        searchUrl,
        usedQuery: queryTerm,
        results: [],
        error: 'no_connection',
      };
    }
  }

  if (/domaromatov\.ru\b/i.test(store.baseUrl)) {
    const candidates: string[] = [];
    if (cleanedQ) candidates.push(cleanedQ);
    if (cas && !candidates.includes(cas)) candidates.push(cas);
    const withoutParens = cleanedQ.replace(/\([^)]*\)/g, '').replace(/\s{2,}/g, ' ').trim();
    if (withoutParens && !candidates.includes(withoutParens)) candidates.push(withoutParens);
    const words = withoutParens.split(/\s+/).filter((w) => w.length >= 3);
    if (words.length >= 2) {
      const firstTwo = `${words[0]} ${words[1]}`;
      if (!candidates.includes(firstTwo)) candidates.push(firstTwo);
    }
    if (words.length >= 1 && words[0].length >= 4 && !candidates.includes(words[0])) {
      candidates.push(words[0]);
    }

    try {
      let hadValidPage = false;
      for (const candidate of candidates) {
        const candidateUrl = buildStoreSearchUrl(store, candidate);
        const page = await ctx.fetchPage(candidateUrl, { timeoutMs: 5000 });
        if (!page.ok) continue;
        const html = (await page.text()).slice(0, MAX_UPSTREAM_BODY_BYTES);
        if (isBotChallengeOrBlockedHtml(html)) continue;
        hadValidPage = true;
        const parsed = parseDomaromatovHtml(html, store.baseUrl);
        if (parsed.length > 0) {
          return {
            storeId: store.id,
            storeName: store.name,
            platform,
            status: 'found',
            searchUrl: candidateUrl,
            usedQuery: candidate,
            results: parsed,
          };
        }
      }

      if (!hadValidPage) {
        return {
          storeId: store.id,
          storeName: store.name,
          platform,
          status: 'offline',
          searchUrl,
          usedQuery: queryTerm,
          results: [],
          error: 'no_connection',
        };
      }

      return {
        storeId: store.id,
        storeName: store.name,
        platform,
        status: 'not_found',
        searchUrl,
        usedQuery: queryTerm,
        results: [],
      };
    } catch {
      return {
        storeId: store.id,
        storeName: store.name,
        platform,
        status: 'offline',
        searchUrl,
        usedQuery: queryTerm,
        results: [],
        error: 'no_connection',
      };
    }
  }

  try {
    const page = await ctx.fetchPage(searchUrl, { timeoutMs: 3000 });
    if (!page.ok) {
      return {
        storeId: store.id,
        storeName: store.name,
        platform,
        status: 'offline',
        searchUrl,
        usedQuery: queryTerm,
        results: [],
        error: 'no_connection',
      };
    }
    const html = (await page.text()).slice(0, MAX_UPSTREAM_BODY_BYTES);
    if (isBotChallengeOrBlockedHtml(html)) {
      return {
        storeId: store.id,
        storeName: store.name,
        platform,
        status: 'offline',
        searchUrl,
        usedQuery: queryTerm,
        results: [],
        error: 'no_connection',
      };
    }

    const parsed =
      platform === 'ozon'
        ? parseOzonStoreHtml(html, store.baseUrl, queryTerm)
        : /parfclub\.shop/i.test(store.baseUrl)
          ? parseParfclubHtml(html)
          : extractJsonLdProducts(html, store.baseUrl, queryTerm);

    return {
      storeId: store.id,
      storeName: store.name,
      platform,
      status: parsed.length > 0 ? 'found' : 'not_found',
      searchUrl,
      usedQuery: queryTerm,
      results: parsed,
    };
  } catch {
    return {
      storeId: store.id,
      storeName: store.name,
      platform,
      status: 'offline',
      searchUrl,
      usedQuery: queryTerm,
      results: [],
      error: 'no_connection',
    };
  }
}

export async function searchStores(
  stores: StoreInputSpec[],
  rawQuery: string,
  rawCas: string,
  ctx: ScrapeContext
): Promise<StoreSearchResult[]> {
  const cleanedQ = normalizeQueryText(rawQuery);
  const cas = extractCasToken(rawCas);
  return Promise.all(stores.map((store) => searchStore(store, cleanedQ, cas, ctx)));
}

export async function fetchProductDetails(
  productUrl: string,
  ctx: ScrapeContext
): Promise<StoreProductDetails> {
  const page = await ctx.fetchPage(productUrl, { timeoutMs: 5500 });
  if (!page.ok) {
    throw new Error(`HTTP ${page.status}`);
  }
  const html = (await page.text()).slice(0, MAX_UPSTREAM_BODY_BYTES);
  if (isBotChallengeOrBlockedHtml(html)) {
    throw new Error('blocked');
  }
  if (/domaromatov\.ru\b/i.test(productUrl)) {
    return parseDomaromatovProductPage(html, productUrl);
  }
  if (/parfclub\.shop\b/i.test(productUrl)) {
    return parseParfclubProductPage(html, productUrl);
  }
  return parseGenericProductPage(html, productUrl);
}
