import {
  AlertTriangle,
  ArrowRight,
  Check,
  ExternalLink,
  FileSpreadsheet,
  Heart,
  MapPin,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  formatUnit,
  getCurrencySymbol,
  getIngredientStatusLabel,
  getNoteTierLabel,
  getOlfactoryFamilyLabel,
  OLFACTORY_FAMILIES,
} from '../data/constants';
import { tr } from '../data/i18n';
import type {
  AppCurrency,
  AppLanguage,
  Ingredient,
  MeasurementUnit,
  NoteTier,
  OlfactoryFamilyKey,
  PerfumeProject,
  ProjectEstimateItem,
  PurchaseRecord,
  SupplierStore,
} from '../types/perfume';
import {
  formatCurrencyDecimal,
  formatCurrencyRub,
  getIngredientProjectUsageSummary,
  isIngredientOutOfStock,
} from '../utils/calculations';
import {
  buildSupplierSearchUrl,
  DEFAULT_SUPPLIER_STORES,
  getDefaultSupplierStore,
  toSafeHttpUrl,
} from '../utils/shopLinks';
import { generateId, todayIsoDate } from '../utils/storage';
import { BulkStorePriceRefreshModal } from './BulkStorePriceRefreshModal';
import { WishlistExcelSheet } from './ExcelSpreadsheetViews';
import { NumericDraftInput } from './NumericDraftInput';
import { ProjectUsagePicker } from './ProjectUsagePicker';
import { ReorderIngredientModal } from './ReorderIngredientModal';
import { UnifiedSelect } from './UnifiedSelect';

type WishlistSubTab = 'wishlist' | 'out_of_stock' | 'ordered' | 'all';

interface WishlistTabViewProps {
  ingredients: Ingredient[];
  projects: PerfumeProject[];
  estimates?: ProjectEstimateItem[];
  language: AppLanguage;
  currency: AppCurrency;
  supplierStores?: SupplierStore[];
  autoFillRfShopUrl?: boolean;
  compactView?: boolean;
  onToggleCompactView?: () => void;
  onAddIngredient: (ing: Ingredient) => void;
  onUpdateIngredient: (
    ing: Ingredient,
    options?: { silent?: boolean; coalesceKey?: string }
  ) => void;
  onBulkUpdateIngredients?: (updatedItems: Ingredient[]) => void;
  onDeleteIngredient: (id: string) => void;
  onAddPurchaseRecord: (record: PurchaseRecord) => void;
  onAddEstimateItem: (item: ProjectEstimateItem) => void;
  onOpenIngredientsCatalog?: (filterMode?: 'all' | 'out_of_stock') => void;
  onOpenBudget?: () => void;
  onToast?: (message: string) => void;
  embedded?: boolean;
}

const NOTE_TIERS: NoteTier[] = ['top', 'heart', 'base', 'solvent'];
const UNITS: MeasurementUnit[] = ['г', 'мл', 'кг', 'шт'];

export function WishlistTabView({
  ingredients,
  projects,
  estimates = [],
  language,
  currency,
  supplierStores = DEFAULT_SUPPLIER_STORES,
  autoFillRfShopUrl = false,
  compactView,
  onToggleCompactView,
  onAddIngredient,
  onUpdateIngredient,
  onBulkUpdateIngredients,
  onDeleteIngredient,
  onAddPurchaseRecord,
  onAddEstimateItem,
  onOpenIngredientsCatalog,
  onOpenBudget,
  onToast,
  embedded = false,
}: WishlistTabViewProps) {
  const [subTab, setSubTab] = useState<WishlistSubTab>('wishlist');
  const [searchQuery, setSearchQuery] = useState('');
  const [supplierFilter, setSupplierFilter] = useState<string>('all');
  const [internalCompactView, setInternalCompactView] = useState(false);
  const isCompact = compactView !== undefined ? compactView : internalCompactView;
  const handleToggleCompact = () => {
    if (onToggleCompactView) onToggleCompactView();
    else setInternalCompactView((v) => !v);
  };

  // Reorder modal
  const [reorderTarget, setReorderTarget] = useState<Ingredient | null>(null);

  // Storage location prompt when receiving ordered item into stock
  const [stockTarget, setStockTarget] = useState<Ingredient | null>(null);
  const [stockLocationDraft, setStockLocationDraft] = useState('');

  // Quick Add to Wishlist form
  const [addFormOpen, setAddFormOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCas, setNewCas] = useState('');
  const [newFamily, setNewFamily] = useState<OlfactoryFamilyKey>('woody');
  const [newTier, setNewTier] = useState<NoteTier>('heart');
  const [newQty, setNewQty] = useState<number>(10);
  const [newUnit, setNewUnit] = useState<MeasurementUnit>('г');
  const [newPrice, setNewPrice] = useState<number>(0);
  const [newSupplier, setNewSupplier] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newPlannedProjectIds, setNewPlannedProjectIds] = useState<string[]>([]);
  const [newPlannedProjectNote, setNewPlannedProjectNote] = useState('');

  // Quick add to estimate modal
  const [estimateTarget, setEstimateTarget] = useState<Ingredient | null>(null);
  const [estimateProjectId, setEstimateProjectId] = useState<string>(projects[0]?.id || '');
  const [estimateQty, setEstimateQty] = useState<string>('10');

  // Bulk price refresh
  const [priceRefreshOpen, setPriceRefreshOpen] = useState(false);

  const enabledStores = useMemo(
    () =>
      (supplierStores.length > 0 ? supplierStores : DEFAULT_SUPPLIER_STORES).filter(
        (s) => s.enabled !== false
      ),
    [supplierStores]
  );

  const defaultStore = useMemo(
    () => getDefaultSupplierStore(supplierStores),
    [supplierStores]
  );

  const wishlistItems = useMemo(
    () => ingredients.filter((i) => i.status === 'wishlist'),
    [ingredients]
  );

  const outOfStockItems = useMemo(
    () => ingredients.filter((i) => isIngredientOutOfStock(i)),
    [ingredients]
  );

  const orderedItems = useMemo(
    () => ingredients.filter((i) => i.status === 'ordered'),
    [ingredients]
  );

  const allProcurementItems = useMemo(() => {
    const map = new Map<string, Ingredient>();
    for (const i of wishlistItems) map.set(i.id, i);
    for (const i of outOfStockItems) map.set(i.id, i);
    for (const i of orderedItems) map.set(i.id, i);
    return Array.from(map.values());
  }, [wishlistItems, outOfStockItems, orderedItems]);

  const supplierOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of allProcurementItems) {
      if (item.supplier && item.supplier.trim()) {
        set.add(item.supplier.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, language));
  }, [allProcurementItems, language]);

  const activeList = useMemo(() => {
    const base =
      subTab === 'wishlist'
        ? wishlistItems
        : subTab === 'out_of_stock'
          ? outOfStockItems
          : subTab === 'ordered'
            ? orderedItems
            : allProcurementItems;

    const q = searchQuery.trim().toLowerCase();
    return base.filter((ing) => {
      if (supplierFilter !== 'all' && (ing.supplier || '').trim() !== supplierFilter) {
        return false;
      }
      if (!q) return true;
      const projectSummary = getIngredientProjectUsageSummary(
        ing,
        projects,
        estimates,
        isIngredientOutOfStock(ing) ? 'used' : 'planned'
      );
      return (
        ing.name.toLowerCase().includes(q) ||
        (ing.inciOrCas || '').toLowerCase().includes(q) ||
        (ing.supplier || '').toLowerCase().includes(q) ||
        ing.olfactoryNotes.toLowerCase().includes(q) ||
        projectSummary.displayText.toLowerCase().includes(q)
      );
    });
  }, [
    subTab,
    wishlistItems,
    outOfStockItems,
    orderedItems,
    allProcurementItems,
    searchQuery,
    supplierFilter,
    projects,
    estimates,
  ]);

  const totals = useMemo(() => {
    const sum = (list: Ingredient[]) => list.reduce((acc, i) => acc + (i.priceTotal || 0), 0);
    return {
      wishlistValue: sum(wishlistItems),
      outOfStockValue: sum(outOfStockItems),
      orderedValue: sum(orderedItems),
      allValue: sum(allProcurementItems),
    };
  }, [wishlistItems, outOfStockItems, orderedItems, allProcurementItems]);

  const currencySymbol = getCurrencySymbol(currency);

  const handleMarkPurchasedToStock = (ing: Ingredient, customLocation?: string) => {
    const today = todayIsoDate();
    const prevRem =
      ing.status === 'in_stock' && (ing.remainingGrams ?? 0) > 0
        ? Number(ing.remainingGrams)
        : 0;
    const addedQty = Math.max(0, Number(ing.quantityGrams) || 0);
    onUpdateIngredient({
      ...ing,
      status: 'in_stock',
      purchaseDate: today,
      remainingGrams: Number((prevRem + addedQty).toFixed(2)),
      storageLocation:
        customLocation !== undefined
          ? customLocation.trim() || undefined
          : ing.storageLocation,
    });
    if (ing.priceTotal > 0 && addedQty > 0) {
      onAddPurchaseRecord({
        id: generateId('pur'),
        date: today,
        ingredientName: ing.name,
        ingredientId: ing.id,
        quantity: addedQty,
        unit: ing.unit,
        unitPrice: Number((ing.priceTotal / addedQty).toFixed(2)),
        totalCost: ing.priceTotal,
        supplier:
          ing.supplier ||
          tr(language, {
            ru: 'Не указан',
            en: 'Not set',
            it: 'Non indicato',
            es: 'No indicado',
            de: 'Nicht angegeben',
          }),
        notes: tr(language, {
          ru: 'Перенесено из вишлиста/заказа на склад',
          en: 'Moved from wishlist/order to stock',
          it: 'Spostato in magazzino',
          es: 'Movido al inventario',
          de: 'Ins Lager übernommen',
        }),
      });
    }
    onToast?.(
      tr(language, {
        ru: `«${ing.name}» добавлен на склад`,
        en: `"${ing.name}" added to stock`,
        it: `"${ing.name}" aggiunto al magazzino`,
        es: `"${ing.name}" añadido al inventario`,
        de: `„${ing.name}“ ins Lager aufgenommen`,
      })
    );
  };

  const handleCreateWishlistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    if (!cleanName) return;

    const chosenSupplier =
      newSupplier.trim() || (autoFillRfShopUrl ? defaultStore.name : '');
    const chosenUrl =
      newUrl.trim() ||
      (chosenSupplier
        ? buildSupplierSearchUrl(
            enabledStores.find(
              (s) => s.name.toLowerCase() === chosenSupplier.toLowerCase()
            ) || defaultStore,
            cleanName,
            newCas
          )
        : '');

    const created: Ingredient = {
      id: generateId('ing'),
      name: cleanName,
      inciOrCas: newCas.trim() || undefined,
      family: newFamily,
      tier: newTier,
      origin: 'synthetic',
      status: 'wishlist',
      dilutionPercent: 100,
      unit: newUnit,
      quantityGrams: Math.max(0.1, Number(newQty) || 10),
      priceTotal: Math.max(0, Number(newPrice) || 0),
      longevityLabel: '—',
      sillage: 'moderate',
      supplier: chosenSupplier || undefined,
      purchaseUrl: chosenUrl || undefined,
      plannedProjectIds: newPlannedProjectIds.length > 0 ? newPlannedProjectIds : undefined,
      plannedProjectNote: newPlannedProjectNote.trim() || undefined,
      olfactoryNotes: '',
      createdAt: todayIsoDate(),
    };

    onAddIngredient(created);
    setNewName('');
    setNewCas('');
    setNewPrice(0);
    setNewUrl('');
    setNewPlannedProjectIds([]);
    setNewPlannedProjectNote('');
    setAddFormOpen(false);
    setSubTab('wishlist');
  };

  const handleConfirmEstimate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!estimateTarget || !estimateProjectId) return;
    const qty = Math.max(0.1, Number(estimateQty) || estimateTarget.quantityGrams || 10);
    const unitPrice =
      estimateTarget.quantityGrams > 0
        ? estimateTarget.priceTotal / estimateTarget.quantityGrams
        : 0;
    onAddEstimateItem({
      id: generateId('est'),
      projectId: estimateProjectId,
      ingredientId: estimateTarget.id,
      ingredientName: estimateTarget.name,
      category: estimateTarget.tier === 'solvent' ? 'solvent' : 'raw_materials',
      requiredQuantity: qty,
      unit: estimateTarget.unit,
      estimatedUnitPrice: Number(unitPrice.toFixed(2)),
      notes: estimateTarget.supplier || undefined,
    });
    setEstimateTarget(null);
  };

  return (
    <div className={embedded ? 'space-y-0' : 'space-y-4'}>
      {/* Header & Top Actions */}
      <div
        className={
          embedded
            ? 'bg-white overflow-hidden'
            : 'rounded-lg border border-[#D2D0CE] bg-white overflow-hidden'
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E1DFDD] bg-[#FAF9F8] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Heart className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
            <h1 className="text-base font-bold tracking-tight text-[#181917] whitespace-nowrap">
              {tr(language, {
                ru: 'Вишлист и дозаказ',
                en: 'Wishlist & Reorder',
                it: 'Lista Desideri e Riordino',
                es: 'Lista de Deseos y Reposición',
                de: 'Wunschliste & Nachbestellung',
              })}
            </h1>
            <span className="text-[#C8C6C4]" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-[#605E5C] tabular-nums whitespace-nowrap">
              {tr(language, {
                ru: `Позиций: ${activeList.length}`,
                en: `Items: ${activeList.length}`,
                it: `Voci: ${activeList.length}`,
                es: `Artículos: ${activeList.length}`,
                de: `Positionen: ${activeList.length}`,
              })}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {onOpenIngredientsCatalog && (
              <button
                type="button"
                onClick={() => onOpenIngredientsCatalog('all')}
                className="inline-flex h-7 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 text-xs font-medium text-[#252423] hover:bg-[#F3F2F1] whitespace-nowrap"
              >
                <span>
                  {tr(language, {
                    ru: 'К базе сырья',
                    en: 'Catalog',
                    it: 'Catalogo',
                    es: 'Catálogo',
                    de: 'Rohstoffe',
                  })}
                </span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
            {onOpenBudget && (
              <button
                type="button"
                onClick={onOpenBudget}
                className="inline-flex h-7 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 text-xs font-medium text-[#252423] hover:bg-[#F3F2F1] whitespace-nowrap"
              >
                <span>
                  {tr(language, {
                    ru: 'Смета закупок',
                    en: 'Budget',
                    it: 'Budget',
                    es: 'Presupuesto',
                    de: 'Budget',
                  })}
                </span>
              </button>
            )}
            {enabledStores.length > 0 && wishlistItems.length > 0 && (
              <button
                type="button"
                onClick={() => setPriceRefreshOpen(true)}
                className="inline-flex h-7 items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 text-xs font-medium text-[#252423] hover:bg-[#F3F2F1] whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                <span className="hidden sm:inline">
                  {tr(language, {
                    ru: 'Обновить цены',
                    en: 'Refresh Prices',
                    it: 'Aggiorna prezzi',
                    es: 'Actualizar precios',
                    de: 'Preise prüfen',
                  })}
                </span>
              </button>
            )}
            {activeList.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  void import('../utils/excelExport').then(({ exportIngredientsToExcel }) => {
                    exportIngredientsToExcel(activeList, language, currency);
                  });
                }}
                className="inline-flex h-7 items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 text-xs font-medium text-[#252423] hover:bg-[#F3F2F1] whitespace-nowrap"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#15803D]" />
                <span className="hidden sm:inline">Excel</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setAddFormOpen((v) => !v)}
              className="inline-flex h-7 items-center gap-1.5 rounded bg-[var(--theme-accent)] px-3 text-xs font-semibold text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>
                {tr(language, {
                  ru: 'Добавить в вишлист',
                  en: 'Add to wishlist',
                  it: 'Aggiungi ai desideri',
                  es: 'Añadir a deseos',
                  de: 'Zur Wunschliste',
                })}
              </span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E1DFDD] bg-white">
          <button
            type="button"
            onClick={() => setSubTab('wishlist')}
            className={`px-4 py-2.5 text-left transition-colors hover:bg-[#FAF9F8] ${
              subTab === 'wishlist' ? 'bg-[var(--theme-accent-soft)]/50' : ''
            }`}
          >
            <div className="text-[11px] font-medium text-[#605E5C]">
              {tr(language, {
                ru: 'В вишлисте',
                en: 'Wishlist',
                it: 'Lista desideri',
                es: 'Lista de deseos',
                de: 'Wunschliste',
              })}
            </div>
            <div className="mt-0.5 flex items-baseline justify-between gap-2">
              <span className="font-mono text-lg font-bold text-[#181917] tabular-nums">
                {wishlistItems.length}
              </span>
              <span className="font-mono text-xs font-semibold text-[var(--theme-accent)] tabular-nums">
                {formatCurrencyRub(totals.wishlistValue, language, currency)}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('out_of_stock')}
            className={`px-4 py-2.5 text-left transition-colors hover:bg-[#FAF9F8] ${
              subTab === 'out_of_stock' ? 'bg-[#FEF2F2]/70' : ''
            }`}
          >
            <div className="text-[11px] font-medium text-[#B91C1C]">
              {tr(language, {
                ru: 'Закончилось (0 на складе)',
                en: 'Out of stock (0)',
                it: 'Esauriti (0)',
                es: 'Agotados (0)',
                de: 'Aufgebraucht (0)',
              })}
            </div>
            <div className="mt-0.5 flex items-baseline justify-between gap-2">
              <span
                className={`font-mono text-lg font-bold tabular-nums ${
                  outOfStockItems.length > 0 ? 'text-[#B91C1C]' : 'text-[#181917]'
                }`}
              >
                {outOfStockItems.length}
              </span>
              <span className="font-mono text-xs text-[#605E5C] tabular-nums">
                ~{formatCurrencyRub(totals.outOfStockValue, language, currency)}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('ordered')}
            className={`px-4 py-2.5 text-left transition-colors hover:bg-[#FAF9F8] ${
              subTab === 'ordered' ? 'bg-[#FFFBEB]/70' : ''
            }`}
          >
            <div className="text-[11px] font-medium text-[#B45309]">
              {tr(language, {
                ru: 'Заказано (в пути)',
                en: 'Ordered (in transit)',
                it: 'Ordinati',
                es: 'Pedidos',
                de: 'Bestellt',
              })}
            </div>
            <div className="mt-0.5 flex items-baseline justify-between gap-2">
              <span className="font-mono text-lg font-bold text-[#B45309] tabular-nums">
                {orderedItems.length}
              </span>
              <span className="font-mono text-xs font-semibold text-[#B45309] tabular-nums">
                {formatCurrencyRub(totals.orderedValue, language, currency)}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('all')}
            className={`px-4 py-2.5 text-left transition-colors hover:bg-[#FAF9F8] ${
              subTab === 'all' ? 'bg-[var(--theme-accent-soft)]/50' : ''
            }`}
          >
            <div className="text-[11px] font-medium text-[#605E5C]">
              {tr(language, {
                ru: 'Все позиции',
                en: 'All items',
                it: 'Tutti gli articoli',
                es: 'Todos los artículos',
                de: 'Alle Positionen',
              })}
            </div>
            <div className="mt-0.5 flex items-baseline justify-between gap-2">
              <span className="font-mono text-lg font-bold text-[#181917] tabular-nums">
                {allProcurementItems.length}
              </span>
              <span className="font-mono text-xs font-semibold text-[#181917] tabular-nums">
                {formatCurrencyRub(totals.allValue, language, currency)}
              </span>
            </div>
          </button>
        </div>

        {/* Sub-Tabs & Search Ribbon */}
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between border-t border-[#D2D0CE] bg-[#F3F2F1] px-3 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  key: 'wishlist' as WishlistSubTab,
                  label: getIngredientStatusLabel('wishlist', language),
                  count: wishlistItems.length,
                },
                {
                  key: 'out_of_stock' as WishlistSubTab,
                  label: tr(language, {
                    ru: 'Закончилось',
                    en: 'Out of stock',
                    it: 'Esaurito',
                    es: 'Agotado',
                    de: 'Aufgebraucht',
                  }),
                  count: outOfStockItems.length,
                  danger: outOfStockItems.length > 0,
                },
                {
                  key: 'ordered' as WishlistSubTab,
                  label: getIngredientStatusLabel('ordered', language),
                  count: orderedItems.length,
                },
                {
                  key: 'all' as WishlistSubTab,
                  label: tr(language, {
                    ru: 'Все позиции',
                    en: 'All items',
                    it: 'Tutti',
                    es: 'Todos',
                    de: 'Alle',
                  }),
                  count: allProcurementItems.length,
                },
              ] as Array<{ key: WishlistSubTab; label: string; count: number; danger?: boolean }>
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSubTab(tab.key)}
                className={`inline-flex h-7 items-center gap-1.5 rounded border px-2.5 text-xs transition-colors whitespace-nowrap ${
                  subTab === tab.key
                    ? tab.danger
                      ? 'border-[#DC2626]/50 bg-[#FEF2F2] text-[#B91C1C] font-semibold'
                      : 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                    : tab.danger
                      ? 'border-[#FECACA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]'
                      : 'border-[#D2D0CE] bg-white text-[#252423] hover:bg-[#FAF9F8]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-80 tabular-nums">{tab.count}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleCompact}
              aria-pressed={isCompact}
              className={`inline-flex h-7 items-center gap-1.5 rounded border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                isCompact
                  ? 'border-[var(--theme-accent)]/50 bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                  : 'border-[#D2D0CE] bg-white text-[#252423] hover:bg-[#FAF9F8]'
              }`}
              title={tr(language, {
                ru: 'Переключить компактный табличный вид Excel',
                en: 'Toggle compact Excel spreadsheet view',
                it: 'Attiva/disattiva vista foglio Excel compatta',
                es: 'Alternar vista compacta tipo Excel',
                de: 'Kompakte Excel-Tabellenansicht umschalten',
              })}
            >
              <Table2 className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
              <span>
                {tr(language, {
                  ru: 'Компактный вид',
                  en: 'Compact View',
                  it: 'Vista compatta',
                  es: 'Vista compacta',
                  de: 'Kompaktansicht',
                })}
              </span>
            </button>

            {supplierOptions.length > 0 && (
              <UnifiedSelect
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                className="h-7 rounded border border-[#D2D0CE] bg-white px-2 text-xs text-[#252423] focus:border-[var(--theme-accent)] focus:outline-none"
              >
                <option value="all">
                  {tr(language, {
                    ru: 'Все магазины',
                    en: 'All stores',
                    it: 'Tutti i negozi',
                    es: 'Todas las tiendas',
                    de: 'Alle Shops',
                  })}
                </option>
                {supplierOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </UnifiedSelect>
            )}

            <div className="relative w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr(language, {
                  ru: 'Поиск в вишлисте…',
                  en: 'Search wishlist…',
                  it: 'Cerca…',
                  es: 'Buscar…',
                  de: 'Suchen…',
                })}
                className="h-7 w-full rounded border border-[#D2D0CE] bg-white pl-8 pr-7 text-xs text-[#181917] placeholder:text-[#8B8D87] focus:border-[var(--theme-accent)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#787A74] hover:bg-[#F1F1EE]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quick Inline Add to Wishlist Form */}
        {addFormOpen && (
          <form
            onSubmit={handleCreateWishlistItem}
            className="border-t border-[#D2D0CE] bg-[#FAF9F8] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#181917]">
                {tr(language, {
                  ru: 'Быстро добавить позицию в Вишлист',
                  en: 'Quick Add to Wishlist',
                  it: 'Aggiungi rapidamente ai desideri',
                  es: 'Añadir rápido a la lista de deseos',
                  de: 'Schnell zur Wunschliste hinzufügen',
                })}
              </span>
              <button
                type="button"
                onClick={() => setAddFormOpen(false)}
                className="rounded p-1 text-[#605E5C] hover:bg-[#EDEBE9]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
              <div className="lg:col-span-3">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, { ru: 'Название *', en: 'Name *', it: 'Nome *', es: 'Nombre *', de: 'Name *' })}
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Iso E Super, Бергамот…"
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">CAS / INCI</label>
                <input
                  type="text"
                  value={newCas}
                  onChange={(e) => setNewCas(e.target.value)}
                  placeholder="54464-57-2"
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 font-mono text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, { ru: 'Семейство', en: 'Family', it: 'Famiglia', es: 'Familia', de: 'Familie' })}
                </label>
                <UnifiedSelect
                  value={newFamily}
                  onChange={(e) => setNewFamily(e.target.value as OlfactoryFamilyKey)}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1.5 text-xs text-[#181917]"
                >
                  {OLFACTORY_FAMILIES.map((f) => (
                    <option key={f.key} value={f.key}>
                      {getOlfactoryFamilyLabel(f.key, language)}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>
              <div className="lg:col-span-1">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, { ru: 'Нота', en: 'Tier', it: 'Nota', es: 'Nota', de: 'Note' })}
                </label>
                <UnifiedSelect
                  value={newTier}
                  onChange={(e) => setNewTier(e.target.value as NoteTier)}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1.5 text-xs text-[#181917]"
                >
                  {NOTE_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {getNoteTierLabel(tier, language)}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>
              <div className="lg:col-span-2 grid grid-cols-2 gap-1.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                    {tr(language, { ru: 'Объём', en: 'Qty', it: 'Q.tà', es: 'Cant.', de: 'Menge' })}
                  </label>
                  <NumericDraftInput
                    min={0.1}
                    step={1}
                    value={newQty}
                    onChangeNumber={setNewQty}
                    className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1.5 font-mono text-xs text-[#181917]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                    {tr(language, { ru: 'Ед.', en: 'Unit', it: 'U.', es: 'Un.', de: 'Einh.' })}
                  </label>
                  <UnifiedSelect
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value as MeasurementUnit)}
                    className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1.5 text-xs text-[#181917]"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {formatUnit(u, language)}
                      </option>
                    ))}
                  </UnifiedSelect>
                </div>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, {
                    ru: `Цена (${currencySymbol})`,
                    en: `Price (${currencySymbol})`,
                    it: `Prezzo (${currencySymbol})`,
                    es: `Precio (${currencySymbol})`,
                    de: `Preis (${currencySymbol})`,
                  })}
                </label>
                <NumericDraftInput
                  min={0}
                  step={50}
                  emptyWhenZero
                  value={newPrice}
                  onChangeNumber={setNewPrice}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 font-mono text-xs text-[#181917]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, { ru: 'Магазин', en: 'Store', it: 'Negozio', es: 'Tienda', de: 'Shop' })}
                </label>
                <input
                  type="text"
                  value={newSupplier}
                  onChange={(e) => setNewSupplier(e.target.value)}
                  placeholder={defaultStore.name}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917]"
                />
              </div>
              <div className="sm:col-span-6">
                <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                  {tr(language, { ru: 'Ссылка на товар', en: 'Product URL', it: 'URL prodotto', es: 'URL producto', de: 'Produkt-URL' })}
                </label>
                <input
                  type="url"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 font-mono text-xs text-[var(--theme-accent)]"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="w-full rounded bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--theme-accent-hover)]"
                >
                  {tr(language, { ru: 'Сохранить', en: 'Save', it: 'Salva', es: 'Guardar', de: 'Speichern' })}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'В каком проекте хочу использовать',
                  en: 'Planned for project',
                  it: 'Per quale progetto',
                  es: 'En qué proyecto usar',
                  de: 'Geplant für Projekt',
                })}
              </label>
              <ProjectUsagePicker
                mode="planned"
                variant="form"
                language={language}
                projects={projects}
                selectedProjectIds={newPlannedProjectIds}
                note={newPlannedProjectNote}
                onChange={({ projectIds, note }) => {
                  setNewPlannedProjectIds(projectIds);
                  setNewPlannedProjectNote(note);
                }}
              />
            </div>
          </form>
        )}
      </div>

      {/* Items List */}
      {activeList.length === 0 ? (
        <div
          className={
            embedded
              ? 'border-t border-[#D2D0CE] rounded-b-lg bg-white p-10 text-center space-y-2.5'
              : 'rounded-lg border border-[#D2D0CE] bg-white p-10 text-center space-y-2.5'
          }
        >
          <ShoppingBag className="mx-auto h-7 w-7 text-[#8B8D87]" />
          <p className="text-sm font-semibold text-[#181917]">
            {subTab === 'wishlist'
              ? tr(language, {
                  ru: 'В вишлисте «Хочу купить» пока нет позиций',
                  en: 'Your wishlist is empty',
                  it: 'La lista desideri è vuota',
                  es: 'Tu lista de deseos está vacía',
                  de: 'Die Wunschliste ist leer',
                })
              : tr(language, {
                  ru: 'В этом списке пока нет позиций',
                  en: 'No items in this view yet',
                  it: 'Nessuna voce in questa vista',
                  es: 'Aún no hay artículos en esta lista',
                  de: 'Noch keine Einträge in dieser Ansicht',
                })}
          </p>
          <p className="text-xs text-[#605E5C] max-w-md mx-auto">
            {subTab === 'wishlist'
              ? tr(language, {
                  ru: 'Добавьте нужный ингредиент кнопкой «Добавить в вишлист» или выберите статус «Хочу купить» в каталоге.',
                  en: 'Add an ingredient using «Add to wishlist» above or set its status to Wishlist in the catalog.',
                  it: 'Aggiungi un ingrediente con il pulsante sopra o imposta lo stato «Da acquistare».',
                  es: 'Añade un ingrediente con el botón de arriba o cambia su estado a Lista de deseos.',
                  de: 'Fügen Sie oben einen Rohstoff hinzu oder setzen Sie den Status auf Wunschliste.',
                })
              : tr(language, {
                  ru: 'Добавьте нужный ингредиент в вишлист кнопкой выше или нажмите «Закончился» на любом сырье со склада, чтобы быстро перезаказать его.',
                  en: 'Add a material to your wishlist above or click "Out of stock" on any inventory item to reorder it cleanly.',
                  it: 'Aggiungi un ingrediente alla lista desideri sopra o clicca "Esaurito" su una materia prima per riordinarla.',
                  es: 'Añade un ingrediente arriba o haz clic en "Agotado" en cualquier materia prima para reponerla.',
                  de: 'Fügen Sie oben einen Rohstoff hinzu oder klicken Sie im Lager auf „Aufgebraucht“, um ihn nachzubestellen.',
                })}
          </p>
        </div>
      ) : isCompact ? (
        <WishlistExcelSheet
          embedded={embedded}
          ingredients={activeList}
          projects={projects}
          estimates={estimates}
          language={language}
          currency={currency}
          onUpdateIngredient={onUpdateIngredient}
          onDeleteIngredient={onDeleteIngredient}
          onOpenReorder={(ing) => setReorderTarget(ing)}
          onMarkPurchasedToStock={(ing) => handleMarkPurchasedToStock(ing)}
          onReceiveOrderedToStock={(ing) => {
            setStockTarget(ing);
            setStockLocationDraft(ing.storageLocation || '');
          }}
          onAddToEstimate={
            projects.length > 0
              ? (ing) => {
                  setEstimateTarget(ing);
                  setEstimateProjectId(
                    ing.plannedProjectIds?.[0] || ing.usedInProjectIds?.[0] || projects[0].id
                  );
                  setEstimateQty(String(ing.quantityGrams || 10));
                }
              : undefined
          }
          onToast={onToast}
        />
      ) : (
        <div
          className={
            embedded
              ? 'border-t border-[#D2D0CE] rounded-b-lg bg-white overflow-hidden'
              : 'rounded-lg border border-[#D2D0CE] bg-white overflow-hidden'
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#D2D0CE] bg-[#FAF9F8] text-left text-[11px] font-semibold text-[#605E5C]">
                  <th className="px-3.5 py-2.5">
                    {tr(language, { ru: 'Ингредиент', en: 'Ingredient', it: 'Ingrediente', es: 'Ingrediente', de: 'Rohstoff' })}
                  </th>
                  <th className="px-3 py-2.5 w-32">
                    {tr(language, { ru: 'Статус', en: 'Status', it: 'Stato', es: 'Estado', de: 'Status' })}
                  </th>
                  <th className="px-3 py-2.5 w-56">
                    {tr(language, {
                      ru: 'В проекте',
                      en: 'For project',
                      it: 'Per progetto',
                      es: 'Para proyecto',
                      de: 'Für Projekt',
                    })}
                  </th>
                  <th className="px-3 py-2.5 w-36 text-right">
                    {tr(language, { ru: 'Фасовка и цена', en: 'Pack & Price', it: 'Formato e Prezzo', es: 'Envase y Precio', de: 'Gebinde & Preis' })}
                  </th>
                  <th className="px-3 py-2.5 w-52">
                    {tr(language, { ru: 'Магазин и ссылка', en: 'Store & Link', it: 'Negozio e Link', es: 'Tienda y Enlace', de: 'Shop & Link' })}
                  </th>
                  <th className="px-3.5 py-2.5 text-right w-64">
                    {tr(language, { ru: 'Действия', en: 'Actions', it: 'Azioni', es: 'Acciones', de: 'Aktionen' })}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1DFDD]">
                {activeList.map((ing) => {
                  const isDepleted = isIngredientOutOfStock(ing);
                  const safeUrl = toSafeHttpUrl(ing.purchaseUrl);
                  const unitLabel = formatUnit(ing.unit, language);
                  const unitPrice =
                    ing.quantityGrams > 0 && ing.priceTotal > 0
                      ? ing.priceTotal / ing.quantityGrams
                      : 0;

                  return (
                    <tr key={ing.id} className="hover:bg-[#FAF9F8] transition-colors">
                      <td className="px-3.5 py-2.5 align-top">
                        <div className="font-semibold text-[#181917]">{ing.name}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[#605E5C]">
                          {ing.inciOrCas && <span className="font-mono">{ing.inciOrCas}</span>}
                          <span>
                            {getOlfactoryFamilyLabel(ing.family, language)} ·{' '}
                            {getNoteTierLabel(ing.tier, language)}
                          </span>
                          {ing.dilutionPercent < 100 && (
                            <span className="font-mono">{ing.dilutionPercent}%</span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 align-top whitespace-nowrap">
                        {isDepleted ? (
                          <span className="inline-flex items-center gap-1 rounded border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            <span>
                              {tr(language, {
                                ru: 'Закончилось (0)',
                                en: 'Out (0)',
                                it: 'Esaurito (0)',
                                es: 'Agotado (0)',
                                de: 'Leer (0)',
                              })}
                            </span>
                          </span>
                        ) : ing.status === 'ordered' ? (
                          <span className="inline-flex items-center rounded border border-amber-200 bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
                            {getIngredientStatusLabel('ordered', language)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded border border-[#C8D7EC] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#185ABD]">
                            {getIngredientStatusLabel('wishlist', language)}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-2.5 align-top">
                        <ProjectUsagePicker
                          mode={isDepleted ? 'used' : 'planned'}
                          variant="inline"
                          language={language}
                          projects={projects}
                          estimates={estimates}
                          ingredient={ing}
                          selectedProjectIds={
                            isDepleted
                              ? ing.usedInProjectIds || []
                              : ing.plannedProjectIds || []
                          }
                          note={
                            isDepleted
                              ? ing.usedInProjectNote || ''
                              : ing.plannedProjectNote || ''
                          }
                          onChange={({ projectIds, note }) =>
                            onUpdateIngredient(
                              isDepleted
                                ? {
                                    ...ing,
                                    usedInProjectIds: projectIds,
                                    usedInProjectNote: note,
                                  }
                                : {
                                    ...ing,
                                    plannedProjectIds: projectIds,
                                    plannedProjectNote: note,
                                  }
                            )
                          }
                        />
                      </td>

                      <td className="px-3 py-2.5 align-top text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-[#181917]">
                          {ing.quantityGrams} {unitLabel} ·{' '}
                          {ing.priceTotal > 0
                            ? formatCurrencyRub(ing.priceTotal, language, currency)
                            : '—'}
                        </div>
                        {unitPrice > 0 && (
                          <div className="text-[10.5px] text-[#605E5C]">
                            {formatCurrencyDecimal(unitPrice, language, currency)}/{unitLabel}
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-2.5 align-top">
                        <div className="flex items-center gap-1.5">
                          <Store className="h-3.5 w-3.5 text-[#787A74] shrink-0" />
                          <span className="truncate max-w-[130px] text-[#252423] font-medium">
                            {ing.supplier || '—'}
                          </span>
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 rounded border border-[#D2D0CE] bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--theme-accent)] hover:bg-[#F3F2F1] shrink-0"
                              title={safeUrl}
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>
                                {tr(language, {
                                  ru: 'Сайт',
                                  en: 'Open',
                                  it: 'Apri',
                                  es: 'Abrir',
                                  de: 'Link',
                                })}
                              </span>
                            </a>
                          )}
                        </div>
                      </td>

                      <td className="px-3.5 py-2.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {(isDepleted || ing.status === 'wishlist') && (
                            <button
                              type="button"
                              onClick={() => setReorderTarget(ing)}
                              className="inline-flex items-center gap-1 rounded bg-[var(--theme-accent)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[var(--theme-accent-hover)] transition-colors"
                            >
                              <RotateCcw className="h-3 w-3 shrink-0" />
                              <span>
                                {tr(language, {
                                  ru: isDepleted ? 'Перезаказать' : 'Заказать',
                                  en: isDepleted ? 'Reorder' : 'Order',
                                  it: 'Riordina',
                                  es: 'Pedir',
                                  de: 'Bestellen',
                                })}
                              </span>
                            </button>
                          )}

                          {ing.status === 'ordered' && (
                            <button
                              type="button"
                              onClick={() => {
                                setStockTarget(ing);
                                setStockLocationDraft(ing.storageLocation || '');
                              }}
                              className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#15803D] hover:bg-emerald-100 transition-colors"
                            >
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span>
                                {tr(language, {
                                  ru: 'На склад',
                                  en: 'To stock',
                                  it: 'In magazzino',
                                  es: 'Al stock',
                                  de: 'Ins Lager',
                                })}
                              </span>
                            </button>
                          )}

                          {ing.status === 'wishlist' && (
                            <button
                              type="button"
                              onClick={() => handleMarkPurchasedToStock(ing)}
                              className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-[#ECFDF5] px-2 py-1 text-[11px] font-medium text-[#15803D] hover:bg-emerald-100 transition-colors"
                              title={tr(language, {
                                ru: 'Отметить купленным и перенести на склад',
                                en: 'Mark purchased and move to stock',
                                it: 'Segna acquistato',
                                es: 'Marcar comprado',
                                de: 'Als gekauft ins Lager',
                              })}
                            >
                              <Check className="h-3 w-3 shrink-0" />
                              <span>
                                {tr(language, {
                                  ru: 'Куплено',
                                  en: 'Bought',
                                  it: 'Preso',
                                  es: 'Comprado',
                                  de: 'Gekauft',
                                })}
                              </span>
                            </button>
                          )}

                          {projects.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setEstimateTarget(ing);
                                setEstimateProjectId(
                                  ing.plannedProjectIds?.[0] ||
                                    ing.usedInProjectIds?.[0] ||
                                    projects[0].id
                                );
                                setEstimateQty(String(ing.quantityGrams || 10));
                              }}
                              className="rounded border border-[#D2D0CE] bg-white p-1 text-[#575955] hover:bg-[#F3F2F1] hover:text-[#181917]"
                              title={tr(language, {
                                ru: 'Добавить в смету проекта',
                                en: 'Add to project estimate',
                                it: 'Aggiungi al budget',
                                es: 'Añadir al presupuesto',
                                de: 'Zum Budget hinzufügen',
                              })}
                            >
                              <ShoppingCart className="h-3.5 w-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onDeleteIngredient(ing.id)}
                            className="rounded border border-[#D2D0CE] bg-white p-1 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                            title={tr(language, {
                              ru: 'Удалить из базы',
                              en: 'Delete from catalog',
                              it: 'Elimina',
                              es: 'Eliminar',
                              de: 'Löschen',
                            })}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reorder Ingredient Menu */}
      <ReorderIngredientModal
        ingredient={reorderTarget}
        language={language}
        currency={currency}
        projects={projects}
        supplierStores={supplierStores}
        onClose={() => setReorderTarget(null)}
        onUpdateIngredient={onUpdateIngredient}
        onAddEstimateItem={onAddEstimateItem}
        onAddPurchaseRecord={onAddPurchaseRecord}
        onToast={onToast}
      />

      {/* Move Ordered Item to Stock Prompt */}
      {stockTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181917]/40 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setStockTarget(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleMarkPurchasedToStock(stockTarget, stockLocationDraft);
              setStockTarget(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[#E4E4E0] bg-white p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#181917]">
                {tr(language, {
                  ru: 'Принять на склад',
                  en: 'Receive to Stock',
                  it: 'Ricevi in Magazzino',
                  es: 'Recibir en Stock',
                  de: 'Ins Lager aufnehmen',
                })}
              </h3>
              <button
                type="button"
                onClick={() => setStockTarget(null)}
                className="rounded p-1 text-[#575955] hover:bg-[#F1F1EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#605E5C]">
              <strong className="text-[#181917]">{stockTarget.name}</strong> (+{stockTarget.quantityGrams}{' '}
              {formatUnit(stockTarget.unit, language)})
            </p>
            <div>
              <label className="block text-xs font-medium text-[#575955] mb-1">
                {tr(language, {
                  ru: 'Место хранения',
                  en: 'Storage location',
                  it: 'Posizione',
                  es: 'Ubicación',
                  de: 'Lagerort',
                })}
              </label>
              <input
                type="text"
                autoFocus
                value={stockLocationDraft}
                onChange={(e) => setStockLocationDraft(e.target.value)}
                placeholder={tr(language, {
                  ru: 'Шкаф А · Полка 1',
                  en: 'Shelf A1',
                  it: 'Scaffale A1',
                  es: 'Estante A1',
                  de: 'Regal A1',
                })}
                className="w-full rounded-lg border border-[#D2D0CE] px-3 py-2 text-sm text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStockTarget(null)}
                className="rounded-lg border border-[#D2D0CE] px-4 py-2 text-xs font-medium text-[#181917]"
              >
                {tr(language, { ru: 'Отмена', en: 'Cancel', it: 'Annulla', es: 'Cancelar', de: 'Abbrechen' })}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--theme-accent-hover)]"
              >
                {tr(language, {
                  ru: 'Добавить на склад',
                  en: 'Add to stock',
                  it: 'Aggiungi a magazzino',
                  es: 'Añadir al stock',
                  de: 'Ins Lager',
                })}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Add to Estimate Modal */}
      {estimateTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181917]/40 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEstimateTarget(null)}
        >
          <form
            onSubmit={handleConfirmEstimate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[#E4E4E0] bg-white p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#181917]">
                {tr(language, {
                  ru: 'Добавить в смету проекта',
                  en: 'Add to Project Estimate',
                  it: 'Aggiungi al Budget Progetto',
                  es: 'Añadir al Presupuesto',
                  de: 'Zum Projektbudget hinzufügen',
                })}
              </h3>
              <button
                type="button"
                onClick={() => setEstimateTarget(null)}
                className="rounded p-1 text-[#575955] hover:bg-[#F1F1EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#605E5C]">
              <strong className="text-[#181917]">{estimateTarget.name}</strong>
            </p>
            <div>
              <label className="block text-xs font-medium text-[#575955] mb-1">
                {tr(language, { ru: 'Проект', en: 'Project', it: 'Progetto', es: 'Proyecto', de: 'Projekt' })}
              </label>
              <UnifiedSelect
                value={estimateProjectId}
                onChange={(e) => setEstimateProjectId(e.target.value)}
                className="w-full rounded-lg border border-[#D2D0CE] px-3 py-2 text-sm text-[#181917]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.title}
                  </option>
                ))}
              </UnifiedSelect>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#575955] mb-1">
                {tr(language, {
                  ru: `Количество (${formatUnit(estimateTarget.unit, language)})`,
                  en: `Quantity (${formatUnit(estimateTarget.unit, language)})`,
                  it: `Quantità (${formatUnit(estimateTarget.unit, language)})`,
                  es: `Cantidad (${formatUnit(estimateTarget.unit, language)})`,
                  de: `Menge (${formatUnit(estimateTarget.unit, language)})`,
                })}
              </label>
              <input
                type="number"
                min={0.1}
                step="any"
                value={estimateQty}
                onChange={(e) => setEstimateQty(e.target.value)}
                className="w-full rounded-lg border border-[#D2D0CE] px-3 py-2 font-mono text-sm tabular-nums text-[#181917]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEstimateTarget(null)}
                className="rounded-lg border border-[#D2D0CE] px-4 py-2 text-xs font-medium text-[#181917]"
              >
                {tr(language, { ru: 'Отмена', en: 'Cancel', it: 'Annulla', es: 'Cancelar', de: 'Abbrechen' })}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--theme-accent-hover)]"
              >
                {tr(language, { ru: 'Добавить', en: 'Add', it: 'Aggiungi', es: 'Añadir', de: 'Hinzufügen' })}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Store Price Refresh Modal */}
      {priceRefreshOpen && onBulkUpdateIngredients && (
        <BulkStorePriceRefreshModal
          open={priceRefreshOpen}
          onClose={() => setPriceRefreshOpen(false)}
          ingredients={allProcurementItems}
          filteredIngredients={activeList}
          supplierStores={supplierStores}
          language={language}
          currency={currency}
          onApplyUpdates={(updatedItems) => {
            onBulkUpdateIngredients(updatedItems);
            onToast?.(
              tr(language, {
                ru: `Обновлены цены у ${updatedItems.length} позиций`,
                en: `Updated prices for ${updatedItems.length} items`,
                it: `Prezzi aggiornati per ${updatedItems.length} voci`,
                es: `Precios actualizados para ${updatedItems.length} artículos`,
                de: `Preise für ${updatedItems.length} Positionen aktualisiert`,
              })
            );
          }}
        />
      )}
    </div>
  );
}
