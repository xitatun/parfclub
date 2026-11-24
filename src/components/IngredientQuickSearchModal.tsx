import {
  Activity,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Flame,
  FlaskConical,
  Loader2,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Store,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FAMILY_HEX_MAP,
  formatUnit,
  getCurrencySymbol,
  getIngredientOriginLabel,
  getIngredientStatusLabel,
  getNoteTierLabel,
  getOlfactoryFamilyLabel,
} from '../data/constants';
import {
  FRATERWORKS_REFERENCE_MATERIALS,
  FraterworksMaterialPassport,
  getLocalizedFacetName,
  getLocalizedVolatilityLabel,
  getMaterialScentPassport,
  inferMaterialOlfactoryFamily,
} from '../data/fraterworksProfiles';
import { tr } from '../data/i18n';
import { resolveIfraStandard } from '../data/ifraStandards';
import type {
  AppCurrency,
  AppLanguage,
  Ingredient,
  LibraryIngredient,
  MeasurementUnit,
  PerfumeProject,
  SupplierStore,
} from '../types/perfume';
import { formatCurrencyDecimal } from '../utils/calculations';
import {
  buildStoreOlfactoryNotes,
  DEFAULT_SUPPLIER_STORES,
  extractCasNumber,
  fetchStoreProductDetails,
  parseDilutionFromName,
  pickBestRfShopMatch,
  pickPreferredRfPack,
  searchAllSupplierStores,
  toSafeHttpUrl,
} from '../utils/shopLinks';
import type {
  MultiStoreSearchEntry,
  RfShopProductMatch,
  StoreProductDetails,
} from '../utils/shopLinks';
import { generateId, todayIsoDate } from '../utils/storage';
import { UnifiedSelect } from './UnifiedSelect';

interface IngredientQuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  ingredients: Ingredient[];
  library?: LibraryIngredient[];
  projects: PerfumeProject[];
  selectedProjectId: string | null;
  language: AppLanguage;
  currency: AppCurrency;
  supplierStores?: SupplierStore[];
  onSelectOpenInCatalog: (ingredient: Ingredient) => void;
  onAddToProjectFormula: (
    ingredient: Ingredient,
    projectId: string,
    weightGrams: number
  ) => void;
  onAddMaterialToCatalog?: (ingredient: Ingredient) => void;
  onUpdateStudioIngredient?: (ingredient: Ingredient) => void;
}

type QuickSourceFilter = 'all' | 'in_stock' | 'studio' | 'fraterworks' | 'library' | 'stores';

interface UnifiedSearchMaterial {
  uid: string;
  source: 'studio' | 'fraterworks' | 'library' | 'store';
  name: string;
  inciOrCas?: string;
  passport: FraterworksMaterialPassport;
  studioIngredient?: Ingredient;
  libraryItem?: LibraryIngredient;
  storeMeta?: {
    storeId: string;
    storeName: string;
    platform: 'parfclub' | 'ozon' | 'custom';
    product: RfShopProductMatch;
    details?: StoreProductDetails;
  };
}

export function IngredientQuickSearchModal({
  open,
  onClose,
  ingredients,
  library = [],
  projects,
  selectedProjectId,
  language,
  currency,
  supplierStores = DEFAULT_SUPPLIER_STORES,
  onSelectOpenInCatalog,
  onAddToProjectFormula,
  onAddMaterialToCatalog,
  onUpdateStudioIngredient,
}: IngredientQuickSearchModalProps) {
  const gUnit = language === 'ru' ? 'г' : 'g';
  const currencySymbol = getCurrencySymbol(currency);

  const enabledStores = useMemo(
    () => (supplierStores || DEFAULT_SUPPLIER_STORES).filter((s) => s.enabled !== false),
    [supplierStores]
  );

  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<QuickSourceFilter>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [targetProjectId, setTargetProjectId] = useState<string>(
    selectedProjectId || projects[0]?.id || ''
  );
  const [addWeight, setAddWeight] = useState('0.50');
  const [copiedName, setCopiedName] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Multi-store search state for Quick Search
  const [storeSearchEntries, setStoreSearchEntries] = useState<MultiStoreSearchEntry[]>([]);
  const [storeSearchLoading, setStoreSearchLoading] = useState(false);
  const [storeDetailsByUrl, setStoreDetailsByUrl] = useState<Record<string, StoreProductDetails>>({});
  const [loadingDetailUrl, setLoadingDetailUrl] = useState<string | null>(null);

  // On-demand store lookup for a selected studio/library item that lacks description
  const [itemStoreMatches, setItemStoreMatches] = useState<MultiStoreSearchEntry[]>([]);
  const [itemStoreLoading, setItemStoreLoading] = useState(false);
  const [enrichedItemFeedback, setEnrichedItemFeedback] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!justOpened) return;

    setQuery('');
    setSourceFilter('all');
    setActiveIndex(0);
    setTargetProjectId(selectedProjectId || projects[0]?.id || '');
    setAddWeight('0.50');
    setCopiedName(false);
    setAddedFeedback(false);
    setStoreSearchEntries([]);
    setStoreSearchLoading(false);
    setItemStoreMatches([]);
    setItemStoreLoading(false);
    setEnrichedItemFeedback(null);
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, selectedProjectId, projects]);

  useEffect(() => {
    if (!open) return;
    if (!targetProjectId || !projects.some((p) => p.id === targetProjectId)) {
      setTargetProjectId(selectedProjectId || projects[0]?.id || '');
    }
  }, [open, selectedProjectId, projects, targetProjectId]);

  // Debounced live search across enabled database stores whenever user types >= 2 chars
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2 || enabledStores.length === 0) {
      setStoreSearchEntries([]);
      setStoreSearchLoading(false);
      return;
    }

    const controller = new AbortController();
    setStoreSearchEntries([]);
    setStoreSearchLoading(true);
    const timer = window.setTimeout(() => {
      void searchAllSupplierStores(trimmed, '', enabledStores, controller.signal, false)
        .then((entries) => {
          if (!controller.signal.aborted) {
            setStoreSearchEntries(entries);
          }
        })
        .catch(() => {
          // ignore AbortError
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setStoreSearchLoading(false);
          }
        });
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, enabledStores]);

  // Build unified material encyclopedia (Studio + Fraterworks Reference + 1300+ Library)
  const allUnifiedMaterials = useMemo<UnifiedSearchMaterial[]>(() => {
    const items: UnifiedSearchMaterial[] = [];
    const seenNames = new Set<string>();

    // 1. Studio Stock Ingredients
    for (const ing of ingredients) {
      const passport = getMaterialScentPassport(ing);
      items.push({
        uid: `studio:${ing.id}`,
        source: 'studio',
        name: ing.name,
        inciOrCas: ing.inciOrCas || passport.inciOrCas,
        passport,
        studioIngredient: ing,
      });
      seenNames.add(ing.name.trim().toLowerCase());
    }

    // 2. Curated Fraterworks Reference Materials
    for (const fw of FRATERWORKS_REFERENCE_MATERIALS) {
      const lower = fw.name.trim().toLowerCase();
      if (seenNames.has(lower)) continue;
      items.push({
        uid: `fw:${fw.id}`,
        source: 'fraterworks',
        name: fw.name,
        inciOrCas: fw.inciOrCas,
        passport: fw,
      });
      seenNames.add(lower);
    }

    // 3. 1300+ Perfumery Library Materials
    for (const lib of library) {
      const lower = lib.name.trim().toLowerCase();
      if (seenNames.has(lower)) continue;
      const passport = getMaterialScentPassport(lib);
      items.push({
        uid: `lib:${lib.id}`,
        source: 'library',
        name: lib.name,
        inciOrCas: lib.inciOrCas,
        passport,
        libraryItem: lib,
      });
      seenNames.add(lower);
    }

    return items;
  }, [ingredients, library]);

  const storeUnifiedMaterials = useMemo<UnifiedSearchMaterial[]>(() => {
    const out: UnifiedSearchMaterial[] = [];
    for (const entry of storeSearchEntries) {
      if (entry.status !== 'found' || entry.results.length === 0) continue;
      for (const prod of entry.results.slice(0, 6)) {
        const details = storeDetailsByUrl[prod.url];
        const title = details?.title || prod.title;
        const cas = details?.cas || prod.cas;
        const desc = details ? buildStoreOlfactoryNotes(details) : '';
        const tier = details?.tier || prod.tier || 'heart';
        const origin = details?.origin || 'synthetic';
        const family = inferMaterialOlfactoryFamily(title, details?.description || '', 'woody');
        const passport = getMaterialScentPassport({
          id: `store:${entry.storeId}:${prod.id}`,
          name: title,
          inciOrCas: cas,
          synonyms: details?.synonyms,
          family,
          tier,
          origin,
          substantivityHours: details?.substantivityHours,
          longevityLabel: details?.longevityLabel,
          ifraLimitPercent: details?.ifraLimitPercent,
          olfactoryNotes: desc,
          scentDescription: details?.description,
        });
        out.push({
          uid: `store:${entry.storeId}:${prod.id}:${prod.url}`,
          source: 'store',
          name: title,
          inciOrCas: cas || passport.inciOrCas,
          passport,
          storeMeta: {
            storeId: entry.storeId,
            storeName: entry.storeName,
            platform: entry.platform,
            product: prod,
            details,
          },
        });
      }
    }
    return out;
  }, [storeSearchEntries, storeDetailsByUrl]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (sourceFilter === 'stores') {
      return storeUnifiedMaterials;
    }

    const matches: UnifiedSearchMaterial[] = [];

    for (const item of allUnifiedMaterials) {
      if (sourceFilter === 'in_stock') {
        if (item.source !== 'studio' || item.studioIngredient?.status !== 'in_stock') continue;
      } else if (sourceFilter === 'studio') {
        if (item.source !== 'studio') continue;
      } else if (sourceFilter === 'fraterworks') {
        if (item.source !== 'fraterworks') continue;
      } else if (sourceFilter === 'library') {
        if (item.source !== 'library') continue;
      }

      if (!q) {
        matches.push(item);
        if (matches.length >= 160) break;
        continue;
      }

      const tierLabel = getNoteTierLabel(item.passport.tier, language).toLowerCase();
      const familyLabel = getOlfactoryFamilyLabel(item.passport.family, language).toLowerCase();
      const facetsMatch = item.passport.scentBreakdown.some((b) =>
        b.facet.toLowerCase().includes(q)
      );
      const synMatch = item.passport.synonyms.some((s) => s.toLowerCase().includes(q));

      if (
        item.name.toLowerCase().includes(q) ||
        (item.inciOrCas || '').toLowerCase().includes(q) ||
        item.passport.scentDescription.toLowerCase().includes(q) ||
        (item.studioIngredient?.supplier || '').toLowerCase().includes(q) ||
        (item.studioIngredient?.storageLocation || '').toLowerCase().includes(q) ||
        tierLabel.includes(q) ||
        familyLabel.includes(q) ||
        facetsMatch ||
        synMatch
      ) {
        matches.push(item);
        if (matches.length >= 160) break;
      }
    }

    if (sourceFilter === 'all' && q.length >= 2 && storeUnifiedMaterials.length > 0) {
      for (const stItem of storeUnifiedMaterials) {
        matches.push(stItem);
      }
    }

    return matches;
  }, [allUnifiedMaterials, storeUnifiedMaterials, query, sourceFilter, language]);

  useEffect(() => {
    if (filtered.length === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= filtered.length) {
      setActiveIndex(0);
    }
  }, [filtered.length, activeIndex]);

  const activeItem = filtered[activeIndex] || null;

  // Auto-load full store product details when highlighting a store item
  useEffect(() => {
    if (!open || !activeItem || activeItem.source !== 'store' || !activeItem.storeMeta) return;
    const url = activeItem.storeMeta.product.url;
    if (!url || storeDetailsByUrl[url]) return;

    const controller = new AbortController();
    setLoadingDetailUrl(url);
    void fetchStoreProductDetails(url, controller.signal)
      .then((details) => {
        if (!details || controller.signal.aborted) return;
        setStoreDetailsByUrl((prev) => ({ ...prev, [url]: details }));
      })
      .catch(() => {
        // ignore abort
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingDetailUrl((cur) => (cur === url ? null : cur));
        }
      });

    return () => controller.abort();
  }, [open, activeItem, storeDetailsByUrl]);

  // Reset per-item store search when active item changes
  useEffect(() => {
    setItemStoreMatches([]);
    setItemStoreLoading(false);
    setEnrichedItemFeedback(null);
  }, [activeItem?.uid]);

  useEffect(() => {
    if (!open) return;
    const el = rowRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open]);

  const toIngredientObject = (item: UnifiedSearchMaterial): Ingredient => {
    if (item.studioIngredient) return item.studioIngredient;
    const p = item.passport;
    const parsedDil = parseDilutionFromName(item.name);

    if (item.source === 'store' && item.storeMeta) {
      const { storeName, platform, product, details } = item.storeMeta;
      const packs = details && details.packs.length > 0 ? details.packs : product.packs;
      const preferredPack = pickPreferredRfPack(packs);
      const packUnit: MeasurementUnit =
        details?.packUnit || (platform === 'parfclub' ? 'г' : 'мл');
      const resolvedStd = resolveIfraStandard({
        name: item.name,
        inciOrCas: item.inciOrCas,
      });

      return {
        id: generateId('ing'),
        name: details?.title || item.name,
        inciOrCas: details?.cas || item.inciOrCas,
        synonyms: details?.synonyms || p.synonyms,
        family: p.family,
        tier: details?.tier || p.tier,
        origin: details?.origin || p.origin,
        status: 'wishlist',
        dilutionPercent: parsedDil ? parsedDil.dilutionPercent : 100,
        ...(parsedDil?.solventNote ? { solventNote: parsedDil.solventNote } : {}),
        unit: preferredPack ? packUnit : 'г',
        quantityGrams: preferredPack ? preferredPack.quantity : 10,
        remainingGrams: preferredPack ? preferredPack.quantity : 10,
        priceTotal: preferredPack
          ? preferredPack.price
          : details?.minPrice || product.minPrice || 0,
        longevityLabel: details?.longevityLabel || `${p.substantivityHours} ч`,
        sillage: p.odorImpact >= 220 ? 'strong' : p.odorImpact <= 80 ? 'intimate' : 'moderate',
        odorImpact: p.odorImpact,
        substantivityHours: details?.substantivityHours || p.substantivityHours,
        averageUsePercent: details?.recommendedUse || p.averageUsePercent,
        scentBreakdown: p.scentBreakdown,
        ifraLimitPercent:
          details?.ifraLimitPercent ?? resolvedStd?.category4LimitPercent ?? p.ifraLimitPercent,
        supplier: storeName,
        purchaseUrl: product.url,
        olfactoryNotes:
          (details ? buildStoreOlfactoryNotes(details) : '') ||
          p.scentDescription ||
          p.scentBreakdown.map((f) => `${f.facet} (${f.percent}%)`).join(', '),
        createdAt: todayIsoDate(),
      };
    }

    return {
      id: generateId('ing'),
      name: item.name,
      inciOrCas: item.inciOrCas,
      synonyms: p.synonyms,
      family: p.family,
      tier: p.tier,
      origin: p.origin,
      status: 'wishlist',
      dilutionPercent: parsedDil ? parsedDil.dilutionPercent : 100,
      ...(parsedDil?.solventNote ? { solventNote: parsedDil.solventNote } : {}),
      unit: 'г',
      quantityGrams: 10,
      remainingGrams: 10,
      priceTotal: 0,
      longevityLabel: `${p.substantivityHours} ч`,
      sillage: p.odorImpact >= 220 ? 'strong' : p.odorImpact <= 80 ? 'intimate' : 'moderate',
      odorImpact: p.odorImpact,
      substantivityHours: p.substantivityHours,
      averageUsePercent: p.averageUsePercent,
      scentBreakdown: p.scentBreakdown,
      ifraLimitPercent: p.ifraLimitPercent,
      olfactoryNotes:
        p.scentDescription ||
        p.scentBreakdown.map((f) => `${f.facet} (${f.percent}%)`).join(', '),
      createdAt: todayIsoDate(),
    };
  };

  const handleSearchStoresForActiveItem = async () => {
    if (!activeItem || enabledStores.length === 0) return;
    setItemStoreLoading(true);
    try {
      const entries = await searchAllSupplierStores(
        activeItem.name,
        activeItem.inciOrCas || '',
        enabledStores,
        undefined,
        false
      );
      setItemStoreMatches(entries);
    } finally {
      setItemStoreLoading(false);
    }
  };

  const handleEnrichActiveItemFromStore = async (
    entry: MultiStoreSearchEntry,
    product: RfShopProductMatch
  ) => {
    if (!activeItem) return;
    setLoadingDetailUrl(product.url);
    try {
      const details =
        storeDetailsByUrl[product.url] || (await fetchStoreProductDetails(product.url));
      if (details) {
        setStoreDetailsByUrl((prev) => ({ ...prev, [product.url]: details }));
      }
      const storeNotes = details ? buildStoreOlfactoryNotes(details) : '';
      const resolvedStd = resolveIfraStandard({
        name: details?.title || product.title || activeItem.name,
        inciOrCas: details?.cas || product.cas || activeItem.inciOrCas,
      });
      const packs = details && details.packs.length > 0 ? details.packs : product.packs;
      const preferredPack = pickPreferredRfPack(packs);
      const packUnit: MeasurementUnit =
        details?.packUnit || (entry.platform === 'parfclub' ? 'г' : 'мл');

      if (activeItem.studioIngredient && onUpdateStudioIngredient) {
        const cur = activeItem.studioIngredient;
        const nextNotes = cur.olfactoryNotes?.trim()
          ? storeNotes && !cur.olfactoryNotes.includes(storeNotes.slice(0, 30))
            ? `${cur.olfactoryNotes.trim()}\n\n[${entry.storeName}]: ${storeNotes}`
            : cur.olfactoryNotes
          : storeNotes || cur.olfactoryNotes;

        const updated: Ingredient = {
          ...cur,
          inciOrCas: cur.inciOrCas?.trim() ? cur.inciOrCas : details?.cas || product.cas || cur.inciOrCas,
          tier: details?.tier || cur.tier,
          origin: details?.origin || cur.origin,
          family: details?.description
            ? inferMaterialOlfactoryFamily(cur.name, details.description, cur.family)
            : cur.family,
          longevityLabel:
            !cur.longevityLabel?.trim() && details?.longevityLabel
              ? details.longevityLabel
              : cur.longevityLabel,
          substantivityHours: cur.substantivityHours ?? details?.substantivityHours,
          averageUsePercent: cur.averageUsePercent || details?.recommendedUse,
          ifraLimitPercent:
            cur.ifraLimitPercent ?? details?.ifraLimitPercent ?? resolvedStd?.category4LimitPercent,
          supplier: cur.supplier?.trim() ? cur.supplier : entry.storeName,
          purchaseUrl: cur.purchaseUrl?.trim() ? cur.purchaseUrl : product.url,
          priceTotal:
            cur.priceTotal > 0
              ? cur.priceTotal
              : preferredPack?.price || details?.minPrice || product.minPrice || 0,
          quantityGrams:
            cur.priceTotal === 0 && preferredPack ? preferredPack.quantity : cur.quantityGrams,
          unit: cur.priceTotal === 0 && preferredPack ? packUnit : cur.unit,
          olfactoryNotes: nextNotes,
        };
        onUpdateStudioIngredient(updated);
        setEnrichedItemFeedback(entry.storeName);
        return;
      }

      if (onAddMaterialToCatalog) {
        const baseObj = toIngredientObject(activeItem);
        const merged: Ingredient = {
          ...baseObj,
          inciOrCas: baseObj.inciOrCas || details?.cas || product.cas,
          tier: details?.tier || baseObj.tier,
          origin: details?.origin || baseObj.origin,
          family: details?.description
            ? inferMaterialOlfactoryFamily(baseObj.name, details.description, baseObj.family)
            : baseObj.family,
          longevityLabel: details?.longevityLabel || baseObj.longevityLabel,
          substantivityHours: details?.substantivityHours ?? baseObj.substantivityHours,
          averageUsePercent: details?.recommendedUse || baseObj.averageUsePercent,
          ifraLimitPercent:
            baseObj.ifraLimitPercent ?? details?.ifraLimitPercent ?? resolvedStd?.category4LimitPercent,
          supplier: entry.storeName,
          purchaseUrl: product.url,
          priceTotal: preferredPack?.price || details?.minPrice || product.minPrice || baseObj.priceTotal,
          quantityGrams: preferredPack ? preferredPack.quantity : baseObj.quantityGrams,
          unit: preferredPack ? packUnit : baseObj.unit,
          olfactoryNotes: storeNotes || baseObj.olfactoryNotes,
        };
        onAddMaterialToCatalog(merged);
        setEnrichedItemFeedback(entry.storeName);
      }
    } finally {
      setLoadingDetailUrl((cur) => (cur === product.url ? null : cur));
    }
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        if (filtered.length === 0) return;
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % filtered.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        if (filtered.length === 0) return;
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
        return;
      }
      if (e.key === 'Enter') {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          target !== inputRef.current &&
          (target.tagName === 'BUTTON' ||
            target.tagName === 'SELECT' ||
            target.tagName === 'INPUT')
        ) {
          return;
        }
        if (activeItem?.studioIngredient) {
          e.preventDefault();
          onSelectOpenInCatalog(activeItem.studioIngredient);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open, filtered.length, activeItem, onClose, onSelectOpenInCatalog]);

  if (!open) return null;

  const filterTabs: { key: QuickSourceFilter; label: string }[] = [
    {
      key: 'all',
      label: tr(language, {
        ru: `Все материалы (${allUnifiedMaterials.length})`,
        en: `All Materials (${allUnifiedMaterials.length})`,
        it: `Tutti (${allUnifiedMaterials.length})`,
        es: `Todos (${allUnifiedMaterials.length})`,
        de: `Alle (${allUnifiedMaterials.length})`,
      }),
    },
    {
      key: 'in_stock',
      label: getIngredientStatusLabel('in_stock', language),
    },
    {
      key: 'studio',
      label: tr(language, {
        ru: `Палитра (${ingredients.length})`,
        en: `Studio (${ingredients.length})`,
        it: `Studio (${ingredients.length})`,
        es: `Estudio (${ingredients.length})`,
        de: `Studio (${ingredients.length})`,
      }),
    },
    {
      key: 'fraterworks',
      label: 'Fraterworks Passports',
    },
    {
      key: 'library',
      label: tr(language, {
        ru: `Энциклопедия (${library.length})`,
        en: `Library (${library.length})`,
        it: `Enciclopedia (${library.length})`,
        es: `Biblioteca (${library.length})`,
        de: `Bibliothek (${library.length})`,
      }),
    },
    {
      key: 'stores',
      label: tr(language, {
        ru: `Магазины (${storeUnifiedMaterials.length})`,
        en: `Stores (${storeUnifiedMaterials.length})`,
        it: `Negozi (${storeUnifiedMaterials.length})`,
        es: `Tiendas (${storeUnifiedMaterials.length})`,
        de: `Shops (${storeUnifiedMaterials.length})`,
      }),
    },
  ];

  const handleCopyMaterialInfo = async (item: UnifiedSearchMaterial) => {
    const text = item.inciOrCas ? `${item.name} (${item.inciOrCas})` : item.name;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedName(true);
      window.setTimeout(() => setCopiedName(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div
      className="print:hidden fixed inset-0 z-[70] flex items-start justify-center bg-[#181917]/40 p-3 pt-8 sm:p-6 sm:pt-12"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-search-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl overflow-hidden rounded-xl border border-[#D2D0CE] bg-white text-[#252423] shadow-2xl flex flex-col max-h-[86vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#E1DFDD] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--theme-accent)]" />
          <div className="min-w-0 flex-1">
            <h2 id="quick-search-modal-title" className="sr-only">
              {tr(language, {
                ru: 'Поиск парфюмерных материалов и паспортов Fraterworks',
                en: 'Perfumery Material Search & Fraterworks Passports',
                it: 'Ricerca Materie Prime e Passaporti Fraterworks',
                es: 'Búsqueda de Materiales y Pasaportes Fraterworks',
                de: 'Rohstoffsuche & Fraterworks-Passports',
              })}
            </h2>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              placeholder={tr(language, {
                ru: 'Поиск по всем парфюмерным веществам (название, CAS, фасеты аромата, Iso E, Ambroxan, Javanol...)',
                en: 'Search any perfumery material by name, CAS, scent facet, volatility, or supplier...',
                it: 'Cerca qualsiasi materia prima per nome, CAS, sfaccettatura olfattiva o volatilità...',
                es: 'Buscar cualquier material por nombre, CAS, faceta olfativa o volatilidad...',
                de: 'Alle Parfümerie-Rohstoffe nach Name, CAS, Duftfacette oder Flüchtigkeit durchsuchen...',
              })}
              className="w-full bg-transparent text-sm text-[#181917] placeholder:text-[#797775] focus:outline-none"
            />
          </div>
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="rounded px-2 py-1 text-[11px] font-medium text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
            >
              {tr(language, {
                ru: 'Сбросить',
                en: 'Clear',
                it: 'Pulisci',
                es: 'Limpiar',
                de: 'Leeren',
              })}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#605E5C] transition-colors hover:bg-[#F3F2F1] hover:text-[#181917]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDEBE9] bg-[#FAF9F8] px-4 py-2">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EDEBE9] p-0.5">
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setSourceFilter(tab.key);
                  setActiveIndex(0);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  sourceFilter === tab.key
                    ? 'bg-white text-[#181917] shadow-sm'
                    : 'text-[#605E5C] hover:text-[#181917]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#605E5C] tabular-nums">
            {tr(language, {
              ru: `Показано: ${filtered.length} (всего в базе: ${allUnifiedMaterials.length})`,
              en: `Showing ${filtered.length} of ${allUnifiedMaterials.length} materials`,
              it: `Mostrati ${filtered.length} di ${allUnifiedMaterials.length} materiali`,
              es: `Mostrando ${filtered.length} de ${allUnifiedMaterials.length} materiales`,
              de: `${filtered.length} von ${allUnifiedMaterials.length} Rohstoffen`,
            })}
          </span>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#E1DFDD]">
          {/* Left 7 cols: Results List with Mini Scent Breakdown Bars */}
          <div className="md:col-span-7 overflow-y-auto max-h-[44vh] md:max-h-[60vh] divide-y divide-[#EDEBE9]">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                {storeSearchLoading ? (
                  <>
                    <Loader2 className="h-7 w-7 animate-spin text-[var(--theme-accent)]" />
                    <p className="mt-3 text-sm font-medium text-[#181917]">
                      {tr(language, {
                        ru: 'Поиск в магазинах базы...',
                        en: 'Searching store database...',
                        it: 'Ricerca nei negozi...',
                        es: 'Buscando en tiendas...',
                        de: 'Suche in Shops...',
                      })}
                    </p>
                  </>
                ) : (
                  <>
                    <FlaskConical className="h-7 w-7 text-[#8A8886]" />
                    <p className="mt-3 text-sm font-semibold text-[#181917]">
                      {tr(language, {
                        ru:
                          sourceFilter === 'stores' && query.trim().length < 2
                            ? 'Введите название или CAS (минимум 2 символа) для поиска по магазинам'
                            : 'Подходящие материалы не найдены',
                        en:
                          sourceFilter === 'stores' && query.trim().length < 2
                            ? 'Type at least 2 characters to search stores'
                            : 'No matching perfumery materials',
                        it: 'Nessun materiale corrispondente',
                        es: 'No hay materiales coincidentes',
                        de: 'Keine passenden Rohstoffe gefunden',
                      })}
                    </p>
                    {storeSearchEntries.some((e) => e.status === 'offline') && (
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-[#B91C1C]">
                        {storeSearchEntries
                          .filter((e) => e.status === 'offline')
                          .map((off) => (
                            <span
                              key={off.storeId}
                              className="inline-flex items-center gap-1 rounded border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5"
                            >
                              <WifiOff className="h-3 w-3" />
                              <span>
                                {off.storeName}:{' '}
                                {tr(language, {
                                  ru: 'Нет соединения с магазином',
                                  en: 'No connection to store',
                                  it: 'Nessuna connessione',
                                  es: 'Sin conexión',
                                  de: 'Keine Verbindung',
                                })}
                              </span>
                            </span>
                          ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setSourceFilter('all');
                        inputRef.current?.focus();
                      }}
                      className="mt-4 rounded-lg border border-[#D2D0CE] bg-white px-3.5 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
                    >
                      {tr(language, {
                        ru: 'Сбросить поиск',
                        en: 'Reset search',
                        it: 'Ripristina ricerca',
                        es: 'Restablecer búsqueda',
                        de: 'Suche zurücksetzen',
                      })}
                    </button>
                  </>
                )}
              </div>
            ) : (
              filtered.map((item, index) => {
                const isActive = index === activeIndex;
                const ing = item.studioIngredient;
                const p = item.passport;
                const unitPrice =
                  ing && ing.quantityGrams > 0 ? ing.priceTotal / ing.quantityGrams : 0;
                const storePrice =
                  item.storeMeta?.details?.minPrice || item.storeMeta?.product.minPrice || 0;

                return (
                  <button
                    key={item.uid}
                    ref={(el) => {
                      rowRefs.current[index] = el;
                    }}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => setActiveIndex(index)}
                    onDoubleClick={() => {
                      if (ing) onSelectOpenInCatalog(ing);
                    }}
                    className={`w-full px-4 py-2.5 text-left transition-colors flex items-center justify-between gap-3 ${
                      isActive ? 'bg-[var(--theme-accent-soft)]' : 'hover:bg-[#FAF9F8]'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`truncate text-sm font-medium ${
                            isActive ? 'text-[var(--theme-accent)]' : 'text-[#181917]'
                          }`}
                        >
                          {item.name}
                        </span>
                        {item.inciOrCas && (
                          <span className="shrink-0 font-mono text-[11px] text-[#797775]">
                            {item.inciOrCas}
                          </span>
                        )}
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            item.source === 'studio'
                              ? 'bg-[#E6F4EA] text-[#137333]'
                              : item.source === 'fraterworks'
                                ? 'bg-[#FEF3C7] text-[#B45309]'
                                : item.source === 'store'
                                  ? 'bg-[#E0F2FE] text-[#0369A1]'
                                  : 'bg-[#F1F1EE] text-[#575955]'
                          }`}
                        >
                          {item.source === 'studio'
                            ? ing
                              ? getIngredientStatusLabel(ing.status, language)
                              : 'Studio'
                            : item.source === 'fraterworks'
                              ? 'Fraterworks'
                              : item.source === 'store'
                                ? item.storeMeta?.storeName || 'Магазин'
                                : tr(language, {
                                    ru: 'Библиотека',
                                    en: 'Library',
                                    it: 'Libreria',
                                    es: 'Biblioteca',
                                    de: 'Bibliothek',
                                  })}
                        </span>
                      </div>

                      {/* Fraterworks Mini Scent Breakdown Bar */}
                      <div className="flex items-center gap-2">
                        <div className="flex h-1.5 w-28 shrink-0 overflow-hidden rounded-full bg-[#EAEAE6]">
                          {p.scentBreakdown.map((facet, fIdx) => (
                            <div
                              key={`${item.uid}-f-${fIdx}`}
                              style={{
                                width: `${facet.percent}%`,
                                backgroundColor: FAMILY_HEX_MAP[facet.family],
                              }}
                              className="h-full"
                            />
                          ))}
                        </div>
                        <span className="truncate text-[11px] text-[#605E5C]">
                          {p.scentBreakdown
                            .slice(0, 2)
                            .map((b) => `${getLocalizedFacetName(b.facet, language)} ${b.percent}%`)
                            .join(' · ')}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right font-mono tabular-nums">
                      {item.source === 'store' ? (
                        <>
                          <div className="text-xs font-semibold text-[#181917]">
                            {storePrice > 0
                              ? `${storePrice.toLocaleString('ru-RU')} ${currencySymbol}`
                              : tr(language, {
                                  ru: 'Магазин',
                                  en: 'Store',
                                  it: 'Negozio',
                                  es: 'Tienda',
                                  de: 'Shop',
                                })}
                          </div>
                          <div className="text-[11px] text-[#605E5C]">
                            {item.storeMeta?.details?.packs.length
                              ? `${item.storeMeta.details.packs.length} фас.`
                              : item.storeMeta?.product.packs.length
                                ? `${item.storeMeta.product.packs.length} фас.`
                                : item.storeMeta?.product.inStock
                                  ? tr(language, {
                                      ru: 'В наличии',
                                      en: 'In stock',
                                      it: 'Disponibile',
                                      es: 'En stock',
                                      de: 'Vorrätig',
                                    })
                                  : tr(language, {
                                      ru: 'Нет в наличии',
                                      en: 'Out of stock',
                                      it: 'Esaurito',
                                      es: 'Agotado',
                                      de: 'Nicht vorrätig',
                                    })}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-xs font-semibold text-[#181917]">
                            {tr(language, { ru: 'Импакт', en: 'Impact', it: 'Impatto', es: 'Impacto', de: 'Impact' })} {p.odorImpact}
                          </div>
                          <div className="text-[11px] text-[#605E5C]">
                            ~{p.substantivityHours}h ·{' '}
                            {ing && unitPrice > 0
                              ? `${formatCurrencyDecimal(unitPrice, language, currency)}/${formatUnit(ing.unit, language)}`
                              : getNoteTierLabel(p.tier, language)}
                          </div>
                        </>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right 5 cols: Fraterworks Material Passport & Quick Actions */}
          <div className="md:col-span-5 bg-[#FAF9F8] p-4 flex flex-col justify-between gap-4 overflow-y-auto max-h-[42vh] md:max-h-[60vh]">
            {activeItem ? (
              <>
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[#181917] leading-snug">
                        {activeItem.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#605E5C]">
                        {getIngredientOriginLabel(activeItem.passport.origin, language)}
                        {' · '}
                        {getNoteTierLabel(activeItem.passport.tier, language)}
                        {' · '}
                        {getOlfactoryFamilyLabel(activeItem.passport.family, language)}
                      </p>
                      {activeItem.passport.synonyms.length > 0 && (
                        <p className="mt-0.5 text-[11px] text-[#797775] truncate">
                          {activeItem.passport.synonyms.join(', ')}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyMaterialInfo(activeItem)}
                      className="shrink-0 inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1]"
                    >
                      {copiedName ? (
                        <Check className="h-3 w-3 text-[#107C41]" />
                      ) : (
                        <Copy className="h-3 w-3 text-[#605E5C]" />
                      )}
                      <span>{copiedName ? 'OK' : activeItem.inciOrCas || 'CAS'}</span>
                    </button>
                  </div>

                  {/* Fraterworks Scent Breakdown Visual Card */}
                  <div className="rounded-lg border border-[#E1DFDD] bg-white p-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#575955]">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-[var(--theme-accent)]" />
                        {tr(language, {
                          ru: 'Разбор профиля (Scent Breakdown)',
                          en: 'Scent Breakdown (Fraterworks)',
                          it: 'Scent Breakdown (Fraterworks)',
                          es: 'Desglose Olfativo (Fraterworks)',
                          de: 'Duftprofil (Scent Breakdown)',
                        })}
                      </span>
                    </div>

                    <div className="flex h-3 w-full overflow-hidden rounded-md bg-[#EAEAE6]">
                      {activeItem.passport.scentBreakdown.map((facet, idx) => (
                        <div
                          key={idx}
                          style={{
                            width: `${facet.percent}%`,
                            backgroundColor: FAMILY_HEX_MAP[facet.family],
                          }}
                          title={`${getLocalizedFacetName(facet.facet, language)}: ${facet.percent}%`}
                          className="h-full first:rounded-l-md last:rounded-r-md"
                        />
                      ))}
                    </div>

                    <div className="space-y-1 pt-0.5">
                      {activeItem.passport.scentBreakdown.map((facet, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-xs text-[#252423]"
                        >
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <span
                              className="h-2.5 w-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: FAMILY_HEX_MAP[facet.family] }}
                            />
                            <span className="truncate">{getLocalizedFacetName(facet.facet, language)}</span>
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-[#181917]">
                            {facet.percent}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Scent Strength / Odor Impact & Volatility Meters */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-[#E1DFDD] bg-white p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[#605E5C]">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="h-3 w-3 text-[#D97706]" />
                          {tr(language, {
                            ru: 'Сила (Impact)',
                            en: 'Scent Strength',
                            it: 'Forza odore',
                            es: 'Fuerza (Impact)',
                            de: 'Duftstärke',
                          })}
                        </span>
                        <strong className="font-mono text-[#181917]">
                          {activeItem.passport.odorImpact}
                        </strong>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAEAE6]">
                        <div
                          style={{
                            width: `${Math.min(100, Math.max(8, (activeItem.passport.odorImpact / 600) * 100))}%`,
                          }}
                          className="h-full bg-[#D97706]"
                        />
                      </div>
                      <div className="text-[10px] text-[#797775]">
                        {activeItem.passport.odorImpact >= 450
                          ? tr(language, {
                              ru: 'Ультра-мощный бустер',
                              en: 'Ultra-high impact',
                              it: 'Impatto estremo',
                              es: 'Impacto extremo',
                              de: 'Extrem stark',
                            })
                          : activeItem.passport.odorImpact >= 180
                            ? tr(language, {
                                ru: 'Высокая интенсивность',
                                en: 'High odor strength',
                                it: 'Alta intensità',
                                es: 'Alta intensidad',
                                de: 'Hohe Intensität',
                              })
                            : activeItem.passport.odorImpact <= 80
                              ? tr(language, {
                                  ru: 'Прозрачный / блендер',
                                  en: 'Transparent blender',
                                  it: 'Blender trasparente',
                                  es: 'Mezclador transparente',
                                  de: 'Transparenter Blender',
                                })
                              : tr(language, {
                                  ru: 'Средняя сила (100 = норма)',
                                  en: 'Medium strength (100 = std)',
                                  it: 'Forza media (100 = std)',
                                  es: 'Fuerza media (100 = est.)',
                                  de: 'Mittlere Stärke',
                                })}
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E1DFDD] bg-white p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[#605E5C]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-[var(--theme-accent)]" />
                          {tr(language, {
                            ru: 'Субстантивность',
                            en: 'Substantivity',
                            it: 'Sostantività',
                            es: 'Sustantividad',
                            de: 'Haltbarkeit',
                          })}
                        </span>
                        <strong className="font-mono text-[#181917]">
                          ~{activeItem.passport.substantivityHours}h
                        </strong>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAEAE6]">
                        <div
                          style={{
                            width: `${Math.min(100, Math.max(8, (activeItem.passport.substantivityHours / 400) * 100))}%`,
                          }}
                          className="h-full bg-[var(--theme-accent)]"
                        />
                      </div>
                      <div className="text-[10px] text-[#797775] truncate">
                        {getLocalizedVolatilityLabel(activeItem.passport.volatilityLabel, language)}
                      </div>
                    </div>
                  </div>

                  {activeItem.source === 'store' && activeItem.storeMeta && (
                    <div className="rounded-lg border border-[#E1DFDD] bg-white p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#181917]">
                          <Store className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                          <span>{activeItem.storeMeta.storeName}</span>
                        </span>
                        {toSafeHttpUrl(activeItem.storeMeta.product.url) && (
                          <a
                            href={toSafeHttpUrl(activeItem.storeMeta.product.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--theme-accent)] hover:underline"
                          >
                            <span>
                              {tr(language, {
                                ru: 'Открыть товар',
                                en: 'Open product',
                                it: 'Apri prodotto',
                                es: 'Abrir producto',
                                de: 'Produkt öffnen',
                              })}
                            </span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>

                      {loadingDetailUrl === activeItem.storeMeta.product.url && (
                        <div className="inline-flex items-center gap-1.5 text-[11px] text-[var(--theme-accent)]">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>
                            {tr(language, {
                              ru: 'Загрузка характеристик из магазина...',
                              en: 'Loading store details...',
                              it: 'Caricamento dettagli...',
                              es: 'Cargando detalles...',
                              de: 'Shop-Details werden geladen...',
                            })}
                          </span>
                        </div>
                      )}

                      {(() => {
                        const details = activeItem.storeMeta.details;
                        const packs =
                          details && details.packs.length > 0
                            ? details.packs
                            : activeItem.storeMeta.product.packs;
                        const packUnit =
                          details?.packUnit ||
                          (activeItem.storeMeta.platform === 'parfclub' ? 'г' : 'мл');
                        const inStockPacks = packs.filter((p) => p.inStock);
                        if (inStockPacks.length === 0) return null;
                        return (
                          <div className="flex flex-wrap gap-1.5">
                            {inStockPacks.map((pk) => (
                              <span
                                key={pk.id || pk.sizeLabel}
                                className="inline-flex items-center gap-1 rounded border border-[#E4E4E0] bg-[#FAF9F8] px-2 py-0.5 font-mono text-[11px] text-[#181917] tabular-nums"
                              >
                                <span>
                                  {pk.sizeLabel} {formatUnit(packUnit, language)}
                                </span>
                                <span className="opacity-50">·</span>
                                <span>
                                  {pk.price.toLocaleString('ru-RU')} {currencySymbol}
                                </span>
                              </span>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {activeItem.passport.scentDescription ? (
                    <p className="text-xs leading-relaxed text-[#323130] whitespace-pre-line">
                      {activeItem.passport.scentDescription}
                    </p>
                  ) : (
                    <p className="text-xs text-[#797775] italic">
                      {tr(language, {
                        ru: 'Описание в библиотеке отсутствует — вы можете подгрузить его из магазинов базы ниже.',
                        en: 'No description in library — load details from database stores below.',
                        it: 'Nessuna descrizione in libreria — carica dai negozi qui sotto.',
                        es: 'Sin descripción en biblioteca — carga desde las tiendas abajo.',
                        de: 'Keine Bibliotheksbeschreibung — unten aus Shops laden.',
                      })}
                    </p>
                  )}

                  {activeItem.source !== 'store' && enabledStores.length > 0 && (
                    <div className="rounded-lg border border-[#E1DFDD] bg-white p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#575955]">
                          <Store className="h-3 w-3 text-[var(--theme-accent)]" />
                          <span>
                            {tr(language, {
                              ru: 'Данные из магазинов базы',
                              en: 'Store database info',
                              it: 'Info dai negozi',
                              es: 'Info de tiendas',
                              de: 'Shop-Daten',
                            })}
                          </span>
                        </span>
                        <button
                          type="button"
                          disabled={itemStoreLoading}
                          onClick={handleSearchStoresForActiveItem}
                          className="inline-flex items-center gap-1 rounded border border-[#E4E4E0] bg-[#FAF9F8] px-2 py-0.5 text-[11px] font-medium text-[#323130] hover:border-[var(--theme-accent)]/60 hover:text-[var(--theme-accent)] disabled:opacity-50"
                        >
                          {itemStoreLoading ? (
                            <Loader2 className="h-3 w-3 animate-spin text-[var(--theme-accent)]" />
                          ) : (
                            <Search className="h-3 w-3 text-[var(--theme-accent)]" />
                          )}
                          <span>
                            {itemStoreMatches.length > 0
                              ? tr(language, {
                                  ru: 'Обновить',
                                  en: 'Refresh',
                                  it: 'Aggiorna',
                                  es: 'Actualizar',
                                  de: 'Aktualisieren',
                                })
                              : tr(language, {
                                  ru: 'Найти в магазинах',
                                  en: 'Find in stores',
                                  it: 'Cerca nei negozi',
                                  es: 'Buscar en tiendas',
                                  de: 'In Shops suchen',
                                })}
                          </span>
                        </button>
                      </div>

                      {enrichedItemFeedback && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#107C41]">
                          <Check className="h-3.5 w-3.5" />
                          <span>
                            {tr(language, {
                              ru: `Информация из «${enrichedItemFeedback}» добавлена!`,
                              en: `Details from "${enrichedItemFeedback}" added!`,
                              it: `Dettagli da "${enrichedItemFeedback}" aggiunti!`,
                              es: `¡Información de "${enrichedItemFeedback}" añadida!`,
                              de: `Infos von „${enrichedItemFeedback}“ hinzugefügt!`,
                            })}
                          </span>
                        </div>
                      )}

                      {itemStoreMatches.length > 0 && (
                        <div className="space-y-1.5">
                          {itemStoreMatches.map((entry) => {
                            const bestProd =
                              entry.status === 'found' && entry.results.length > 0
                                ? pickBestRfShopMatch(
                                    entry.results,
                                    activeItem.name,
                                    activeItem.inciOrCas
                                  ) || entry.results[0]
                                : null;
                            const isLoadingThis = Boolean(
                              bestProd?.url && loadingDetailUrl === bestProd.url
                            );
                            return (
                              <div
                                key={entry.storeId}
                                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#EDEBE9] bg-[#FAF9F8] px-2 py-1.5 text-[11px]"
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="font-semibold text-[#181917]">
                                    {entry.storeName}
                                  </span>
                                  {entry.status === 'offline' ? (
                                    <span className="ml-1.5 text-[#B91C1C]">
                                      ·{' '}
                                      {tr(language, {
                                        ru: 'Нет соединения с магазином',
                                        en: 'No connection',
                                        it: 'Nessuna connessione',
                                        es: 'Sin conexión',
                                        de: 'Keine Verbindung',
                                      })}
                                    </span>
                                  ) : entry.status === 'not_found' ? (
                                    <span className="ml-1.5 text-[#797775]">
                                      ·{' '}
                                      {tr(language, {
                                        ru: 'Не найден',
                                        en: 'Not found',
                                        it: 'Non trovato',
                                        es: 'No encontrado',
                                        de: 'Nicht gefunden',
                                      })}
                                    </span>
                                  ) : bestProd ? (
                                    <span className="ml-1.5 text-[#575955] truncate">
                                      · {bestProd.title}
                                      {bestProd.minPrice > 0
                                        ? ` (${bestProd.minPrice} ${currencySymbol})`
                                        : ''}
                                    </span>
                                  ) : null}
                                </div>

                                {bestProd &&
                                  ((activeItem.studioIngredient && onUpdateStudioIngredient) ||
                                    (!activeItem.studioIngredient && onAddMaterialToCatalog)) && (
                                    <button
                                      type="button"
                                      disabled={isLoadingThis}
                                      onClick={() => handleEnrichActiveItemFromStore(entry, bestProd)}
                                      className="inline-flex items-center gap-1 rounded border border-[var(--theme-accent)] bg-white px-2 py-0.5 text-[10px] font-medium text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] disabled:opacity-50"
                                    >
                                      {isLoadingThis && (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      )}
                                      <span>
                                        {activeItem.studioIngredient
                                          ? tr(language, {
                                              ru: 'Добавить инфо',
                                              en: 'Add info',
                                              it: 'Aggiungi info',
                                              es: 'Añadir info',
                                              de: 'Infos hinzufügen',
                                            })
                                          : tr(language, {
                                              ru: 'Сохранить с инфо',
                                              en: 'Save with info',
                                              it: 'Salva con info',
                                              es: 'Guardar con info',
                                              de: 'Mit Infos speichern',
                                            })}
                                      </span>
                                    </button>
                                  )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {(() => {
                    const ifraStd = resolveIfraStandard({
                      name: activeItem.name,
                      inciOrCas: activeItem.inciOrCas || activeItem.passport.inciOrCas,
                    });
                    const limitVal = ifraStd
                      ? ifraStd.category4LimitPercent
                      : activeItem.passport.ifraLimitPercent;
                    const isBanned =
                      ifraStd?.status === 'prohibited' ||
                      ifraStd?.status === 'eu_banned' ||
                      limitVal === 0;
                    return (
                      <div className="border-t border-b border-[#E1DFDD] py-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[11px] text-[#797775]">
                            {tr(language, {
                              ru: 'IFRA 51 (Cat. 4)',
                              en: 'IFRA 51 (Cat. 4)',
                              it: 'IFRA 51 (Cat. 4)',
                              es: 'IFRA 51 (Cat. 4)',
                              de: 'IFRA 51 (Cat. 4)',
                            })}
                          </span>
                          <span
                            className={`font-mono font-medium tabular-nums ${
                              isBanned
                                ? 'text-[#B91C1C]'
                                : ifraStd?.status === 'exempt_fcf' ||
                                    ifraStd?.status === 'unrestricted'
                                  ? 'text-[#15803D]'
                                  : 'text-[#181917]'
                            }`}
                          >
                            {isBanned
                              ? tr(language, {
                                  ru: 'Запрещён (0%)',
                                  en: 'Prohibited (0%)',
                                  it: 'Vietato (0%)',
                                  es: 'Prohibido (0%)',
                                  de: 'Verboten (0%)',
                                })
                              : ifraStd?.status === 'exempt_fcf'
                                ? tr(language, {
                                    ru: 'FCF (без лимита)',
                                    en: 'FCF (exempt)',
                                    it: 'FCF (esente)',
                                    es: 'FCF (exento)',
                                    de: 'FCF (befreit)',
                                  })
                                : limitVal !== undefined
                                  ? `≤ ${limitVal}%`
                                  : tr(language, {
                                      ru: 'Не ограничен / не задан',
                                      en: 'Not restricted / unset',
                                      it: 'Non limitato',
                                      es: 'Sin límite',
                                      de: 'Nicht beschränkt',
                                    })}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {activeItem.studioIngredient &&
                    (activeItem.studioIngredient.supplier ||
                      activeItem.studioIngredient.storageLocation) && (
                      <div className="space-y-1 text-xs text-[#605E5C]">
                        {activeItem.studioIngredient.supplier && (
                          <div className="flex items-center gap-1.5">
                            <Store className="h-3.5 w-3.5 shrink-0 text-[#797775]" />
                            <span className="truncate">{activeItem.studioIngredient.supplier}</span>
                          </div>
                        )}
                        {activeItem.studioIngredient.storageLocation && (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#797775]" />
                            <span className="truncate">
                              {activeItem.studioIngredient.storageLocation}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                </div>

                {/* Bottom Action Buttons */}
                <div className="space-y-2 pt-2 border-t border-[#E1DFDD]">
                  {projects.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-medium text-[#605E5C]">
                        {tr(language, {
                          ru: 'Добавить вещество в формулу проекта',
                          en: 'Add material to project formula',
                          it: 'Aggiungi alla formula del progetto',
                          es: 'Añadir a la fórmula del proyecto',
                          de: 'Zur Projektformel hinzufügen',
                        })}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <UnifiedSelect
                          value={targetProjectId}
                          onChange={(e) => setTargetProjectId(e.target.value)}
                          className="min-w-0 flex-1 rounded-lg border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                        >
                          {projects.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.code} · {p.title}
                            </option>
                          ))}
                        </UnifiedSelect>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={addWeight}
                          onChange={(e) => setAddWeight(e.target.value)}
                          className="w-20 rounded-lg border border-[#D2D0CE] bg-white px-2 py-1.5 text-right font-mono text-xs tabular-nums text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                        />
                        <span className="text-xs text-[#605E5C]">{gUnit}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const resolvedId = targetProjectId || projects[0]?.id;
                          if (!resolvedId) return;
                          const w = Math.max(0.01, Number(addWeight) || 0.5);
                          const ingObj = toIngredientObject(activeItem);
                          onAddToProjectFormula(ingObj, resolvedId, w);
                          setAddedFeedback(true);
                          window.setTimeout(() => setAddedFeedback(false), 1600);
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--theme-accent-hover)]"
                      >
                        {addedFeedback ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {addedFeedback
                            ? tr(language, {
                                ru: 'Добавлено в формулу!',
                                en: 'Added to formula!',
                                it: 'Aggiunto alla formula!',
                                es: '¡Añadido a la fórmula!',
                                de: 'Zur Formel hinzugefügt!',
                              })
                            : tr(language, {
                                ru: 'Добавить в формулу проекта',
                                en: 'Add to Formula',
                                it: 'Aggiungi alla formula',
                                es: 'Añadir a la fórmula',
                                de: 'Zur Formel hinzufügen',
                              })}
                        </span>
                      </button>
                    </div>
                  )}

                  {activeItem.studioIngredient ? (
                    <button
                      type="button"
                      onClick={() => onSelectOpenInCatalog(activeItem.studioIngredient!)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs font-medium text-[#181917] transition-colors hover:bg-[#F3F2F1]"
                    >
                      <span>
                        {tr(language, {
                          ru: 'Открыть карточку на складе',
                          en: 'Open in Studio Stock',
                          it: 'Apri nel catalogo studio',
                          es: 'Abrir en catálogo',
                          de: 'Im Studiobestand öffnen',
                        })}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                    </button>
                  ) : (
                    onAddMaterialToCatalog && (
                      <button
                        type="button"
                        onClick={() => {
                          const newIng = toIngredientObject(activeItem);
                          onAddMaterialToCatalog(newIng);
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs font-medium text-[#181917] transition-colors hover:bg-[#F3F2F1]"
                      >
                        <BookOpen className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                        <span>
                          {tr(language, {
                            ru: 'Сохранить в палитру ингредиентов студии',
                            en: 'Save to Studio Ingredients Catalog',
                            it: 'Salva nel catalogo ingredienti',
                            es: 'Guardar en catálogo de ingredientes',
                            de: 'In Studio-Rohstoffkatalog speichern',
                          })}
                        </span>
                      </button>
                    )
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center text-xs text-[#797775] text-center py-6">
                {tr(language, {
                  ru: 'Выберите парфюмерный материал из списка, чтобы увидеть Fraterworks Scent Breakdown, силу и субстантивность.',
                  en: 'Select a material to inspect its Fraterworks Scent Breakdown, odor impact, and substantivity.',
                  it: 'Seleziona un materiale per vedere Scent Breakdown, impatto e sostantività.',
                  es: 'Selecciona un material para ver su Scent Breakdown, impacto y sustantividad.',
                  de: 'Wähle einen Rohstoff aus, um Scent Breakdown, Duftstärke und Haltbarkeit zu sehen.',
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E1DFDD] bg-[#F3F2F1] px-4 py-2 text-[11px] text-[#605E5C]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1 text-[#181917] font-medium">
              <Activity className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
              {tr(language, {
                ru: 'База: Склад + Библиотека 1300+ эссенций + Паспорта Fraterworks',
                en: 'Unified Search: Studio Stock + 1300+ Library + Fraterworks Passports',
                it: 'Ricerca Unificata: Studio + 1300+ Libreria + Fraterworks',
                es: 'Búsqueda Unificada: Estudio + 1300+ Biblioteca + Fraterworks',
                de: 'Suche: Studiobestand + 1300+ Bibliothek + Fraterworks',
              })}
            </span>
          </div>
          <span className="font-mono text-[10px] text-[#797775]">Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
