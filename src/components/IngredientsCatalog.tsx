import {
  Check,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  ClipboardCopy,
  ClipboardPaste,
  Columns3,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  Heart,
  Loader2,
  Lock,
  MapPin,
  PackageX,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingCart,
  Store,
  Table2,
  Tag,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  DEFAULT_INGREDIENT_VISIBLE_COLUMNS,
  IngredientsExcelSheet,
} from './ExcelSpreadsheetViews';
import { NumericDraftInput } from './NumericDraftInput';
import type {
  IngredientColumnKey,
  IngredientVisibleColumns,
} from './ExcelSpreadsheetViews';
import {
  DEFAULT_VIEW_SETTINGS,
  FAMILY_HEX_MAP,
  formatUnit,
  getCurrencySymbol,
  getIngredientOriginLabel,
  getIngredientStatusLabel,
  getNoteTierLabel,
  getOlfactoryFamilyLabel,
  getSillageLabel,
  OLFACTORY_FAMILIES,
  STARTER_INGREDIENT_TAGS,
} from '../data/constants';
import { tr } from '../data/i18n';
import { inferMaterialOlfactoryFamily } from '../data/fraterworksProfiles';
import { resolveIfraStandard } from '../data/ifraStandards';
import type {
  AppCurrency,
  AppLanguage,
  Ingredient,
  IngredientFilters,
  IngredientOrigin,
  IngredientStatus,
  LibraryIngredient,
  MeasurementUnit,
  NoteTier,
  OlfactoryFamilyKey,
  PerfumeProject,
  ProjectEstimateItem,
  PurchaseRecord,
  SillageLevel,
  SupplierStore,
  ViewSettings,
} from '../types/perfume';
import {
  formatCurrencyDecimal,
  formatCurrencyRub,
  getIngredientProjectUsageSummary,
  isIngredientOutOfStock,
  isIngredientRunningLow,
} from '../utils/calculations';
import {
  buildRfShopSearchUrl,
  buildStoreOlfactoryNotes,
  buildSupplierSearchUrl,
  DEFAULT_SUPPLIER_STORES,
  extractCasNumber,
  fetchStoreProductDetails,
  findMatchingInStockPack,
  findMatchingLibraryIngredient,
  getDefaultSupplierStore,
  isParfclubUrl,
  parseDilutionFromName,
  pickBestRfShopMatch,
  pickPreferredRfPack,
  RF_SHOP_SUPPLIER_NAME,
  searchAllSupplierStores,
  toSafeHttpUrl,
} from '../utils/shopLinks';
import type {
  MultiStoreSearchEntry,
  RfShopProductMatch,
  StoreProductDetails,
} from '../utils/shopLinks';
import { generateId, todayIsoDate } from '../utils/storage';
import { BulkStorePriceRefreshModal } from './BulkStorePriceRefreshModal';
import { ProjectUsagePicker } from './ProjectUsagePicker';
import { ReorderIngredientModal } from './ReorderIngredientModal';
import { UnifiedSelect } from './UnifiedSelect';
import { WishlistTabView } from './WishlistTabView';

interface IngredientsCatalogProps {
  ingredients: Ingredient[];
  filteredIngredients: Ingredient[];
  library?: LibraryIngredient[];
  projects: PerfumeProject[];
  purchases?: PurchaseRecord[];
  priceFluctuationThreshold?: number;
  onChangePriceFluctuationThreshold?: (pct: number) => void;
  viewSettings?: ViewSettings;
  language?: AppLanguage;
  currency?: AppCurrency;
  filters: IngredientFilters;
  onChangeFilters: (patch: Partial<IngredientFilters>) => void;
  onResetFilters: () => void;
  activeFiltersCount: number;
  statusCounts: {
    all: number;
    in_stock: number;
    wishlist: number;
    ordered: number;
  };
  filterPaneOpen: boolean;
  onToggleFilterPane: () => void;
  onAddIngredient: (ing: Ingredient) => void;
  onUpdateIngredient: (
    ing: Ingredient,
    options?: { silent?: boolean; coalesceKey?: string }
  ) => void;
  onBulkUpdateIngredients?: (updatedItems: Ingredient[]) => void;
  onToast?: (message: string) => void;
  onDeleteIngredient: (id: string) => void;
  onAddPurchaseRecord: (record: PurchaseRecord) => void;
  onAddEstimateItem: (item: ProjectEstimateItem) => void;
  estimates?: ProjectEstimateItem[];
  availableTags?: string[];
  tagCounts?: Record<string, number>;
  onCreateTag?: (tag: string) => void;
  onDeleteTag?: (tag: string) => void;
  criticalStockGrams?: number;
  onChangeCriticalStockGrams?: (grams: number) => void;
  autoFillRfShopUrl?: boolean;
  supplierStores?: SupplierStore[];
  onOpenSuppliersManager?: () => void;
  onOpenWishlistTab?: () => void;
  onOpenBudget?: () => void;
  compactView?: boolean;
  onToggleCompactView?: () => void;
  topFilterSlot?: ReactNode;
}

const EMPTY_FORM: Omit<Ingredient, 'id' | 'createdAt'> = {
  name: '',
  inciOrCas: '',
  family: 'woody',
  tier: 'heart',
  origin: 'natural',
  status: 'wishlist',
  dilutionPercent: 100,
  solventNote: '',
  unit: 'г',
  quantityGrams: 10,
  remainingGrams: undefined,
  priceTotal: 0,
  longevityLabel: '',
  sillage: 'moderate',
  ifraLimitPercent: undefined,
  supplier: '',
  purchaseUrl: '',
  purchaseDate: '',
  storageLocation: '',
  bottleLabel: '',
  plannedProjectIds: [],
  plannedProjectNote: '',
  usedInProjectIds: [],
  usedInProjectNote: '',
  olfactoryNotes: '',
  tags: [],
};

interface IngredientsCatalogText {
  gUnit: string;
  defaultSolventNote: string;
  defaultLongevityLabel: string;
  supplierNotSet: string;
  movedFromWishlistNote: string;
  storePrefix: string;
  copyManualHint: string;
  clipboardEmptyHint: string;
  clipboardBlockedHint: string;
  pasteFieldHint: string;
  title: string;
  subtitle: string;
  exportExcelTitle: string;
  exportExcelAria: string;
  exportExcelBtn: string;
  addToWishlistBtn: string;
  addToStockBtn: string;
  allTab: string;
  filtersTitle: string;
  filtersBtn: string;
  resetBtn: string;
  wishlistLabel: string;
  searchPlaceholder: string;
  emptyTitle: string;
  emptySubtitle: string;
  resetAllFiltersBtn: string;
  colIngredient: string;
  colFamilyTier: string;
  colLongevitySillage: string;
  colMaxPct: string;
  colUnitPrice: string;
  colStorePurchased: string;
  colStorage: string;
  colStatus: string;
  colActions: string;
  dilShort: string;
  leftShort: string;
  belowGrams: (g: number) => string;
  sillagePrefix: string;
  packShort: string;
  storeNotSet: string;
  notPurchased: string;
  boughtTitle: string;
  boughtBtn: string;
  addToEstimateTitle: string;
  addToEstimateAria: (name: string) => string;
  editTitle: string;
  editAria: (name: string) => string;
  deleteTitle: string;
  deleteAria: (name: string) => string;
  scentProfileLabel: string;
  noDescriptionYet: string;
  storeColon: string;
  storeNamePlaceholder: string;
  storeForAria: (name: string) => string;
  urlColon: string;
  urlPlaceholder: string;
  urlForAria: (name: string) => string;
  pasteUrlTitle: string;
  pasteBtn: string;
  copyUrlTitle: string;
  copiedBtn: string;
  copyBtn: string;
  estModalTitle: string;
  estModalIngLabel: string;
  estModalProjectLabel: string;
  estModalReqQty: (unit: string) => string;
  cancelBtn: string;
  addToEstSubmit: string;
  editIngTitle: string;
  newIngTitle: string;
  closeFormAria: string;
  ingNameLabel: string;
  ingNamePlaceholder: string;
  statusLabel: string;
  familyLabel: string;
  tierLabel: string;
  originLabel: string;
  longevityLabel: string;
  longevityPlaceholder: string;
  sillageLabel: string;
  packSizeLabel: string;
  unitLabel: string;
  packPriceLabel: (sym: string) => string;
  dilutionPctLabel: string;
  remainingLabel: (unit: string) => string;
  maxIfraLabel: string;
  ifraPlaceholder: string;
  supplierFieldLabel: string;
  supplierPlaceholder: string;
  lastPurchaseDateLabel: string;
  purchaseUrlLabel: string;
  storageLocationLabel: string;
  storagePlaceholder: string;
  scentNotesLabel: string;
  scentNotesPlaceholder: string;
  saveChangesBtn: string;
  addIngBtn: string;
  priceMonitorTitle: string;
  priceMonitorHikes: (count: number) => string;
  priceMonitorDrops: (count: number) => string;
  priceThresholdLabel: string;
  filterPriceAlertsBtn: (count: number) => string;
  showAllItemsBtn: string;
  priceUpAlert: (pct: string) => string;
  priceDownAlert: (pct: string) => string;
  prevPriceShort: string;
  priceAlertBannerUp: (pct: string, prev: string, curr: string, meta: string) => string;
  priceAlertBannerDown: (pct: string, prev: string, curr: string, meta: string) => string;
  priceHistoryBtn: (count: number) => string;
  priceHistoryColDate: string;
  priceHistoryColStore: string;
  priceHistoryColQty: string;
  priceHistoryColUnitPrice: string;
  priceHistoryColTotal: string;
  priceHistoryDirectEditNote: string;
  priceHistoryCatalogNow: string;
  tagsBarTitle: string;
  tagsAllBtn: string;
  newTagPlaceholder: string;
  createTagBtn: string;
  manageTagsBtn: string;
  doneManageTagsBtn: string;
  deleteTagAria: (tag: string) => string;
  tagMatchAny: string;
  tagMatchAll: string;
  cardTagsBtn: string;
  cardTagInputPlaceholder: string;
  cardTagAssignLabel: string;
  modalTagsLabel: string;
  modalTagAddBtn: string;
  modalTagPlaceholder: string;
  starterSuggestionsLabel: string;
  criticalMonitorTitle: string;
  criticalMonitorCount: (count: number) => string;
  criticalMonitorAllOk: (grams: number) => string;
  criticalThresholdLabel: string;
  filterCriticalBtn: (count: number) => string;
  showAllStockBtn: string;
  detailsBtn: string;
  hideDetailsBtn: string;
  expandAllBtn: string;
  collapseAllBtn: string;
  colStockVolume: string;
  runningLowBadge: string;
  bottleLabelInputLabel: string;
  bottleLabelPlaceholder: string;
  openUrlTitle: string;
}

const ING_CATALOG_TEXT: Record<AppLanguage, IngredientsCatalogText> = {
  ru: {
    gUnit: 'г',
    defaultSolventNote: 'Чистый 100%',
    defaultLongevityLabel: '4–8 ч (средняя)',
    supplierNotSet: 'Не указан',
    movedFromWishlistNote: 'Переведено из списка покупок в наличие',
    storePrefix: 'Магазин',
    copyManualHint: 'Скопируйте ссылку вручную из поля ввода.',
    clipboardEmptyHint: 'Буфер обмена пуст — вставьте ссылку через Ctrl+V в поле.',
    clipboardBlockedHint: 'Браузер ограничил доступ к буферу — вставьте ссылку через Ctrl+V прямо в поле.',
    pasteFieldHint: 'Вставьте ссылку в поле с помощью Ctrl+V.',
    title: 'База ингредиентов',
    subtitle: 'Учёт купленного сырья, вишлиста покупок, магазинов, ссылок, IFRA-лимитов и мест хранения.',
    exportExcelTitle: 'Скачать таблицу ингредиентов в формате Excel (.xlsx)',
    exportExcelAria: 'Экспорт в Excel (.xlsx)',
    exportExcelBtn: 'Экспорт в Excel (.xlsx)',
    addToWishlistBtn: 'В список покупок',
    addToStockBtn: 'Добавить в наличие',
    allTab: 'Все',
    filtersTitle: 'Показать или скрыть боковую панель фильтров',
    filtersBtn: 'Фильтры',
    resetBtn: 'Сбросить',
    wishlistLabel: 'Вишлист:',
    searchPlaceholder: 'Название, магазин, CAS...',
    emptyTitle: 'Ингредиенты не найдены',
    emptySubtitle: 'Попробуйте сбросить фильтры или добавьте новый материал в базу.',
    resetAllFiltersBtn: 'Сбросить все фильтры',
    colIngredient: 'Ингредиент',
    colFamilyTier: 'Категория · Нота',
    colLongevitySillage: 'Стойкость · Шлейф',
    colMaxPct: 'Макс. %',
    colUnitPrice: 'Цена / ед.',
    colStorePurchased: 'Магазин · Закупка',
    colStorage: 'Хранение',
    colStatus: 'Статус',
    colActions: 'Действия',
    dilShort: 'Развед.',
    leftShort: 'ост.',
    belowGrams: (g) => ` · ниже ${g} г`,
    sillagePrefix: 'Шлейф:',
    packShort: 'уп.',
    storeNotSet: 'Магазин не указан',
    notPurchased: 'Не куплен',
    boughtTitle: 'Отметить как купленное и записать в журнал покупок',
    boughtBtn: 'Куплено',
    addToEstimateTitle: 'Добавить в смету проекта',
    addToEstimateAria: (name) => `Добавить ${name} в смету`,
    editTitle: 'Редактировать',
    editAria: (name) => `Редактировать ${name}`,
    deleteTitle: 'Удалить',
    deleteAria: (name) => `Удалить ${name}`,
    scentProfileLabel: 'Описание аромата: ',
    noDescriptionYet: 'Описание пока не добавлено.',
    storeColon: 'Магазин:',
    storeNamePlaceholder: 'Имя магазина...',
    storeForAria: (name) => `Магазин для ${name}`,
    urlColon: 'Ссылка:',
    urlPlaceholder: 'Вставьте URL товара (Ctrl+V)...',
    urlForAria: (name) => `Ссылка на покупку ${name}`,
    pasteUrlTitle: 'Вставить ссылку из буфера обмена',
    pasteBtn: 'Вставить',
    copyUrlTitle: 'Скопировать ссылку в буфер обмена',
    copiedBtn: 'Скопировано',
    copyBtn: 'Копировать',
    estModalTitle: 'Добавить в смету проекта',
    estModalIngLabel: 'Ингредиент:',
    estModalProjectLabel: 'Проект',
    estModalReqQty: (unit) => `Требуемое количество (${unit})`,
    cancelBtn: 'Отмена',
    addToEstSubmit: 'Добавить в смету',
    editIngTitle: 'Редактировать ингредиент',
    newIngTitle: 'Новый ингредиент',
    closeFormAria: 'Закрыть форму',
    ingNameLabel: 'Название ингредиента *',
    ingNamePlaceholder: 'Напр.: Ветивер Гаити ЭМ',
    statusLabel: 'Статус',
    familyLabel: 'Категория аромата',
    tierLabel: 'Уровень пирамиды',
    originLabel: 'Происхождение',
    longevityLabel: 'Стойкость',
    longevityPlaceholder: 'Напр.: 12–24 ч (высокая)',
    sillageLabel: 'Шлейф',
    packSizeLabel: 'Фасовка',
    unitLabel: 'Ед. изм.',
    packPriceLabel: (sym) => `Цена уп. (${sym})`,
    dilutionPctLabel: 'Разведение (%)',
    remainingLabel: (unit) => `Остаток (${unit})`,
    maxIfraLabel: 'Макс. % (IFRA)',
    ifraPlaceholder: 'Напр.: 0.4',
    supplierFieldLabel: 'Название магазина (поставщик)',
    supplierPlaceholder: 'Напр.: AromaLab / PerfumeSupplies',
    lastPurchaseDateLabel: 'Дата последней закупки',
    purchaseUrlLabel: 'Ссылка на покупку (URL)',
    storageLocationLabel: 'Место хранения',
    storagePlaceholder: 'Напр.: Холодильник +4°C, полка 2 / Шкаф B1, тёмное стекло',
    scentNotesLabel: 'Описание аромата и личные заметки (во всю ширину)',
    scentNotesPlaceholder: 'Какие грани раскрываются на блоттере, с чем хорошо сочетается...',
    saveChangesBtn: 'Сохранить изменения',
    addIngBtn: 'Добавить ингредиент',
    priceMonitorTitle: 'Динамика закупочных цен с прошлой записи',
    priceMonitorHikes: (count) => `рост: ${count}`,
    priceMonitorDrops: (count) => `снижение: ${count}`,
    priceThresholdLabel: 'Порог:',
    filterPriceAlertsBtn: (count) => `Только с изменением цены (${count})`,
    showAllItemsBtn: 'Снять фильтр',
    priceUpAlert: (pct) => `+${pct}% к прошлой`,
    priceDownAlert: (pct) => `-${pct}% к прошлой`,
    prevPriceShort: 'было',
    priceAlertBannerUp: (pct, prev, curr, meta) =>
      `Цена закупки выросла на +${pct}% с прошлой записи (${prev} → ${curr}${meta ? ` · ${meta}` : ''}). Проверьте маржинальность формул и альтернативных поставщиков.`,
    priceAlertBannerDown: (pct, prev, curr, meta) =>
      `Цена закупки снизилась на −${pct}% с прошлой записи (${prev} → ${curr}${meta ? ` · ${meta}` : ''}) — выгоднее для себестоимости.`,
    priceHistoryBtn: (count) => `История цен (${count})`,
    priceHistoryColDate: 'Дата',
    priceHistoryColStore: 'Поставщик',
    priceHistoryColQty: 'Объём',
    priceHistoryColUnitPrice: 'Цена / ед.',
    priceHistoryColTotal: 'Сумма',
    priceHistoryDirectEditNote: 'Обновлено напрямую в карточке каталога',
    priceHistoryCatalogNow: 'Текущая цена в каталоге',
    tagsBarTitle: 'Категории и теги',
    tagsAllBtn: 'Все',
    newTagPlaceholder: 'Новая категория (напр. ретро)...',
    createTagBtn: 'Создать тег',
    manageTagsBtn: 'Удалить теги',
    doneManageTagsBtn: 'Готово',
    deleteTagAria: (tag) => `Удалить категорию «${tag}»`,
    tagMatchAny: 'Любой тег',
    tagMatchAll: 'Все теги',
    cardTagsBtn: 'Теги',
    cardTagInputPlaceholder: 'Новый тег и Enter...',
    cardTagAssignLabel: 'Назначить категории:',
    modalTagsLabel: 'Пользовательские теги / категории',
    modalTagAddBtn: 'Добавить',
    modalTagPlaceholder: 'Например: ретро, синтетика, натуральное...',
    starterSuggestionsLabel: 'Быстрые идеи:',
    criticalMonitorTitle: 'Критический запас ингредиентов',
    criticalMonitorCount: (count) => `ниже порога: ${count}`,
    criticalMonitorAllOk: (grams) => `Все ингредиенты в наличии ≥ ${grams} г`,
    criticalThresholdLabel: 'Порог:',
    filterCriticalBtn: (count) => `Показать критические (${count})`,
    showAllStockBtn: 'Показать все',
    detailsBtn: 'Дополнительно',
    hideDetailsBtn: 'Свернуть',
    expandAllBtn: 'Развернуть все',
    collapseAllBtn: 'Свернуть все',
    colStockVolume: 'Остаток и объём',
    runningLowBadge: 'Заканчивается',
    bottleLabelInputLabel: 'Подпись на бутылке:',
    bottleLabelPlaceholder: 'Как подписано на бутылке...',
    openUrlTitle: 'Открыть ссылку в новой вкладке',
  },
  
  
  
  
};

export function IngredientsCatalog({
  ingredients,
  filteredIngredients,
  library = [],
  projects,
  estimates = [],
  viewSettings = DEFAULT_VIEW_SETTINGS,
  language = 'ru',
  currency = 'RUB',
  filters,
  onChangeFilters,
  onResetFilters,
  activeFiltersCount,
  statusCounts,
  filterPaneOpen,
  onToggleFilterPane,
  onAddIngredient,
  onUpdateIngredient,
  onBulkUpdateIngredients,
  onToast,
  onDeleteIngredient,
  onAddPurchaseRecord,
  onAddEstimateItem,
  availableTags: propAvailableTags,
  tagCounts: propTagCounts,
  onCreateTag,
  onDeleteTag: _onDeleteTag,
  autoFillRfShopUrl = false,
  supplierStores = DEFAULT_SUPPLIER_STORES,
  onOpenSuppliersManager,
  onOpenWishlistTab,
  onOpenBudget,
  compactView,
  onToggleCompactView,
  topFilterSlot,
}: IngredientsCatalogProps) {
  const t = ING_CATALOG_TEXT[language];
  const currencySymbol = getCurrencySymbol(currency);
  const enabledSupplierStores = useMemo(
    () => supplierStores.filter((s) => s.enabled),
    [supplierStores]
  );
  const defaultSupplierStore = useMemo(
    () => getDefaultSupplierStore(supplierStores),
    [supplierStores]
  );
  const [customRowSupplierIds, setCustomRowSupplierIds] = useState<Record<string, boolean>>({});
  const [customModalSupplierMode, setCustomModalSupplierMode] = useState(false);
  // Tag management & inline picker state
  const [tagPickerIngId, setTagPickerIngId] = useState<string | null>(null);
  const [cardTagDraft, setCardTagDraft] = useState('');
  const [modalTagDraft, setModalTagDraft] = useState('');
  const [modalLibrarySearch, setModalLibrarySearch] = useState('');
  // Clipboard feedback per ingredient ID or modal
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [clipboardHint, setClipboardHint] = useState<string | null>(null);

  // Sub-tab inside Ingredients workspace: Catalog vs Out of stock vs Wishlist & Restock
  const [catalogSubTab, setCatalogSubTab] = useState<'catalog' | 'out_of_stock' | 'wishlist'>(
    'catalog'
  );

  // Expanded state for accordion rows
  const [expandedIngIds, setExpandedIngIds] = useState<Set<string>>(new Set());
  const isCompactTableView =
    compactView !== undefined ? compactView : Boolean(viewSettings.compactMode);

  // Column visibility ("Вид") state persisted in localStorage
  const [visibleColumns, setVisibleColumns] = useState<IngredientVisibleColumns>(() => {
    try {
      const raw = localStorage.getItem('atelier_ingredients_visible_columns_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<IngredientVisibleColumns>;
        return { ...DEFAULT_INGREDIENT_VISIBLE_COLUMNS, ...parsed };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_INGREDIENT_VISIBLE_COLUMNS;
  });
  const [columnsMenuOpen, setColumnsMenuOpen] = useState(false);
  const columnsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem('atelier_ingredients_visible_columns_v1', JSON.stringify(visibleColumns));
    } catch {
      // ignore storage errors
    }
  }, [visibleColumns]);

  useEffect(() => {
    if (!columnsMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (columnsMenuRef.current && !columnsMenuRef.current.contains(event.target as Node)) {
        setColumnsMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setColumnsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [columnsMenuOpen]);

  const toggleVisibleColumn = (key: IngredientColumnKey) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const showAllVisibleColumns = () => {
    setVisibleColumns({
      cas: true,
      family: true,
      tier: true,
      dilution: true,
      stock: true,
      pack: true,
      price: true,
      supplier: true,
      storage: true,
      ifra: true,
      status: true,
      tags: true,
    });
  };

  const resetVisibleColumns = () => {
    setVisibleColumns(DEFAULT_INGREDIENT_VISIBLE_COLUMNS);
  };

  const columnOptions: { key: IngredientColumnKey; label: string }[] = useMemo(
    () => [
      { key: 'cas', label: 'CAS / INCI' },
      {
        key: 'family',
        label: tr(language, {
          ru: 'Семейство',
          
          
          
          
        }),
      },
      {
        key: 'tier',
        label: tr(language, {
          ru: 'Нота (пирамида)',
          
          
          
          
        }),
      },
      {
        key: 'dilution',
        label: tr(language, {
          ru: 'Разведение и происхождение',
          
          
          
          
        }),
      },
      {
        key: 'stock',
        label: tr(language, {
          ru: 'Остаток',
          
          
          
          
        }),
      },
      {
        key: 'pack',
        label: tr(language, {
          ru: 'Фасовка',
          
          
          
          
        }),
      },
      {
        key: 'price',
        label: tr(language, {
          ru: 'Цена',
          
          
          
          
        }),
      },
      {
        key: 'supplier',
        label: tr(language, {
          ru: 'Магазин',
          
          
          
          
        }),
      },
      {
        key: 'storage',
        label: tr(language, {
          ru: 'Хранение',
          
          
          
          
        }),
      },
      {
        key: 'ifra',
        label: tr(language, {
          ru: 'Макс. % (IFRA)',
          
          
          
          
        }),
      },
      {
        key: 'status',
        label: tr(language, {
          ru: 'Статус',
          
          
          
          
        }),
      },
      {
        key: 'tags',
        label: tr(language, {
          ru: 'Теги и подпись',
          
          
          
          
        }),
      },
    ],
    [language]
  );

  const visibleColumnsCount = useMemo(
    () => Object.values(visibleColumns).filter(Boolean).length,
    [visibleColumns]
  );

  const toggleExpandIngredient = (id: string) => {
    setExpandedIngIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedIngIds(new Set(filteredIngredients.map((i) => i.id)));
  };

  const handleCollapseAll = () => {
    setExpandedIngIds(new Set());
  };

  // Modal Editor State
  const [modalOpen, setModalOpen] = useState(false);
  const [priceRefreshOpen, setPriceRefreshOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Ingredient, 'id' | 'createdAt'>>(EMPTY_FORM);

  // Live multi-store lookup & pack-size state inside modal
  const [rfSearchMatches, setRfSearchMatches] = useState<RfShopProductMatch[]>([]);
  const [rfSearchLoading, setRfSearchLoading] = useState(false);
  const [rfSearchError, setRfSearchError] = useState(false);
  const [selectedRfProductId, setSelectedRfProductId] = useState<number | null>(null);
  const [storeSearchEntries, setStoreSearchEntries] = useState<MultiStoreSearchEntry[]>([]);
  const [storeSearchLoading, setStoreSearchLoading] = useState(false);
  const [storeSearchNonce, setStoreSearchNonce] = useState(0);
  const storeSearchForceRef = useRef(false);
  const [selectedProductByStoreId, setSelectedProductByStoreId] = useState<Record<string, number>>({});
  const [loadingProductUrl, setLoadingProductUrl] = useState<string | null>(null);
  const [loadedStoreDetailsByUrl, setLoadedStoreDetailsByUrl] = useState<
    Record<string, StoreProductDetails>
  >({});
  const autoEnrichedUrlsRef = useRef<Set<string>>(new Set());
  const [manualUrlEdited, setManualUrlEdited] = useState(false);
  const [manualLookupRequested, setManualLookupRequested] = useState(false);
  const [noSupplierSelected, setNoSupplierSelected] = useState(false);
  const manualUrlEditedRef = useRef(false);
  manualUrlEditedRef.current = manualUrlEdited;
  const noSupplierSelectedRef = useRef(false);
  noSupplierSelectedRef.current = noSupplierSelected;
  const manualPriceEditedRef = useRef(false);
  const manualDilutionEditedRef = useRef(false);

  const selectedRfProduct = useMemo(
    () => rfSearchMatches.find((m) => m.id === selectedRfProductId) || rfSearchMatches[0] || null,
    [rfSearchMatches, selectedRfProductId]
  );

  const matchedLibraryForForm = useMemo(
    () => findMatchingLibraryIngredient({ name: form.name, inciOrCas: form.inciOrCas }, library),
    [library, form.name, form.inciOrCas]
  );

  const hasLibraryMatchForForm = useMemo(() => {
    if (matchedLibraryForForm) return true;
    const q = modalLibrarySearch.trim().toLowerCase();
    if (!q) return false;
    return library.some((item) => {
      const itemName = item.name.toLowerCase();
      return itemName === q || itemName.includes(q) || (q.length >= 4 && q.includes(itemName));
    });
  }, [matchedLibraryForForm, library, modalLibrarySearch]);

  const latestHasLibraryMatchRef = useRef(hasLibraryMatchForForm);
  latestHasLibraryMatchRef.current = hasLibraryMatchForForm;
  const latestFormSupplierRef = useRef(form.supplier);
  latestFormSupplierRef.current = form.supplier;
  const latestFormPriceRef = useRef(form.priceTotal);
  latestFormPriceRef.current = form.priceTotal;

  // Quick Add-to-Estimate popover state
  const [estimateTargetIng, setEstimateTargetIng] = useState<Ingredient | null>(null);
  const [estimateProjectId, setEstimateProjectId] = useState(projects[0]?.id || '');
  const [estimateQty, setEstimateQty] = useState('10');

  // Move from Ordered to In-Stock with Storage Location prompt
  const [stockLocationTarget, setStockLocationTarget] = useState<Ingredient | null>(null);
  const [stockLocationDraft, setStockLocationDraft] = useState('');

  // Reorder / Out-of-stock modal state
  const [reorderState, setReorderState] = useState<{
    ingredient: Ingredient;
    markedOutOfStock: boolean;
    previousRemainingGrams?: number;
  } | null>(null);

  const { mergedTags } = useMemo(() => {
    const labelByLower = new Map<string, string>();
    const counts: Record<string, number> = { ...(propTagCounts || {}) };

    for (const raw of propAvailableTags || []) {
      const clean = raw.trim().replace(/^#+/, '');
      if (!clean) continue;
      const low = clean.toLowerCase();
      if (!labelByLower.has(low)) labelByLower.set(low, clean);
    }

    if (!propTagCounts) {
      for (const ing of ingredients) {
        const seen = new Set<string>();
        for (const raw of ing.tags || []) {
          const clean = raw.trim().replace(/^#+/, '');
          if (!clean) continue;
          const low = clean.toLowerCase();
          if (!labelByLower.has(low)) labelByLower.set(low, clean);
          if (!seen.has(low)) {
            seen.add(low);
            counts[low] = (counts[low] || 0) + 1;
          }
        }
      }
    } else {
      for (const ing of ingredients) {
        for (const raw of ing.tags || []) {
          const clean = raw.trim().replace(/^#+/, '');
          if (!clean) continue;
          const low = clean.toLowerCase();
          if (!labelByLower.has(low)) labelByLower.set(low, clean);
        }
      }
    }

    const sorted = Array.from(labelByLower.values()).sort((a, b) =>
      a.localeCompare(b, language)
    );
    return { mergedTags: sorted };
  }, [propAvailableTags, propTagCounts, ingredients, language]);

  const handleToggleTagOnIngredient = (ing: Ingredient, tag: string) => {
    const current = ing.tags || [];
    const low = tag.toLowerCase();
    const has = current.some((tg) => tg.toLowerCase() === low);
    const nextTags = has
      ? current.filter((tg) => tg.toLowerCase() !== low)
      : [...current, tag];
    onUpdateIngredient({ ...ing, tags: nextTags });
  };

  const handleAddCardTagSubmit = (e: React.FormEvent, ing: Ingredient) => {
    e.preventDefault();
    const clean = cardTagDraft.trim().replace(/^#+/, '');
    if (!clean) return;
    onCreateTag?.(clean);
    const current = ing.tags || [];
    if (!current.some((tg) => tg.toLowerCase() === clean.toLowerCase())) {
      onUpdateIngredient({ ...ing, tags: [...current, clean] });
    }
    setCardTagDraft('');
  };

  const handleToggleFormTag = (tag: string) => {
    const current = form.tags || [];
    const low = tag.toLowerCase();
    const has = current.some((tg) => tg.toLowerCase() === low);
    setForm((prev) => ({
      ...prev,
      tags: has
        ? (prev.tags || []).filter((tg) => tg.toLowerCase() !== low)
        : [...(prev.tags || []), tag],
    }));
  };

  const handleAddModalTag = () => {
    const clean = modalTagDraft.trim().replace(/^#+/, '');
    if (!clean) return;
    onCreateTag?.(clean);
    setForm((prev) => {
      const current = prev.tags || [];
      if (current.some((tg) => tg.toLowerCase() === clean.toLowerCase())) return prev;
      return { ...prev, tags: [...current, clean] };
    });
    setModalTagDraft('');
  };

  const openCreateModal = (defaultStatus: IngredientStatus = 'wishlist') => {
    setEditingId(null);
    setModalTagDraft('');
    setModalLibrarySearch('');
    setRfSearchMatches([]);
    setRfSearchLoading(false);
    setRfSearchError(false);
    setSelectedRfProductId(null);
    setStoreSearchEntries([]);
    setStoreSearchLoading(false);
    setSelectedProductByStoreId({});
    setLoadingProductUrl(null);
    autoEnrichedUrlsRef.current.clear();
    storeSearchForceRef.current = false;
    setManualUrlEdited(false);
    setManualLookupRequested(false);
    setCustomModalSupplierMode(false);
    setNoSupplierSelected(false);
    manualPriceEditedRef.current = false;
    manualDilutionEditedRef.current = false;
    setForm({
      ...EMPTY_FORM,
      solventNote: t.defaultSolventNote,
      longevityLabel: t.defaultLongevityLabel,
      status: defaultStatus,
      purchaseDate: defaultStatus === 'in_stock' ? todayIsoDate() : '',
      plannedProjectIds: [],
      plannedProjectNote: '',
      usedInProjectIds: [],
      usedInProjectNote: '',
      tags: [],
    });
    setModalOpen(true);
  };

  const openEditModal = (ing: Ingredient) => {
    setEditingId(ing.id);
    setModalTagDraft('');
    setModalLibrarySearch('');
    setRfSearchMatches([]);
    setRfSearchLoading(false);
    setRfSearchError(false);
    setSelectedRfProductId(null);
    setStoreSearchEntries([]);
    setStoreSearchLoading(false);
    setSelectedProductByStoreId({});
    setLoadingProductUrl(null);
    autoEnrichedUrlsRef.current.clear();
    storeSearchForceRef.current = false;
    setCustomModalSupplierMode(false);
    setNoSupplierSelected(!ing.supplier?.trim());
    setManualUrlEdited(
      Boolean(
        (ing.purchaseUrl?.trim() && !isParfclubUrl(ing.purchaseUrl)) ||
          (ing.status === 'ordered' && !ing.purchaseUrl?.trim()) ||
          !ing.supplier?.trim()
      )
    );
    setManualLookupRequested(false);
    manualPriceEditedRef.current = ing.priceTotal > 0;
    const parsedFromName = parseDilutionFromName(ing.name);
    const expectedDilution = parsedFromName ? parsedFromName.dilutionPercent : 100;
    manualDilutionEditedRef.current =
      Math.abs((ing.dilutionPercent || 100) - expectedDilution) > 0.001;
    setForm({
      name: ing.name,
      inciOrCas: ing.inciOrCas || '',
      family: ing.family,
      tier: ing.tier,
      origin: ing.origin,
      status: ing.status,
      dilutionPercent: ing.dilutionPercent,
      solventNote: ing.solventNote || '',
      unit: ing.unit,
      quantityGrams: ing.quantityGrams,
      remainingGrams: ing.remainingGrams,
      priceTotal: ing.priceTotal,
      longevityLabel: ing.longevityLabel,
      sillage: ing.sillage,
      ifraLimitPercent: ing.ifraLimitPercent,
      supplier: ing.supplier || '',
      purchaseUrl: ing.purchaseUrl || '',
      purchaseDate: ing.purchaseDate || '',
      storageLocation: ing.storageLocation || '',
      bottleLabel: ing.bottleLabel || '',
      plannedProjectIds: ing.plannedProjectIds ? [...ing.plannedProjectIds] : [],
      plannedProjectNote: ing.plannedProjectNote || '',
      usedInProjectIds: ing.usedInProjectIds ? [...ing.usedInProjectIds] : [],
      usedInProjectNote: ing.usedInProjectNote || '',
      olfactoryNotes: ing.olfactoryNotes,
      tags: ing.tags ? [...ing.tags] : [],
    });
    setModalOpen(true);
  };

  const applyStoreDetailsPatch = (
    storeId: string | undefined,
    product: RfShopProductMatch,
    details: StoreProductDetails,
    options: { replaceName?: boolean; forceSyncPrice?: boolean; onlyFillEmpty?: boolean } = {}
  ) => {
    const { replaceName = false, forceSyncPrice = false, onlyFillEmpty = false } = options;

    setLoadedStoreDetailsByUrl((prev) => ({ ...prev, [product.url]: details }));

    if (storeId && (details.packs.length > 0 || details.cas)) {
      setStoreSearchEntries((prev) =>
        prev.map((entry) =>
          entry.storeId === storeId
            ? {
                ...entry,
                results: entry.results.map((r) =>
                  r.url === product.url || r.id === product.id
                    ? {
                        ...r,
                        cas: r.cas || details.cas,
                        tier: r.tier || details.tier,
                        packs: details.packs.length > 0 ? details.packs : r.packs,
                        minPrice: details.minPrice > 0 ? details.minPrice : r.minPrice,
                        maxPrice: details.maxPrice > 0 ? details.maxPrice : r.maxPrice,
                        inStock: details.inStock,
                      }
                    : r
                ),
              }
            : entry
        )
      );
    }

    const storeNotes = buildStoreOlfactoryNotes(details);
    const resolvedStd = resolveIfraStandard({
      name: details.title || product.title,
      inciOrCas: details.cas || product.cas,
    });

    setForm((prev) => {
      const nextName =
        replaceName || !prev.name.trim() ? details.title || product.title : prev.name;
      const parsedDil = !manualDilutionEditedRef.current ? parseDilutionFromName(nextName) : null;
      const canOverwriteTaxonomy = !onlyFillEmpty || !hasLibraryMatchForForm;
      const inferredFamily = details.description
        ? inferMaterialOlfactoryFamily(nextName, details.description, prev.family)
        : prev.family;

      const shouldSyncPrice =
        forceSyncPrice || !manualPriceEditedRef.current || prev.priceTotal === 0;
      const effectivePacks = details.packs.length > 0 ? details.packs : product.packs;
      const preferredPack = shouldSyncPrice
        ? pickPreferredRfPack(effectivePacks, prev.quantityGrams)
        : null;
      const packUnit: MeasurementUnit = details.packUnit || 'г';

      const notesAreEmpty = !prev.olfactoryNotes?.trim();
      const longevityIsEmptyOrDefault =
        !prev.longevityLabel?.trim() || prev.longevityLabel === t.defaultLongevityLabel;

      return {
        ...prev,
        name: nextName,
        inciOrCas: !prev.inciOrCas?.trim() && (details.cas || product.cas)
          ? details.cas || product.cas
          : prev.inciOrCas,
        tier:
          details.tier && (replaceName || (canOverwriteTaxonomy && prev.tier === EMPTY_FORM.tier))
            ? details.tier
            : prev.tier,
        origin:
          details.origin &&
          (replaceName || (canOverwriteTaxonomy && prev.origin === EMPTY_FORM.origin))
            ? details.origin
            : prev.origin,
        family:
          details.description &&
          (replaceName || (canOverwriteTaxonomy && prev.family === EMPTY_FORM.family))
            ? inferredFamily
            : prev.family,
        longevityLabel:
          details.longevityLabel && (!onlyFillEmpty || longevityIsEmptyOrDefault)
            ? details.longevityLabel
            : prev.longevityLabel,
        olfactoryNotes:
          storeNotes && (notesAreEmpty || !onlyFillEmpty)
            ? storeNotes
            : prev.olfactoryNotes,
        ifraLimitPercent:
          prev.ifraLimitPercent === undefined
            ? details.ifraLimitPercent ?? resolvedStd?.category4LimitPercent
            : prev.ifraLimitPercent,
        ...(!manualDilutionEditedRef.current
          ? {
              dilutionPercent: parsedDil ? parsedDil.dilutionPercent : prev.dilutionPercent,
              ...(parsedDil?.solventNote ? { solventNote: parsedDil.solventNote } : {}),
            }
          : {}),
        ...(preferredPack
          ? {
              quantityGrams: preferredPack.quantity,
              unit: packUnit,
              priceTotal: preferredPack.price,
            }
          : shouldSyncPrice && details.minPrice > 0
            ? { priceTotal: details.minPrice }
            : {}),
      };
    });
  };

  const applyStoreProductToForm = (
    storeInfo: { storeId?: string; storeName: string; platform?: 'parfclub' | 'ozon' | 'custom' },
    product: RfShopProductMatch,
    options: {
      replaceName?: boolean;
      forceSyncPrice?: boolean;
      fetchFullDetails?: boolean;
      onlyFillEmpty?: boolean;
    } = {}
  ) => {
    const {
      replaceName = false,
      forceSyncPrice = false,
      fetchFullDetails = true,
      onlyFillEmpty = false,
    } = options;

    if (storeInfo.platform === 'parfclub') {
      setSelectedRfProductId(product.id);
    }
    if (storeInfo.storeId) {
      setSelectedProductByStoreId((prev) => ({
        ...prev,
        [storeInfo.storeId!]: product.id,
      }));
    }
    setCustomModalSupplierMode(false);
    setNoSupplierSelected(false);
    setManualUrlEdited(false);

    const resolvedStd = resolveIfraStandard({
      name: product.title,
      inciOrCas: product.cas,
    });

    setForm((prev) => {
      const shouldSyncPrice =
        forceSyncPrice || !manualPriceEditedRef.current || prev.priceTotal === 0;
      const preferredPack = shouldSyncPrice
        ? pickPreferredRfPack(product.packs, prev.quantityGrams)
        : null;
      const nextName = replaceName || !prev.name.trim() ? product.title : prev.name;
      const parsedDil = !manualDilutionEditedRef.current ? parseDilutionFromName(nextName) : null;

      return {
        ...prev,
        name: nextName,
        inciOrCas: !prev.inciOrCas?.trim() && product.cas ? product.cas : prev.inciOrCas,
        tier: replaceName && product.tier ? product.tier : prev.tier,
        ifraLimitPercent:
          prev.ifraLimitPercent === undefined && resolvedStd
            ? resolvedStd.category4LimitPercent
            : prev.ifraLimitPercent,
        purchaseUrl: product.url,
        supplier: storeInfo.storeName,
        ...(!manualDilutionEditedRef.current
          ? {
              dilutionPercent: parsedDil ? parsedDil.dilutionPercent : 100,
              ...(parsedDil?.solventNote ? { solventNote: parsedDil.solventNote } : {}),
            }
          : {}),
        ...(preferredPack
          ? {
              quantityGrams: preferredPack.quantity,
              unit: 'г' as MeasurementUnit,
              priceTotal: preferredPack.price,
            }
          : shouldSyncPrice && product.packs.length === 0 && product.minPrice > 0
            ? { priceTotal: product.minPrice }
            : {}),
      };
    });

    if (forceSyncPrice) {
      manualPriceEditedRef.current = false;
    }

    if (fetchFullDetails && product.url) {
      const cached = loadedStoreDetailsByUrl[product.url];
      if (cached) {
        applyStoreDetailsPatch(storeInfo.storeId, product, cached, {
          replaceName,
          forceSyncPrice,
          onlyFillEmpty,
        });
        return;
      }

      setLoadingProductUrl(product.url);
      void fetchStoreProductDetails(product.url)
        .then((details) => {
          if (!details) return;
          applyStoreDetailsPatch(storeInfo.storeId, product, details, {
            replaceName,
            forceSyncPrice,
            onlyFillEmpty,
          });
        })
        .finally(() => {
          setLoadingProductUrl((cur) => (cur === product.url ? null : cur));
        });
    }
  };

  useEffect(() => {
    if (!modalOpen) return;

    const searchFromInput = modalLibrarySearch.trim();
    const activeQuery = searchFromInput || form.name.trim();
    const activeCas = searchFromInput ? '' : (form.inciOrCas || '').trim();
    const casToken = extractCasNumber(activeCas);

    if ((activeQuery.length < 2 && casToken.length < 5) || enabledSupplierStores.length === 0) {
      setRfSearchMatches([]);
      setSelectedRfProductId(null);
      setRfSearchLoading(false);
      setRfSearchError(false);
      setStoreSearchEntries([]);
      setStoreSearchLoading(false);
      return;
    }

    const controller = new AbortController();
    const force = storeSearchForceRef.current;
    storeSearchForceRef.current = false;
    setStoreSearchEntries([]);
    setStoreSearchLoading(true);
    setRfSearchLoading(true);
    setRfSearchError(false);

    const timer = window.setTimeout(() => {
      void searchAllSupplierStores(
        activeQuery,
        activeCas,
        enabledSupplierStores,
        controller.signal,
        force
      )
        .then((entries) => {
          if (controller.signal.aborted) return;
          setStoreSearchEntries(entries);

          const initialSelected: Record<string, number> = {};
          const bestByStoreId = new Map<string, RfShopProductMatch>();
          for (const entry of entries) {
            if (entry.results.length > 0) {
              const bestMatch = pickBestRfShopMatch(entry.results, activeQuery, activeCas);
              if (bestMatch) {
                initialSelected[entry.storeId] = bestMatch.id;
                bestByStoreId.set(entry.storeId, bestMatch);
              }
            }
          }
          setSelectedProductByStoreId(initialSelected);

          const parfEntry = entries.find((e) => e.platform === 'parfclub');
          const parfResults = parfEntry?.results || [];
          setRfSearchMatches(parfResults);
          setRfSearchError(parfEntry?.status === 'offline');

          const best = pickBestRfShopMatch(parfResults, activeQuery, activeCas);
          if (best && parfEntry) {
            setSelectedRfProductId(best.id);
            if (autoFillRfShopUrl || manualLookupRequested) {
              setForm((prev) => {
                const canAutoFillUrl =
                  !noSupplierSelectedRef.current &&
                  !manualUrlEditedRef.current &&
                  !(editingId && prev.status === 'ordered' && !prev.purchaseUrl?.trim()) &&
                  (!prev.supplier?.trim() ||
                    prev.supplier.trim().toLowerCase() === parfEntry.storeName.toLowerCase());
                const nextUrl = canAutoFillUrl ? best.url : prev.purchaseUrl;
                const nextSupplier =
                  canAutoFillUrl && !prev.supplier?.trim()
                    ? parfEntry.storeName
                    : prev.supplier;
                const shouldAutoSyncPrice =
                  canAutoFillUrl &&
                  !searchFromInput &&
                  (!manualPriceEditedRef.current || prev.priceTotal === 0);
                const preferredPack = shouldAutoSyncPrice
                  ? pickPreferredRfPack(best.packs, prev.quantityGrams)
                  : null;

                return {
                  ...prev,
                  purchaseUrl: nextUrl,
                  supplier: nextSupplier,
                  ...(preferredPack
                    ? {
                        quantityGrams: preferredPack.quantity,
                        unit: 'г' as MeasurementUnit,
                        priceTotal: preferredPack.price,
                      }
                    : {}),
                };
              });
            }
          } else {
            setSelectedRfProductId(null);
          }

          // When ingredient is NOT in the library but IS found in a database store,
          // automatically fetch rich product details from the selected/found store if notes are empty.
          if (!editingId && !searchFromInput && !latestHasLibraryMatchRef.current) {
            const currentSupplierLower = (latestFormSupplierRef.current || '').trim().toLowerCase();
            const preferredStoreEntry =
              entries.find(
                (e) =>
                  e.status === 'found' &&
                  e.results.length > 0 &&
                  currentSupplierLower === e.storeName.toLowerCase()
              ) || entries.find((e) => e.status === 'found' && e.results.length > 0);
            const bestForPreferred = preferredStoreEntry
              ? bestByStoreId.get(preferredStoreEntry.storeId)
              : undefined;

            if (
              preferredStoreEntry &&
              bestForPreferred &&
              bestForPreferred.url &&
              !autoEnrichedUrlsRef.current.has(bestForPreferred.url)
            ) {
              autoEnrichedUrlsRef.current.add(bestForPreferred.url);
              void fetchStoreProductDetails(bestForPreferred.url, controller.signal)
                .then((details) => {
                  if (!details || controller.signal.aborted) return;
                  applyStoreDetailsPatch(
                    preferredStoreEntry.storeId,
                    bestForPreferred,
                    details,
                    {
                      replaceName: false,
                      forceSyncPrice: !manualPriceEditedRef.current && latestFormPriceRef.current === 0,
                      onlyFillEmpty: true,
                    }
                  );
                })
                .catch(() => {
                  // ignore abort/network error
                });
            }
          }
        })
        .catch(() => {
          // Ignore AbortError
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setStoreSearchLoading(false);
            setRfSearchLoading(false);
          }
        });
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    modalOpen,
    autoFillRfShopUrl,
    manualLookupRequested,
    modalLibrarySearch,
    form.name,
    form.inciOrCas,
    enabledSupplierStores,
    storeSearchNonce,
  ]);

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const normalizedTags: string[] = [];
    const seenTags = new Set<string>();
    for (const raw of form.tags || []) {
      const clean = raw.trim().replace(/^#+/, '');
      if (!clean) continue;
      const low = clean.toLowerCase();
      if (!seenTags.has(low)) {
        seenTags.add(low);
        normalizedTags.push(clean);
        onCreateTag?.(clean);
      }
    }

    const skipOrderedAutoUrl = form.status === 'ordered' && !form.purchaseUrl?.trim();
    const autoUrl =
      !noSupplierSelected &&
      autoFillRfShopUrl &&
      !form.purchaseUrl?.trim() &&
      !skipOrderedAutoUrl &&
      !manualUrlEdited
        ? buildSupplierSearchUrl(defaultSupplierStore, form.name, form.inciOrCas)
        : form.purchaseUrl?.trim() || '';
    const autoSupplier =
      noSupplierSelected
        ? ''
        : autoFillRfShopUrl &&
            !form.purchaseUrl?.trim() &&
            !skipOrderedAutoUrl &&
            !manualUrlEdited &&
            !form.supplier?.trim()
          ? defaultSupplierStore.name
          : form.supplier || '';

    const lockedFamily = matchedLibraryForForm ? matchedLibraryForForm.family : form.family;
    const lockedTier = matchedLibraryForForm ? matchedLibraryForForm.tier : form.tier;

    if (editingId) {
      const existing = ingredients.find((i) => i.id === editingId);
      const oldUnitPrice =
        existing && existing.quantityGrams > 0 && existing.priceTotal > 0
          ? existing.priceTotal / existing.quantityGrams
          : 0;
      const newUnitPrice =
        form.quantityGrams > 0 && form.priceTotal > 0 ? form.priceTotal / form.quantityGrams : 0;
      const priceChangedSignificantly =
        oldUnitPrice > 0 &&
        newUnitPrice > 0 &&
        Math.abs(newUnitPrice - oldUnitPrice) / oldUnitPrice >= 0.005;

      onUpdateIngredient({
        ...(existing || { id: editingId, createdAt: todayIsoDate() }),
        ...form,
        family: lockedFamily,
        tier: lockedTier,
        name: form.name.trim(),
        purchaseUrl: autoUrl,
        supplier: autoSupplier,
        tags: normalizedTags,
        ...(priceChangedSignificantly
          ? {
              previousUnitPrice: Number(oldUnitPrice.toFixed(4)),
              previousPriceDate: existing?.purchaseDate || existing?.createdAt || todayIsoDate(),
            }
          : {}),
      });
    } else {
      onAddIngredient({
        id: generateId('ing'),
        ...form,
        family: lockedFamily,
        tier: lockedTier,
        name: form.name.trim(),
        purchaseUrl: autoUrl,
        supplier: autoSupplier,
        tags: normalizedTags,
        createdAt: todayIsoDate(),
      });
    }
    setModalOpen(false);
  };

  const handleMarkAsPurchased = (ing: Ingredient, customStorageLocation?: string) => {
    const today = todayIsoDate();
    const prevRem = ing.remainingGrams ?? 0;
    const nextRemaining =
      ing.status === 'in_stock' && prevRem > 0
        ? Number((prevRem + ing.quantityGrams).toFixed(2))
        : ing.quantityGrams;
    onUpdateIngredient({
      ...ing,
      status: 'in_stock',
      purchaseDate: today,
      remainingGrams: nextRemaining,
      storageLocation:
        customStorageLocation !== undefined
          ? customStorageLocation.trim() || undefined
          : ing.storageLocation,
    });
    if (ing.priceTotal > 0 && ing.quantityGrams > 0) {
      onAddPurchaseRecord({
        id: generateId('pur'),
        date: today,
        ingredientName: ing.name,
        ingredientId: ing.id,
        quantity: ing.quantityGrams,
        unit: ing.unit,
        unitPrice: Number((ing.priceTotal / ing.quantityGrams).toFixed(2)),
        totalCost: ing.priceTotal,
        supplier: ing.supplier || t.supplierNotSet,
        notes: t.movedFromWishlistNote,
      });
    }
  };

  const handleMarkOutOfStock = (ing: Ingredient) => {
    const prevRemaining = ing.remainingGrams;
    const updated: Ingredient = {
      ...ing,
      status: 'in_stock',
      remainingGrams: 0,
    };
    onUpdateIngredient(updated, { silent: true });
    setReorderState({
      ingredient: updated,
      markedOutOfStock: true,
      previousRemainingGrams: prevRemaining,
    });
  };

  const handleQuickStatusChange = (ing: Ingredient, newStatus: IngredientStatus) => {
    if (ing.status === newStatus) return;
    if (newStatus === 'in_stock') {
      if (ing.status === 'ordered') {
        setStockLocationTarget(ing);
        setStockLocationDraft(ing.storageLocation || '');
        return;
      }
      handleMarkAsPurchased(ing);
      return;
    }
    onUpdateIngredient({
      ...ing,
      status: newStatus,
    });
  };

  const handleConfirmAddToEstimate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!estimateTargetIng || !estimateProjectId) return;
    const qty = Math.max(0.1, Number(estimateQty) || estimateTargetIng.quantityGrams);
    const unitPrice =
      estimateTargetIng.quantityGrams > 0
        ? estimateTargetIng.priceTotal / estimateTargetIng.quantityGrams
        : 0;

    onAddEstimateItem({
      id: generateId('est'),
      projectId: estimateProjectId,
      ingredientId: estimateTargetIng.id,
      ingredientName: estimateTargetIng.name,
      category: estimateTargetIng.tier === 'solvent' ? 'solvent' : 'raw_materials',
      requiredQuantity: qty,
      unit: estimateTargetIng.unit,
      estimatedUnitPrice: Number(unitPrice.toFixed(2)),
      notes: estimateTargetIng.supplier
        ? `${t.storePrefix}: ${estimateTargetIng.supplier}`
        : undefined,
    });
    setEstimateTargetIng(null);
  };

  const handleCopyUrl = async (url: string, targetId: string) => {
    if (!url.trim()) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(targetId);
      setClipboardHint(null);
      window.setTimeout(() => setCopiedId((prev) => (prev === targetId ? null : prev)), 2000);
    } catch {
      setClipboardHint(t.copyManualHint);
    }
  };

  const handlePasteUrlToRow = async (ing: Ingredient) => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        onUpdateIngredient({ ...ing, purchaseUrl: text.trim() });
        setClipboardHint(null);
      } else {
        setClipboardHint(t.clipboardEmptyHint);
      }
    } catch {
      setClipboardHint(t.clipboardBlockedHint);
    }
  };

  const handlePasteUrlToModal = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        const trimmed = text.trim();
        setManualUrlEdited(!isParfclubUrl(trimmed));
        setForm((prev) => ({ ...prev, purchaseUrl: trimmed }));
        setClipboardHint(null);
      }
    } catch {
      setClipboardHint(t.pasteFieldHint);
    }
  };

  const wishlistTotalValue = useMemo(
    () =>
      ingredients
        .filter((i) => i.status === 'wishlist')
        .reduce((acc, i) => acc + (i.priceTotal || 0), 0),
    [ingredients]
  );

  const runningLowCount = useMemo(
    () => ingredients.filter((i) => isIngredientRunningLow(i)).length,
    [ingredients]
  );

  const outOfStockCount = useMemo(
    () => ingredients.filter((i) => isIngredientOutOfStock(i)).length,
    [ingredients]
  );

  const catalogBaseCount = useMemo(
    () => ingredients.filter((i) => i.status !== 'wishlist').length,
    [ingredients]
  );

  const outOfStockIngredients = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    return ingredients.filter((ing) => {
      if (!isIngredientOutOfStock(ing)) return false;
      if (!q) return true;
      const projectSummary = getIngredientProjectUsageSummary(ing, projects, estimates, 'used');
      return (
        ing.name.toLowerCase().includes(q) ||
        (ing.inciOrCas || '').toLowerCase().includes(q) ||
        (ing.supplier || '').toLowerCase().includes(q) ||
        (ing.purchaseUrl || '').toLowerCase().includes(q) ||
        (ing.storageLocation || '').toLowerCase().includes(q) ||
        ing.olfactoryNotes.toLowerCase().includes(q) ||
        projectSummary.displayText.toLowerCase().includes(q)
      );
    });
  }, [ingredients, filters.searchQuery, projects, estimates]);

  const displayedCatalogIngredients =
    catalogSubTab === 'out_of_stock' ? outOfStockIngredients : filteredIngredients;

  const contextualAddStatus: IngredientStatus =
    filters.status === 'ordered' ? 'ordered' : 'in_stock';

  const addIngredientLabel = tr(language, {
    ru: 'Добавить ингредиент',
    
    
    
    
  });

  return (
    <div className="@container w-full min-w-0 space-y-2.5">
      {/* Unified Excel Workbook Top Chrome (Sheet Tabs + Title Bar + Command Ribbon + Optional Filter Drawer + Embedded Sheet) */}
      <div className="rounded-lg border border-[#D2D0CE] bg-white">
        {/* Row 0: Excel Workbook Sheet Tabs (Catalog | Out of stock | Wishlist) */}
        <div className="flex flex-wrap items-end gap-1 rounded-t-lg border-b border-[#D2D0CE] bg-[#F3F2F1] px-2.5 pt-1.5">
          <button
            type="button"
            onClick={() => setCatalogSubTab('catalog')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors whitespace-nowrap rounded-t-md ${
              catalogSubTab === 'catalog'
                ? 'border border-b-[#FAF9F8] border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] font-semibold -mb-px'
                : 'text-[#605E5C] font-medium hover:text-[#181917] hover:bg-white/60'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#107C41] shrink-0" />
            <span>
              {tr(language, {
                ru: 'База ингредиентов',
                
                
                
                
              })}
            </span>
            <span className="font-mono text-[11px] opacity-70 tabular-nums">
              {catalogBaseCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCatalogSubTab('out_of_stock')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors whitespace-nowrap rounded-t-md ${
              catalogSubTab === 'out_of_stock'
                ? 'border border-b-[#FAF9F8] border-[#D2D0CE] bg-[#FAF9F8] text-[#B91C1C] font-semibold -mb-px'
                : 'text-[#605E5C] font-medium hover:text-[#181917] hover:bg-white/60'
            }`}
          >
            <PackageX className="h-3.5 w-3.5 text-[#B91C1C] shrink-0" />
            <span>
              {tr(language, {
                ru: 'Закончилось',
                
                
                
                
              })}
            </span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                outOfStockCount > 0 ? 'font-semibold text-[#B91C1C]' : 'opacity-70'
              }`}
            >
              {outOfStockCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCatalogSubTab('wishlist')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors whitespace-nowrap rounded-t-md ${
              catalogSubTab === 'wishlist'
                ? 'border border-b-[#FAF9F8] border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] font-semibold -mb-px'
                : 'text-[#605E5C] font-medium hover:text-[#181917] hover:bg-white/60'
            }`}
          >
            <Heart className="h-3.5 w-3.5 text-[#B91C1C] shrink-0" />
            <span>
              {tr(language, {
                ru: 'Вишлист и дозаказ',
                
                
                
                
              })}
            </span>
            <span className="font-mono text-[11px] opacity-75 tabular-nums">
              {statusCounts.wishlist}
            </span>
          </button>
        </div>

        {catalogSubTab === 'wishlist' ? (
          <WishlistTabView
            embedded
            ingredients={ingredients}
            projects={projects}
            estimates={estimates}
            language={language}
            currency={currency}
            supplierStores={supplierStores}
            autoFillRfShopUrl={autoFillRfShopUrl}
            compactView={isCompactTableView}
            onToggleCompactView={onToggleCompactView}
            onAddIngredient={onAddIngredient}
            onUpdateIngredient={(ing, options) => onUpdateIngredient(ing, options)}
            onBulkUpdateIngredients={onBulkUpdateIngredients}
            onDeleteIngredient={onDeleteIngredient}
            onAddPurchaseRecord={onAddPurchaseRecord}
            onAddEstimateItem={onAddEstimateItem}
            onOpenIngredientsCatalog={(filterMode) => {
              setCatalogSubTab(filterMode === 'out_of_stock' ? 'out_of_stock' : 'catalog');
            }}
            onOpenBudget={onOpenBudget}
            onToast={onToast}
          />
        ) : (
          <>
            {/* Row 1: Compact Excel Sheet Title Bar & Quick Sheet Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E1DFDD] bg-[#FAF9F8] px-3 py-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 flex-1" title={t.subtitle}>
            {catalogSubTab === 'out_of_stock' ? (
              <PackageX className="h-4 w-4 text-[#B91C1C] shrink-0" />
            ) : (
              <FileSpreadsheet className="h-4 w-4 text-[#107C41] shrink-0" />
            )}
            <h1 className="text-[13.5px] font-semibold tracking-tight text-[#181917] whitespace-nowrap">
              {catalogSubTab === 'out_of_stock'
                ? tr(language, {
                    ru: 'Закончилось',
                    
                    
                    
                    
                  })
                : t.title}
            </h1>
            <span className="text-[#C8C6C4]" aria-hidden="true">
              ·
            </span>
            <span className="text-[11px] text-[#605E5C] tabular-nums whitespace-nowrap">
              {catalogSubTab === 'out_of_stock'
                ? tr(language, {
                    ru: `${displayedCatalogIngredients.length} поз.`,
                    
                    
                    
                    
                  })
                : displayedCatalogIngredients.length === catalogBaseCount
                  ? tr(language, {
                      ru: `${catalogBaseCount} поз.`,
                      
                      
                      
                      
                    })
                  : tr(language, {
                      ru: `Показано ${displayedCatalogIngredients.length} из ${catalogBaseCount}`,
                      
                      
                      
                      
                    })}
            </span>
            {wishlistTotalValue > 0 && (
              <>
                <span className="hidden xl:inline text-[#C8C6C4]" aria-hidden="true">
                  ·
                </span>
                <span className="hidden xl:inline text-[11px] text-[#605E5C] tabular-nums whitespace-nowrap">
                  {t.wishlistLabel}{' '}
                  <strong className="font-semibold text-[#181917]">
                    {formatCurrencyRub(wishlistTotalValue, language, currency)}
                  </strong>
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {enabledSupplierStores.length > 0 && ingredients.length > 0 && (
              <button
                type="button"
                onClick={() => setPriceRefreshOpen(true)}
                className="inline-flex h-7 items-center justify-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 text-xs font-medium text-[#252423] transition-colors hover:bg-[#F3F2F1] whitespace-nowrap"
                title={tr(language, {
                  ru: 'Проверить актуальные цены и наличие в магазинах базы',
                  
                  
                  
                  
                })}
                aria-label={tr(language, {
                  ru: 'Обновить цены в магазинах',
                  
                  
                  
                  
                })}
              >
                <RefreshCw className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                <span className="hidden @[760px]:inline">
                  {tr(language, {
                    ru: 'Обновить цены',
                    
                    
                    
                    
                  })}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                void import('../utils/excelExport').then(({ exportIngredientsToExcel }) => {
                  exportIngredientsToExcel(displayedCatalogIngredients, language, currency);
                });
              }}
              className="inline-flex h-7 items-center justify-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 text-xs font-medium text-[#252423] transition-colors hover:bg-[#F3F2F1] whitespace-nowrap"
              title={t.exportExcelTitle}
              aria-label={t.exportExcelAria}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#15803D] shrink-0" />
              <span className="hidden @[760px]:inline">{t.exportExcelBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => openCreateModal(contextualAddStatus)}
              className="inline-flex h-7 items-center justify-center gap-1.5 rounded bg-[var(--theme-accent)] px-2.5 @[760px]:px-3 text-xs font-semibold text-white transition-colors hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
              title={addIngredientLabel}
              aria-label={addIngredientLabel}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden @[760px]:inline">{addIngredientLabel}</span>
            </button>
          </div>
        </div>

        {/* Row 2: Excel Workspace Command Ribbon (Filters, View Modes, Columns, Find) */}
        <div
          className={`flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between bg-[#F3F2F1] px-2.5 py-1.5 ${
            isCompactTableView && displayedCatalogIngredients.length > 0
              ? 'border-b border-[#D2D0CE]'
              : catalogSubTab === 'catalog' && topFilterSlot && filterPaneOpen
                ? 'border-b border-[#D2D0CE]'
                : 'rounded-b-lg'
          }`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {catalogSubTab === 'catalog' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onChangeFilters({
                      lowStockOnly: !filters.lowStockOnly,
                      outOfStockOnly: false,
                      status: !filters.lowStockOnly ? 'in_stock' : filters.status,
                    })
                  }
                  className={`inline-flex h-7 items-center gap-1.5 rounded border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    filters.lowStockOnly
                      ? 'border-[#B45309] bg-[#FFFBEB] text-[#B45309] font-semibold'
                      : 'border-[#D2D0CE] bg-white text-[#252423] hover:bg-[#FAF9F8]'
                  }`}
                >
                  <span className="tabular-nums">
                    {tr(language, {
                      ru: 'Заканчивается',
                      
                      
                      
                      
                    })}{' '}
                    ({runningLowCount})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleFilterPane}
                  aria-expanded={filterPaneOpen}
                  className={`inline-flex h-7 items-center gap-1.5 rounded border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    filterPaneOpen || activeFiltersCount > 0
                      ? 'border-[var(--theme-accent)]/50 bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                      : 'border-[#D2D0CE] bg-white text-[#252423] hover:bg-[#FAF9F8]'
                  }`}
                  title={tr(language, {
                    ru: 'Показать или скрыть панель фильтров',
                    
                    
                    
                    
                  })}
                >
                  <Filter className="h-3.5 w-3.5 shrink-0" />
                  <span className="tabular-nums">
                    {t.filtersBtn}
                    {activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
                  </span>
                  {filterPaneOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 opacity-75 shrink-0" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 opacity-75 shrink-0" />
                  )}
                </button>

                {(activeFiltersCount > 0 || filters.sortBy !== 'default') && (
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="inline-flex h-7 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 text-xs font-medium text-[var(--theme-accent)] hover:bg-[#FAF9F8] whitespace-nowrap"
                  >
                    <RotateCcw className="h-3 w-3 shrink-0" />
                    <span>{t.resetBtn}</span>
                  </button>
                )}

                <span aria-hidden="true" className="hidden sm:inline-block h-4 w-px bg-[#D2D0CE] mx-0.5 shrink-0" />
              </>
            )}

            {onToggleCompactView && (
              <button
                type="button"
                onClick={onToggleCompactView}
                aria-pressed={isCompactTableView}
                className={`inline-flex h-7 items-center gap-1.5 rounded border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  isCompactTableView
                    ? 'border-[var(--theme-accent)]/50 bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                    : 'border-[#D2D0CE] bg-white text-[#252423] hover:bg-[#FAF9F8]'
                }`}
                title={tr(language, {
                  ru: 'Переключить компактный табличный вид Excel (независимо от рабочего листа)',
                  
                  
                  
                  
                })}
              >
                <Table2 className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                <span>
                  {tr(language, {
                    ru: 'Компактный вид',
                    
                    
                    
                    
                  })}
                </span>
              </button>
            )}

            {/* View ("Вид") Column Visibility Selector */}
            <div ref={columnsMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setColumnsMenuOpen((v) => !v)}
                aria-expanded={columnsMenuOpen}
                className={`inline-flex h-7 items-center gap-1.5 rounded border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  columnsMenuOpen
                    ? 'border-[var(--theme-accent)]/50 bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                    : 'border-[#D2D0CE] bg-white text-[#252423] hover:bg-[#FAF9F8]'
                }`}
                title={tr(language, {
                  ru: 'Настроить отображаемые колонки в списке',
                  
                  
                  
                  
                })}
              >
                <Columns3 className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                <span>
                  {tr(language, {
                    ru: 'Вид',
                    
                    
                    
                    
                  })}
                </span>
                <span className="font-mono text-[11px] opacity-70 tabular-nums">
                  {visibleColumnsCount}/{columnOptions.length}
                </span>
                <ChevronDown className="h-3 w-3 opacity-70 shrink-0" />
              </button>

              {columnsMenuOpen && (
                <div className="absolute left-0 top-full mt-1 z-50 w-64 rounded-lg border border-[#D2D0CE] bg-white shadow-lg overflow-hidden">
                  <div className="flex items-center justify-between gap-2 border-b border-[#EDEBE9] bg-[#FAF9F8] px-3 py-2">
                    <span className="text-xs font-semibold text-[#181917]">
                      {tr(language, {
                        ru: 'Колонки в списке',
                        
                        
                        
                        
                      })}
                    </span>
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={showAllVisibleColumns}
                        className="font-medium text-[var(--theme-accent)] hover:underline"
                      >
                        {tr(language, { ru: 'Все',    })}
                      </button>
                      <span className="text-[#C8C6C4]" aria-hidden="true">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={resetVisibleColumns}
                        className="font-medium text-[#605E5C] hover:text-[#181917] hover:underline"
                      >
                        {tr(language, {
                          ru: 'Сброс',
                          
                          
                          
                          
                        })}
                      </button>
                    </div>
                  </div>
                  <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
                    {columnOptions.map((col) => {
                      const checked = visibleColumns[col.key];
                      return (
                        <label
                          key={col.key}
                          className="flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs text-[#252423] hover:bg-[#F3F2F1] cursor-pointer select-none"
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleVisibleColumn(col.key)}
                              className="rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
                            />
                            <span className="truncate">{col.label}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
            <input
              type="text"
              value={filters.searchQuery}
              onChange={(e) => onChangeFilters({ searchQuery: e.target.value })}
              placeholder={t.searchPlaceholder}
              className="h-7 w-full rounded border border-[#D2D0CE] bg-white pl-8 pr-7 text-xs text-[#181917] placeholder:text-[#8B8D87] focus:border-[var(--theme-accent)] focus:outline-none"
            />
            {filters.searchQuery && (
              <button
                type="button"
                onClick={() => onChangeFilters({ searchQuery: '' })}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#787A74] hover:bg-[#F1F1EE] hover:text-[#181917] transition-colors"
                aria-label={tr(language, {
                  ru: 'Очистить поиск',
                  
                  
                  
                  
                })}
                title={tr(language, {
                  ru: 'Очистить поиск',
                  
                  
                  
                  
                })}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {clipboardHint && (
          <div className="border-b border-[#E1DFDD] bg-[#FFFBEB] px-3 py-1 text-xs text-[#B45309]">
            {clipboardHint}
          </div>
        )}

        {/* Attached Excel Filter Drawer (renders only when open on catalog tab) */}
        {catalogSubTab === 'catalog' && topFilterSlot}

        {/* Embedded Excel Spreadsheet (seamlessly joined under the Excel Ribbon & Filter Drawer) */}
        {isCompactTableView && displayedCatalogIngredients.length > 0 && (
          <IngredientsExcelSheet
            embedded
            ingredients={displayedCatalogIngredients}
            library={library}
            visibleColumns={visibleColumns}
            projects={projects}
            estimates={estimates}
            showUsedProjectsColumn={catalogSubTab === 'out_of_stock'}
            language={language}
            currency={currency}
            onUpdateIngredient={onUpdateIngredient}
            onEditIngredientModal={openEditModal}
            onDeleteIngredient={onDeleteIngredient}
            onMarkOutOfStock={handleMarkOutOfStock}
            onOpenReorder={(ing) =>
              setReorderState({
                ingredient: ing,
                markedOutOfStock: false,
              })
            }
            onToast={onToast}
          />
        )}
          </>
        )}
      </div>

      {/* Empty State or Standard Card List */}
      {(catalogSubTab === 'catalog' || catalogSubTab === 'out_of_stock') &&
        (displayedCatalogIngredients.length === 0 ? (
        <div className="rounded-lg border border-[#D2D0CE] bg-white p-12 text-center space-y-3">
          <p className="text-base font-medium text-[#181917]">
            {catalogSubTab === 'out_of_stock'
              ? tr(language, {
                  ru: 'Нет закончившихся ингредиентов',
                  
                  
                  
                  
                })
              : t.emptyTitle}
          </p>
          <p className="text-sm text-[#575955]">
            {catalogSubTab === 'out_of_stock'
              ? tr(language, {
                  ru: 'Все ингредиенты со склада имеют положительный остаток.',
                  
                  
                  
                  
                })
              : t.emptySubtitle}
          </p>
          {catalogSubTab === 'catalog' && activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-3.5 py-1.5 text-xs font-medium text-[var(--theme-accent)] hover:bg-[#F3F2F1]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.resetAllFiltersBtn}</span>
            </button>
          )}
        </div>
      ) : !isCompactTableView ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-2 py-1 text-xs text-[#6B6D68]">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#181917]">
                {tr(language, {
                  ru: `Ингредиенты: ${displayedCatalogIngredients.length}`,
                  
                  
                  
                  
                })}
              </span>
              {catalogSubTab === 'catalog' &&
                displayedCatalogIngredients.length !== catalogBaseCount && (
                <span className="text-[11px] text-[#8B8D87]">
                  {tr(language, {
                    ru: `(из ${catalogBaseCount})`,
                    
                    
                    
                    
                  })}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {expandedIngIds.size > 0 ? (
                <button
                  type="button"
                  onClick={handleCollapseAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1 text-xs font-medium text-[#4B4D48] hover:bg-[#F3F2F1] transition-colors"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>{t.collapseAllBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleExpandAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1 text-xs font-medium text-[#4B4D48] hover:bg-[#F3F2F1] transition-colors"
                >
                  <ChevronsUpDown className="h-3.5 w-3.5" />
                  <span>{t.expandAllBtn}</span>
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
          <div className="space-y-2 w-full min-w-fit">
          {/* Desktop Column Header */}
          <div className="hidden @[760px]:flex items-center justify-between gap-2.5 px-4 py-2 rounded-lg bg-[#FAF9F8] border border-[#EAEAE6] text-[11px] font-semibold text-[#6B6D68]">
            <div className="flex-1 min-w-[200px]">{t.colIngredient}</div>
            <div className="flex items-center justify-end gap-2.5 shrink-0">
              {visibleColumns.ifra && (
                <div className="w-[64px] text-right whitespace-nowrap">{t.colMaxPct}</div>
              )}
              {visibleColumns.supplier && (
                <div className="w-[108px] text-left whitespace-nowrap">
                  {tr(language, {
                    ru: 'Магазин',
                    
                    
                    
                    
                  })}
                </div>
              )}
              {visibleColumns.storage && (
                <div className="w-[104px] text-left whitespace-nowrap">{t.colStorage}</div>
              )}
              {(visibleColumns.stock || visibleColumns.pack) && (
                <div className="w-[122px] text-right whitespace-nowrap">{t.colStockVolume}</div>
              )}
              {visibleColumns.price && (
                <div className="w-[104px] text-right whitespace-nowrap">{t.colUnitPrice}</div>
              )}
              {visibleColumns.status && (
                <div className="w-[128px] text-left pl-1 whitespace-nowrap">{t.colStatus}</div>
              )}
              <div className="w-[164px] text-right pr-1 whitespace-nowrap">{t.colActions}</div>
            </div>
          </div>

          {displayedCatalogIngredients.map((ing) => {
            const unitPrice = ing.quantityGrams > 0 ? ing.priceTotal / ing.quantityGrams : 0;
            const unitLabel = formatUnit(ing.unit, language);
            const isExpanded = expandedIngIds.has(ing.id);
            const outOfStock = isIngredientOutOfStock(ing);
            const runningLow = isIngredientRunningLow(ing);
            const matchedLib = findMatchingLibraryIngredient(ing, library);
            const displayFamily = matchedLib ? matchedLib.family : ing.family;
            const displayTier = matchedLib ? matchedLib.tier : ing.tier;
            const ifraStd = visibleColumns.ifra ? resolveIfraStandard(ing) : undefined;
            const ifraDisplayLimit =
              ifraStd !== undefined ? ifraStd.category4LimitPercent : ing.ifraLimitPercent;

            return (
              <article
                key={ing.id}
                className="rounded-xl border border-[#E4E4E0] hover:border-[#C8C8C2] bg-white overflow-hidden transition-all shadow-xs"
              >
                {/* Primary Compact Row */}
                <div className="flex flex-col @[760px]:flex-row @[760px]:items-center justify-between gap-2.5 @[760px]:gap-3 px-4 py-2.5">
                  {/* 1. Name & Primary Metadata */}
                  <div className="flex items-center gap-2.5 min-w-[200px] flex-1">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-black/10 shadow-xs"
                      style={{ backgroundColor: FAMILY_HEX_MAP[displayFamily] || '#6B6D68' }}
                      title={`${getOlfactoryFamilyLabel(displayFamily, language)} · ${getNoteTierLabel(displayTier, language)}`}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center @[760px]:flex-wrap gap-x-2 gap-y-0.5 min-w-0">
                        <span
                          className="font-semibold text-sm text-[#181917] leading-snug truncate"
                          title={ing.name}
                        >
                          {ing.name}
                        </span>
                        {visibleColumns.dilution && (
                          <>
                            <span className="inline-flex shrink-0 items-center rounded-md bg-[#F3F2F1] px-1.5 py-0.5 text-[10px] font-medium text-[#4B4D48] whitespace-nowrap">
                              {ing.dilutionPercent}%{ing.solventNote ? ` ${ing.solventNote}` : ''}
                            </span>
                            <span className="inline-flex shrink-0 items-center rounded-md bg-[#FAF9F8] border border-[#EAEAE6] px-1.5 py-0.5 text-[10px] text-[#6B6D68] whitespace-nowrap">
                              {getIngredientOriginLabel(ing.origin, language)}
                            </span>
                          </>
                        )}
                        {visibleColumns.tags && ing.bottleLabel && (
                          <span
                            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-50/80 border border-amber-200/70 px-1.5 py-0.5 text-[10px] text-amber-800 font-medium truncate max-w-[160px] @[760px]:max-w-[200px]"
                            title={`${t.bottleLabelInputLabel} ${ing.bottleLabel}`}
                          >
                            <span>🏷️</span>
                            <span className="truncate">{ing.bottleLabel}</span>
                          </span>
                        )}
                      </div>

                      {/* Subline: CAS / INCI + Family / Tier + Tags preview */}
                      {(visibleColumns.cas ||
                        visibleColumns.family ||
                        visibleColumns.tier ||
                        (visibleColumns.tags && (ing.tags || []).length > 0)) && (
                        <div className="flex items-center @[760px]:flex-wrap gap-x-2 text-[11px] text-[#787A74] mt-0.5 min-w-0">
                          {visibleColumns.cas && ing.inciOrCas && (
                            <span className="font-mono whitespace-nowrap shrink-0">
                              {/^cas\b/i.test(ing.inciOrCas.trim())
                                ? ing.inciOrCas.trim()
                                : `CAS: ${ing.inciOrCas.trim()}`}
                            </span>
                          )}
                          {(visibleColumns.family || visibleColumns.tier) && (
                            <span className="inline-flex items-center gap-1 text-[#6B6D68] whitespace-nowrap truncate">
                              <span>
                                {[
                                  visibleColumns.family
                                    ? getOlfactoryFamilyLabel(displayFamily, language)
                                    : null,
                                  visibleColumns.tier
                                    ? getNoteTierLabel(displayTier, language)
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            </span>
                          )}
                          {visibleColumns.tags &&
                            (ing.tags || []).slice(0, 3).map((tg) => (
                              <span
                                key={tg}
                                className="hidden @[760px]:inline text-[#8B8D87] font-medium whitespace-nowrap"
                              >
                                #{tg}
                              </span>
                            ))}
                          {visibleColumns.tags && (ing.tags || []).length > 3 && (
                            <span className="hidden @[760px]:inline text-[#8B8D87]">
                              +{(ing.tags || []).length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right side optional columns + Actions */}
                  <div className="flex flex-wrap items-center justify-between @[760px]:justify-end gap-2.5 shrink-0 border-t @[760px]:border-t-0 pt-2 @[760px]:pt-0 border-[#F3F2F1]">
                    {/* Optional: IFRA */}
                    {visibleColumns.ifra && (
                      <div className="w-[64px] shrink-0 text-left @[760px]:text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {ifraStd?.status === 'prohibited' ||
                        ifraStd?.status === 'eu_banned' ||
                        ifraDisplayLimit === 0 ? (
                          <span className="font-semibold text-[#B91C1C]">0%</span>
                        ) : ifraStd?.status === 'exempt_fcf' ? (
                          <span className="font-medium text-[#15803D]">FCF</span>
                        ) : ifraDisplayLimit !== undefined ? (
                          <span className="text-[#181917]">{ifraDisplayLimit}%</span>
                        ) : ifraStd?.status === 'unrestricted' ? (
                          <span className="text-[#15803D] text-[11px]">
                            {tr(language, {
                              ru: 'Своб.',
                              
                              
                              
                              
                            })}
                          </span>
                        ) : (
                          <span className="text-[#8B8D87]">—</span>
                        )}
                      </div>
                    )}

                    {/* Optional: Supplier */}
                    {visibleColumns.supplier && (
                      <div
                        className="w-[108px] shrink-0 text-left text-xs text-[#575955] truncate"
                        title={ing.supplier || t.storeNotSet}
                      >
                        {ing.supplier || <span className="text-[#8B8D87]">—</span>}
                      </div>
                    )}

                    {/* Optional: Storage */}
                    {visibleColumns.storage && (
                      <div
                        className="w-[104px] shrink-0 text-left text-xs text-[#575955] truncate"
                        title={ing.storageLocation || '—'}
                      >
                        {ing.storageLocation || <span className="text-[#8B8D87]">—</span>}
                      </div>
                    )}

                    {/* Optional: Stock & Volume */}
                    {(visibleColumns.stock || visibleColumns.pack) && (
                      <div className="text-left @[760px]:text-right w-[122px] shrink-0">
                        <div className="text-xs font-mono font-semibold tabular-nums text-[#181917] whitespace-nowrap">
                          {visibleColumns.pack && (
                            <span>
                              {ing.quantityGrams} {unitLabel}
                            </span>
                          )}
                          {visibleColumns.stock && ing.remainingGrams !== undefined && (
                            <span
                              className={
                                visibleColumns.pack
                                  ? 'text-[#575955] font-normal ml-1'
                                  : 'text-[#181917]'
                              }
                            >
                              {visibleColumns.pack
                                ? `(${t.leftShort} ${ing.remainingGrams})`
                                : `${ing.remainingGrams} ${unitLabel}`}
                            </span>
                          )}
                          {!visibleColumns.pack &&
                            visibleColumns.stock &&
                            ing.remainingGrams === undefined && (
                              <span>
                                {ing.quantityGrams} {unitLabel}
                              </span>
                            )}
                        </div>
                        {visibleColumns.stock && outOfStock ? (
                          <div className="text-[10px] font-semibold text-[#B91C1C] whitespace-nowrap">
                            {tr(language, {
                              ru: 'Закончилось (0)',
                              
                              
                              
                              
                            })}
                          </div>
                        ) : visibleColumns.stock && runningLow ? (
                          <div className="text-[10px] font-semibold text-[#B45309] whitespace-nowrap">
                            {t.runningLowBadge}
                          </div>
                        ) : !visibleColumns.storage && ing.storageLocation ? (
                          <div className="text-[10px] text-[#787A74] truncate max-w-[122px]">
                            {ing.storageLocation}
                          </div>
                        ) : null}
                      </div>
                    )}

                    {/* Optional: Price */}
                    {visibleColumns.price && (
                      <div className="text-left @[760px]:text-right w-[104px] shrink-0">
                        <div className="text-xs font-mono font-semibold tabular-nums text-[#181917] whitespace-nowrap">
                          {formatCurrencyDecimal(unitPrice, language, currency)}/{unitLabel}
                        </div>
                        <div className="text-[10px] text-[#6B6D68] tabular-nums whitespace-nowrap">
                          {t.packShort} {formatCurrencyRub(ing.priceTotal, language, currency)}
                        </div>
                      </div>
                    )}

                    {/* Optional: Status Quick Selector + Direct Transition Action */}
                    {visibleColumns.status && (
                      <div className="flex flex-col gap-1 w-[128px] shrink-0">
                        <UnifiedSelect
                          value={ing.status}
                          onChange={(e) =>
                            handleQuickStatusChange(ing, e.target.value as IngredientStatus)
                          }
                          className={`w-full rounded-lg border px-2 py-1 text-xs font-medium transition-colors focus:outline-none ${
                            ing.status === 'in_stock'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70 dark:border-emerald-700/50 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/50'
                              : ing.status === 'ordered'
                                ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100/70 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/50'
                                : 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100/70 dark:border-sky-700/50 dark:bg-sky-950/40 dark:text-sky-300 dark:hover:bg-sky-900/50'
                          }`}
                          title={getIngredientStatusLabel(ing.status, language)}
                        >
                          <option value="in_stock">
                            {getIngredientStatusLabel('in_stock', language)}
                          </option>
                          <option value="ordered">
                            {getIngredientStatusLabel('ordered', language)}
                          </option>
                          <option value="wishlist">
                            {getIngredientStatusLabel('wishlist', language)}
                          </option>
                        </UnifiedSelect>

                        {ing.status === 'ordered' && (
                          <button
                            type="button"
                            onClick={() => {
                              setStockLocationTarget(ing);
                              setStockLocationDraft(ing.storageLocation || '');
                            }}
                            className="inline-flex w-full items-center justify-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 hover:bg-emerald-100 transition-colors whitespace-nowrap"
                            title={tr(language, {
                              ru: 'Добавить на склад и указать место хранения',
                              
                              
                              
                              
                            })}
                          >
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">
                              {tr(language, {
                                ru: 'На склад',
                                
                                
                                
                                
                              })}
                            </span>
                          </button>
                        )}
                        {ing.status === 'wishlist' && (
                          <button
                            type="button"
                            onClick={() => handleMarkAsPurchased(ing)}
                            className="inline-flex w-full items-center justify-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 hover:bg-emerald-100 transition-colors whitespace-nowrap"
                            title={t.boughtTitle}
                          >
                            <Check className="h-3 w-3 shrink-0" />
                            <span className="truncate">{t.boughtBtn}</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* 5. Actions & Details Toggle Button */}
                    <div className="flex items-center justify-end gap-1 w-[164px] shrink-0">
                      {ing.status === 'in_stock' && !outOfStock ? (
                        <button
                          type="button"
                          onClick={() => handleMarkOutOfStock(ing)}
                          className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-1.5 text-[#B91C1C] hover:bg-[#FEE2E2] transition-colors"
                          title={tr(language, {
                            ru: 'Закончился — обнулить остаток и перезаказать',
                            
                            
                            
                            
                          })}
                        >
                          <PackageX className="h-3.5 w-3.5" />
                        </button>
                      ) : (outOfStock || ing.status === 'wishlist' || ing.status === 'ordered') ? (
                        <button
                          type="button"
                          onClick={() =>
                            setReorderState({
                              ingredient: ing,
                              markedOutOfStock: false,
                            })
                          }
                          className="rounded-md border border-[var(--theme-accent)]/40 bg-[var(--theme-accent-soft)] p-1.5 text-[var(--theme-accent)] hover:opacity-90 transition-colors"
                          title={tr(language, {
                            ru: 'Перезаказать или перенести в вишлист',
                            
                            
                            
                            
                          })}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      ) : null}

                      {!visibleColumns.status && ing.status === 'ordered' && (
                        <button
                          type="button"
                          onClick={() => {
                            setStockLocationTarget(ing);
                            setStockLocationDraft(ing.storageLocation || '');
                          }}
                          className="rounded-md border border-emerald-300 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100 transition-colors"
                          title={tr(language, {
                            ru: 'Добавить на склад и указать место хранения',
                            
                            
                            
                            
                          })}
                        >
                          <MapPin className="h-3.5 w-3.5" />
                        </button>
                      )}

                      {projects.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setEstimateTargetIng(ing);
                            setEstimateProjectId(
                              ing.plannedProjectIds?.[0] ||
                                ing.usedInProjectIds?.[0] ||
                                projects[0].id
                            );
                            setEstimateQty(String(ing.quantityGrams || 10));
                          }}
                          className="rounded-md p-1.5 text-[#575955] hover:bg-[#F1F1EE] hover:text-[#181917] transition-colors"
                          title={t.addToEstimateTitle}
                          aria-label={t.addToEstimateAria(ing.name)}
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditModal(ing)}
                        className="rounded-md p-1.5 text-[#575955] hover:bg-[#F1F1EE] hover:text-[#181917] transition-colors"
                        title={t.editTitle}
                        aria-label={t.editAria(ing.name)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteIngredient(ing.id)}
                        className="rounded-md p-1.5 text-[#787A74] hover:bg-red-50 hover:text-red-700 transition-colors"
                        title={t.deleteTitle}
                        aria-label={t.deleteAria(ing.name)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      {/* Дополнительно / Скрыть icon-only button */}
                      <button
                        type="button"
                        onClick={() => toggleExpandIngredient(ing.id)}
                        className={`inline-flex items-center justify-center rounded-md border p-1.5 transition-colors ${
                          isExpanded
                            ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                            : 'border-[#E4E4E0] bg-[#FAF9F8] text-[#4B4D48] hover:bg-[#EAEAE6]'
                        }`}
                        title={isExpanded ? t.hideDetailsBtn : t.detailsBtn}
                        aria-label={isExpanded ? t.hideDetailsBtn : t.detailsBtn}
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Project usage bar directly visible on «Закончилось» cards */}
                {catalogSubTab === 'out_of_stock' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EFEA] bg-[#FAF9F8]/70 px-4 py-1.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="text-[11px] font-medium text-[#605E5C] whitespace-nowrap">
                        {tr(language, {
                          ru: 'Использовался в проекте:',
                          
                          
                          
                          
                        })}
                      </span>
                      <ProjectUsagePicker
                        mode="used"
                        variant="inline"
                        language={language}
                        projects={projects}
                        estimates={estimates}
                        ingredient={ing}
                        selectedProjectIds={ing.usedInProjectIds || []}
                        note={ing.usedInProjectNote || ''}
                        onChange={({ projectIds, note }) =>
                          onUpdateIngredient({
                            ...ing,
                            usedInProjectIds: projectIds,
                            usedInProjectNote: note,
                          })
                        }
                      />
                    </div>
                  </div>
                )}

                {/* Expanded Accordion: «Дополнительно» */}
                {isExpanded && (
                  <div className="border-t border-[#EAEAE6] bg-[#FAF9F8] px-4 py-3 text-xs space-y-2.5">
                    {/* Row 1: Full-width Scent Profile */}
                    <div className="leading-relaxed text-[#181917]">
                      <span className="font-semibold text-[#575955]">{t.scentProfileLabel}</span>
                      <span>
                        {ing.olfactoryNotes || <span className="text-[#8B8D87] italic">{t.noDescriptionYet}</span>}
                      </span>
                    </div>

                    {/* Row 2: All Secondary Specs neatly in a horizontal inline row */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 py-2 border-y border-[#EAEAE6] text-[11px]">
                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <span className="text-[#787A74]">{t.colFamilyTier}:</span>
                        <span className="font-medium text-[#181917]">
                          {getOlfactoryFamilyLabel(ing.family, language)} · {getNoteTierLabel(ing.tier, language)}
                        </span>
                      </span>

                      <span className="text-[#D2D0CE]" aria-hidden="true">·</span>

                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <span className="text-[#787A74]">{t.colLongevitySillage}:</span>
                        <span className="font-medium text-[#181917]">
                          {ing.longevityLabel || '—'} · {getSillageLabel(ing.sillage, language).split(' ')[0]}
                        </span>
                      </span>

                      <span className="text-[#D2D0CE]" aria-hidden="true">·</span>

                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <span className="text-[#787A74]">IFRA 51:</span>
                        <span className="font-medium font-mono text-[#181917]">
                          {(() => {
                            const ifraStd = resolveIfraStandard(ing);
                            const displayLimit =
                              ifraStd !== undefined
                                ? ifraStd.category4LimitPercent
                                : ing.ifraLimitPercent;

                            if (
                              ifraStd?.status === 'prohibited' ||
                              ifraStd?.status === 'eu_banned' ||
                              displayLimit === 0
                            ) {
                              return <span className="font-semibold text-[#B91C1C]">0% (Ban)</span>;
                            }
                            if (ifraStd?.status === 'exempt_fcf') {
                              return <span className="font-medium text-[#15803D]">FCF</span>;
                            }
                            if (displayLimit !== undefined) {
                              return <span>{displayLimit}%</span>;
                            }
                            if (ifraStd?.status === 'unrestricted') {
                              return <span className="text-[#15803D]">Свободно</span>;
                            }
                            return '—';
                          })()}
                        </span>
                      </span>

                      <span className="text-[#D2D0CE]" aria-hidden="true">·</span>

                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <MapPin className="h-3 w-3 text-[#787A74] shrink-0" />
                        <span className="text-[#787A74]">{t.colStorage}:</span>
                        <span className="font-medium text-[#181917]">{ing.storageLocation || '—'}</span>
                      </span>

                      <span className="text-[#D2D0CE]" aria-hidden="true">·</span>

                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <span className="text-[#787A74]">{t.lastPurchaseDateLabel}:</span>
                        <span className="font-medium font-mono text-[#181917]">
                          {ing.purchaseDate || t.notPurchased}
                        </span>
                      </span>
                    </div>

                    {/* Row 3: Bottle Label, Store & Purchase URL cleanly in a row */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <div className="inline-flex items-center gap-1.5 shrink-0">
                        <span className="text-[#605E5C] font-medium whitespace-nowrap text-[11px]">
                          🏷️ {t.bottleLabelInputLabel}
                        </span>
                        <input
                          type="text"
                          value={ing.bottleLabel || ''}
                          onChange={(e) => onUpdateIngredient({ ...ing, bottleLabel: e.target.value })}
                          placeholder={t.bottleLabelPlaceholder}
                          className="w-36 @[760px]:w-44 rounded border border-[#E4E4E0] bg-white px-2 py-1 text-xs text-[#181917] placeholder:text-[#8B8D87] focus:border-[var(--theme-accent)] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#323130]">
                        <Store className="h-3.5 w-3.5 text-[#605E5C] shrink-0" />
                        <span className="text-[#605E5C] font-medium whitespace-nowrap">{t.storeColon}</span>
                        {(() => {
                          const currentSup = (ing.supplier || '').trim();
                          const inManagedList = enabledSupplierStores.some(
                            (s) => s.name.toLowerCase() === currentSup.toLowerCase()
                          );
                          const isCustomMode =
                            Boolean(customRowSupplierIds[ing.id]) ||
                            (Boolean(currentSup) && !inManagedList);
                          if (isCustomMode) {
                            return (
                              <div className="inline-flex items-center gap-1">
                                <input
                                  type="text"
                                  value={ing.supplier || ''}
                                  onChange={(e) =>
                                    onUpdateIngredient({ ...ing, supplier: e.target.value })
                                  }
                                  placeholder={t.storeNamePlaceholder}
                                  aria-label={t.storeForAria(ing.name)}
                                  className="w-28 @[760px]:w-36 rounded border border-[#E4E4E0] bg-white px-2 py-1 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                                />
                                {enabledSupplierStores.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCustomRowSupplierIds((prev) => ({
                                        ...prev,
                                        [ing.id]: false,
                                      }))
                                    }
                                    className="rounded border border-[#E4E4E0] bg-white px-1.5 py-1 text-[10px] text-[#605E5C] hover:text-[#181917]"
                                    title={tr(language, {
                                      ru: 'Выбрать из списка магазинов',
                                      
                                      
                                      
                                      
                                    })}
                                  >
                                    ×
                                  </button>
                                )}
                              </div>
                            );
                          }
                          const matchedStore = enabledSupplierStores.find(
                            (s) => s.name.toLowerCase() === currentSup.toLowerCase()
                          );
                          return (
                            <UnifiedSelect
                              value={matchedStore ? matchedStore.name : '__none__'}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '__none__') {
                                  onUpdateIngredient({ ...ing, supplier: '' });
                                  return;
                                }
                                if (val === '__custom__') {
                                  setCustomRowSupplierIds((prev) => ({ ...prev, [ing.id]: true }));
                                  return;
                                }
                                if (val === '__manage__') {
                                  onOpenSuppliersManager?.();
                                  return;
                                }
                                const chosen = enabledSupplierStores.find((s) => s.name === val);
                                onUpdateIngredient({
                                  ...ing,
                                  supplier: val,
                                  ...(chosen && !ing.purchaseUrl?.trim()
                                    ? {
                                        purchaseUrl: buildSupplierSearchUrl(
                                          chosen,
                                          ing.name,
                                          ing.inciOrCas
                                        ),
                                      }
                                    : {}),
                                });
                              }}
                              aria-label={t.storeForAria(ing.name)}
                              className="w-40 @[760px]:w-48 rounded border border-[#E4E4E0] bg-white px-2 py-1 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                            >
                              <option value="__none__">
                                {tr(language, {
                                  ru: 'Не указывать магазин',
                                  
                                  
                                  
                                  
                                })}
                              </option>
                              {enabledSupplierStores.map((st) => (
                                <option key={st.id} value={st.name}>
                                  {st.name}
                                </option>
                              ))}
                              <option value="__custom__">
                                {tr(language, {
                                  ru: 'Другой (вручную)…',
                                  
                                  
                                  
                                  
                                })}
                              </option>
                              {onOpenSuppliersManager && (
                                <option value="__manage__">
                                  {tr(language, {
                                    ru: 'Управление магазинами…',
                                    
                                    
                                    
                                    
                                  })}
                                </option>
                              )}
                            </UnifiedSelect>
                          );
                        })()}
                        {enabledSupplierStores.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              setCustomRowSupplierIds((prev) => ({ ...prev, [ing.id]: false }));
                              onUpdateIngredient({
                                ...ing,
                                supplier: st.name,
                                purchaseUrl: buildSupplierSearchUrl(st, ing.name, ing.inciOrCas),
                              });
                            }}
                            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                              (ing.supplier || '').trim().toLowerCase() === st.name.toLowerCase()
                                ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                                : 'border-[#E4E4E0] bg-white text-[#323130] hover:border-[var(--theme-accent)]/60 hover:text-[var(--theme-accent)]'
                            }`}
                            title={st.baseUrl}
                          >
                            <span>{st.name}</span>
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-1 flex-wrap items-center gap-1.5 min-w-[220px]">
                        <span className="text-xs text-[#605E5C] shrink-0 font-medium whitespace-nowrap">{t.urlColon}</span>
                        <input
                          type="url"
                          value={ing.purchaseUrl || ''}
                          onChange={(e) => onUpdateIngredient({ ...ing, purchaseUrl: e.target.value })}
                          placeholder={t.urlPlaceholder}
                          aria-label={t.urlForAria(ing.name)}
                          className="min-w-[120px] flex-1 rounded border border-[#E4E4E0] bg-white px-2.5 py-1 font-mono text-xs text-[var(--theme-accent)] placeholder:text-[#8B8D87] focus:border-[var(--theme-accent)] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handlePasteUrlToRow(ing)}
                          className="inline-flex items-center gap-1 rounded border border-[#E4E4E0] bg-white px-2 py-1 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1] whitespace-nowrap shrink-0"
                          title={t.pasteUrlTitle}
                        >
                          <ClipboardPaste className="h-3 w-3 text-[var(--theme-accent)]" />
                          <span>{t.pasteBtn}</span>
                        </button>
                        <button
                          type="button"
                          disabled={!ing.purchaseUrl?.trim()}
                          onClick={() => handleCopyUrl(ing.purchaseUrl || '', ing.id)}
                          className="inline-flex items-center gap-1 rounded border border-[#E4E4E0] bg-white px-2 py-1 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1] disabled:opacity-40 whitespace-nowrap shrink-0"
                          title={t.copyUrlTitle}
                        >
                          <ClipboardCopy className="h-3 w-3 text-[#605E5C]" />
                          <span>{copiedId === ing.id ? t.copiedBtn : t.copyBtn}</span>
                        </button>
                        {toSafeHttpUrl(ing.purchaseUrl) && (
                          <a
                            href={toSafeHttpUrl(ing.purchaseUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-[#E4E4E0] bg-white px-2 py-1 text-[11px] font-medium text-[var(--theme-accent)] hover:bg-[#F3F2F1] whitespace-nowrap shrink-0"
                            title={t.openUrlTitle}
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Row 3B: Project usage (planned or used) */}
                    {catalogSubTab !== 'out_of_stock' && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EAEAE6]">
                        <span className="text-[11px] font-medium text-[#605E5C] whitespace-nowrap">
                          {ing.status === 'wishlist' || ing.status === 'ordered'
                            ? tr(language, {
                                ru: 'Хочу использовать в проекте:',
                                
                                
                                
                                
                              })
                            : tr(language, {
                                ru: 'Использовался в проекте:',
                                
                                
                                
                                
                              })}
                        </span>
                        <ProjectUsagePicker
                          mode={
                            ing.status === 'wishlist' || ing.status === 'ordered'
                              ? 'planned'
                              : 'used'
                          }
                          variant="inline"
                          language={language}
                          projects={projects}
                          estimates={estimates}
                          ingredient={ing}
                          selectedProjectIds={
                            ing.status === 'wishlist' || ing.status === 'ordered'
                              ? ing.plannedProjectIds || []
                              : ing.usedInProjectIds || []
                          }
                          note={
                            ing.status === 'wishlist' || ing.status === 'ordered'
                              ? ing.plannedProjectNote || ''
                              : ing.usedInProjectNote || ''
                          }
                          onChange={({ projectIds, note }) =>
                            onUpdateIngredient(
                              ing.status === 'wishlist' || ing.status === 'ordered'
                                ? {
                                    ...ing,
                                    plannedProjectIds: projectIds,
                                    plannedProjectNote: note,
                                  }
                                : {
                                    ...ing,
                                    usedInProjectIds: projectIds,
                                    usedInProjectNote: note,
                                  }
                            )
                          }
                        />
                      </div>
                    )}

                    {/* Row 4: Tags bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EAEAE6]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Tag className="h-3 w-3 text-[var(--theme-accent)] shrink-0" />
                        <span className="text-[11px] font-medium text-[#605E5C]">{t.cardTagAssignLabel}</span>
                        {(ing.tags || []).map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 rounded-md bg-white border border-[#E4E4E0] px-2 py-0.5 text-[11px] text-[#4B4D48]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setCardTagDraft('');
                          setTagPickerIngId((prev) => (prev === ing.id ? null : ing.id));
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#4B4D48] hover:bg-[#F3F2F1] transition-colors"
                      >
                        <Tag className="h-3 w-3 text-[var(--theme-accent)]" />
                        <span>{tagPickerIngId === ing.id ? t.closeFormAria : t.cardTagsBtn}</span>
                      </button>
                    </div>

                    {/* Inline Card Tag Picker if open */}
                    {tagPickerIngId === ing.id && (
                      <div className="rounded-lg border border-[#EAEAE6] bg-white p-3 space-y-2 mt-2">
                        <form
                          onSubmit={(e) => handleAddCardTagSubmit(e, ing)}
                          className="flex items-center gap-1.5"
                        >
                          <input
                            type="text"
                            value={cardTagDraft}
                            onChange={(e) => setCardTagDraft(e.target.value)}
                            placeholder={t.cardTagInputPlaceholder}
                            className="w-48 rounded border border-[#E4E4E0] bg-white px-2.5 py-1 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={!cardTagDraft.trim()}
                            className="inline-flex items-center gap-1 rounded border border-[#E4E4E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#181917] hover:bg-[#F3F2F1] disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3 text-[var(--theme-accent)]" />
                            <span>{t.modalTagAddBtn}</span>
                          </button>
                        </form>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {Array.from(new Set([...mergedTags, ...(ing.tags || [])])).map((tag) => {
                            const assigned = (ing.tags || []).some(
                              (tg) => tg.toLowerCase() === tag.toLowerCase()
                            );
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => handleToggleTagOnIngredient(ing, tag)}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                  assigned
                                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                                    : 'border-[#E4E4E0] bg-white text-[#575955] hover:text-[#181917]'
                                }`}
                              >
                                {assigned && <Check className="h-3 w-3 shrink-0" />}
                                <span>#{tag}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
          </div>
          </div>
        </div>
      ) : null)}

      {/* Quick Add-to-Project-Estimate Modal */}
      {estimateTargetIng && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181917]/40 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEstimateTargetIng(null)}
        >
          <form
            onSubmit={handleConfirmAddToEstimate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[#E4E4E0] bg-white p-6 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#181917]">{t.estModalTitle}</h3>
              <button
                type="button"
                onClick={() => setEstimateTargetIng(null)}
                className="rounded p-1 text-[#575955] hover:bg-[#F1F1EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#575955]">
              {t.estModalIngLabel}{' '}
              <strong className="text-[#181917]">{estimateTargetIng.name}</strong>
            </p>
            <div>
              <label className="block text-xs font-medium text-[#575955] mb-1">
                {t.estModalProjectLabel}
              </label>
              <UnifiedSelect
                value={estimateProjectId}
                onChange={(e) => setEstimateProjectId(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E0] px-3 py-2 text-sm"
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
                {t.estModalReqQty(formatUnit(estimateTargetIng.unit, language))}
              </label>
              <input
                type="number"
                min={0.01}
                step="any"
                value={estimateQty}
                onChange={(e) => setEstimateQty(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E0] px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEstimateTargetIng(null)}
                className="rounded-lg border border-[#E4E4E0] px-4 py-2 text-xs font-medium text-[#181917]"
              >
                {t.cancelBtn}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
              >
                {t.addToEstSubmit}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Move Ordered Ingredient to In-Stock with Storage Location Prompt */}
      {stockLocationTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181917]/40 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setStockLocationTarget(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleMarkAsPurchased(stockLocationTarget, stockLocationDraft);
              setStockLocationTarget(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[#E4E4E0] bg-white p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#181917]">
                {tr(language, {
                  ru: 'Добавить на склад',
                  
                  
                  
                  
                })}
              </h3>
              <button
                type="button"
                onClick={() => setStockLocationTarget(null)}
                className="rounded p-1 text-[#575955] hover:bg-[#F1F1EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#575955]">
              <strong className="text-[#181917]">{stockLocationTarget.name}</strong> —{' '}
              {tr(language, {
                ru: 'укажите место хранения, где будет размещён флакон на складе.',
                
                
                
                
              })}
            </p>
            <div>
              <label className="block text-xs font-medium text-[#575955] mb-1">
                {t.storageLocationLabel}
              </label>
              <input
                type="text"
                autoFocus
                value={stockLocationDraft}
                onChange={(e) => setStockLocationDraft(e.target.value)}
                placeholder={t.storagePlaceholder}
                className="w-full rounded-lg border border-[#E4E4E0] px-3 py-2 text-sm text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStockLocationTarget(null)}
                className="rounded-lg border border-[#E4E4E0] px-4 py-2 text-xs font-medium text-[#181917]"
              >
                {t.cancelBtn}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
              >
                {tr(language, {
                  ru: 'Добавить на склад',
                  
                  
                  
                  
                })}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create / Edit Ingredient Full-Screen Studio View */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#FAF9F8]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveModal}
            className="flex h-full w-full flex-col overflow-hidden"
          >
            {/* Sticky Top Bar: Title + Floating Quick Search + Close */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E0] bg-white px-5 py-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <h2 className="text-lg font-bold text-[#181917] whitespace-nowrap">
                  {editingId ? t.editIngTitle : t.newIngTitle}
                </h2>
                {form.quantityGrams > 0 && form.priceTotal > 0 && (
                  <span className="hidden sm:inline-flex items-center rounded-md border border-[#E4E4E0] bg-[#FAF9F8] px-2 py-0.5 font-mono text-xs text-[#575955] tabular-nums">
                    {formatCurrencyDecimal(form.priceTotal / form.quantityGrams, language, currency)}/
                    {formatUnit(form.unit, language)}
                  </span>
                )}
              </div>

              {/* Compact Quick Search with Floating Dropdown */}
              <div className="relative flex-1 min-w-[260px] max-w-xl">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
                <input
                  type="text"
                  value={modalLibrarySearch}
                  onChange={(e) => {
                    const val = e.target.value;
                    setModalLibrarySearch(val);
                    if (autoFillRfShopUrl && !manualUrlEdited && !noSupplierSelected) {
                      const q = val.trim() || form.name.trim();
                      setForm((prev) => {
                        const targetStore =
                          enabledSupplierStores.find(
                            (s) => s.name.toLowerCase() === (prev.supplier || '').trim().toLowerCase()
                          ) || defaultSupplierStore;
                        return {
                          ...prev,
                          purchaseUrl:
                            q || prev.inciOrCas?.trim()
                              ? buildSupplierSearchUrl(targetStore, q, prev.inciOrCas)
                              : '',
                          supplier:
                            (q || prev.inciOrCas?.trim()) && !prev.supplier?.trim()
                              ? targetStore.name
                              : prev.supplier,
                        };
                      });
                    }
                  }}
                  placeholder={tr(language, {
                    ru: 'Быстрый поиск в библиотеке и магазинах (название или CAS)...',
                    
                    
                    
                    
                  })}
                  className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAF9F8] py-1.5 pl-8 pr-14 text-xs text-[#181917] placeholder:text-[#8B8D87] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {(storeSearchLoading || loadingProductUrl) && (
                    <Loader2 className="pointer-events-none h-3.5 w-3.5 animate-spin text-[var(--theme-accent)]" />
                  )}
                  {modalLibrarySearch && (
                    <button
                      type="button"
                      onClick={() => setModalLibrarySearch('')}
                      className="rounded p-0.5 text-[#787A74] hover:bg-[#EAEAE6] hover:text-[#181917] transition-colors"
                      aria-label={tr(language, {
                        ru: 'Очистить поиск',
                        
                        
                        
                        
                      })}
                      title={tr(language, {
                        ru: 'Очистить поиск',
                        
                        
                        
                        
                      })}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                {modalLibrarySearch.trim().length > 0 && (() => {
                  const qLib = modalLibrarySearch.trim().toLowerCase();
                  const matchedLibraryItems = library
                    .filter((item) => {
                      return (
                        item.name.toLowerCase().includes(qLib) ||
                        (item.inciOrCas || '').toLowerCase().includes(qLib) ||
                        item.scentDescription.toLowerCase().includes(qLib)
                      );
                    })
                    .slice(0, 10);
                  const foundStoreEntries = storeSearchEntries.filter(
                    (entry) => entry.status === 'found' && entry.results.length > 0
                  );

                  return (
                    <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-80 overflow-y-auto divide-y divide-[#EAEAE6] rounded-lg border border-[#E4E4E0] bg-white shadow-xl">
                      {matchedLibraryItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            const resolvedStd = resolveIfraStandard({
                              name: item.name,
                              inciOrCas: item.inciOrCas,
                            });
                            const resolvedIfraLimit = resolvedStd
                              ? resolvedStd.category4LimitPercent
                              : item.ifraLimitPercent;
                            manualPriceEditedRef.current = false;
                            manualDilutionEditedRef.current = false;
                            const parsedItemDil = parseDilutionFromName(item.name);
                            setForm((prev) => {
                              const targetStore =
                                enabledSupplierStores.find(
                                  (s) => s.name.toLowerCase() === (prev.supplier || '').trim().toLowerCase()
                                ) || defaultSupplierStore;
                              return {
                                ...prev,
                                name: item.name,
                                inciOrCas: item.inciOrCas || prev.inciOrCas,
                                family: item.family,
                                tier: item.tier,
                                origin: item.origin,
                                dilutionPercent: parsedItemDil ? parsedItemDil.dilutionPercent : 100,
                                ...(parsedItemDil?.solventNote
                                  ? { solventNote: parsedItemDil.solventNote }
                                  : {}),
                                ifraLimitPercent: resolvedIfraLimit,
                                longevityLabel: item.blotterLongevity || prev.longevityLabel,
                                olfactoryNotes:
                                  item.scentDescription || item.properties || prev.olfactoryNotes,
                                purchaseUrl:
                                  autoFillRfShopUrl && !manualUrlEdited && !noSupplierSelected
                                    ? buildSupplierSearchUrl(targetStore, item.name, item.inciOrCas)
                                    : prev.purchaseUrl,
                                supplier:
                                  autoFillRfShopUrl && !noSupplierSelected && !prev.supplier?.trim()
                                    ? targetStore.name
                                    : prev.supplier,
                              };
                            });
                            setModalLibrarySearch('');
                          }}
                          className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs hover:bg-[#F3F2F1]"
                        >
                          <span className="font-medium text-[#181917] truncate">
                            {item.name}
                            {item.inciOrCas ? (
                              <span className="ml-1.5 font-mono text-[11px] text-[#6B6D68]">
                                ({item.inciOrCas})
                              </span>
                            ) : null}
                          </span>
                          <span className="shrink-0 text-[11px] text-[var(--theme-accent)]">
                            {getOlfactoryFamilyLabel(item.family, language)} ·{' '}
                            {getNoteTierLabel(item.tier, language)}
                          </span>
                        </button>
                      ))}

                      {matchedLibraryItems.length === 0 && foundStoreEntries.length > 0 && (
                        <div className="bg-[#FFFBEB] px-3 py-1.5 text-[11px] text-[#92400E]">
                          {tr(language, {
                            ru: 'В библиотеке не найдено — найдено в магазинах базы (данные и описание подгрузятся автоматически)',
                            
                            
                            
                            
                          })}
                        </div>
                      )}

                      {foundStoreEntries.map((entry) => (
                        <div key={`search-group-${entry.storeId}`}>
                          <div className="bg-[#FAF9F8] px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#6B6D68] flex items-center gap-1.5">
                            <Store className="h-3 w-3 text-[var(--theme-accent)]" />
                            <span>
                              {entry.storeName} ({entry.results.length})
                            </span>
                          </div>
                          {entry.results.slice(0, 6).map((prod) => {
                            const details = loadedStoreDetailsByUrl[prod.url];
                            const effectivePacks =
                              details && details.packs.length > 0 ? details.packs : prod.packs;
                            const inStockPacks = effectivePacks.filter((p) => p.inStock);
                            const unitLabel = details?.packUnit || (entry.platform === 'parfclub' ? 'г' : 'мл');
                            return (
                              <button
                                key={`${entry.storeId}-${prod.id}-${prod.url}`}
                                type="button"
                                onClick={() => {
                                  applyStoreProductToForm(
                                    {
                                      storeId: entry.storeId,
                                      storeName: entry.storeName,
                                      platform: entry.platform,
                                    },
                                    prod,
                                    {
                                      replaceName: true,
                                      forceSyncPrice: true,
                                      fetchFullDetails: true,
                                      onlyFillEmpty: false,
                                    }
                                  );
                                  setModalLibrarySearch('');
                                }}
                                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-[#F3F2F1]"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      className={`h-2 w-2 shrink-0 rounded-full ${
                                        prod.inStock ? 'bg-emerald-500' : 'bg-[#C8C8C2]'
                                      }`}
                                    />
                                    <span className="font-medium text-[#181917] truncate">
                                      {prod.title}
                                    </span>
                                    {prod.cas && (
                                      <span className="shrink-0 font-mono text-[10px] text-[#6B6D68]">
                                        CAS {prod.cas}
                                      </span>
                                    )}
                                  </div>
                                  {inStockPacks.length > 0 ? (
                                    <div className="mt-0.5 text-[11px] text-emerald-700 truncate tabular-nums">
                                      {inStockPacks
                                        .slice(0, 4)
                                        .map((p) => `${p.sizeLabel} ${unitLabel} · ${p.price} ${currencySymbol}`)
                                        .join(' · ')}
                                      {inStockPacks.length > 4 ? ` +${inStockPacks.length - 4}` : ''}
                                    </div>
                                  ) : prod.minPrice > 0 ? (
                                    <div className="mt-0.5 text-[11px] text-emerald-700 tabular-nums">
                                      {prod.minPrice} {currencySymbol}
                                    </div>
                                  ) : !prod.inStock ? (
                                    <div className="mt-0.5 text-[11px] text-[#8B8D87]">
                                      {tr(language, {
                                        ru: 'Нет в наличии',
                                        
                                        
                                        
                                        
                                      })}
                                    </div>
                                  ) : null}
                                </div>
                                <span className="shrink-0 rounded border border-[#E4E4E0] bg-white px-2 py-0.5 text-[10px] font-medium text-[var(--theme-accent)]">
                                  {tr(language, {
                                    ru: 'Загрузить и выбрать',
                                    
                                    
                                    
                                    
                                  })}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ))}

                      {matchedLibraryItems.length === 0 &&
                        foundStoreEntries.length === 0 &&
                        !storeSearchLoading && (
                          <div className="px-3 py-2.5 text-xs text-[#787A74]">
                            {tr(language, {
                              ru: 'Ничего не найдено ни в библиотеке, ни в подключённых магазинах.',
                              
                              
                              
                              
                            })}
                          </div>
                        )}
                    </div>
                  );
                })()}
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#575955] hover:bg-[#F1F1EE] hover:text-[#181917]"
                aria-label={t.closeFormAria}
              >
                <X className="h-4 w-4" />
                <span className="hidden sm:inline">{t.cancelBtn}</span>
              </button>
            </div>

            {/* Full-Screen 3-Column Studio Body (Zero Vertical Scroll on Desktop) */}
            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
              <div className="mx-auto grid max-w-[1680px] grid-cols-1 gap-4 lg:grid-cols-12 items-start">
                {/* COLUMN 1: Identity, Classification & Scent Profile */}
                <section className="lg:col-span-4 rounded-xl border border-[#E4E4E0] bg-white p-4 space-y-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6D68]">
                    {tr(language, {
                      ru: 'Основное и классификация',
                      
                      
                      
                      
                    })}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#575955] mb-1">
                      {t.ingNameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => {
                        const nextName = e.target.value;
                        const parsedDil = !manualDilutionEditedRef.current
                          ? parseDilutionFromName(nextName)
                          : null;
                        setForm((prev) => {
                          const targetStore =
                            enabledSupplierStores.find(
                              (s) => s.name.toLowerCase() === (prev.supplier || '').trim().toLowerCase()
                            ) || defaultSupplierStore;
                          return {
                            ...prev,
                            name: nextName,
                            ...(!manualDilutionEditedRef.current
                              ? {
                                  dilutionPercent: parsedDil ? parsedDil.dilutionPercent : 100,
                                  ...(parsedDil?.solventNote
                                    ? { solventNote: parsedDil.solventNote }
                                    : {}),
                                }
                              : {}),
                            purchaseUrl:
                              autoFillRfShopUrl && !manualUrlEdited && !noSupplierSelected
                                ? nextName.trim() || prev.inciOrCas?.trim()
                                  ? buildSupplierSearchUrl(targetStore, nextName, prev.inciOrCas)
                                  : ''
                                : prev.purchaseUrl,
                            supplier:
                              autoFillRfShopUrl &&
                              !manualUrlEdited &&
                              !noSupplierSelected &&
                              (nextName.trim() || prev.inciOrCas?.trim()) &&
                              !prev.supplier?.trim()
                                ? targetStore.name
                                : prev.supplier,
                          };
                        });
                      }}
                      placeholder={t.ingNamePlaceholder}
                      className="w-full rounded-lg border border-[#E4E4E0] px-3 py-1.5 text-sm text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        CAS / INCI
                      </label>
                      <input
                        type="text"
                        value={form.inciOrCas || ''}
                        onChange={(e) => {
                          const nextCas = e.target.value;
                          setForm((prev) => {
                            const targetStore =
                              enabledSupplierStores.find(
                                (s) => s.name.toLowerCase() === (prev.supplier || '').trim().toLowerCase()
                              ) || defaultSupplierStore;
                            return {
                              ...prev,
                              inciOrCas: nextCas,
                              purchaseUrl:
                                autoFillRfShopUrl && !manualUrlEdited && !noSupplierSelected
                                  ? prev.name.trim() || nextCas.trim()
                                    ? buildSupplierSearchUrl(targetStore, prev.name, nextCas)
                                    : ''
                                  : prev.purchaseUrl,
                            };
                          });
                        }}
                        placeholder="CAS 8016-96-4"
                        className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 font-mono text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        {t.statusLabel}
                      </label>
                      <UnifiedSelect
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value as IngredientStatus })}
                        className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 text-xs"
                      >
                        {(['in_stock', 'wishlist', 'ordered'] as IngredientStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {getIngredientStatusLabel(s, language)}
                          </option>
                        ))}
                      </UnifiedSelect>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <label className="block text-xs font-medium text-[#575955] truncate">
                          {t.familyLabel}
                        </label>
                        {matchedLibraryForForm && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-[#787A74] shrink-0">
                            <Lock className="h-2.5 w-2.5 shrink-0" />
                          </span>
                        )}
                      </div>
                      {matchedLibraryForForm ? (
                        <div
                          className="flex items-center justify-between gap-1.5 w-full rounded-lg border border-[#E4E4E0] bg-[#F3F2F1] px-2.5 py-1.5 text-xs text-[#575955] cursor-not-allowed select-none"
                          title={tr(language, {
                            ru: 'Семейство задано в библиотеке ингредиентов и недоступно для изменения',
                            
                            
                            
                            
                          })}
                        >
                          <span className="truncate">
                            {getOlfactoryFamilyLabel(matchedLibraryForForm.family, language)}
                          </span>
                          <Lock className="h-3 w-3 shrink-0 text-[#8A8886]" />
                        </div>
                      ) : (
                        <UnifiedSelect
                          value={form.family}
                          onChange={(e) => setForm({ ...form, family: e.target.value as OlfactoryFamilyKey })}
                          className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 text-xs"
                        >
                          {OLFACTORY_FAMILIES.map((f) => (
                            <option key={f.key} value={f.key}>
                              {getOlfactoryFamilyLabel(f.key, language)}
                            </option>
                          ))}
                        </UnifiedSelect>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <label className="block text-xs font-medium text-[#575955] truncate">
                          {t.tierLabel}
                        </label>
                        {matchedLibraryForForm && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-[#787A74] shrink-0">
                            <Lock className="h-2.5 w-2.5 shrink-0" />
                          </span>
                        )}
                      </div>
                      {matchedLibraryForForm ? (
                        <div
                          className="flex items-center justify-between gap-1.5 w-full rounded-lg border border-[#E4E4E0] bg-[#F3F2F1] px-2.5 py-1.5 text-xs text-[#575955] cursor-not-allowed select-none"
                          title={tr(language, {
                            ru: 'Нота задана в библиотеке ингредиентов и недоступна для изменения',
                            
                            
                            
                            
                          })}
                        >
                          <span className="truncate">
                            {getNoteTierLabel(matchedLibraryForForm.tier, language)}
                          </span>
                          <Lock className="h-3 w-3 shrink-0 text-[#8A8886]" />
                        </div>
                      ) : (
                        <UnifiedSelect
                          value={form.tier}
                          onChange={(e) => setForm({ ...form, tier: e.target.value as NoteTier })}
                          className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 text-xs"
                        >
                          {(['top', 'heart', 'base', 'solvent'] as NoteTier[]).map((tier) => (
                            <option key={tier} value={tier}>
                              {getNoteTierLabel(tier, language)}
                            </option>
                          ))}
                        </UnifiedSelect>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        {t.originLabel}
                      </label>
                      <UnifiedSelect
                        value={form.origin}
                        onChange={(e) => setForm({ ...form, origin: e.target.value as IngredientOrigin })}
                        className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 text-xs"
                      >
                        {(['natural', 'synthetic', 'base', 'solvent', 'fragrance_oil'] as IngredientOrigin[]).map((o) => (
                          <option key={o} value={o}>
                            {getIngredientOriginLabel(o, language)}
                          </option>
                        ))}
                      </UnifiedSelect>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        {t.sillageLabel}
                      </label>
                      <UnifiedSelect
                        value={form.sillage}
                        onChange={(e) => setForm({ ...form, sillage: e.target.value as SillageLevel })}
                        className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 text-xs"
                      >
                        {(['intimate', 'moderate', 'strong'] as SillageLevel[]).map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {getSillageLabel(lvl, language)}
                          </option>
                        ))}
                      </UnifiedSelect>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#575955] mb-1">
                      {t.longevityLabel}
                    </label>
                    <input
                      type="text"
                      value={form.longevityLabel}
                      onChange={(e) => setForm({ ...form, longevityLabel: e.target.value })}
                      placeholder={t.longevityPlaceholder}
                      className="w-full rounded-lg border border-[#E4E4E0] px-3 py-1.5 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#575955] mb-1">
                      {t.scentNotesLabel}
                    </label>
                    <textarea
                      rows={4}
                      value={form.olfactoryNotes}
                      onChange={(e) => setForm({ ...form, olfactoryNotes: e.target.value })}
                      placeholder={t.scentNotesPlaceholder}
                      className="w-full rounded-lg border border-[#E4E4E0] px-3 py-2 text-xs leading-relaxed resize-y"
                    />
                  </div>
                </section>

                {/* COLUMN 2: Pack Size, Pricing, Stock, Storage & Tags */}
                <section className="lg:col-span-4 rounded-xl border border-[#E4E4E0] bg-white p-4 space-y-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6D68]">
                    {tr(language, {
                      ru: 'Фасовка, цена, хранение и теги',
                      
                      
                      
                      
                    })}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        {t.packSizeLabel}
                      </label>
                      <NumericDraftInput
                        min={0.01}
                        fallbackOnEmpty={0.01}
                        placeholder="10"
                        value={form.quantityGrams}
                        onChangeNumber={(nextQty) => {
                          const matchedPack =
                            selectedRfProduct && form.unit === 'г'
                              ? findMatchingInStockPack(selectedRfProduct.packs, nextQty)
                              : null;
                          setForm((prev) => ({
                            ...prev,
                            quantityGrams: nextQty,
                            ...(matchedPack ? { priceTotal: matchedPack.price } : {}),
                          }));
                        }}
                        className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        {t.unitLabel}
                      </label>
                      <UnifiedSelect
                        value={form.unit}
                        onChange={(e) => setForm({ ...form, unit: e.target.value as MeasurementUnit })}
                        className="w-full rounded-lg border border-[#E4E4E0] px-2 py-1.5 text-xs"
                      >
                        {(['г', 'мл', 'кг', 'шт'] as MeasurementUnit[]).map((u) => (
                          <option key={u} value={u}>
                            {formatUnit(u, language)}
                          </option>
                        ))}
                      </UnifiedSelect>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        {t.packPriceLabel(currencySymbol)}
                      </label>
                      <NumericDraftInput
                        min={0}
                        emptyWhenZero
                        fallbackOnEmpty={0}
                        placeholder="0"
                        value={form.priceTotal}
                        onChangeNumber={(nextPrice) => {
                          manualPriceEditedRef.current = true;
                          setForm((prev) => ({ ...prev, priceTotal: nextPrice }));
                        }}
                        className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        {t.dilutionPctLabel}
                      </label>
                      <NumericDraftInput
                        min={0.01}
                        max={100}
                        fallbackOnEmpty={100}
                        placeholder="100"
                        value={form.dilutionPercent}
                        onChangeNumber={(nextDil) => {
                          manualDilutionEditedRef.current = true;
                          setForm((prev) => ({ ...prev, dilutionPercent: nextDil }));
                        }}
                        className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        {t.remainingLabel(formatUnit(form.unit, language))}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={form.remainingGrams ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value.replace(',', '.');
                          if (raw !== '' && !/^\d*\.?\d*$/.test(raw)) return;
                          setForm({
                            ...form,
                            remainingGrams: raw === '' ? undefined : Math.max(0, Number(raw)),
                          });
                        }}
                        placeholder={String(form.quantityGrams)}
                        className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        {t.maxIfraLabel}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={form.ifraLimitPercent ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value.replace(',', '.');
                          if (raw !== '' && !/^\d*\.?\d*$/.test(raw)) return;
                          setForm({
                            ...form,
                            ifraLimitPercent: raw === '' ? undefined : Number(raw),
                          });
                        }}
                        placeholder={t.ifraPlaceholder}
                        className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        {t.storageLocationLabel}
                      </label>
                      <input
                        type="text"
                        value={form.storageLocation || ''}
                        onChange={(e) => setForm({ ...form, storageLocation: e.target.value })}
                        placeholder={t.storagePlaceholder}
                        className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#575955] mb-1">
                        {t.lastPurchaseDateLabel}
                      </label>
                      <input
                        type="date"
                        value={form.purchaseDate || ''}
                        onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
                        className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#575955] mb-1">
                      {tr(language, {
                        ru: 'Как подписано на бутылке',
                        
                        
                        
                        
                      })}
                    </label>
                    <input
                      type="text"
                      value={form.bottleLabel || ''}
                      onChange={(e) => setForm({ ...form, bottleLabel: e.target.value })}
                      placeholder={tr(language, {
                        ru: 'Напр.: Бергамот 10% DPG (Флакон №12)...',
                        
                        
                        
                        
                      })}
                      className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5 pt-1 border-t border-[#F0EFEA]">
                    <label className="block text-xs font-medium text-[#575955]">
                      {form.status === 'wishlist' || form.status === 'ordered'
                        ? tr(language, {
                            ru: 'В каком проекте хочу использовать',
                            
                            
                            
                            
                          })
                        : tr(language, {
                            ru: 'В каком проекте использовался',
                            
                            
                            
                            
                          })}
                    </label>
                    <ProjectUsagePicker
                      mode={
                        form.status === 'wishlist' || form.status === 'ordered'
                          ? 'planned'
                          : 'used'
                      }
                      variant="form"
                      language={language}
                      projects={projects}
                      estimates={estimates}
                      ingredient={
                        editingId ? ingredients.find((i) => i.id === editingId) : undefined
                      }
                      selectedProjectIds={
                        form.status === 'wishlist' || form.status === 'ordered'
                          ? form.plannedProjectIds || []
                          : form.usedInProjectIds || []
                      }
                      note={
                        form.status === 'wishlist' || form.status === 'ordered'
                          ? form.plannedProjectNote || ''
                          : form.usedInProjectNote || ''
                      }
                      onChange={({ projectIds, note }) =>
                        setForm((prev) =>
                          prev.status === 'wishlist' || prev.status === 'ordered'
                            ? {
                                ...prev,
                                plannedProjectIds: projectIds,
                                plannedProjectNote: note,
                              }
                            : {
                                ...prev,
                                usedInProjectIds: projectIds,
                                usedInProjectNote: note,
                              }
                        )
                      }
                    />
                  </div>

                  <div className="space-y-2 pt-1 border-t border-[#F0EFEA]">
                    <label className="block text-xs font-medium text-[#575955]">
                      {t.modalTagsLabel}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={modalTagDraft}
                        onChange={(e) => setModalTagDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddModalTag();
                          }
                        }}
                        placeholder={t.modalTagPlaceholder}
                        className="min-w-0 flex-1 rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!modalTagDraft.trim()}
                        onClick={handleAddModalTag}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] disabled:opacity-40 whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                        <span>{t.modalTagAddBtn}</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1 max-h-[112px] overflow-y-auto pr-0.5">
                      {Array.from(
                        new Set([
                          ...mergedTags,
                          ...(form.tags || []),
                          ...STARTER_INGREDIENT_TAGS[language],
                        ])
                      ).map((tag) => {
                        const active = (form.tags || []).some(
                          (tg) => tg.toLowerCase() === tag.toLowerCase()
                        );
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => handleToggleFormTag(tag)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                              active
                                ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                                : 'border-[#E4E4E0] bg-[#FAF9F8] text-[#575955] hover:text-[#181917]'
                            }`}
                          >
                            {active && <Check className="h-2.5 w-2.5 shrink-0" />}
                            <span>#{tag}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* COLUMN 3: Store, Purchase Link & Live Store Lookup */}
                <section className="lg:col-span-4 rounded-xl border border-[#E4E4E0] bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6D68]">
                      {tr(language, {
                        ru: 'Магазин и ссылка на покупку',
                        
                        
                        
                        
                      })}
                    </span>
                    {onOpenSuppliersManager && (
                      <button
                        type="button"
                        onClick={() => {
                          setModalOpen(false);
                          onOpenSuppliersManager();
                        }}
                        className="text-[11px] font-medium text-[var(--theme-accent)] hover:underline"
                      >
                        {tr(language, {
                          ru: 'Управление магазинами',
                          
                          
                          
                          
                        })}
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-[#575955]">
                      {t.supplierFieldLabel}
                    </label>

                    {(() => {
                      const currentModalSup = (form.supplier || '').trim();
                      const matchedModalStore = enabledSupplierStores.find(
                        (s) => s.name.toLowerCase() === currentModalSup.toLowerCase()
                      );
                      const showManualInput =
                        !noSupplierSelected &&
                        (customModalSupplierMode ||
                          (Boolean(currentModalSup) && !matchedModalStore));

                      return (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            {showManualInput ? (
                              <div className="flex flex-1 min-w-[180px] items-center gap-1.5">
                                <input
                                  type="text"
                                  value={form.supplier || ''}
                                  onChange={(e) => {
                                    setNoSupplierSelected(false);
                                    setForm({ ...form, supplier: e.target.value });
                                  }}
                                  placeholder={t.supplierPlaceholder}
                                  className="w-full rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 text-xs"
                                />
                                {enabledSupplierStores.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setCustomModalSupplierMode(false)}
                                    className="rounded-lg border border-[#E4E4E0] px-2 py-1.5 text-xs text-[#605E5C] hover:bg-[#F3F2F1] whitespace-nowrap"
                                  >
                                    {tr(language, {
                                      ru: 'Список',
                                      
                                      
                                      
                                      
                                    })}
                                  </button>
                                )}
                              </div>
                            ) : (
                              <UnifiedSelect
                                value={
                                  noSupplierSelected
                                    ? '__none__'
                                    : matchedModalStore
                                      ? matchedModalStore.name
                                      : ''
                                }
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === '__none__') {
                                    setNoSupplierSelected(true);
                                    setCustomModalSupplierMode(false);
                                    setManualUrlEdited(true);
                                    setForm((prev) => ({
                                      ...prev,
                                      supplier: '',
                                      purchaseUrl: '',
                                    }));
                                    return;
                                  }
                                  if (val === '__custom__') {
                                    setNoSupplierSelected(false);
                                    setCustomModalSupplierMode(true);
                                    return;
                                  }
                                  setNoSupplierSelected(false);
                                  const chosen = enabledSupplierStores.find((s) => s.name === val);
                                  if (chosen?.platform === 'parfclub' && form.name.trim().length >= 2) {
                                    setManualLookupRequested(true);
                                  }
                                  setForm((prev) => ({
                                    ...prev,
                                    supplier: val,
                                    ...(chosen &&
                                    (!prev.purchaseUrl?.trim() || !manualUrlEdited) &&
                                    (prev.name.trim() || prev.inciOrCas?.trim())
                                      ? {
                                          purchaseUrl: buildSupplierSearchUrl(
                                            chosen,
                                            prev.name,
                                            prev.inciOrCas
                                          ),
                                        }
                                      : {}),
                                  }));
                                }}
                                className="flex-1 min-w-[180px] rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 text-xs"
                              >
                                <option value="__none__">
                                  {tr(language, {
                                    ru: 'Не указывать магазин',
                                    
                                    
                                    
                                    
                                  })}
                                </option>
                                <option value="">
                                  {tr(language, {
                                    ru: '— Выберите магазин —',
                                    
                                    
                                    
                                    
                                  })}
                                </option>
                                {enabledSupplierStores.map((st) => (
                                  <option key={st.id} value={st.name}>
                                    {st.name}
                                  </option>
                                ))}
                                <option value="__custom__">
                                  {tr(language, {
                                    ru: 'Другой (ввести вручную)…',
                                    
                                    
                                    
                                    
                                  })}
                                </option>
                              </UnifiedSelect>
                            )}

                            {(form.name.trim().length >= 2 || extractCasNumber(form.inciOrCas).length >= 5) && (
                              <button
                                type="button"
                                onClick={() => {
                                  storeSearchForceRef.current = true;
                                  setManualLookupRequested(true);
                                  setStoreSearchNonce((n) => n + 1);
                                }}
                                disabled={storeSearchLoading}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] disabled:opacity-50 whitespace-nowrap"
                              >
                                {storeSearchLoading ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--theme-accent)]" />
                                ) : (
                                  <Search className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                                )}
                                <span>
                                  {tr(language, {
                                    ru: 'Найти',
                                    
                                    
                                    
                                    
                                  })}
                                </span>
                              </button>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setNoSupplierSelected(true);
                                setCustomModalSupplierMode(false);
                                setManualUrlEdited(true);
                                setForm((prev) => ({
                                  ...prev,
                                  supplier: '',
                                  purchaseUrl: '',
                                }));
                              }}
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                                noSupplierSelected
                                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                                  : 'border-[#E4E4E0] bg-[#FAFBF9] text-[#575955] hover:bg-white hover:border-[var(--theme-accent)]/60'
                              }`}
                            >
                              <span>
                                {tr(language, {
                                  ru: 'Не указывать магазин',
                                  
                                  
                                  
                                  
                                })}
                              </span>
                            </button>
                            {enabledSupplierStores.map((st) => {
                              const isSelected =
                                !noSupplierSelected &&
                                currentModalSup.toLowerCase() === st.name.toLowerCase();
                              return (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() => {
                                    setNoSupplierSelected(false);
                                    setCustomModalSupplierMode(false);
                                    setManualUrlEdited(false);
                                    if (st.platform === 'parfclub' && form.name.trim().length >= 2) {
                                      setManualLookupRequested(true);
                                    }
                                    setForm((prev) => ({
                                      ...prev,
                                      supplier: st.name,
                                      purchaseUrl: buildSupplierSearchUrl(
                                        st,
                                        prev.name,
                                        prev.inciOrCas
                                      ),
                                    }));
                                  }}
                                  title={st.baseUrl}
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                                    isSelected
                                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                                      : 'border-[#E4E4E0] bg-[#FAFBF9] text-[#3F413D] hover:bg-white hover:border-[var(--theme-accent)]/60'
                                  }`}
                                >
                                  <span>{st.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  {/* Purchase URL directly under Store */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#575955]">
                      {t.purchaseUrlLabel}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="url"
                        value={form.purchaseUrl || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setManualUrlEdited(Boolean(val.trim() && !isParfclubUrl(val)));
                          setForm({ ...form, purchaseUrl: val });
                        }}
                        placeholder="https://..."
                        className="min-w-0 flex-1 rounded-lg border border-[#E4E4E0] px-2.5 py-1.5 font-mono text-xs text-[var(--theme-accent)] focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handlePasteUrlToModal}
                        className="rounded-lg border border-[#E4E4E0] p-1.5 text-[#323130] hover:bg-[#F3F2F1] shrink-0"
                        title={t.pasteBtn}
                      >
                        <ClipboardPaste className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                      </button>
                      <button
                        type="button"
                        disabled={!form.purchaseUrl?.trim()}
                        onClick={() => handleCopyUrl(form.purchaseUrl || '', 'modal-url')}
                        className="rounded-lg border border-[#E4E4E0] p-1.5 text-[#323130] hover:bg-[#F3F2F1] disabled:opacity-40 shrink-0"
                        title={copiedId === 'modal-url' ? t.copiedBtn : t.copyBtn}
                      >
                        <ClipboardCopy className="h-3.5 w-3.5 text-[#605E5C]" />
                      </button>
                      {toSafeHttpUrl(form.purchaseUrl) && (
                        <a
                          href={toSafeHttpUrl(form.purchaseUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-[#E4E4E0] p-1.5 text-[var(--theme-accent)] hover:bg-[#F3F2F1] shrink-0"
                          title={t.openUrlTitle}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Live Store Lookup Panel (Internally Scrollable inside Column 3) */}
                  {enabledSupplierStores.length > 0 &&
                    (form.name.trim().length >= 2 ||
                      extractCasNumber(form.inciOrCas).length >= 5 ||
                      storeSearchLoading ||
                      storeSearchEntries.length > 0) && (
                      <div className="rounded-lg border border-[#E4E4E0] bg-[#FAF9F8] p-2.5 space-y-2 max-h-[270px] overflow-y-auto">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Store className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                        <span className="text-xs font-semibold text-[#181917]">
                          {tr(language, {
                            ru: `Поиск по магазинам базы (${enabledSupplierStores.length})`,
                            
                            
                            
                            
                          })}
                        </span>
                        {storeSearchLoading && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--theme-accent)] shrink-0" />
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          storeSearchForceRef.current = true;
                          setManualLookupRequested(true);
                          setStoreSearchNonce((n) => n + 1);
                        }}
                        disabled={storeSearchLoading}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1] disabled:opacity-50 whitespace-nowrap"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${storeSearchLoading ? 'animate-spin' : ''}`}
                        />
                        <span>
                          {tr(language, {
                            ru: 'Обновить',
                            
                            
                            
                            
                          })}
                        </span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {enabledSupplierStores.map((st) => {
                        const liveQuery = modalLibrarySearch.trim() || form.name;
                        const liveCas = modalLibrarySearch.trim() ? '' : form.inciOrCas;
                        const directSearchUrl = buildSupplierSearchUrl(st, liveQuery, liveCas);
                        const entry = storeSearchEntries.find((e) => e.storeId === st.id);
                        const isChosenStore =
                          (form.supplier || '').trim().toLowerCase() === st.name.toLowerCase();
                        const results = entry?.results || [];
                        const selectedId = selectedProductByStoreId[st.id];
                        const activeProd =
                          results.find((r) => r.id === selectedId) || results[0] || null;
                        const activeDetails = activeProd
                          ? loadedStoreDetailsByUrl[activeProd.url]
                          : undefined;
                        const displayPacks =
                          activeDetails && activeDetails.packs.length > 0
                            ? activeDetails.packs
                            : activeProd?.packs || [];
                        const packUnit: MeasurementUnit =
                          activeDetails?.packUnit || (st.platform === 'parfclub' ? 'г' : 'мл');
                        const isLoadingThisProduct =
                          Boolean(activeProd?.url && loadingProductUrl === activeProd.url);

                        return (
                          <div
                            key={st.id}
                            className={`rounded-lg border bg-white px-3 py-2.5 space-y-2 transition-colors ${
                              isChosenStore
                                ? 'border-[var(--theme-accent)]'
                                : 'border-[#E4E4E0]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <span className="text-xs font-semibold text-[#181917]">
                                  {st.name}
                                </span>
                                <span className="text-[11px] text-[#787A74]">
                                  ·{' '}
                                  {(() => {
                                    if (st.platform === 'ozon') return 'Ozon';
                                    if (st.platform === 'parfclub') return 'parfclub.shop';
                                    try {
                                      return new URL(st.baseUrl).hostname.replace(/^www\./, '');
                                    } catch {
                                      return 'Web';
                                    }
                                  })()}
                                </span>

                                {storeSearchLoading && !entry ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-[#6B6D68]">
                                    <Loader2 className="h-3 w-3 animate-spin text-[var(--theme-accent)]" />
                                    <span>
                                      {tr(language, {
                                        ru: 'Проверка...',
                                        
                                        
                                        
                                        
                                      })}
                                    </span>
                                  </span>
                                ) : entry?.status === 'offline' ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B91C1C]">
                                    <WifiOff className="h-3 w-3 shrink-0" />
                                    <span>
                                      {tr(language, {
                                        ru: 'Нет соединения с магазином',
                                        
                                        
                                        
                                        
                                      })}
                                    </span>
                                  </span>
                                ) : entry?.status === 'not_found' ? (
                                  <span className="text-[11px] text-[#787A74]">
                                    {tr(language, {
                                      ru: 'Товар не найден',
                                      
                                      
                                      
                                      
                                    })}
                                  </span>
                                ) : entry?.status === 'found' && activeProd ? (
                                  results.length > 1 ? (
                                    <UnifiedSelect
                                      value={activeProd.id}
                                      onChange={(e) => {
                                        const nextId = Number(e.target.value);
                                        setSelectedProductByStoreId((prev) => ({
                                          ...prev,
                                          [st.id]: nextId,
                                        }));
                                        const picked = results.find((m) => m.id === nextId);
                                        if (picked) {
                                          applyStoreProductToForm(
                                            {
                                              storeId: st.id,
                                              storeName: st.name,
                                              platform: st.platform,
                                            },
                                            picked,
                                            {
                                              replaceName: false,
                                              forceSyncPrice: true,
                                              fetchFullDetails: true,
                                              onlyFillEmpty: !hasLibraryMatchForForm ? false : true,
                                            }
                                          );
                                        }
                                      }}
                                      className="max-w-xs rounded-md border border-[#E4E4E0] bg-[#FAF9F8] px-2 py-1 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                                    >
                                      {results.map((m) => (
                                        <option key={m.id} value={m.id}>
                                          {m.title}
                                          {m.packs.filter((p) => p.inStock).length > 0
                                            ? ` (${m.minPrice} ${currencySymbol}+)`
                                            : m.minPrice > 0
                                              ? ` (${m.minPrice} ${currencySymbol})`
                                              : ''}
                                        </option>
                                      ))}
                                    </UnifiedSelect>
                                  ) : (
                                    <span className="text-xs text-[#575955] truncate max-w-xs">
                                      {activeProd.title}
                                    </span>
                                  )
                                ) : null}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {entry?.status === 'found' && activeProd && (
                                  <button
                                    type="button"
                                    disabled={isLoadingThisProduct}
                                    onClick={() => {
                                      applyStoreProductToForm(
                                        {
                                          storeId: st.id,
                                          storeName: st.name,
                                          platform: st.platform,
                                        },
                                        activeProd,
                                        {
                                          replaceName: !form.name.trim(),
                                          forceSyncPrice: !manualPriceEditedRef.current,
                                          fetchFullDetails: true,
                                          onlyFillEmpty: false,
                                        }
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 rounded border border-[#E4E4E0] bg-[#FAF9F8] px-2 py-0.5 text-[11px] font-medium text-[#323130] hover:border-[var(--theme-accent)]/60 hover:text-[var(--theme-accent)] whitespace-nowrap disabled:opacity-50"
                                  >
                                    {isLoadingThisProduct ? (
                                      <Loader2 className="h-3 w-3 animate-spin text-[var(--theme-accent)]" />
                                    ) : activeDetails ? (
                                      <Check className="h-3 w-3 text-[#107C41]" />
                                    ) : null}
                                    <span>
                                      {isLoadingThisProduct
                                        ? tr(language, {
                                            ru: 'Загрузка…',
                                            
                                            
                                            
                                            
                                          })
                                        : tr(language, {
                                            ru: 'Подгрузить инфо',
                                            
                                            
                                            
                                            
                                          })}
                                    </span>
                                  </button>
                                )}

                                {entry?.status === 'found' && activeProd && toSafeHttpUrl(activeProd.url) ? (
                                  <a
                                    href={toSafeHttpUrl(activeProd.url)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--theme-accent)] hover:underline whitespace-nowrap"
                                  >
                                    <span>
                                      {tr(language, {
                                        ru: 'Открыть товар',
                                        
                                        
                                        
                                        
                                      })}
                                    </span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                ) : toSafeHttpUrl(directSearchUrl) ? (
                                  <a
                                    href={toSafeHttpUrl(directSearchUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#575955] hover:text-[var(--theme-accent)] hover:underline whitespace-nowrap"
                                  >
                                    <span>
                                      {tr(language, {
                                        ru: 'Открыть поиск',
                                        
                                        
                                        
                                        
                                      })}
                                    </span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                ) : null}

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (entry?.status === 'found' && activeProd) {
                                      applyStoreProductToForm(
                                        {
                                          storeId: st.id,
                                          storeName: st.name,
                                          platform: st.platform,
                                        },
                                        activeProd,
                                        {
                                          replaceName: !form.name.trim(),
                                          forceSyncPrice: true,
                                          fetchFullDetails: true,
                                          onlyFillEmpty: true,
                                        }
                                      );
                                      return;
                                    }
                                    setNoSupplierSelected(false);
                                    setCustomModalSupplierMode(false);
                                    setManualUrlEdited(false);
                                    setForm((prev) => ({
                                      ...prev,
                                      supplier: st.name,
                                      purchaseUrl: directSearchUrl,
                                    }));
                                  }}
                                  className={`rounded border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                                    isChosenStore
                                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                                      : 'border-[#E4E4E0] bg-[#FAF9F8] text-[#323130] hover:border-[var(--theme-accent)]/60'
                                  }`}
                                >
                                  {isChosenStore
                                    ? tr(language, {
                                        ru: 'Выбран',
                                        
                                        
                                        
                                        
                                      })
                                    : entry?.status === 'found' &&
                                        activeProd &&
                                        activeProd.minPrice > 0 &&
                                        displayPacks.length === 0
                                      ? tr(language, {
                                          ru: `Выбрать (${activeProd.minPrice} ${currencySymbol})`,
                                          
                                          
                                          
                                          
                                        })
                                      : tr(language, {
                                          ru: 'Выбрать магазин',
                                          
                                          
                                          
                                          
                                        })}
                                </button>
                              </div>
                            </div>

                            {activeDetails?.description && (
                              <div className="rounded bg-[#FAF9F8] px-2.5 py-1.5 text-[11px] text-[#575955] leading-relaxed">
                                {activeDetails.description}
                              </div>
                            )}

                            {entry?.status === 'found' &&
                              activeProd &&
                              displayPacks.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                  {displayPacks
                                    .filter((p) => p.inStock)
                                    .map((pack) => {
                                      const isSelectedPack =
                                        isChosenStore &&
                                        form.unit === packUnit &&
                                        Math.abs(form.quantityGrams - pack.quantity) < 0.001 &&
                                        form.priceTotal === pack.price;
                                      return (
                                        <button
                                          key={pack.id || pack.sizeLabel}
                                          type="button"
                                          onClick={() => {
                                            manualPriceEditedRef.current = false;
                                            setNoSupplierSelected(false);
                                            setCustomModalSupplierMode(false);
                                            setManualUrlEdited(false);
                                            setForm((prev) => ({
                                              ...prev,
                                              quantityGrams: pack.quantity,
                                              unit: packUnit,
                                              priceTotal: pack.price,
                                              purchaseUrl: activeProd.url,
                                              supplier: st.name,
                                            }));
                                            if (!activeDetails) {
                                              applyStoreProductToForm(
                                                {
                                                  storeId: st.id,
                                                  storeName: st.name,
                                                  platform: st.platform,
                                                },
                                                activeProd,
                                                {
                                                  replaceName: !form.name.trim(),
                                                  forceSyncPrice: false,
                                                  fetchFullDetails: true,
                                                  onlyFillEmpty: true,
                                                }
                                              );
                                            }
                                          }}
                                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors whitespace-nowrap tabular-nums ${
                                            isSelectedPack
                                              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                                              : 'border-[#E4E4E0] bg-white text-[#181917] hover:border-[var(--theme-accent)]/60 hover:bg-[#F3F2F1]'
                                          }`}
                                        >
                                          <span>
                                            {pack.sizeLabel} {formatUnit(packUnit, language)}
                                          </span>
                                          <span className="opacity-60">·</span>
                                          <span>
                                            {pack.price.toLocaleString('ru-RU')} {currencySymbol}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  {displayPacks.some((p) => !p.inStock) && (
                                    <span className="text-[11px] text-[#8B8D87] pl-1">
                                      {tr(language, {
                                        ru: `Нет в наличии: ${displayPacks
                                          .filter((p) => !p.inStock)
                                          .map((p) => `${p.sizeLabel} ${formatUnit(packUnit, language)}`)
                                          .join(', ')}`,
                                        
                                        
                                        
                                        
                                      })}
                                    </span>
                                  )}
                                </div>
                              )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                </section>
              </div>
            </div>

            {/* Sticky Bottom Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E4E0] bg-white px-5 py-3 shrink-0">
              <div className="flex items-center gap-3 text-xs text-[#6B6D68] min-w-0">
                <span className="truncate font-medium text-[#181917]">
                  {getIngredientOriginLabel(form.origin, language)}
                </span>
                <span className="text-[#D2D0CE]">·</span>
                <span className="truncate">
                  {noSupplierSelected
                    ? tr(language, {
                        ru: 'Без магазина',
                        
                        
                        
                        
                      })
                    : form.supplier?.trim() || t.storeNotSet}
                </span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#E4E4E0] bg-white px-4 py-2 text-sm font-medium text-[#181917] hover:bg-[#F3F2F1]"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[var(--theme-accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                >
                  {editingId ? t.saveChangesBtn : t.addIngBtn}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <BulkStorePriceRefreshModal
        open={priceRefreshOpen}
        onClose={() => setPriceRefreshOpen(false)}
        ingredients={ingredients}
        filteredIngredients={filteredIngredients}
        supplierStores={supplierStores}
        language={language}
        currency={currency}
        onApplyUpdates={(updatedItems) => {
          if (onBulkUpdateIngredients) {
            onBulkUpdateIngredients(updatedItems);
          } else {
            for (const item of updatedItems) {
              onUpdateIngredient(item);
            }
          }
          onToast?.(
            tr(language, {
              ru: `Обновлены цены у ${updatedItems.length} ингредиентов`,
              
              
              
              
            })
          );
        }}
      />

      <ReorderIngredientModal
        ingredient={reorderState?.ingredient || null}
        markedOutOfStock={Boolean(reorderState?.markedOutOfStock)}
        previousRemainingGrams={reorderState?.previousRemainingGrams}
        language={language}
        currency={currency}
        projects={projects}
        supplierStores={supplierStores}
        onClose={() => setReorderState(null)}
        onUpdateIngredient={(updated) => onUpdateIngredient(updated)}
        onRestorePreviousRemaining={(ing, prevRemaining) => {
          onUpdateIngredient({
            ...ing,
            status: 'in_stock',
            remainingGrams: prevRemaining,
          });
        }}
        onAddEstimateItem={onAddEstimateItem}
        onAddPurchaseRecord={onAddPurchaseRecord}
        onOpenWishlistTab={onOpenWishlistTab || (() => setCatalogSubTab('wishlist'))}
        onToast={onToast}
      />
    </div>
  );
}
