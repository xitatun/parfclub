import type { LibraryIngredient, SupplierStore } from '../types/perfume';
import { isTauriRuntime } from './runtime';
import { fetchStoreProductLocal, searchRfShopLocal, searchStoresLocal } from './storeApi';

export const RF_SHOP_BASE_URL = 'https://parfclub.shop/shop/';
export const RF_SHOP_SUPPLIER_NAME = 'Parfclub';

export const DEFAULT_SUPPLIER_STORES: SupplierStore[] = [
  {
    id: 'sup-parfclub',
    name: 'Parfclub',
    platform: 'parfclub',
    baseUrl: 'https://parfclub.shop/shop/',
    searchTemplate: 'https://parfclub.shop/shop/?s={query}&post_type=product',
    notes: 'Специализированный магазин парфюмерного сырья в РФ',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'sup-ozon-dom-aromatov',
    name: 'Дом Ароматов',
    platform: 'custom',
    baseUrl: 'https://domaromatov.ru/',
    searchTemplate: 'https://domaromatov.ru/search/?query={query}',
    notes: 'Прямой сайт поставщика парфюмерного сырья (domaromatov.ru)',
    enabled: true,
    isDefault: false,
  },
  {
    id: 'sup-ozon-smellwell',
    name: 'SmellWell (Ozon)',
    platform: 'ozon',
    baseUrl: 'https://www.ozon.ru/seller/smellwell',
    searchTemplate: 'https://www.ozon.ru/seller/smellwell/?text={query}',
    notes: 'Магазин поставщика на Ozon (отключён по умолчанию)',
    enabled: false,
    isDefault: false,
  },
];

export function detectStorePlatform(url: string): 'parfclub' | 'ozon' | 'custom' {
  const lower = (url || '').trim().toLowerCase();
  if (/ozon\.ru\b/.test(lower)) return 'ozon';
  if (/parfclub\.shop\b/.test(lower)) return 'parfclub';
  return 'custom';
}

export function inferStoreSearchTemplate(baseUrl: string, customTemplate?: string): string {
  const trimmedCustom = (customTemplate || '').trim();
  if (trimmedCustom) return trimmedCustom;

  const cleanBase = (baseUrl || '').trim();
  if (!cleanBase) return '';

  const platform = detectStorePlatform(cleanBase);
  const baseNoQuery = cleanBase.split('?')[0].replace(/\/+$/, '');
  if (platform === 'ozon') {
    return `${baseNoQuery}/?text={query}`;
  }
  if (platform === 'parfclub') {
    return `${baseNoQuery}/?s={query}&post_type=product`;
  }
  if (/domaromatov\.ru\b/i.test(cleanBase)) {
    return `${baseNoQuery}/search/?query={query}`;
  }
  return cleanBase;
}

export function toSafeHttpUrl(raw?: string): string | undefined {
  const trimmed = (raw || '').trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function buildSupplierSearchUrl(
  store: Pick<SupplierStore, 'baseUrl' | 'searchTemplate'>,
  ingredientName: string,
  inciOrCas?: string
): string {
  const safeBase = toSafeHttpUrl(store.baseUrl) || RF_SHOP_BASE_URL;
  const cleaned = normalizeRfSearchQuery(ingredientName);
  const query =
    cleaned ||
    (ingredientName || '').trim() ||
    extractCasNumber(inciOrCas) ||
    (inciOrCas || '').trim();
  if (!query) return safeBase;

  const template = (store.searchTemplate || '').trim() || inferStoreSearchTemplate(safeBase);
  const candidate = template.includes('{query}')
    ? template.replace(/\{query\}/g, encodeURIComponent(query))
    : template || safeBase;
  return toSafeHttpUrl(candidate) || safeBase;
}

export function getDefaultSupplierStore(stores?: SupplierStore[]): SupplierStore {
  const list = stores && stores.length > 0 ? stores : DEFAULT_SUPPLIER_STORES;
  return (
    list.find((s) => s.enabled && s.isDefault) ||
    list.find((s) => s.enabled) ||
    list.find((s) => s.isDefault) ||
    list[0] ||
    DEFAULT_SUPPLIER_STORES[0]
  );
}

export function mergeSavedSupplierStores(saved?: SupplierStore[]): SupplierStore[] {
  if (!Array.isArray(saved) || saved.length === 0) {
    return DEFAULT_SUPPLIER_STORES.map((s) => ({ ...s }));
  }
  return saved.map((s) => ({
    ...s,
    platform: s.platform || detectStorePlatform(s.baseUrl),
    enabled: s.enabled !== false,
  }));
}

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

export interface RfShopSearchResponse {
  query: string;
  usedQuery: string;
  results: RfShopProductMatch[];
  error?: string;
}

export function normalizeRfSearchQuery(ingredientName: string): string {
  const raw = (ingredientName || '').trim();
  // Strip dilution parentheses such as "(10% в этаноле)" or "(50% in IPM)" for cleaner catalog search
  return raw
    .replace(/\([^)]*%[^)]*\)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function extractCasNumber(raw?: string): string {
  const m = (raw || '').match(/\b\d{2,7}-\d{2}-\d\b/);
  return m ? m[0] : '';
}

export function parseDilutionFromName(
  name: string
): { dilutionPercent: number; solventNote?: string } | null {
  const raw = (name || '').trim();
  if (!raw) return null;

  // 1. Parenthesized percentage: "(10% в этаноле)", "(50% in IPM)", "(10% DPG)", "(10%)"
  const parenMatch = raw.match(/\(([^)]*?)(\d+(?:[.,]\d+)?)\s*%([^)]*)\)/i);
  if (parenMatch) {
    const pct = Number(parenMatch[2].replace(',', '.'));
    if (Number.isFinite(pct) && pct > 0 && pct <= 100) {
      const after = parenMatch[3].replace(/^[\s,;:\-]+|[\s,;:\-]+$/g, '').trim();
      return {
        dilutionPercent: pct,
        ...(after ? { solventNote: after } : {}),
      };
    }
  }

  // 2. Inline percentage anywhere in name: "Амброксан 10%", "1-OCTEN-3-OL 10% PG", "Amber Xtreme 10% in DPG"
  const inlineMatch = raw.match(
    /(?:^|[\s(/\-])(\d+(?:[.,]\d+)?)\s*%(?:\s*(?:((?:в|in)\s+[A-Za-zА-Яа-яЁё0-9\-+.]+(?:\s+[A-Za-zА-Яа-яЁё0-9\-+.]+)?)|(DPG|PG|TEC|IPM|BB|EtOH|Ethanol|Dowanol|спирт[еа]?|этанол[еа]?|ДПГ|ТПГ|ИПМ)))?(?=[\s),;/]|$)/i
  );
  if (inlineMatch) {
    const pct = Number(inlineMatch[1].replace(',', '.'));
    if (Number.isFinite(pct) && pct > 0 && pct <= 100) {
      const solvent = (inlineMatch[2] || inlineMatch[3] || '').trim();
      return {
        dilutionPercent: pct,
        ...(solvent ? { solventNote: solvent } : {}),
      };
    }
  }

  return null;
}

function normalizeIngredientMatchKey(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .replace(/\([^)]*\d+(?:[.,]\d+)?\s*%[^)]*\)/gi, ' ')
    .replace(
      /(?:^|[\s(/\-])\d+(?:[.,]\d+)?\s*%(?:\s*(?:(?:в|in)\s+[a-zа-яё0-9\-+.]+|dpg|pg|tec|ipm|bb|etoh|ethanol|dowanol|спирт[еа]?|этанол[еа]?|дпг|тпг|ипм))?/gi,
      ' '
    )
    .replace(/[«»"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findMatchingLibraryIngredient(
  target: { name: string; inciOrCas?: string },
  library?: LibraryIngredient[]
): LibraryIngredient | null {
  if (!library || library.length === 0) return null;
  const targetCas = extractCasNumber(target.inciOrCas || '').toLowerCase();
  const targetRaw = (target.name || '').trim().toLowerCase();
  const targetNorm = normalizeIngredientMatchKey(target.name || '');

  if (!targetCas && !targetRaw && !targetNorm) return null;

  if (targetCas) {
    const byCas = library.find(
      (item) => extractCasNumber(item.inciOrCas || '').toLowerCase() === targetCas
    );
    if (byCas) return byCas;
  }

  for (const item of library) {
    const itemRaw = (item.name || '').trim().toLowerCase();
    if (targetRaw && itemRaw === targetRaw) return item;
    const itemNorm = normalizeIngredientMatchKey(item.name || '');
    if (targetNorm && itemNorm && itemNorm === targetNorm) return item;
  }

  return null;
}

export function isParfclubUrl(url?: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return true;
  return /^https?:\/\/(?:www\.)?parfclub\.shop\//i.test(trimmed);
}

export function buildRfShopSearchUrl(ingredientName: string, inciOrCas?: string): string {
  const cleaned = normalizeRfSearchQuery(ingredientName);
  const query = cleaned || (ingredientName || '').trim() || extractCasNumber(inciOrCas) || (inciOrCas || '').trim();
  if (!query) return RF_SHOP_BASE_URL;
  return `${RF_SHOP_BASE_URL}?s=${encodeURIComponent(query)}&post_type=product`;
}

const clientSearchCache = new Map<string, RfShopSearchResponse>();

export async function searchRfShopProducts(
  query: string,
  cas?: string,
  signal?: AbortSignal
): Promise<RfShopSearchResponse> {
  const cleanQ = normalizeRfSearchQuery(query);
  const cleanCas = extractCasNumber(cas);
  const key = `${cleanQ.toLowerCase()}|${cleanCas.toLowerCase()}`;

  if (!cleanQ && !cleanCas) {
    return { query: '', usedQuery: '', results: [] };
  }

  const cached = clientSearchCache.get(key);
  if (cached) {
    return cached;
  }

  const params = new URLSearchParams();
  if (cleanQ) params.set('q', cleanQ);
  if (cleanCas) params.set('cas', cleanCas);

  try {
    let data: RfShopSearchResponse;
    if (isTauriRuntime()) {
      data = await searchRfShopLocal(cleanQ, cleanCas, signal);
    } else {
      const resp = await fetch(`/api/rf-shop/search?${params.toString()}`, {
        signal,
        headers: { Accept: 'application/json' },
      });
      if (!resp.ok) {
        return { query: cleanQ || cleanCas, usedQuery: cleanQ || cleanCas, results: [], error: `HTTP ${resp.status}` };
      }
      data = (await resp.json()) as RfShopSearchResponse;
    }
    const normalized: RfShopSearchResponse = {
      query: data.query || cleanQ || cleanCas,
      usedQuery: data.usedQuery || cleanQ || cleanCas,
      results: Array.isArray(data.results) ? data.results : [],
      error: data.error,
    };
    if (!normalized.error) {
      if (clientSearchCache.size >= 150) {
        const firstKey = clientSearchCache.keys().next().value;
        if (firstKey !== undefined) clientSearchCache.delete(firstKey);
      }
      clientSearchCache.set(key, normalized);
    }
    return normalized;
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw err;
    }
    return {
      query: cleanQ || cleanCas,
      usedQuery: cleanQ || cleanCas,
      results: [],
      error: 'network_error',
    };
  }
}

export type StoreSearchStatus = 'found' | 'not_found' | 'offline';

export interface MultiStoreSearchEntry {
  storeId: string;
  storeName: string;
  platform: 'parfclub' | 'ozon' | 'custom';
  status: StoreSearchStatus;
  searchUrl: string;
  usedQuery: string;
  results: RfShopProductMatch[];
  error?: string;
}

export async function searchAllSupplierStores(
  query: string,
  cas: string | undefined,
  stores: SupplierStore[],
  signal?: AbortSignal,
  force = false
): Promise<MultiStoreSearchEntry[]> {
  const cleanQ = normalizeRfSearchQuery(query);
  const cleanCas = extractCasNumber(cas);
  const enabledStores = (stores || []).filter((s) => s.enabled !== false);

  if ((!cleanQ && !cleanCas) || enabledStores.length === 0) {
    return [];
  }

  const buildOfflineFallback = (): MultiStoreSearchEntry[] =>
    enabledStores.map((st) => ({
      storeId: st.id,
      storeName: st.name,
      platform: st.platform || detectStorePlatform(st.baseUrl),
      status: 'offline',
      searchUrl: buildSupplierSearchUrl(st, query, cas),
      usedQuery: cleanQ || cleanCas,
      results: [],
      error: 'no_connection',
    }));

  try {
    const storesPayload = enabledStores.map((st) => ({
      id: st.id,
      name: st.name,
      platform: st.platform || detectStorePlatform(st.baseUrl),
      baseUrl: st.baseUrl,
      searchTemplate: st.searchTemplate,
    }));
    let data: { stores?: MultiStoreSearchEntry[] };
    if (isTauriRuntime()) {
      data = {
        stores: await searchStoresLocal(cleanQ || query, cleanCas || cas, storesPayload, signal),
      };
    } else {
      const resp = await fetch('/api/stores/search', {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          query: cleanQ || query,
          cas: cleanCas || cas || '',
          force,
          stores: storesPayload,
        }),
      });
      if (!resp.ok) {
        return buildOfflineFallback();
      }
      data = (await resp.json()) as { stores?: MultiStoreSearchEntry[] };
    }
    if (!Array.isArray(data.stores) || data.stores.length === 0) {
      return buildOfflineFallback();
    }
    return data.stores;
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw err;
    }
    return buildOfflineFallback();
  }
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

const productDetailsClientCache = new Map<string, StoreProductDetails>();

export async function fetchStoreProductDetails(
  productUrl: string,
  signal?: AbortSignal,
  force = false
): Promise<StoreProductDetails | null> {
  const url = toSafeHttpUrl(productUrl);
  if (!url) return null;

  if (!force) {
    const cached = productDetailsClientCache.get(url);
    if (cached) return cached;
  }

  try {
    let data: { ok?: boolean; product?: StoreProductDetails };
    if (isTauriRuntime()) {
      const product = await fetchStoreProductLocal(url, signal);
      data = { ok: Boolean(product), product: product ?? undefined };
    } else {
      const resp = await fetch('/api/stores/product', {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ url, force }),
      });
      if (!resp.ok) return null;
      data = (await resp.json()) as { ok?: boolean; product?: StoreProductDetails };
    }
    if (!data?.ok || !data.product) return null;

    if (productDetailsClientCache.size >= 150) {
      const firstKey = productDetailsClientCache.keys().next().value;
      if (firstKey !== undefined) productDetailsClientCache.delete(firstKey);
    }
    productDetailsClientCache.set(url, data.product);
    return data.product;
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw err;
    }
    return null;
  }
}

export function buildStoreOlfactoryNotes(
  details: Pick<
    StoreProductDetails,
    'description' | 'recommendedUse' | 'manufacturer' | 'solubility' | 'synonyms' | 'ifraNote'
  >
): string {
  const parts: string[] = [];
  if (details.description?.trim()) parts.push(details.description.trim());
  if (details.recommendedUse?.trim()) parts.push(`Рекомендуемый ввод: ${details.recommendedUse.trim()}`);
  if (details.solubility?.trim()) parts.push(`Растворимость: ${details.solubility.trim()}`);
  if (details.manufacturer?.trim()) parts.push(`Производитель: ${details.manufacturer.trim()}`);
  if (details.synonyms && details.synonyms.length > 0) {
    parts.push(`Синонимы: ${details.synonyms.join(', ')}`);
  }
  if (details.ifraNote?.trim() && !details.description?.toLowerCase().includes('ifra')) {
    parts.push(`IFRA: ${details.ifraNote.trim()}`);
  }
  return parts.join('\n').trim();
}

export function pickBestRfShopMatch(
  matches: RfShopProductMatch[],
  name: string,
  cas?: string
): RfShopProductMatch | null {
  if (!matches || matches.length === 0) return null;
  const targetName = normalizeRfSearchQuery(name).toLowerCase();
  const targetCas = extractCasNumber(cas).toLowerCase();

  let best: RfShopProductMatch = matches[0];
  let bestScore = -1;

  for (const item of matches) {
    let score = 0;
    const itemCas = extractCasNumber(item.cas).toLowerCase();
    const itemTitle = item.title.toLowerCase();

    if (targetCas && itemCas && targetCas === itemCas) score += 50;
    if (item.inStock && item.packs.some((p) => p.inStock)) score += 20;
    if (targetName) {
      if (itemTitle === targetName) score += 40;
      else if (itemTitle.includes(targetName)) score += 25;
      else {
        const words = targetName.split(/\s+/).filter((w) => w.length >= 3);
        const matchedWords = words.filter((w) => itemTitle.includes(w)).length;
        score += matchedWords * 8;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return best;
}

export function findMatchingInStockPack(
  packs: RfShopPackOption[],
  quantity: number
): RfShopPackOption | null {
  if (!Number.isFinite(quantity) || quantity <= 0) return null;
  return packs.find((p) => p.inStock && Math.abs(p.quantity - quantity) < 0.001) || null;
}

export function pickPreferredRfPack(
  packs: RfShopPackOption[],
  currentQty?: number
): RfShopPackOption | null {
  const inStockPacks = packs.filter((p) => p.inStock);
  if (inStockPacks.length === 0) return null;

  if (currentQty !== undefined && Number.isFinite(currentQty) && currentQty > 0) {
    const exact = inStockPacks.find((p) => Math.abs(p.quantity - currentQty) < 0.001);
    if (exact) return exact;

    let closest = inStockPacks[0];
    let minDiff = Math.abs(inStockPacks[0].quantity - currentQty);
    for (const pack of inStockPacks) {
      const diff = Math.abs(pack.quantity - currentQty);
      if (diff < minDiff) {
        minDiff = diff;
        closest = pack;
      }
    }
    return closest;
  }

  return inStockPacks[0];
}
