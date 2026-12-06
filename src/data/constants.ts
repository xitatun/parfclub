import type {
  AppCurrency,
  AppLanguage,
  AppSettings,
  BudgetCategory,
  ConcentrationType,
  HomeSectionsSettings,
  IngredientFilters,
  IngredientOrigin,
  IngredientStatus,
  JournalVerdict,
  MeasurementUnit,
  NoteTier,
  OlfactoryFamilyKey,
  ProjectStatus,
  SaleChannel,
  SillageLevel,
  ViewSettings,
} from '../types/perfume';

export const FAMILY_HEX_MAP: Record<OlfactoryFamilyKey, string> = {
  citrus: '#EAB308',
  floral: '#EC4899',
  woody: '#8B5E3C',
  spicy: '#DC2626',
  amber: '#D97706',
  green: '#16A34A',
  musk: '#94A3B8',
  gourmand: '#A855F7',
  aquatic: '#0284C7',
  leathery: '#4B5563',
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  idea: 'Идея',
  formulating: 'В разработке',
  macerating: 'Мацерация',
  completed: 'Готово',
  archived: 'Архив',
};

export const PROJECT_STATUS_LABELS_EN: Record<ProjectStatus, string> = {
  idea: 'Idea',
  formulating: 'Formulating',
  macerating: 'Macerating',
  completed: 'Completed',
  archived: 'Archived',
};

const PROJECT_STATUS_LABELS_BY_LANG: Record<AppLanguage, Record<ProjectStatus, string>> = {
  ru: PROJECT_STATUS_LABELS,
  
  
  
  
};

export function getProjectStatusLabel(status: ProjectStatus, lang: AppLanguage = 'ru'): string {
  return PROJECT_STATUS_LABELS_BY_LANG[lang][status];
}

export const CONCENTRATION_TARGET_PERCENT: Record<
  ConcentrationType,
  { label: string; defaultPct: number; range: string }
> = {
  Extrait: { label: 'Extrait de Parfum', defaultPct: 25, range: '20–35%' },
  EDP: { label: 'Eau de Parfum', defaultPct: 18, range: '15–20%' },
  EDT: { label: 'Eau de Toilette', defaultPct: 12, range: '8–14%' },
  Cologne: { label: 'Eau de Cologne', defaultPct: 5, range: '3–7%' },
  Oil: { label: 'Масляные духи', defaultPct: 20, range: '15–30%' },
};

const OIL_CONCENTRATION_LABEL: Record<AppLanguage, string> = {
  ru: 'Масляные духи',
  
  
  
  
};

export function getConcentrationLabel(type: ConcentrationType, lang: AppLanguage = 'ru'): string {
  if (type === 'Oil') return OIL_CONCENTRATION_LABEL[lang];
  return CONCENTRATION_TARGET_PERCENT[type].label;
}

export const NOTE_TIER_LABELS: Record<NoteTier, string> = {
  top: 'Верхние ноты',
  heart: 'Ноты сердца',
  base: 'Базовые ноты',
  solvent: 'Растворитель / база',
};

export const NOTE_TIER_LABELS_EN: Record<NoteTier, string> = {
  top: 'Top Notes',
  heart: 'Heart Notes',
  base: 'Base Notes',
  solvent: 'Solvent / Carrier',
};

const NOTE_TIER_LABELS_BY_LANG: Record<AppLanguage, Record<NoteTier, string>> = {
  ru: NOTE_TIER_LABELS,
  
  
  
  
};

export function getNoteTierLabel(tier: NoteTier, lang: AppLanguage = 'ru'): string {
  return NOTE_TIER_LABELS_BY_LANG[lang][tier];
}

export const NOTE_TIER_SHORT: Record<NoteTier, string> = {
  top: 'Верх',
  heart: 'Сердце',
  base: 'База',
  solvent: 'Спирт/база',
};

export const NOTE_TIER_SHORT_EN: Record<NoteTier, string> = {
  top: 'Top',
  heart: 'Heart',
  base: 'Base',
  solvent: 'Carrier',
};

const NOTE_TIER_SHORT_BY_LANG: Record<AppLanguage, Record<NoteTier, string>> = {
  ru: NOTE_TIER_SHORT,
  
  
  
  
};

export function getNoteTierShort(tier: NoteTier, lang: AppLanguage = 'ru'): string {
  return NOTE_TIER_SHORT_BY_LANG[lang][tier];
}

export const OLFACTORY_FAMILIES: {
  key: OlfactoryFamilyKey;
  label: string;
  shortLabel: string;
  labels: Record<AppLanguage, string>;
  shortLabels: Record<AppLanguage, string>;
  color: string;
}[] = [
  {
    key: 'citrus',
    label: 'Цитрусовые',
    shortLabel: 'Цитрус',
    labels: {
      ru: 'Цитрусовые',
      
      
      
      
    },
    shortLabels: {
      ru: 'Цитрус',
      
      
      
      
    },
    color: '#D97706',
  },
  {
    key: 'floral',
    label: 'Цветочные',
    shortLabel: 'Цветы',
    labels: {
      ru: 'Цветочные',
      
      
      
      
    },
    shortLabels: {
      ru: 'Цветы',
      
      
      
      
    },
    color: '#BE185D',
  },
  {
    key: 'woody',
    label: 'Древесные',
    shortLabel: 'Дерево',
    labels: {
      ru: 'Древесные',
      
      
      
      
    },
    shortLabels: {
      ru: 'Дерево',
      
      
      
      
    },
    color: '#78350F',
  },
  {
    key: 'spicy',
    label: 'Пряные',
    shortLabel: 'Пряности',
    labels: {
      ru: 'Пряные',
      
      
      
      
    },
    shortLabels: {
      ru: 'Пряности',
      
      
      
      
    },
    color: '#B91C1C',
  },
  {
    key: 'amber',
    label: 'Амбровые / Бальзам',
    shortLabel: 'Амбра',
    labels: {
      ru: 'Амбровые / Бальзам',
      
      
      
      
    },
    shortLabels: {
      ru: 'Амбра',
      
      
      
      
    },
    color: '#B45309',
  },
  {
    key: 'green',
    label: 'Зелёные / Травы',
    shortLabel: 'Зелень',
    labels: {
      ru: 'Зелёные / Травы',
      
      
      
      
    },
    shortLabels: {
      ru: 'Зелень',
      
      
      
      
    },
    color: '#15803D',
  },
  {
    key: 'musk',
    label: 'Мускусные',
    shortLabel: 'Мускус',
    labels: {
      ru: 'Мускусные',
      
      
      
      
    },
    shortLabels: {
      ru: 'Мускус',
      
      
      
      
    },
    color: '#57534E',
  },
  {
    key: 'gourmand',
    label: 'Гурманские',
    shortLabel: 'Гурмэ',
    labels: {
      ru: 'Гурманские',
      
      
      
      
    },
    shortLabels: {
      ru: 'Гурмэ',
      
      
      
      
    },
    color: '#9A3412',
  },
  {
    key: 'aquatic',
    label: 'Свежие / Акватика',
    shortLabel: 'Свежие',
    labels: {
      ru: 'Свежие / Акватика',
      
      
      
      
    },
    shortLabels: {
      ru: 'Свежие',
      
      
      
      
    },
    color: '#0369A1',
  },
  {
    key: 'leathery',
    label: 'Кожаные / Дымные',
    shortLabel: 'Кожа',
    labels: {
      ru: 'Кожаные / Дымные',
      
      
      
      
    },
    shortLabels: {
      ru: 'Кожа',
      
      
      
      
    },
    color: '#3F3F46',
  },
];

export const OLFACTORY_FAMILY_MAP: Record<
  OlfactoryFamilyKey,
  {
    label: string;
    shortLabel: string;
    labels: Record<AppLanguage, string>;
    shortLabels: Record<AppLanguage, string>;
    color: string;
  }
> = OLFACTORY_FAMILIES.reduce(
  (acc, item) => {
    acc[item.key] = {
      label: item.label,
      shortLabel: item.shortLabel,
      labels: item.labels,
      shortLabels: item.shortLabels,
      color: item.color,
    };
    return acc;
  },
  {} as Record<
    OlfactoryFamilyKey,
    {
      label: string;
      shortLabel: string;
      labels: Record<AppLanguage, string>;
      shortLabels: Record<AppLanguage, string>;
      color: string;
    }
  >
);

export function getOlfactoryFamilyLabel(
  key: OlfactoryFamilyKey,
  lang: AppLanguage = 'ru'
): string {
  return OLFACTORY_FAMILY_MAP[key].labels[lang];
}

export function getOlfactoryFamilyShort(
  key: OlfactoryFamilyKey,
  lang: AppLanguage = 'ru'
): string {
  return OLFACTORY_FAMILY_MAP[key].shortLabels[lang];
}

export const INGREDIENT_STATUS_LABELS: Record<IngredientStatus, string> = {
  in_stock: 'В наличии',
  wishlist: 'Хочу купить',
  ordered: 'Заказано',
};

export const INGREDIENT_STATUS_LABELS_EN: Record<IngredientStatus, string> = {
  in_stock: 'In Stock',
  wishlist: 'Wishlist',
  ordered: 'Ordered',
};

const INGREDIENT_STATUS_LABELS_BY_LANG: Record<AppLanguage, Record<IngredientStatus, string>> = {
  ru: INGREDIENT_STATUS_LABELS,
  
  
  
  
};

export function getIngredientStatusLabel(
  status: IngredientStatus,
  lang: AppLanguage = 'ru'
): string {
  return INGREDIENT_STATUS_LABELS_BY_LANG[lang][status];
}

export const INGREDIENT_ORIGIN_LABELS: Record<IngredientOrigin, string> = {
  natural: 'Натуральное (ЭМ/Абсолют)',
  synthetic: 'Душистое вещество',
  base: 'Парфюмерная база',
  solvent: 'Растворитель',
  fragrance_oil: 'Готовые отдушки',
};

export const INGREDIENT_ORIGIN_LABELS_EN: Record<IngredientOrigin, string> = {
  natural: 'Natural (EO / Absolute)',
  synthetic: 'Aroma Chemical',
  base: 'Perfumery Base',
  solvent: 'Solvent',
  fragrance_oil: 'Fragrance Oils',
};

const INGREDIENT_ORIGIN_LABELS_BY_LANG: Record<AppLanguage, Record<IngredientOrigin, string>> = {
  ru: INGREDIENT_ORIGIN_LABELS,
  
  
  
  
};

export function getIngredientOriginLabel(
  origin: IngredientOrigin,
  lang: AppLanguage = 'ru'
): string {
  return INGREDIENT_ORIGIN_LABELS_BY_LANG[lang][origin];
}

export const JOURNAL_VERDICT_LABELS: Record<JournalVerdict, string> = {
  promising: 'Перспективно',
  needs_work: 'Нужна правка',
  approved: 'Утверждено',
  rejected: 'Отклонено',
};

export const JOURNAL_VERDICT_LABELS_EN: Record<JournalVerdict, string> = {
  promising: 'Promising',
  needs_work: 'Needs Work',
  approved: 'Approved',
  rejected: 'Rejected',
};

const JOURNAL_VERDICT_LABELS_BY_LANG: Record<AppLanguage, Record<JournalVerdict, string>> = {
  ru: JOURNAL_VERDICT_LABELS,
  
  
  
  
};

export function getJournalVerdictLabel(
  verdict: JournalVerdict,
  lang: AppLanguage = 'ru'
): string {
  return JOURNAL_VERDICT_LABELS_BY_LANG[lang][verdict];
}

export const SILLAGE_LABELS: Record<SillageLevel, string> = {
  intimate: 'Интимный (близко к коже)',
  moderate: 'Средний (комфортный шлейф)',
  strong: 'Выраженный (диффузный)',
};

export const SILLAGE_LABELS_EN: Record<SillageLevel, string> = {
  intimate: 'Intimate (close to skin)',
  moderate: 'Moderate (balanced trail)',
  strong: 'Strong (radiant & diffusive)',
};

const SILLAGE_LABELS_BY_LANG: Record<AppLanguage, Record<SillageLevel, string>> = {
  ru: SILLAGE_LABELS,
  
  
  
  
};

export function getSillageLabel(level: SillageLevel, lang: AppLanguage = 'ru'): string {
  return SILLAGE_LABELS_BY_LANG[lang][level];
}

export const BUDGET_CATEGORY_LABELS: Record<BudgetCategory, string> = {
  raw_materials: 'Душистые вещества и ЭМ',
  solvent: 'Спирт и растворители',
  glassware: 'Флаконы и фиолки',
  equipment: 'Весы и инструменты',
  packaging: 'Упаковка и этикетки',
  other: 'Прочее',
};

export const BUDGET_CATEGORY_LABELS_EN: Record<BudgetCategory, string> = {
  raw_materials: 'Aroma Materials & EOs',
  solvent: 'Alcohol & Solvents',
  glassware: 'Bottles & Vials',
  equipment: 'Scales & Tools',
  packaging: 'Packaging & Labels',
  other: 'Other',
};

const BUDGET_CATEGORY_LABELS_BY_LANG: Record<AppLanguage, Record<BudgetCategory, string>> = {
  ru: BUDGET_CATEGORY_LABELS,
  
  
  
  
};

export function getBudgetCategoryLabel(
  category: BudgetCategory,
  lang: AppLanguage = 'ru'
): string {
  return BUDGET_CATEGORY_LABELS_BY_LANG[lang][category];
}

export const EQUIPMENT_BOTTLE_CATEGORIES: BudgetCategory[] = [
  'glassware',
  'equipment',
  'packaging',
];

export const SALE_CHANNEL_LABELS: Record<SaleChannel, string> = {
  direct: 'Прямые продажи',
  marketplace: 'Маркетплейс / Онлайн',
  boutique: 'Бутик / Партнёр',
  fair: 'Ярмарка / Маркет',
  gift: 'Подарок / Промо',
};

export const SALE_CHANNEL_LABELS_EN: Record<SaleChannel, string> = {
  direct: 'Direct Sales',
  marketplace: 'Online / Marketplace',
  boutique: 'Boutique / Retail',
  fair: 'Fair / Pop-up',
  gift: 'Gift / Promo',
};

const SALE_CHANNEL_LABELS_BY_LANG: Record<AppLanguage, Record<SaleChannel, string>> = {
  ru: SALE_CHANNEL_LABELS,
  
  
  
  
};

export function getSaleChannelLabel(
  channel: SaleChannel,
  lang: AppLanguage = 'ru'
): string {
  return SALE_CHANNEL_LABELS_BY_LANG[lang][channel];
}

export function formatUnit(unit: MeasurementUnit, lang: AppLanguage = 'ru'): string {
  if (lang === 'ru') return unit;
  switch (unit) {
    case 'г':
      return 'g';
    case 'мл':
      return 'ml';
    case 'кг':
      return 'kg';
    case 'шт':
      if (lang === 'it') return 'pz';
      if (lang === 'es') return 'uds';
      if (lang === 'de') return 'Stk';
      return 'pcs';
  }
}

export const EMPTY_PROFILE: Record<OlfactoryFamilyKey, number> = {
  citrus: 0,
  floral: 0,
  woody: 0,
  spicy: 0,
  amber: 0,
  green: 0,
  musk: 0,
  gourmand: 0,
  aquatic: 0,
  leathery: 0,
};

export const DEFAULT_VIEW_SETTINGS: ViewSettings = {
  showStatusBar: true,
  showPageDescriptions: true,
  showProjectMetrics: true,
  showIngredientSpecsExtra: true,
  showIngredientPurchaseBar: true,
  widePageLayout: true,
  compactMode: false,
  showFormulaPrices: false,
};

export const DEFAULT_INGREDIENT_FILTERS: IngredientFilters = {
  status: 'all',
  family: 'all',
  tier: 'all',
  origin: 'all',
  sillage: 'all',
  supplier: 'all',
  url: 'all',
  ifraOnly: false,
  lowStockOnly: false,
  outOfStockOnly: false,
  priceFluctuationOnly: false,
  tags: [],
  tagMatchMode: 'any',
  sortBy: 'default',
  searchQuery: '',
};

export const STARTER_INGREDIENT_TAGS: Record<AppLanguage, string[]> = {
  ru: ['натуральное', 'синтетика', 'ретро', 'фиксатор'],
  
  
  
  
};

export const CURRENCY_OPTIONS: {
  code: AppCurrency;
  symbol: string;
  labelRu: string;
  labels: Record<AppLanguage, string>;
}[] = [
  {
    code: 'RUB',
    symbol: '₽',
    labelRu: 'Российский рубль (₽)',
    labels: {
      ru: 'Российский рубль (₽)',
    },
  },
];

export function getCurrencySymbol(currency: AppCurrency = 'RUB'): string {
  return CURRENCY_OPTIONS.find((c) => c.code === currency)?.symbol ?? '₽';
}

export const DEFAULT_HOME_SECTIONS: HomeSectionsSettings = {
  showMacerationNotifications: true,
  showLowStockIngredients: true,
  showQuickAccess: true,
  showRecentProjects: true,
  showRecentNotes: true,
};

export const DEFAULT_BOTTLE_VOLUMES_ML: number[] = [10, 15, 30, 50, 100];

export const DEFAULT_APP_SETTINGS: AppSettings = {
  language: 'ru',
  currency: 'RUB',
  themeColor: 'cobalt',
  colorMode: 'light',
  homeSections: DEFAULT_HOME_SECTIONS,
  criticalStockGrams: 10,
  defaultConcentrateGrams: 10,
  bottleVolumesMl: DEFAULT_BOTTLE_VOLUMES_ML,
  autoFillRfShopUrl: false,
  enableOtherTools: false,
  enableScenarium: false,
  enableDiary: false,
  enableDoska: false,
  showStartupScreen: true,
};

export interface ProjectTagPresetMeta {
  key: 'gift' | 'for_sale' | 'experiment';
  labels: Record<AppLanguage, string>;
  activeClass: string;
  badgeClass: string;
  dotColor: string;
}

export const PROJECT_TAG_PRESETS: ProjectTagPresetMeta[] = [
  {
    key: 'gift',
    labels: {
      ru: 'Подарок',
      
      
      
      
    },
    activeClass: 'border-[#DB2777]/40 bg-[#FDF2F8] text-[#9D174D]',
    badgeClass: 'border-[#FBCFE8] bg-[#FDF2F8] text-[#9D174D]',
    dotColor: '#DB2777',
  },
  {
    key: 'for_sale',
    labels: {
      ru: 'Для продажи',
      
      
      
      
    },
    activeClass: 'border-[#107C41]/40 bg-[#ECFDF5] text-[#15803D]',
    badgeClass: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#15803D]',
    dotColor: '#107C41',
  },
  {
    key: 'experiment',
    labels: {
      ru: 'Эксперимент',
      
      
      
      
    },
    activeClass: 'border-[#D97706]/40 bg-[#FFFBEB] text-[#B45309]',
    badgeClass: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
    dotColor: '#D97706',
  },
];

export function getProjectTagPresetMeta(tag: string): ProjectTagPresetMeta | undefined {
  return PROJECT_TAG_PRESETS.find((preset) => preset.key === tag);
}

export function getProjectTagLabel(tag: string, language: AppLanguage = 'ru'): string {
  const preset = getProjectTagPresetMeta(tag);
  return preset ? preset.labels[language] : tag;
}

export function getProjectTagBadgeClass(tag: string): string {
  const preset = getProjectTagPresetMeta(tag);
  return preset
    ? preset.badgeClass
    : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#323130]';
}

