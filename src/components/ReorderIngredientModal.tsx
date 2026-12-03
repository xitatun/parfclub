import {
  AlertTriangle,
  Check,
  ExternalLink,
  Heart,
  Loader2,
  PackageCheck,
  RotateCcw,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatUnit,
  getCurrencySymbol,
  getIngredientStatusLabel,
  getNoteTierLabel,
  getOlfactoryFamilyLabel,
} from '../data/constants';
import { tr } from '../data/i18n';
import type {
  AppCurrency,
  AppLanguage,
  Ingredient,
  MeasurementUnit,
  PerfumeProject,
  ProjectEstimateItem,
  PurchaseRecord,
  SupplierStore,
} from '../types/perfume';
import {
  formatCurrencyDecimal,
  formatCurrencyRub,
  isIngredientOutOfStock,
} from '../utils/calculations';
import {
  buildSupplierSearchUrl,
  DEFAULT_SUPPLIER_STORES,
  fetchStoreProductDetails,
  pickBestRfShopMatch,
  pickPreferredRfPack,
  searchAllSupplierStores,
  toSafeHttpUrl,
  type MultiStoreSearchEntry,
  type RfShopProductMatch,
  type StoreProductDetails,
} from '../utils/shopLinks';
import { generateId, todayIsoDate } from '../utils/storage';
import { NumericDraftInput } from './NumericDraftInput';
import { UnifiedSelect } from './UnifiedSelect';

const UNITS: MeasurementUnit[] = ['г', 'мл', 'кг', 'шт'];

export interface ReorderIngredientModalProps {
  ingredient: Ingredient | null;
  markedOutOfStock?: boolean;
  previousRemainingGrams?: number;
  language: AppLanguage;
  currency: AppCurrency;
  projects: PerfumeProject[];
  supplierStores?: SupplierStore[];
  onClose: () => void;
  onUpdateIngredient: (ing: Ingredient) => void;
  onRestorePreviousRemaining?: (ing: Ingredient, prevRemaining: number | undefined) => void;
  onAddEstimateItem?: (item: ProjectEstimateItem) => void;
  onAddPurchaseRecord?: (record: PurchaseRecord) => void;
  onOpenWishlistTab?: () => void;
  onToast?: (message: string) => void;
}

export function ReorderIngredientModal({
  ingredient,
  markedOutOfStock = false,
  previousRemainingGrams,
  language,
  currency,
  projects,
  supplierStores = DEFAULT_SUPPLIER_STORES,
  onClose,
  onUpdateIngredient,
  onRestorePreviousRemaining,
  onAddEstimateItem,
  onAddPurchaseRecord,
  onOpenWishlistTab,
  onToast,
}: ReorderIngredientModalProps) {
  const enabledStores = useMemo(
    () =>
      (supplierStores.length > 0 ? supplierStores : DEFAULT_SUPPLIER_STORES).filter(
        (s) => s.enabled !== false
      ),
    [supplierStores]
  );

  const [supplier, setSupplier] = useState('');
  const [purchaseUrl, setPurchaseUrl] = useState('');
  const [quantityGrams, setQuantityGrams] = useState<number>(10);
  const [unit, setUnit] = useState<MeasurementUnit>('г');
  const [priceTotal, setPriceTotal] = useState<number>(0);
  const [storageLocation, setStorageLocation] = useState('');
  const [addToProjectBudget, setAddToProjectBudget] = useState(false);
  const [targetProjectId, setTargetProjectId] = useState<string>(projects[0]?.id || '');

  const [storeSearchLoading, setStoreSearchLoading] = useState(false);
  const [storeEntries, setStoreEntries] = useState<MultiStoreSearchEntry[]>([]);
  const [loadedDetailsByUrl, setLoadedDetailsByUrl] = useState<
    Record<string, StoreProductDetails>
  >({});
  const [loadingDetailUrl, setLoadingDetailUrl] = useState<string | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!ingredient) return;
    setSupplier(ingredient.supplier || enabledStores[0]?.name || '');
    const initialUrl =
      ingredient.purchaseUrl?.trim() ||
      (enabledStores[0]
        ? buildSupplierSearchUrl(enabledStores[0], ingredient.name, ingredient.inciOrCas)
        : '');
    setPurchaseUrl(initialUrl);
    setQuantityGrams(ingredient.quantityGrams > 0 ? ingredient.quantityGrams : 10);
    setUnit(ingredient.unit || 'г');
    setPriceTotal(ingredient.priceTotal > 0 ? ingredient.priceTotal : 0);
    setStorageLocation(ingredient.storageLocation || '');
    setAddToProjectBudget(false);
    setTargetProjectId(projects[0]?.id || '');
    setStoreEntries([]);
    setLoadedDetailsByUrl({});
    setStoreSearchLoading(false);
    setLoadingDetailUrl(null);
  }, [ingredient, enabledStores, projects]);

  useEffect(() => {
    if (!ingredient) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      searchAbortRef.current?.abort();
    };
  }, [ingredient, onClose]);

  if (!ingredient) return null;

  const isDepleted = isIngredientOutOfStock(ingredient) || markedOutOfStock;
  const currencySymbol = getCurrencySymbol(currency);
  const unitLabel = formatUnit(unit, language);
  const safePurchaseUrl = toSafeHttpUrl(purchaseUrl);
  const unitPrice = quantityGrams > 0 && priceTotal > 0 ? priceTotal / quantityGrams : 0;

  const handleSearchStores = () => {
    if (enabledStores.length === 0) return;
    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;
    setStoreSearchLoading(true);
    void searchAllSupplierStores(
      ingredient.name,
      ingredient.inciOrCas,
      enabledStores,
      controller.signal
    )
      .then((entries) => {
        if (controller.signal.aborted) return;
        setStoreEntries(entries);
        const preferred =
          entries.find(
            (e) =>
              e.status === 'found' &&
              e.results.length > 0 &&
              e.storeName.toLowerCase() === supplier.trim().toLowerCase()
          ) || entries.find((e) => e.status === 'found' && e.results.length > 0);
        if (preferred) {
          const best = pickBestRfShopMatch(preferred.results, ingredient.name, ingredient.inciOrCas);
          if (best && best.url) {
            setSupplier(preferred.storeName);
            setPurchaseUrl(best.url);
            const preferredPack = pickPreferredRfPack(best.packs, quantityGrams);
            if (preferredPack) {
              setQuantityGrams(preferredPack.quantity);
              setUnit('г');
              setPriceTotal(preferredPack.price);
            } else if (best.minPrice > 0) {
              setPriceTotal(best.minPrice);
            }
          }
        }
      })
      .catch(() => {
        // ignore abort/network failures
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setStoreSearchLoading(false);
        }
      });
  };

  const handleSelectStoreChip = (store: SupplierStore) => {
    setSupplier(store.name);
    const matchingEntry = storeEntries.find((e) => e.storeId === store.id);
    const best = matchingEntry?.results?.[0];
    if (best?.url) {
      setPurchaseUrl(best.url);
      const pack = pickPreferredRfPack(best.packs, quantityGrams);
      if (pack) {
        setQuantityGrams(pack.quantity);
        setUnit('г');
        setPriceTotal(pack.price);
      } else if (best.minPrice > 0) {
        setPriceTotal(best.minPrice);
      }
    } else {
      setPurchaseUrl(buildSupplierSearchUrl(store, ingredient.name, ingredient.inciOrCas));
    }
  };

  const handleSelectStoreProduct = (storeName: string, match: RfShopProductMatch) => {
    setSupplier(storeName);
    if (match.url) {
      setPurchaseUrl(match.url);
    }
    const pack = pickPreferredRfPack(match.packs, quantityGrams);
    if (pack) {
      setQuantityGrams(pack.quantity);
      setUnit('г');
      setPriceTotal(pack.price);
    } else if (match.minPrice > 0) {
      setPriceTotal(match.minPrice);
    }
    if (match.url && !loadedDetailsByUrl[match.url] && loadingDetailUrl !== match.url) {
      setLoadingDetailUrl(match.url);
      void fetchStoreProductDetails(match.url)
        .then((details) => {
          if (details) {
            setLoadedDetailsByUrl((prev) => ({ ...prev, [match.url]: details }));
            if (details.packs && details.packs.length > 0) {
              const bestPack =
                details.packs.find((p) => p.inStock && p.quantity >= 10) ||
                details.packs.find((p) => p.inStock) ||
                details.packs[0];
              if (bestPack) {
                setQuantityGrams(bestPack.quantity);
                setUnit('г');
                setPriceTotal(bestPack.price);
              }
            }
          }
        })
        .catch(() => {
          // ignore
        })
        .finally(() => {
          setLoadingDetailUrl((prev) => (prev === match.url ? null : prev));
        });
    }
  };

  const maybeAddProjectEstimate = (safeQty: number, safePrice: number) => {
    if (!addToProjectBudget || !targetProjectId || !onAddEstimateItem) return;
    const estUnitPrice = safeQty > 0 && safePrice > 0 ? safePrice / safeQty : 0;
    onAddEstimateItem({
      id: generateId('est'),
      projectId: targetProjectId,
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      category: ingredient.tier === 'solvent' ? 'solvent' : 'raw_materials',
      requiredQuantity: safeQty,
      unit,
      estimatedUnitPrice: Number(estUnitPrice.toFixed(2)),
      notes: supplier ? `${supplier}` : undefined,
    });
  };

  const handleSaveToWishlist = () => {
    const safeQty = Math.max(0.1, Number(quantityGrams) || 10);
    const safePrice = Math.max(0, Number(priceTotal) || 0);
    onUpdateIngredient({
      ...ingredient,
      status: 'wishlist',
      quantityGrams: safeQty,
      unit,
      priceTotal: safePrice,
      remainingGrams: isDepleted ? 0 : ingredient.remainingGrams,
      supplier: supplier.trim(),
      purchaseUrl: purchaseUrl.trim(),
    });
    maybeAddProjectEstimate(safeQty, safePrice);
    onToast?.(
      tr(language, {
        ru: `«${ingredient.name}» добавлен в Вишлист`,
        en: `"${ingredient.name}" moved to Wishlist`,
        it: `"${ingredient.name}" aggiunto alla Lista desideri`,
        es: `"${ingredient.name}" añadido a la Lista de deseos`,
        de: `„${ingredient.name}“ zur Wunschliste hinzugefügt`,
      })
    );
    onClose();
  };

  const handlePlaceReorder = () => {
    const safeQty = Math.max(0.1, Number(quantityGrams) || 10);
    const safePrice = Math.max(0, Number(priceTotal) || 0);
    onUpdateIngredient({
      ...ingredient,
      status: 'ordered',
      quantityGrams: safeQty,
      unit,
      priceTotal: safePrice,
      remainingGrams: isDepleted ? 0 : ingredient.remainingGrams,
      supplier: supplier.trim(),
      purchaseUrl: purchaseUrl.trim(),
    });
    maybeAddProjectEstimate(safeQty, safePrice);
    onToast?.(
      tr(language, {
        ru: `Перезаказ оформлен: «${ingredient.name}» (${safeQty} ${unitLabel})`,
        en: `Reorder placed: "${ingredient.name}" (${safeQty} ${unitLabel})`,
        it: `Riordino registrato: "${ingredient.name}" (${safeQty} ${unitLabel})`,
        es: `Reposición pedida: "${ingredient.name}" (${safeQty} ${unitLabel})`,
        de: `Nachbestellung erfasst: „${ingredient.name}“ (${safeQty} ${unitLabel})`,
      })
    );
    onClose();
  };

  const handleMarkAlreadyBought = () => {
    const safeQty = Math.max(0.1, Number(quantityGrams) || 10);
    const safePrice = Math.max(0, Number(priceTotal) || 0);
    const prevRem =
      ingredient.status === 'in_stock' && (ingredient.remainingGrams ?? 0) > 0
        ? Number(ingredient.remainingGrams)
        : 0;
    const today = todayIsoDate();
    onUpdateIngredient({
      ...ingredient,
      status: 'in_stock',
      quantityGrams: safeQty,
      unit,
      priceTotal: safePrice,
      remainingGrams: Number((prevRem + safeQty).toFixed(2)),
      purchaseDate: today,
      supplier: supplier.trim(),
      purchaseUrl: purchaseUrl.trim(),
      storageLocation: storageLocation.trim() || undefined,
    });
    if (safePrice > 0 && onAddPurchaseRecord) {
      onAddPurchaseRecord({
        id: generateId('pur'),
        date: today,
        ingredientName: ingredient.name,
        ingredientId: ingredient.id,
        quantity: safeQty,
        unit,
        unitPrice: Number((safePrice / safeQty).toFixed(2)),
        totalCost: safePrice,
        supplier:
          supplier.trim() ||
          tr(language, {
            ru: 'Не указан',
            en: 'Not set',
            it: 'Non indicato',
            es: 'No indicado',
            de: 'Nicht angegeben',
          }),
        notes: tr(language, {
          ru: 'Повторная закупка (перезаказ)',
          en: 'Restock purchase',
          it: 'Riacquisto scorte',
          es: 'Compra de reposición',
          de: 'Nachkauf',
        }),
      });
    }
    onToast?.(
      tr(language, {
        ru: `«${ingredient.name}» пополнен на складе (+${safeQty} ${unitLabel})`,
        en: `"${ingredient.name}" restocked (+${safeQty} ${unitLabel})`,
        it: `"${ingredient.name}" rifornito in magazzino (+${safeQty} ${unitLabel})`,
        es: `"${ingredient.name}" repuesto en stock (+${safeQty} ${unitLabel})`,
        de: `„${ingredient.name}“ im Lager aufgefüllt (+${safeQty} ${unitLabel})`,
      })
    );
    onClose();
  };

  const quickPackPresets = Array.from(
    new Set(
      [ingredient.quantityGrams > 0 ? ingredient.quantityGrams : null, 5, 10, 25, 50, 100].filter(
        (v): v is number => v !== null && v > 0
      )
    )
  ).sort((a, b) => a - b);

  const activeDetails = purchaseUrl ? loadedDetailsByUrl[purchaseUrl] : undefined;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#181917]/45 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-xl border border-[#D2D0CE] bg-white shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E1DFDD] bg-[#FAF9F8] px-5 py-3.5 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]">
                <RotateCcw className="h-4 w-4" />
              </span>
              <h2 className="text-base font-bold text-[#181917] truncate">
                {tr(language, {
                  ru: 'Перезаказ ингредиента',
                  en: 'Reorder Ingredient',
                  it: 'Riordina Ingrediente',
                  es: 'Reponer Ingrediente',
                  de: 'Rohstoff nachbestellen',
                })}
              </h2>
              {isDepleted ? (
                <span className="inline-flex items-center gap-1 rounded border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
                  <AlertTriangle className="h-3 w-3" />
                  <span>
                    {tr(language, {
                      ru: 'Закончился (0)',
                      en: 'Out of stock (0)',
                      it: 'Esaurito (0)',
                      es: 'Agotado (0)',
                      de: 'Aufgebraucht (0)',
                    })}
                  </span>
                </span>
              ) : (
                <span className="rounded border border-[#D2D0CE] bg-white px-2 py-0.5 text-[11px] font-medium text-[#605E5C]">
                  {getIngredientStatusLabel(ingredient.status, language)}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#605E5C]">
              <strong className="text-[#181917]">{ingredient.name}</strong>
              {ingredient.inciOrCas && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px]">{ingredient.inciOrCas}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {getOlfactoryFamilyLabel(ingredient.family, language)} ·{' '}
                {getNoteTierLabel(ingredient.tier, language)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors shrink-0"
            aria-label={tr(language, { ru: 'Закрыть', en: 'Close', it: 'Chiudi', es: 'Cerrar', de: 'Schließen' })}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
          {/* Marked out-of-stock notice + Undo */}
          {markedOutOfStock && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]">
              <span>
                {tr(language, {
                  ru: 'Ингредиент отмечен как закончившийся (остаток 0). Выберите магазин и оформите перезаказ или отправьте в Вишлист.',
                  en: 'Marked as out of stock (0 remaining). Choose a supplier below to reorder or add to Wishlist.',
                  it: 'Segnato come esaurito (0 rimasti). Scegli un fornitore qui sotto per riordinare o aggiungi ai desideri.',
                  es: 'Marcado como agotado (0 restante). Elige una tienda abajo para reponer o añadir a la lista de deseos.',
                  de: 'Als aufgebraucht markiert (0 Rest). Wählen Sie unten einen Shop zum Nachbestellen oder für die Wunschliste.',
                })}
              </span>
              {onRestorePreviousRemaining && previousRemainingGrams !== undefined && previousRemainingGrams > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onRestorePreviousRemaining(ingredient, previousRemainingGrams);
                    onClose();
                  }}
                  className="rounded border border-[#FECACA] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] whitespace-nowrap"
                >
                  {tr(language, {
                    ru: `Вернуть ${previousRemainingGrams} ${formatUnit(ingredient.unit, language)}`,
                    en: `Restore ${previousRemainingGrams} ${formatUnit(ingredient.unit, language)}`,
                    it: `Ripristina ${previousRemainingGrams} ${formatUnit(ingredient.unit, language)}`,
                    es: `Restaurar ${previousRemainingGrams} ${formatUnit(ingredient.unit, language)}`,
                    de: `${previousRemainingGrams} ${formatUnit(ingredient.unit, language)} wiederherstellen`,
                  })}
                </button>
              )}
            </div>
          )}

          {/* Store & Link Picker */}
          <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#181917]">
                <Store className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                <span>
                  {tr(language, {
                    ru: 'Магазин и ссылка для перезаказа',
                    en: 'Supplier & Product Link',
                    it: 'Negozio e Link Prodotto',
                    es: 'Tienda y Enlace del Producto',
                    de: 'Shop & Produktlink',
                  })}
                </span>
              </div>

              {enabledStores.length > 0 && (
                <button
                  type="button"
                  disabled={storeSearchLoading}
                  onClick={handleSearchStores}
                  className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-[11px] font-medium text-[#181917] hover:bg-[#F3F2F1] disabled:opacity-50"
                >
                  {storeSearchLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin text-[var(--theme-accent)]" />
                  ) : (
                    <Search className="h-3 w-3 text-[var(--theme-accent)]" />
                  )}
                  <span>
                    {tr(language, {
                      ru: 'Найти фасовки и цены',
                      en: 'Lookup store prices',
                      it: 'Cerca prezzi nei negozi',
                      es: 'Buscar precios en tiendas',
                      de: 'Preise in Shops suchen',
                    })}
                  </span>
                </button>
              )}
            </div>

            {enabledStores.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {enabledStores.map((st) => {
                  const isActive = supplier.trim().toLowerCase() === st.name.toLowerCase();
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleSelectStoreChip(st)}
                      className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                        isActive
                          ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                          : 'border-[#D2D0CE] bg-white text-[#252423] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      {isActive && <Check className="h-3 w-3 shrink-0" />}
                      <span>{st.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, { ru: 'Магазин', en: 'Store', it: 'Negozio', es: 'Tienda', de: 'Shop' })}
                </label>
                <input
                  type="text"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  placeholder="Parfclub, Дом Ароматов…"
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-8">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, {
                    ru: 'Ссылка на товар или поиск',
                    en: 'Product or search URL',
                    it: 'URL prodotto o ricerca',
                    es: 'URL de producto o búsqueda',
                    de: 'Produkt- oder Such-URL',
                  })}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="url"
                    value={purchaseUrl}
                    onChange={(e) => setPurchaseUrl(e.target.value)}
                    placeholder="https://..."
                    className="min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 font-mono text-xs text-[var(--theme-accent)] focus:border-[var(--theme-accent)] focus:outline-none"
                  />
                  {safePurchaseUrl && (
                    <a
                      href={safePurchaseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-[30px] items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 text-xs font-medium text-[var(--theme-accent)] hover:bg-[#F3F2F1] whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>
                        {tr(language, {
                          ru: 'Открыть',
                          en: 'Open',
                          it: 'Apri',
                          es: 'Abrir',
                          de: 'Öffnen',
                        })}
                      </span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Live Store Matches */}
            {storeEntries.some((e) => e.results.length > 0) && (
              <div className="border-t border-[#E1DFDD] pt-2.5 space-y-2">
                <div className="text-[11px] font-semibold text-[#605E5C]">
                  {tr(language, {
                    ru: 'Найденные варианты в магазинах:',
                    en: 'Found store listings:',
                    it: 'Risultati nei negozi:',
                    es: 'Resultados en tiendas:',
                    de: 'Gefundene Shop-Angebote:',
                  })}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {storeEntries.flatMap((entry) =>
                    entry.results.slice(0, 3).map((match) => {
                      const selected = purchaseUrl === match.url;
                      return (
                        <button
                          key={`${entry.storeId}-${match.id}`}
                          type="button"
                          onClick={() => handleSelectStoreProduct(entry.storeName, match)}
                          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] transition-colors text-left ${
                            selected
                              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                              : 'border-[#D2D0CE] bg-white text-[#252423] hover:bg-[#F3F2F1]'
                          }`}
                        >
                          <span className="font-medium text-[#605E5C]">{entry.storeName}:</span>
                          <span className="truncate max-w-[200px]">{match.title}</span>
                          {match.minPrice > 0 && (
                            <span className="font-mono font-semibold tabular-nums">
                              {tr(language, { ru: 'от', en: 'from', it: 'da', es: 'desde', de: 'ab' })}{' '}
                              {formatCurrencyRub(match.minPrice, language, currency)}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Loaded Pack Variants */}
            {activeDetails && activeDetails.packs && activeDetails.packs.length > 0 && (
              <div className="border-t border-[#E1DFDD] pt-2.5 space-y-1.5">
                <div className="text-[11px] font-semibold text-[#605E5C]">
                  {tr(language, {
                    ru: 'Доступные фасовки:',
                    en: 'Available packs:',
                    it: 'Formati disponibili:',
                    es: 'Envases disponibles:',
                    de: 'Verfügbare Gebinde:',
                  })}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeDetails.packs.map((p, idx) => (
                    <button
                      key={`${p.sizeLabel}-${idx}`}
                      type="button"
                      onClick={() => {
                        setQuantityGrams(p.quantity);
                        setUnit('г');
                        setPriceTotal(p.price);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[11px] tabular-nums transition-colors ${
                        quantityGrams === p.quantity && priceTotal === p.price
                          ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                          : 'border-[#D2D0CE] bg-white text-[#252423] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      <span>{p.sizeLabel}</span>
                      <span>·</span>
                      <span>{formatCurrencyRub(p.price, language, currency)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quantity & Price */}
          <div className="rounded-lg border border-[#E1DFDD] bg-white p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#181917]">
                {tr(language, {
                  ru: 'Фасовка и стоимость заказа',
                  en: 'Order Pack Size & Price',
                  it: 'Quantità e Prezzo Ordine',
                  es: 'Tamaño y Precio del Pedido',
                  de: 'Gebindegröße & Preis',
                })}
              </span>
              {unitPrice > 0 && (
                <span className="font-mono text-xs text-[#605E5C] tabular-nums">
                  ≈{' '}
                  <strong className="text-[#181917]">
                    {formatCurrencyDecimal(unitPrice, language, currency)}
                  </strong>
                  /{unitLabel}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {quickPackPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    const prevUnit =
                      quantityGrams > 0 && priceTotal > 0 ? priceTotal / quantityGrams : 0;
                    setQuantityGrams(preset);
                    if (prevUnit > 0) {
                      setPriceTotal(Math.round(prevUnit * preset));
                    }
                  }}
                  className={`rounded border px-2 py-0.5 font-mono text-[11px] tabular-nums transition-colors ${
                    quantityGrams === preset
                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                      : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#4B4D48] hover:bg-[#F3F2F1]'
                  }`}
                >
                  {preset} {unitLabel}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, {
                    ru: 'Количество',
                    en: 'Quantity',
                    it: 'Quantità',
                    es: 'Cantidad',
                    de: 'Menge',
                  })}
                </label>
                <NumericDraftInput
                  showStepper
                  min={0.1}
                  step={1}
                  shiftStep={10}
                  value={quantityGrams}
                  onChangeNumber={setQuantityGrams}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, { ru: 'Ед.', en: 'Unit', it: 'Unità', es: 'Unidad', de: 'Einheit' })}
                </label>
                <UnifiedSelect
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as MeasurementUnit)}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {formatUnit(u, language)}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>

              <div className="sm:col-span-5">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, {
                    ru: `Стоимость заказа (${currencySymbol})`,
                    en: `Total price (${currencySymbol})`,
                    it: `Prezzo totale (${currencySymbol})`,
                    es: `Precio total (${currencySymbol})`,
                    de: `Gesamtpreis (${currencySymbol})`,
                  })}
                </label>
                <NumericDraftInput
                  showStepper
                  min={0}
                  step={50}
                  shiftStep={200}
                  emptyWhenZero
                  value={priceTotal}
                  onChangeNumber={setPriceTotal}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1 border-t border-[#EDEBE9]">
              <div className="sm:col-span-6">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, {
                    ru: 'Место хранения (при получении на склад)',
                    en: 'Storage shelf (when restocked)',
                    it: 'Posizione (al rientro in magazzino)',
                    es: 'Ubicación (al reponer en stock)',
                    de: 'Lagerort (bei Einlagerung)',
                  })}
                </label>
                <input
                  type="text"
                  value={storageLocation}
                  onChange={(e) => setStorageLocation(e.target.value)}
                  placeholder={tr(language, {
                    ru: 'Напр.: Шкаф Б · Полка 2',
                    en: 'e.g., Shelf B2',
                    it: 'Es.: Scaffale B2',
                    es: 'Ej.: Estante B2',
                    de: 'Z. B.: Regal B2',
                  })}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                />
              </div>

              {projects.length > 0 && onAddEstimateItem && (
                <div className="sm:col-span-6 flex flex-col justify-end gap-1.5">
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#252423] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={addToProjectBudget}
                      onChange={(e) => setAddToProjectBudget(e.target.checked)}
                      className="rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
                    />
                    <span>
                      {tr(language, {
                        ru: 'Добавить в смету проекта',
                        en: 'Add to project estimate',
                        it: 'Aggiungi al budget progetto',
                        es: 'Añadir al presupuesto del proyecto',
                        de: 'Zum Projektbudget hinzufügen',
                      })}
                    </span>
                  </label>
                  {addToProjectBudget && (
                    <UnifiedSelect
                      value={targetProjectId}
                      onChange={(e) => setTargetProjectId(e.target.value)}
                      className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} · {p.title}
                        </option>
                      ))}
                    </UnifiedSelect>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E1DFDD] bg-[#FAF9F8] px-5 py-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleMarkAlreadyBought}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-[#ECFDF5] px-3 py-1.5 text-xs font-medium text-[#15803D] hover:bg-emerald-100 transition-colors"
              title={tr(language, {
                ru: 'Сразу зачислить новый объём на склад и записать покупку',
                en: 'Immediately restock this pack and record purchase',
                it: 'Rifornisci subito in magazzino e registra acquisto',
                es: 'Reponer inmediatamente en stock y registrar compra',
                de: 'Sofort ins Lager buchen und Einkauf erfassen',
              })}
            >
              <PackageCheck className="h-3.5 w-3.5 shrink-0" />
              <span>
                {tr(language, {
                  ru: 'Уже куплено (На склад)',
                  en: 'Already bought (Restock)',
                  it: 'Già comprato (In magazzino)',
                  es: 'Ya comprado (Al stock)',
                  de: 'Bereits gekauft (Ins Lager)',
                })}
              </span>
            </button>

            {onOpenWishlistTab && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWishlistTab();
                }}
                className="text-[11px] font-medium text-[#605E5C] hover:text-[var(--theme-accent)] hover:underline px-1"
              >
                {tr(language, {
                  ru: 'Открыть Вишлист →',
                  en: 'Open Wishlist →',
                  it: 'Apri Lista desideri →',
                  es: 'Abrir Lista de deseos →',
                  de: 'Wunschliste öffnen →',
                })}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs font-medium text-[#252423] hover:bg-[#F3F2F1] transition-colors"
            >
              {markedOutOfStock
                ? tr(language, {
                    ru: 'Оставить 0 на складе',
                    en: 'Keep 0 in stock',
                    it: 'Lascia 0 in magazzino',
                    es: 'Dejar 0 en stock',
                    de: '0 auf Lager belassen',
                  })
                : tr(language, {
                    ru: 'Отмена',
                    en: 'Cancel',
                    it: 'Annulla',
                    es: 'Cancelar',
                    de: 'Abbrechen',
                  })}
            </button>

            <button
              type="button"
              onClick={handleSaveToWishlist}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-accent)]/45 bg-[var(--theme-accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--theme-accent)] hover:opacity-90 transition-colors"
            >
              <Heart className="h-3.5 w-3.5 shrink-0" />
              <span>
                {tr(language, {
                  ru: 'В Вишлист',
                  en: 'To Wishlist',
                  it: 'In Lista desideri',
                  es: 'A Lista de deseos',
                  de: 'Auf Wunschliste',
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={handlePlaceReorder}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--theme-accent-hover)] transition-colors"
            >
              {safePurchaseUrl ? (
                <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {tr(language, {
                  ru: 'Перезаказать (Заказано)',
                  en: 'Reorder (Ordered)',
                  it: 'Riordina (Ordinato)',
                  es: 'Reponer (Pedido)',
                  de: 'Nachbestellen (Bestellt)',
                })}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
