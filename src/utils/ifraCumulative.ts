import { CONCENTRATION_TARGET_PERCENT } from '../data/constants';
import {
  resolveIfraStandard,
  type IfraStandardEntry,
  type IfraStandardStatus,
} from '../data/ifraStandards';
import type {
  AppLanguage,
  ConcentrationType,
  FormulaComponent,
  IfraCategoryCode,
  Ingredient,
} from '../types/perfume';

export interface IfraCategoryMeta {
  code: IfraCategoryCode;
  shortLabel: Record<AppLanguage, string>;
  label: Record<AppLanguage, string>;
  description: Record<AppLanguage, string>;
  /** Typical IFRA 51st scaling factor relative to Cat. 4 (Fine Fragrance) for sensitizers */
  sensitizerMultiplier: number;
  /** Whether leave-on EU allergen disclosure threshold (0.001%) applies instead of rinse-off (0.01%) */
  euAllergenThresholdPercent: number;
  /** Whether phototoxicity limits apply (Cat. 10A/12 non-skin-contact are exempt) */
  phototoxicityApplies: boolean;
}

export const IFRA_CATEGORIES: Record<IfraCategoryCode, IfraCategoryMeta> = {
  cat4: {
    code: 'cat4',
    shortLabel: {
      ru: 'Кат. 4 · Парфюмерия',
      en: 'Cat. 4 · Fine Fragrance',
      it: 'Cat. 4 · Profumeria',
      es: 'Cat. 4 · Perfumería',
      de: 'Kat. 4 · Parfümerie',
    },
    label: {
      ru: 'Категория 4 — Духи, EDP, EDT, Одеколон',
      en: 'Category 4 — Fine Fragrance (Extrait, EDP, EDT, Cologne)',
      it: 'Categoria 4 — Profumeria fine (Extrait, EDP, EDT)',
      es: 'Categoría 4 — Perfumería fina (Extrait, EDP, EDT)',
      de: 'Kategorie 4 — Feinparfümerie (Extrait, EDP, EDT)',
    },
    description: {
      ru: 'Несмываемая парфюмерия на кожу (базовые стандарты IFRA 51)',
      en: 'Leave-on hydroalcoholic / oil fine fragrances (baseline IFRA 51st limits)',
      it: 'Profumi leave-on sulla pelle (limiti base IFRA 51)',
      es: 'Perfumes leave-on sobre la piel (límites base IFRA 51)',
      de: 'Leave-on-Parfüms auf der Haut (IFRA-51-Basiswerte)',
    },
    sensitizerMultiplier: 1.0,
    euAllergenThresholdPercent: 0.001,
    phototoxicityApplies: true,
  },
  cat5a: {
    code: 'cat5a',
    shortLabel: {
      ru: 'Кат. 5A · Кремы для тела',
      en: 'Cat. 5A · Body Lotions',
      it: 'Cat. 5A · Creme corpo',
      es: 'Cat. 5A · Lociones corporales',
      de: 'Kat. 5A · Körperlotionen',
    },
    label: {
      ru: 'Категория 5A — Кремы, лосьоны и масла для тела',
      en: 'Category 5A — Body Creams, Lotions & Oils',
      it: 'Categoria 5A — Creme, lozioni e oli corpo',
      es: 'Categoría 5A — Cremas, lociones y aceites corporales',
      de: 'Kategorie 5A — Körpercremes, Lotionen & Öle',
    },
    description: {
      ru: 'Более строгие лимиты из-за нанесения на большую площадь кожи (~0.24× от Кат. 4)',
      en: 'Stricter dermal limits due to large skin surface area (~0.24× Cat. 4)',
      it: 'Limiti dermici più severi per ampia superficie cutanea (~0.24× Cat. 4)',
      es: 'Límites dérmicos más estrictos por mayor área de piel (~0.24× Cat. 4)',
      de: 'Strengere Grenzwerte wegen großer Hautfläche (~0.24× Kat. 4)',
    },
    sensitizerMultiplier: 0.24,
    euAllergenThresholdPercent: 0.001,
    phototoxicityApplies: true,
  },
  cat9: {
    code: 'cat9',
    shortLabel: {
      ru: 'Кат. 9 · Мыло / Гели',
      en: 'Cat. 9 · Soap & Wash',
      it: 'Cat. 9 · Saponi / Detergenti',
      es: 'Cat. 9 · Jabón / Gel',
      de: 'Kat. 9 · Seife / Duschgel',
    },
    label: {
      ru: 'Категория 9 — Мыло, гели для душа, шампуни (смываемые)',
      en: 'Category 9 — Bar Soap, Shower Gel & Rinse-off Products',
      it: 'Categoria 9 — Saponi, bagnoschiuma e prodotti a risciacquo',
      es: 'Categoría 9 — Jabones, geles de ducha y productos con aclarado',
      de: 'Kategorie 9 — Seifen, Duschgele & Rinse-off-Produkte',
    },
    description: {
      ru: 'Смываемые средства: лимиты мягче для фототоксичных и сенсибилизирующих веществ (~0.6×–1.5×)',
      en: 'Rinse-off skin contact: higher EU allergen threshold (0.01%), no phototoxicity cap',
      it: 'Prodotti a risciacquo: soglia allergeni UE 0.01%, nessuna fototossicità',
      es: 'Productos con aclarado: umbral de alérgenos UE 0.01%, sin límite fototóxico',
      de: 'Abwaschbare Produkte: EU-Allergenschwelle 0.01%, keine Phototoxizität',
    },
    sensitizerMultiplier: 0.65,
    euAllergenThresholdPercent: 0.01,
    phototoxicityApplies: false,
  },
  cat10a: {
    code: 'cat10a',
    shortLabel: {
      ru: 'Кат. 10A · Диффузоры',
      en: 'Cat. 10A · Reed Diffusers',
      it: 'Cat. 10A · Diffusori',
      es: 'Cat. 10A · Difusores',
      de: 'Kat. 10A · Diffusoren',
    },
    label: {
      ru: 'Категория 10A — Аромадиффузоры с палочками и бытовые спреи',
      en: 'Category 10A — Reed Diffusers & Household Sprays',
      it: 'Categoria 10A — Diffusori a bastoncini e spray ambiente',
      es: 'Categoría 10A — Difusores de varillas y sprays del hogar',
      de: 'Kategorie 10A — Raumdiffusoren & Haushaltssprays',
    },
    description: {
      ru: 'Минимальный контакт с кожей: лимиты обычно выше (~1.8× от Кат. 4), фототоксичность не ограничивается',
      en: 'Minimal skin contact: typically higher limits (~1.8× Cat. 4), phototoxicity exempt',
      it: 'Contatto cutaneo minimo: limiti più ampi (~1.8× Cat. 4), fototossicità esente',
      es: 'Contacto cutáneo mínimo: límites más altos (~1.8× Cat. 4), sin fototóxico',
      de: 'Minimaler Hautkontakt: höhere Grenzwerte (~1.8× Kat. 4), keine Phototoxizität',
    },
    sensitizerMultiplier: 1.8,
    euAllergenThresholdPercent: 0.1,
    phototoxicityApplies: false,
  },
  cat12: {
    code: 'cat12',
    shortLabel: {
      ru: 'Кат. 12 · Свечи / Воздух',
      en: 'Cat. 12 · Candles / Air',
      it: 'Cat. 12 · Candele / Aria',
      es: 'Cat. 12 · Velas / Aire',
      de: 'Kat. 12 · Kerzen / Raumluft',
    },
    label: {
      ru: 'Категория 12 — Ароматические свечи, саше, автопарфюм',
      en: 'Category 12 — Candles, Wax Melts & Air Fresheners',
      it: 'Categoria 12 — Candele profumate e deodoranti ambiente',
      es: 'Categoría 12 — Velas aromáticas y ambientadores',
      de: 'Kategorie 12 — Duftkerzen & Lufterfrischer',
    },
    description: {
      ru: 'Без прямого контакта с кожей: дермальные лимиты не применяются (кроме полностью запрещённых веществ)',
      en: 'No direct skin contact: dermal caps are not restricted (prohibited materials still 0%)',
      it: 'Nessun contatto cutaneo diretto: limiti dermici non applicabili (vietati restano 0%)',
      es: 'Sin contacto cutáneo directo: sin límites dérmicos (prohibidos siguen en 0%)',
      de: 'Kein direkter Hautkontakt: dermale Grenzwerte entfallen (Verbote bleiben 0%)',
    },
    sensitizerMultiplier: Infinity,
    euAllergenThresholdPercent: 0.1,
    phototoxicityApplies: false,
  },
};

export const IFRA_CATEGORY_LIST: IfraCategoryMeta[] = [
  IFRA_CATEGORIES.cat4,
  IFRA_CATEGORIES.cat5a,
  IFRA_CATEGORIES.cat9,
  IFRA_CATEGORIES.cat10a,
  IFRA_CATEGORIES.cat12,
];

const PHOTOTOXIC_STANDARD_IDS = new Set([
  'ifra-bergamot-expressed',
  'ifra-lime-expressed',
  'ifra-lemon-expressed',
  'ifra-grapefruit-expressed',
  'ifra-bitter-orange',
  'ifra-tagetes',
  'ifra-methyl-n-methylanthranilate',
]);

export function adjustIfraLimitForCategory(
  cat4LimitPercent: number | undefined,
  category: IfraCategoryCode,
  std?: IfraStandardEntry
): number | undefined {
  if (cat4LimitPercent === undefined) return undefined;
  if (cat4LimitPercent === 0 || std?.status === 'prohibited' || std?.status === 'eu_banned') {
    return 0;
  }
  const meta = IFRA_CATEGORIES[category] || IFRA_CATEGORIES.cat4;
  if (category === 'cat4') return cat4LimitPercent;
  if (category === 'cat12') return undefined; // No dermal limit in Cat. 12 except prohibited substances
  if (std && PHOTOTOXIC_STANDARD_IDS.has(std.id) && !meta.phototoxicityApplies) {
    return undefined;
  }
  const scaled = cat4LimitPercent * meta.sensitizerMultiplier;
  if (!Number.isFinite(scaled) || scaled >= 100) return undefined;
  return Number(scaled.toFixed(scaled < 0.1 ? 4 : scaled < 1 ? 3 : 2));
}

export interface AllergenDefinition {
  id: string;
  name: string;
  cas: string;
  /** IFRA 51 Cat. 4 limit (% in finished product), undefined if EU-declaration-only (e.g. Limonene/Linalool peroxide spec) */
  cat4LimitPercent?: number;
  euAllergen: boolean;
  directPatterns: RegExp;
  directCas: string[];
}

export const TRACKED_IFRA_ALLERGENS: AllergenDefinition[] = [
  {
    id: 'rose-ketones',
    name: 'Rose Ketones (Damascones / Damascenone)',
    cas: '23696-85-7',
    cat4LimitPercent: 0.043,
    euAllergen: true,
    directPatterns: /damascenon|damascon|dorinone|дамасценон|дамаскон|rose\s*ketone/i,
    directCas: ['23696-85-7', '23726-93-4', '24720-09-0', '23726-91-2', '23726-92-3', '57378-68-4', '71048-82-3', '43052-87-5'],
  },
  {
    id: 'methyl-eugenol',
    name: 'Methyl Eugenol',
    cas: '93-15-2',
    cat4LimitPercent: 0.016,
    euAllergen: false,
    directPatterns: /methyl\s*eugenol|метилэвгенол/i,
    directCas: ['93-15-2'],
  },
  {
    id: 'isoeugenol',
    name: 'Isoeugenol',
    cas: '97-54-1',
    cat4LimitPercent: 0.11,
    euAllergen: true,
    directPatterns: /iso[\s-]?eugenol|изоэвгенол/i,
    directCas: ['97-54-1', '5932-68-3'],
  },
  {
    id: 'cinnamal',
    name: 'Cinnamal (Cinnamic Aldehyde)',
    cas: '104-55-2',
    cat4LimitPercent: 0.25,
    euAllergen: true,
    directPatterns: /cinnamal(?!dehyde\s*alcohol)|cinnamic\s*aldehyde|коричн\w*\s+альдегид/i,
    directCas: ['104-55-2', '14371-10-9'],
  },
  {
    id: 'citral',
    name: 'Citral (Neral + Geranial)',
    cas: '5392-40-5',
    cat4LimitPercent: 0.6,
    euAllergen: true,
    directPatterns: /\bcitral\b|\bneral\b|\bgeranial\b|цитраль/i,
    directCas: ['5392-40-5', '141-27-5', '106-26-3'],
  },
  {
    id: 'farnesol',
    name: 'Farnesol',
    cas: '4602-84-0',
    cat4LimitPercent: 1.2,
    euAllergen: true,
    directPatterns: /\bfarnesol\b|фарнезол/i,
    directCas: ['4602-84-0'],
  },
  {
    id: 'coumarin',
    name: 'Coumarin',
    cas: '91-64-5',
    cat4LimitPercent: 1.5,
    euAllergen: true,
    directPatterns: /\bcoumarin\b|кумарин/i,
    directCas: ['91-64-5'],
  },
  {
    id: 'hydroxycitronellal',
    name: 'Hydroxycitronellal',
    cas: '107-75-5',
    cat4LimitPercent: 2.1,
    euAllergen: true,
    directPatterns: /hydroxycitronellal|гидроксицитронеллаль/i,
    directCas: ['107-75-5'],
  },
  {
    id: 'eugenol',
    name: 'Eugenol',
    cas: '97-53-0',
    cat4LimitPercent: 2.5,
    euAllergen: true,
    directPatterns: /(?<!iso[\s-]?|methyl\s*)\beugenol\b|(?<!изо|метил)\bэвгенол\b/i,
    directCas: ['97-53-0'],
  },
  {
    id: 'benzyl-alcohol',
    name: 'Benzyl Alcohol',
    cas: '100-51-6',
    cat4LimitPercent: 2.5,
    euAllergen: true,
    directPatterns: /benzyl\s*alcohol|бензилов\w*\s+спирт/i,
    directCas: ['100-51-6'],
  },
  {
    id: 'geraniol',
    name: 'Geraniol',
    cas: '106-24-1',
    cat4LimitPercent: 4.7,
    euAllergen: true,
    directPatterns: /\bgeraniol\b|гераниол/i,
    directCas: ['106-24-1'],
  },
  {
    id: 'benzyl-benzoate',
    name: 'Benzyl Benzoate',
    cas: '120-51-4',
    cat4LimitPercent: 4.8,
    euAllergen: true,
    directPatterns: /benzyl\s*benzoate|бензилбензоат/i,
    directCas: ['120-51-4'],
  },
  {
    id: 'benzyl-salicylate',
    name: 'Benzyl Salicylate',
    cas: '118-58-1',
    cat4LimitPercent: 7.3,
    euAllergen: true,
    directPatterns: /benzyl\s*salicylate|бензилсалицилат/i,
    directCas: ['118-58-1'],
  },
  {
    id: 'citronellol',
    name: 'Citronellol',
    cas: '106-22-9',
    cat4LimitPercent: 12.0,
    euAllergen: true,
    directPatterns: /\bcitronellol\b|цитронеллол/i,
    directCas: ['106-22-9', '7540-51-4'],
  },
  {
    id: 'linalool',
    name: 'Linalool (EU Allergen / Peroxide Spec)',
    cas: '78-70-6',
    cat4LimitPercent: undefined,
    euAllergen: true,
    directPatterns: /\blinalool\b|линалоол/i,
    directCas: ['78-70-6'],
  },
  {
    id: 'limonene',
    name: 'Limonene (EU Allergen / Peroxide Spec)',
    cas: '5989-27-5',
    cat4LimitPercent: undefined,
    euAllergen: true,
    directPatterns: /\blimonene\b|лимонен/i,
    directCas: ['5989-27-5', '138-86-3'],
  },
];

interface NaturalAllergenProfile {
  pattern: RegExp;
  /** Typical percentage (0..100) of each allergen inside the pure natural oil/absolute */
  constituents: Partial<Record<string, number>>;
}

const NATURAL_MATERIAL_ALLERGEN_PROFILES: NaturalAllergenProfile[] = [
  {
    pattern: /bergamot|бергамот/i,
    constituents: { limonene: 38, linalool: 11, citral: 0.8 },
  },
  {
    pattern: /lemon\b|сицилийск\w*\s+лимон|масло\s+лимона|лимон\s+эм/i,
    constituents: { limonene: 65, citral: 3.0, linalool: 0.2 },
  },
  {
    pattern: /\blime\b|лайм/i,
    constituents: { limonene: 52, citral: 3.5, linalool: 0.3 },
  },
  {
    pattern: /grapefruit|грейпфрут/i,
    constituents: { limonene: 90, citral: 0.4, linalool: 0.2 },
  },
  {
    pattern: /sweet\s*orange|blood\s*orange|bitter\s*orange|orange\s*oil|mandarin|tangerine|апельсин|мандарин|померанец/i,
    constituents: { limonene: 85, linalool: 0.6, citral: 0.3 },
  },
  {
    pattern: /petitgrain|петитгрейн/i,
    constituents: { linalool: 24, limonene: 3, geraniol: 2.5, citral: 0.3 },
  },
  {
    pattern: /neroli|нероли|orange\s*blossom|флёрдоранж/i,
    constituents: { linalool: 34, limonene: 15, farnesol: 2.5, geraniol: 2.5 },
  },
  {
    pattern: /lavender|lavandin|лаванд/i,
    constituents: { linalool: 36, limonene: 1.0, coumarin: 0.2, geraniol: 0.5 },
  },
  {
    pattern: /clove|гвоздик/i,
    constituents: { eugenol: 80, isoeugenol: 0.15 },
  },
  {
    pattern: /cinnamon\s*bark|кора\s+корицы|кориц/i,
    constituents: { cinnamal: 65, eugenol: 5, linalool: 2.5, 'benzyl-benzoate': 1.0, coumarin: 0.5 },
  },
  {
    pattern: /ylang|иланг/i,
    constituents: {
      linalool: 10,
      'benzyl-benzoate': 6,
      'benzyl-salicylate': 3,
      farnesol: 2.5,
      geraniol: 1.5,
      eugenol: 0.5,
      isoeugenol: 0.4,
      'benzyl-alcohol': 0.5,
    },
  },
  {
    pattern: /rose\s*otto|rose\s*damascena|rose\s*absolute|роза\s+дамасск|розов\w*\s+масло|абсолют\s+розы/i,
    constituents: {
      citronellol: 34,
      geraniol: 18,
      'methyl-eugenol': 1.5,
      eugenol: 1.2,
      linalool: 1.5,
      farnesol: 1.2,
      citral: 0.6,
      'rose-ketones': 0.12,
    },
  },
  {
    pattern: /geranium|герань|герани/i,
    constituents: { citronellol: 32, geraniol: 16, linalool: 6, citral: 1.0 },
  },
  {
    pattern: /palmarosa|пальмароз/i,
    constituents: { geraniol: 78, linalool: 3, farnesol: 1.5, citral: 0.8 },
  },
  {
    pattern: /jasmine|жасмин/i,
    constituents: {
      'benzyl-benzoate': 16,
      'benzyl-alcohol': 2.5,
      linalool: 4,
      eugenol: 1.2,
      farnesol: 0.8,
    },
  },
  {
    pattern: /tonka|бобы\s*тонка|тонка/i,
    constituents: { coumarin: 28 },
  },
  {
    pattern: /lemongrass|litsea|verbena|лемонграсс|литсея|вербена/i,
    constituents: { citral: 74, limonene: 6, geraniol: 3, linalool: 1.5, citronellol: 0.6 },
  },
  {
    pattern: /peru\s*balsam|перуанск\w*\s+бальзам/i,
    constituents: { 'benzyl-benzoate': 45, 'benzyl-alcohol': 4, cinnamal: 0.5 },
  },
  {
    pattern: /basil|базилик/i,
    constituents: { linalool: 45, eugenol: 6, 'methyl-eugenol': 1.2 },
  },
  {
    pattern: /coriander|кориандр/i,
    constituents: { linalool: 70, limonene: 3, geraniol: 2 },
  },
  {
    pattern: /cardamom|кардамон/i,
    constituents: { limonene: 3, linalool: 4, geraniol: 0.5 },
  },
  {
    pattern: /pink\s*pepper|розов\w*\s+перец|black\s*pepper|чёрн\w*\s+перец/i,
    constituents: { limonene: 18, linalool: 0.4 },
  },
];

export interface ComponentIfraCheckRow {
  componentId: string;
  name: string;
  percentInFinished: number;
  effectiveLimitPercent?: number;
  cat4LimitPercent?: number;
  status: 'ok' | 'warning' | 'exceeded' | 'prohibited' | 'unrestricted';
  standardStatus?: IfraStandardStatus;
  ifraCode?: string;
}

export interface CumulativeAllergenContributor {
  componentId: string;
  componentName: string;
  contributionPercent: number;
  isNaturalSource: boolean;
  typicalPercentInMaterial: number;
}

export interface CumulativeAllergenResult {
  id: string;
  name: string;
  cas: string;
  totalPercentInFinished: number;
  limitPercent?: number;
  cat4LimitPercent?: number;
  euAllergen: boolean;
  euDeclarationRequired: boolean;
  status: 'ok' | 'warning' | 'exceeded';
  contributors: CumulativeAllergenContributor[];
}

export interface FormulaIfraAnalysis {
  category: IfraCategoryCode;
  categoryMeta: IfraCategoryMeta;
  basisMode: 'actual_total_weight' | 'target_concentration';
  effectiveConcentrationPercent: number;
  componentRows: ComponentIfraCheckRow[];
  cumulativeAllergens: CumulativeAllergenResult[];
  exceededCount: number;
  warningCount: number;
  euAllergensCount: number;
}

function normalizeCasSimple(raw?: string): string {
  const m = (raw || '').match(/\b\d{2,7}-\d{2}-\d\b/);
  return m ? m[0] : '';
}

export function analyzeFormulaIfra(
  components: FormulaComponent[],
  ingredients: Ingredient[],
  category: IfraCategoryCode = 'cat4',
  targetConcentration: ConcentrationType = 'EDP'
): FormulaIfraAnalysis {
  const categoryMeta = IFRA_CATEGORIES[category] || IFRA_CATEGORIES.cat4;
  const ingById = new Map<string, Ingredient>();
  const ingByName = new Map<string, Ingredient>();
  for (const ing of ingredients) {
    ingById.set(ing.id, ing);
    ingByName.set(ing.name.trim().toLowerCase(), ing);
  }

  let totalWeight = 0;
  let totalAromaticPure = 0;
  let hasSolvent = false;

  for (const comp of components) {
    const w = Math.max(0, Number(comp.weightGrams) || 0);
    totalWeight += w;
    if (comp.tier === 'solvent') {
      if (w > 0) hasSolvent = true;
    } else {
      const dil = Math.min(100, Math.max(0, Number(comp.dilutionPercent) || 0));
      totalAromaticPure += w * (dil / 100);
    }
  }

  // If the formula already includes alcohol/solvent carrier, calculate directly on total weight;
  // otherwise evaluate pure material share at the project's target final concentration (e.g., EDP = 18%).
  const targetPct = CONCENTRATION_TARGET_PERCENT[targetConcentration]?.defaultPct ?? 20;
  const useActualTotal = hasSolvent && totalWeight > 0;
  const basisMode: FormulaIfraAnalysis['basisMode'] = useActualTotal
    ? 'actual_total_weight'
    : 'target_concentration';
  const effectiveConcentrationPercent = useActualTotal
    ? totalWeight > 0
      ? (totalAromaticPure / totalWeight) * 100
      : 0
    : targetPct;

  const getFinishedPercent = (pureGrams: number): number => {
    if (pureGrams <= 0) return 0;
    if (useActualTotal) {
      return totalWeight > 0 ? (pureGrams / totalWeight) * 100 : 0;
    }
    return totalAromaticPure > 0 ? (pureGrams / totalAromaticPure) * targetPct : 0;
  };

  const componentRows: ComponentIfraCheckRow[] = [];
  const allergenBuckets = new Map<
    string,
    { def: AllergenDefinition; total: number; contributors: CumulativeAllergenContributor[] }
  >();

  const addAllergenContribution = (
    def: AllergenDefinition,
    comp: FormulaComponent,
    pctInFinished: number,
    isNaturalSource: boolean,
    typicalPercentInMaterial: number
  ) => {
    if (pctInFinished <= 0.00001) return;
    let bucket = allergenBuckets.get(def.id);
    if (!bucket) {
      bucket = { def, total: 0, contributors: [] };
      allergenBuckets.set(def.id, bucket);
    }
    bucket.total += pctInFinished;
    bucket.contributors.push({
      componentId: comp.id,
      componentName: comp.name,
      contributionPercent: pctInFinished,
      isNaturalSource,
      typicalPercentInMaterial,
    });
  };

  const defById = new Map(TRACKED_IFRA_ALLERGENS.map((d) => [d.id, d]));

  for (const comp of components) {
    if (comp.tier === 'solvent') continue;
    const w = Math.max(0, Number(comp.weightGrams) || 0);
    if (w <= 0) continue;

    const dil = Math.min(100, Math.max(0, Number(comp.dilutionPercent) || 0));
    const pureGrams = w * (dil / 100);
    const pctInFinished = getFinishedPercent(pureGrams);

    const linked =
      (comp.ingredientId ? ingById.get(comp.ingredientId) : undefined) ||
      ingByName.get(comp.name.trim().toLowerCase());
    const cas = normalizeCasSimple(linked?.inciOrCas);
    const std = resolveIfraStandard({
      name: comp.name,
      inciOrCas: linked?.inciOrCas,
      synonyms: linked?.synonyms,
    });

    const cat4Limit =
      std?.status === 'prohibited' || std?.status === 'eu_banned'
        ? 0
        : std?.category4LimitPercent !== undefined
          ? std.category4LimitPercent
          : linked?.ifraLimitPercent;
    const effectiveLimit = adjustIfraLimitForCategory(cat4Limit, category, std);

    let status: ComponentIfraCheckRow['status'] = 'unrestricted';
    if (effectiveLimit === 0) {
      status = 'prohibited';
    } else if (effectiveLimit !== undefined) {
      if (pctInFinished > effectiveLimit + 1e-6) status = 'exceeded';
      else if (pctInFinished >= effectiveLimit * 0.8) status = 'warning';
      else status = 'ok';
    }

    componentRows.push({
      componentId: comp.id,
      name: comp.name,
      percentInFinished: pctInFinished,
      effectiveLimitPercent: effectiveLimit,
      cat4LimitPercent: cat4Limit,
      status,
      standardStatus: std?.status,
      ifraCode: std?.ifraCode,
    });

    // Check direct synthetic allergen match first
    let matchedDirect = false;
    for (const def of TRACKED_IFRA_ALLERGENS) {
      if ((cas && def.directCas.includes(cas)) || def.directPatterns.test(comp.name)) {
        addAllergenContribution(def, comp, pctInFinished, false, 100);
        matchedDirect = true;
      }
    }

    // Check natural essential oil / absolute constituent profile
    if (!matchedDirect) {
      for (const profile of NATURAL_MATERIAL_ALLERGEN_PROFILES) {
        if (profile.pattern.test(comp.name)) {
          for (const [allergenId, typicalPct] of Object.entries(profile.constituents)) {
            const def = defById.get(allergenId);
            if (!def || !typicalPct) continue;
            addAllergenContribution(
              def,
              comp,
              pctInFinished * (typicalPct / 100),
              true,
              typicalPct
            );
          }
          break;
        }
      }
    }
  }

  const cumulativeAllergens: CumulativeAllergenResult[] = [];
  for (const { def, total, contributors } of allergenBuckets.values()) {
    const effectiveLimit = adjustIfraLimitForCategory(def.cat4LimitPercent, category);
    let status: CumulativeAllergenResult['status'] = 'ok';
    if (effectiveLimit !== undefined) {
      if (total > effectiveLimit + 1e-6) status = 'exceeded';
      else if (total >= effectiveLimit * 0.8) status = 'warning';
    }
    const euDeclarationRequired =
      def.euAllergen && total >= categoryMeta.euAllergenThresholdPercent;

    cumulativeAllergens.push({
      id: def.id,
      name: def.name,
      cas: def.cas,
      totalPercentInFinished: total,
      limitPercent: effectiveLimit,
      cat4LimitPercent: def.cat4LimitPercent,
      euAllergen: def.euAllergen,
      euDeclarationRequired,
      status,
      contributors: contributors.sort((a, b) => b.contributionPercent - a.contributionPercent),
    });
  }

  cumulativeAllergens.sort((a, b) => {
    const rank = (s: CumulativeAllergenResult['status']) =>
      s === 'exceeded' ? 0 : s === 'warning' ? 1 : 2;
    const rDiff = rank(a.status) - rank(b.status);
    if (rDiff !== 0) return rDiff;
    if (a.limitPercent && b.limitPercent) {
      return b.totalPercentInFinished / b.limitPercent - a.totalPercentInFinished / a.limitPercent;
    }
    return b.totalPercentInFinished - a.totalPercentInFinished;
  });

  const exceededComponents = componentRows.filter(
    (r) => r.status === 'exceeded' || r.status === 'prohibited'
  ).length;
  const exceededAllergens = cumulativeAllergens.filter((a) => a.status === 'exceeded').length;
  const warningComponents = componentRows.filter((r) => r.status === 'warning').length;
  const warningAllergens = cumulativeAllergens.filter((a) => a.status === 'warning').length;

  return {
    category,
    categoryMeta,
    basisMode,
    effectiveConcentrationPercent,
    componentRows,
    cumulativeAllergens,
    exceededCount: exceededComponents + exceededAllergens,
    warningCount: warningComponents + warningAllergens,
    euAllergensCount: cumulativeAllergens.filter((a) => a.euDeclarationRequired).length,
  };
}
