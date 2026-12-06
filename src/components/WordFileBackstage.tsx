import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Beaker,
  BellRing,
  BookMarked,
  BookOpen,
  Calculator,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Clock,
  Coins,
  Copy,
  DatabaseBackup,
  ExternalLink,
  Feather,
  FileCode2,
  FileDown,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  FolderKanban,
  FolderOpen,
  Globe,
  GraduationCap,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Moon,
  Network,
  NotebookPen,
  Palette,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Scale,
  Search,
  Settings,
  Store,
  Sun,
  Table2,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CURRENCY_OPTIONS,
  DEFAULT_BOTTLE_VOLUMES_ML,
  formatUnit,
  getJournalVerdictLabel,
  getProjectStatusLabel,
} from '../data/constants';
import { detectSystemLanguage, LANGUAGE_OPTIONS, THEME_COLOR_OPTIONS, tr } from '../data/i18n';
import {
  buildSupplierSearchUrl,
  DEFAULT_SUPPLIER_STORES,
  getDefaultSupplierStore,
  toSafeHttpUrl,
} from '../utils/shopLinks';
import { UnifiedSelect } from './UnifiedSelect';
import type {
  AppCurrency,
  AppLanguage,
  ColorMode,
  HomeSectionsSettings,
  Ingredient,
  LibraryIngredient,
  MacerationBatch,
  MacerationStage,
  PerfumeProject,
  ProjectEstimateItem,
  ProjectTab,
  PurchaseRecord,
  SaleRecord,
  SupplierStore,
  ThemeColorKey,
} from '../types/perfume';
import {
  calculateFormulaReadiness,
  calculateFormulaSummary,
  formatCurrencyRub,
  formatPercent,
  getIngredientCostPerGram,
  getIngredientStockGrams,
  getIngredientTotalGrams,
  getMacerationStatus,
  isIngredientOutOfStock,
} from '../utils/calculations';
import { generateId, todayIsoDate, type StudioBackupPayload } from '../utils/storage';
import { downloadMacerationIcs, downloadStudioMacerationsIcs } from '../utils/icsCalendar';
import type { DirectoryHandleLike } from '../utils/localFolderSync';
import { STARTER_FORMULAS, type StarterFormulaSpec } from '../data/starterFormulasData';
import { AllNotesWorkspace } from './AllNotesWorkspace';
import { BudgetEstimate } from './BudgetEstimate';
import { IngredientDilutionCalculator } from './IngredientDilutionCalculator';
import { IngredientLibrary } from './IngredientLibrary';
import { IngredientUsageMap } from './IngredientUsageMap';
import { JeanCarlesMethodGuide } from './JeanCarlesMethodGuide';
import { SalesStatistics } from './SalesStatistics';
import { StarterFormulasCatalog } from './StarterFormulasCatalog';
import { StudioStatistics } from './StudioStatistics';
import { SupplierStoresManager } from './SupplierStoresManager';
import { WorkspaceStoragePanel } from './WorkspaceStoragePanel';

export type BackstageTab =
  | 'home'
  | 'ingredients'
  | 'notes'
  | 'library'
  | 'formulas'
  | 'ingredient_map'
  | 'literature'
  | 'budget'
  | 'statistics'
  | 'sales'
  | 'dilution'
  | 'macerations'
  | 'suppliers'
  | 'manage'
  | 'backup'
  | 'settings';

interface WordFileBackstageProps {
  open: boolean;
  initialTab?: BackstageTab;
  onClose: () => void;
  language: AppLanguage;
  onChangeLanguage: (language: AppLanguage) => void;
  currency: AppCurrency;
  onChangeCurrency: (currency: AppCurrency) => void;
  themeColor: ThemeColorKey;
  onChangeThemeColor: (color: ThemeColorKey) => void;
  colorMode: ColorMode;
  onChangeColorMode: (mode: ColorMode) => void;
  homeSections: HomeSectionsSettings;
  onChangeHomeSections: (patch: Partial<HomeSectionsSettings>) => void;
  criticalStockGrams: number;
  onChangeCriticalStockGrams: (grams: number) => void;
  defaultConcentrateGrams?: number;
  onChangeDefaultConcentrateGrams?: (grams: number) => void;
  bottleVolumesMl?: number[];
  onChangeBottleVolumesMl?: (volumes: number[]) => void;
  autoFillRfShopUrl?: boolean;
  onChangeAutoFillRfShopUrl?: (enabled: boolean) => void;
  enableOtherTools?: boolean;
  onChangeEnableOtherTools?: (enabled: boolean) => void;
  showStartupScreen?: boolean;
  onChangeShowStartupScreen?: (enabled: boolean) => void;
  onOpenStartupLauncher?: () => void;
  supplierStores?: SupplierStore[];
  onChangeSupplierStores?: (stores: SupplierStore[]) => void;
  lastBackupAt?: string;
  selectedProject: PerfumeProject | null;
  projects: PerfumeProject[];
  ingredients: Ingredient[];
  estimates: ProjectEstimateItem[];
  purchases: PurchaseRecord[];
  sales: SaleRecord[];
  library: LibraryIngredient[];
  counts: {
    projects: number;
    ingredients: number;
    estimates: number;
    purchases: number;
  };
  onAddLibraryItem: (item: LibraryIngredient) => void;
  onUpdateLibraryItem: (item: LibraryIngredient) => void;
  onDeleteLibraryItem: (id: string) => void;
  onAddLibraryItemToWishlist: (item: LibraryIngredient) => void;
  onAddSale: (sale: SaleRecord) => void;
  onImportSales: (records: SaleRecord[], mode: 'append' | 'replace') => void;
  onDeleteSale: (id: string) => void;
  onOpenProjectsOverview: () => void;
  onOpenProject: (projectId: string, tab?: ProjectTab) => void;
  onOpenProjectJournalEntry?: (projectId: string, entryId: string) => void;
  onOpenIngredients: () => void;
  onOpenBudget: () => void;
  onAcknowledgeMaceration: (projectId: string, batchId: string) => void;
  onAddMaceration: (projectId: string, batch: MacerationBatch) => void;
  onUpdateMaceration?: (projectId: string, batch: MacerationBatch) => void;
  onDeleteMaceration: (projectId: string, batchId: string) => void;
  onCreateProject: () => void;
  onDuplicateProject: () => void;
  onDeleteProject: () => void;
  onOpenFile: (file: File) => void;
  onImportFile?: (file: File) => void;
  onSaveProjectJson: () => void;
  onExportProjectPdf: () => void;
  onExportFormulaJpg?: () => void;
  onExportProjectWordDoc: () => void;
  onExportIngredientsExcel: () => void;
  onExportSalesExcel: () => void;
  onCreateBackup: () => void;
  onRequestResetDemo: () => void;
  onPrint: () => void;
  onExportCurrentViewPdf: () => void;
  isCapturingExport?: boolean;
  onOpenCriticalStock: (ing?: Ingredient) => void;
  onOpenQuickSearch: () => void;
  onTabChange?: (tab: BackstageTab) => void;
  onAddIngredient?: (ing: Ingredient) => void;
  onUpdateIngredient?: (ing: Ingredient) => void;
  onBulkUpdateIngredients?: (updatedItems: Ingredient[]) => void;
  onDeleteIngredient?: (id: string) => void;
  onAddEstimateItem?: (item: ProjectEstimateItem) => void;
  onDeleteEstimateItem?: (id: string) => void;
  onAddPurchaseRecord?: (record: PurchaseRecord) => void;
  onDeletePurchaseRecord?: (id: string) => void;
  onUpdateProject?: (project: PerfumeProject) => void;
  onToast?: (msg: string) => void;
  onOpenIngredientsWithOutOfStock?: () => void;
  studioName?: string;
  onChangeStudioName?: (name: string) => void;
  renderIngredientsCatalog?: () => React.ReactNode;
  onCreateProjectFromFormula?: (
    formula: StarterFormulaSpec,
    targetConcentrateGrams: number,
    includeSolvent: boolean
  ) => void;
  onAppendFormulaToProject?: (
    formula: StarterFormulaSpec,
    targetConcentrateGrams: number,
    includeSolvent: boolean,
    targetProjectId?: string
  ) => void;
  onAddStarterIngredientToCart?: (
    spec: StarterFormulaSpec['components'][number],
    neededGrams: number
  ) => void;
  buildCurrentPayload?: () => StudioBackupPayload;
  onImportRawStudioData?: (raw: unknown, sourceLabel: string) => boolean;
  onMarkWorkspaceSynced?: () => void;
  autoSaveFolderEnabled?: boolean;
  onToggleAutoSaveFolder?: (enabled: boolean) => void;
  workingFolderHandle?: DirectoryHandleLike | null;
  onChangeWorkingFolderHandle?: (handle: DirectoryHandleLike | null) => void;
  lastFolderSyncAt?: string | null;
  onOpenScenars?: () => void;
}

const BACKSTAGE_TEXT: Record<
  AppLanguage,
  {
    back: string;
    brand: string;
    tabHome: string;
    tabLibrary: string;
    tabStatistics: string;
    tabSales: string;
    tabManage: string;
    tabBackup: string;
    tabSettings: string;
    homeTitle: string;
    homeSubtitle: string;
    returnToProject: string;
    macerationTitle: string;
    macerationSubtitle: string;
    addTimerBtn: string;
    noReadyMacerations: string;
    readyToday: string;
    readyDaysAgo: string;
    stageConcentrate: string;
    stagePerfume: string;
    logTrialBtn: string;
    markCheckedBtn: string;
    activeMacerationsLabel: string;
    daysLeftShort: string;
    quickAccessTitle: string;
    qaProjects: string;
    qaIngredients: string;
    qaNotes: string;
    qaBudget: string;
    inStockShort: string;
    wishlistShort: string;
    maceratingShort: string;
    actualShort: string;
    recentProjectsTitle: string;
    allProjectsLink: string;
    noProjectsYet: string;
    recentNotesTitle: string;
    noNotesYet: string;
    timerProjectLabel: string;
    timerStageLabel: string;
    timerNameLabel: string;
    timerStartLabel: string;
    timerDaysLabel: string;
    timerStartBtn: string;
    manageTitle: string;
    manageSubtitle: string;
    createOpenGroup: string;
    newProject: string;
    newProjectDesc: string;
    openJson: string;
    openJsonDesc: string;
    activeProjectGroup: string;
    noActiveProject: string;
    saveJson: string;
    saveJsonDesc: string;
    exportPdf: string;
    exportPdfDesc: string;
    exportDoc: string;
    exportDocDesc: string;
    duplicateProject: string;
    deleteProject: string;
    studioExportsGroup: string;
    exportExcel: string;
    exportExcelDesc: string;
    exportSalesExcel: string;
    exportSalesExcelDesc: string;
    printDoc: string;
    printDocDesc: string;
    backupTitle: string;
    backupSubtitle: string;
    statProjects: string;
    statIngredients: string;
    statEstimates: string;
    statPurchases: string;
    lastBackupLabel: string;
    neverBackedUp: string;
    createBackupBtn: string;
    createBackupDesc: string;
    restoreBackupBtn: string;
    restoreBackupDesc: string;
    resetTitle: string;
    resetDesc: string;
    resetBtn: string;
    settingsTitle: string;
    settingsSubtitle: string;
    languageLabel: string;
    languageDesc: string;
    currencyLabel: string;
    currencyDesc: string;
    themeLabel: string;
    themeDesc: string;
    appearanceLabel: string;
    appearanceDesc: string;
    lightTitle: string;
    lightDesc: string;
    darkTitle: string;
    darkDesc: string;
    homeSectionsLabel: string;
    homeSectionsDesc: string;
    homeSectionsShowAll: string;
    homeSectionsConfigureBtn: string;
    homeSectionsEmptyTitle: string;
    homeSectionsEmptyDesc: string;
    hsMacerationTitle: string;
    hsMacerationDesc: string;
    hsQuickAccessTitle: string;
    hsQuickAccessDesc: string;
    hsProjectsTitle: string;
    hsProjectsDesc: string;
    hsNotesTitle: string;
    hsNotesDesc: string;
    hsLowStockTitle: string;
    hsLowStockDesc: string;
    lowStockTitle: string;
    lowStockSubtitle: string;
    lowStockEmpty: string;
    openInCatalogBtn: string;
    allCriticalLink: string;
    criticalNotifTitle: string;
    criticalNotifNone: string;
    criticalBadge: string;
    runningLowBadge: string;
    printScreenshotBtn: string;
    saveScreenshotPdfBtn: string;
    activeBadge: string;
    componentsShort: string;
  }
> = {
  ru: {
    back: 'К рабочему листу',
    brand: 'Ателье Эссенций',
    tabHome: 'Главная',
    tabLibrary: 'Библиотека',
    tabStatistics: 'Статистика',
    tabSales: 'Статистика продаж',
    tabManage: 'Управление файлом',
    tabBackup: 'Резервная копия',
    tabSettings: 'Настройки',
    homeTitle: 'Главная страница мастерской',
    homeSubtitle:
      'Уведомления о завершении мацерации концентрата и духов, а также быстрый переход к проектам, ингредиентам, записям и смете.',
    returnToProject: 'Открыть текущий проект',
    macerationTitle: 'Уведомления мастерской',
    macerationSubtitle: 'Контроль созревания концентрата и духов, а также сигналы критического запаса сырья.',
    addTimerBtn: 'Запустить таймер',
    noReadyMacerations:
      'Сейчас нет непроверенных завершённых мацераций. Активные таймеры отображаются ниже.',
    readyToday: 'Мацерация окончена сегодня',
    readyDaysAgo: 'Окончена {n} дн. назад',
    stageConcentrate: 'Концентрат',
    stagePerfume: 'Сами духи',
    logTrialBtn: 'Записать пробу',
    markCheckedBtn: 'Отметить проверенным',
    activeMacerationsLabel: 'Идёт мацерация сейчас',
    daysLeftShort: 'осталось {n} дн.',
    quickAccessTitle: 'Быстрый доступ к разделам',
    qaProjects: 'Проекты',
    qaIngredients: 'Ингредиенты',
    qaNotes: 'Мои записи',
    qaBudget: 'Смета и закупки',
    inStockShort: 'в наличии',
    wishlistShort: 'к покупке',
    maceratingShort: 'на мацерации',
    actualShort: 'куплено',
    recentProjectsTitle: 'Мои проекты',
    allProjectsLink: 'Все проекты',
    noProjectsYet: 'Проектов пока нет. Создайте первый проект кнопкой выше.',
    recentNotesTitle: 'Мои последние записи',
    noNotesYet: 'Записей проб пока нет. Откройте любой проект и добавьте заметку.',
    timerProjectLabel: 'Проект',
    timerStageLabel: 'Что мацерируется',
    timerNameLabel: 'Партия / описание',
    timerStartLabel: 'Дата начала',
    timerDaysLabel: 'Срок (дней)',
    timerStartBtn: 'Добавить таймер',
    manageTitle: 'Управление файлом и экспорт',
    manageSubtitle: 'Создание, открытие, сохранение документов и экспорт таблиц мастерской.',
    createOpenGroup: 'Документы и проекты',
    newProject: 'Создать новый проект',
    newProjectDesc: 'Пустой лист аромата с формулой, картой и сметой',
    openJson: 'Открыть проект',
    openJsonDesc: 'Загрузить файл проекта (.json) или полную копию мастерской',
    activeProjectGroup: 'Текущий открытый проект',
    noActiveProject:
      'Сейчас не выбран проект. Откройте любой проект на вкладке «Главная» или «Все проекты», чтобы экспортировать его в PDF, Word или JSON.',
    saveJson: 'Сохранить проект (.json)',
    saveJsonDesc: 'Локальный файл проекта со сметой для повторного открытия',
    exportPdf: 'Сохранить в PDF (.pdf)',
    exportPdfDesc: 'Чистый многолистовой PDF-документ без элементов интерфейса',
    exportDoc: 'Документ Word (.doc)',
    exportDocDesc: 'Совместимый файл для редактирования в Microsoft Word',
    duplicateProject: 'Дублировать проект',
    deleteProject: 'Удалить проект',
    studioExportsGroup: 'Общий экспорт и печать',
    exportExcel: 'База ингредиентов в Excel (.xlsx)',
    exportExcelDesc: 'Полная таблица сырья с ценами, магазинами и ссылками',
    exportSalesExcel: 'Статистика продаж в Excel (.xlsx)',
    exportSalesExcelDesc: 'Журнал продаж, сводная аналитика и шаблон-инструкция',
    printDoc: 'Печать активной вкладки',
    printDocDesc: 'Печать точного скриншота открытого экрана программы',
    backupTitle: 'Резервная копия и данные',
    backupSubtitle:
      'Все данные хранятся локально в браузере и доступны офлайн. Регулярно сохраняйте полную копию на диск.',
    statProjects: 'Проектов',
    statIngredients: 'Ингредиентов',
    statEstimates: 'Позиций сметы',
    statPurchases: 'Записей закупок',
    lastBackupLabel: 'Последняя резервная копия:',
    neverBackedUp: 'ещё не создавалась в этой сессии',
    createBackupBtn: 'Создать полную резервную копию (.json)',
    createBackupDesc:
      'Сохраняет все проекты, формулы, ольфакторные карты, базу сырья, сметы и журнал покупок в один файл.',
    restoreBackupBtn: 'Восстановить данные из файла (.json)',
    restoreBackupDesc: 'Загрузить ранее сохранённую резервную копию мастерской.',
    resetTitle: 'Сброс к демонстрационным данным',
    resetDesc:
      'Удалит текущие локальные изменения и вернёт стартовые примеры проектов и ингредиентов.',
    resetBtn: 'Сбросить к демо-данным',
    settingsTitle: 'Настройки приложения',
    settingsSubtitle: 'Персонализация языка интерфейса, валюты и цветовой схемы ленты Word.',
    languageLabel: 'Язык интерфейса',
    languageDesc: 'Применяется к верхней ленте, навигации, панели «Файл» и основным заголовкам.',
    currencyLabel: 'Валюта расчётов',
    currencyDesc: 'Определяет символ и формат отображения цен в формулах, сырье, сметах и отчётах.',
    themeLabel: 'Цвет темы оформления',
    themeDesc: 'Изменяет акцентный цвет верхней панели, активных вкладок и кнопок.',
    appearanceLabel: 'Режим оформления (светлый / тёмный)',
    appearanceDesc: 'Переключает фон рабочего стола, документов и панелей между светлой и тёмной темой.',
    lightTitle: 'Светлая тема',
    lightDesc: 'Классический белый лист документа и светлая лента',
    darkTitle: 'Тёмная тема',
    darkDesc: 'Комфортные графитовые поверхности для работы вечером',
    homeSectionsLabel: 'Отображение разделов на главной странице',
    homeSectionsDesc:
      'Выберите блоки, которые будут показываться на вкладке «Файл → Главная».',
    homeSectionsShowAll: 'Показать все разделы',
    homeSectionsConfigureBtn: 'Настроить разделы',
    homeSectionsEmptyTitle: 'На главной странице скрыты все разделы',
    homeSectionsEmptyDesc:
      'Включите нужные блоки в настройках, чтобы видеть уведомления, ингредиенты на исходе, быстрый доступ, проекты и записи.',
    hsMacerationTitle: 'Уведомления (мацерация и запас)',
    hsMacerationDesc: 'Сигналы о завершении созревания, активные таймеры и критический остаток сырья',
    hsQuickAccessTitle: 'Быстрый доступ к разделам',
    hsQuickAccessDesc: 'Карточки перехода в проекты, ингредиенты, записи и смету',
    hsProjectsTitle: 'Список проектов мастерской',
    hsProjectsDesc: 'Лента недавних проектов для быстрого открытия формулы',
    hsNotesTitle: 'Мои последние записи',
    hsNotesDesc: 'Последние пробы и наблюдения со всех проектов',
    hsLowStockTitle: 'Ингредиенты, которые скоро закончатся',
    hsLowStockDesc: 'Список сырья с минимальным остатком для своевременного пополнения',
    lowStockTitle: 'Ингредиенты, которые скоро закончатся',
    lowStockSubtitle: 'Сырьё в наличии с минимальным остатком — нажмите на карточку, чтобы открыть в базе.',
    lowStockEmpty: 'Все ингредиенты в наличии с достаточным запасом.',
    openInCatalogBtn: 'Открыть в базе',
    allCriticalLink: 'Вся база сырья',
    criticalNotifTitle: 'Критический запас сырья',
    criticalNotifNone: 'Критических остатков нет — все материалы в наличии выше заданного порога.',
    criticalBadge: 'Критично',
    runningLowBadge: 'Заканчивается',
    printScreenshotBtn: 'Печать',
    saveScreenshotPdfBtn: 'PDF',
    activeBadge: 'Активно',
    componentsShort: 'комп.',
  },
  en: {
    back: 'Back to Workspace',
    brand: 'Atelier Essences',
    tabHome: 'Home',
    tabLibrary: 'Library',
    tabStatistics: 'Statistics',
    tabSales: 'Sales Statistics',
    tabManage: 'File Management',
    tabBackup: 'Backup & Data',
    tabSettings: 'App Settings',
    homeTitle: 'Studio Home',
    homeSubtitle:
      'Maceration completion alerts for concentrates and finished perfumes, plus quick access to projects, ingredients, trial notes, and budgets.',
    returnToProject: 'Resume project',
    macerationTitle: 'Studio Notifications',
    macerationSubtitle: 'Track concentrate and perfume aging plus critical raw material stock alerts.',
    addTimerBtn: 'Start Timer',
    noReadyMacerations:
      'No unacknowledged completed macerations right now. Active timers are listed below.',
    readyToday: 'Maceration finished today',
    readyDaysAgo: 'Finished {n} d ago',
    stageConcentrate: 'Concentrate',
    stagePerfume: 'Finished Perfume',
    logTrialBtn: 'Record Trial',
    markCheckedBtn: 'Mark Checked',
    activeMacerationsLabel: 'Currently macerating',
    daysLeftShort: '{n} d left',
    quickAccessTitle: 'Quick Access',
    qaProjects: 'Projects',
    qaIngredients: 'Ingredients',
    qaNotes: 'My Notes',
    qaBudget: 'Budget & Orders',
    inStockShort: 'in stock',
    wishlistShort: 'to buy',
    maceratingShort: 'macerating',
    actualShort: 'spent',
    recentProjectsTitle: 'Studio Projects',
    allProjectsLink: 'All Projects',
    noProjectsYet: 'No projects yet. Create your first project above.',
    recentNotesTitle: 'Recent Trial Notes',
    noNotesYet: 'No trial notes yet. Open any project to log your first observation.',
    timerProjectLabel: 'Project',
    timerStageLabel: 'Material Stage',
    timerNameLabel: 'Batch label',
    timerStartLabel: 'Start date',
    timerDaysLabel: 'Duration (days)',
    timerStartBtn: 'Add Timer',
    manageTitle: 'File Management & Export',
    manageSubtitle: 'Create, open, save perfume documents, and export studio spreadsheets.',
    createOpenGroup: 'Documents & Projects',
    newProject: 'Create New Project',
    newProjectDesc: 'Start a fresh fragrance sheet with formula, map, and budget',
    openJson: 'Open Project',
    openJsonDesc: 'Load a single project file (.json) or full studio backup',
    activeProjectGroup: 'Active Open Project',
    noActiveProject:
      'No project selected. Open any project from Home or All Projects to export PDF, Word (.doc), or JSON.',
    saveJson: 'Save Project (.json)',
    saveJsonDesc: 'Portable project file including budget items',
    exportPdf: 'Export PDF Dossier (.pdf)',
    exportPdfDesc: 'Clean multi-sheet PDF dossier without app interface',
    exportDoc: 'Export Word Document (.doc)',
    exportDocDesc: 'Compatible document for editing in Microsoft Word',
    duplicateProject: 'Duplicate Project',
    deleteProject: 'Delete Project',
    studioExportsGroup: 'Studio Exports & Print',
    exportExcel: 'Ingredients in Excel (.xlsx)',
    exportExcelDesc: 'Complete raw materials table with prices, stores, and links',
    exportSalesExcel: 'Sales Statistics in Excel (.xlsx)',
    exportSalesExcelDesc: 'Sales journal, summary analytics, and import guide',
    printDoc: 'Print Active Tab Screenshot',
    printDocDesc: 'Print a faithful screenshot of the currently open view',
    backupTitle: 'Backup & Studio Data',
    backupSubtitle:
      'All studio data is stored locally in your browser and works offline. Save a full backup regularly.',
    statProjects: 'Projects',
    statIngredients: 'Ingredients',
    statEstimates: 'Estimate Lines',
    statPurchases: 'Purchase Logs',
    lastBackupLabel: 'Last backup created:',
    neverBackedUp: 'not created yet',
    createBackupBtn: 'Create Full Studio Backup (.json)',
    createBackupDesc:
      'Exports all projects, formulas, olfactory maps, ingredients, budgets, and purchases into one file.',
    restoreBackupBtn: 'Restore Data from File (.json)',
    restoreBackupDesc: 'Load a previously saved studio backup or project file.',
    resetTitle: 'Reset to Demo Data',
    resetDesc: 'Replaces current local changes with the initial sample projects and raw materials.',
    resetBtn: 'Reset to Demo Data',
    settingsTitle: 'Application Settings',
    settingsSubtitle: 'Customize the interface language, currency, and Word-style ribbon theme.',
    languageLabel: 'Interface Language',
    languageDesc: 'Updates the Ribbon, Navigation Pane, File Backstage, and section headings.',
    currencyLabel: 'Display Currency',
    currencyDesc: 'Sets the currency symbol and price formatting across formulas, materials, budgets, and exports.',
    themeLabel: 'Theme Accent Color',
    themeDesc: 'Updates the top title bar, active tabs, and primary action buttons.',
    appearanceLabel: 'Appearance Mode (Light / Dark)',
    appearanceDesc: 'Switches the desk canvas, document sheets, and panes between Light and Dark mode.',
    lightTitle: 'Light Mode',
    lightDesc: 'Classic crisp white document sheet and light ribbon',
    darkTitle: 'Dark Mode',
    darkDesc: 'Low-glare charcoal surfaces for comfortable night work',
    homeSectionsLabel: 'Home Page Sections',
    homeSectionsDesc:
      'Choose which blocks are visible on the File → Home dashboard.',
    homeSectionsShowAll: 'Show all sections',
    homeSectionsConfigureBtn: 'Customize sections',
    homeSectionsEmptyTitle: 'All Home sections are hidden',
    homeSectionsEmptyDesc:
      'Enable sections in Settings to show notifications, running-low ingredients, quick access, projects, or notes.',
    hsMacerationTitle: 'Notifications (Maceration & Stock)',
    hsMacerationDesc: 'Maturation alerts, active timers, and critical ingredient stock warnings',
    hsQuickAccessTitle: 'Quick Access Cards',
    hsQuickAccessDesc: 'Direct navigation tiles to Projects, Ingredients, Notes, and Budget',
    hsProjectsTitle: 'Studio Projects List',
    hsProjectsDesc: 'Recent projects feed for quick formula access',
    hsNotesTitle: 'Recent Trial Notes',
    hsNotesDesc: 'Latest lab trials and observations across all projects',
    hsLowStockTitle: 'Ingredients Running Low',
    hsLowStockDesc: 'Stocked materials nearing depletion so you can reorder on time',
    lowStockTitle: 'Ingredients Running Low',
    lowStockSubtitle: 'In-stock raw materials with the lowest remaining balance — click to inspect in catalog.',
    lowStockEmpty: 'All stocked ingredients have healthy inventory levels.',
    openInCatalogBtn: 'Open in Catalog',
    allCriticalLink: 'All Ingredients',
    criticalNotifTitle: 'Critical Raw Material Stock',
    criticalNotifNone: 'No critical stock alerts — all stocked materials are above threshold.',
    criticalBadge: 'Critical',
    runningLowBadge: 'Running low',
    printScreenshotBtn: 'Print',
    saveScreenshotPdfBtn: 'PDF',
    activeBadge: 'Active',
    componentsShort: 'comp.',
  },
  it: {
    back: 'Torna all’area di lavoro',
    brand: 'Atelier Essences',
    tabHome: 'Home',
    tabLibrary: 'Libreria',
    tabStatistics: 'Statistiche',
    tabSales: 'Statistiche Vendite',
    tabManage: 'Gestione File',
    tabBackup: 'Backup e Dati',
    tabSettings: 'Impostazioni',
    homeTitle: 'Home dello Studio',
    homeSubtitle:
      'Avvisi di fine macerazione per concentrati e profumi finiti, oltre all’accesso rapido a progetti, ingredienti, note di prova e budget.',
    returnToProject: 'Torna al progetto',
    macerationTitle: 'Notifiche dello Studio',
    macerationSubtitle: 'Monitoraggio della macerazione e avvisi sulle scorte critiche di materie prime.',
    addTimerBtn: 'Avvia Timer',
    noReadyMacerations:
      'Nessuna macerazione completata da verificare al momento. I timer attivi sono elencati sotto.',
    readyToday: 'Macerazione completata oggi',
    readyDaysAgo: 'Completata {n} g fa',
    stageConcentrate: 'Concentrato',
    stagePerfume: 'Profumo finito',
    logTrialBtn: 'Registra Prova',
    markCheckedBtn: 'Segna verificato',
    activeMacerationsLabel: 'Macerazione in corso',
    daysLeftShort: 'mancano {n} g',
    quickAccessTitle: 'Accesso Rapido',
    qaProjects: 'Progetti',
    qaIngredients: 'Ingredienti',
    qaNotes: 'Le mie note',
    qaBudget: 'Preventivo e Acquisti',
    inStockShort: 'disponibili',
    wishlistShort: 'da acquistare',
    maceratingShort: 'in macerazione',
    actualShort: 'speso',
    recentProjectsTitle: 'Progetti dello Studio',
    allProjectsLink: 'Tutti i Progetti',
    noProjectsYet: 'Nessun progetto presente. Crea il primo progetto qui sopra.',
    recentNotesTitle: 'Note di Prova Recenti',
    noNotesYet: 'Nessuna nota di prova. Apri un progetto per registrare la prima osservazione.',
    timerProjectLabel: 'Progetto',
    timerStageLabel: 'Fase materiale',
    timerNameLabel: 'Etichetta lotto',
    timerStartLabel: 'Data di inizio',
    timerDaysLabel: 'Durata (giorni)',
    timerStartBtn: 'Aggiungi Timer',
    manageTitle: 'Gestione File ed Esportazione',
    manageSubtitle: 'Crea, apri, salva documenti di profumeria ed esporta le tabelle dello studio.',
    createOpenGroup: 'Documenti e Progetti',
    newProject: 'Crea Nuovo Progetto',
    newProjectDesc: 'Nuova scheda fragranza con formula, mappa olfattiva e preventivo',
    openJson: 'Apri progetto',
    openJsonDesc: 'Carica un singolo progetto (.json) o il backup completo dello studio',
    activeProjectGroup: 'Progetto Attivo Aperto',
    noActiveProject:
      'Nessun progetto selezionato. Apri un progetto da Home o Tutti i Progetti per esportarlo in PDF, Word (.doc) o JSON.',
    saveJson: 'Salva Progetto (.json)',
    saveJsonDesc: 'File locale del progetto con preventivo incluso',
    exportPdf: 'Esporta in PDF (.pdf)',
    exportPdfDesc: 'Documento PDF multipagina pulito senza interfaccia',
    exportDoc: 'Documento Word (.doc)',
    exportDocDesc: 'File compatibile per la modifica in Microsoft Word',
    duplicateProject: 'Duplica Progetto',
    deleteProject: 'Elimina Progetto',
    studioExportsGroup: 'Esportazioni Studio e Stampa',
    exportExcel: 'Ingredienti in Excel (.xlsx)',
    exportExcelDesc: 'Tabella completa delle materie prime con prezzi, negozi e link',
    exportSalesExcel: 'Statistiche Vendite in Excel (.xlsx)',
    exportSalesExcelDesc: 'Registro vendite, analisi riepilogativa e guida all’importazione',
    printDoc: 'Stampa Schermata Corrente',
    printDocDesc: 'Stampa la schermata esatta della vista attualmente aperta',
    backupTitle: 'Backup e Dati dello Studio',
    backupSubtitle:
      'Tutti i dati dello studio sono salvati localmente nel browser e disponibili offline. Salva regolarmente un backup completo.',
    statProjects: 'Progetti',
    statIngredients: 'Ingredienti',
    statEstimates: 'Voci di preventivo',
    statPurchases: 'Registri acquisti',
    lastBackupLabel: 'Ultimo backup creato:',
    neverBackedUp: 'non ancora creato in questa sessione',
    createBackupBtn: 'Crea Backup Completo (.json)',
    createBackupDesc:
      'Esporta tutti i progetti, formule, mappe olfattive, ingredienti, preventivi e acquisti in un unico file.',
    restoreBackupBtn: 'Ripristina Dati da File (.json)',
    restoreBackupDesc: 'Carica un backup dello studio o un file progetto salvato in precedenza.',
    resetTitle: 'Ripristina Dati Demo',
    resetDesc: 'Sostituisce le modifiche locali correnti con i progetti e le materie prime iniziali.',
    resetBtn: 'Ripristina Dati Demo',
    settingsTitle: 'Impostazioni Applicazione',
    settingsSubtitle: 'Personalizza lingua dell’interfaccia, valuta e tema cromatico stile Word.',
    languageLabel: 'Lingua dell’Interfaccia',
    languageDesc: 'Aggiorna barra multifunzione, pannello di navigazione, menu File e intestazioni.',
    currencyLabel: 'Valuta di Visualizzazione',
    currencyDesc: 'Imposta simbolo e formato dei prezzi in formule, materie prime, preventivi e report.',
    themeLabel: 'Colore Accento Tema',
    themeDesc: 'Modifica il colore della barra superiore, delle schede attive e dei pulsanti principali.',
    appearanceLabel: 'Modalità Aspetto (Chiaro / Scuro)',
    appearanceDesc: 'Alterna lo sfondo della scrivania, dei fogli e dei pannelli tra tema Chiaro e Scuro.',
    lightTitle: 'Tema Chiaro',
    lightDesc: 'Classico foglio bianco nitido e barra chiara',
    darkTitle: 'Tema Scuro',
    darkDesc: 'Superfici grafite antiriflesso per lavorare di sera',
    homeSectionsLabel: 'Sezioni della Pagina Home',
    homeSectionsDesc: 'Scegli quali blocchi mostrare nella dashboard File → Home.',
    homeSectionsShowAll: 'Mostra tutte le sezioni',
    homeSectionsConfigureBtn: 'Personalizza sezioni',
    homeSectionsEmptyTitle: 'Tutte le sezioni Home sono nascoste',
    homeSectionsEmptyDesc:
      'Attiva le sezioni nelle Impostazioni per vedere notifiche, ingredienti in esaurimento, accesso rapido, progetti e note.',
    hsMacerationTitle: 'Notifiche (Macerazione e Scorte)',
    hsMacerationDesc: 'Avvisi di fine maturazione, timer attivi e scorte critiche di materie prime',
    hsQuickAccessTitle: 'Accesso Rapido',
    hsQuickAccessDesc: 'Riquadri diretti verso Progetti, Ingredienti, Note e Preventivi',
    hsProjectsTitle: 'Elenco Progetti dello Studio',
    hsProjectsDesc: 'Progetti recenti per aprire subito la formula',
    hsNotesTitle: 'Note di Prova Recenti',
    hsNotesDesc: 'Ultime prove di laboratorio e osservazioni di tutti i progetti',
    hsLowStockTitle: 'Ingredienti in Esaurimento',
    hsLowStockDesc: 'Materie prime disponibili con residuo basso per riordinarle in tempo',
    lowStockTitle: 'Ingredienti in Esaurimento',
    lowStockSubtitle: 'Materie prime in magazzino con residuo minimo — clicca per aprire nel catalogo.',
    lowStockEmpty: 'Tutti gli ingredienti disponibili hanno una scorta sufficiente.',
    openInCatalogBtn: 'Apri nel catalogo',
    allCriticalLink: 'Catalogo completo',
    criticalNotifTitle: 'Scorta Critica Materie Prime',
    criticalNotifNone: 'Nessuna scorta critica — tutti gli ingredienti superano la soglia impostata.',
    criticalBadge: 'Critico',
    runningLowBadge: 'In esaurimento',
    printScreenshotBtn: 'Stampa',
    saveScreenshotPdfBtn: 'PDF',
    activeBadge: 'Attivo',
    componentsShort: 'comp.',
  },
  es: {
    back: 'Volver al espacio de trabajo',
    brand: 'Atelier Essences',
    tabHome: 'Inicio',
    tabLibrary: 'Biblioteca',
    tabStatistics: 'Estadísticas',
    tabSales: 'Estadísticas de Ventas',
    tabManage: 'Gestión de Archivos',
    tabBackup: 'Copia de Seguridad',
    tabSettings: 'Ajustes',
    homeTitle: 'Inicio del Taller',
    homeSubtitle:
      'Avisos de fin de maceración para concentrados y perfumes terminados, además de acceso rápido a proyectos, ingredientes, notas y presupuestos.',
    returnToProject: 'Volver al proyecto',
    macerationTitle: 'Notificaciones del Taller',
    macerationSubtitle: 'Control de maduración y alertas de stock crítico de materias primas.',
    addTimerBtn: 'Iniciar Temporizador',
    noReadyMacerations:
      'No hay maceraciones completadas pendientes de revisar. Los temporizadores activos figuran abajo.',
    readyToday: 'Maceración finalizada hoy',
    readyDaysAgo: 'Finalizada hace {n} d',
    stageConcentrate: 'Concentrado',
    stagePerfume: 'Perfume terminado',
    logTrialBtn: 'Registrar Prueba',
    markCheckedBtn: 'Marcar revisado',
    activeMacerationsLabel: 'Macerando ahora',
    daysLeftShort: 'quedan {n} d',
    quickAccessTitle: 'Acceso Rápido',
    qaProjects: 'Proyectos',
    qaIngredients: 'Ingredientes',
    qaNotes: 'Mis Notas',
    qaBudget: 'Presupuesto y Pedidos',
    inStockShort: 'en stock',
    wishlistShort: 'por comprar',
    maceratingShort: 'en maceración',
    actualShort: 'gastado',
    recentProjectsTitle: 'Proyectos del Taller',
    allProjectsLink: 'Todos los Proyectos',
    noProjectsYet: 'Aún no hay proyectos. Crea tu primer proyecto arriba.',
    recentNotesTitle: 'Notas de Prueba Recientes',
    noNotesYet: 'Aún no hay notas de prueba. Abre cualquier proyecto para registrar una observación.',
    timerProjectLabel: 'Proyecto',
    timerStageLabel: 'Etapa del material',
    timerNameLabel: 'Etiqueta de lote',
    timerStartLabel: 'Fecha de inicio',
    timerDaysLabel: 'Duración (días)',
    timerStartBtn: 'Añadir Temporizador',
    manageTitle: 'Gestión de Archivos y Exportación',
    manageSubtitle: 'Crea, abre, guarda documentos de perfumería y exporta hojas del taller.',
    createOpenGroup: 'Documentos y Proyectos',
    newProject: 'Crear Nuevo Proyecto',
    newProjectDesc: 'Nueva ficha de fragancia con fórmula, mapa olfativo y presupuesto',
    openJson: 'Abrir proyecto',
    openJsonDesc: 'Cargar un proyecto individual (.json) o la copia completa del taller',
    activeProjectGroup: 'Proyecto Activo Abierto',
    noActiveProject:
      'No hay ningún proyecto seleccionado. Abre un proyecto desde Inicio o Todos los Proyectos para exportarlo a PDF, Word (.doc) o JSON.',
    saveJson: 'Guardar Proyecto (.json)',
    saveJsonDesc: 'Archivo portátil del proyecto con presupuesto incluido',
    exportPdf: 'Exportar a PDF (.pdf)',
    exportPdfDesc: 'Documento PDF multipágina limpio sin interfaz',
    exportDoc: 'Documento Word (.doc)',
    exportDocDesc: 'Archivo compatible para editar en Microsoft Word',
    duplicateProject: 'Duplicar Proyecto',
    deleteProject: 'Eliminar Proyecto',
    studioExportsGroup: 'Exportaciones del Taller e Impresión',
    exportExcel: 'Ingredientes en Excel (.xlsx)',
    exportExcelDesc: 'Tabla completa de materias primas con precios, tiendas y enlaces',
    exportSalesExcel: 'Estadísticas de Ventas en Excel (.xlsx)',
    exportSalesExcelDesc: 'Registro de ventas, analítica resumida y guía de importación',
    printDoc: 'Imprimir Pestaña Actual',
    printDocDesc: 'Imprime una captura exacta de la vista abierta',
    backupTitle: 'Copia de Seguridad y Datos',
    backupSubtitle:
      'Todos los datos del taller se guardan localmente en el navegador y funcionan sin conexión. Guarda una copia completa con frecuencia.',
    statProjects: 'Proyectos',
    statIngredients: 'Ingredientes',
    statEstimates: 'Líneas de presupuesto',
    statPurchases: 'Registros de compra',
    lastBackupLabel: 'Última copia creada:',
    neverBackedUp: 'aún no creada en esta sesión',
    createBackupBtn: 'Crear Copia Completa (.json)',
    createBackupDesc:
      'Exporta todos los proyectos, fórmulas, mapas olfativos, ingredientes, presupuestos y compras en un solo archivo.',
    restoreBackupBtn: 'Restaurar Datos desde Archivo (.json)',
    restoreBackupDesc: 'Cargar una copia de seguridad del taller o un archivo de proyecto guardado.',
    resetTitle: 'Restablecer Datos de Demo',
    resetDesc: 'Reemplaza los cambios locales actuales con los proyectos e ingredientes de ejemplo iniciales.',
    resetBtn: 'Restablecer Datos Demo',
    settingsTitle: 'Ajustes de la Aplicación',
    settingsSubtitle: 'Personaliza el idioma de la interfaz, la moneda y el tema estilo Word.',
    languageLabel: 'Idioma de la Interfaz',
    languageDesc: 'Actualiza la cinta superior, navegación, panel Archivo y encabezados principales.',
    currencyLabel: 'Moneda de Visualización',
    currencyDesc: 'Define el símbolo y formato de precios en fórmulas, materias primas, presupuestos e informes.',
    themeLabel: 'Color de Acento del Tema',
    themeDesc: 'Cambia el color de la barra superior, pestañas activas y botones principales.',
    appearanceLabel: 'Modo de Apariencia (Claro / Oscuro)',
    appearanceDesc: 'Alterna el fondo del escritorio, hojas y paneles entre modo Claro y Oscuro.',
    lightTitle: 'Modo Claro',
    lightDesc: 'Hoja blanca clásica nítida y cinta clara',
    darkTitle: 'Modo Oscuro',
    darkDesc: 'Superficies grafito antirreflejo para trabajar de noche',
    homeSectionsLabel: 'Secciones de la Página Inicio',
    homeSectionsDesc: 'Elige qué bloques son visibles en el panel Archivo → Inicio.',
    homeSectionsShowAll: 'Mostrar todas las secciones',
    homeSectionsConfigureBtn: 'Configurar secciones',
    homeSectionsEmptyTitle: 'Todas las secciones de Inicio están ocultas',
    homeSectionsEmptyDesc:
      'Activa secciones en Ajustes para mostrar avisos, ingredientes por agotarse, acceso rápido, proyectos y notas.',
    hsMacerationTitle: 'Notificaciones (Maceración y Stock)',
    hsMacerationDesc: 'Avisos de maduración, temporizadores activos y alertas de stock crítico',
    hsQuickAccessTitle: 'Acceso Rápido',
    hsQuickAccessDesc: 'Tarjetas directas a Proyectos, Ingredientes, Notas y Presupuestos',
    hsProjectsTitle: 'Lista de Proyectos del Taller',
    hsProjectsDesc: 'Proyectos recientes para abrir fórmulas al instante',
    hsNotesTitle: 'Notas de Prueba Recientes',
    hsNotesDesc: 'Últimas pruebas de laboratorio y observaciones de todos los proyectos',
    hsLowStockTitle: 'Ingredientes por Agotarse',
    hsLowStockDesc: 'Materias primas en stock con poco remanente para reponer a tiempo',
    lowStockTitle: 'Ingredientes por Agotarse',
    lowStockSubtitle: 'Materias primas disponibles con menor saldo — haz clic para abrir en el catálogo.',
    lowStockEmpty: 'Todos los ingredientes en stock tienen reservas suficientes.',
    openInCatalogBtn: 'Abrir en catálogo',
    allCriticalLink: 'Todo el catálogo',
    criticalNotifTitle: 'Stock Crítico de Materias Primas',
    criticalNotifNone: 'Sin alertas críticas — todas las existencias superan el umbral.',
    criticalBadge: 'Crítico',
    runningLowBadge: 'Por agotarse',
    printScreenshotBtn: 'Imprimir',
    saveScreenshotPdfBtn: 'PDF',
    activeBadge: 'Activo',
    componentsShort: 'comp.',
  },
  de: {
    back: 'Zurück zum Arbeitsbereich',
    brand: 'Atelier Essences',
    tabHome: 'Startseite',
    tabLibrary: 'Bibliothek',
    tabStatistics: 'Statistik',
    tabSales: 'Verkaufsstatistik',
    tabManage: 'Dateiverwaltung',
    tabBackup: 'Sicherung & Daten',
    tabSettings: 'Einstellungen',
    homeTitle: 'Atelier-Startseite',
    homeSubtitle:
      'Mazerations-Benachrichtigungen für Konzentrate und fertige Parfüms sowie Schnellzugriff auf Projekte, Rohstoffe, Notizen und Budget.',
    returnToProject: 'Zurück zum Projekt',
    macerationTitle: 'Atelier-Benachrichtigungen',
    macerationSubtitle: 'Reifungskontrolle und Hinweise bei kritischem Rohstoffbestand.',
    addTimerBtn: 'Timer starten',
    noReadyMacerations:
      'Derzeit keine ungeprüften abgeschlossenen Mazerationen. Laufende Timer stehen unten.',
    readyToday: 'Mazeration heute abgeschlossen',
    readyDaysAgo: 'Vor {n} Tagen abgeschlossen',
    stageConcentrate: 'Konzentrat',
    stagePerfume: 'Fertiges Parfüm',
    logTrialBtn: 'Probe erfassen',
    markCheckedBtn: 'Als geprüft markieren',
    activeMacerationsLabel: 'Aktive Mazerationen',
    daysLeftShort: 'noch {n} T.',
    quickAccessTitle: 'Schnellzugriff',
    qaProjects: 'Projekte',
    qaIngredients: 'Rohstoffe',
    qaNotes: 'Meine Notizen',
    qaBudget: 'Budget & Einkäufe',
    inStockShort: 'auf Lager',
    wishlistShort: 'zu kaufen',
    maceratingShort: 'in Mazeration',
    actualShort: 'ausgegeben',
    recentProjectsTitle: 'Atelier-Projekte',
    allProjectsLink: 'Alle Projekte',
    noProjectsYet: 'Noch keine Projekte. Erstellen Sie oben Ihr erstes Projekt.',
    recentNotesTitle: 'Aktuelle Testnotizen',
    noNotesYet: 'Noch keine Testnotizen. Öffnen Sie ein Projekt für Ihre erste Beobachtung.',
    timerProjectLabel: 'Projekt',
    timerStageLabel: 'Reifungsphase',
    timerNameLabel: 'Charge / Bezeichnung',
    timerStartLabel: 'Startdatum',
    timerDaysLabel: 'Dauer (Tage)',
    timerStartBtn: 'Timer hinzufügen',
    manageTitle: 'Dateiverwaltung & Export',
    manageSubtitle: 'Parfümdokumente erstellen, öffnen, speichern und Atelier-Tabellen exportieren.',
    createOpenGroup: 'Dokumente & Projekte',
    newProject: 'Neues Projekt erstellen',
    newProjectDesc: 'Neues Duftblatt mit Rezeptur, Duftpyramide und Budget',
    openJson: 'Projekt öffnen',
    openJsonDesc: 'Einzelnes Projekt (.json) oder vollständige Atelier-Sicherung laden',
    activeProjectGroup: 'Aktuell geöffnetes Projekt',
    noActiveProject:
      'Kein Projekt ausgewählt. Öffnen Sie ein Projekt über Startseite oder Alle Projekte für den Export als PDF, Word (.doc) oder JSON.',
    saveJson: 'Projekt speichern (.json)',
    saveJsonDesc: 'Portable Projektdatei inklusive Budgetpositionen',
    exportPdf: 'Als PDF speichern (.pdf)',
    exportPdfDesc: 'Sauberes mehrseitiges PDF-Dokument ohne Oberfläche',
    exportDoc: 'Word-Dokument (.doc)',
    exportDocDesc: 'Kompatible Datei zur Bearbeitung in Microsoft Word',
    duplicateProject: 'Projekt duplizieren',
    deleteProject: 'Projekt löschen',
    studioExportsGroup: 'Atelier-Exporte & Druck',
    exportExcel: 'Rohstoffe in Excel (.xlsx)',
    exportExcelDesc: 'Vollständige Rohstofftabelle mit Preisen, Shops und Links',
    exportSalesExcel: 'Verkaufsstatistik in Excel (.xlsx)',
    exportSalesExcelDesc: 'Verkaufsjournal, Auswertung und Importanleitung',
    printDoc: 'Aktiven Tab drucken',
    printDocDesc: 'Druckt einen exakten Screenshot der geöffneten Ansicht',
    backupTitle: 'Sicherung & Atelierdaten',
    backupSubtitle:
      'Alle Daten werden lokal im Browser gespeichert und funktionieren offline. Sichern Sie regelmäßig eine vollständige Kopie.',
    statProjects: 'Projekte',
    statIngredients: 'Rohstoffe',
    statEstimates: 'Budgetposten',
    statPurchases: 'Einkaufsbelege',
    lastBackupLabel: 'Letzte Sicherung erstellt:',
    neverBackedUp: 'in dieser Sitzung noch nicht erstellt',
    createBackupBtn: 'Vollständige Sicherung erstellen (.json)',
    createBackupDesc:
      'Exportiert alle Projekte, Rezepturen, Duftpyramiden, Rohstoffe, Budgets und Einkäufe in eine Datei.',
    restoreBackupBtn: 'Daten aus Datei wiederherstellen (.json)',
    restoreBackupDesc: 'Zuvor gespeicherte Atelier-Sicherung oder Projektdatei laden.',
    resetTitle: 'Auf Demodaten zurücksetzen',
    resetDesc: 'Ersetzt aktuelle lokale Änderungen durch die anfänglichen Beispielprojekte und Rohstoffe.',
    resetBtn: 'Demodaten wiederherstellen',
    settingsTitle: 'Anwendungseinstellungen',
    settingsSubtitle: 'Oberflächensprache, Währung und Akzentfarbe im Word-Stil anpassen.',
    languageLabel: 'Oberflächensprache',
    languageDesc: 'Gilt für Menüband, Navigation, Datei-Ansicht und Hauptüberschriften.',
    currencyLabel: 'Anzeigewährung',
    currencyDesc: 'Legt Währungssymbol und Zahlenformat in Rezepturen, Rohstoffen, Budgets und Berichten fest.',
    themeLabel: 'Akzentfarbe des Designs',
    themeDesc: 'Ändert die Farbe von Titelleiste, aktiven Tabs und primären Aktionsschaltflächen.',
    appearanceLabel: 'Erscheinungsbild (Hell / Dunkel)',
    appearanceDesc: 'Schaltet Arbeitsfläche, Dokumentblätter und Leisten zwischen Hell- und Dunkelmodus um.',
    lightTitle: 'Helles Design',
    lightDesc: 'Klassisches weißes Dokumentblatt und helles Menüband',
    darkTitle: 'Dunkles Design',
    darkDesc: 'Blendfreie Graphitoberflächen für angenehmes Arbeiten am Abend',
    homeSectionsLabel: 'Bereiche auf der Startseite',
    homeSectionsDesc: 'Wählen Sie aus, welche Blöcke unter Datei → Startseite angezeigt werden.',
    homeSectionsShowAll: 'Alle Bereiche anzeigen',
    homeSectionsConfigureBtn: 'Bereiche anpassen',
    homeSectionsEmptyTitle: 'Alle Startseiten-Bereiche sind ausgeblendet',
    homeSectionsEmptyDesc:
      'Aktivieren Sie Bereiche in den Einstellungen für Hinweise, knappe Rohstoffe, Schnellzugriff, Projekte und Notizen.',
    hsMacerationTitle: 'Benachrichtigungen (Reifung & Bestand)',
    hsMacerationDesc: 'Reifungshinweise, aktive Timer und Warnungen bei kritischem Rohstoffbestand',
    hsQuickAccessTitle: 'Schnellzugriff',
    hsQuickAccessDesc: 'Direkte Kacheln zu Projekten, Rohstoffen, Notizen und Budget',
    hsProjectsTitle: 'Atelier-Projektliste',
    hsProjectsDesc: 'Aktuelle Projekte für den schnellen Zugriff auf Rezepturen',
    hsNotesTitle: 'Aktuelle Testnotizen',
    hsNotesDesc: 'Neueste Laborproben und Beobachtungen aus allen Projekten',
    hsLowStockTitle: 'Rohstoffe mit niedrigem Bestand',
    hsLowStockDesc: 'Vorrätige Materialien mit geringer Restmenge zum rechtzeitigen Nachbestellen',
    lowStockTitle: 'Rohstoffe, die bald ausgehen',
    lowStockSubtitle: 'Vorrätige Rohstoffe mit dem geringsten Restbestand — klicken zum Öffnen im Katalog.',
    lowStockEmpty: 'Alle vorrätigen Rohstoffe haben ausreichende Bestände.',
    openInCatalogBtn: 'Im Katalog öffnen',
    allCriticalLink: 'Gesamter Katalog',
    criticalNotifTitle: 'Kritischer Rohstoffbestand',
    criticalNotifNone: 'Keine kritischen Bestände — alle Materialien liegen über dem Schwellenwert.',
    criticalBadge: 'Kritisch',
    runningLowBadge: 'Wird knapp',
    printScreenshotBtn: 'Drucken',
    saveScreenshotPdfBtn: 'PDF',
    activeBadge: 'Aktiv',
    componentsShort: 'Komp.',
  },
};

export function WordFileBackstage({
  open,
  initialTab = 'home',
  onClose,
  language,
  onChangeLanguage,
  currency,
  onChangeCurrency,
  themeColor,
  onChangeThemeColor,
  colorMode,
  onChangeColorMode,
  homeSections,
  onChangeHomeSections,
  criticalStockGrams = 5,
  lastBackupAt,
  selectedProject,
  projects,
  ingredients,
  estimates,
  purchases,
  sales,
  library,
  counts,
  onAddLibraryItem,
  onUpdateLibraryItem,
  onDeleteLibraryItem,
  onAddLibraryItemToWishlist,
  onAddSale,
  onImportSales,
  onDeleteSale,
  onOpenProjectsOverview,
  onOpenProject,
  onOpenProjectJournalEntry,
  onOpenIngredients,
  onOpenBudget,
  onAcknowledgeMaceration,
  onAddMaceration,
  onUpdateMaceration,
  onDeleteMaceration,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
  onOpenFile,
  onImportFile,
  onSaveProjectJson,
  onExportProjectPdf,
  onExportFormulaJpg,
  onExportProjectWordDoc,
  onExportIngredientsExcel,
  onExportSalesExcel,
  onCreateBackup,
  onRequestResetDemo,
  onPrint,
  onExportCurrentViewPdf,
  isCapturingExport = false,
  onOpenCriticalStock,
  onOpenQuickSearch,
  onTabChange,
  onUpdateIngredient,
  onAddEstimateItem,
  onDeleteEstimateItem,
  onAddPurchaseRecord,
  onDeletePurchaseRecord,
  onUpdateProject,
  onToast,
  studioName,
  onChangeStudioName,
  defaultConcentrateGrams = 10,
  onChangeDefaultConcentrateGrams,
  bottleVolumesMl = DEFAULT_BOTTLE_VOLUMES_ML,
  onChangeBottleVolumesMl,
  autoFillRfShopUrl = false,
  onChangeAutoFillRfShopUrl,
  enableOtherTools = false,
  onChangeEnableOtherTools,
  showStartupScreen = true,
  onChangeShowStartupScreen,
  onOpenStartupLauncher,
  supplierStores = DEFAULT_SUPPLIER_STORES,
  onChangeSupplierStores,
  renderIngredientsCatalog,
  onCreateProjectFromFormula,
  onAppendFormulaToProject,
  onAddStarterIngredientToCart,
  buildCurrentPayload,
  onImportRawStudioData,
  onMarkWorkspaceSynced,
  autoSaveFolderEnabled = false,
  onToggleAutoSaveFolder,
  workingFolderHandle = null,
  onChangeWorkingFolderHandle,
  lastFolderSyncAt = null,
  onOpenScenars,
  onAddIngredient,
  onBulkUpdateIngredients,
  onDeleteIngredient,
  onOpenIngredientsWithOutOfStock,
}: WordFileBackstageProps) {
  const [activeTab, setActiveTab] = useState<BackstageTab>(initialTab);
  const [selectedFormulaFromLiterature, setSelectedFormulaFromLiterature] = useState<string | null>(
    null
  );
  const [selectedLibraryItemFromMap, setSelectedLibraryItemFromMap] = useState<string | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [newBottleMlDraft, setNewBottleMlDraft] = useState('');

  const jeanCarlesFormulas = useMemo(
    () => STARTER_FORMULAS.filter((f) => f.source === 'Jean Carles'),
    []
  );

  // Quick add maceration timer state on Home tab & Macerations tab
  const [showNewTimer, setShowNewTimer] = useState(false);
  const [showMacTabNewTimer, setShowMacTabNewTimer] = useState(false);
  const [timerProjectId, setTimerProjectId] = useState<string>(projects[0]?.id || '');
  const [timerStage, setTimerStage] = useState<MacerationStage>('concentrate');
  const [timerLabel, setTimerLabel] = useState('');
  const [timerStartDate, setTimerStartDate] = useState(todayIsoDate());
  const [timerDays, setTimerDays] = useState('14');
  const [timerNotes, setTimerNotes] = useState('');
  const [macSearchQuery, setMacSearchQuery] = useState('');
  const [macStatusFilter, setMacStatusFilter] = useState<'all' | 'ready' | 'active' | 'acknowledged'>('all');
  const [macProjectFilter, setMacProjectFilter] = useState<string>('all');
  const [macStageFilter, setMacStageFilter] = useState<'all' | MacerationStage>('all');
  const [macViewMode, setMacViewMode] = useState<'compact' | 'cards'>(() => {
    try {
      const saved = localStorage.getItem('atelier_backstage_mac_view_v1');
      return saved === 'cards' ? 'cards' : 'compact';
    } catch {
      return 'compact';
    }
  });
  const handleChangeMacViewMode = (mode: 'compact' | 'cards') => {
    setMacViewMode(mode);
    try {
      localStorage.setItem('atelier_backstage_mac_view_v1', mode);
    } catch {
      // ignore storage errors
    }
  };
  const [editingMacKey, setEditingMacKey] = useState<string | null>(null);
  const [editMacStage, setEditMacStage] = useState<MacerationStage>('perfume');
  const [editMacLabel, setEditMacLabel] = useState('');
  const [editMacStartDate, setEditMacStartDate] = useState('');
  const [editMacDays, setEditMacDays] = useState('14');
  const [editMacNotes, setEditMacNotes] = useState('');

  useEffect(() => {
    if (projects.length > 0 && !projects.some((p) => p.id === timerProjectId)) {
      setTimerProjectId(projects[0].id);
    }
  }, [projects, timerProjectId]);

  type NavGroupKey = 'studio' | 'knowledge' | 'tools' | 'system';

  const TAB_TO_NAV_GROUP: Record<BackstageTab, NavGroupKey> = {
    home: 'studio',
    ingredients: 'studio',
    macerations: 'studio',
    notes: 'studio',
    library: 'knowledge',
    formulas: 'knowledge',
    ingredient_map: 'knowledge',
    literature: 'knowledge',
    dilution: 'tools',
    budget: 'tools',
    statistics: 'tools',
    sales: 'tools',
    suppliers: 'tools',
    manage: 'system',
    backup: 'system',
    settings: 'system',
  };

  const [collapsedNavGroups, setCollapsedNavGroups] = useState<Record<NavGroupKey, boolean>>(() => {
    try {
      const raw = localStorage.getItem('atelier_backstage_collapsed_groups_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Record<NavGroupKey, boolean>>;
        return {
          studio: Boolean(parsed.studio),
          knowledge: Boolean(parsed.knowledge),
          tools: Boolean(parsed.tools),
          system: Boolean(parsed.system),
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      studio: false,
      knowledge: false,
      tools: false,
      system: false,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        'atelier_backstage_collapsed_groups_v1',
        JSON.stringify(collapsedNavGroups)
      );
    } catch {
      // ignore storage errors
    }
  }, [collapsedNavGroups]);

  const toggleNavGroup = (group: NavGroupKey) => {
    setCollapsedNavGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const allNavGroupsCollapsed =
    collapsedNavGroups.studio &&
    collapsedNavGroups.knowledge &&
    collapsedNavGroups.tools &&
    collapsedNavGroups.system;

  const handleToggleAllNavGroups = () => {
    const next = !allNavGroupsCollapsed;
    setCollapsedNavGroups({
      studio: next,
      knowledge: next,
      tools: next,
      system: next,
    });
  };

  const scrollToSuppliersInSettings = () => {
    window.setTimeout(() => {
      document.getElementById('settings-suppliers-section')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  };

  const handleSelectTab = (tab: BackstageTab) => {
    const resolvedTab: BackstageTab = tab === 'suppliers' ? 'settings' : tab;
    setActiveTab(resolvedTab);
    const group = TAB_TO_NAV_GROUP[resolvedTab];
    setCollapsedNavGroups((prev) => (prev[group] ? { ...prev, [group]: false } : prev));
    onTabChange?.(resolvedTab);
    if (tab === 'suppliers') {
      scrollToSuppliersInSettings();
    }
  };

  useEffect(() => {
    if (open && initialTab) {
      const resolvedTab: BackstageTab = initialTab === 'suppliers' ? 'settings' : initialTab;
      if (resolvedTab !== activeTab) {
        setActiveTab(resolvedTab);
        const group = TAB_TO_NAV_GROUP[resolvedTab];
        setCollapsedNavGroups((prev) => (prev[group] ? { ...prev, [group]: false } : prev));
      }
      if (initialTab === 'suppliers') {
        scrollToSuppliersInSettings();
      }
    }
  }, [open, initialTab, activeTab]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const todayIso = todayIsoDate();

  const { readyAlerts, activeTimers, allMacerations } = useMemo(() => {
    const ready: {
      project: PerfumeProject;
      batch: MacerationBatch;
      status: ReturnType<typeof getMacerationStatus>;
    }[] = [];
    const active: {
      project: PerfumeProject;
      batch: MacerationBatch;
      status: ReturnType<typeof getMacerationStatus>;
    }[] = [];
    const all: {
      project: PerfumeProject;
      batch: MacerationBatch;
      status: ReturnType<typeof getMacerationStatus>;
    }[] = [];

    for (const proj of projects) {
      for (const batch of proj.macerations || []) {
        const status = getMacerationStatus(batch, todayIso);
        all.push({ project: proj, batch, status });
        if (status.isComplete && !batch.acknowledged) {
          ready.push({ project: proj, batch, status });
        } else if (!status.isComplete) {
          active.push({ project: proj, batch, status });
        }
      }
    }

    ready.sort((a, b) => b.status.overdueDays - a.status.overdueDays);
    active.sort((a, b) => a.status.remainingDays - b.status.remainingDays);
    all.sort((a, b) => {
      const aReady = a.status.isComplete && !a.batch.acknowledged ? 0 : !a.status.isComplete ? 1 : 2;
      const bReady = b.status.isComplete && !b.batch.acknowledged ? 0 : !b.status.isComplete ? 1 : 2;
      if (aReady !== bReady) return aReady - bReady;
      if (aReady === 0) return b.status.overdueDays - a.status.overdueDays;
      if (aReady === 1) return a.status.remainingDays - b.status.remainingDays;
      return b.batch.startDate.localeCompare(a.batch.startDate);
    });
    return { readyAlerts: ready, activeTimers: active, allMacerations: all };
  }, [projects, todayIso]);

  const recentNotes = useMemo(() => {
    const entries = projects.flatMap((proj) =>
      proj.journal.map((entry) => ({
        project: proj,
        entry,
      }))
    );
    return entries.sort((a, b) => b.entry.date.localeCompare(a.entry.date));
  }, [projects]);

  const recentProjects = useMemo(
    () => [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [projects]
  );

  const studioMetrics = useMemo(() => {
    const inStockItems = ingredients.filter((i) => i.status === 'in_stock');
    const inStockCount = inStockItems.length;
    const wishlistCount = ingredients.filter((i) => i.status === 'wishlist').length;
    const outOfStockCount = ingredients.filter((i) => isIngredientOutOfStock(i)).length;
    const formulatingProjects = projects.filter(
      (p) => p.status === 'formulating' || p.status === 'idea'
    ).length;
    const maceratingProjects = projects.filter((p) => p.status === 'macerating').length;
    const completedProjects = projects.filter((p) => p.status === 'completed').length;
    const stockValue = inStockItems.reduce((sum, ing) => {
      const rem = getIngredientStockGrams(ing);
      const cpg = getIngredientCostPerGram(ing);
      if (rem !== null && rem > 0 && cpg > 0) {
        return sum + rem * cpg;
      }
      return sum + (ing.priceTotal > 0 ? ing.priceTotal : 0);
    }, 0);
    const plannedBudget = estimates.reduce(
      (s, e) => s + e.requiredQuantity * e.estimatedUnitPrice,
      0
    );
    const actualSpent = purchases.reduce((s, p) => s + p.totalCost, 0);
    const totalSalesRevenue = sales.reduce((s, r) => s + r.totalRevenue, 0);
    const totalBottlesSold = sales.reduce((s, r) => s + r.quantity, 0);
    return {
      inStockCount,
      wishlistCount,
      outOfStockCount,
      formulatingProjects,
      maceratingProjects,
      completedProjects,
      stockValue,
      plannedBudget,
      actualSpent,
      totalSalesRevenue,
      totalBottlesSold,
    };
  }, [ingredients, projects, estimates, purchases, sales]);

  const runningLowIngredients = useMemo(() => {
    const lowThreshold = 15;
    return ingredients
      .filter((ing) => ing.status === 'in_stock')
      .map((ing) => {
        const remaining = getIngredientStockGrams(ing) ?? 0;
        const normalizedTotal = getIngredientTotalGrams(ing);
        const total = normalizedTotal && normalizedTotal > 0 ? normalizedTotal : remaining || 1;
        const ratio = Math.max(0, Math.min(1, remaining / total));
        const isDepleting = remaining <= lowThreshold || ratio <= 0.35;
        return { ing, remaining, total, ratio, isDepleting };
      })
      .filter((item) => item.isDepleting)
      .sort((a, b) => {
        if (a.remaining !== b.remaining) return a.remaining - b.remaining;
        return a.ratio - b.ratio;
      });
  }, [ingredients]);

  if (!open) return null;

  const t = BACKSTAGE_TEXT[language];

  const triggerOpenFilePicker = () => {
    fileInputRef.current?.click();
  };

  const triggerImportFilePicker = () => {
    importInputRef.current?.click();
  };

  const handleOpenMyNotes = () => {
    handleSelectTab('notes');
  };

  const handleCreateQuickTimer = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProj = projects.find((p) => p.id === timerProjectId) || projects[0];
    if (!targetProj) return;
    const defaultLabel =
      timerStage === 'concentrate'
        ? tr(language, {
            ru: 'Мацерация концентрата',
            en: 'Concentrate maturation',
            it: 'Maturazione del concentrato',
            es: 'Maduración del concentrado',
            de: 'Konzentrat-Reifung',
          })
        : tr(language, {
            ru: `Мацерация духов (${targetProj.targetConcentration})`,
            en: `${targetProj.targetConcentration} bottle maceration`,
            it: `Macerazione profumo (${targetProj.targetConcentration})`,
            es: `Maceración de perfume (${targetProj.targetConcentration})`,
            de: `Parfüm-Mazeration (${targetProj.targetConcentration})`,
          });

    onAddMaceration(targetProj.id, {
      id: generateId('mac'),
      stage: timerStage,
      label: timerLabel.trim() || defaultLabel,
      startDate: timerStartDate || todayIsoDate(),
      durationDays: Math.max(1, Math.min(365, Math.round(Number(timerDays) || 14))),
      notes: timerNotes.trim() || undefined,
      acknowledged: false,
    });
    setTimerLabel('');
    setTimerNotes('');
    setShowNewTimer(false);
    setShowMacTabNewTimer(false);
  };

  const totalNotificationsCount = readyAlerts.length + runningLowIngredients.length;

  return (
    <div
      id="backstage-capture-root"
      data-capture-expand="fixed"
      className="print:hidden fixed inset-0 z-50 flex flex-col md:flex-row bg-[#FAF9F8] text-[#252423]"
      role="dialog"
      aria-modal="true"
      aria-label={t.tabHome}
    >
      {/* Left Accent Rail (Microsoft Word Backstage Style — Scrollable + Collapsible Categories) */}
      <aside className="w-full md:w-64 shrink-0 bg-[var(--theme-accent)] text-white flex flex-col max-h-[42vh] md:max-h-none md:h-full overflow-hidden">
        {/* Pinned Top Controls */}
        <div className="shrink-0 px-3.5 pt-3 pb-2.5 border-b border-white/15 space-y-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-white/95 hover:bg-white/15 transition-colors w-full text-left"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/50 shrink-0">
              <ArrowLeft className="h-3.5 w-3.5" />
            </span>
            <span className="truncate">{t.back}</span>
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={isCapturingExport}
              onClick={onPrint}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/25 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 shrink-0" />
              <span>{t.printScreenshotBtn}</span>
            </button>
            <button
              type="button"
              disabled={isCapturingExport}
              onClick={onExportCurrentViewPdf}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/25 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5 shrink-0" />
              <span>{t.saveScreenshotPdfBtn}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenQuickSearch}
            className="flex w-full items-center justify-between gap-2 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/25 whitespace-nowrap text-left"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="h-3.5 w-3.5 shrink-0 opacity-90" />
              <span className="truncate">
                {tr(language, {
                  ru: 'Поиск ингредиентов',
                  en: 'Search Ingredients',
                  it: 'Cerca Ingredienti',
                  es: 'Buscar Ingredientes',
                  de: 'Rohstoffe suchen',
                })}
              </span>
            </span>
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] text-white/90 shrink-0">
              Ctrl+K
            </kbd>
          </button>
          <div className="hidden md:flex items-center justify-between pt-0.5 px-1 text-[11px] text-white/70">
            <span>
              {tr(language, {
                ru: 'Категории меню',
                en: 'Menu categories',
                it: 'Categorie menu',
                es: 'Categorías del menú',
                de: 'Menükategorien',
              })}
            </span>
            <button
              type="button"
              onClick={handleToggleAllNavGroups}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-white/85 hover:bg-white/15 hover:text-white transition-colors whitespace-nowrap"
              title={
                allNavGroupsCollapsed
                  ? tr(language, {
                      ru: 'Развернуть все категории',
                      en: 'Expand all categories',
                      it: 'Espandi tutte le categorie',
                      es: 'Expandir todas las categorías',
                      de: 'Alle Kategorien aufklappen',
                    })
                  : tr(language, {
                      ru: 'Свернуть все категории',
                      en: 'Collapse all categories',
                      it: 'Comprimi tutte le categorie',
                      es: 'Contraer todas las categorías',
                      de: 'Alle Kategorien einklappen',
                    })
              }
            >
              {allNavGroupsCollapsed ? (
                <ChevronsUpDown className="h-3 w-3 shrink-0" />
              ) : (
                <ChevronsDownUp className="h-3 w-3 shrink-0" />
              )}
              <span>
                {allNavGroupsCollapsed
                  ? tr(language, {
                      ru: 'Развернуть',
                      en: 'Expand',
                      it: 'Espandi',
                      es: 'Expandir',
                      de: 'Alle auf',
                    })
                  : tr(language, {
                      ru: 'Свернуть',
                      en: 'Collapse',
                      it: 'Comprimi',
                      es: 'Contraer',
                      de: 'Alle zu',
                    })}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Category Navigation */}
        <nav
          aria-label={tr(language, {
            ru: 'Навигация мастерской',
            en: 'Studio navigation',
            it: 'Navigazione studio',
            es: 'Navegación del taller',
            de: 'Atelier-Navigation',
          })}
          className="backstage-nav-scroll flex-1 min-h-0 overflow-y-auto overflow-x-auto md:overflow-x-hidden overscroll-contain p-2 flex md:flex-col gap-1"
        >
          {(() => {
            const navBtnClass = (tab: BackstageTab) =>
              `flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap text-left shrink-0 md:shrink md:w-full ${
                activeTab === tab
                  ? 'bg-white/22 text-white font-semibold'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`;

            const renderGroupHeader = (
              groupKey: NavGroupKey,
              label: string,
              itemCount: number,
              isFirst = false,
              alertCount = 0
            ) => {
              const isCollapsed = collapsedNavGroups[groupKey];
              const hasActiveTab = TAB_TO_NAV_GROUP[activeTab] === groupKey;
              return (
                <button
                  type="button"
                  onClick={() => toggleNavGroup(groupKey)}
                  aria-expanded={!isCollapsed}
                  className={`hidden md:flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors select-none ${
                    isFirst ? '' : 'mt-1.5 pt-2 border-t border-white/12 rounded-t-none'
                  } ${
                    isCollapsed && hasActiveTab
                      ? 'text-white bg-white/10'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0 truncate">
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" />
                    )}
                    <span className="truncate">{label}</span>
                  </span>
                  {isCollapsed && (
                    <span className="font-mono text-[10.5px] tabular-nums text-white/75 shrink-0">
                      {alertCount > 0 ? `${alertCount} · ${itemCount}` : itemCount}
                    </span>
                  )}
                </button>
              );
            };

            const groupItemsClass = (groupKey: NavGroupKey) =>
              collapsedNavGroups[groupKey]
                ? 'flex md:hidden gap-1 shrink-0'
                : 'flex md:flex-col gap-1 shrink-0 md:shrink';

            return (
              <>
                {/* Group 1: Studio */}
                {renderGroupHeader(
                  'studio',
                  tr(language, {
                    ru: 'Мастерская',
                    en: 'Studio',
                    it: 'Studio',
                    es: 'Taller',
                    de: 'Atelier',
                  }),
                  4,
                  true,
                  totalNotificationsCount
                )}
                <div className={groupItemsClass('studio')}>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('home')}
                    className={navBtnClass('home')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Home className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">{t.tabHome}</span>
                    </span>
                    {totalNotificationsCount > 0 && (
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-white shrink-0">
                        {totalNotificationsCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTab('ingredients')}
                    className={navBtnClass('ingredients')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FlaskConical className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">{t.qaIngredients}</span>
                    </span>
                    {counts.ingredients > 0 && (
                      <span className="font-mono text-[11px] tabular-nums text-white/70 shrink-0">
                        {counts.ingredients}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTab('macerations')}
                    className={navBtnClass('macerations')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Clock className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">
                        {tr(language, {
                          ru: 'Мацерации',
                          en: 'Macerations',
                          it: 'Macerazioni',
                          es: 'Maceraciones',
                          de: 'Mazerationen',
                        })}
                      </span>
                    </span>
                    {allMacerations.length > 0 && (
                      <span
                        className={`font-mono text-[11px] tabular-nums shrink-0 ${
                          readyAlerts.length > 0
                            ? 'font-semibold text-[#A7F3D0]'
                            : 'text-white/70'
                        }`}
                      >
                        {allMacerations.length}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTab('notes')}
                    className={navBtnClass('notes')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <NotebookPen className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">
                        {tr(language, {
                          ru: 'Все записи',
                          en: 'All Notes',
                          it: 'Tutte le note',
                          es: 'Todas las notas',
                          de: 'Alle Notizen',
                        })}
                      </span>
                    </span>
                    {recentNotes.length > 0 && (
                      <span className="font-mono text-[11px] tabular-nums text-white/70 shrink-0">
                        {recentNotes.length}
                      </span>
                    )}
                  </button>
                </div>

                {/* Group 2: Knowledge & Formulas */}
                {renderGroupHeader(
                  'knowledge',
                  tr(language, {
                    ru: 'База и рецепты',
                    en: 'Knowledge & Formulas',
                    it: 'Archivio e Formule',
                    es: 'Base y Fórmulas',
                    de: 'Wissen & Formeln',
                  }),
                  4
                )}
                <div className={groupItemsClass('knowledge')}>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('library')}
                    className={navBtnClass('library')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">{t.tabLibrary}</span>
                    </span>
                    {library.length > 0 && (
                      <span className="font-mono text-[11px] tabular-nums text-white/70 shrink-0">
                        {library.length}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTab('formulas')}
                    className={navBtnClass('formulas')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <BookMarked className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">
                        {tr(language, {
                          ru: 'Готовые формулы',
                          en: 'Starter Formulas',
                          it: 'Formule Pronte',
                          es: 'Fórmulas Listas',
                          de: 'Fertige Formeln',
                        })}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-white/70 shrink-0">
                      {STARTER_FORMULAS.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTab('ingredient_map')}
                    className={navBtnClass('ingredient_map')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Network className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">
                        {tr(language, {
                          ru: 'Карта ингредиентов',
                          en: 'Ingredient Map',
                          it: 'Mappa Ingredienti',
                          es: 'Mapa Ingredientes',
                          de: 'Rohstoff-Karte',
                        })}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTab('literature')}
                    className={navBtnClass('literature')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <GraduationCap className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">
                        {tr(language, {
                          ru: 'Литература',
                          en: 'Literature',
                          it: 'Letteratura',
                          es: 'Literatura',
                          de: 'Literatur',
                        })}
                      </span>
                    </span>
                  </button>
                </div>

                {/* Group 3: Tools & Analytics */}
                {renderGroupHeader(
                  'tools',
                  tr(language, {
                    ru: 'Инструменты и учёт',
                    en: 'Tools & Accounting',
                    it: 'Strumenti e Conti',
                    es: 'Herramientas y Costos',
                    de: 'Werkzeuge & Kosten',
                  }),
                  4
                )}
                <div className={groupItemsClass('tools')}>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('dilution')}
                    className={navBtnClass('dilution')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Beaker className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">
                        {tr(language, {
                          ru: 'Калькулятор разбавления',
                          en: 'Dilution Calculator',
                          it: 'Calcolatore Diluizione',
                          es: 'Calculadora de Dilución',
                          de: 'Verdünnungsrechner',
                        })}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTab('budget')}
                    className={navBtnClass('budget')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Calculator className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">{t.qaBudget}</span>
                    </span>
                    {counts.estimates > 0 && (
                      <span className="font-mono text-[11px] tabular-nums text-white/70 shrink-0">
                        {counts.estimates}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTab('statistics')}
                    className={navBtnClass('statistics')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <BarChart3 className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">{t.tabStatistics}</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTab('sales')}
                    className={navBtnClass('sales')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <TrendingUp className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">{t.tabSales}</span>
                    </span>
                  </button>
                </div>

                {/* Group 4: File & System */}
                {renderGroupHeader(
                  'system',
                  tr(language, {
                    ru: 'Данные и система',
                    en: 'Data & System',
                    it: 'Dati e Sistema',
                    es: 'Datos y Sistema',
                    de: 'Daten & System',
                  }),
                  3
                )}
                <div className={groupItemsClass('system')}>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('manage')}
                    className={navBtnClass('manage')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FolderOpen className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">{t.tabManage}</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTab('backup')}
                    className={navBtnClass('backup')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <DatabaseBackup className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">{t.tabBackup}</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTab('settings')}
                    className={navBtnClass('settings')}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Settings className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">{t.tabSettings}</span>
                    </span>
                  </button>
                </div>

                {onOpenScenars && (
                  <button
                    type="button"
                    onClick={onOpenScenars}
                    className="md:hidden shrink-0 inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/12 hover:bg-white/22 px-2.5 py-1.5 text-xs font-medium text-white transition-colors"
                  >
                    <Feather className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span>Сценариум</span>
                    <ArrowLeftRight className="h-3 w-3 shrink-0 opacity-80" />
                  </button>
                )}
              </>
            );
          })()}
        </nav>

        {/* Pinned Workspace Switcher & Studio Footer */}
        <div className="hidden md:flex shrink-0 flex-col border-t border-white/15">
          {onOpenScenars && (
            <div className="px-2.5 pt-2 pb-1.5">
              <button
                type="button"
                onClick={onOpenScenars}
                title={tr(language, {
                  ru: 'Переключиться в проект «Сценариум»',
                  en: 'Switch to Scenarium screenplay studio',
                  it: 'Passa a Scenarium',
                  es: 'Cambiar a Scenarium',
                  de: 'Zu Scenarium wechseln',
                })}
                className="w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium bg-white/12 hover:bg-white/22 text-white transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Feather className="h-3.5 w-3.5 shrink-0 opacity-90" />
                  <span className="truncate">Сценариум</span>
                </span>
                <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
              </button>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 px-4 py-2 border-t border-white/10 text-[11px] text-white/75">
            <span className="font-medium text-white/95 truncate">{studioName?.trim() || t.brand}</span>
            <span className="font-mono tabular-nums shrink-0">
              {counts.projects} · {counts.ingredients} · {counts.purchases}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Backstage Workspace */}
      <div data-capture-scroll="true" className="flex-1 min-w-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 lg:px-7">
        <div className="w-full max-w-none space-y-4">
          {/* TAB 0: HOME DASHBOARD (High-Density Studio Cockpit) */}
          {activeTab === 'home' && (() => {
            const hasLeftCol =
              homeSections.showRecentProjects || homeSections.showMacerationNotifications;
            const hasRightCol =
              homeSections.showLowStockIngredients || homeSections.showRecentNotes;
            const allHidden =
              !homeSections.showMacerationNotifications &&
              !homeSections.showLowStockIngredients &&
              !homeSections.showQuickAccess &&
              !homeSections.showRecentProjects &&
              !homeSections.showRecentNotes;

            return (
              <>
                {/* Compact Single-Row Header */}
                <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between border-b border-[#E1DFDD] pb-3">
                  <div className="min-w-0">
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#181917] truncate">
                      {studioName?.trim() ? `${studioName.trim()} — ${t.homeTitle}` : t.homeTitle}
                    </h1>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#605E5C] tabular-nums">
                      <span className="font-mono">{todayIso}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.qaProjects}: <strong className="font-mono text-[#181917]">{projects.length}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.qaIngredients}:{' '}
                        <strong className="font-mono text-[#181917]">{studioMetrics.inStockCount}</strong>{' '}
                        {t.inStockShort}
                      </span>
                      {readyAlerts.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#15803D]">
                            {tr(language, {
                              ru: `Готово к пробе: ${readyAlerts.length}`,
                              en: `Ready to test: ${readyAlerts.length}`,
                              it: `Pronte al test: ${readyAlerts.length}`,
                              es: `Listas para probar: ${readyAlerts.length}`,
                              de: `Testbereit: ${readyAlerts.length}`,
                            })}
                          </span>
                        </>
                      )}
                      {runningLowIngredients.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#B45309]">
                            {tr(language, {
                              ru: `Заканчивается сырья: ${runningLowIngredients.length}`,
                              en: `Low stock: ${runningLowIngredients.length}`,
                              it: `Scorta bassa: ${runningLowIngredients.length}`,
                              es: `Stock bajo: ${runningLowIngredients.length}`,
                              de: `Knapp: ${runningLowIngredients.length}`,
                            })}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {selectedProject && (
                      <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] whitespace-nowrap shrink-0"
                      >
                        <ArrowRight className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                        <span>
                          {t.returnToProject} ({selectedProject.code})
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={triggerOpenFilePicker}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] whitespace-nowrap shrink-0"
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                      <span>{t.openJson}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('settings')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#605E5C] hover:text-[#181917] hover:bg-[#F3F2F1] whitespace-nowrap shrink-0"
                      title={t.homeSectionsConfigureBtn}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{t.homeSectionsConfigureBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCreateProject();
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap shrink-0"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" />
                      <span>{t.newProject}</span>
                    </button>
                  </div>
                </div>

                {allHidden && (
                  <div className="rounded-lg border border-dashed border-[#D2D0CE] bg-white p-6 text-center space-y-2.5">
                    <div className="text-sm font-semibold text-[#181917]">
                      {t.homeSectionsEmptyTitle}
                    </div>
                    <p className="text-xs text-[#605E5C] max-w-md mx-auto">
                      {t.homeSectionsEmptyDesc}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('settings')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      <span>{t.homeSectionsConfigureBtn}</span>
                    </button>
                  </div>
                )}

                {/* Dense 4-Column Studio KPI & Quick-Access Strip */}
                {homeSections.showQuickAccess && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenProjectsOverview();
                        onClose();
                      }}
                      className="group rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-3 text-left transition-colors hover:border-[var(--theme-accent)]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#605E5C]">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <FolderKanban className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                          <span className="truncate">{t.qaProjects}</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#797775] group-hover:text-[var(--theme-accent)] shrink-0" />
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2">
                        <span className="font-mono text-2xl font-bold text-[#181917] tabular-nums">
                          {projects.length}
                        </span>
                        <span className="text-[11px] font-medium text-[#605E5C] tabular-nums truncate">
                          {studioMetrics.formulatingProjects}{' '}
                          {tr(language, { ru: 'в работе', en: 'active', it: 'attivi', es: 'activos', de: 'aktiv' })}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#605E5C] tabular-nums truncate">
                        <span>
                          {studioMetrics.maceratingProjects} {t.maceratingShort}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {studioMetrics.completedProjects}{' '}
                          {tr(language, { ru: 'заверш.', en: 'done', it: 'finiti', es: 'listos', de: 'fertig' })}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectTab('ingredients')}
                      className="group rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-3 text-left transition-colors hover:border-[var(--theme-accent)]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#605E5C]">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <FlaskConical className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                          <span className="truncate">{t.qaIngredients}</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#797775] group-hover:text-[var(--theme-accent)] shrink-0" />
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2">
                        <span className="font-mono text-2xl font-bold text-[#181917] tabular-nums">
                          {studioMetrics.inStockCount}
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#181917] tabular-nums truncate">
                          {formatCurrencyRub(studioMetrics.stockValue, language, currency)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#605E5C] tabular-nums truncate">
                        <span className={runningLowIngredients.length > 0 ? 'font-medium text-[#B45309]' : ''}>
                          {runningLowIngredients.length}{' '}
                          {tr(language, { ru: 'мало', en: 'low', it: 'bassi', es: 'bajos', de: 'knapp' })}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {studioMetrics.wishlistCount} {t.wishlistShort}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {ingredients.length}{' '}
                          {tr(language, { ru: 'всего', en: 'total', it: 'tot.', es: 'total', de: 'ges.' })}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectTab('macerations')}
                      className="group rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-3 text-left transition-colors hover:border-[var(--theme-accent)]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#605E5C]">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <Clock className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                          <span className="truncate">
                            {tr(language, {
                              ru: 'Мацерация и пробы',
                              en: 'Maceration & Trials',
                              it: 'Macerazione e Prove',
                              es: 'Maceración y Pruebas',
                              de: 'Reifung & Proben',
                            })}
                          </span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#797775] group-hover:text-[var(--theme-accent)] shrink-0" />
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2">
                        <span className="font-mono text-2xl font-bold text-[#181917] tabular-nums">
                          {activeTimers.length + readyAlerts.length}
                        </span>
                        <span
                          className={`text-[11px] font-semibold tabular-nums truncate ${
                            readyAlerts.length > 0 ? 'text-[#15803D]' : 'text-[#605E5C]'
                          }`}
                        >
                          {readyAlerts.length > 0
                            ? tr(language, {
                                ru: `${readyAlerts.length} готово`,
                                en: `${readyAlerts.length} ready`,
                                it: `${readyAlerts.length} pronte`,
                                es: `${readyAlerts.length} listas`,
                                de: `${readyAlerts.length} bereit`,
                              })
                            : activeTimers[0]
                              ? t.daysLeftShort.replace('{n}', String(activeTimers[0].status.remainingDays))
                              : tr(language, { ru: 'нет активных', en: 'none active', it: 'nessun attivo', es: 'sin activos', de: 'keine aktiv' })}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#605E5C] tabular-nums truncate">
                        <span>
                          {activeTimers.length}{' '}
                          {tr(language, { ru: 'таймеров', en: 'timers', it: 'timer', es: 'timers', de: 'Timer' })}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {recentNotes.length}{' '}
                          {tr(language, { ru: 'записей проб', en: 'trial logs', it: 'prove', es: 'notas', de: 'Proben' })}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectTab('budget')}
                      className="group rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-3 text-left transition-colors hover:border-[var(--theme-accent)]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#605E5C]">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <Calculator className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                          <span className="truncate">
                            {tr(language, {
                              ru: 'Финансы и продажи',
                              en: 'Budget & Sales',
                              it: 'Finanze e Vendite',
                              es: 'Finanzas y Ventas',
                              de: 'Budget & Verkauf',
                            })}
                          </span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#797775] group-hover:text-[var(--theme-accent)] shrink-0" />
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2">
                        <span className="font-mono text-xl font-bold text-[#181917] tabular-nums truncate">
                          {formatCurrencyRub(studioMetrics.actualSpent, language, currency)}
                        </span>
                        <span className="text-[11px] text-[#605E5C] shrink-0">{t.actualShort}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#605E5C] tabular-nums truncate">
                        <span>
                          {tr(language, { ru: 'Смета', en: 'Plan', it: 'Piano', es: 'Plan', de: 'Plan' })}{' '}
                          {formatCurrencyRub(studioMetrics.plannedBudget, language, currency)}
                        </span>
                        {studioMetrics.totalSalesRevenue > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#15803D]">
                              +{formatCurrencyRub(studioMetrics.totalSalesRevenue, language, currency)} (
                              {studioMetrics.totalBottlesSold})
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                  </div>
                )}

                {/* Main 2-Column Studio Cockpit Grid */}
                {(hasLeftCol || hasRightCol) && (
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                    {/* LEFT PRIMARY COLUMN: Projects + Maceration */}
                    {hasLeftCol && (
                      <div
                        className={`space-y-4 ${
                          hasRightCol ? 'xl:col-span-7 2xl:col-span-8' : 'xl:col-span-12'
                        }`}
                      >
                        {/* Recent Projects (Dense Informative Table List) */}
                        {homeSections.showRecentProjects && (
                          <section className="rounded-lg border border-[#E1DFDD] bg-white overflow-hidden">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDEBE9] bg-[#FAF9F8] px-4 py-2.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <FolderKanban className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                                <h2 className="text-sm font-semibold text-[#181917] truncate">
                                  {t.recentProjectsTitle}
                                </h2>
                                <span className="font-mono text-xs text-[#605E5C] tabular-nums">
                                  ({projects.length})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenProjectsOverview();
                                  onClose();
                                }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-accent)] hover:underline whitespace-nowrap shrink-0"
                              >
                                <span>{t.allProjectsLink}</span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>

                            {recentProjects.length === 0 ? (
                              <div className="px-4 py-6 text-center text-xs text-[#797775]">
                                {t.noProjectsYet}
                              </div>
                            ) : (
                              <div className="divide-y divide-[#EDEBE9]">
                                {recentProjects.slice(0, 7).map((proj) => {
                                  const summary = calculateFormulaSummary(proj.components);
                                  const readiness = calculateFormulaReadiness(proj.components, language);
                                  const previewNotes = [
                                    ...proj.olfactoryMap.topNotes.slice(0, 2).map((n) => n.name),
                                    ...proj.olfactoryMap.heartNotes.slice(0, 2).map((n) => n.name),
                                    ...proj.olfactoryMap.baseNotes.slice(0, 1).map((n) => n.name),
                                  ];
                                  return (
                                    <div
                                      key={proj.id}
                                      onClick={() => {
                                        onOpenProject(proj.id, 'formula');
                                        onClose();
                                      }}
                                      role="button"
                                      tabIndex={0}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          onOpenProject(proj.id, 'formula');
                                          onClose();
                                        }
                                      }}
                                      className="group flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between px-4 py-2.5 hover:bg-[#FAF9F8] transition-colors cursor-pointer"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2 min-w-0">
                                          <span className="font-mono text-xs font-semibold text-[var(--theme-accent)] shrink-0">
                                            {proj.code}
                                          </span>
                                          <span className="truncate text-sm font-semibold text-[#181917] group-hover:text-[var(--theme-accent)] transition-colors">
                                            {proj.title}
                                          </span>
                                          <span className="hidden sm:inline text-[11px] text-[#605E5C] shrink-0">
                                            · {getProjectStatusLabel(proj.status, language)}
                                          </span>
                                        </div>
                                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#605E5C] tabular-nums">
                                          <span className="sm:hidden">
                                            {getProjectStatusLabel(proj.status, language)}
                                          </span>
                                          <span className="font-mono">
                                            {proj.targetConcentration} ({formatPercent(summary.pureConcentrationPercent, 1)})
                                          </span>
                                          <span aria-hidden="true">·</span>
                                          <span className="font-mono">
                                            {proj.targetBottleMl}{' '}
                                            {tr(language, { ru: 'мл', en: 'ml', it: 'ml', es: 'ml', de: 'ml' })}
                                          </span>
                                          <span aria-hidden="true">·</span>
                                          <span className="font-mono">
                                            {proj.components.length} {t.componentsShort}
                                          </span>
                                          <span aria-hidden="true">·</span>
                                          <span className="font-mono text-[#181917] font-medium">
                                            {formatCurrencyRub(summary.totalFormulaCost, language, currency)}
                                          </span>
                                          {previewNotes.length > 0 && (
                                            <>
                                              <span className="hidden lg:inline" aria-hidden="true">
                                                ·
                                              </span>
                                              <span className="hidden lg:inline truncate max-w-[220px] text-[#797775]">
                                                {previewNotes.join(', ')}
                                              </span>
                                            </>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                        {/* Compact Formula Readiness Bar */}
                                        <div
                                          className="flex items-center gap-2"
                                          title={`${readiness.stageLabel} (${readiness.percent}%)`}
                                        >
                                          <div className="w-16 h-1.5 rounded-full bg-[#EAE8E6] overflow-hidden">
                                            <div
                                              className={`h-full rounded-full ${
                                                readiness.isComplete
                                                  ? 'bg-[#107C41]'
                                                  : 'bg-[var(--theme-accent)]'
                                              }`}
                                              style={{
                                                width: `${Math.max(readiness.percent > 0 ? 6 : 0, readiness.percent)}%`,
                                              }}
                                            />
                                          </div>
                                          <span
                                            className={`font-mono text-[11px] font-semibold tabular-nums w-8 text-right ${
                                              readiness.isComplete
                                                ? 'text-[#107C41]'
                                                : 'text-[#605E5C]'
                                            }`}
                                          >
                                            {readiness.percent}%
                                          </span>
                                        </div>

                                        <span className="font-mono text-[11px] text-[#797775] tabular-nums hidden sm:inline">
                                          {proj.updatedAt}
                                        </span>

                                        <div
                                          className="flex items-center gap-1"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <button
                                            type="button"
                                            onClick={() => {
                                              onOpenProject(proj.id, 'ingredients');
                                              onClose();
                                            }}
                                            className="rounded border border-[#E1DFDD] bg-white px-2 py-0.5 text-[11px] font-medium text-[#323130] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] whitespace-nowrap"
                                            title={tr(language, {
                                              ru: 'Открыть состав формулы',
                                              en: 'Open formula composition',
                                              it: 'Apri composizione formula',
                                              es: 'Abrir composición',
                                              de: 'Formel öffnen',
                                            })}
                                          >
                                            {tr(language, {
                                              ru: 'Формула',
                                              en: 'Formula',
                                              it: 'Formula',
                                              es: 'Fórmula',
                                              de: 'Formel',
                                            })}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              onOpenProject(proj.id, 'journal');
                                              onClose();
                                            }}
                                            className="rounded border border-[#E1DFDD] bg-white px-2 py-0.5 text-[11px] font-medium text-[#605E5C] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] whitespace-nowrap"
                                            title={tr(language, {
                                              ru: 'Открыть журнал проб',
                                              en: 'Open trial journal',
                                              it: 'Apri diario prove',
                                              es: 'Abrir diario',
                                              de: 'Probenjournal öffnen',
                                            })}
                                          >
                                            {tr(language, {
                                              ru: 'Журнал',
                                              en: 'Journal',
                                              it: 'Diario',
                                              es: 'Diario',
                                              de: 'Journal',
                                            })}
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </section>
                        )}

                        {/* Maceration Alerts & Active Timers (No duplicated low-stock block!) */}
                        {homeSections.showMacerationNotifications && (
                          <section className="rounded-lg border border-[#E1DFDD] bg-white overflow-hidden">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDEBE9] bg-[#FAF9F8] px-4 py-2.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <BellRing
                                  className={`h-4 w-4 shrink-0 ${
                                    readyAlerts.length > 0
                                      ? 'text-[#15803D]'
                                      : 'text-[var(--theme-accent)]'
                                  }`}
                                />
                                <h2 className="text-sm font-semibold text-[#181917] truncate">
                                  {tr(language, {
                                    ru: 'Мацерация и таймеры',
                                    en: 'Maceration & Timers',
                                    it: 'Macerazione e Timer',
                                    es: 'Maceración y Temporizadores',
                                    de: 'Mazeration & Timer',
                                  })}
                                </h2>
                                <span className="text-xs text-[#605E5C] tabular-nums whitespace-nowrap">
                                  · {readyAlerts.length}{' '}
                                  {tr(language, { ru: 'готово', en: 'ready', it: 'pronte', es: 'listas', de: 'bereit' })}{' '}
                                  · {activeTimers.length}{' '}
                                  {tr(language, { ru: 'активно', en: 'active', it: 'attivi', es: 'activos', de: 'aktiv' })}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {projects.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setShowNewTimer((v) => !v)}
                                    className="inline-flex items-center gap-1 rounded-md border border-[#E1DFDD] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] whitespace-nowrap"
                                  >
                                    <Plus className="h-3 w-3 text-[var(--theme-accent)]" />
                                    <span>{t.addTimerBtn}</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleSelectTab('macerations')}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-accent)] hover:underline whitespace-nowrap"
                                >
                                  <span>
                                    {tr(language, {
                                      ru: 'Все мацерации',
                                      en: 'All timers',
                                      it: 'Tutte',
                                      es: 'Todas',
                                      de: 'Alle Timer',
                                    })}
                                  </span>
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            {/* Inline Collapsible Quick Timer Form */}
                            {showNewTimer && projects.length > 0 && (
                              <form
                                onSubmit={handleCreateQuickTimer}
                                className="border-b border-[#EDEBE9] bg-[#FAF9F8] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end"
                              >
                                <div className="lg:col-span-3">
                                  <label className="block text-[11px] text-[#605E5C] mb-1">
                                    {t.timerProjectLabel}
                                  </label>
                                  <UnifiedSelect
                                    value={timerProjectId}
                                    onChange={(e) => setTimerProjectId(e.target.value)}
                                    className="w-full rounded-md border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                                  >
                                    {projects.map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.code} · {p.title}
                                      </option>
                                    ))}
                                  </UnifiedSelect>
                                </div>
                                <div className="lg:col-span-2">
                                  <label className="block text-[11px] text-[#605E5C] mb-1">
                                    {t.timerStageLabel}
                                  </label>
                                  <UnifiedSelect
                                    value={timerStage}
                                    onChange={(e) => setTimerStage(e.target.value as MacerationStage)}
                                    className="w-full rounded-md border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                                  >
                                    <option value="concentrate">{t.stageConcentrate}</option>
                                    <option value="perfume">{t.stagePerfume}</option>
                                  </UnifiedSelect>
                                </div>
                                <div className="lg:col-span-3">
                                  <label className="block text-[11px] text-[#605E5C] mb-1">
                                    {t.timerNameLabel}
                                  </label>
                                  <input
                                    type="text"
                                    value={timerLabel}
                                    onChange={(e) => setTimerLabel(e.target.value)}
                                    placeholder={
                                      timerStage === 'concentrate'
                                        ? tr(language, {
                                            ru: 'Напр.: Концентрат №1',
                                            en: 'e.g., Neat base #1',
                                            it: 'Es.: Base pura n. 1',
                                            es: 'Ej.: Base pura n.º 1',
                                            de: 'Z. B.: Konzentrat Nr. 1',
                                          })
                                        : tr(language, {
                                            ru: 'Напр.: Духи 30 мл',
                                            en: 'e.g., EDP bottle 30 ml',
                                            it: 'Es.: Flacone EDP 30 ml',
                                            es: 'Ej.: Frasco EDP 30 ml',
                                            de: 'Z. B.: EDP Flakon 30 ml',
                                          })
                                    }
                                    className="w-full rounded-md border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                                  />
                                </div>
                                <div className="lg:col-span-2">
                                  <label className="block text-[11px] text-[#605E5C] mb-1">
                                    {t.timerStartLabel}
                                  </label>
                                  <input
                                    type="date"
                                    value={timerStartDate}
                                    onChange={(e) => setTimerStartDate(e.target.value)}
                                    className="w-full rounded-md border border-[#E1DFDD] bg-white px-2 py-1.5 font-mono text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                                  />
                                </div>
                                <div className="lg:col-span-2 flex items-end gap-1.5">
                                  <div className="w-16">
                                    <label className="block text-[11px] text-[#605E5C] mb-1">
                                      {t.timerDaysLabel}
                                    </label>
                                    <input
                                      type="number"
                                      min={1}
                                      max={365}
                                      value={timerDays}
                                      onChange={(e) => setTimerDays(e.target.value)}
                                      className="w-full rounded-md border border-[#E1DFDD] bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                                    />
                                  </div>
                                  <button
                                    type="submit"
                                    className="flex-1 rounded-md bg-[var(--theme-accent)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
                                  >
                                    {tr(language, { ru: 'Старт', en: 'Start', it: 'Avvia', es: 'Iniciar', de: 'Start' })}
                                  </button>
                                </div>
                              </form>
                            )}

                            {/* Ready-to-Test Maceration Alerts */}
                            {readyAlerts.length > 0 && (
                              <div className="divide-y divide-[#A7F3D0]/60 border-b border-[#EDEBE9]">
                                {readyAlerts.map(({ project: proj, batch, status }) => {
                                  const stageLabel =
                                    batch.stage === 'concentrate' ? t.stageConcentrate : t.stagePerfume;
                                  const whenText =
                                    status.overdueDays === 0
                                      ? t.readyToday
                                      : t.readyDaysAgo.replace('{n}', String(status.overdueDays));
                                  return (
                                    <div
                                      key={`${proj.id}-${batch.id}`}
                                      className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between bg-[#ECFDF5] px-4 py-2.5"
                                    >
                                      <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#15803D]">
                                          <span>{stageLabel}</span>
                                          <span aria-hidden="true">·</span>
                                          <span>{whenText}</span>
                                          <span aria-hidden="true">·</span>
                                          <span className="font-mono tabular-nums">
                                            {batch.startDate} → {status.endDate} ({status.totalDays}{' '}
                                            {tr(language, { ru: 'дн.', en: 'd', it: 'g', es: 'd', de: 'T.' })})
                                          </span>
                                        </div>
                                        <div className="mt-0.5 text-xs font-semibold text-[#181917] truncate">
                                          <span className="font-mono text-[var(--theme-accent)] mr-1.5">
                                            {proj.code}
                                          </span>
                                          <span>{proj.title}</span>
                                          <span className="font-normal text-[#605E5C]"> — {batch.label}</span>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onOpenProject(proj.id, 'journal');
                                            onClose();
                                          }}
                                          className="inline-flex items-center gap-1 rounded-md bg-[var(--theme-accent)] px-2.5 py-1 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
                                        >
                                          <NotebookPen className="h-3 w-3" />
                                          <span>{t.logTrialBtn}</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => onAcknowledgeMaceration(proj.id, batch.id)}
                                          className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] whitespace-nowrap"
                                        >
                                          <Check className="h-3 w-3 text-[#15803D]" />
                                          <span>{t.markCheckedBtn}</span>
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Active In-Progress Timers (Single-Column Vertical List) */}
                            {activeTimers.length > 0 ? (
                              <div className="flex flex-col divide-y divide-[#EDEBE9]">
                                {activeTimers.slice(0, 6).map(({ project: proj, batch, status }) => {
                                  const stageLabel =
                                    batch.stage === 'concentrate' ? t.stageConcentrate : t.stagePerfume;
                                  return (
                                    <div
                                      key={`${proj.id}-${batch.id}`}
                                      className="bg-white px-3.5 py-2.5 space-y-1.5"
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-1.5 text-[11px] text-[#605E5C] tabular-nums">
                                            <span className="font-semibold text-[var(--theme-accent)]">
                                              {stageLabel}
                                            </span>
                                            <span aria-hidden="true">·</span>
                                            <span className="font-mono">{proj.code}</span>
                                            <span aria-hidden="true">·</span>
                                            <span className="font-mono">{status.endDate}</span>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              onOpenProject(proj.id, 'maceration');
                                              onClose();
                                            }}
                                            className="mt-0.5 block truncate text-left text-xs font-semibold text-[#181917] hover:text-[var(--theme-accent)]"
                                          >
                                            {proj.title} — {batch.label}
                                          </button>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => onDeleteMaceration(proj.id, batch.id)}
                                          className="rounded p-1 text-[#797775] hover:bg-[#FEF2F2] hover:text-[#B91C1C] shrink-0"
                                          aria-label={tr(language, {
                                            ru: 'Удалить таймер',
                                            en: 'Delete timer',
                                            it: 'Elimina timer',
                                            es: 'Eliminar temporizador',
                                            de: 'Timer löschen',
                                          })}
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      </div>
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-[#605E5C]">
                                          <span>
                                            {t.daysLeftShort.replace('{n}', String(status.remainingDays))}
                                          </span>
                                          <span>
                                            {status.elapsedDays}/{status.totalDays}{' '}
                                            {tr(language, { ru: 'дн.', en: 'd', it: 'g', es: 'd', de: 'T.' })}
                                          </span>
                                        </div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAE8E6]">
                                          <div
                                            style={{ width: `${Math.max(4, status.progressPercent)}%` }}
                                            className="h-full rounded-full bg-[var(--theme-accent)]"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : readyAlerts.length === 0 ? (
                              <div className="flex items-center justify-between gap-2 px-4 py-3 text-xs text-[#605E5C]">
                                <span className="inline-flex items-center gap-2">
                                  <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" />
                                  <span>{t.noReadyMacerations}</span>
                                </span>
                              </div>
                            ) : null}
                          </section>
                        )}
                      </div>
                    )}

                    {/* RIGHT RAIL COLUMN: Low Stock + Recent Notes */}
                    {hasRightCol && (
                      <div
                        className={`space-y-4 ${
                          hasLeftCol ? 'xl:col-span-5 2xl:col-span-4' : 'xl:col-span-12'
                        }`}
                      >
                        {/* Ingredients Running Low (Single Authoritative Compact List) */}
                        {homeSections.showLowStockIngredients && (
                          <section className="rounded-lg border border-[#E1DFDD] bg-white overflow-hidden">
                            <div className="flex items-center justify-between gap-2 border-b border-[#EDEBE9] bg-[#FAF9F8] px-4 py-2.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <FlaskConical
                                  className={`h-4 w-4 shrink-0 ${
                                    runningLowIngredients.length > 0
                                      ? 'text-[#B45309]'
                                      : 'text-[#15803D]'
                                  }`}
                                />
                                <h2 className="text-sm font-semibold text-[#181917] truncate">
                                  {t.lowStockTitle}
                                </h2>
                                {runningLowIngredients.length > 0 && (
                                  <span className="font-mono text-xs font-semibold text-[#B45309] tabular-nums shrink-0">
                                    ({runningLowIngredients.length})
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (runningLowIngredients.length > 0) {
                                    onOpenCriticalStock();
                                  } else {
                                    handleSelectTab('ingredients');
                                  }
                                }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-accent)] hover:underline whitespace-nowrap shrink-0"
                              >
                                <span>{t.allCriticalLink}</span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>

                            {runningLowIngredients.length === 0 ? (
                              <div className="flex items-center gap-2 px-4 py-3 text-xs text-[#605E5C]">
                                <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" />
                                <span>{t.lowStockEmpty}</span>
                              </div>
                            ) : (
                              <>
                                <div className="divide-y divide-[#EDEBE9]">
                                  {runningLowIngredients.slice(0, 7).map(({ ing, remaining, total, ratio }) => {
                                    const unitLabel = formatUnit(ing.unit === 'кг' ? 'г' : ing.unit, language);
                                    const pct = Math.round(ratio * 100);
                                    const isCrit = remaining <= criticalStockGrams;
                                    const safeUrl = toSafeHttpUrl(ing.purchaseUrl);
                                    return (
                                      <div
                                        key={ing.id}
                                        className="flex items-center justify-between gap-3 px-3.5 py-2 hover:bg-[#FAF9F8] transition-colors"
                                      >
                                        <div className="min-w-0 flex-1">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              onOpenCriticalStock(ing);
                                              handleSelectTab('ingredients');
                                            }}
                                            className="block w-full truncate text-left text-xs font-semibold text-[#181917] hover:text-[var(--theme-accent)]"
                                          >
                                            {ing.name}
                                          </button>
                                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#605E5C] truncate">
                                            <span className="truncate">
                                              {ing.supplier || t.openInCatalogBtn}
                                            </span>
                                            {safeUrl && (
                                              <a
                                                href={safeUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-[#605E5C] hover:text-[var(--theme-accent)] shrink-0"
                                                title={ing.purchaseUrl}
                                              >
                                                <ExternalLink className="h-3 w-3" />
                                              </a>
                                            )}
                                          </div>
                                        </div>

                                        <div className="flex flex-col items-end gap-1 shrink-0 w-24">
                                          <div className="font-mono text-[11px] tabular-nums whitespace-nowrap">
                                            <strong className={isCrit ? 'text-[#B91C1C]' : 'text-[#B45309]'}>
                                              {remaining}
                                            </strong>
                                            <span className="text-[#605E5C]">
                                              /{total} {unitLabel}
                                            </span>
                                          </div>
                                          <div className="w-full h-1 rounded-full bg-[#EAE8E6] overflow-hidden">
                                            <div
                                              className={`h-full rounded-full ${
                                                isCrit ? 'bg-[#DC2626]' : 'bg-[#D97706]'
                                              }`}
                                              style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                                <div className="flex items-center justify-between gap-2 border-t border-[#EDEBE9] bg-[#FAF9F8] px-3.5 py-2 text-[11px] text-[#605E5C] tabular-nums">
                                  <span>
                                    {tr(language, {
                                      ru: `В списке покупок: ${studioMetrics.wishlistCount}`,
                                      en: `Wishlist items: ${studioMetrics.wishlistCount}`,
                                      it: `Da acquistare: ${studioMetrics.wishlistCount}`,
                                      es: `Lista de compra: ${studioMetrics.wishlistCount}`,
                                      de: `Auf Einkaufsliste: ${studioMetrics.wishlistCount}`,
                                    })}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleSelectTab('budget')}
                                    className="font-medium text-[var(--theme-accent)] hover:underline whitespace-nowrap"
                                  >
                                    {t.qaBudget} →
                                  </button>
                                </div>
                              </>
                            )}
                          </section>
                        )}

                        {/* Recent Trial Notes Feed */}
                        {homeSections.showRecentNotes && (
                          <section className="rounded-lg border border-[#E1DFDD] bg-white overflow-hidden">
                            <div className="flex items-center justify-between gap-2 border-b border-[#EDEBE9] bg-[#FAF9F8] px-4 py-2.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <NotebookPen className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                                <h2 className="text-sm font-semibold text-[#181917] truncate">
                                  {t.recentNotesTitle}
                                </h2>
                                <span className="font-mono text-xs text-[#605E5C] tabular-nums">
                                  ({recentNotes.length})
                                </span>
                              </div>
                              {recentNotes.length > 0 && (
                                <button
                                  type="button"
                                  onClick={handleOpenMyNotes}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-accent)] hover:underline whitespace-nowrap shrink-0"
                                >
                                  <span>{t.qaNotes}</span>
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                              )}
                            </div>

                            {recentNotes.length === 0 ? (
                              <div className="px-4 py-5 text-center text-xs text-[#797775]">
                                {t.noNotesYet}
                              </div>
                            ) : (
                              <div className="divide-y divide-[#EDEBE9]">
                                {recentNotes.slice(0, 5).map(({ project: proj, entry }) => (
                                  <button
                                    key={entry.id}
                                    type="button"
                                    onClick={() => {
                                      if (onOpenProjectJournalEntry) {
                                        onOpenProjectJournalEntry(proj.id, entry.id);
                                      } else {
                                        onOpenProject(proj.id, 'journal');
                                      }
                                      onClose();
                                    }}
                                    className="w-full px-3.5 py-2.5 text-left group hover:bg-[#FAF9F8] transition-colors space-y-0.5"
                                  >
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#605E5C] tabular-nums">
                                      <span className="font-mono">{entry.date}</span>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono font-semibold text-[var(--theme-accent)]">
                                        {proj.code}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span
                                        className={
                                          entry.verdict === 'approved' || entry.verdict === 'promising'
                                            ? 'font-medium text-[#15803D]'
                                            : entry.verdict === 'needs_work'
                                              ? 'font-medium text-[#B45309]'
                                              : 'text-[#605E5C]'
                                        }
                                      >
                                        {getJournalVerdictLabel(entry.verdict, language)}
                                      </span>
                                    </div>
                                    <div className="truncate text-xs font-semibold text-[#181917] group-hover:text-[var(--theme-accent)]">
                                      {entry.trialLabel}
                                    </div>
                                    <p className="line-clamp-2 text-[11.5px] text-[#605E5C] leading-snug">
                                      {entry.content}
                                    </p>
                                  </button>
                                ))}
                              </div>
                            )}
                          </section>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            );
          })()}

          {/* TAB 0.15: STUDIO INGREDIENTS CATALOG */}
          {activeTab === 'ingredients' && renderIngredientsCatalog?.()}

          {/* TAB 0.16: ALL STUDIO NOTES */}
          {activeTab === 'notes' && (
            <AllNotesWorkspace
              projects={projects}
              selectedProjectId={selectedProject?.id ?? null}
              language={language}
              onOpenProjectJournal={(projectId, entryId) => {
                if (entryId && onOpenProjectJournalEntry) {
                  onOpenProjectJournalEntry(projectId, entryId);
                } else {
                  onOpenProject(projectId, 'journal');
                }
                onClose();
              }}
              onUpdateProject={onUpdateProject}
              onCreateProject={() => {
                onCreateProject();
                onClose();
              }}
              onToast={onToast}
            />
          )}

          {/* TAB 0.18: DILUTION CALCULATOR */}
          {activeTab === 'dilution' && (
            <div className="p-6">
              <IngredientDilutionCalculator
                  ingredients={ingredients}
                  projects={projects}
                  language={language}
                  currency={currency}
                  onAddToProjectFormula={(projectId, comp) => {
                    const proj = projects.find((p) => p.id === projectId);
                    if (proj && onUpdateProject) {
                      onUpdateProject({
                        ...proj,
                        components: [...proj.components, comp],
                        updatedAt: todayIsoDate(),
                      });
                      onToast?.(
                        tr(language, {
                          ru: `Ингредиент добавлен в формулу ${proj.code}`,
                          en: `Ingredient added to ${proj.code}`,
                          it: `Ingrediente aggiunto a ${proj.code}`,
                          es: `Ingrediente añadido a ${proj.code}`,
                          de: `Rohstoff zu ${proj.code} hinzugefügt`,
                        })
                      );
                    }
                  }}
                  onSaveDilutedIngredient={(ing) => {
                    onUpdateIngredient?.(ing);
                    onToast?.(
                      tr(language, {
                        ru: 'Разведённый ингредиент сохранён в базу',
                        en: 'Diluted ingredient saved to catalog',
                        it: 'Ingrediente diluito salvato',
                        es: 'Ingrediente diluido guardado',
                        de: 'Verdünnter Rohstoff gespeichert',
                      })
                    );
                  }}
                  onToast={onToast}
                />
            </div>
          )}

          {/* TAB 0.25: INGREDIENT LIBRARY */}
          {activeTab === 'library' && (
            <IngredientLibrary
                library={library}
                studioIngredients={ingredients}
                projects={projects}
                selectedProjectId={selectedProject?.id || null}
                initialSelectedItemId={selectedLibraryItemFromMap}
                language={language}
                onAddLibraryItem={onAddLibraryItem}
                onUpdateLibraryItem={onUpdateLibraryItem}
                onDeleteLibraryItem={onDeleteLibraryItem}
                onAddToStudioWishlist={onAddLibraryItemToWishlist}
                onOpenStarterFormula={(formulaId) => {
                  setSelectedFormulaFromLiterature(formulaId);
                  handleSelectTab('formulas');
                }}
                onOpenProjectFormula={(projectId) => {
                  onOpenProject(projectId, 'formula');
                }}
                onAddToProjectFormula={(libItem, projectId, weightGrams) => {
                  const targetProj = projects.find((p) => p.id === projectId);
                  if (!targetProj || !onUpdateProject) return;
                  const matchedIng = ingredients.find(
                    (i) => i.name.trim().toLowerCase() === libItem.name.trim().toLowerCase()
                  );
                  const unitCost = matchedIng ? getIngredientCostPerGram(matchedIng) : 0;
                  const newComp = {
                    id: generateId('fc'),
                    ingredientId: matchedIng?.id,
                    name: libItem.name,
                    tier: libItem.tier,
                    family: libItem.family,
                    dilutionPercent: matchedIng ? matchedIng.dilutionPercent : 100,
                    weightGrams: Math.max(0.01, Number(weightGrams) || 0.5),
                    costPerGram: Number(unitCost.toFixed(2)),
                    odorImpact: libItem.odorImpact,
                    substantivityHours: libItem.substantivityHours,
                    scentBreakdown: libItem.scentBreakdown,
                    note: libItem.scentDescription ? libItem.scentDescription.slice(0, 80) : undefined,
                  };
                  onUpdateProject({
                    ...targetProj,
                    components: [...targetProj.components, newComp],
                    updatedAt: todayIsoDate(),
                  });
                  onToast?.(
                    tr(language, {
                      ru: `«${libItem.name}» добавлен в формулу ${targetProj.code}`,
                      en: `Added "${libItem.name}" to ${targetProj.code}`,
                      it: `Aggiunto "${libItem.name}" a ${targetProj.code}`,
                      es: `Añadido "${libItem.name}" a ${targetProj.code}`,
                      de: `"${libItem.name}" zu ${targetProj.code} hinzugefügt`,
                    })
                  );
                }}
              />
          )}

          {/* TAB 0.32: STARTER FORMULAS CATALOG */}
          {activeTab === 'formulas' && (
            <StarterFormulasCatalog
              language={language}
              ingredients={ingredients}
              projects={projects}
              selectedProject={selectedProject}
              defaultConcentrateGrams={defaultConcentrateGrams}
              initialSelectedFormulaId={selectedFormulaFromLiterature}
              onCreateProjectFromFormula={(formula, targetGrams, includeSolvent) => {
                onCreateProjectFromFormula?.(formula, targetGrams, includeSolvent);
                onClose();
              }}
              onAppendFormulaToProject={(formula, targetGrams, includeSolvent, targetProjectId) => {
                onAppendFormulaToProject?.(formula, targetGrams, includeSolvent, targetProjectId);
                onClose();
              }}
              onAddIngredientToCart={onAddStarterIngredientToCart}
            />
          )}

          {/* TAB 0.325: INGREDIENT USAGE & DOSAGE MAP */}
          {activeTab === 'ingredient_map' && (
            <IngredientUsageMap
              language={language}
              studioIngredients={ingredients}
              library={library}
              onOpenStarterFormula={(formulaId) => {
                setSelectedFormulaFromLiterature(formulaId);
                handleSelectTab('formulas');
              }}
              onOpenLibraryItem={(libId) => {
                setSelectedLibraryItemFromMap(libId);
                handleSelectTab('library');
              }}
            />
          )}

          {/* TAB 0.33: LITERATURE & JEAN CARLES METHOD */}
          {activeTab === 'literature' && (
            <JeanCarlesMethodGuide
              language={language}
              jeanCarlesFormulas={jeanCarlesFormulas}
              onSelectFormulaInCatalog={(formulaId: string) => {
                setSelectedFormulaFromLiterature(formulaId);
                handleSelectTab('formulas');
              }}
            />
          )}

          {/* TAB 0.35: BUDGET ESTIMATE IN FILE SECTION */}
          {activeTab === 'budget' && (
            <BudgetEstimate
                projects={projects}
                ingredients={ingredients}
                estimates={estimates}
                purchases={purchases}
                language={language}
                currency={currency}
                onAddEstimateItem={(item) => onAddEstimateItem?.(item)}
                onDeleteEstimateItem={(id) => onDeleteEstimateItem?.(id)}
                onAddPurchaseRecord={(record) => onAddPurchaseRecord?.(record)}
                onDeletePurchaseRecord={(id) => onDeletePurchaseRecord?.(id)}
                onUpdateProject={(proj) => onUpdateProject?.(proj)}
                onToast={onToast}
              />
          )}

          {/* TAB 0.5: STUDIO STATISTICS */}
          {activeTab === 'statistics' && (
            <StudioStatistics
                projects={projects}
                ingredients={ingredients}
                estimates={estimates}
                purchases={purchases}
                language={language}
                currency={currency}
                onOpenProject={(projectId, tab) => {
                  onOpenProject(projectId, tab);
                  onClose();
                }}
                onOpenIngredients={() => {
                  onOpenIngredients();
                  onClose();
                }}
                onOpenBudget={() => {
                  onOpenBudget();
                  onClose();
                }}
                onOpenProjectsOverview={() => {
                  onOpenProjectsOverview();
                  onClose();
                }}
              />
          )}

          {/* TAB 0.75: SALES STATISTICS */}
          {activeTab === 'sales' && (
            <SalesStatistics
                projects={projects}
                sales={sales}
                language={language}
                currency={currency}
                onAddSale={onAddSale}
                onImportSales={onImportSales}
                onDeleteSale={onDeleteSale}
                onOpenProject={(projectId, tab) => {
                  onOpenProject(projectId, tab);
                  onClose();
                }}
              />
          )}

          {/* TAB 0.85: STUDIO MACERATION MANAGEMENT */}
          {activeTab === 'macerations' && (() => {
            const acknowledgedCount = allMacerations.filter(
              ({ batch, status }) => status.isComplete && Boolean(batch.acknowledged)
            ).length;
            const q = macSearchQuery.trim().toLowerCase();
            const filteredAllMacerations = allMacerations.filter(({ project: proj, batch, status }) => {
              if (macProjectFilter !== 'all' && proj.id !== macProjectFilter) return false;
              if (macStageFilter !== 'all' && batch.stage !== macStageFilter) return false;
              if (macStatusFilter === 'ready' && !(status.isComplete && !batch.acknowledged)) return false;
              if (macStatusFilter === 'active' && status.isComplete) return false;
              if (macStatusFilter === 'acknowledged' && !(status.isComplete && batch.acknowledged)) return false;
              if (q) {
                const hay = `${proj.code} ${proj.title} ${batch.label} ${batch.notes || ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            });

            const updateBatch = (projectId: string, updated: MacerationBatch) => {
              if (onUpdateMaceration) {
                onUpdateMaceration(projectId, updated);
                return;
              }
              const targetProj = projects.find((p) => p.id === projectId);
              if (targetProj && onUpdateProject) {
                onUpdateProject({
                  ...targetProj,
                  macerations: (targetProj.macerations || []).map((m) =>
                    m.id === updated.id ? updated : m
                  ),
                  updatedAt: todayIsoDate(),
                });
              }
            };

            return (
              <>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E1DFDD] pb-4">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">
                      {tr(language, {
                        ru: 'Управление мацерациями',
                        en: 'Maceration Management',
                        it: 'Gestione Macerazioni',
                        es: 'Gestión de Maceraciones',
                        de: 'Mazerationsverwaltung',
                      })}
                    </h1>
                    <p className="mt-1 text-sm text-[#605E5C]">
                      {tr(language, {
                        ru: 'Единый реестр всех партий концентрата и готовых духов на созревании по всем проектам мастерской.',
                        en: 'Studio-wide registry of all concentrate and finished perfume maceration batches across projects.',
                        it: 'Registro completo di tutti i lotti in macerazione per tutti i progetti dello studio.',
                        es: 'Registro global de todos los lotes en maceración en los proyectos del taller.',
                        de: 'Atelierweite Übersicht aller Konzentrat- und Parfüm-Reifungschargen über alle Projekte.',
                      })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {allMacerations.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          downloadStudioMacerationsIcs(
                            allMacerations.map((item) => ({
                              project: item.project,
                              batch: item.batch,
                            })),
                            language
                          );
                          onToast?.(
                            tr(language, {
                              ru: `Экспортировано событий в календарь (.ics): ${allMacerations.length}`,
                              en: `Exported ${allMacerations.length} calendar events (.ics)`,
                              it: `Esportati ${allMacerations.length} eventi (.ics)`,
                              es: `Exportados ${allMacerations.length} eventos (.ics)`,
                              de: `${allMacerations.length} Kalendertermine exportiert (.ics)`,
                            })
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-2 text-xs font-medium text-[#181917] hover:bg-[#FAF9F8]"
                      >
                        <CalendarPlus className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                        <span>
                          {tr(language, {
                            ru: 'Все в календарь (.ics)',
                            en: 'Export all (.ics)',
                            it: 'Esporta calendario (.ics)',
                            es: 'Exportar todo (.ics)',
                            de: 'Alle in Kalender (.ics)',
                          })}
                        </span>
                      </button>
                    )}
                    {projects.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowMacTabNewTimer((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{t.addTimerBtn}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* KPI Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
                    <div className="text-xs text-[#605E5C]">
                      {tr(language, {
                        ru: 'Всего партий',
                        en: 'Total batches',
                        it: 'Lotti totali',
                        es: 'Lotes totales',
                        de: 'Chargen gesamt',
                      })}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
                      {allMacerations.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
                    <div className="text-xs text-[#605E5C]">
                      {tr(language, {
                        ru: 'Идёт мацерация',
                        en: 'Active timers',
                        it: 'Timer attivi',
                        es: 'Activos',
                        de: 'Aktiv',
                      })}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--theme-accent)]">
                      {activeTimers.length}
                    </div>
                  </div>
                  <div
                    className={`rounded-xl border p-4 ${
                      readyAlerts.length > 0
                        ? 'border-[#A7F3D0] dark:border-[#107C41]/50 bg-[#ECFDF5]'
                        : 'border-[#E1DFDD] bg-white'
                    }`}
                  >
                    <div className="text-xs text-[#605E5C]">
                      {tr(language, {
                        ru: 'Готовы к проверке',
                        en: 'Ready to check',
                        it: 'Pronti per verifica',
                        es: 'Listos para revisar',
                        de: 'Bereit zur Prüfung',
                      })}
                    </div>
                    <div
                      className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                        readyAlerts.length > 0 ? 'text-[#15803D]' : 'text-[#181917]'
                      }`}
                    >
                      {readyAlerts.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
                    <div className="text-xs text-[#605E5C]">
                      {tr(language, {
                        ru: 'Проверено',
                        en: 'Checked',
                        it: 'Verificati',
                        es: 'Revisados',
                        de: 'Geprüft',
                      })}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
                      {acknowledgedCount}
                    </div>
                  </div>
                </div>

                {/* New Maceration Form */}
                {showMacTabNewTimer && projects.length > 0 && (
                  <form
                    onSubmit={handleCreateQuickTimer}
                    className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-[#EDEBE9] pb-2.5">
                      <h2 className="text-sm font-semibold text-[#181917]">
                        {tr(language, {
                          ru: 'Новый таймер мацерации',
                          en: 'New Maceration Timer',
                          it: 'Nuovo Timer Macerazione',
                          es: 'Nuevo Temporizador de Maceración',
                          de: 'Neuer Mazerationstimer',
                        })}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowMacTabNewTimer(false)}
                        className="text-xs text-[#605E5C] hover:text-[#181917]"
                      >
                        {tr(language, {
                          ru: 'Скрыть',
                          en: 'Hide',
                          it: 'Nascondi',
                          es: 'Ocultar',
                          de: 'Ausblenden',
                        })}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                      <div className="lg:col-span-3">
                        <label className="block text-[11px] text-[#605E5C] mb-1">
                          {t.timerProjectLabel}
                        </label>
                        <UnifiedSelect
                          value={timerProjectId}
                          onChange={(e) => setTimerProjectId(e.target.value)}
                          className="w-full rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-2 text-xs text-[#181917]"
                        >
                          {projects.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.code} · {p.title}
                            </option>
                          ))}
                        </UnifiedSelect>
                      </div>
                      <div className="lg:col-span-2">
                        <label className="block text-[11px] text-[#605E5C] mb-1">
                          {t.timerStageLabel}
                        </label>
                        <UnifiedSelect
                          value={timerStage}
                          onChange={(e) => setTimerStage(e.target.value as MacerationStage)}
                          className="w-full rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-2 text-xs text-[#181917]"
                        >
                          <option value="concentrate">{t.stageConcentrate}</option>
                          <option value="perfume">{t.stagePerfume}</option>
                        </UnifiedSelect>
                      </div>
                      <div className="lg:col-span-3">
                        <label className="block text-[11px] text-[#605E5C] mb-1">
                          {tr(language, {
                            ru: 'Подпись на флаконе / партия',
                            en: 'Bottle label / batch',
                            it: 'Etichetta flacone',
                            es: 'Etiqueta del frasco',
                            de: 'Flakon-Beschriftung',
                          })}
                        </label>
                        <input
                          type="text"
                          value={timerLabel}
                          onChange={(e) => setTimerLabel(e.target.value)}
                          placeholder={
                            timerStage === 'concentrate'
                              ? tr(language, {
                                  ru: 'Напр.: Концентрат №1 (2.7 г)',
                                  en: 'e.g., Concentrate #1',
                                  it: 'es. Concentrato #1',
                                  es: 'ej. Concentrado #1',
                                  de: 'z. B. Konzentrat Nr. 1',
                                })
                              : tr(language, {
                                  ru: 'Напр.: Духи 30 г (тест)',
                                  en: 'e.g., EDP 30 g bottle',
                                  it: 'es. EDP 30 g flacone',
                                  es: 'ej. EDP 30 g frasco',
                                  de: 'z. B. EDP 30 g Flakon',
                                })
                          }
                          className="w-full rounded-lg border border-[#E1DFDD] bg-white px-3 py-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <label className="block text-[11px] text-[#605E5C] mb-1">
                          {t.timerStartLabel}
                        </label>
                        <input
                          type="date"
                          value={timerStartDate}
                          onChange={(e) => setTimerStartDate(e.target.value)}
                          className="w-full rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-2 font-mono text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <label className="block text-[11px] text-[#605E5C] mb-1">
                          {t.timerDaysLabel}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={365}
                          value={timerDays}
                          onChange={(e) => setTimerDays(e.target.value)}
                          className="w-full rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-2 font-mono text-xs tabular-nums text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                      <div className="flex flex-wrap items-center gap-1 shrink-0">
                        {[7, 14, 21, 30, 45].map((daysOpt) => (
                          <button
                            key={daysOpt}
                            type="button"
                            onClick={() => setTimerDays(String(daysOpt))}
                            className={`rounded border px-2 py-1 font-mono text-[11px] tabular-nums transition-colors ${
                              Number(timerDays) === daysOpt
                                ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                                : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#605E5C] hover:text-[#181917]'
                            }`}
                          >
                            {daysOpt} {tr(language, { ru: 'дн.', en: 'd', it: 'g', es: 'd', de: 'T' })}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={timerNotes}
                        onChange={(e) => setTimerNotes(e.target.value)}
                        placeholder={tr(language, {
                          ru: 'Заметка хранения (полка, температура, партия)...',
                          en: 'Storage note (shelf, temperature, batch)...',
                          it: 'Nota conservazione...',
                          es: 'Nota de almacenamiento...',
                          de: 'Lagerhinweis...',
                        })}
                        className="flex-1 min-w-0 rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{t.timerStartBtn}</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Search & Filters */}
                <section className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap gap-1 rounded-lg bg-[#F3F2F1] p-1">
                      {(
                        [
                          ['all', tr(language, { ru: 'Все', en: 'All', it: 'Tutti', es: 'Todos', de: 'Alle' })],
                          ['ready', tr(language, { ru: 'Готовые', en: 'Ready', it: 'Pronti', es: 'Listos', de: 'Fertig' })],
                          ['active', tr(language, { ru: 'Активные', en: 'Active', it: 'Attivi', es: 'Activos', de: 'Aktiv' })],
                          ['acknowledged', tr(language, { ru: 'Проверенные', en: 'Checked', it: 'Verificati', es: 'Revisados', de: 'Geprüft' })],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setMacStatusFilter(key)}
                          className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                            macStatusFilter === key ? 'bg-white text-[#181917] shadow-xs' : 'text-[#605E5C]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#797775]" />
                        <input
                          type="text"
                          value={macSearchQuery}
                          onChange={(e) => setMacSearchQuery(e.target.value)}
                          placeholder={tr(language, {
                            ru: 'Поиск по подписи, проекту...',
                            en: 'Search label or project...',
                            it: 'Cerca etichetta o progetto...',
                            es: 'Buscar etiqueta o proyecto...',
                            de: 'Etikett oder Projekt suchen...',
                          })}
                          className="w-full rounded-lg border border-[#E1DFDD] bg-white pl-8 pr-3 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                        />
                      </div>

                      <UnifiedSelect
                        value={macProjectFilter}
                        onChange={(e) => setMacProjectFilter(e.target.value)}
                        className="rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="all">
                          {tr(language, {
                            ru: 'Все проекты',
                            en: 'All projects',
                            it: 'Tutti i progetti',
                            es: 'Todos los proyectos',
                            de: 'Alle Projekte',
                          })}
                        </option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.code} · {p.title}
                          </option>
                        ))}
                      </UnifiedSelect>

                      <UnifiedSelect
                        value={macStageFilter}
                        onChange={(e) => setMacStageFilter(e.target.value as 'all' | MacerationStage)}
                        className="rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="all">
                          {tr(language, {
                            ru: 'Все этапы',
                            en: 'All stages',
                            it: 'Tutte le fasi',
                            es: 'Todas las etapas',
                            de: 'Alle Phasen',
                          })}
                        </option>
                        <option value="concentrate">{t.stageConcentrate}</option>
                        <option value="perfume">{t.stagePerfume}</option>
                      </UnifiedSelect>
                    </div>
                  </div>

                  {filteredAllMacerations.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#D2D0CE] bg-[#FAF9F8] p-8 text-center text-xs text-[#605E5C]">
                      {allMacerations.length === 0
                        ? tr(language, {
                            ru: 'В мастерской пока нет активных или завершённых таймеров мацерации.',
                            en: 'No maceration timers across the studio yet.',
                            it: 'Nessun timer di macerazione nello studio.',
                            es: 'Aún no hay temporizadores de maceración en el taller.',
                            de: 'Noch keine Mazerationstimer im Atelier vorhanden.',
                          })
                        : tr(language, {
                            ru: 'По выбранным фильтрам ничего не найдено.',
                            en: 'No maceration batches match the current filters.',
                            it: 'Nessun lotto trovato per i filtri selezionati.',
                            es: 'No se encontraron lotes con los filtros actuales.',
                            de: 'Keine Chargen für die aktuellen Filter gefunden.',
                          })}
                    </div>
                  ) : macViewMode === 'compact' ? (
                    <div className="overflow-x-auto rounded-lg border border-[#E1DFDD]">
                      <table className="w-full min-w-max border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E1DFDD] bg-[#FAF9F8] text-[11px] font-semibold text-[#605E5C]">
                            <th className="py-2 pl-3 pr-3 min-w-[160px]">
                              {tr(language, { ru: 'Проект', en: 'Project', it: 'Progetto', es: 'Proyecto', de: 'Projekt' })}
                            </th>
                            <th className="py-2 px-3 min-w-[180px]">
                              {tr(language, { ru: 'Партия / Флакон', en: 'Batch / Label', it: 'Lotto', es: 'Lote', de: 'Charge' })}
                            </th>
                            <th className="py-2 px-3 min-w-[110px]">
                              {tr(language, { ru: 'Этап', en: 'Stage', it: 'Fase', es: 'Etapa', de: 'Phase' })}
                            </th>
                            <th className="py-2 px-3 min-w-[156px]">
                              {tr(language, { ru: 'Старт → Готово', en: 'Start → Ready', it: 'Inizio → Fine', es: 'Inicio → Fin', de: 'Start → Fertig' })}
                            </th>
                            <th className="py-2 px-3 min-w-[130px]">
                              {tr(language, { ru: 'Прогресс', en: 'Progress', it: 'Avanzamento', es: 'Progreso', de: 'Fortschritt' })}
                            </th>
                            <th className="py-2 px-3 min-w-[120px]">
                              {tr(language, { ru: 'Статус', en: 'Status', it: 'Stato', es: 'Estado', de: 'Status' })}
                            </th>
                            <th className="py-2 pl-3 pr-3 text-right min-w-[190px]">
                              {tr(language, { ru: 'Действия', en: 'Actions', it: 'Azioni', es: 'Acciones', de: 'Aktionen' })}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EDEBE9] bg-white">
                          {filteredAllMacerations.map(({ project: proj, batch, status }) => {
                            const itemKey = `${proj.id}::${batch.id}`;
                            const isReadyAlert = status.isComplete && !batch.acknowledged;
                            const stageLabel =
                              batch.stage === 'concentrate' ? t.stageConcentrate : t.stagePerfume;
                            const daysUnit = tr(language, { ru: 'дн.', en: 'd', it: 'g', es: 'd', de: 'T' });
                            return (
                              <tr
                                key={itemKey}
                                className={
                                  isReadyAlert
                                    ? 'bg-[#ECFDF5]/60 hover:bg-[#ECFDF5]'
                                    : 'hover:bg-[#FAF9F8]'
                                }
                              >
                                <td className="py-2 pl-3 pr-3 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onOpenProject(proj.id, 'maceration');
                                      onClose();
                                    }}
                                    className="font-semibold text-[#181917] hover:text-[var(--theme-accent)] text-left"
                                  >
                                    <span className="font-mono text-[11px] text-[#605E5C] mr-1.5">
                                      {proj.code}
                                    </span>
                                    {proj.title}
                                  </button>
                                </td>
                                <td className="py-2 px-3">
                                  <div className="font-medium text-[#181917]">{batch.label}</div>
                                  {batch.notes && (
                                    <div className="text-[11px] text-[#605E5C] truncate max-w-[240px]">
                                      {batch.notes}
                                    </div>
                                  )}
                                </td>
                                <td className="py-2 px-3 text-[#4B4E49] whitespace-nowrap">
                                  {stageLabel}
                                </td>
                                <td className="py-2 px-3 font-mono text-[11px] tabular-nums text-[#4B4E49] whitespace-nowrap">
                                  {batch.startDate} → {status.endDate}
                                </td>
                                <td className="py-2 px-3 whitespace-nowrap">
                                  <div className="flex items-center gap-2">
                                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#EAE8E6] shrink-0">
                                      <div
                                        style={{ width: `${Math.max(4, status.progressPercent)}%` }}
                                        className={`h-full rounded-full ${
                                          status.isComplete ? 'bg-[#15803D]' : 'bg-[var(--theme-accent)]'
                                        }`}
                                      />
                                    </div>
                                    <span className="font-mono text-[11px] tabular-nums text-[#4B4E49]">
                                      {status.elapsedDays}/{status.totalDays} {daysUnit}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-2 px-3 whitespace-nowrap">
                                  {isReadyAlert ? (
                                    <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                      <span>
                                        {tr(language, { ru: 'Готово', en: 'Ready', it: 'Pronto', es: 'Listo', de: 'Fertig' })}
                                      </span>
                                    </span>
                                  ) : batch.acknowledged ? (
                                    <span className="text-[#605E5C]">
                                      {tr(language, { ru: 'Проверено', en: 'Checked', it: 'Verificato', es: 'Revisado', de: 'Geprüft' })}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[var(--theme-accent)] font-medium">
                                      <Clock className="h-3 w-3 shrink-0" />
                                      <span>{t.daysLeftShort.replace('{n}', String(status.remainingDays))}</span>
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 pl-3 pr-3 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBatch(proj.id, {
                                          ...batch,
                                          durationDays: Math.max(1, Math.min(365, batch.durationDays + 7)),
                                          acknowledged: false,
                                        })
                                      }
                                      className="rounded border border-[#D2D0CE] bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#323130] hover:bg-[#F3F2F1] tabular-nums"
                                      title={`+7 ${daysUnit}`}
                                    >
                                      +7
                                    </button>
                                    {isReadyAlert && (
                                      <button
                                        type="button"
                                        onClick={() => onAcknowledgeMaceration(proj.id, batch.id)}
                                        className="rounded border border-[#A7F3D0] bg-white p-1 text-[#15803D] hover:bg-[#ECFDF5]"
                                        title={t.markCheckedBtn}
                                      >
                                        <Check className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        downloadMacerationIcs(proj, [batch], language, batch.label);
                                        onToast?.(
                                          tr(language, {
                                            ru: `Скачан файл календаря (.ics) для «${batch.label}»`,
                                            en: `Downloaded calendar reminder (.ics) for "${batch.label}"`,
                                            it: `Promemoria calendario (.ics) scaricato per "${batch.label}"`,
                                            es: `Evento de calendario (.ics) descargado para "${batch.label}"`,
                                            de: `Kalenderdatei (.ics) für „${batch.label}“ heruntergeladen`,
                                          })
                                        );
                                      }}
                                      className="rounded border border-[#D2D0CE] bg-white p-1 text-[var(--theme-accent)] hover:bg-[#F3F2F1]"
                                      title=".ics"
                                    >
                                      <CalendarPlus className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onOpenProject(proj.id, 'journal');
                                        onClose();
                                      }}
                                      className="rounded border border-[#D2D0CE] bg-white p-1 text-[#323130] hover:bg-[#F3F2F1]"
                                      title={t.logTrialBtn}
                                    >
                                      <NotebookPen className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMacViewMode('cards');
                                        setEditingMacKey(itemKey);
                                        setEditMacStage(batch.stage);
                                        setEditMacLabel(batch.label);
                                        setEditMacStartDate(batch.startDate);
                                        setEditMacDays(String(batch.durationDays));
                                        setEditMacNotes(batch.notes || '');
                                      }}
                                      className="rounded border border-[#D2D0CE] bg-white p-1 text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
                                      title={tr(language, { ru: 'Редактировать', en: 'Edit', it: 'Modifica', es: 'Editar', de: 'Bearbeiten' })}
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteMaceration(proj.id, batch.id)}
                                      className="rounded p-1 text-[#797775] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                                      title={tr(language, { ru: 'Удалить', en: 'Delete', it: 'Elimina', es: 'Eliminar', de: 'Löschen' })}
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
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      {filteredAllMacerations.map(({ project: proj, batch, status }) => {
                        const itemKey = `${proj.id}::${batch.id}`;
                        const isReadyAlert = status.isComplete && !batch.acknowledged;
                        const stageLabel =
                          batch.stage === 'concentrate' ? t.stageConcentrate : t.stagePerfume;
                        const daysUnit = tr(language, { ru: 'дн.', en: 'd', it: 'g', es: 'd', de: 'T' });
                        const isEditing = editingMacKey === itemKey;

                        if (isEditing) {
                          return (
                            <form
                              key={itemKey}
                              onSubmit={(e) => {
                                e.preventDefault();
                                const nextDays = Math.max(
                                  1,
                                  Math.min(365, Math.round(Number(editMacDays) || 14))
                                );
                                updateBatch(proj.id, {
                                  ...batch,
                                  stage: editMacStage,
                                  label: editMacLabel.trim() || batch.label,
                                  startDate: editMacStartDate || batch.startDate,
                                  durationDays: nextDays,
                                  notes: editMacNotes.trim() || undefined,
                                });
                                setEditingMacKey(null);
                              }}
                              className="rounded-lg border border-[var(--theme-accent)] bg-[#FAF9F8] p-4 space-y-2.5"
                            >
                              <div className="flex items-center justify-between text-xs font-semibold text-[#181917]">
                                <span>
                                  {proj.code} · {proj.title}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[10.5px] text-[#605E5C] mb-0.5">
                                    {t.timerStageLabel}
                                  </label>
                                  <UnifiedSelect
                                    value={editMacStage}
                                    onChange={(e) =>
                                      setEditMacStage(e.target.value as MacerationStage)
                                    }
                                    className="w-full rounded border border-[#E1DFDD] bg-white px-2 py-1 text-xs"
                                  >
                                    <option value="concentrate">{t.stageConcentrate}</option>
                                    <option value="perfume">{t.stagePerfume}</option>
                                  </UnifiedSelect>
                                </div>
                                <div>
                                  <label className="block text-[10.5px] text-[#605E5C] mb-0.5">
                                    {t.timerDaysLabel}
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={365}
                                    value={editMacDays}
                                    onChange={(e) => setEditMacDays(e.target.value)}
                                    className="w-full rounded border border-[#E1DFDD] bg-white px-2 py-1 font-mono text-xs tabular-nums"
                                  />
                                </div>
                              </div>
                              <div>
                                <label className="block text-[10.5px] text-[#605E5C] mb-0.5">
                                  {tr(language, {
                                    ru: 'Подпись на флаконе',
                                    en: 'Bottle label',
                                    it: 'Etichetta flacone',
                                    es: 'Etiqueta del frasco',
                                    de: 'Flakon-Etikett',
                                  })}
                                </label>
                                <input
                                  type="text"
                                  value={editMacLabel}
                                  onChange={(e) => setEditMacLabel(e.target.value)}
                                  className="w-full rounded border border-[#E1DFDD] bg-white px-2.5 py-1 text-xs"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[10.5px] text-[#605E5C] mb-0.5">
                                    {t.timerStartLabel}
                                  </label>
                                  <input
                                    type="date"
                                    value={editMacStartDate}
                                    onChange={(e) => setEditMacStartDate(e.target.value)}
                                    className="w-full rounded border border-[#E1DFDD] bg-white px-2 py-1 font-mono text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10.5px] text-[#605E5C] mb-0.5">
                                    {tr(language, {
                                      ru: 'Заметка',
                                      en: 'Notes',
                                      it: 'Note',
                                      es: 'Notas',
                                      de: 'Notiz',
                                    })}
                                  </label>
                                  <input
                                    type="text"
                                    value={editMacNotes}
                                    onChange={(e) => setEditMacNotes(e.target.value)}
                                    className="w-full rounded border border-[#E1DFDD] bg-white px-2 py-1 text-xs"
                                  />
                                </div>
                              </div>
                              <div className="flex items-center justify-end gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingMacKey(null)}
                                  className="rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs text-[#323130] hover:bg-[#F3F2F1]"
                                >
                                  {tr(language, {
                                    ru: 'Отмена',
                                    en: 'Cancel',
                                    it: 'Annulla',
                                    es: 'Cancelar',
                                    de: 'Abbrechen',
                                  })}
                                </button>
                                <button
                                  type="submit"
                                  className="inline-flex items-center gap-1 rounded bg-[var(--theme-accent)] px-2.5 py-1 text-xs font-medium text-white"
                                >
                                  <Check className="h-3 w-3" />
                                  <span>
                                    {tr(language, {
                                      ru: 'Сохранить',
                                      en: 'Save',
                                      it: 'Salva',
                                      es: 'Guardar',
                                      de: 'Speichern',
                                    })}
                                  </span>
                                </button>
                              </div>
                            </form>
                          );
                        }

                        return (
                          <div
                            key={itemKey}
                            className={`rounded-lg border p-4 space-y-2.5 ${
                              isReadyAlert
                                ? 'border-[#A7F3D0] dark:border-[#107C41]/50 bg-[#ECFDF5]'
                                : 'border-[#E1DFDD] bg-[#FAF9F8]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#605E5C]">
                                  <span className="font-mono font-semibold text-[var(--theme-accent)]">
                                    {proj.code}
                                  </span>
                                  <span>·</span>
                                  <span>{stageLabel}</span>
                                  <span>·</span>
                                  <span className="font-mono tabular-nums">
                                    {batch.startDate} → {status.endDate} ({status.totalDays} {daysUnit})
                                  </span>
                                </div>
                                <div className="mt-0.5 text-sm font-semibold text-[#181917]">
                                  {batch.label}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onOpenProject(proj.id, 'maceration');
                                    onClose();
                                  }}
                                  className="text-xs text-[#605E5C] hover:text-[var(--theme-accent)] hover:underline text-left"
                                >
                                  {proj.title}
                                </button>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMacKey(itemKey);
                                    setEditMacStage(batch.stage);
                                    setEditMacLabel(batch.label);
                                    setEditMacStartDate(batch.startDate);
                                    setEditMacDays(String(batch.durationDays));
                                    setEditMacNotes(batch.notes || '');
                                  }}
                                  className="rounded p-1 text-[#797775] hover:bg-white hover:text-[#181917]"
                                  aria-label={tr(language, {
                                    ru: 'Редактировать таймер',
                                    en: 'Edit timer',
                                    it: 'Modifica timer',
                                    es: 'Editar temporizador',
                                    de: 'Timer bearbeiten',
                                  })}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteMaceration(proj.id, batch.id)}
                                  className="rounded p-1 text-[#797775] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                                  aria-label={tr(language, {
                                    ru: 'Удалить таймер',
                                    en: 'Delete timer',
                                    it: 'Elimina timer',
                                    es: 'Eliminar temporizador',
                                    de: 'Timer löschen',
                                  })}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {batch.notes && (
                              <p className="text-xs text-[#575955] leading-relaxed">{batch.notes}</p>
                            )}

                            <div className="space-y-1">
                              <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                                <span
                                  className={
                                    isReadyAlert
                                      ? 'font-semibold text-[#15803D]'
                                      : status.isComplete
                                        ? 'text-[#605E5C]'
                                        : 'text-[#323130]'
                                  }
                                >
                                  {isReadyAlert
                                    ? status.overdueDays === 0
                                      ? t.readyToday
                                      : t.readyDaysAgo.replace('{n}', String(status.overdueDays))
                                    : status.isComplete
                                      ? tr(language, {
                                          ru: 'Проверено · завершена',
                                          en: 'Checked · completed',
                                          it: 'Verificato · completato',
                                          es: 'Revisado · completado',
                                          de: 'Geprüft · abgeschlossen',
                                        })
                                      : `${t.daysLeftShort.replace('{n}', String(status.remainingDays))} (${status.elapsedDays}/${status.totalDays} ${daysUnit})`}
                                </span>
                                <span className="text-[#605E5C]">{status.progressPercent}%</span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E1DFDD]">
                                <div
                                  style={{ width: `${status.progressPercent}%` }}
                                  className={
                                    isReadyAlert
                                      ? 'h-full bg-[#15803D]'
                                      : 'h-full bg-[var(--theme-accent)]'
                                  }
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenProject(proj.id, 'maceration');
                                  onClose();
                                }}
                                className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
                              >
                                <Clock className="h-3 w-3 text-[var(--theme-accent)]" />
                                <span>
                                  {tr(language, {
                                    ru: 'В проект',
                                    en: 'Open',
                                    it: 'Apri',
                                    es: 'Abrir',
                                    de: 'Öffnen',
                                  })}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  downloadMacerationIcs(proj, [batch], language, batch.label);
                                  onToast?.(
                                    tr(language, {
                                      ru: `Скачан файл календаря (.ics) для «${batch.label}»`,
                                      en: `Downloaded calendar reminder (.ics) for "${batch.label}"`,
                                      it: `Promemoria calendario (.ics) scaricato per "${batch.label}"`,
                                      es: `Evento de calendario (.ics) descargado para "${batch.label}"`,
                                      de: `Kalenderdatei (.ics) für „${batch.label}“ heruntergeladen`,
                                    })
                                  );
                                }}
                                className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
                                title={tr(language, {
                                  ru: 'Добавить напоминание о готовности в Google / Apple / Outlook Календарь',
                                  en: 'Add readiness reminder to Google / Apple / Outlook Calendar',
                                  it: 'Aggiungi promemoria al calendario (.ics)',
                                  es: 'Añadir recordatorio al calendario (.ics)',
                                  de: 'Erinnerung in Kalender exportieren (.ics)',
                                })}
                              >
                                <CalendarPlus className="h-3 w-3 text-[var(--theme-accent)]" />
                                <span>.ics</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenProject(proj.id, 'journal');
                                  onClose();
                                }}
                                className="inline-flex items-center gap-1 rounded-md bg-[var(--theme-accent)] px-2.5 py-1 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                              >
                                <NotebookPen className="h-3 w-3" />
                                <span>{t.logTrialBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBatch(proj.id, {
                                    ...batch,
                                    durationDays: Math.max(
                                      1,
                                      Math.min(365, batch.durationDays + 7)
                                    ),
                                    acknowledged: false,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-2 py-1 font-mono text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] tabular-nums"
                              >
                                <span>+7 {daysUnit}</span>
                              </button>
                              {isReadyAlert ? (
                                <button
                                  type="button"
                                  onClick={() => onAcknowledgeMaceration(proj.id, batch.id)}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
                                >
                                  <Check className="h-3 w-3 text-[#15803D]" />
                                  <span>{t.markCheckedBtn}</span>
                                </button>
                              ) : batch.acknowledged ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBatch(proj.id, { ...batch, acknowledged: false })
                                  }
                                  className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#605E5C] hover:bg-[#F3F2F1]"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>
                                    {tr(language, {
                                      ru: 'Возобновить',
                                      en: 'Reopen',
                                      it: 'Riapri',
                                      es: 'Reabrir',
                                      de: 'Wieder öffnen',
                                    })}
                                  </span>
                                </button>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Dedicated Bottom View Switcher for Macerations */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EDEBE9] pt-3">
                    <span className="text-[11px] text-[#605E5C] tabular-nums">
                      {tr(language, {
                        ru: `Показано партий: ${filteredAllMacerations.length} из ${allMacerations.length}`,
                        en: `Showing ${filteredAllMacerations.length} of ${allMacerations.length} batches`,
                        it: `Mostrati ${filteredAllMacerations.length} di ${allMacerations.length} lotti`,
                        es: `Mostrando ${filteredAllMacerations.length} de ${allMacerations.length} lotes`,
                        de: `${filteredAllMacerations.length} von ${allMacerations.length} Chargen`,
                      })}
                    </span>
                    <div className="inline-flex items-center gap-1 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-0.5">
                      <button
                        type="button"
                        onClick={() => handleChangeMacViewMode('compact')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          macViewMode === 'compact'
                            ? 'bg-white text-[var(--theme-accent)] shadow-xs font-semibold'
                            : 'text-[#605E5C] hover:text-[#181917]'
                        }`}
                      >
                        <Table2 className="h-3.5 w-3.5" />
                        <span>
                          {tr(language, {
                            ru: 'Компактная таблица',
                            en: 'Compact Table',
                            it: 'Tabella compatta',
                            es: 'Tabla compacta',
                            de: 'Kompakttabelle',
                          })}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChangeMacViewMode('cards')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          macViewMode === 'cards'
                            ? 'bg-white text-[var(--theme-accent)] shadow-xs font-semibold'
                            : 'text-[#605E5C] hover:text-[#181917]'
                        }`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        <span>
                          {tr(language, {
                            ru: 'Карточки',
                            en: 'Cards',
                            it: 'Schede',
                            es: 'Tarjetas',
                            de: 'Karten',
                          })}
                        </span>
                      </button>
                    </div>
                  </div>
                </section>
              </>
            );
          })()}

          {/* TAB 1: FILE MANAGEMENT */}
          {activeTab === 'manage' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">{t.manageTitle}</h1>
                <p className="mt-1 text-sm text-[#605E5C]">{t.manageSubtitle}</p>
              </div>

              {/* Create & Open */}
              <section className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#605E5C]">
                  {t.createOpenGroup}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onCreateProject();
                      onClose();
                    }}
                    className="flex items-start gap-3.5 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)]/50"
                  >
                    <span className="rounded-lg bg-[var(--theme-accent-soft)] p-2.5 text-[var(--theme-accent)] shrink-0">
                      <FilePlus2 className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#181917]">{t.newProject}</div>
                      <div className="mt-0.5 text-xs text-[#605E5C]">{t.newProjectDesc}</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={triggerOpenFilePicker}
                    className="flex items-start gap-3.5 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)]/50"
                  >
                    <span className="rounded-lg bg-[#F3F2F1] p-2.5 text-[#323130] shrink-0">
                      <FolderOpen className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#181917]">{t.openJson}</div>
                      <div className="mt-0.5 text-xs text-[#605E5C]">{t.openJsonDesc}</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={triggerImportFilePicker}
                    className="flex items-start gap-3.5 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)]/50"
                  >
                    <span className="rounded-lg bg-[var(--theme-accent-soft)] p-2.5 text-[var(--theme-accent)] shrink-0">
                      <Upload className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#181917]">
                        {tr(language, {
                          ru: 'Импорт (.json)',
                          en: 'Import (.json)',
                          it: 'Importa (.json)',
                          es: 'Importar (.json)',
                          de: 'Import (.json)',
                        })}
                      </div>
                      <div className="mt-0.5 text-xs text-[#605E5C]">
                        {tr(language, {
                          ru: 'Добавить проекты из JSON-файла в текущую студию без удаления данных',
                          en: 'Merge projects from a JSON file into the current workspace',
                          it: 'Aggiungi progetti da un file JSON senza sovrascrivere i dati',
                          es: 'Añadir proyectos desde un archivo JSON sin borrar datos',
                          de: 'Projekte aus JSON-Datei ins bestehende Studio importieren',
                        })}
                      </div>
                    </div>
                  </button>
                </div>
              </section>

              {/* Active Project Operations */}
              <section className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#605E5C]">
                  {t.activeProjectGroup}
                </h2>
                {selectedProject ? (
                  <div className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDEBE9] pb-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#605E5C]">
                          <span className="font-mono font-semibold text-[var(--theme-accent)]">
                            {selectedProject.code}
                          </span>
                          <span>·</span>
                          <span>{selectedProject.targetConcentration}</span>
                          <span>·</span>
                          <span className="tabular-nums">
                            {selectedProject.components.length} {t.componentsShort}
                          </span>
                        </div>
                        <div className="mt-0.5 text-lg font-bold text-[#181917]">
                          {selectedProject.title || '—'}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onDuplicateProject();
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>{t.duplicateProject}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onDeleteProject();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{t.deleteProject}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          onExportCurrentViewPdf();
                        }}
                        className="flex items-start gap-3 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 text-left hover:border-[var(--theme-accent)] hover:bg-white"
                      >
                        <FileDown className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-semibold text-[#181917]">{t.exportPdf}</div>
                          <div className="mt-0.5 text-[11px] text-[#605E5C]">{t.exportPdfDesc}</div>
                        </div>
                      </button>

                      {onExportFormulaJpg && (
                        <button
                          type="button"
                          onClick={() => {
                            onExportFormulaJpg();
                          }}
                          className="flex items-start gap-3 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 text-left hover:border-[var(--theme-accent)] hover:bg-white"
                        >
                          <ImageIcon className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                          <div>
                            <div className="text-xs font-semibold text-[#181917]">
                              {tr(language, {
                                ru: 'Формула (.jpg)',
                                en: 'Formula (.jpg)',
                                it: 'Formula (.jpg)',
                                es: 'Fórmula (.jpg)',
                                de: 'Formel (.jpg)',
                              })}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#605E5C]">
                              {tr(language, {
                                ru: 'Состав, вес, % и ольфакторная карта',
                                en: 'Composition, weight, % & olfactory map',
                                it: 'Composizione, peso, % e mappa',
                                es: 'Composición, peso, % y mapa',
                                de: 'Formel, Gewicht, % & Duftkarte',
                              })}
                            </div>
                          </div>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onSaveProjectJson();
                          onClose();
                        }}
                        className="flex items-start gap-3 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 text-left hover:border-[var(--theme-accent)] hover:bg-white"
                      >
                        <Save className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-semibold text-[#181917]">{t.saveJson}</div>
                          <div className="mt-0.5 text-[11px] text-[#605E5C]">{t.saveJsonDesc}</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onExportProjectWordDoc();
                          onClose();
                        }}
                        className="flex items-start gap-3 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 text-left hover:border-[var(--theme-accent)] hover:bg-white"
                      >
                        <FileText className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-semibold text-[#181917]">{t.exportDoc}</div>
                          <div className="mt-0.5 text-[11px] text-[#605E5C]">{t.exportDocDesc}</div>
                        </div>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#D2D0CE] bg-white p-5 text-xs text-[#605E5C]">
                    {t.noActiveProject}
                  </div>
                )}
              </section>

              {/* Studio Exports */}
              <section className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#605E5C]">
                  {t.studioExportsGroup}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onExportIngredientsExcel();
                      onClose();
                    }}
                    className="flex items-start gap-3.5 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[#107C41]"
                  >
                    <span className="rounded-lg bg-[#ECFDF5] p-2.5 text-[#107C41] shrink-0">
                      <FileSpreadsheet className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#181917]">{t.exportExcel}</div>
                      <div className="mt-0.5 text-xs text-[#605E5C]">{t.exportExcelDesc}</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onExportSalesExcel();
                      onClose();
                    }}
                    className="flex items-start gap-3.5 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[#107C41]"
                  >
                    <span className="rounded-lg bg-[#ECFDF5] p-2.5 text-[#107C41] shrink-0">
                      <TrendingUp className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#181917]">{t.exportSalesExcel}</div>
                      <div className="mt-0.5 text-xs text-[#605E5C]">{t.exportSalesExcelDesc}</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isCapturingExport}
                    onClick={() => {
                      onExportCurrentViewPdf();
                    }}
                    className="flex items-start gap-3.5 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[var(--theme-accent)] disabled:opacity-50"
                  >
                    <span className="rounded-lg bg-[var(--theme-accent-soft)] p-2.5 text-[var(--theme-accent)] shrink-0">
                      <FileDown className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#181917]">{t.exportPdf}</div>
                      <div className="mt-0.5 text-xs text-[#605E5C]">{t.exportPdfDesc}</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isCapturingExport}
                    onClick={() => {
                      onPrint();
                    }}
                    className="flex items-start gap-3.5 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[#8A8886] disabled:opacity-50"
                  >
                    <span className="rounded-lg bg-[#F3F2F1] p-2.5 text-[#323130] shrink-0">
                      <Printer className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#181917]">{t.printDoc}</div>
                      <div className="mt-0.5 text-xs text-[#605E5C]">{t.printDocDesc}</div>
                    </div>
                  </button>
                </div>
              </section>
            </>
          )}

          {/* TAB 2: BACKUP & DATA */}
          {activeTab === 'backup' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">{t.backupTitle}</h1>
                <p className="mt-1 text-sm text-[#605E5C]">{t.backupSubtitle}</p>
              </div>

              {/* Studio Data Counters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
                  <div className="text-xs text-[#605E5C]">{t.statProjects}</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
                    {counts.projects}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
                  <div className="text-xs text-[#605E5C]">{t.statIngredients}</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
                    {counts.ingredients}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
                  <div className="text-xs text-[#605E5C]">{t.statEstimates}</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
                    {counts.estimates}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
                  <div className="text-xs text-[#605E5C]">{t.statPurchases}</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
                    {counts.purchases}
                  </div>
                </div>
              </div>

              {/* Google Drive Sync, Local Working Folder & Storage Quota */}
              {buildCurrentPayload && onImportRawStudioData && (
                <WorkspaceStoragePanel
                  language={language}
                  lastBackupAt={lastBackupAt}
                  buildCurrentPayload={buildCurrentPayload}
                  onImportRawStudioData={onImportRawStudioData}
                  onExportLocalJsonFile={onCreateBackup}
                  onMarkSynced={() => onMarkWorkspaceSynced?.()}
                  onToast={onToast}
                  autoSaveFolderEnabled={autoSaveFolderEnabled}
                  onToggleAutoSaveFolder={(enabled) => onToggleAutoSaveFolder?.(enabled)}
                  workingFolderHandle={workingFolderHandle}
                  onChangeWorkingFolderHandle={(handle) => onChangeWorkingFolderHandle?.(handle)}
                  lastFolderSyncAt={lastFolderSyncAt}
                />
              )}

              {/* Create & Restore Backup */}
              <div className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-5">
                <div className="text-xs text-[#605E5C]">
                  {t.lastBackupLabel}{' '}
                  <strong className="font-mono text-[#181917]">
                    {lastBackupAt || t.neverBackedUp}
                  </strong>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-4 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#181917]">
                        <FileCode2 className="h-4 w-4 text-[var(--theme-accent)]" />
                        <span>{t.createBackupBtn}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#605E5C]">
                        {t.createBackupDesc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onCreateBackup}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--theme-accent)] px-4 py-2.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] transition-colors"
                    >
                      <Save className="h-4 w-4" />
                      <span>{t.createBackupBtn}</span>
                    </button>
                  </div>

                  <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-4 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#181917]">
                        <Upload className="h-4 w-4 text-[#323130]" />
                        <span>{t.restoreBackupBtn}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#605E5C]">
                        {t.restoreBackupDesc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={triggerOpenFilePicker}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D2D0CE] bg-white px-4 py-2.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] transition-colors"
                    >
                      <FolderOpen className="h-4 w-4" />
                      <span>{t.restoreBackupBtn}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Reset Demo Data */}
              <div className="rounded-xl border border-[#FECACA] bg-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#991B1B]">{t.resetTitle}</h2>
                  <p className="mt-0.5 text-xs text-[#605E5C]">{t.resetDesc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestResetDemo();
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2] shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.resetBtn}</span>
                </button>
              </div>
            </>
          )}

          {/* TAB 3: APPLICATION SETTINGS */}
          {activeTab === 'settings' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">{t.settingsTitle}</h1>
                <p className="mt-1 text-sm text-[#605E5C]">{t.settingsSubtitle}</p>
              </div>

              {/* Studio Name Setting */}
              <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <FlaskConical className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base font-semibold text-[#181917]">
                      {tr(language, {
                        ru: 'Название мастерской',
                        en: 'Workshop / Studio Name',
                        it: 'Nome del laboratorio',
                        es: 'Nombre del taller',
                        de: 'Name der Werkstatt / des Ateliers',
                      })}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#605E5C]">
                      {tr(language, {
                        ru: 'Отображается в заголовке программы, боковой панели раздела «Файл» и при экспорте.',
                        en: 'Displayed in the app header, File sidebar, and exported documents.',
                        it: 'Mostrato nell’intestazione dell’app, nella barra laterale File e nei documenti esportati.',
                        es: 'Se muestra en el encabezado de la aplicación, en la barra lateral Archivo y al exportar.',
                        de: 'Wird in der Kopfzeile, in der Datei-Seitenleiste und beim Export angezeigt.',
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-xl">
                  <input
                    type="text"
                    value={studioName ?? ''}
                    onChange={(e) => onChangeStudioName?.(e.target.value)}
                    placeholder={t.brand}
                    className="flex-1 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3.5 py-2 text-sm font-medium text-[#181917] placeholder:text-[#797775] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
                  />
                  {studioName?.trim() && (
                    <button
                      type="button"
                      onClick={() => onChangeStudioName?.('')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-2 text-xs font-medium text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>
                        {tr(language, {
                          ru: 'По умолчанию',
                          en: 'Reset default',
                          it: 'Predefinito',
                          es: 'Por defecto',
                          de: 'Standard',
                        })}
                      </span>
                    </button>
                  )}
                </div>
              </section>

              {/* Other Tools (Startup Chooser & Scenarium) */}
              <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <Feather className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-base font-semibold text-[#181917]">
                        {tr(language, {
                          ru: 'Активировать другие инструменты',
                          en: 'Activate Other Tools',
                          it: 'Attiva altri strumenti',
                          es: 'Activar otras herramientas',
                          de: 'Weitere Werkzeuge aktivieren',
                        })}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#605E5C]">
                        {tr(language, {
                          ru: 'Включает окно выбора проекта при запуске программы («Парфюм» или «Сценарий») и кнопку перехода в редактор «Сценариум».',
                          en: 'Enables the startup workspace selector (Perfumery or Screenplay) and quick access to the Scenarium editor.',
                          it: 'Abilita la finestra iniziale di scelta del progetto (Profumeria o Sceneggiatura) e l’accesso a Scenarium.',
                          es: 'Activa el selector de proyecto al inicio (Perfumería o Guion) y el acceso al editor Scenarium.',
                          de: 'Aktiviert das Startfenster zur Projektauswahl (Parfümerie oder Drehbuch) sowie den Wechsel zu Scenarium.',
                        })}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enableOtherTools}
                    onClick={() => onChangeEnableOtherTools?.(!enableOtherTools)}
                    className={`inline-flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors shrink-0 ${
                      enableOtherTools
                        ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                        : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#605E5C] hover:bg-white'
                    }`}
                  >
                    <span>
                      {enableOtherTools
                        ? tr(language, {
                            ru: 'Включено',
                            en: 'Enabled',
                            it: 'Attivo',
                            es: 'Activado',
                            de: 'Aktiviert',
                          })
                        : tr(language, {
                            ru: 'Выключено',
                            en: 'Disabled',
                            it: 'Disattivo',
                            es: 'Desactivado',
                            de: 'Deaktiviert',
                          })}
                    </span>
                    <span
                      className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors shrink-0 ${
                        enableOtherTools
                          ? 'bg-[var(--theme-accent)] justify-end'
                          : 'bg-[#D2D0CE] justify-start'
                      }`}
                    >
                      <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#EAEAE6] bg-[#FAF9F8] px-3.5 py-2.5 text-xs">
                  <span className="text-[#605E5C]">
                    {tr(language, {
                      ru: 'Показывать стартовый экран при запуске приложения.',
                      en: 'Show the start screen when the app launches.',
                      it: 'Mostra la schermata iniziale all’avvio dell’app.',
                      es: 'Mostrar la pantalla de inicio al abrir la aplicación.',
                      de: 'Startbildschirm beim Start der App anzeigen.',
                    })}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={showStartupScreen}
                    onClick={() => onChangeShowStartupScreen?.(!showStartupScreen)}
                    className={`inline-flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors shrink-0 ${
                      showStartupScreen
                        ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                        : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#605E5C] hover:bg-white'
                    }`}
                  >
                    <span>
                      {showStartupScreen
                        ? tr(language, {
                            ru: 'Включено',
                            en: 'Enabled',
                            it: 'Attivo',
                            es: 'Activado',
                            de: 'Aktiviert',
                          })
                        : tr(language, {
                            ru: 'Выключено',
                            en: 'Disabled',
                            it: 'Disattivo',
                            es: 'Desactivado',
                            de: 'Deaktiviert',
                          })}
                    </span>
                    <span
                      className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors shrink-0 ${
                        showStartupScreen
                          ? 'bg-[var(--theme-accent)] justify-end'
                          : 'bg-[#D2D0CE] justify-start'
                      }`}
                    >
                      <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>
                </div>

                {enableOtherTools && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#EAEAE6] bg-[#FAF9F8] px-3.5 py-2.5 text-xs">
                    <span className="text-[#605E5C]">
                      {tr(language, {
                        ru: 'Приветственное окно выбора проекта будет появляться при каждом запуске.',
                        en: 'The welcome workspace selector will appear on every startup.',
                        it: 'La finestra di scelta del progetto apparirà ad ogni avvio.',
                        es: 'La ventana de elección de proyecto aparecerá en cada inicio.',
                        de: 'Das Auswahlfenster erscheint nun bei jedem Programmstart.',
                      })}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {onOpenStartupLauncher && (
                        <button
                          type="button"
                          onClick={onOpenStartupLauncher}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>
                            {tr(language, {
                              ru: 'Открыть стартовое меню',
                              en: 'Open startup menu',
                              it: 'Apri menu iniziale',
                              es: 'Abrir menú inicial',
                              de: 'Startmenü öffnen',
                            })}
                          </span>
                        </button>
                      )}
                      {onOpenScenars && (
                        <button
                          type="button"
                          onClick={onOpenScenars}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] transition-colors whitespace-nowrap shrink-0"
                        >
                          <Feather className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {tr(language, {
                              ru: 'Перейти в Сценариум',
                              en: 'Open Scenarium',
                              it: 'Apri Scenarium',
                              es: 'Abrir Scenarium',
                              de: 'Scenarium öffnen',
                            })}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </section>

              {/* Base Perfume Concentrate Weight Setting */}
              <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Scale className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base font-semibold text-[#181917]">
                      {tr(language, {
                        ru: 'Базовый вес парфюмерного концентрата',
                        en: 'Default Perfume Concentrate Weight',
                        it: 'Peso base del concentrato',
                        es: 'Peso base del concentrado',
                        de: 'Basisgewicht des Parfümkonzentrats',
                      })}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#605E5C]">
                      {tr(language, {
                        ru: 'Используется по умолчанию при создании новых формул для расчёта граммов компонентов по их процентному соотношению в концентрате.',
                        en: 'Used as the starting batch target for new formulas to compute ingredient grams from concentrate percentages.',
                        it: 'Usato come peso predefinito per le nuove formule per calcolare i grammi dalle percentuali nel concentrato.',
                        es: 'Se usa como peso inicial en nuevas fórmulas para calcular los gramos según el porcentaje en el concentrado.',
                        de: 'Wird als Standard-Startgewicht neuer Formeln genutzt, um Grammwerte aus Prozentanteilen im Konzentrat zu berechnen.',
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-1.5 focus-within:border-[var(--theme-accent)] focus-within:bg-white">
                    <input
                      type="number"
                      min={0.5}
                      max={5000}
                      step="0.5"
                      value={defaultConcentrateGrams}
                      onChange={(e) => {
                        const next = Number(e.target.value);
                        if (Number.isFinite(next) && next > 0) {
                          onChangeDefaultConcentrateGrams?.(next);
                        }
                      }}
                      className="w-20 bg-transparent text-right font-mono text-sm font-semibold text-[#181917] focus:outline-none tabular-nums"
                      aria-label={tr(language, {
                        ru: 'Базовый вес парфюмерного концентрата (г)',
                        en: 'Default perfume concentrate weight (g)',
                        it: 'Peso base del concentrato (g)',
                        es: 'Peso base del concentrado (g)',
                        de: 'Basisgewicht des Parfümkonzentrats (g)',
                      })}
                    />
                    <span className="text-xs font-medium text-[#605E5C]">
                      {formatUnit('г', language)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[5, 10, 15, 20, 30, 50, 100].map((preset) => {
                      const active = Math.abs(defaultConcentrateGrams - preset) < 0.01;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => onChangeDefaultConcentrateGrams?.(preset)}
                          className={`rounded-md border px-2.5 py-1.5 font-mono text-xs transition-colors ${
                            active
                              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                              : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#323130] hover:bg-white'
                          }`}
                        >
                          {preset} {formatUnit('г', language)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Bottle Volume Presets Setting */}
              <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <FlaskConical className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-base font-semibold text-[#181917]">
                        {tr(language, {
                          ru: 'Настройка флаконов (объёмы, мл)',
                          en: 'Bottle Sizes (ml)',
                          it: 'Configurazione Flaconi (ml)',
                          es: 'Configuración de Frascos (ml)',
                          de: 'Flakon-Größen (ml)',
                        })}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#605E5C]">
                        {tr(language, {
                          ru: 'Список стандартных объёмов флаконов, из которого выбирается объём проекта на ленте инструментов.',
                          en: 'Standard bottle volumes available in the Ribbon bottle volume dropdown for projects.',
                          it: 'Elenco dei volumi standard dei flaconi selezionabili dalla barra multifunzione.',
                          es: 'Lista de volúmenes estándar de frascos disponibles en el selector de la cinta.',
                          de: 'Liste der Standard-Flakonvolumina für die Auswahl im Menüband.',
                        })}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onChangeBottleVolumesMl?.([...DEFAULT_BOTTLE_VOLUMES_ML])}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917] shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>
                      {tr(language, {
                        ru: 'По умолчанию',
                        en: 'Reset default',
                        it: 'Predefinito',
                        es: 'Por defecto',
                        de: 'Standard',
                      })}
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {bottleVolumesMl.map((vol) => (
                    <div
                      key={vol}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] pl-3 pr-1.5 py-1.5 font-mono text-xs font-semibold text-[#181917] tabular-nums"
                    >
                      <span>
                        {vol} {formatUnit('мл', language)}
                      </span>
                      {bottleVolumesMl.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            onChangeBottleVolumesMl?.(bottleVolumesMl.filter((v) => v !== vol))
                          }
                          aria-label={`${vol} ${formatUnit('мл', language)}`}
                          className="rounded p-0.5 text-[#797775] hover:bg-[#E1DFDD] hover:text-[#B91C1C] transition-colors"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-1.5 focus-within:border-[var(--theme-accent)] focus-within:bg-white">
                    <input
                      type="number"
                      min={1}
                      max={2000}
                      step="1"
                      value={newBottleMlDraft}
                      onChange={(e) => setNewBottleMlDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const val = Math.round(Number(newBottleMlDraft));
                          if (Number.isFinite(val) && val > 0 && val <= 2000) {
                            const next = Array.from(new Set([...bottleVolumesMl, val])).sort(
                              (a, b) => a - b
                            );
                            onChangeBottleVolumesMl?.(next);
                            setNewBottleMlDraft('');
                          }
                        }
                      }}
                      placeholder={tr(language, {
                        ru: 'Напр., 75',
                        en: 'e.g. 75',
                        it: 'es. 75',
                        es: 'ej. 75',
                        de: 'z. B. 75',
                      })}
                      className="w-24 bg-transparent font-mono text-xs text-[#181917] placeholder:text-[#8B8D87] focus:outline-none tabular-nums"
                    />
                    <span className="text-xs text-[#605E5C]">{formatUnit('мл', language)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const val = Math.round(Number(newBottleMlDraft));
                      if (Number.isFinite(val) && val > 0 && val <= 2000) {
                        const next = Array.from(new Set([...bottleVolumesMl, val])).sort(
                          (a, b) => a - b
                        );
                        onChangeBottleVolumesMl?.(next);
                        setNewBottleMlDraft('');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {tr(language, {
                        ru: 'Добавить флакон',
                        en: 'Add bottle',
                        it: 'Aggiungi flacone',
                        es: 'Añadir frasco',
                        de: 'Flakon hinzufügen',
                      })}
                    </span>
                  </button>
                </div>
              </section>

              {/* Language Switcher */}
              <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <Globe className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-base font-semibold text-[#181917]">{t.languageLabel}</h2>
                      <p className="mt-0.5 text-xs text-[#605E5C]">{t.languageDesc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeLanguage(detectSystemLanguage())}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-1.5 text-xs font-medium text-[#323130] hover:bg-white hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span>
                      {tr(language, {
                        ru: `Определить по системе (${detectSystemLanguage().toUpperCase()})`,
                        en: `Auto-detect system (${detectSystemLanguage().toUpperCase()})`,
                        it: `Rileva dal sistema (${detectSystemLanguage().toUpperCase()})`,
                        es: `Detectar del sistema (${detectSystemLanguage().toUpperCase()})`,
                        de: `Systemsprache erkennen (${detectSystemLanguage().toUpperCase()})`,
                      })}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {LANGUAGE_OPTIONS.map((item) => {
                    const active = language === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => onChangeLanguage(item.key)}
                        className={`flex items-center justify-between rounded-xl border p-4 text-left transition-colors ${
                          active
                            ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                            : 'border-[#E1DFDD] bg-[#FAF9F8] hover:bg-white'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-semibold text-[#181917]">{item.title}</div>
                          <div className="mt-0.5 text-xs text-[#605E5C]">
                            {item.sub[language]}
                          </div>
                        </div>
                        {active && (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--theme-accent)] text-white shrink-0">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* RF Shop Auto-Link Setting */}
              {(() => {
                const defaultStore = getDefaultSupplierStore(supplierStores);
                const enabledStores = supplierStores.filter((s) => s.enabled);
                return (
                  <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3">
                        <Store className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                        <div>
                          <h2 className="text-base font-semibold text-[#181917]">
                            {tr(language, {
                              ru: 'Автоматически добавлять ссылку на материал (магазин в РФ)',
                              en: 'Auto-fill material purchase link (Russian store)',
                              it: 'Inserisci automaticamente il link di acquisto (negozio RU)',
                              es: 'Autocompletar enlace de compra (tienda RU)',
                              de: 'Kauflink automatisch ergänzen (RU-Shop)',
                            })}
                          </h2>
                          <p className="mt-0.5 text-xs text-[#605E5C]">
                            {tr(language, {
                              ru: `Если включено, материалы без собственной ссылки автоматически получают ссылку для заказа из выбранного магазина по умолчанию (${defaultStore.name}).`,
                              en: `When enabled, materials without a custom purchase URL automatically get a search link from the selected default store (${defaultStore.name}).`,
                              it: `Se attivo, i materiali senza URL personalizzato ricevono automaticamente il link dal negozio predefinito (${defaultStore.name}).`,
                              es: `Si está activo, los materiales sin enlace personalizado obtienen el enlace de la tienda predeterminada (${defaultStore.name}).`,
                              de: `Wenn aktiv, erhalten Rohstoffe ohne eigenen Link automatisch einen Suchlink zum Standard-Shop (${defaultStore.name}).`,
                            })}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={autoFillRfShopUrl}
                        onClick={() => onChangeAutoFillRfShopUrl?.(!autoFillRfShopUrl)}
                        className={`inline-flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors shrink-0 ${
                          autoFillRfShopUrl
                            ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                            : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#605E5C] hover:bg-white'
                        }`}
                      >
                        <span>
                          {autoFillRfShopUrl
                            ? tr(language, {
                                ru: 'Включено',
                                en: 'Enabled',
                                it: 'Attivo',
                                es: 'Activado',
                                de: 'Aktiviert',
                              })
                            : tr(language, {
                                ru: 'Выключено',
                                en: 'Disabled',
                                it: 'Disattivo',
                                es: 'Desactivado',
                                de: 'Deaktiviert',
                              })}
                        </span>
                        <span
                          className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors shrink-0 ${
                            autoFillRfShopUrl
                              ? 'bg-[var(--theme-accent)] justify-end'
                              : 'bg-[#D2D0CE] justify-start'
                          }`}
                        >
                          <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
                        </span>
                      </button>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-[#EAEAE6] bg-[#FAF9F8] px-3.5 py-2.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="text-[#605E5C]">
                          {tr(language, {
                            ru: 'Магазин по умолчанию:',
                            en: 'Default store:',
                            it: 'Negozio predefinito:',
                            es: 'Tienda predeterminada:',
                            de: 'Standard-Shop:',
                          })}
                        </span>
                        {enabledStores.length > 0 && onChangeSupplierStores && (
                          <UnifiedSelect
                            value={defaultStore.id}
                            onChange={(e) => {
                              const nextId = e.target.value;
                              onChangeSupplierStores(
                                supplierStores.map((s) => ({
                                  ...s,
                                  isDefault: s.id === nextId,
                                  enabled: s.id === nextId ? true : s.enabled,
                                }))
                              );
                            }}
                            className="rounded-md border border-[#E1DFDD] bg-white px-2.5 py-1 text-xs font-medium text-[#181917]"
                          >
                            {enabledStores.map((st) => (
                              <option key={st.id} value={st.id}>
                                {st.name}
                              </option>
                            ))}
                          </UnifiedSelect>
                        )}
                        <a
                          href={buildSupplierSearchUrl(defaultStore, '')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono font-medium text-[var(--theme-accent)] hover:underline truncate max-w-xs"
                        >
                          <span>{defaultStore.baseUrl}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </a>
                      </div>
                    </div>

                    {/* Embedded Stores & Suppliers Manager inside Settings */}
                    <div id="settings-suppliers-section" className="pt-2 border-t border-[#EDEBE9]">
                      <SupplierStoresManager
                        stores={supplierStores}
                        onChangeStores={(next) => onChangeSupplierStores?.(next)}
                        ingredients={ingredients}
                        purchases={purchases}
                        language={language}
                        autoFillRfShopUrl={autoFillRfShopUrl}
                        onChangeAutoFillRfShopUrl={onChangeAutoFillRfShopUrl}
                        onToast={onToast}
                      />
                    </div>
                  </section>
                );
              })()}

              {/* Currency Switcher */}
              <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Coins className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base font-semibold text-[#181917]">{t.currencyLabel}</h2>
                    <p className="mt-0.5 text-xs text-[#605E5C]">{t.currencyDesc}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {CURRENCY_OPTIONS.map((opt) => {
                    const active = currency === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => onChangeCurrency(opt.code)}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                          active
                            ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                            : 'border-[#E1DFDD] bg-[#FAF9F8] hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E1DFDD] bg-white font-mono text-sm font-bold text-[var(--theme-accent)] shrink-0">
                            {opt.symbol}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-[#181917]">
                              {opt.labels[language]}
                            </div>
                            <div className="font-mono text-[11px] text-[#605E5C]">{opt.code}</div>
                          </div>
                        </div>
                        {active && (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--theme-accent)] text-white shrink-0">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Appearance Mode (Light / Dark) */}
              <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                <div className="flex items-start gap-3">
                  {colorMode === 'dark' ? (
                    <Moon className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                  ) : (
                    <Sun className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h2 className="text-base font-semibold text-[#181917]">{t.appearanceLabel}</h2>
                    <p className="mt-0.5 text-xs text-[#605E5C]">{t.appearanceDesc}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        key: 'light',
                        title: t.lightTitle,
                        sub: t.lightDesc,
                        Icon: Sun,
                      },
                      {
                        key: 'dark',
                        title: t.darkTitle,
                        sub: t.darkDesc,
                        Icon: Moon,
                      },
                    ] as { key: ColorMode; title: string; sub: string; Icon: typeof Sun }[]
                  ).map(({ key, title, sub, Icon }) => {
                    const active = colorMode === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onChangeColorMode(key)}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
                          active
                            ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                            : 'border-[#E1DFDD] bg-[#FAF9F8] hover:bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border shrink-0 ${
                              key === 'dark'
                                ? 'border-[#3F3F46] bg-[#18181B] text-[#FBBF24]'
                                : 'border-[#E4E4E0] bg-[#FFFFFF] text-[#D97706]'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#181917]">{title}</div>
                            <div className="mt-0.5 text-xs text-[#605E5C]">{sub}</div>
                          </div>
                        </div>
                        {active && (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--theme-accent)] text-white shrink-0">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Theme Color Switcher */}
              <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Palette className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base font-semibold text-[#181917]">{t.themeLabel}</h2>
                    <p className="mt-0.5 text-xs text-[#605E5C]">{t.themeDesc}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {THEME_COLOR_OPTIONS.map((opt) => {
                    const active = themeColor === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => onChangeThemeColor(opt.key)}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                          active
                            ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                            : 'border-[#E1DFDD] bg-[#FAF9F8] hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`h-7 w-7 rounded-full shrink-0 border border-black/10 dark:border-white/20 ${opt.swatchClass}`}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-[#181917]">
                              {opt.labels[language]}
                            </div>
                            <div className="font-mono text-[11px] text-[#605E5C]">{opt.hex}</div>
                          </div>
                        </div>
                        {active && (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--theme-accent)] text-white shrink-0">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Home Page Sections Visibility */}
              <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <LayoutGrid className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-base font-semibold text-[#181917]">
                        {t.homeSectionsLabel}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#605E5C]">{t.homeSectionsDesc}</p>
                    </div>
                  </div>
                  {(!homeSections.showMacerationNotifications ||
                    !homeSections.showLowStockIngredients ||
                    !homeSections.showQuickAccess ||
                    !homeSections.showRecentProjects ||
                    !homeSections.showRecentNotes) && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeHomeSections({
                          showMacerationNotifications: true,
                          showLowStockIngredients: true,
                          showQuickAccess: true,
                          showRecentProjects: true,
                          showRecentNotes: true,
                        })
                      }
                      className="text-xs font-medium text-[var(--theme-accent)] hover:underline whitespace-nowrap shrink-0"
                    >
                      {t.homeSectionsShowAll}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        key: 'showMacerationNotifications',
                        title: t.hsMacerationTitle,
                        sub: t.hsMacerationDesc,
                        Icon: BellRing,
                      },
                      {
                        key: 'showLowStockIngredients',
                        title: t.hsLowStockTitle,
                        sub: t.hsLowStockDesc,
                        Icon: FlaskConical,
                      },
                      {
                        key: 'showQuickAccess',
                        title: t.hsQuickAccessTitle,
                        sub: t.hsQuickAccessDesc,
                        Icon: FolderKanban,
                      },
                      {
                        key: 'showRecentProjects',
                        title: t.hsProjectsTitle,
                        sub: t.hsProjectsDesc,
                        Icon: FileText,
                      },
                      {
                        key: 'showRecentNotes',
                        title: t.hsNotesTitle,
                        sub: t.hsNotesDesc,
                        Icon: NotebookPen,
                      },
                    ] as {
                      key: keyof HomeSectionsSettings;
                      title: string;
                      sub: string;
                      Icon: typeof BellRing;
                    }[]
                  ).map(({ key, title, sub, Icon }) => {
                    const active = homeSections[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        role="switch"
                        aria-checked={active}
                        onClick={() => onChangeHomeSections({ [key]: !active })}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
                          active
                            ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                            : 'border-[#E1DFDD] bg-[#FAF9F8] hover:bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border shrink-0 ${
                              active
                                ? 'border-[var(--theme-accent)] bg-white text-[var(--theme-accent)]'
                                : 'border-[#E1DFDD] bg-white text-[#797775]'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#181917]">{title}</div>
                            <div className="mt-0.5 text-[11px] leading-relaxed text-[#605E5C]">
                              {sub}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors shrink-0 ${
                            active ? 'bg-[var(--theme-accent)] justify-end' : 'bg-[#D2D0CE] justify-start'
                          }`}
                        >
                          <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Project Authors & Credits (Bottom of Settings) */}
              <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                <div className="flex items-start justify-between gap-4 border-b border-[#EDEBE9] pb-4">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] border border-[var(--theme-accent)]/20 shrink-0">
                      <FlaskConical className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="font-serif text-lg font-semibold text-[#181917]">
                        {tr(language, {
                          ru: 'Авторы проекта',
                          en: 'Project Authors',
                          it: 'Autori del progetto',
                          es: 'Autores del proyecto',
                          de: 'Projektautoren',
                        })}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#605E5C]">
                        {tr(language, {
                          ru: 'Лабораторная среда создания ароматов, аналитики формул и учёта сырья Atelier Essences',
                          en: 'Atelier Essences laboratory environment for fragrance formulation, olfactory analytics, and raw material management',
                          it: 'Ambiente di laboratorio Atelier Essences per formulazione profumi, analisi olfattiva e gestione materie prime',
                          es: 'Entorno de laboratorio Atelier Essences para formulación de fragancias, analítica olfativa y gestión de materias primas',
                          de: 'Atelier Essences Laborumgebung für Parfümformulierung, Duftanalytik und Rohstoffverwaltung',
                        })}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-md border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1 font-mono text-[11px] font-medium text-[#605E5C] shrink-0">
                    Atelier Essences · Studio Edition
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#E1DFDD] bg-[#FAF9F8] p-4 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#181917]">
                          {tr(language, {
                            ru: 'Цвентух',
                            en: 'Tsventukh',
                            it: 'Tsventukh',
                            es: 'Tsventukh',
                            de: 'Tsventukh',
                          })}
                        </span>
                        <span className="rounded border border-[var(--theme-accent)]/30 bg-[var(--theme-accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--theme-accent)]">
                          {tr(language, {
                            ru: 'Основатель и автор идеи',
                            en: 'Founder & Creator',
                            it: 'Fondatore e Ideatore',
                            es: 'Fundador y Creador',
                            de: 'Gründer & Ideengeber',
                          })}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[#605E5C]">
                        {tr(language, {
                          ru: 'Идея, парфюмерная методология, структура лабораторного воркспейса, формулы и направление развития проекта.',
                          en: 'Concept, perfumery methodology, laboratory workspace structure, formulas, and product vision.',
                          it: 'Concetto, metodologia profumiera, struttura dello spazio di lavoro, formule e direzione del progetto.',
                          es: 'Concepto, metodología perfumista, estructura del espacio de laboratorio, fórmulas y visión del proyecto.',
                          de: 'Konzept, Parfümerie-Methodik, Labor-Workspace-Struktur, Formeln und Produktvision.',
                        })}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[#EDEBE9] flex items-center justify-between text-[11px] text-[#605E5C]">
                      <span className="font-mono">xitatun@gmail.com</span>
                      <span>Atelier Essences</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E1DFDD] bg-[#FAF9F8] p-4 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#181917]">
                          {tr(language, {
                            ru: 'Цифровой инженер-архитектор Atelier Essences',
                            en: 'Atelier Essences Lead Systems Architect',
                            it: 'Architetto di Sistema Atelier Essences',
                            es: 'Arquitecto de Sistemas Atelier Essences',
                            de: 'Atelier Essences Systemarchitekt',
                          })}
                        </span>
                        <span className="rounded border border-[#D2D0CE] bg-white px-2 py-0.5 text-[10px] font-medium text-[#323130]">
                          {tr(language, {
                            ru: 'Соавтор и разработка',
                            en: 'Co-Author & Engineering',
                            it: 'Co-autore e Ingegneria',
                            es: 'Coautor e Ingeniería',
                            de: 'Mitautor & Engineering',
                          })}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[#605E5C]">
                        {tr(language, {
                          ru: 'Проектирование интерфейса, алгоритмы ольфакторных паспортов и субстантивности, расчёт IFRA 51, тепловая карта дозировок и оптимизация архитектуры.',
                          en: 'Interface architecture, olfactory passport & substantivity algorithms, IFRA 51 compliance engine, dosage heatmap, and system optimization.',
                          it: 'Architettura interfaccia, algoritmi passaporti olfattivi e sostantività, motore IFRA 51, mappa termica dosaggi e ottimizzazione.',
                          es: 'Arquitectura de interfaz, algoritmos de pasaportes olfativos y sustantividad, motor IFRA 51, mapa de calor de dosis y optimización.',
                          de: 'Interface-Architektur, Duftpass- & Substantivitäts-Algorithmen, IFRA-51-Prüfung, Dosierungs-Heatmap und Systemoptimierung.',
                        })}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[#EDEBE9] flex items-center justify-between text-[11px] text-[#605E5C]">
                      <span className="font-mono">Core Olfactory Engine</span>
                      <span>2025–2026</span>
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onOpenFile(file);
            e.target.value = '';
            onClose();
          }
        }}
      />
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            (onImportFile || onOpenFile)(file);
            e.target.value = '';
            onClose();
          }
        }}
      />
    </div>
  );
}
