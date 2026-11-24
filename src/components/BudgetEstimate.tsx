import {
  BarChart3,
  Clock,
  FileSpreadsheet,
  FileText,
  PackageCheck,
  Plus,
  Search,
  ShoppingBag,
  Table2,
  Trash2,
  Truck,
} from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  BUDGET_CATEGORY_LABELS,
  DEFAULT_VIEW_SETTINGS,
  EQUIPMENT_BOTTLE_CATEGORIES,
  formatUnit,
  getBudgetCategoryLabel,
  getCurrencySymbol,
} from '../data/constants';
import { tr } from '../data/i18n';
import type {
  AppCurrency,
  AppLanguage,
  BudgetCategory,
  Ingredient,
  MeasurementUnit,
  PerfumeProject,
  ProjectEstimateItem,
  PurchaseRecord,
  SupplierStore,
  ViewSettings,
} from '../types/perfume';
import {
  formatCurrencyDecimal,
  formatCurrencyRub,
  getIngredientUnitPriceForUnit,
} from '../utils/calculations';
import { exportPdfHostSheets } from '../utils/pdfDocumentExport';
import { DEFAULT_SUPPLIER_STORES } from '../utils/shopLinks';
import { generateId, todayIsoDate } from '../utils/storage';
import { BottleCostCalculator } from './BottleCostCalculator';
import { BudgetCostCharts } from './BudgetCostCharts';
import { SolventDilutionCalculator } from './SolventDilutionCalculator';
import { UnifiedSelect } from './UnifiedSelect';

interface BudgetEstimateProps {
  projects: PerfumeProject[];
  ingredients: Ingredient[];
  estimates: ProjectEstimateItem[];
  purchases: PurchaseRecord[];
  viewSettings?: ViewSettings;
  language?: AppLanguage;
  currency?: AppCurrency;
  onAddEstimateItem: (item: ProjectEstimateItem) => void;
  onDeleteEstimateItem: (id: string) => void;
  onAddPurchaseRecord: (record: PurchaseRecord) => void;
  onDeletePurchaseRecord: (id: string) => void;
  onUpdateProject?: (updated: PerfumeProject) => void;
  onToast?: (message: string) => void;
  supplierStores?: SupplierStore[];
}

type BudgetSubTab =
  | 'purchases'
  | 'estimates'
  | 'equipment_bottles'
  | 'charts'
  | 'calculator'
  | 'dilution';

type ProcurementStatusKind = 'pending' | 'in_stock' | 'in_transit';

const COMPACT_TABLE_STORAGE_KEY = 'atelier_budget_compact_table_v1';

interface BudgetText {
  notSpecified: string;
  pageTitle: string;
  pageDescription: string;
  tabEstimates: (n: number) => string;
  tabPurchases: (n: number) => string;
  tabEquipmentBottles: (n: number) => string;
  tabCalculator: string;
  tabDilution: string;
  kpiPlannedTitle: string;
  kpiEstimateItems: string;
  kpiActualTitle: string;
  kpiJournalRecords: string;
  kpiVarianceTitle: string;
  withinBudget: string;
  overBudget: string;
  reconciliationTitle: string;
  filterEstimatesByProject: string;
  allProjects: string;
  colProject: string;
  colIngredientItem: string;
  colPlanQty: string;
  colPlanTotal: string;
  colBoughtActual: string;
  colRemainingDiff: string;
  colStatus: string;
  colActions: string;
  atPricePrefix: string;
  needPrefix: string;
  completeStatus: string;
  coveredStatus: string;
  partialStatus: string;
  pendingStatus: string;
  logPurchaseBtn: string;
  deleteItemAria: (name: string) => string;
  noEstimateItems: string;
  quickPurchaseTitle: (name: string) => string;
  cancel: string;
  qtyWithUnit: (unit: string) => string;
  pricePerUnit: (unit: string, sym: string) => string;
  supplier: string;
  storeNamePlaceholder: string;
  purchaseDate: string;
  recordPurchaseBtn: string;
  addEstimateTitle: string;
  selectProject: string;
  chooseFromCatalog: string;
  ingOrPackPlaceholder: string;
  requiredLabel: string;
  unitLabel: string;
  planPricePerUnit: (sym: string) => string;
  commentLabel: string;
  notePlaceholder: string;
  addBtn: string;
  recordActualTitle: string;
  purchasedItemPlaceholder: string;
  purchaseCategoryAria: string;
  noProjectLink: string;
  linkToEstimate: string;
  quantityLabel: string;
  pricePerUnitShort: (sym: string) => string;
  storePlaceholder: string;
  saveBtn: string;
  masterJournalTitle: string;
  showingPurchases: (shown: number, total: number) => string;
  ingredientSearchPlaceholder: string;
  filterBySupplierAria: string;
  allSuppliers: string;
  filterByProjectAria: string;
  fromLabel: string;
  toLabel: string;
  colDate: string;
  colIngredient: string;
  colSupplier: string;
  colQty: string;
  colPriceUnit: string;
  colTotal: string;
  generalStock: string;
  deletePurchaseAria: (name: string) => string;
  noPurchasesMatch: string;
  bottlesVialsTitle: string;
  scalesEquipmentTitle: string;
  packagingCapsTitle: string;
  purchasesCountWord: string;
  logEqBottleTitle: string;
  categoryAria: string;
  eqNamePlaceholder: string;
  generalStudioOption: string;
  pricePerPiece: (sym: string) => string;
  supplierStoreLabel: string;
  supplierPlaceholder: string;
  eqNotesPlaceholder: string;
  plannedEqTitle: string;
  planWord: string;
  boughtWord: string;
  fillFormBtn: string;
  eqJournalTitle: string;
  showingRecords: (shown: number, total: number) => string;
  filterAll: string;
  filterBottles: string;
  filterEquipment: string;
  filterPackaging: string;
  searchEqPlaceholder: string;
  colItemCategory: string;
  generalStudioShort: string;
  noEqPurchases: string;
}

const BUDGET_TEXT: Record<AppLanguage, BudgetText> = {
  ru: {
    notSpecified: 'Не указан',
    pageTitle: 'Смета и журнал закупок',
    pageDescription: 'Планирование бюджета проектов, фиксация фактических покупок и сопоставление план/факт.',
    tabEstimates: (n) => `Сметы проектов (${n})`,
    tabPurchases: (n) => `Журнал покупок (${n})`,
    tabEquipmentBottles: (n) => `Оборудование и флаконы (${n})`,
    tabCalculator: 'Калькулятор флакона',
    tabDilution: 'Калькулятор растворителя',
    kpiPlannedTitle: 'План по сметам',
    kpiEstimateItems: 'позиций в смете',
    kpiActualTitle: 'Фактические закупки',
    kpiJournalRecords: 'записей в журнале',
    kpiVarianceTitle: 'Отклонение от сметы',
    withinBudget: 'В рамках сметы',
    overBudget: 'Превышение плана',
    reconciliationTitle: 'Смета и сверка закупок',
    filterEstimatesByProject: 'Фильтр сметы по проекту',
    allProjects: 'Все проекты',
    colProject: 'Проект',
    colIngredientItem: 'Ингредиент / Позиция',
    colPlanQty: 'План кол-во',
    colPlanTotal: 'План сумма',
    colBoughtActual: 'Куплено (Факт)',
    colRemainingDiff: 'Остаток / Разница',
    colStatus: 'Статус',
    colActions: 'Действия',
    atPricePrefix: 'по',
    needPrefix: 'Ещё',
    completeStatus: 'Укомплектовано',
    coveredStatus: 'Закрыто',
    partialStatus: 'Частично',
    pendingStatus: 'Ожидает закупки',
    logPurchaseBtn: 'Внести покупку',
    deleteItemAria: (name) => `Удалить позицию ${name}`,
    noEstimateItems: 'Позиций в смете пока нет. Добавьте первый пункт ниже.',
    quickPurchaseTitle: (name) => `Фиксация фактической закупки для сметы: ${name}`,
    cancel: 'Отмена',
    qtyWithUnit: (unit) => `Количество (${unit})`,
    pricePerUnit: (unit, sym) => `Цена за 1 ${unit} (${sym})`,
    supplier: 'Поставщик',
    storeNamePlaceholder: 'Название...',
    purchaseDate: 'Дата покупки',
    recordPurchaseBtn: 'Записать покупку',
    addEstimateTitle: 'Добавить позицию в смету проекта',
    selectProject: 'Выберите проект...',
    chooseFromCatalog: 'Выбрать из базы ингредиентов...',
    ingOrPackPlaceholder: 'Название ингредиента / тары...',
    requiredLabel: 'Требуется',
    unitLabel: 'Ед. изм.',
    planPricePerUnit: (sym) => `План цена/ед. (${sym})`,
    commentLabel: 'Комментарий',
    notePlaceholder: 'Пояснение...',
    addBtn: 'Добавить',
    recordActualTitle: 'Зафиксировать фактическую закупку',
    purchasedItemPlaceholder: 'Название купленной позиции *',
    purchaseCategoryAria: 'Категория закупки',
    noProjectLink: 'Без привязки к проекту (общий запас)',
    linkToEstimate: 'Связать с позицией сметы...',
    quantityLabel: 'Количество',
    pricePerUnitShort: (sym) => `Цена за ед. (${sym})`,
    storePlaceholder: 'Магазин...',
    saveBtn: 'Сохранить',
    masterJournalTitle: 'Общий журнал покупок',
    showingPurchases: (shown, total) => `Показано ${shown} из ${total} покупок · Сумма выборки: `,
    ingredientSearchPlaceholder: 'Ингредиент...',
    filterBySupplierAria: 'Фильтр по поставщику',
    allSuppliers: 'Все поставщики',
    filterByProjectAria: 'Фильтр по проекту',
    fromLabel: 'От',
    toLabel: 'До',
    colDate: 'Дата',
    colIngredient: 'Ингредиент',
    colSupplier: 'Поставщик',
    colQty: 'Кол-во',
    colPriceUnit: 'Цена/ед.',
    colTotal: 'Итого',
    generalStock: 'Общий запас',
    deletePurchaseAria: (name) => `Удалить запись о покупке ${name}`,
    noPurchasesMatch: 'По выбранным фильтрам закупок не найдено.',
    bottlesVialsTitle: 'Флаконы и фиолки',
    scalesEquipmentTitle: 'Весы и оборудование',
    packagingCapsTitle: 'Упаковка и этикетки',
    purchasesCountWord: 'закупок',
    logEqBottleTitle: 'Закупка оборудования, флаконов или упаковки',
    categoryAria: 'Категория',
    eqNamePlaceholder: 'Напр.: Флаконы 30 мл, весы 0.001 г, пипетки *',
    generalStudioOption: 'Общее для мастерской (без проекта)',
    pricePerPiece: (sym) => `Цена за шт. (${sym})`,
    supplierStoreLabel: 'Магазин / Поставщик',
    supplierPlaceholder: 'Поставщик...',
    eqNotesPlaceholder: 'Примечание (горлышко 18/415, цвет спрея, калибровка и т.п.)...',
    plannedEqTitle: 'Запланировано в сметах проектов (флаконы и оснащение)',
    planWord: 'План',
    boughtWord: 'куплено',
    fillFormBtn: 'Подставить в форму',
    eqJournalTitle: 'Закупки оборудования, флаконов и упаковки',
    showingRecords: (shown, total) => `Показано ${shown} из ${total} записей · Итого: `,
    filterAll: 'Все',
    filterBottles: 'Флаконы',
    filterEquipment: 'Оборудование',
    filterPackaging: 'Упаковка',
    searchEqPlaceholder: 'Поиск флаконов, весов, коробок...',
    colItemCategory: 'Позиция и категория',
    generalStudioShort: 'Общее оснащение',
    noEqPurchases: 'Закупок оборудования, флаконов или упаковки пока нет.',
  },
  en: {
    notSpecified: 'Not specified',
    pageTitle: 'Estimates & Purchase Journal',
    pageDescription: 'Project budget planning, actual purchase tracking, and plan vs. actual reconciliation.',
    tabEstimates: (n) => `Project Estimates (${n})`,
    tabPurchases: (n) => `Purchase Journal (${n})`,
    tabEquipmentBottles: (n) => `Equipment & Bottles (${n})`,
    tabCalculator: 'Bottle Calculator',
    tabDilution: 'Solvent Dilution',
    kpiPlannedTitle: 'Planned estimates',
    kpiEstimateItems: 'estimate items',
    kpiActualTitle: 'Actual purchases',
    kpiJournalRecords: 'journal records',
    kpiVarianceTitle: 'Budget variance',
    withinBudget: 'Within budget',
    overBudget: 'Over planned budget',
    reconciliationTitle: 'Estimates & Procurement Reconciliation',
    filterEstimatesByProject: 'Filter estimates by project',
    allProjects: 'All projects',
    colProject: 'Project',
    colIngredientItem: 'Ingredient / Item',
    colPlanQty: 'Plan qty',
    colPlanTotal: 'Plan total',
    colBoughtActual: 'Bought (Actual)',
    colRemainingDiff: 'Remaining / Diff',
    colStatus: 'Status',
    colActions: 'Actions',
    atPricePrefix: '@',
    needPrefix: 'Need',
    completeStatus: 'Complete',
    coveredStatus: 'Covered',
    partialStatus: 'Partial',
    pendingStatus: 'Pending',
    logPurchaseBtn: 'Log purchase',
    deleteItemAria: (name) => `Delete item ${name}`,
    noEstimateItems: 'No estimate items yet. Add the first item below.',
    quickPurchaseTitle: (name) => `Record actual purchase for estimate: ${name}`,
    cancel: 'Cancel',
    qtyWithUnit: (unit) => `Quantity (${unit})`,
    pricePerUnit: (unit, sym) => `Price per 1 ${unit} (${sym})`,
    supplier: 'Supplier',
    storeNamePlaceholder: 'Store name...',
    purchaseDate: 'Purchase date',
    recordPurchaseBtn: 'Record purchase',
    addEstimateTitle: 'Add item to project estimate',
    selectProject: 'Select project...',
    chooseFromCatalog: 'Choose from ingredient catalog...',
    ingOrPackPlaceholder: 'Ingredient or packaging name...',
    requiredLabel: 'Required',
    unitLabel: 'Unit',
    planPricePerUnit: (sym) => `Plan price/unit (${sym})`,
    commentLabel: 'Comment',
    notePlaceholder: 'Note...',
    addBtn: 'Add',
    recordActualTitle: 'Record Actual Purchase',
    purchasedItemPlaceholder: 'Purchased item name *',
    purchaseCategoryAria: 'Purchase category',
    noProjectLink: 'No project link (general stock)',
    linkToEstimate: 'Link to estimate item...',
    quantityLabel: 'Quantity',
    pricePerUnitShort: (sym) => `Price/unit (${sym})`,
    storePlaceholder: 'Store...',
    saveBtn: 'Save',
    masterJournalTitle: 'Master Purchase Journal',
    showingPurchases: (shown, total) => `Showing ${shown} of ${total} purchases · Filtered total: `,
    ingredientSearchPlaceholder: 'Ingredient...',
    filterBySupplierAria: 'Filter by supplier',
    allSuppliers: 'All suppliers',
    filterByProjectAria: 'Filter by project',
    fromLabel: 'From',
    toLabel: 'To',
    colDate: 'Date',
    colIngredient: 'Ingredient',
    colSupplier: 'Supplier',
    colQty: 'Qty',
    colPriceUnit: 'Price/unit',
    colTotal: 'Total',
    generalStock: 'General stock',
    deletePurchaseAria: (name) => `Delete purchase record ${name}`,
    noPurchasesMatch: 'No purchases match the selected filters.',
    bottlesVialsTitle: 'Bottles & Vials',
    scalesEquipmentTitle: 'Scales & Lab Equipment',
    packagingCapsTitle: 'Packaging, Caps & Labels',
    purchasesCountWord: 'purchases',
    logEqBottleTitle: 'Log Equipment or Bottle Purchase',
    categoryAria: 'Category',
    eqNamePlaceholder: 'e.g., 30 ml spray bottles, 0.001 g scale *',
    generalStudioOption: 'General studio / All projects',
    pricePerPiece: (sym) => `Price/unit (${sym})`,
    supplierStoreLabel: 'Supplier',
    supplierPlaceholder: 'Store...',
    eqNotesPlaceholder: 'Details (neck size 18/415, atomizer color, scale precision...)',
    plannedEqTitle: 'Planned Bottles & Equipment in Estimates',
    planWord: 'Plan',
    boughtWord: 'bought',
    fillFormBtn: 'Fill form',
    eqJournalTitle: 'Equipment, Bottles & Packaging Journal',
    showingRecords: (shown, total) => `Showing ${shown} of ${total} records · Total: `,
    filterAll: 'All',
    filterBottles: 'Bottles',
    filterEquipment: 'Equipment',
    filterPackaging: 'Packaging',
    searchEqPlaceholder: 'Search bottles, scales, boxes...',
    colItemCategory: 'Item & Category',
    generalStudioShort: 'General studio',
    noEqPurchases: 'No equipment or bottle purchases recorded yet.',
  },
  it: {
    notSpecified: 'Non specificato',
    pageTitle: 'Preventivi e Registro Acquisti',
    pageDescription: 'Pianificazione del budget dei progetti, tracciamento acquisti e confronto previsto/effettivo.',
    tabEstimates: (n) => `Preventivi progetti (${n})`,
    tabPurchases: (n) => `Registro acquisti (${n})`,
    tabEquipmentBottles: (n) => `Attrezzature e Flaconi (${n})`,
    tabCalculator: 'Calcolatore Flacone',
    tabDilution: 'Diluizione Solvente',
    kpiPlannedTitle: 'Preventivo pianificato',
    kpiEstimateItems: 'voci in preventivo',
    kpiActualTitle: 'Acquisti effettivi',
    kpiJournalRecords: 'voci a registro',
    kpiVarianceTitle: 'Scostamento budget',
    withinBudget: 'Entro il budget',
    overBudget: 'Oltre il preventivo',
    reconciliationTitle: 'Preventivi e Riconciliazione Acquisti',
    filterEstimatesByProject: 'Filtra preventivi per progetto',
    allProjects: 'Tutti i progetti',
    colProject: 'Progetto',
    colIngredientItem: 'Ingrediente / Voce',
    colPlanQty: 'Qtà prevista',
    colPlanTotal: 'Totale previsto',
    colBoughtActual: 'Acquistato (Reale)',
    colRemainingDiff: 'Residuo / Diff.',
    colStatus: 'Stato',
    colActions: 'Azioni',
    atPricePrefix: 'a',
    needPrefix: 'Mancano',
    completeStatus: 'Completo',
    coveredStatus: 'Coperto',
    partialStatus: 'Parziale',
    pendingStatus: 'In attesa',
    logPurchaseBtn: 'Registra acquisto',
    deleteItemAria: (name) => `Elimina voce ${name}`,
    noEstimateItems: 'Nessuna voce in preventivo. Aggiungi la prima voce qui sotto.',
    quickPurchaseTitle: (name) => `Registra acquisto effettivo per preventivo: ${name}`,
    cancel: 'Annulla',
    qtyWithUnit: (unit) => `Quantità (${unit})`,
    pricePerUnit: (unit, sym) => `Prezzo per 1 ${unit} (${sym})`,
    supplier: 'Fornitore',
    storeNamePlaceholder: 'Nome negozio...',
    purchaseDate: 'Data acquisto',
    recordPurchaseBtn: 'Salva acquisto',
    addEstimateTitle: 'Aggiungi voce al preventivo del progetto',
    selectProject: 'Seleziona progetto...',
    chooseFromCatalog: 'Scegli dal catalogo ingredienti...',
    ingOrPackPlaceholder: 'Nome ingrediente o flacone...',
    requiredLabel: 'Richiesto',
    unitLabel: 'Unità',
    planPricePerUnit: (sym) => `Prezzo prev./unità (${sym})`,
    commentLabel: 'Commento',
    notePlaceholder: 'Nota...',
    addBtn: 'Aggiungi',
    recordActualTitle: 'Registra Acquisto Effettivo',
    purchasedItemPlaceholder: 'Nome articolo acquistato *',
    purchaseCategoryAria: 'Categoria acquisto',
    noProjectLink: 'Nessun progetto (scorta generale)',
    linkToEstimate: 'Collega a voce di preventivo...',
    quantityLabel: 'Quantità',
    pricePerUnitShort: (sym) => `Prezzo/unità (${sym})`,
    storePlaceholder: 'Negozio...',
    saveBtn: 'Salva',
    masterJournalTitle: 'Registro Generale Acquisti',
    showingPurchases: (shown, total) => `Mostrati ${shown} di ${total} acquisti · Totale filtro: `,
    ingredientSearchPlaceholder: 'Ingrediente...',
    filterBySupplierAria: 'Filtra per fornitore',
    allSuppliers: 'Tutti i fornitori',
    filterByProjectAria: 'Filtra per progetto',
    fromLabel: 'Da',
    toLabel: 'A',
    colDate: 'Data',
    colIngredient: 'Ingrediente',
    colSupplier: 'Fornitore',
    colQty: 'Qtà',
    colPriceUnit: 'Prezzo/u.',
    colTotal: 'Totale',
    generalStock: 'Scorta generale',
    deletePurchaseAria: (name) => `Elimina acquisto ${name}`,
    noPurchasesMatch: 'Nessun acquisto corrisponde ai filtri selezionati.',
    bottlesVialsTitle: 'Flaconi e Fiale',
    scalesEquipmentTitle: 'Bilance e Attrezzature',
    packagingCapsTitle: 'Packaging, Tappi ed Etichette',
    purchasesCountWord: 'acquisti',
    logEqBottleTitle: 'Registra Acquisto Attrezzature o Flaconi',
    categoryAria: 'Categoria',
    eqNamePlaceholder: 'Es. Flaconi spray 30 ml, bilancia 0.001 g *',
    generalStudioOption: 'Generale laboratorio / Tutti i progetti',
    pricePerPiece: (sym) => `Prezzo/unità (${sym})`,
    supplierStoreLabel: 'Fornitore',
    supplierPlaceholder: 'Negozio...',
    eqNotesPlaceholder: 'Dettagli (collo 18/415, colore spray, calibrazione...)',
    plannedEqTitle: 'Flaconi e Attrezzature Pianificati nei Preventivi',
    planWord: 'Piano',
    boughtWord: 'acquistato',
    fillFormBtn: 'Compila modulo',
    eqJournalTitle: 'Registro Attrezzature, Flaconi e Packaging',
    showingRecords: (shown, total) => `Mostrate ${shown} di ${total} voci · Totale: `,
    filterAll: 'Tutti',
    filterBottles: 'Flaconi',
    filterEquipment: 'Attrezzature',
    filterPackaging: 'Packaging',
    searchEqPlaceholder: 'Cerca flaconi, bilance, scatole...',
    colItemCategory: 'Voce e Categoria',
    generalStudioShort: 'Laboratorio generale',
    noEqPurchases: 'Nessun acquisto di attrezzature o flaconi registrato.',
  },
  es: {
    notSpecified: 'No especificado',
    pageTitle: 'Presupuestos y Registro de Compras',
    pageDescription: 'Planificación del presupuesto del proyecto, seguimiento de compras reales y conciliación plan/real.',
    tabEstimates: (n) => `Presupuestos (${n})`,
    tabPurchases: (n) => `Registro de compras (${n})`,
    tabEquipmentBottles: (n) => `Equipos y Frascos (${n})`,
    tabCalculator: 'Calculadora de Frasco',
    tabDilution: 'Dilución de Solvente',
    kpiPlannedTitle: 'Presupuesto planificado',
    kpiEstimateItems: 'partidas en presupuesto',
    kpiActualTitle: 'Compras reales',
    kpiJournalRecords: 'registros en diario',
    kpiVarianceTitle: 'Desviación presupuestaria',
    withinBudget: 'Dentro del presupuesto',
    overBudget: 'Por encima del plan',
    reconciliationTitle: 'Presupuestos y Conciliación de Compras',
    filterEstimatesByProject: 'Filtrar presupuestos por proyecto',
    allProjects: 'Todos los proyectos',
    colProject: 'Proyecto',
    colIngredientItem: 'Ingrediente / Artículo',
    colPlanQty: 'Cant. plan',
    colPlanTotal: 'Total plan',
    colBoughtActual: 'Comprado (Real)',
    colRemainingDiff: 'Restante / Dif.',
    colStatus: 'Estado',
    colActions: 'Acciones',
    atPricePrefix: 'a',
    needPrefix: 'Faltan',
    completeStatus: 'Completo',
    coveredStatus: 'Cubierto',
    partialStatus: 'Parcial',
    pendingStatus: 'Pendiente',
    logPurchaseBtn: 'Registrar compra',
    deleteItemAria: (name) => `Eliminar partida ${name}`,
    noEstimateItems: 'Aún no hay partidas en el presupuesto. Añade la primera abajo.',
    quickPurchaseTitle: (name) => `Registrar compra real para presupuesto: ${name}`,
    cancel: 'Cancelar',
    qtyWithUnit: (unit) => `Cantidad (${unit})`,
    pricePerUnit: (unit, sym) => `Precio por 1 ${unit} (${sym})`,
    supplier: 'Proveedor',
    storeNamePlaceholder: 'Nombre de tienda...',
    purchaseDate: 'Fecha de compra',
    recordPurchaseBtn: 'Guardar compra',
    addEstimateTitle: 'Añadir partida al presupuesto del proyecto',
    selectProject: 'Seleccionar proyecto...',
    chooseFromCatalog: 'Elegir del catálogo de ingredientes...',
    ingOrPackPlaceholder: 'Nombre de ingrediente o envase...',
    requiredLabel: 'Requerido',
    unitLabel: 'Unidad',
    planPricePerUnit: (sym) => `Precio plan/u. (${sym})`,
    commentLabel: 'Comentario',
    notePlaceholder: 'Nota...',
    addBtn: 'Añadir',
    recordActualTitle: 'Registrar Compra Real',
    purchasedItemPlaceholder: 'Nombre del artículo comprado *',
    purchaseCategoryAria: 'Categoría de compra',
    noProjectLink: 'Sin proyecto (stock general)',
    linkToEstimate: 'Vincular a partida del presupuesto...',
    quantityLabel: 'Cantidad',
    pricePerUnitShort: (sym) => `Precio/u. (${sym})`,
    storePlaceholder: 'Tienda...',
    saveBtn: 'Guardar',
    masterJournalTitle: 'Registro General de Compras',
    showingPurchases: (shown, total) => `Mostrando ${shown} de ${total} compras · Total filtrado: `,
    ingredientSearchPlaceholder: 'Ingrediente...',
    filterBySupplierAria: 'Filtrar por proveedor',
    allSuppliers: 'Todos los proveedores',
    filterByProjectAria: 'Filtrar por proyecto',
    fromLabel: 'Desde',
    toLabel: 'Hasta',
    colDate: 'Fecha',
    colIngredient: 'Ingrediente',
    colSupplier: 'Proveedor',
    colQty: 'Cant.',
    colPriceUnit: 'Precio/u.',
    colTotal: 'Total',
    generalStock: 'Stock general',
    deletePurchaseAria: (name) => `Eliminar compra ${name}`,
    noPurchasesMatch: 'Ninguna compra coincide con los filtros.',
    bottlesVialsTitle: 'Frascos y Viales',
    scalesEquipmentTitle: 'Básculas y Equipos',
    packagingCapsTitle: 'Packaging, Tapones y Etiquetas',
    purchasesCountWord: 'compras',
    logEqBottleTitle: 'Registrar Compra de Equipo o Frascos',
    categoryAria: 'Categoría',
    eqNamePlaceholder: 'Ej.: Frascos spray 30 ml, báscula 0.001 g *',
    generalStudioOption: 'Estudio general / Todos los proyectos',
    pricePerPiece: (sym) => `Precio/u. (${sym})`,
    supplierStoreLabel: 'Proveedor',
    supplierPlaceholder: 'Tienda...',
    eqNotesPlaceholder: 'Detalles (rosca 18/415, color spray, precisión...)',
    plannedEqTitle: 'Frascos y Equipos Planificados en Presupuestos',
    planWord: 'Plan',
    boughtWord: 'comprado',
    fillFormBtn: 'Rellenar formulario',
    eqJournalTitle: 'Registro de Equipos, Frascos y Packaging',
    showingRecords: (shown, total) => `Mostrando ${shown} de ${total} registros · Total: `,
    filterAll: 'Todos',
    filterBottles: 'Frascos',
    filterEquipment: 'Equipos',
    filterPackaging: 'Packaging',
    searchEqPlaceholder: 'Buscar frascos, básculas, cajas...',
    colItemCategory: 'Artículo y Categoría',
    generalStudioShort: 'Estudio general',
    noEqPurchases: 'Aún no hay compras de equipos o frascos.',
  },
  de: {
    notSpecified: 'Nicht angegeben',
    pageTitle: 'Budget & Einkaufsjournal',
    pageDescription: 'Projektbudgetplanung, Erfassung tatsächlicher Einkäufe und Soll-Ist-Abgleich.',
    tabEstimates: (n) => `Projektbudgets (${n})`,
    tabPurchases: (n) => `Einkaufsjournal (${n})`,
    tabEquipmentBottles: (n) => `Ausrüstung & Flakons (${n})`,
    tabCalculator: 'Flakon-Rechner',
    tabDilution: 'Lösungsmittel-Rechner',
    kpiPlannedTitle: 'Geplantes Budget',
    kpiEstimateItems: 'Budgetpositionen',
    kpiActualTitle: 'Tatsächliche Einkäufe',
    kpiJournalRecords: 'Journaleinträge',
    kpiVarianceTitle: 'Budgetabweichung',
    withinBudget: 'Im Budgetrahmen',
    overBudget: 'Über dem Budget',
    reconciliationTitle: 'Budgets & Einkaufsabgleich',
    filterEstimatesByProject: 'Budgets nach Projekt filtern',
    allProjects: 'Alle Projekte',
    colProject: 'Projekt',
    colIngredientItem: 'Inhaltsstoff / Position',
    colPlanQty: 'Soll-Menge',
    colPlanTotal: 'Soll-Summe',
    colBoughtActual: 'Gekauft (Ist)',
    colRemainingDiff: 'Rest / Diff.',
    colStatus: 'Status',
    colActions: 'Aktionen',
    atPricePrefix: 'à',
    needPrefix: 'Noch',
    completeStatus: 'Vollständig',
    coveredStatus: 'Gedeckt',
    partialStatus: 'Teilweise',
    pendingStatus: 'Ausstehend',
    logPurchaseBtn: 'Kauf erfassen',
    deleteItemAria: (name) => `Position ${name} löschen`,
    noEstimateItems: 'Noch keine Budgetpositionen. Unten erste Position hinzufügen.',
    quickPurchaseTitle: (name) => `Tatsächlichen Kauf für Budget erfassen: ${name}`,
    cancel: 'Abbrechen',
    qtyWithUnit: (unit) => `Menge (${unit})`,
    pricePerUnit: (unit, sym) => `Preis pro 1 ${unit} (${sym})`,
    supplier: 'Lieferant',
    storeNamePlaceholder: 'Shopname...',
    purchaseDate: 'Kaufdatum',
    recordPurchaseBtn: 'Kauf speichern',
    addEstimateTitle: 'Position zum Projektbudget hinzufügen',
    selectProject: 'Projekt wählen...',
    chooseFromCatalog: 'Aus Zutatenkatalog wählen...',
    ingOrPackPlaceholder: 'Name der Zutat / Verpackung...',
    requiredLabel: 'Benötigt',
    unitLabel: 'Einheit',
    planPricePerUnit: (sym) => `Soll-Preis/Einh. (${sym})`,
    commentLabel: 'Kommentar',
    notePlaceholder: 'Notiz...',
    addBtn: 'Hinzufügen',
    recordActualTitle: 'Tatsächlichen Kauf erfassen',
    purchasedItemPlaceholder: 'Name des gekauften Artikels *',
    purchaseCategoryAria: 'Einkaufskategorie',
    noProjectLink: 'Kein Projektbezug (Allg. Bestand)',
    linkToEstimate: 'Mit Budgetposition verknüpfen...',
    quantityLabel: 'Menge',
    pricePerUnitShort: (sym) => `Preis/Einh. (${sym})`,
    storePlaceholder: 'Shop...',
    saveBtn: 'Speichern',
    masterJournalTitle: 'Gesamtes Einkaufsjournal',
    showingPurchases: (shown, total) => `${shown} von ${total} Einkäufen angezeigt · Filter-Summe: `,
    ingredientSearchPlaceholder: 'Inhaltsstoff...',
    filterBySupplierAria: 'Nach Lieferant filtern',
    allSuppliers: 'Alle Lieferanten',
    filterByProjectAria: 'Nach Projekt filtern',
    fromLabel: 'Von',
    toLabel: 'Bis',
    colDate: 'Datum',
    colIngredient: 'Inhaltsstoff',
    colSupplier: 'Lieferant',
    colQty: 'Menge',
    colPriceUnit: 'Preis/Einh.',
    colTotal: 'Gesamt',
    generalStock: 'Allgemeiner Bestand',
    deletePurchaseAria: (name) => `Kaufeintrag ${name} löschen`,
    noPurchasesMatch: 'Keine Einkäufe entsprechen den Filtern.',
    bottlesVialsTitle: 'Flakons & Phiolen',
    scalesEquipmentTitle: 'Waagen & Laborausrüstung',
    packagingCapsTitle: 'Verpackung, Kappen & Etiketten',
    purchasesCountWord: 'Einkäufe',
    logEqBottleTitle: 'Ausrüstung oder Flakons erfassen',
    categoryAria: 'Kategorie',
    eqNamePlaceholder: 'z. B. 30 ml Sprühflakons, 0,001 g Waage *',
    generalStudioOption: 'Allgemeines Studio / Alle Projekte',
    pricePerPiece: (sym) => `Preis/Stk. (${sym})`,
    supplierStoreLabel: 'Lieferant / Shop',
    supplierPlaceholder: 'Shop...',
    eqNotesPlaceholder: 'Details (Gewinde 18/415, Zerstäuberfarbe, Kalibrierung...)',
    plannedEqTitle: 'Geplante Flakons & Ausrüstung in Budgets',
    planWord: 'Plan',
    boughtWord: 'gekauft',
    fillFormBtn: 'Formular füllen',
    eqJournalTitle: 'Journal für Ausrüstung, Flakons & Verpackung',
    showingRecords: (shown, total) => `${shown} von ${total} Einträgen · Gesamt: `,
    filterAll: 'Alle',
    filterBottles: 'Flakons',
    filterEquipment: 'Ausrüstung',
    filterPackaging: 'Verpackung',
    searchEqPlaceholder: 'Flakons, Waagen, Schachteln suchen...',
    colItemCategory: 'Artikel & Kategorie',
    generalStudioShort: 'Allgemeines Studio',
    noEqPurchases: 'Noch keine Käufe von Ausrüstung oder Flakons erfasst.',
  },
};

export function BudgetEstimate({
  projects,
  ingredients,
  estimates,
  purchases,
  viewSettings = DEFAULT_VIEW_SETTINGS,
  language = 'ru',
  currency = 'RUB',
  onAddEstimateItem,
  onDeleteEstimateItem,
  onAddPurchaseRecord,
  onDeletePurchaseRecord,
  onUpdateProject,
  onToast,
  supplierStores = DEFAULT_SUPPLIER_STORES,
}: BudgetEstimateProps) {
  const t = BUDGET_TEXT[language];
  const currencySymbol = getCurrencySymbol(currency);
  const enabledSupplierStores = useMemo(
    () => supplierStores.filter((s) => s.enabled),
    [supplierStores]
  );
  const [subTab, setSubTab] = useState<BudgetSubTab>('purchases');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [compactTable, setCompactTable] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COMPACT_TABLE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showAddPurchaseForm, setShowAddPurchaseForm] = useState(false);
  const [pdfExportTarget, setPdfExportTarget] = useState<'purchases' | 'estimates' | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const pdfHostRef = useRef<HTMLDivElement | null>(null);

  const toggleCompactTable = () => {
    setCompactTable((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COMPACT_TABLE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Add Estimate Item Form
  const [estProjId, setEstProjId] = useState(projects[0]?.id || '');
  const [estIngId, setEstIngId] = useState('');
  const [estName, setEstName] = useState('');
  const [estCategory, setEstCategory] = useState<BudgetCategory>('raw_materials');
  const [estQty, setEstQty] = useState('10');
  const [estUnit, setEstUnit] = useState<MeasurementUnit>('г');
  const [estUnitPrice, setEstUnitPrice] = useState('0');
  const [estNotes, setEstNotes] = useState('');

  // Quick Purchase against Estimate
  const [quickEstimateId, setQuickEstimateId] = useState<string | null>(null);
  const [qpQty, setQpQty] = useState('');
  const [qpUnitPrice, setQpUnitPrice] = useState('');
  const [qpSupplier, setQpSupplier] = useState('');
  const [qpDate, setQpDate] = useState(todayIsoDate());

  // Purchase Journal Filters
  const [filterIngredient, setFilterIngredient] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('all');
  const [filterProject, setFilterProject] = useState('all');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  // New Purchase Journal Form
  const [purIngId, setPurIngId] = useState('');
  const [purName, setPurName] = useState('');
  const [purCategory, setPurCategory] = useState<BudgetCategory>('raw_materials');
  const [purProjectId, setPurProjectId] = useState('');
  const [purEstimateId, setPurEstimateId] = useState('');
  const [purQty, setPurQty] = useState('10');
  const [purUnit, setPurUnit] = useState<MeasurementUnit>('г');
  const [purUnitPrice, setPurUnitPrice] = useState('0');
  const [purSupplier, setPurSupplier] = useState('');
  const [purDate, setPurDate] = useState(todayIsoDate());
  const [purNotes, setPurNotes] = useState('');

  // Equipment & Bottles Tab State
  const [eqCategoryFilter, setEqCategoryFilter] = useState<'all' | 'glassware' | 'equipment' | 'packaging'>('all');
  const [eqSearch, setEqSearch] = useState('');
  const [eqSupplierFilter, setEqSupplierFilter] = useState('all');
  const [eqName, setEqName] = useState('');
  const [eqCategory, setEqCategory] = useState<'glassware' | 'equipment' | 'packaging'>('glassware');
  const [eqProjectId, setEqProjectId] = useState('');
  const [eqQty, setEqQty] = useState('10');
  const [eqUnit, setEqUnit] = useState<MeasurementUnit>('шт');
  const [eqUnitPrice, setEqUnitPrice] = useState('0');
  const [eqSupplier, setEqSupplier] = useState('');
  const [eqDate, setEqDate] = useState(todayIsoDate());
  const [eqNotes, setEqNotes] = useState('');

  const projectMap = useMemo(() => {
    const map: Record<string, PerfumeProject> = {};
    for (const p of projects) map[p.id] = p;
    return map;
  }, [projects]);

  const estimateMap = useMemo(() => {
    const map: Record<string, ProjectEstimateItem> = {};
    for (const e of estimates) map[e.id] = e;
    return map;
  }, [estimates]);

  const ingredientById = useMemo(() => {
    const map = new Map<string, Ingredient>();
    for (const ing of ingredients) map.set(ing.id, ing);
    return map;
  }, [ingredients]);

  const ingredientByName = useMemo(() => {
    const map = new Map<string, Ingredient>();
    for (const ing of ingredients) map.set(ing.name.trim().toLowerCase(), ing);
    return map;
  }, [ingredients]);

  const resolveLinkedIngredient = (
    ingredientId?: string,
    ingredientName?: string
  ): Ingredient | undefined => {
    if (ingredientId && ingredientById.has(ingredientId)) {
      return ingredientById.get(ingredientId);
    }
    if (ingredientName) {
      return ingredientByName.get(ingredientName.trim().toLowerCase());
    }
    return undefined;
  };

  const resolvePurchaseStatus = (
    rec: PurchaseRecord
  ): { kind: ProcurementStatusKind; label: string } => {
    const linked = resolveLinkedIngredient(rec.ingredientId, rec.ingredientName);
    if (linked?.status === 'ordered') {
      return {
        kind: 'in_transit',
        label: tr(language, {
          ru: 'В пути',
          en: 'In transit',
          it: 'In transito',
          es: 'En camino',
          de: 'Unterwegs',
        }),
      };
    }
    if (linked?.status === 'wishlist') {
      return {
        kind: 'pending',
        label: tr(language, {
          ru: 'Ожидает закупки',
          en: 'Pending purchase',
          it: 'In attesa di acquisto',
          es: 'Pendiente de compra',
          de: 'Ausstehender Kauf',
        }),
      };
    }
    return {
      kind: 'in_stock',
      label: tr(language, {
        ru: 'На складе',
        en: 'In stock',
        it: 'In magazzino',
        es: 'En almacén',
        de: 'Auf Lager',
      }),
    };
  };

  const renderStatusIcon = (kind: ProcurementStatusKind, label: string) => {
    if (kind === 'in_stock') {
      return (
        <span
          className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#ECFDF5] text-[#15803D] border border-[#BBF7D0]"
          title={label}
          aria-label={label}
        >
          <PackageCheck className="h-3.5 w-3.5" />
        </span>
      );
    }
    if (kind === 'in_transit') {
      return (
        <span
          className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]"
          title={label}
          aria-label={label}
        >
          <Truck className="h-3.5 w-3.5" />
        </span>
      );
    }
    return (
      <span
        className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#F3F2F1] text-[#605E5C] border border-[#E1DFDD]"
        title={label}
        aria-label={label}
      >
        <Clock className="h-3.5 w-3.5" />
      </span>
    );
  };

  const resolvePurchaseCategory = (rec: PurchaseRecord): BudgetCategory => {
    if (rec.category) return rec.category;
    if (rec.estimateItemId && estimateMap[rec.estimateItemId]) {
      return estimateMap[rec.estimateItemId].category;
    }
    return 'raw_materials';
  };

  const filteredEstimates = useMemo(() => {
    if (selectedProjectId === 'all') return estimates;
    return estimates.filter((e) => e.projectId === selectedProjectId);
  }, [estimates, selectedProjectId]);

  const uniqueSuppliers = useMemo(() => {
    const set = new Set<string>();
    for (const st of enabledSupplierStores) {
      if (st.name.trim()) set.add(st.name.trim());
    }
    for (const p of purchases) {
      if (p.supplier.trim()) set.add(p.supplier.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, language));
  }, [purchases, enabledSupplierStores, language]);

  const filteredPurchases = useMemo(() => {
    const qIng = filterIngredient.trim().toLowerCase();
    return purchases
      .filter((p) => {
        if (qIng && !p.ingredientName.toLowerCase().includes(qIng)) return false;
        if (filterSupplier !== 'all' && p.supplier !== filterSupplier) return false;
        if (filterProject !== 'all' && p.projectId !== filterProject) return false;
        if (filterDateFrom && p.date < filterDateFrom) return false;
        if (filterDateTo && p.date > filterDateTo) return false;
        return true;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [purchases, filterIngredient, filterSupplier, filterProject, filterDateFrom, filterDateTo]);

  const equipmentBottlePurchasesAll = useMemo(() => {
    return purchases.filter((p) => {
      const cat = p.category || (p.estimateItemId ? estimateMap[p.estimateItemId]?.category : undefined);
      return cat ? EQUIPMENT_BOTTLE_CATEGORIES.includes(cat) : false;
    });
  }, [purchases, estimateMap]);

  const filteredEquipmentBottlePurchases = useMemo(() => {
    const q = eqSearch.trim().toLowerCase();
    return equipmentBottlePurchasesAll
      .filter((p) => {
        const cat = p.category || (p.estimateItemId ? estimateMap[p.estimateItemId]?.category : undefined);
        if (eqCategoryFilter !== 'all' && cat !== eqCategoryFilter) return false;
        if (eqSupplierFilter !== 'all' && p.supplier !== eqSupplierFilter) return false;
        if (q && !p.ingredientName.toLowerCase().includes(q) && !(p.notes || '').toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [equipmentBottlePurchasesAll, estimateMap, eqCategoryFilter, eqSupplierFilter, eqSearch]);

  const equipmentSummary = useMemo(() => {
    let glasswareSum = 0;
    let glasswareCount = 0;
    let equipmentSum = 0;
    let equipmentCount = 0;
    let packagingSum = 0;
    let packagingCount = 0;

    for (const p of equipmentBottlePurchasesAll) {
      const cat = p.category || (p.estimateItemId ? estimateMap[p.estimateItemId]?.category : undefined);
      if (cat === 'glassware') {
        glasswareSum += p.totalCost;
        glasswareCount++;
      } else if (cat === 'equipment') {
        equipmentSum += p.totalCost;
        equipmentCount++;
      } else if (cat === 'packaging') {
        packagingSum += p.totalCost;
        packagingCount++;
      }
    }

    const suppliers = Array.from(
      new Set(equipmentBottlePurchasesAll.map((p) => p.supplier.trim()).filter(Boolean))
    ).sort();

    return {
      glasswareSum,
      glasswareCount,
      equipmentSum,
      equipmentCount,
      packagingSum,
      packagingCount,
      totalSum: glasswareSum + equipmentSum + packagingSum,
      suppliers,
    };
  }, [equipmentBottlePurchasesAll, estimateMap]);

  const equipmentEstimates = useMemo(
    () => estimates.filter((e) => EQUIPMENT_BOTTLE_CATEGORIES.includes(e.category)),
    [estimates]
  );

  const getEffectiveEstimateUnitPrice = (item: ProjectEstimateItem): number => {
    if (item.estimatedUnitPrice > 0) return item.estimatedUnitPrice;
    const itemNameLower = item.ingredientName.trim().toLowerCase();
    const linked = ingredients.find(
      (i) =>
        (item.ingredientId && i.id === item.ingredientId) ||
        i.name.trim().toLowerCase() === itemNameLower
    );
    if (linked && linked.quantityGrams > 0 && linked.priceTotal > 0) {
      return Number(getIngredientUnitPriceForUnit(linked, item.unit).toFixed(2));
    }
    return 0;
  };

  const overviewMetrics = useMemo(() => {
    const filteredPurchasesSum = filteredPurchases.reduce((s, p) => s + p.totalCost, 0);
    const filteredEstimatesPlannedSum = filteredEstimates.reduce(
      (s, e) => s + e.requiredQuantity * getEffectiveEstimateUnitPrice(e),
      0
    );
    return {
      filteredPurchasesSum,
      filteredEstimatesPlannedSum,
    };
  }, [filteredPurchases, filteredEstimates, ingredients]);

  const groupedPurchasesByProject = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        project?: PerfumeProject;
        title: string;
        code?: string;
        items: PurchaseRecord[];
        totalSum: number;
      }
    >();

    for (const rec of filteredPurchases) {
      const key = rec.projectId && projectMap[rec.projectId] ? rec.projectId : '__general__';
      const proj = key !== '__general__' ? projectMap[key] : undefined;
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(rec);
        existing.totalSum += rec.totalCost;
      } else {
        groups.set(key, {
          key,
          project: proj,
          code: proj?.code,
          title: proj ? proj.title : t.generalStock,
          items: [rec],
          totalSum: rec.totalCost,
        });
      }
    }

    return Array.from(groups.values()).sort((a, b) => {
      if (a.key === '__general__') return 1;
      if (b.key === '__general__') return -1;
      return (a.code || a.title).localeCompare(b.code || b.title, language);
    });
  }, [filteredPurchases, projectMap, t.generalStock, language]);

  const groupedEstimatesByProject = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        project?: PerfumeProject;
        code?: string;
        title: string;
        items: ProjectEstimateItem[];
        plannedSum: number;
        boughtSum: number;
      }
    >();

    for (const item of filteredEstimates) {
      const key = item.projectId || '__unassigned__';
      const proj = projectMap[item.projectId];
      const matched = purchases.filter(
        (p) =>
          p.estimateItemId === item.id ||
          (p.projectId === item.projectId &&
            item.ingredientId &&
            p.ingredientId === item.ingredientId)
      );
      const itemBought = matched.reduce((s, p) => s + p.totalCost, 0);
      const itemPlanned = item.requiredQuantity * getEffectiveEstimateUnitPrice(item);

      const existing = groups.get(key);
      if (existing) {
        existing.items.push(item);
        existing.plannedSum += itemPlanned;
        existing.boughtSum += itemBought;
      } else {
        groups.set(key, {
          key,
          project: proj,
          code: proj?.code,
          title: proj ? proj.title : t.generalStock,
          items: [item],
          plannedSum: itemPlanned,
          boughtSum: itemBought,
        });
      }
    }

    return Array.from(groups.values()).sort((a, b) =>
      (a.code || a.title).localeCompare(b.code || b.title, language)
    );
  }, [filteredEstimates, projectMap, purchases, t.generalStock, language, ingredients]);

  const handleExportPurchasesExcel = () => {
    if (filteredPurchases.length === 0) {
      onToast?.(
        tr(language, {
          ru: 'Нет записей для экспорта в Excel',
          en: 'No purchase records to export',
          it: 'Nessun acquisto da esportare',
          es: 'No hay compras para exportar',
          de: 'Keine Einkäufe zum Exportieren',
        })
      );
      return;
    }

    const orderedRecords =
      filterProject === 'all'
        ? groupedPurchasesByProject.flatMap((g) => g.items)
        : filteredPurchases;

    const rows = orderedRecords.map((rec) => {
      const proj = rec.projectId ? projectMap[rec.projectId] : undefined;
      const st = resolvePurchaseStatus(rec);
      return {
        [t.colProject]: proj ? `${proj.code} — ${proj.title}` : t.generalStock,
        [t.colDate]: rec.date,
        [t.colIngredient]: rec.ingredientName,
        [t.categoryAria]: getBudgetCategoryLabel(resolvePurchaseCategory(rec), language),
        [t.colSupplier]: rec.supplier,
        [t.colQty]: rec.quantity,
        [t.unitLabel]: formatUnit(rec.unit, language),
        [t.colPriceUnit]: rec.unitPrice,
        [t.colTotal]: rec.totalCost,
        [t.colStatus]: st.label,
        [t.commentLabel]: rec.notes || '',
      };
    });

    rows.push({
      [t.colProject]: tr(language, {
        ru: 'ИТОГО',
        en: 'TOTAL',
        it: 'TOTALE',
        es: 'TOTAL',
        de: 'GESAMT',
      }),
      [t.colDate]: '',
      [t.colIngredient]: `${filteredPurchases.length}`,
      [t.categoryAria]: '',
      [t.colSupplier]: '',
      [t.colQty]: 0,
      [t.unitLabel]: '',
      [t.colPriceUnit]: 0,
      [t.colTotal]: Number(overviewMetrics.filteredPurchasesSum.toFixed(2)),
      [t.colStatus]: '',
      [t.commentLabel]: '',
    });

    const sheet = XLSX.utils.json_to_sheet(rows);
    sheet['!cols'] = [
      { wch: 24 },
      { wch: 12 },
      { wch: 28 },
      { wch: 18 },
      { wch: 18 },
      { wch: 10 },
      { wch: 8 },
      { wch: 12 },
      { wch: 14 },
      { wch: 16 },
      { wch: 24 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      sheet,
      tr(language, {
        ru: 'Журнал покупок',
        en: 'Purchase Journal',
        it: 'Registro Acquisti',
        es: 'Diario Compras',
        de: 'Einkaufsjournal',
      }).slice(0, 31)
    );
    XLSX.writeFile(wb, `purchase-journal-${todayIsoDate()}.xlsx`);
    onToast?.(
      tr(language, {
        ru: 'Журнал покупок сохранён в Excel (.xlsx)',
        en: 'Purchase journal exported to Excel (.xlsx)',
        it: 'Registro acquisti esportato in Excel (.xlsx)',
        es: 'Diario de compras exportado a Excel (.xlsx)',
        de: 'Einkaufsjournal als Excel (.xlsx) exportiert',
      })
    );
  };

  const handleExportEstimatesExcel = () => {
    if (filteredEstimates.length === 0) {
      onToast?.(
        tr(language, {
          ru: 'Нет позиций сметы для экспорта',
          en: 'No estimate items to export',
          it: 'Nessuna voce preventivo da esportare',
          es: 'No hay partidas para exportar',
          de: 'Keine Budgetpositionen zum Exportieren',
        })
      );
      return;
    }

    const orderedItems =
      selectedProjectId === 'all'
        ? groupedEstimatesByProject.flatMap((g) => g.items)
        : filteredEstimates;

    const rows = orderedItems.map((item) => {
      const proj = projectMap[item.projectId];
      const matched = purchases.filter(
        (p) =>
          p.estimateItemId === item.id ||
          (p.projectId === item.projectId &&
            item.ingredientId &&
            p.ingredientId === item.ingredientId)
      );
      const boughtQty = matched.reduce((s, p) => s + p.quantity, 0);
      const boughtSum = matched.reduce((s, p) => s + p.totalCost, 0);
      const effPrice = getEffectiveEstimateUnitPrice(item);
      const plannedSum = item.requiredQuantity * effPrice;
      const isCovered = boughtQty >= item.requiredQuantity && item.requiredQuantity > 0;
      const linked = resolveLinkedIngredient(item.ingredientId, item.ingredientName);
      const isInTransit = (!isCovered && boughtQty > 0) || linked?.status === 'ordered';
      const statusText = isCovered
        ? t.coveredStatus
        : isInTransit
          ? tr(language, {
              ru: 'В пути / Частично',
              en: 'In transit / Partial',
              it: 'In transito / Parziale',
              es: 'En camino / Parcial',
              de: 'Unterwegs / Teilweise',
            })
          : t.pendingStatus;

      return {
        [t.colProject]: proj ? `${proj.code} — ${proj.title}` : '—',
        [t.colIngredientItem]: item.ingredientName,
        [t.categoryAria]: getBudgetCategoryLabel(item.category, language),
        [t.colPlanQty]: item.requiredQuantity,
        [t.unitLabel]: formatUnit(item.unit, language),
        [t.colPriceUnit]: effPrice,
        [t.colPlanTotal]: Number(plannedSum.toFixed(2)),
        [t.colBoughtActual]: Number(boughtSum.toFixed(2)),
        [t.colStatus]: statusText,
        [t.commentLabel]: item.notes || '',
      };
    });

    const sheet = XLSX.utils.json_to_sheet(rows);
    sheet['!cols'] = [
      { wch: 24 },
      { wch: 28 },
      { wch: 18 },
      { wch: 10 },
      { wch: 8 },
      { wch: 12 },
      { wch: 14 },
      { wch: 14 },
      { wch: 18 },
      { wch: 24 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      sheet,
      tr(language, {
        ru: 'Сметы проектов',
        en: 'Project Estimates',
        it: 'Preventivi',
        es: 'Presupuestos',
        de: 'Projektbudgets',
      }).slice(0, 31)
    );
    XLSX.writeFile(wb, `project-estimates-${todayIsoDate()}.xlsx`);
    onToast?.(
      tr(language, {
        ru: 'Смета сохранена в Excel (.xlsx)',
        en: 'Project estimates exported to Excel (.xlsx)',
        it: 'Preventivo esportato in Excel (.xlsx)',
        es: 'Presupuesto exportado a Excel (.xlsx)',
        de: 'Projektbudget als Excel (.xlsx) exportiert',
      })
    );
  };

  useEffect(() => {
    if (!pdfExportTarget) return;
    let cancelled = false;
    const runExport = async () => {
      setExportingPdf(true);
      try {
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        );
        if (cancelled || !pdfHostRef.current) return;
        const filename =
          pdfExportTarget === 'purchases'
            ? `purchase-journal-${todayIsoDate()}.pdf`
            : `project-estimates-${todayIsoDate()}.pdf`;
        await exportPdfHostSheets(pdfHostRef.current, filename);
        if (!cancelled) {
          onToast?.(
            tr(language, {
              ru: 'PDF для печати успешно сформирован и скачан',
              en: 'Printable PDF generated and downloaded',
              it: 'PDF pronto per la stampa scaricato',
              es: 'PDF para imprimir generado y descargado',
              de: 'Druckfähiges PDF erstellt und heruntergeladen',
            })
          );
        }
      } catch {
        if (!cancelled) {
          onToast?.(
            tr(language, {
              ru: 'Не удалось сформировать PDF. Попробуйте ещё раз.',
              en: 'Failed to generate PDF. Please try again.',
              it: 'Impossibile generare il PDF. Riprova.',
              es: 'No se pudo generar el PDF. Inténtalo de nuevo.',
              de: 'PDF konnte nicht erstellt werden. Bitte erneut versuchen.',
            })
          );
        }
      } finally {
        if (!cancelled) {
          setExportingPdf(false);
          setPdfExportTarget(null);
        }
      }
    };
    void runExport();
    return () => {
      cancelled = true;
    };
  }, [pdfExportTarget, language, onToast]);

  const handleRequestPdfExport = (target: 'purchases' | 'estimates') => {
    const empty =
      target === 'purchases'
        ? filteredPurchases.length === 0
        : filteredEstimates.length === 0;
    if (empty) {
      onToast?.(
        tr(language, {
          ru: 'Нет записей для экспорта в PDF',
          en: 'No rows available to export to PDF',
          it: 'Nessuna riga da esportare in PDF',
          es: 'No hay filas para exportar a PDF',
          de: 'Keine Einträge für den PDF-Export',
        })
      );
      return;
    }
    if (exportingPdf) return;
    setPdfExportTarget(target);
  };

  const handleSelectEstIng = (ingId: string) => {
    setEstIngId(ingId);
    const ing = ingredients.find((i) => i.id === ingId);
    if (!ing) return;
    setEstName(ing.name);
    setEstCategory(ing.tier === 'solvent' ? 'solvent' : 'raw_materials');
    setEstQty(String(ing.quantityGrams));
    setEstUnit(ing.unit);
    const uPrice = ing.quantityGrams > 0 ? ing.priceTotal / ing.quantityGrams : 0;
    setEstUnitPrice(uPrice.toFixed(2));
  };

  const handleAddEstimate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!estName.trim() || !estProjId) return;
    onAddEstimateItem({
      id: generateId('est'),
      projectId: estProjId,
      ingredientId: estIngId || undefined,
      ingredientName: estName.trim(),
      category: estCategory,
      requiredQuantity: Math.max(0, Number(estQty) || 0),
      unit: estUnit,
      estimatedUnitPrice: Math.max(0, Number(estUnitPrice) || 0),
      notes: estNotes.trim() || undefined,
    });
    setEstIngId('');
    setEstName('');
    setEstNotes('');
  };

  const handleSelectPurIng = (ingId: string) => {
    setPurIngId(ingId);
    const ing = ingredients.find((i) => i.id === ingId);
    if (!ing) return;
    setPurName(ing.name);
    setPurCategory(ing.tier === 'solvent' ? 'solvent' : 'raw_materials');
    setPurQty(String(ing.quantityGrams));
    setPurUnit(ing.unit);
    const uPrice = ing.quantityGrams > 0 ? ing.priceTotal / ing.quantityGrams : 0;
    setPurUnitPrice(uPrice.toFixed(2));
    setPurSupplier(ing.supplier || '');
  };

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purName.trim()) return;
    const qty = Math.max(0, Number(purQty) || 0);
    const unitPrice = Math.max(0, Number(purUnitPrice) || 0);
    const linkedEst = purEstimateId ? estimateMap[purEstimateId] : undefined;
    onAddPurchaseRecord({
      id: generateId('pur'),
      date: purDate || todayIsoDate(),
      ingredientName: purName.trim(),
      category: linkedEst?.category || purCategory,
      ingredientId: purIngId || undefined,
      projectId: purProjectId || undefined,
      estimateItemId: purEstimateId || undefined,
      quantity: qty,
      unit: purUnit,
      unitPrice,
      totalCost: Number((qty * unitPrice).toFixed(2)),
      supplier: purSupplier.trim() || t.notSpecified,
      notes: purNotes.trim() || undefined,
    });
    setPurIngId('');
    setPurName('');
    setPurEstimateId('');
    setPurNotes('');
  };

  const handleAddEquipmentBottlePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eqName.trim()) return;
    const qty = Math.max(0, Number(eqQty) || 0);
    const unitPrice = Math.max(0, Number(eqUnitPrice) || 0);
    onAddPurchaseRecord({
      id: generateId('pur'),
      date: eqDate || todayIsoDate(),
      ingredientName: eqName.trim(),
      category: eqCategory,
      projectId: eqProjectId || undefined,
      quantity: qty,
      unit: eqUnit,
      unitPrice,
      totalCost: Number((qty * unitPrice).toFixed(2)),
      supplier: eqSupplier.trim() || t.notSpecified,
      notes: eqNotes.trim() || undefined,
    });
    setEqName('');
    setEqNotes('');
  };

  const openQuickPurchase = (item: ProjectEstimateItem) => {
    setQuickEstimateId(item.id);
    setQpQty(String(item.requiredQuantity));
    setQpUnitPrice(String(getEffectiveEstimateUnitPrice(item)));
    const linked = ingredients.find((i) => i.id === item.ingredientId);
    setQpSupplier(linked?.supplier || '');
    setQpDate(todayIsoDate());
  };

  const submitQuickPurchase = (item: ProjectEstimateItem) => {
    const qty = Math.max(0, Number(qpQty) || 0);
    const uPrice = Math.max(0, Number(qpUnitPrice) || 0);
    if (qty <= 0) return;

    onAddPurchaseRecord({
      id: generateId('pur'),
      date: qpDate || todayIsoDate(),
      ingredientName: item.ingredientName,
      category: item.category,
      ingredientId: item.ingredientId,
      projectId: item.projectId,
      estimateItemId: item.id,
      quantity: qty,
      unit: item.unit,
      unitPrice: uPrice,
      totalCost: Number((qty * uPrice).toFixed(2)),
      supplier: qpSupplier.trim() || t.notSpecified,
    });
    setQuickEstimateId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#181917] whitespace-nowrap">
            {t.pageTitle}
          </h1>
          {viewSettings.showPageDescriptions && (
            <p className="mt-1 text-sm text-[#575955] whitespace-nowrap">
              {t.pageDescription}
            </p>
          )}
        </div>

        {/* Sub-view Switcher: Purchase Journal FIRST, Charts in dedicated tab */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EEEEEC] p-1 w-fit">
          <button
            type="button"
            onClick={() => setSubTab('purchases')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'purchases'
                ? 'bg-white text-[#181917] shadow-xs'
                : 'text-[#575955] hover:text-[#181917]'
            }`}
          >
            {t.tabPurchases(purchases.length)}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('estimates')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'estimates'
                ? 'bg-white text-[#181917] shadow-xs'
                : 'text-[#575955] hover:text-[#181917]'
            }`}
          >
            {t.tabEstimates(estimates.length)}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('equipment_bottles')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'equipment_bottles'
                ? 'bg-white text-[#181917] shadow-xs'
                : 'text-[#575955] hover:text-[#181917]'
            }`}
          >
            {t.tabEquipmentBottles(equipmentBottlePurchasesAll.length)}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('charts')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'charts'
                ? 'bg-white text-[#181917] shadow-xs'
                : 'text-[#575955] hover:text-[#181917]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>
              {tr(language, {
                ru: 'Графики',
                en: 'Charts',
                it: 'Grafici',
                es: 'Gráficos',
                de: 'Diagramme',
              })}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('calculator')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'calculator'
                ? 'bg-white text-[#181917] shadow-xs'
                : 'text-[#575955] hover:text-[#181917]'
            }`}
          >
            {t.tabCalculator}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('dilution')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'dilution'
                ? 'bg-white text-[#181917] shadow-xs'
                : 'text-[#575955] hover:text-[#181917]'
            }`}
          >
            {t.tabDilution}
          </button>
        </div>
      </div>

      {/* DEDICATED CHARTS SUB-TAB */}
      {subTab === 'charts' && (
        <BudgetCostCharts
          projects={projects}
          estimates={estimates}
          purchases={purchases}
          selectedProjectId={selectedProjectId}
          onChangeProjectFilter={setSelectedProjectId}
          language={language}
          currency={currency}
        />
      )}

      {/* SUB-TAB 2: PROJECT ESTIMATES & RECONCILIATION */}
      {subTab === 'estimates' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#E4E4E0] bg-white p-5 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-[#EAEAE6] pb-3.5">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#181917]">
                  {t.reconciliationTitle}
                </h2>
                <p className="mt-0.5 text-xs text-[#6B6D68] tabular-nums">
                  {filteredEstimates.length} {t.kpiEstimateItems} ·{' '}
                  <strong className="font-mono text-[#181917]">
                    {formatCurrencyRub(overviewMetrics.filteredEstimatesPlannedSum, language, currency)}
                  </strong>
                </p>
              </div>

              {/* Right-aligned toolbar: Compact toggle, Excel/PDF export, All Projects filter on far right */}
              <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
                <button
                  type="button"
                  onClick={toggleCompactTable}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    compactTable
                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                      : 'border-[#E4E4E0] bg-white text-[#3F413D] hover:bg-[#F7F7F5]'
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  <span>
                    {tr(language, {
                      ru: 'Компактная таблица',
                      en: 'Compact table',
                      it: 'Tabella compatta',
                      es: 'Tabla compacta',
                      de: 'Kompakte Tabelle',
                    })}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleExportEstimatesExcel}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#107C41]/30 bg-[#ECFDF5] px-2.5 py-1.5 text-xs font-medium text-[#15803D] hover:bg-[#D1FAE5] whitespace-nowrap"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Excel</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRequestPdfExport('estimates')}
                  disabled={exportingPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] disabled:opacity-50 whitespace-nowrap"
                >
                  <FileText className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                  <span>
                    {exportingPdf && pdfExportTarget === 'estimates'
                      ? tr(language, {
                          ru: 'PDF...',
                          en: 'PDF...',
                          it: 'PDF...',
                          es: 'PDF...',
                          de: 'PDF...',
                        })
                      : tr(language, {
                          ru: 'PDF / Печать',
                          en: 'PDF / Print',
                          it: 'PDF / Stampa',
                          es: 'PDF / Imprimir',
                          de: 'PDF / Drucken',
                        })}
                  </span>
                </button>

                <UnifiedSelect
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  aria-label={t.filterEstimatesByProject}
                  className="rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-1.5 text-xs font-medium text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  <option value="all">{t.allProjects}</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.title}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table
                className={`w-full min-w-[820px] border-collapse text-left ${
                  compactTable ? 'text-xs' : 'text-sm'
                }`}
              >
                <thead>
                  <tr className="border-b border-[#E4E4E0] bg-[#FAF9F8] text-[11px] font-semibold text-[#6B6D68]">
                    {selectedProjectId !== 'all' && (
                      <th className={compactTable ? 'py-1.5 px-2' : 'py-2.5 pr-3'}>
                        {t.colProject}
                      </th>
                    )}
                    <th className={compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'}>
                      {t.colIngredientItem}
                    </th>
                    <th className={`${compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'} text-right`}>
                      {t.colPlanQty}
                    </th>
                    <th className={`${compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'} text-right`}>
                      {t.colPlanTotal}
                    </th>
                    <th className={`${compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'} text-right`}>
                      {t.colBoughtActual}
                    </th>
                    <th className={`${compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'} text-right`}>
                      {t.colRemainingDiff}
                    </th>
                    <th className={`${compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'} text-center`}>
                      {t.colStatus}
                    </th>
                    <th className={`${compactTable ? 'py-1.5 pl-2' : 'py-2.5 pl-2'} text-right`}>
                      {t.colActions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAE6]">
                  {(() => {
                    const renderEstimateRow = (item: ProjectEstimateItem, showProjectCol: boolean) => {
                      const proj = projectMap[item.projectId];
                      const matched = purchases.filter(
                        (p) =>
                          p.estimateItemId === item.id ||
                          (p.projectId === item.projectId &&
                            item.ingredientId &&
                            p.ingredientId === item.ingredientId)
                      );
                      const boughtQty = matched.reduce((s, p) => s + p.quantity, 0);
                      const boughtSum = matched.reduce((s, p) => s + p.totalCost, 0);
                      const effectiveUnitPrice = getEffectiveEstimateUnitPrice(item);
                      const plannedSum = item.requiredQuantity * effectiveUnitPrice;
                      const remainingQty = Math.max(0, item.requiredQuantity - boughtQty);
                      const isCovered =
                        boughtQty >= item.requiredQuantity && item.requiredQuantity > 0;
                      const linkedIng = resolveLinkedIngredient(
                        item.ingredientId,
                        item.ingredientName
                      );
                      const isInTransit =
                        (!isCovered && boughtQty > 0) || linkedIng?.status === 'ordered';
                      const statusKind: ProcurementStatusKind = isCovered
                        ? 'in_stock'
                        : isInTransit
                          ? 'in_transit'
                          : 'pending';
                      const statusTitle = isCovered
                        ? `${t.coveredStatus} (${tr(language, {
                            ru: 'На складе',
                            en: 'In stock',
                            it: 'In magazzino',
                            es: 'En almacén',
                            de: 'Auf Lager',
                          })})`
                        : isInTransit
                          ? tr(language, {
                              ru: 'В пути / Частично закуплено',
                              en: 'In transit / Partially bought',
                              it: 'In transito / Parziale',
                              es: 'En camino / Parcial',
                              de: 'Unterwegs / Teilweise',
                            })
                          : t.pendingStatus;
                      const unitLabel = formatUnit(item.unit, language);
                      const cellY = compactTable ? 'py-1.5' : 'py-2.5';

                      return (
                        <tr key={item.id} className="hover:bg-[#FAFBF9]">
                          {showProjectCol && (
                            <td className={`${cellY} pr-3 text-xs`}>
                              <span className="font-mono font-medium text-[#181917]">
                                {proj?.code || '—'}
                              </span>
                              {!compactTable && (
                                <div className="text-[11px] text-[#6B6D68] truncate max-w-[140px]">
                                  {proj?.title}
                                </div>
                              )}
                            </td>
                          )}
                          <td className={`${cellY} px-2`}>
                            <div className="font-medium text-[#181917] leading-snug">
                              {item.ingredientName}
                              {compactTable && (
                                <span className="ml-2 text-[11px] font-normal text-[#797775]">
                                  {getBudgetCategoryLabel(item.category, language)}
                                </span>
                              )}
                            </div>
                            {!compactTable && (
                              <div className="text-[11px] text-[#6B6D68]">
                                {getBudgetCategoryLabel(item.category, language)}
                                {item.notes ? ` · ${item.notes}` : ''}
                              </div>
                            )}
                          </td>
                          <td className={`${cellY} px-2 text-right font-mono text-xs tabular-nums whitespace-nowrap`}>
                            {item.requiredQuantity} {unitLabel}
                            {!compactTable && (
                              <div className="text-[11px] text-[#6B6D68]">
                                {t.atPricePrefix}{' '}
                                {formatCurrencyDecimal(effectiveUnitPrice, language, currency)}
                              </div>
                            )}
                          </td>
                          <td className={`${cellY} px-2 text-right font-mono text-xs font-medium tabular-nums whitespace-nowrap`}>
                            {formatCurrencyRub(plannedSum, language, currency)}
                          </td>
                          <td className={`${cellY} px-2 text-right font-mono text-xs tabular-nums whitespace-nowrap`}>
                            <span className="font-medium text-[#181917]">
                              {formatCurrencyRub(boughtSum, language, currency)}
                            </span>
                            {compactTable ? (
                              <span className="ml-1.5 text-[11px] text-[#797775]">
                                ({boughtQty} {unitLabel})
                              </span>
                            ) : (
                              <div className="text-[11px] text-[#6B6D68]">
                                {boughtQty} {unitLabel}
                              </div>
                            )}
                          </td>
                          <td className={`${cellY} px-2 text-right font-mono text-xs tabular-nums text-[#575955] whitespace-nowrap`}>
                            {remainingQty > 0
                              ? `${t.needPrefix} ${remainingQty} ${unitLabel}`
                              : boughtSum > plannedSum
                                ? `+${formatCurrencyRub(boughtSum - plannedSum, language, currency)}`
                                : t.completeStatus}
                          </td>
                          <td className={`${cellY} px-2 text-center whitespace-nowrap`}>
                            {renderStatusIcon(statusKind, statusTitle)}
                          </td>
                          <td className={`${cellY} pl-2 text-right whitespace-nowrap`}>
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openQuickPurchase(item)}
                                className="inline-flex items-center gap-1 rounded border border-[#E4E4E0] bg-white px-2 py-1 text-xs font-medium text-[var(--theme-accent)] hover:bg-[#F7F7F5]"
                                title={t.logPurchaseBtn}
                              >
                                <ShoppingBag className="h-3 w-3" />
                                {!compactTable && <span>{t.logPurchaseBtn}</span>}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteEstimateItem(item.id)}
                                className="rounded p-1 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                                aria-label={t.deleteItemAria(item.ingredientName)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    };

                    if (filteredEstimates.length === 0) {
                      return (
                        <tr>
                          <td
                            colSpan={selectedProjectId === 'all' ? 7 : 8}
                            className="py-8 text-center text-sm text-[#787A74]"
                          >
                            {t.noEstimateItems}
                          </td>
                        </tr>
                      );
                    }

                    if (selectedProjectId === 'all') {
                      return groupedEstimatesByProject.map((group) => (
                        <Fragment key={group.key}>
                          <tr className="bg-[#F3F2F1] border-t border-[#D2D0CE]">
                            <td colSpan={7} className="px-2.5 py-2">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  {group.code && (
                                    <span className="font-mono font-bold text-[var(--theme-accent)] shrink-0">
                                      {group.code}
                                    </span>
                                  )}
                                  <span className="font-semibold text-[#181917] truncate">
                                    {group.title}
                                  </span>
                                  <span className="text-[11px] text-[#605E5C] font-mono tabular-nums">
                                    ({group.items.length})
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#323130]">
                                  <span>
                                    {t.planWord}:{' '}
                                    <strong>
                                      {formatCurrencyRub(group.plannedSum, language, currency)}
                                    </strong>
                                  </span>
                                  <span>
                                    {t.boughtWord}:{' '}
                                    <strong>
                                      {formatCurrencyRub(group.boughtSum, language, currency)}
                                    </strong>
                                  </span>
                                </div>
                              </div>
                            </td>
                          </tr>
                          {group.items.map((item) => renderEstimateRow(item, false))}
                        </Fragment>
                      ));
                    }

                    return filteredEstimates.map((item) => renderEstimateRow(item, true));
                  })()}
                </tbody>
              </table>
            </div>

            {/* Status Icon Legend */}
            <div className="flex flex-wrap items-center gap-4 border-t border-[#EDEBE9] pt-2.5 text-[11px] text-[#605E5C]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#605E5C]" />
                {t.pendingStatus}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[#B45309]" />
                {tr(language, {
                  ru: 'В пути / Частично',
                  en: 'In transit / Partial',
                  it: 'In transito / Parziale',
                  es: 'En camino / Parcial',
                  de: 'Unterwegs / Teilweise',
                })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PackageCheck className="h-3.5 w-3.5 text-[#15803D]" />
                {tr(language, {
                  ru: 'На складе / Закрыто',
                  en: 'In stock / Covered',
                  it: 'In magazzino / Coperto',
                  es: 'En almacén / Cubierto',
                  de: 'Auf Lager / Abgedeckt',
                })}
              </span>
            </div>

            {/* Quick Purchase Inline Drawer */}
            {quickEstimateId && (
              <div className="rounded-lg border border-[var(--theme-accent)]/30 bg-[var(--theme-accent)]/5 p-4 space-y-3">
                {(() => {
                  const target = estimates.find((e) => e.id === quickEstimateId);
                  if (!target) return null;
                  const targetUnit = formatUnit(target.unit, language);
                  return (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#181917]">
                          {t.quickPurchaseTitle(target.ingredientName)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuickEstimateId(null)}
                          className="text-xs text-[#575955] hover:text-[#181917]"
                        >
                          {t.cancel}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 items-end">
                        <div>
                          <label className="block text-[11px] text-[#575955] mb-1">
                            {t.qtyWithUnit(targetUnit)}
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.1"
                            value={qpQty}
                            onChange={(e) => setQpQty(e.target.value)}
                            className="w-full rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#575955] mb-1">
                            {t.pricePerUnit(targetUnit, currencySymbol)}
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.1"
                            value={qpUnitPrice}
                            onChange={(e) => setQpUnitPrice(e.target.value)}
                            className="w-full rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#575955] mb-1">
                            {t.supplier}
                          </label>
                          <input
                            type="text"
                            value={qpSupplier}
                            onChange={(e) => setQpSupplier(e.target.value)}
                            placeholder={t.storeNamePlaceholder}
                            className="w-full rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1.5 text-xs"
                          />
                          {enabledSupplierStores.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {enabledSupplierStores.slice(0, 4).map((st) => (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() => setQpSupplier(st.name)}
                                  className={`rounded border px-1.5 py-0.5 text-[10px] transition-colors ${
                                    qpSupplier.trim().toLowerCase() === st.name.toLowerCase()
                                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-medium'
                                      : 'border-[#E4E4E0] bg-white text-[#575955] hover:text-[#181917]'
                                  }`}
                                >
                                  {st.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#575955] mb-1">
                            {t.purchaseDate}
                          </label>
                          <input
                            type="date"
                            value={qpDate}
                            onChange={(e) => setQpDate(e.target.value)}
                            className="w-full rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1.5 font-mono text-xs"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => submitQuickPurchase(target)}
                          className="rounded-lg bg-[var(--theme-accent)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
                        >
                          {t.recordPurchaseBtn}
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            {/* Add Estimate Line Form */}
            <form
              onSubmit={handleAddEstimate}
              className="rounded-lg border border-[#EAEAE6] bg-[#FAFBF9] p-4 space-y-3"
            >
              <div className="text-xs font-semibold text-[#181917]">
                {t.addEstimateTitle}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <UnifiedSelect
                  value={estProjId}
                  onChange={(e) => setEstProjId(e.target.value)}
                  required
                  className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#181917]"
                >
                  <option value="">{t.selectProject}</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.title}
                    </option>
                  ))}
                </UnifiedSelect>
                <UnifiedSelect
                  value={estIngId}
                  onChange={(e) => handleSelectEstIng(e.target.value)}
                  className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#3F413D]"
                >
                  <option value="">
                    {t.chooseFromCatalog}
                  </option>
                  {ingredients.map((i) => {
                    const uPrice =
                      i.quantityGrams > 0 && i.priceTotal > 0 ? i.priceTotal / i.quantityGrams : 0;
                    return (
                      <option key={i.id} value={i.id}>
                        {i.name}
                        {uPrice > 0 ? ` — ${formatCurrencyDecimal(uPrice, language, currency)}/${i.unit}` : ''}
                      </option>
                    );
                  })}
                </UnifiedSelect>
                <input
                  type="text"
                  required
                  value={estName}
                  onChange={(e) => setEstName(e.target.value)}
                  placeholder={t.ingOrPackPlaceholder}
                  className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#181917]"
                />
                <UnifiedSelect
                  value={estCategory}
                  onChange={(e) => setEstCategory(e.target.value as BudgetCategory)}
                  className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#181917]"
                >
                  {(Object.keys(BUDGET_CATEGORY_LABELS) as BudgetCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {getBudgetCategoryLabel(cat, language)}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 items-end">
                <div>
                  <label className="block text-[11px] text-[#6B6D68] mb-1">
                    {t.requiredLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={estQty}
                    onChange={(e) => setEstQty(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#6B6D68] mb-1">
                    {t.unitLabel}
                  </label>
                  <UnifiedSelect
                    value={estUnit}
                    onChange={(e) => setEstUnit(e.target.value as MeasurementUnit)}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs"
                  >
                    {(['г', 'мл', 'кг', 'шт'] as MeasurementUnit[]).map((u) => (
                      <option key={u} value={u}>
                        {formatUnit(u, language)}
                      </option>
                    ))}
                  </UnifiedSelect>
                </div>
                <div>
                  <label className="block text-[11px] text-[#6B6D68] mb-1">
                    {t.planPricePerUnit(currencySymbol)}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={estUnitPrice}
                    onChange={(e) => setEstUnitPrice(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#6B6D68] mb-1">
                    {t.commentLabel}
                  </label>
                  <input
                    type="text"
                    value={estNotes}
                    onChange={(e) => setEstNotes(e.target.value)}
                    placeholder={t.notePlaceholder}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t.addBtn}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* SUB-TAB 1: MASTER PURCHASE JOURNAL (OPENS FIRST) */}
      {subTab === 'purchases' && (
        <div className="space-y-4">
          {/* Collapsible Add Purchase Form */}
          {showAddPurchaseForm && (
            <form
              onSubmit={(e) => {
                handleAddPurchase(e);
                setShowAddPurchaseForm(false);
              }}
              className="rounded-xl border border-[#E4E4E0] bg-[#FAF9F8] p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E4E4E0] pb-2.5">
                <h2 className="text-sm font-semibold text-[#181917]">
                  {t.recordActualTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddPurchaseForm(false)}
                  className="text-xs text-[#605E5C] hover:text-[#181917]"
                >
                  {t.cancel}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <UnifiedSelect
                  value={purIngId}
                  onChange={(e) => handleSelectPurIng(e.target.value)}
                  className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#3F413D]"
                >
                  <option value="">{t.chooseFromCatalog}</option>
                  {ingredients.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </UnifiedSelect>
                <input
                  type="text"
                  required
                  value={purName}
                  onChange={(e) => setPurName(e.target.value)}
                  placeholder={t.purchasedItemPlaceholder}
                  className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#181917]"
                />
                <UnifiedSelect
                  value={purCategory}
                  onChange={(e) => setPurCategory(e.target.value as BudgetCategory)}
                  aria-label={t.purchaseCategoryAria}
                  className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#181917]"
                >
                  {(Object.keys(BUDGET_CATEGORY_LABELS) as BudgetCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {getBudgetCategoryLabel(cat, language)}
                    </option>
                  ))}
                </UnifiedSelect>
                <UnifiedSelect
                  value={purProjectId}
                  onChange={(e) => {
                    setPurProjectId(e.target.value);
                    setPurEstimateId('');
                  }}
                  className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#181917]"
                >
                  <option value="">{t.noProjectLink}</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.title}
                    </option>
                  ))}
                </UnifiedSelect>
                <UnifiedSelect
                  value={purEstimateId}
                  onChange={(e) => {
                    const eid = e.target.value;
                    setPurEstimateId(eid);
                    const est = estimateMap[eid];
                    if (est) setPurCategory(est.category);
                  }}
                  disabled={!purProjectId}
                  className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#181917] disabled:bg-[#F7F7F5] disabled:text-[#8B8D87]"
                >
                  <option value="">{t.linkToEstimate}</option>
                  {estimates
                    .filter((e) => e.projectId === purProjectId)
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.ingredientName} ({e.requiredQuantity} {formatUnit(e.unit, language)})
                      </option>
                    ))}
                </UnifiedSelect>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 items-end">
                <div>
                  <label className="block text-[11px] text-[#6B6D68] mb-1">
                    {t.quantityLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    required
                    value={purQty}
                    onChange={(e) => setPurQty(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#6B6D68] mb-1">
                    {t.unitLabel}
                  </label>
                  <UnifiedSelect
                    value={purUnit}
                    onChange={(e) => setPurUnit(e.target.value as MeasurementUnit)}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs"
                  >
                    {(['г', 'мл', 'кг', 'шт'] as MeasurementUnit[]).map((u) => (
                      <option key={u} value={u}>
                        {formatUnit(u, language)}
                      </option>
                    ))}
                  </UnifiedSelect>
                </div>
                <div>
                  <label className="block text-[11px] text-[#6B6D68] mb-1">
                    {t.pricePerUnitShort(currencySymbol)}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    required
                    value={purUnitPrice}
                    onChange={(e) => setPurUnitPrice(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#6B6D68] mb-1">
                    {t.supplier}
                  </label>
                  <input
                    type="text"
                    required
                    value={purSupplier}
                    onChange={(e) => setPurSupplier(e.target.value)}
                    placeholder={t.storePlaceholder}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs"
                  />
                  {enabledSupplierStores.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {enabledSupplierStores.slice(0, 4).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setPurSupplier(st.name)}
                          className={`rounded border px-1.5 py-0.5 text-[10px] transition-colors ${
                            purSupplier.trim().toLowerCase() === st.name.toLowerCase()
                              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-medium'
                              : 'border-[#E4E4E0] bg-white text-[#575955] hover:text-[#181917]'
                          }`}
                        >
                          {st.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] text-[#6B6D68] mb-1">
                    {t.purchaseDate}
                  </label>
                  <input
                    type="date"
                    value={purDate}
                    onChange={(e) => setPurDate(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {t.saveBtn} (
                    {formatCurrencyRub(
                      (Number(purQty) || 0) * (Number(purUnitPrice) || 0),
                      language,
                      currency
                    )})
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* Master Purchase Journal with Multi-Filter, Project Grouping, Compact Mode & Export */}
          <section className="rounded-xl border border-[#E4E4E0] bg-white p-5 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-[#EAEAE6] pb-3.5">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#181917]">
                  {t.masterJournalTitle}
                </h2>
                <p className="mt-0.5 text-xs text-[#6B6D68] tabular-nums">
                  {t.showingPurchases(filteredPurchases.length, purchases.length)}
                  <strong className="font-mono text-[#181917]">
                    {formatCurrencyRub(overviewMetrics.filteredPurchasesSum, language, currency)}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleCompactTable}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    compactTable
                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                      : 'border-[#E4E4E0] bg-white text-[#3F413D] hover:bg-[#F7F7F5]'
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  <span>
                    {tr(language, {
                      ru: 'Компактная таблица',
                      en: 'Compact table',
                      it: 'Tabella compatta',
                      es: 'Tabla compacta',
                      de: 'Kompakte Tabelle',
                    })}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPurchasesExcel}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#107C41]/30 bg-[#ECFDF5] px-2.5 py-1.5 text-xs font-medium text-[#15803D] hover:bg-[#D1FAE5] whitespace-nowrap"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Excel</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRequestPdfExport('purchases')}
                  disabled={exportingPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] disabled:opacity-50 whitespace-nowrap"
                >
                  <FileText className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                  <span>
                    {exportingPdf && pdfExportTarget === 'purchases'
                      ? tr(language, {
                          ru: 'PDF...',
                          en: 'PDF...',
                          it: 'PDF...',
                          es: 'PDF...',
                          de: 'PDF...',
                        })
                      : tr(language, {
                          ru: 'PDF / Печать',
                          en: 'PDF / Print',
                          it: 'PDF / Stampa',
                          es: 'PDF / Imprimir',
                          de: 'PDF / Drucken',
                        })}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowAddPurchaseForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t.recordPurchaseBtn}</span>
                </button>
              </div>
            </div>

            {/* Filter Bar: Search, Supplier, Date Range on Left — All Projects Filter on RIGHT */}
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
                  <input
                    type="text"
                    value={filterIngredient}
                    onChange={(e) => setFilterIngredient(e.target.value)}
                    placeholder={t.ingredientSearchPlaceholder}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white py-1.5 pl-8 pr-3 text-xs"
                  />
                </div>

                <UnifiedSelect
                  value={filterSupplier}
                  onChange={(e) => setFilterSupplier(e.target.value)}
                  aria-label={t.filterBySupplierAria}
                  className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-1.5 text-xs text-[#181917]"
                >
                  <option value="all">{t.allSuppliers}</option>
                  {uniqueSuppliers.map((sup) => (
                    <option key={sup} value={sup}>
                      {sup}
                    </option>
                  ))}
                </UnifiedSelect>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-[#6B6D68] shrink-0">{t.fromLabel}</span>
                  <input
                    type="date"
                    value={filterDateFrom}
                    onChange={(e) => setFilterDateFrom(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-[#6B6D68] shrink-0">{t.toLabel}</span>
                  <input
                    type="date"
                    value={filterDateTo}
                    onChange={(e) => setFilterDateTo(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
              </div>

              {/* Project filter anchored on the RIGHT */}
              <div className="lg:w-60 shrink-0">
                <UnifiedSelect
                  value={filterProject}
                  onChange={(e) => setFilterProject(e.target.value)}
                  aria-label={t.filterByProjectAria}
                  className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAF9F8] px-3 py-1.5 text-xs font-medium text-[#181917]"
                >
                  <option value="all">{t.allProjects}</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.title}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table
                className={`w-full min-w-[760px] border-collapse text-left ${
                  compactTable ? 'text-xs' : 'text-sm'
                }`}
              >
                <thead>
                  <tr className="border-b border-[#E4E4E0] bg-[#FAF9F8] text-[11px] font-semibold text-[#6B6D68]">
                    <th className={compactTable ? 'py-1.5 px-2' : 'py-2.5 pr-3'}>{t.colDate}</th>
                    <th className={compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'}>
                      {t.colIngredient}
                    </th>
                    <th className={compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'}>
                      {t.colSupplier}
                    </th>
                    {filterProject !== 'all' && (
                      <th className={compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'}>
                        {t.colProject}
                      </th>
                    )}
                    <th className={`${compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'} text-right`}>
                      {t.colQty}
                    </th>
                    <th className={`${compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'} text-right`}>
                      {t.colPriceUnit}
                    </th>
                    <th className={`${compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'} text-right`}>
                      {t.colTotal}
                    </th>
                    <th className={`${compactTable ? 'py-1.5 px-2' : 'py-2.5 px-2'} text-center`}>
                      {t.colStatus}
                    </th>
                    <th className={`${compactTable ? 'py-1.5 pl-2' : 'py-2.5 pl-2'} text-right`} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAE6]">
                  {(() => {
                    const renderPurchaseRow = (rec: PurchaseRecord, showProjectCol: boolean) => {
                      const proj = rec.projectId ? projectMap[rec.projectId] : undefined;
                      const st = resolvePurchaseStatus(rec);
                      const cellY = compactTable ? 'py-1.5' : 'py-2.5';

                      return (
                        <tr key={rec.id} className="hover:bg-[#FAFBF9]">
                          <td
                            className={`${cellY} ${
                              compactTable ? 'px-2' : 'pr-3'
                            } font-mono text-xs tabular-nums text-[#575955] whitespace-nowrap`}
                          >
                            {rec.date}
                          </td>
                          <td className={`${cellY} px-2`}>
                            <div className="font-medium text-[#181917] leading-snug">
                              {rec.ingredientName}
                              {compactTable && (
                                <span className="ml-2 text-[11px] font-normal text-[#797775]">
                                  {getBudgetCategoryLabel(resolvePurchaseCategory(rec), language)}
                                </span>
                              )}
                            </div>
                            {!compactTable && (
                              <div className="text-[11px] text-[#6B6D68]">
                                {getBudgetCategoryLabel(resolvePurchaseCategory(rec), language)}
                                {rec.notes ? ` · ${rec.notes}` : ''}
                              </div>
                            )}
                          </td>
                          <td className={`${cellY} px-2 text-xs text-[#3F413D] whitespace-nowrap`}>
                            {rec.supplier}
                          </td>
                          {showProjectCol && (
                            <td className={`${cellY} px-2 text-xs text-[#575955] whitespace-nowrap`}>
                              {proj ? `${proj.code} · ${proj.title}` : t.generalStock}
                            </td>
                          )}
                          <td className={`${cellY} px-2 text-right font-mono text-xs tabular-nums whitespace-nowrap`}>
                            {rec.quantity} {formatUnit(rec.unit, language)}
                          </td>
                          <td className={`${cellY} px-2 text-right font-mono text-xs tabular-nums text-[#575955] whitespace-nowrap`}>
                            {formatCurrencyDecimal(rec.unitPrice, language, currency)}
                          </td>
                          <td className={`${cellY} px-2 text-right font-mono text-xs font-semibold tabular-nums text-[#181917] whitespace-nowrap`}>
                            {formatCurrencyRub(rec.totalCost, language, currency)}
                          </td>
                          <td className={`${cellY} px-2 text-center whitespace-nowrap`}>
                            {renderStatusIcon(st.kind, st.label)}
                          </td>
                          <td className={`${cellY} pl-2 text-right whitespace-nowrap`}>
                            <button
                              type="button"
                              onClick={() => onDeletePurchaseRecord(rec.id)}
                              className="rounded p-1 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                              aria-label={t.deletePurchaseAria(rec.ingredientName)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    };

                    if (filteredPurchases.length === 0) {
                      return (
                        <tr>
                          <td
                            colSpan={filterProject === 'all' ? 8 : 9}
                            className="py-8 text-center text-sm text-[#787A74]"
                          >
                            {t.noPurchasesMatch}
                          </td>
                        </tr>
                      );
                    }

                    if (filterProject === 'all') {
                      return groupedPurchasesByProject.map((group) => (
                        <Fragment key={group.key}>
                          <tr className="bg-[#F3F2F1] border-t border-[#D2D0CE]">
                            <td colSpan={8} className="px-2.5 py-2">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  {group.code && (
                                    <span className="font-mono font-bold text-[var(--theme-accent)] shrink-0">
                                      {group.code}
                                    </span>
                                  )}
                                  <span className="font-semibold text-[#181917] truncate">
                                    {group.title}
                                  </span>
                                  <span className="text-[11px] text-[#605E5C] font-mono tabular-nums">
                                    ({group.items.length})
                                  </span>
                                </div>
                                <span className="font-mono text-xs font-semibold tabular-nums text-[#181917]">
                                  {formatCurrencyRub(group.totalSum, language, currency)}
                                </span>
                              </div>
                            </td>
                          </tr>
                          {group.items.map((rec) => renderPurchaseRow(rec, false))}
                        </Fragment>
                      ));
                    }

                    return filteredPurchases.map((rec) => renderPurchaseRow(rec, true));
                  })()}
                </tbody>
              </table>
            </div>

            {/* Status Icon Legend */}
            <div className="flex flex-wrap items-center gap-4 border-t border-[#EDEBE9] pt-2.5 text-[11px] text-[#605E5C]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#605E5C]" />
                {t.pendingStatus}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[#B45309]" />
                {tr(language, {
                  ru: 'В пути',
                  en: 'In transit',
                  it: 'In transito',
                  es: 'En camino',
                  de: 'Unterwegs',
                })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PackageCheck className="h-3.5 w-3.5 text-[#15803D]" />
                {tr(language, {
                  ru: 'На складе',
                  en: 'In stock',
                  it: 'In magazzino',
                  es: 'En almacén',
                  de: 'Auf Lager',
                })}
              </span>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 3: EQUIPMENT & BOTTLES PURCHASES */}
      {subTab === 'equipment_bottles' && (
        <div className="space-y-6">
          {/* Category Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E4E4E0] bg-white p-5">
              <div className="text-xs text-[#6B6D68]">
                {t.bottlesVialsTitle}
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#181917]">
                {formatCurrencyRub(equipmentSummary.glasswareSum, language, currency)}
              </div>
              <div className="mt-1 text-xs text-[#6B6D68] tabular-nums">
                {equipmentSummary.glasswareCount} {t.purchasesCountWord}
              </div>
            </div>

            <div className="rounded-xl border border-[#E4E4E0] bg-white p-5">
              <div className="text-xs text-[#6B6D68]">
                {t.scalesEquipmentTitle}
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#181917]">
                {formatCurrencyRub(equipmentSummary.equipmentSum, language, currency)}
              </div>
              <div className="mt-1 text-xs text-[#6B6D68] tabular-nums">
                {equipmentSummary.equipmentCount} {t.purchasesCountWord}
              </div>
            </div>

            <div className="rounded-xl border border-[#E4E4E0] bg-white p-5">
              <div className="text-xs text-[#6B6D68]">
                {t.packagingCapsTitle}
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#181917]">
                {formatCurrencyRub(equipmentSummary.packagingSum, language, currency)}
              </div>
              <div className="mt-1 text-xs text-[#6B6D68] tabular-nums">
                {equipmentSummary.packagingCount} {t.purchasesCountWord}
              </div>
            </div>
          </div>

          {/* Add Equipment / Bottle Purchase Form */}
          <form
            onSubmit={handleAddEquipmentBottlePurchase}
            className="rounded-xl border border-[#E4E4E0] bg-white p-6 space-y-4"
          >
            <h2 className="font-serif text-2xl font-semibold text-[#181917]">
              {t.logEqBottleTitle}
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <UnifiedSelect
                value={eqCategory}
                onChange={(e) =>
                  setEqCategory(e.target.value as 'glassware' | 'equipment' | 'packaging')
                }
                aria-label={t.categoryAria}
                className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#181917]"
              >
                <option value="glassware">{getBudgetCategoryLabel('glassware', language)}</option>
                <option value="equipment">{getBudgetCategoryLabel('equipment', language)}</option>
                <option value="packaging">{getBudgetCategoryLabel('packaging', language)}</option>
              </UnifiedSelect>

              <input
                type="text"
                required
                value={eqName}
                onChange={(e) => setEqName(e.target.value)}
                placeholder={t.eqNamePlaceholder}
                className="lg:col-span-2 rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#181917]"
              />

              <UnifiedSelect
                value={eqProjectId}
                onChange={(e) => setEqProjectId(e.target.value)}
                className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#181917]"
              >
                <option value="">
                  {t.generalStudioOption}
                </option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.title}
                  </option>
                ))}
              </UnifiedSelect>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 items-end">
              <div>
                <label className="block text-[11px] text-[#6B6D68] mb-1">
                  {t.quantityLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={eqQty}
                  onChange={(e) => setEqQty(e.target.value)}
                  className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 font-mono text-xs tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#6B6D68] mb-1">
                  {t.unitLabel}
                </label>
                <UnifiedSelect
                  value={eqUnit}
                  onChange={(e) => setEqUnit(e.target.value as MeasurementUnit)}
                  className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs"
                >
                  {(['шт', 'мл', 'г', 'кг'] as MeasurementUnit[]).map((u) => (
                    <option key={u} value={u}>
                      {formatUnit(u, language)}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>

              <div>
                <label className="block text-[11px] text-[#6B6D68] mb-1">
                  {t.pricePerPiece(currencySymbol)}
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  required
                  value={eqUnitPrice}
                  onChange={(e) => setEqUnitPrice(e.target.value)}
                  className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 font-mono text-xs tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#6B6D68] mb-1">
                  {t.supplierStoreLabel}
                </label>
                <input
                  type="text"
                  required
                  value={eqSupplier}
                  onChange={(e) => setEqSupplier(e.target.value)}
                  placeholder={t.supplierPlaceholder}
                  className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs"
                />
                {enabledSupplierStores.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {enabledSupplierStores.slice(0, 4).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setEqSupplier(st.name)}
                        className={`rounded border px-1.5 py-0.5 text-[10px] transition-colors ${
                          eqSupplier.trim().toLowerCase() === st.name.toLowerCase()
                            ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-medium'
                            : 'border-[#E4E4E0] bg-white text-[#575955] hover:text-[#181917]'
                        }`}
                      >
                        {st.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] text-[#6B6D68] mb-1">
                  {t.purchaseDate}
                </label>
                <input
                  type="date"
                  value={eqDate}
                  onChange={(e) => setEqDate(e.target.value)}
                  className="w-full rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-2 font-mono text-xs"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {t.addBtn} (
                  {formatCurrencyRub(
                    (Number(eqQty) || 0) * (Number(eqUnitPrice) || 0),
                    language,
                    currency
                  )})
                </span>
              </button>
            </div>

            <input
              type="text"
              value={eqNotes}
              onChange={(e) => setEqNotes(e.target.value)}
              placeholder={t.eqNotesPlaceholder}
              className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs"
            />
          </form>

          {/* Planned Equipment & Bottle Estimates */}
          {equipmentEstimates.length > 0 && (
            <section className="rounded-xl border border-[#E4E4E0] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#EAEAE6] pb-3">
                <h3 className="text-sm font-semibold text-[#181917]">
                  {t.plannedEqTitle}
                </h3>
              </div>
              <div className="divide-y divide-[#EAEAE6]">
                {equipmentEstimates.map((est) => {
                  const proj = projectMap[est.projectId];
                  const boughtQty = purchases
                    .filter((p) => p.estimateItemId === est.id)
                    .reduce((s, p) => s + p.quantity, 0);
                  const covered = boughtQty >= est.requiredQuantity && est.requiredQuantity > 0;
                  return (
                    <div
                      key={est.id}
                      className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[#181917]">{est.ingredientName}</div>
                        <div className="text-[11px] text-[#6B6D68] tabular-nums">
                          {proj ? `${proj.code} · ${proj.title}` : '—'} ·{' '}
                          {getBudgetCategoryLabel(est.category, language)} · {t.planWord}:{' '}
                          {est.requiredQuantity} {formatUnit(est.unit, language)} ({t.boughtWord}:{' '}
                          {boughtQty})
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-xs font-medium ${
                            covered ? 'text-[#15803D]' : 'text-[#6B6D68]'
                          }`}
                        >
                          {covered ? t.coveredStatus : t.pendingStatus}
                        </span>
                        {!covered && (
                          <button
                            type="button"
                            onClick={() => {
                              setEqName(est.ingredientName);
                              setEqCategory(
                                est.category === 'equipment' || est.category === 'packaging'
                                  ? est.category
                                  : 'glassware'
                              );
                              setEqProjectId(est.projectId);
                              setEqQty(String(Math.max(1, est.requiredQuantity - boughtQty)));
                              setEqUnit(est.unit);
                              setEqUnitPrice(String(est.estimatedUnitPrice));
                            }}
                            className="rounded border border-[#E4E4E0] bg-[#FAFBF9] px-2.5 py-1 text-xs font-medium text-[var(--theme-accent)] hover:bg-white"
                          >
                            {t.fillFormBtn}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Equipment & Bottles Purchases Table */}
          <section className="rounded-xl border border-[#E4E4E0] bg-white p-6 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-[#EAEAE6] pb-4">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#181917]">
                  {t.eqJournalTitle}
                </h2>
                <p className="mt-0.5 text-xs text-[#6B6D68] tabular-nums">
                  {t.showingRecords(filteredEquipmentBottlePurchases.length, equipmentBottlePurchasesAll.length)}
                  <strong className="text-[#181917]">
                    {formatCurrencyRub(
                      filteredEquipmentBottlePurchases.reduce((s, p) => s + p.totalCost, 0),
                      language,
                      currency
                    )}
                  </strong>
                </p>
              </div>

              {/* Filter by subtype */}
              <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#EEEEEC] p-1 w-fit">
                {(
                  [
                    { id: 'all', label: t.filterAll },
                    { id: 'glassware', label: t.filterBottles },
                    { id: 'equipment', label: t.filterEquipment },
                    { id: 'packaging', label: t.filterPackaging },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEqCategoryFilter(tab.id)}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      eqCategoryFilter === tab.id
                        ? 'bg-white text-[#181917] shadow-xs'
                        : 'text-[#575955] hover:text-[#181917]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search & Supplier Filter */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
                <input
                  type="text"
                  value={eqSearch}
                  onChange={(e) => setEqSearch(e.target.value)}
                  placeholder={t.searchEqPlaceholder}
                  className="w-full rounded-lg border border-[#E4E4E0] bg-white py-1.5 pl-8 pr-3 text-xs"
                />
              </div>

              <UnifiedSelect
                value={eqSupplierFilter}
                onChange={(e) => setEqSupplierFilter(e.target.value)}
                aria-label={t.filterBySupplierAria}
                className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-1.5 text-xs text-[#181917]"
              >
                <option value="all">{t.allSuppliers}</option>
                {equipmentSummary.suppliers.map((sup) => (
                  <option key={sup} value={sup}>
                    {sup}
                  </option>
                ))}
              </UnifiedSelect>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E4E4E0] text-[11px] font-semibold text-[#6B6D68]">
                    <th className="py-2.5 pr-3">{t.colDate}</th>
                    <th className="py-2.5 px-2">{t.colItemCategory}</th>
                    <th className="py-2.5 px-2">{t.colSupplier}</th>
                    <th className="py-2.5 px-2">{t.colProject}</th>
                    <th className="py-2.5 px-2 text-right">{t.colQty}</th>
                    <th className="py-2.5 px-2 text-right">{t.colPriceUnit}</th>
                    <th className="py-2.5 px-2 text-right">{t.colTotal}</th>
                    <th className="py-2.5 pl-2 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAE6]">
                  {filteredEquipmentBottlePurchases.map((rec) => {
                    const proj = rec.projectId ? projectMap[rec.projectId] : undefined;
                    const cat = resolvePurchaseCategory(rec);
                    return (
                      <tr key={rec.id} className="hover:bg-[#FAFBF9]">
                        <td className="py-3 pr-3 font-mono text-xs tabular-nums text-[#575955]">
                          {rec.date}
                        </td>
                        <td className="py-3 px-2">
                          <div className="font-medium text-[#181917]">{rec.ingredientName}</div>
                          <div className="text-[11px] text-[#6B6D68]">
                            {getBudgetCategoryLabel(cat, language)}
                            {rec.notes ? ` · ${rec.notes}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-2 text-xs text-[#3F413D]">{rec.supplier}</td>
                        <td className="py-3 px-2 text-xs text-[#575955]">
                          {proj ? `${proj.code} · ${proj.title}` : t.generalStudioShort}
                        </td>
                        <td className="py-3 px-2 text-right font-mono text-xs tabular-nums">
                          {rec.quantity} {formatUnit(rec.unit, language)}
                        </td>
                        <td className="py-3 px-2 text-right font-mono text-xs tabular-nums text-[#575955]">
                          {formatCurrencyDecimal(rec.unitPrice, language, currency)}
                        </td>
                        <td className="py-3 px-2 text-right font-mono text-xs font-semibold tabular-nums text-[#181917]">
                          {formatCurrencyRub(rec.totalCost, language, currency)}
                        </td>
                        <td className="py-3 pl-2 text-right">
                          <button
                            type="button"
                            onClick={() => onDeletePurchaseRecord(rec.id)}
                            className="rounded p-1.5 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                            aria-label={t.deletePurchaseAria(rec.ingredientName)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredEquipmentBottlePurchases.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-sm text-[#787A74]">
                        {t.noEqPurchases}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 4: INTERACTIVE BOTTLE COST CALCULATOR */}
      {subTab === 'calculator' && (
        <BottleCostCalculator
          projects={projects}
          ingredients={ingredients}
          language={language}
          currency={currency}
          onUpdateProject={onUpdateProject}
          onAppliedToast={onToast}
        />
      )}

      {/* SUB-TAB 5: SOLVENT & CONCENTRATION DILUTION CALCULATOR */}
      {subTab === 'dilution' && (
        <SolventDilutionCalculator
          projects={projects}
          ingredients={ingredients}
          language={language}
          onUpdateProject={onUpdateProject}
          onAppliedToast={onToast}
        />
      )}

      {/* Off-screen A4 Print/PDF Host (only mounted during PDF export) */}
      {pdfExportTarget && (
        <div
          ref={pdfHostRef}
          aria-hidden="true"
          className="fixed -left-[12000px] top-0 w-[794px] bg-white text-[#181917] pointer-events-none"
        >
          {(() => {
            const ROWS_PER_PAGE = 26;

            type PdfRow =
              | { type: 'group'; title: string; subtotal: string }
              | {
                  type: 'item';
                  c1: string;
                  c2: string;
                  c3: string;
                  c4: string;
                  c5: string;
                  c6: string;
                };

            const flatRows: PdfRow[] = [];

            if (pdfExportTarget === 'purchases') {
              if (filterProject === 'all') {
                for (const g of groupedPurchasesByProject) {
                  flatRows.push({
                    type: 'group',
                    title: g.code ? `${g.code} — ${g.title} (${g.items.length})` : `${g.title} (${g.items.length})`,
                    subtotal: formatCurrencyRub(g.totalSum, language, currency),
                  });
                  for (const rec of g.items) {
                    const st = resolvePurchaseStatus(rec);
                    flatRows.push({
                      type: 'item',
                      c1: rec.date,
                      c2: rec.ingredientName,
                      c3: rec.supplier,
                      c4: `${rec.quantity} ${formatUnit(rec.unit, language)}`,
                      c5: formatCurrencyRub(rec.totalCost, language, currency),
                      c6: st.label,
                    });
                  }
                }
              } else {
                for (const rec of filteredPurchases) {
                  const st = resolvePurchaseStatus(rec);
                  flatRows.push({
                    type: 'item',
                    c1: rec.date,
                    c2: rec.ingredientName,
                    c3: rec.supplier,
                    c4: `${rec.quantity} ${formatUnit(rec.unit, language)}`,
                    c5: formatCurrencyRub(rec.totalCost, language, currency),
                    c6: st.label,
                  });
                }
              }
            } else {
              if (selectedProjectId === 'all') {
                for (const g of groupedEstimatesByProject) {
                  flatRows.push({
                    type: 'group',
                    title: g.code ? `${g.code} — ${g.title} (${g.items.length})` : `${g.title} (${g.items.length})`,
                    subtotal: `${t.planWord}: ${formatCurrencyRub(g.plannedSum, language, currency)}`,
                  });
                  for (const item of g.items) {
                    const matched = purchases.filter(
                      (p) =>
                        p.estimateItemId === item.id ||
                        (p.projectId === item.projectId &&
                          item.ingredientId &&
                          p.ingredientId === item.ingredientId)
                    );
                    const boughtQty = matched.reduce((s, p) => s + p.quantity, 0);
                    const boughtSum = matched.reduce((s, p) => s + p.totalCost, 0);
                    const effPrice = getEffectiveEstimateUnitPrice(item);
                    const plannedSum = item.requiredQuantity * effPrice;
                    const isCovered = boughtQty >= item.requiredQuantity && item.requiredQuantity > 0;
                    const statusLabel = isCovered
                      ? t.coveredStatus
                      : boughtQty > 0
                        ? t.partialStatus
                        : t.pendingStatus;
                    flatRows.push({
                      type: 'item',
                      c1: item.ingredientName,
                      c2: getBudgetCategoryLabel(item.category, language),
                      c3: `${item.requiredQuantity} ${formatUnit(item.unit, language)}`,
                      c4: formatCurrencyRub(plannedSum, language, currency),
                      c5: formatCurrencyRub(boughtSum, language, currency),
                      c6: statusLabel,
                    });
                  }
                }
              } else {
                for (const item of filteredEstimates) {
                  const matched = purchases.filter(
                    (p) =>
                      p.estimateItemId === item.id ||
                      (p.projectId === item.projectId &&
                        item.ingredientId &&
                        p.ingredientId === item.ingredientId)
                  );
                  const boughtQty = matched.reduce((s, p) => s + p.quantity, 0);
                  const boughtSum = matched.reduce((s, p) => s + p.totalCost, 0);
                  const effPrice = getEffectiveEstimateUnitPrice(item);
                  const plannedSum = item.requiredQuantity * effPrice;
                  const isCovered = boughtQty >= item.requiredQuantity && item.requiredQuantity > 0;
                  const statusLabel = isCovered
                    ? t.coveredStatus
                    : boughtQty > 0
                      ? t.partialStatus
                      : t.pendingStatus;
                  flatRows.push({
                    type: 'item',
                    c1: item.ingredientName,
                    c2: getBudgetCategoryLabel(item.category, language),
                    c3: `${item.requiredQuantity} ${formatUnit(item.unit, language)}`,
                    c4: formatCurrencyRub(plannedSum, language, currency),
                    c5: formatCurrencyRub(boughtSum, language, currency),
                    c6: statusLabel,
                  });
                }
              }
            }

            const pages: PdfRow[][] = [];
            for (let i = 0; i < flatRows.length; i += ROWS_PER_PAGE) {
              pages.push(flatRows.slice(i, i + ROWS_PER_PAGE));
            }
            if (pages.length === 0) pages.push([]);

            const docTitle =
              pdfExportTarget === 'purchases' ? t.masterJournalTitle : t.reconciliationTitle;
            const totalFormatted =
              pdfExportTarget === 'purchases'
                ? formatCurrencyRub(overviewMetrics.filteredPurchasesSum, language, currency)
                : formatCurrencyRub(overviewMetrics.filteredEstimatesPlannedSum, language, currency);

            return pages.map((pageRows, pageIdx) => (
              <div
                key={pageIdx}
                data-pdf-sheet="true"
                className="w-[794px] h-[1123px] bg-white p-10 flex flex-col justify-between text-[#181917] box-border"
              >
                <div>
                  <div className="flex items-end justify-between border-b-2 border-[#181917] pb-3 mb-4">
                    <div>
                      <div className="text-[10px] uppercase tracking-widest text-[#605E5C]">
                        Perfume Studio · {todayIsoDate()}
                      </div>
                      <h1 className="text-xl font-bold text-[#181917] mt-0.5">{docTitle}</h1>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums">
                      <div className="text-[#605E5C]">
                        {tr(language, {
                          ru: 'Итого',
                          en: 'Total',
                          it: 'Totale',
                          es: 'Total',
                          de: 'Gesamt',
                        })}
                        :
                      </div>
                      <div className="text-base font-bold text-[#181917]">{totalFormatted}</div>
                    </div>
                  </div>

                  <table className="w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="border-b border-[#181917] bg-[#F3F2F1] text-left font-semibold">
                        {pdfExportTarget === 'purchases' ? (
                          <>
                            <th className="py-1.5 px-2">{t.colDate}</th>
                            <th className="py-1.5 px-2">{t.colIngredient}</th>
                            <th className="py-1.5 px-2">{t.colSupplier}</th>
                            <th className="py-1.5 px-2 text-right">{t.colQty}</th>
                            <th className="py-1.5 px-2 text-right">{t.colTotal}</th>
                            <th className="py-1.5 px-2 text-right">{t.colStatus}</th>
                          </>
                        ) : (
                          <>
                            <th className="py-1.5 px-2">{t.colIngredientItem}</th>
                            <th className="py-1.5 px-2">{t.categoryAria}</th>
                            <th className="py-1.5 px-2 text-right">{t.colPlanQty}</th>
                            <th className="py-1.5 px-2 text-right">{t.colPlanTotal}</th>
                            <th className="py-1.5 px-2 text-right">{t.colBoughtActual}</th>
                            <th className="py-1.5 px-2 text-right">{t.colStatus}</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((row, idx) =>
                        row.type === 'group' ? (
                          <tr key={`g-${idx}`} className="bg-[#EDEBE9] border-t border-[#C8C6C4]">
                            <td colSpan={4} className="py-1.5 px-2 font-bold text-[#181917]">
                              {row.title}
                            </td>
                            <td
                              colSpan={2}
                              className="py-1.5 px-2 text-right font-mono font-bold text-[#181917]"
                            >
                              {row.subtotal}
                            </td>
                          </tr>
                        ) : (
                          <tr key={`r-${idx}`} className="border-b border-[#E1DFDD]">
                            <td className="py-1.5 px-2 font-mono">{row.c1}</td>
                            <td className="py-1.5 px-2 font-medium">{row.c2}</td>
                            <td className="py-1.5 px-2 text-[#484644]">{row.c3}</td>
                            <td className="py-1.5 px-2 text-right font-mono">{row.c4}</td>
                            <td className="py-1.5 px-2 text-right font-mono font-semibold">
                              {row.c5}
                            </td>
                            <td className="py-1.5 px-2 text-right text-[#484644]">{row.c6}</td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between border-t border-[#E1DFDD] pt-2 text-[10px] text-[#605E5C] font-mono">
                  <span>{docTitle}</span>
                  <span>
                    {pageIdx + 1} / {pages.length}
                  </span>
                </div>
              </div>
            ));
          })()}
        </div>
      )}
    </div>
  );
}
