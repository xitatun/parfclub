import type {
  Ingredient,
  LibraryIngredient,
  NoteTier,
  OlfactoryFamilyKey,
  PerfumeProject,
} from '../types/perfume';
import { FRATERWORKS_REFERENCE_MATERIALS } from '../data/fraterworksProfiles';
import {
  STARTER_FORMULAS,
  type StarterFormulaSource,
  type StarterFormulaSpec,
} from '../data/starterFormulasData';

export interface DosageBucket {
  label: string;
  count: number;
  percent: number;
}

export interface CompanionStat {
  key: string;
  displayName: string;
  jointCount: number;
  coOccurrencePct: number; // % of target's formulas that also include this companion
  lift: number; // P(A & B) / (P(A) * P(B))
  partnerMedianPct: number; // companion's median % when paired with target
  selfMedianPct: number; // target's median % when paired with companion
}

export interface MaterialFormulaExample {
  formulaId: string;
  title: StarterFormulaSpec['title'];
  source: StarterFormulaSource;
  kind: StarterFormulaSpec['kind'];
  family: OlfactoryFamilyKey;
  sharePercent: number;
  rankInFormula: number;
  totalComponents: number;
  componentName: string;
}

export interface MaterialAnalyticsRecord {
  key: string;
  displayName: string;
  variants: string[];
  formulaCount: number;
  formulaSharePct: number;
  minPct: number;
  p25Pct: number;
  medianPct: number;
  p75Pct: number;
  maxPct: number;
  avgPct: number;
  pureMedianPct: number;
  leaderCount: number; // how many formulas have this material at #1 by weight
  dominantTier: NoteTier;
  materialFamily: OlfactoryFamilyKey;
  tierCounts: Record<'top' | 'heart' | 'base', number>;
  familyCounts: { family: OlfactoryFamilyKey; count: number; percent: number }[];
  sourceCounts: { source: StarterFormulaSource; count: number }[];
  dosageHistogram: DosageBucket[];
  frequentCompanions: CompanionStat[];
  synergyCompanions: CompanionStat[];
  topFormulas: MaterialFormulaExample[];
}

export interface IngredientUsageMapResult {
  totalFormulas: number;
  uniqueMaterials: number;
  medianComponentsPerFormula: number;
  topFamilies: { family: OlfactoryFamilyKey; count: number }[];
  materials: MaterialAnalyticsRecord[];
  byKey: Map<string, MaterialAnalyticsRecord>;
}

const BRAND_NOISE = new Set([
  'iff', 'firmenich', 'givaudan', 'symrise', 'bedoukian', 'pfw', 'takasago', 'robertet',
  'vigon', 'pcw', 'ventos', 'biolandes', 'synarome', 'albert', 'vieille', 'kao', 'kae',
  'parfclub', 'fraterworks', 'compendium', 'coeur', 'md', 'tt', 'hc', 'rco', 'fcf', 'lrg',
  'special', 'extra', 'super', 'select', 'hearts', 'heart', 'pure',
]);

const FORM_NOISE = new Set([
  'eo', 'oil', 'abs', 'absolute', 'res', 'resinoid', 'tincture', 'extract', 'co2', 'natural',
  'nat', 'crystals', 'crystal', 'dpg', 'dipg', 'ipm', 'tec', 'pg', 'bb', 'in', 'в',
  'эфирное', 'масло', 'абсолют', 'резиноид', 'натуральное', 'кристаллическое', 'вещество',
  'нота', 'сердца', 'база', 'верх', 'верхняя', 'базовая',
]);

const REGION_NOISE = new Set([
  'calabria', 'calabrian', 'haiti', 'haitian', 'india', 'indian', 'java', 'madagascar',
  'spain', 'spanish', 'italy', 'italian', 'sicily', 'sicilian', 'france', 'french', 'grasse',
  'egypt', 'egyptian', 'paraguay', 'indonesia', 'indonesian', 'bulgaria', 'bulgarian',
  'comores', 'oman', 'somalia', 'ethiopia', 'morocco', 'tunisia', 'brazil', 'guatemala',
  'ceylon', 'bourbon', 'virginia', 'texas', 'atlas', 'himalayan', 'siam', 'калабрия',
  'гаити', 'индия', 'ява', 'мадагаскар', 'испания', 'италия', 'сицилия', 'франция',
  'грасс', 'египет', 'парагвай', 'индонезия', 'болгария',
]);

const CARRIER_KEYS = new Set([
  'dpg', 'dipg', 'dipropylene glycol', 'дипропиленгликоль', 'ethanol', 'alcohol',
  'этанол', 'спирт', 'tec', 'triethyl citrate', 'ipm', 'isopropyl myristate',
  'bb', 'benzyl benzoate', 'diethyl phthalate', 'dep',
]);

const CANONICAL_ALIAS_RULES: [RegExp, string, string][] = [
  [/\b(?:iso[\s-]*e[\s-]*super|изо\s*е\s*супер|timbersilk|sylvamber|orbitone)\b/i, 'iso e super', 'Iso E Super'],
  [/\b(?:hedione|гедион|methyl\s+dihydrojasmonate|kharismal)\b/i, 'hedione', 'Hedione'],
  [/\b(?:ambroxan|амброксан|ambrox|ambrofix|cetalox|orcanox|ambroxide|ambroxid)\b/i, 'ambroxan', 'Ambroxan / Ambrox'],
  [/\b(?:galaxolide|галаксолид|abbalide|musk\s*g|hhcb)\b/i, 'galaxolide', 'Galaxolide'],
  [/\b(?:bergamot|бергамот)\b/i, 'bergamot', 'Bergamot EO'],
  [/\b(?:cashmeran|кашмеран)\b/i, 'cashmeran', 'Cashmeran'],
  [/\b(?:habanolide|габанолид)\b/i, 'habanolide', 'Habanolide'],
  [/\b(?:helvetolide|гельветолид)\b/i, 'helvetolide', 'Helvetolide'],
  [/\b(?:ambrettolide|амбреттолид)\b/i, 'ambrettolide', 'Ambrettolide'],
  [/\b(?:exaltolide|экзальтолид|pentadecanolide)\b/i, 'exaltolide', 'Exaltolide'],
  [/\b(?:ethylene\s+brassylate|musk\s*t)\b/i, 'ethylene brassylate', 'Ethylene Brassylate'],
  [/\b(?:coumarin|кумарин)\b/i, 'coumarin', 'Coumarin'],
  [/\b(?:ethyl\s+vanillin|этил\s*ванилин|этилванилин)\b/i, 'ethyl vanillin', 'Ethyl Vanillin'],
  [/\b(?:vanillin|ванилин)\b/i, 'vanillin', 'Vanillin'],
  [/\b(?:ethyl\s+maltol|этил\s*мальтол|этилмальтол)\b/i, 'ethyl maltol', 'Ethyl Maltol'],
  [/\b(?:evernyl|эвернил|veramoss)\b/i, 'evernyl', 'Evernyl / Veramoss'],
  [/\b(?:oakmoss|дубов(?:ый|ого)\s+мох)\b/i, 'oakmoss', 'Oakmoss'],
  [/\b(?:vetiver|ветивер)\b/i, 'vetiver', 'Vetiver'],
  [/\b(?:patchouli|пачули)\b/i, 'patchouli', 'Patchouli'],
  [/\b(?:cedarwood|cedar|кедр)\b/i, 'cedarwood', 'Cedarwood'],
  [/\b(?:sandalwood|сандал)\b/i, 'sandalwood', 'Sandalwood'],
  [/\b(?:javanol|яванол)\b/i, 'javanol', 'Javanol'],
  [/\b(?:sandalore|сандалор)\b/i, 'sandalore', 'Sandalore'],
  [/\b(?:ebanol|эбанол)\b/i, 'ebanol', 'Ebanol'],
  [/\b(?:bacdanol|бакданол|sandranol)\b/i, 'bacdanol', 'Bacdanol'],
  [/\b(?:norlimbanol|норлимбанол|timberol)\b/i, 'norlimbanol', 'Norlimbanol'],
  [/\b(?:timbersilk)\b/i, 'iso e super', 'Iso E Super'],
  [/\b(?:ethyl\s+linalool|ethyl\s+linalol|этил\s*линалоол)\b/i, 'ethyl linalool', 'Ethyl Linalool'],
  [/\b(?:linalool|linalol|линалоол)\b(?!\s*(?:oxide|оксид))/i, 'linalool', 'Linalool'],
  [/\b(?:rose\s*ox[iy]de?|розов(?:ый|ого)\s+оксид)\b/i, 'rose oxide', 'Rose Oxide'],
  [/\b(?:linalyl\s+acetate|линалил\s*ацетат)\b/i, 'linalyl acetate', 'Linalyl Acetate'],
  [/\b(?:benzyl\s+acetate|бензил\s*ацетат)\b/i, 'benzyl acetate', 'Benzyl Acetate'],
  [/\b(?:benzyl\s+salicylate|бензил\s*салицилат)\b/i, 'benzyl salicylate', 'Benzyl Salicylate'],
  [/\b(?:phenyl\s+ethyl\s+alcohol|phenylethyl\s+alcohol|фенилэтиловый\s+спирт|pea)\b/i, 'phenyl ethyl alcohol', 'Phenyl Ethyl Alcohol'],
  [/\b(?:citronellol|цитронеллол)\b/i, 'citronellol', 'Citronellol'],
  [/\b(?:geraniol|гераниол)\b/i, 'geraniol', 'Geraniol'],
  [/\b(?:hydroxycitronellal|гидроксицитронеллаль)\b/i, 'hydroxycitronellal', 'Hydroxycitronellal'],
  [/\b(?:dihydromyrcenol|дигидромирценол)\b/i, 'dihydromyrcenol', 'Dihydromyrcenol'],
  [/\b(?:heliotropin|гелиотропин|piperonal)\b/i, 'heliotropin', 'Heliotropin'],
  [/\b(?:lilial|лилиаль)\b/i, 'lilial', 'Lilial'],
  [/\b(?:lyral|лираль)\b/i, 'lyral', 'Lyral'],
  [/\b(?:calone|калон)\b/i, 'calone', 'Calone'],
  [/\b(?:helional|гелиональ)\b/i, 'helional', 'Helional'],
  [/\b(?:florol|флороль|florosa)\b/i, 'florol', 'Florol / Florosa'],
  [/\b(?:damascenone|дамасценон)\b/i, 'damascenone', 'Damascenone'],
  [/\b(?:methyl\s+ionone\s+gamma|isoraldeine|метил\s*ионон\s*гамма)\b/i, 'methyl ionone gamma', 'Methyl Ionone Gamma'],
  [/\b(?:alpha[\s-]*isomethyl\s+ionone)\b/i, 'methyl ionone gamma', 'Methyl Ionone Gamma'],
  [/\b(?:cis[\s-]*3[\s-]*hexenyl\s+acetate|цис[\s-]*3[\s-]*гексенил\s+ацетат)\b/i, 'cis 3 hexenyl acetate', 'cis-3-Hexenyl Acetate'],
  [/\b(?:cis[\s-]*3[\s-]*hexenyl\s+salicylate|цис[\s-]*3[\s-]*гексенил\s+салицилат)\b/i, 'cis 3 hexenyl salicylate', 'cis-3-Hexenyl Salicylate'],
  [/\b(?:cis[\s-]*3[\s-]*hexenol|цис[\s-]*3[\s-]*гексенол|leaf\s+alcohol)\b/i, 'cis 3 hexenol', 'cis-3-Hexenol'],
  [/\b(?:benzoin|бензоин)\b/i, 'benzoin', 'Benzoin'],
  [/\b(?:labdanum|лабданум)\b/i, 'labdanum', 'Labdanum'],
  [/\b(?:olibanum|frankincense|ладан)\b/i, 'frankincense', 'Frankincense / Olibanum'],
  [/\b(?:tonka\s*bean|боб[ыа]?\s*тонка|tonka)\b/i, 'tonka bean', 'Tonka Bean'],
  [/\b(?:pink\s+pepper|розов(?:ый|ого)\s+перец)\b/i, 'pink pepper', 'Pink Pepper'],
  [/\b(?:black\s+pepper|ч[её]рн(?:ый|ого)\s+перец)\b/i, 'black pepper', 'Black Pepper'],
  [/\b(?:cardamom|кардамон)\b/i, 'cardamom', 'Cardamom'],
  [/\b(?:lavender|лаванда)\b/i, 'lavender', 'Lavender'],
  [/\b(?:jasmine\s+sambac|жасмин\s+самбак)\b/i, 'jasmine sambac', 'Jasmine Sambac'],
  [/\b(?:ylang[\s-]*ylang|иланг)\b/i, 'ylang ylang', 'Ylang-Ylang'],
  [/\b(?:osmanthus|османтус)\b/i, 'osmanthus', 'Osmanthus'],
  [/\b(?:mandarin|мандарин)\b/i, 'mandarin', 'Mandarin'],
  [/\b(?:grapefruit|грейпфрут)\b/i, 'grapefruit', 'Grapefruit'],
  [/\b(?:lemon|лимон)\b(?!\s*grass)/i, 'lemon', 'Lemon EO'],
  [/\b(?:sweet\s+orange|orange\s+(?:eo|oil)|апельсин)\b/i, 'sweet orange', 'Sweet Orange'],
  [/\b(?:timbersilk|timberol)\b/i, 'norlimbanol', 'Norlimbanol'],
];

export function canonicalizeMaterialName(
  rawName: string,
  aliases?: string[]
): { key: string; displayName: string; isCarrier: boolean } {
  const candidates = [rawName, ...(aliases || [])].filter(Boolean);
  for (const c of candidates) {
    const norm = c.replace(/^Сis-/u, 'cis-').replace(/[®™]/g, ' ');
    for (const [regex, key, display] of CANONICAL_ALIAS_RULES) {
      if (regex.test(norm)) {
        return { key, displayName: display, isCarrier: false };
      }
    }
  }

  const fixed = rawName
    .replace(/^Сis-/u, 'cis-')
    .replace(/[®™]/g, ' ')
    .split('/')[0]
    .replace(/\([^)]*\)/g, ' ')
    .replace(
      /\s+-\s+(?:iff|firmenich|givaudan|symrise|albert\s+vieille|robertet|takasago|bedoukian|pfw).*$/i,
      ''
    );

  const cleaned = fixed
    .toLowerCase()
    .replace(/\b(?:no\.?|n°|№)\s*\d+\b/gi, ' ')
    .replace(/\b\d{5,7}\b/g, ' ')
    .replace(/\b\d+(?:[.,]\d+)?\s*%(?:\s*(?:in|в)\s+[a-zа-яё0-9]+)?/gi, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

  const tokens = cleaned
    .split(/\s+/)
    .filter((t) => t && !BRAND_NOISE.has(t) && !FORM_NOISE.has(t) && !REGION_NOISE.has(t));

  const key = tokens.join(' ') || cleaned;
  const isCarrier = CARRIER_KEYS.has(key) || CARRIER_KEYS.has(cleaned);

  const displayName = rawName
    .replace(/\(\s*\d+(?:[.,]\d+)?\s*%[^)]*\)/gi, '')
    .replace(/\b\d+(?:[.,]\d+)?\s*%(?:\s*(?:in|в)\s+[A-Za-zА-Яа-яЁё0-9]+)?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim() || rawName;

  return { key, displayName, isCarrier };
}

const MATERIAL_FAMILY_BY_CANONICAL_KEY: Record<string, OlfactoryFamilyKey> = {
  'iso e super': 'woody',
  hedione: 'floral',
  ambroxan: 'amber',
  galaxolide: 'musk',
  bergamot: 'citrus',
  cashmeran: 'woody',
  habanolide: 'musk',
  helvetolide: 'musk',
  ambrettolide: 'musk',
  exaltolide: 'musk',
  'ethylene brassylate': 'musk',
  coumarin: 'gourmand',
  'ethyl vanillin': 'gourmand',
  vanillin: 'gourmand',
  'ethyl maltol': 'gourmand',
  evernyl: 'green',
  oakmoss: 'green',
  vetiver: 'woody',
  patchouli: 'woody',
  cedarwood: 'woody',
  sandalwood: 'woody',
  javanol: 'woody',
  sandalore: 'woody',
  ebanol: 'woody',
  bacdanol: 'woody',
  norlimbanol: 'woody',
  'ethyl linalool': 'floral',
  linalool: 'floral',
  'rose oxide': 'floral',
  'linalyl acetate': 'citrus',
  'benzyl acetate': 'floral',
  'benzyl salicylate': 'floral',
  'phenyl ethyl alcohol': 'floral',
  citronellol: 'floral',
  geraniol: 'floral',
  hydroxycitronellal: 'floral',
  dihydromyrcenol: 'citrus',
  heliotropin: 'floral',
  lilial: 'floral',
  lyral: 'floral',
  calone: 'aquatic',
  helional: 'aquatic',
  florol: 'floral',
  damascenone: 'floral',
  'methyl ionone gamma': 'floral',
  'cis 3 hexenyl acetate': 'green',
  'cis 3 hexenyl salicylate': 'green',
  'cis 3 hexenol': 'green',
  benzoin: 'amber',
  labdanum: 'amber',
  frankincense: 'amber',
  'tonka bean': 'gourmand',
  'pink pepper': 'spicy',
  'black pepper': 'spicy',
  cardamom: 'spicy',
  lavender: 'green',
  'jasmine sambac': 'floral',
  'ylang ylang': 'floral',
  osmanthus: 'floral',
  mandarin: 'citrus',
  grapefruit: 'citrus',
  lemon: 'citrus',
  'sweet orange': 'citrus',
};

const REFERENCE_FAMILY_LOOKUP: Map<string, OlfactoryFamilyKey> = (() => {
  const map = new Map<string, OlfactoryFamilyKey>();
  for (const fw of FRATERWORKS_REFERENCE_MATERIALS) {
    const { key } = canonicalizeMaterialName(fw.name, fw.synonyms);
    if (key && !map.has(key)) {
      map.set(key, fw.family);
    }
  }
  return map;
})();

const MATERIAL_FAMILY_PATTERNS: [RegExp, OlfactoryFamilyKey][] = [
  [/\b(?:rose|jasmine|jasmin|neroli|orange\s*blossom|fleur\s*d'?oranger|ylang|tuberose|peony|iris|orris|violet(?!\s*leaf)|geranium|magnolia|lilac|lily|muguet|mimosa|osmanthus|frangipani|chamomile|heliotrop|ionone|irone|indole|methyl\s+anthranilate|aurantiol|citronellol|geraniol|nerol|linalool|rhodinol|florosa|florol|mayol|nympheal|lyral|lilial|hedione|jasmone|damascone|damascenone|роза|жасмин|нероли|флердоранж|иланг|тубероза|пион|ирис|фиалк|герань|магнолия|сирень|ландыш|мимоза|османтус)\b/i, 'floral'],
  [/\b(?:cedar|sandal|vetiver|patchouli|oud|agarwood|guaiac|hinoki|cypress|pine|fir|spruce|juniper|birch\s*wood|amyris|cabreuva|papyrus|cypriol|nagarmotha|akigalawood|karmawood|georgywood|timbersilk|iso\s*e|vertofix|bacdanol|polysantol|sandalore|javanol|ebanol|firsantol|dartanol|hindinol|okoumal|amberwood|boisiris|cashmeran|amber\s*xtreme|kephalis|cedramber|cedrol|кедр|сандал|ветивер|пачули|уд|агар|гваяк|кипарис|сосн|пихт|ель|можжевел|дерев|древес)\b/i, 'woody'],
  [/\b(?:galbanum|violet\s*leaf|fig\s*leaf|petitgrain|green|leaf|leaves|grass|hay|stemone|triplal|ligustral|hexenol|hexenyl|oakmoss|treemoss|evernyl|veramoss|moss|basil|mint|spearmint|peppermint|estragon|tarragon|angelica|tomato\s*leaf|blackcurrant\s*bud|cassis\s*bud|buchu|mate|matcha|green\s*tea|rhubarb|styrallyl|галбанум|лист|зелен|трав|сено|мох|дубов|мята|базилик|петитгрейн|ревень)\b/i, 'green'],
  [/\b(?:bergamot|lemon|lime|mandarin|tangerine|orange|grapefruit|yuzu|citron|pomelo|kumquat|nerolione|citral|limonene|dihydromyrcenol|aldehyde\s*c[\s-]*8|aldehyde\s*c[\s-]*9|aldehyde\s*c[\s-]*10|бергамот|лимон|лайм|мандарин|апельсин|грейпфрут|юдзу|цитрус)\b/i, 'citrus'],
  [/\b(?:musk|muscone|exaltone|exaltolide|habanolide|helvetolide|ambrettolide|galaxolide|tonalid|celestolide|traseolide|ethylene\s*brassylate|romandolide|serenolide|velvione|edenolide|globanone|muscenone|nirvanolide|zenolide|cashmere|ambrette|мускус|галаксолид|габанолид|гельветолид|амбреттолид|экзальтолид)\b/i, 'musk'],
  [/\b(?:amber|ambergris|ambrox|cetalox|ambrocenide|karo\s*karounde|labdanum|cistus|benzoin|frankincense|olibanum|myrrh|opoponax|elemi|styrax|tolu|peru\s*balsam|copaiba|gurjun|ambrinol|grisalva|амбр|лабданум|ладан|бензоин|мирра|олибанум|элеми|стиракс|смол)\b/i, 'amber'],
  [/\b(?:vanill|maltol|tonka|coumarin|cocoa|cacao|chocolate|coffee|caramel|sugar|honey|praline|almond|benzaldehyde|heliotropin|peach|undecalactone|nonalactone|decalactone|coconut|berry|raspberry|strawberry|plum|damascone|apple|pear|cherry|banana|mango|apricot|pineapple|rum|cognac|whiskey|wine|ваниль|мальтол|тонка|какао|шоколад|кофе|карамель|мед|мёд|миндаль|персик|кокос|малина|вишня|яблок|груша|манго)\b/i, 'gourmand'],
  [/\b(?:pepper|cardamom|clove|eugenol|isoeugenol|cinnamon|cinnamic|nutmeg|coriander|cumin|saffron|safraleine|ginger|allspice|pimento|star\s*anise|anise|fenugreek|curry|spice|перец|кардамон|гвоздика|корица|мускат|кориандр|кумин|шафран|имбирь|анис|прян)\b/i, 'spicy'],
  [/\b(?:leather|suede|suederal|birch\s*tar|cade|quinoline|ibq|castoreum|tobacco|smoke|guaiacol|cresol|кожа|замш|деготь|дёготь|кад|табак|дым|кастореум)\b/i, 'leathery'],
  [/\b(?:calone|marine|ocean|sea|aquatic|ozone|ozonic|watery|floralozone|helional|melonal|geosmin|scentenal|azurone|калон|морск|океан|соль|озон|водн|акват|дожд|геосмин)\b/i, 'aquatic'],
  [/\b(?:lavender|lavandin|rosemary|sage|clary\s*sage|thyme|oregano|eucalyptus|camphor|pine\s*needle|cypress|linalyl\s*acetate|dihydrolinalool|terpineol|borneol|cineole|herbal|fougere|лаванд|розмарин|шалфей|тимьян|чабрец|эвкалипт|камфора|травян)\b/i, 'green'],
];

function resolveMaterialNoteFamily(
  key: string,
  displayName: string,
  variants: Set<string>,
  componentFamilyVotes: Map<OlfactoryFamilyKey, number>
): OlfactoryFamilyKey {
  if (MATERIAL_FAMILY_BY_CANONICAL_KEY[key]) {
    return MATERIAL_FAMILY_BY_CANONICAL_KEY[key];
  }
  const refMatch = REFERENCE_FAMILY_LOOKUP.get(key);
  if (refMatch) return refMatch;

  const sampleText = [key, displayName, ...variants].join(' ');
  for (const [rx, fam] of MATERIAL_FAMILY_PATTERNS) {
    if (rx.test(sampleText)) {
      return fam;
    }
  }

  let bestFam: OlfactoryFamilyKey = 'woody';
  let bestCount = -1;
  for (const [fam, cnt] of componentFamilyVotes.entries()) {
    if (cnt > bestCount) {
      bestCount = cnt;
      bestFam = fam;
    }
  }
  return bestFam;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export interface UsageMapFilterOptions {
  source?: 'all' | StarterFormulaSource;
  family?: 'all' | OlfactoryFamilyKey;
  includeProjects?: PerfumeProject[];
}

const DEFAULT_CACHE = new Map<string, IngredientUsageMapResult>();

export function buildIngredientUsageMap(
  options: UsageMapFilterOptions = {}
): IngredientUsageMapResult {
  const source = options.source || 'all';
  const family = options.family || 'all';
  const projectList = options.includeProjects || [];

  const cacheKey = `${source}|${family}|${projectList.length}`;
  if (projectList.length === 0 && DEFAULT_CACHE.has(cacheKey)) {
    return DEFAULT_CACHE.get(cacheKey)!;
  }

  const filteredFormulas = STARTER_FORMULAS.filter((f) => {
    if (source !== 'all' && f.source !== source) return false;
    if (family !== 'all' && f.family !== family) return false;
    return true;
  });

  // Also allow mixing user projects as pseudo-formulas when source === 'all'
  type UnifiedFormula = {
    id: string;
    title: StarterFormulaSpec['title'];
    source: StarterFormulaSource;
    kind: StarterFormulaSpec['kind'];
    family: OlfactoryFamilyKey;
    items: {
      key: string;
      displayName: string;
      rawName: string;
      pct: number;
      purePct: number;
      tier: 'top' | 'heart' | 'base';
      compFamily: OlfactoryFamilyKey;
      rank: number;
      totalComps: number;
    }[];
  };

  const unified: UnifiedFormula[] = [];
  const familyTotals = new Map<OlfactoryFamilyKey, number>();

  for (const f of filteredFormulas) {
    const totalParts =
      f.components.reduce((sum, c) => sum + Math.max(0, c.partsPerThousand), 0) || 1000;
    const sorted = [...f.components].sort(
      (a, b) => b.partsPerThousand - a.partsPerThousand
    );
    const items: UnifiedFormula['items'] = [];
    const seen = new Set<string>();

    sorted.forEach((c, idx) => {
      const { key, displayName, isCarrier } = canonicalizeMaterialName(c.name, c.aliases);
      if (!key || key.length < 2 || isCarrier) return;
      const pct = (Math.max(0, c.partsPerThousand) / totalParts) * 100;
      const dil = Math.min(100, Math.max(0.01, c.dilutionPercent || 100));
      const purePct = pct * (dil / 100);
      if (seen.has(key)) {
        const existing = items.find((it) => it.key === key);
        if (existing) {
          existing.pct += pct;
          existing.purePct += purePct;
        }
        return;
      }
      seen.add(key);
      items.push({
        key,
        displayName,
        rawName: c.name,
        pct,
        purePct,
        tier: c.tier === 'top' || c.tier === 'heart' || c.tier === 'base' ? c.tier : 'heart',
        compFamily: c.family,
        rank: idx + 1,
        totalComps: f.components.length,
      });
    });

    if (items.length > 0) {
      unified.push({
        id: f.id,
        title: f.title,
        source: f.source,
        kind: f.kind,
        family: f.family,
        items,
      });
      familyTotals.set(f.family, (familyTotals.get(f.family) || 0) + 1);
    }
  }

  const totalFormulas = unified.length;

  interface MutableAcc {
    key: string;
    displayCounts: Map<string, number>;
    variants: Set<string>;
    formulaCount: number;
    pcts: number[];
    purePcts: number[];
    leaderCount: number;
    tierCounts: Record<'top' | 'heart' | 'base', number>;
    componentFamilyVotes: Map<OlfactoryFamilyKey, number>;
    familyCounts: Map<OlfactoryFamilyKey, number>;
    sourceCounts: Map<StarterFormulaSource, number>;
    companions: Map<
      string,
      {
        jointCount: number;
        partnerPcts: number[];
        selfPcts: number[];
      }
    >;
    formulas: MaterialFormulaExample[];
  }

  const accMap = new Map<string, MutableAcc>();
  const compCountsPerFormula: number[] = [];

  for (const uf of unified) {
    compCountsPerFormula.push(uf.items.length);

    for (const it of uf.items) {
      let acc = accMap.get(it.key);
      if (!acc) {
        acc = {
          key: it.key,
          displayCounts: new Map(),
          variants: new Set(),
          formulaCount: 0,
          pcts: [],
          purePcts: [],
          leaderCount: 0,
          tierCounts: { top: 0, heart: 0, base: 0 },
          componentFamilyVotes: new Map(),
          familyCounts: new Map(),
          sourceCounts: new Map(),
          companions: new Map(),
          formulas: [],
        };
        accMap.set(it.key, acc);
      }

      acc.displayCounts.set(it.displayName, (acc.displayCounts.get(it.displayName) || 0) + 1);
      acc.variants.add(it.rawName);
      acc.formulaCount += 1;
      acc.pcts.push(it.pct);
      acc.purePcts.push(it.purePct);
      if (it.rank === 1) acc.leaderCount += 1;
      acc.tierCounts[it.tier] += 1;
      acc.componentFamilyVotes.set(
        it.compFamily,
        (acc.componentFamilyVotes.get(it.compFamily) || 0) + 1
      );
      acc.familyCounts.set(uf.family, (acc.familyCounts.get(uf.family) || 0) + 1);
      acc.sourceCounts.set(uf.source, (acc.sourceCounts.get(uf.source) || 0) + 1);

      acc.formulas.push({
        formulaId: uf.id,
        title: uf.title,
        source: uf.source,
        kind: uf.kind,
        family: uf.family,
        sharePercent: it.pct,
        rankInFormula: it.rank,
        totalComponents: it.totalComps,
        componentName: it.rawName,
      });

      for (const other of uf.items) {
        if (other.key === it.key) continue;
        let co = acc.companions.get(other.key);
        if (!co) {
          co = { jointCount: 0, partnerPcts: [], selfPcts: [] };
          acc.companions.set(other.key, co);
        }
        co.jointCount += 1;
        co.partnerPcts.push(other.pct);
        co.selfPcts.push(it.pct);
      }
    }
  }

  // Determine canonical display name per key
  const bestDisplayByKey = new Map<string, string>();
  for (const [key, acc] of accMap.entries()) {
    let bestName = key;
    let bestCnt = -1;
    for (const [nm, cnt] of acc.displayCounts.entries()) {
      if (cnt > bestCnt) {
        bestCnt = cnt;
        bestName = nm;
      }
    }
    bestDisplayByKey.set(key, bestName);
  }

  const materials: MaterialAnalyticsRecord[] = [];
  const byKey = new Map<string, MaterialAnalyticsRecord>();

  for (const acc of accMap.values()) {
    const sortedPcts = [...acc.pcts].sort((a, b) => a - b);
    const sortedPure = [...acc.purePcts].sort((a, b) => a - b);
    const avgPct = sortedPcts.reduce((s, v) => s + v, 0) / Math.max(1, sortedPcts.length);

    const bucketDefs: [string, (v: number) => boolean][] = [
      ['< 0.5%', (v) => v < 0.5],
      ['0.5–2%', (v) => v >= 0.5 && v < 2],
      ['2–5%', (v) => v >= 2 && v < 5],
      ['5–10%', (v) => v >= 5 && v < 10],
      ['10–25%', (v) => v >= 10 && v < 25],
      ['25%+', (v) => v >= 25],
    ];
    const dosageHistogram: DosageBucket[] = bucketDefs.map(([label, pred]) => {
      const count = sortedPcts.filter(pred).length;
      return {
        label,
        count,
        percent: Math.round((count / Math.max(1, sortedPcts.length)) * 100),
      };
    });

    const dominantTier: NoteTier =
      acc.tierCounts.top >= acc.tierCounts.heart && acc.tierCounts.top >= acc.tierCounts.base
        ? 'top'
        : acc.tierCounts.base >= acc.tierCounts.heart
          ? 'base'
          : 'heart';

    const familyCounts = [...acc.familyCounts.entries()]
      .map(([fam, count]) => ({
        family: fam,
        count,
        percent: Math.round((count / Math.max(1, acc.formulaCount)) * 100),
      }))
      .sort((a, b) => b.count - a.count);

    const sourceCounts = [...acc.sourceCounts.entries()]
      .map(([src, count]) => ({ source: src, count }))
      .sort((a, b) => b.count - a.count);

    const companionStats: CompanionStat[] = [];
    for (const [otherKey, co] of acc.companions.entries()) {
      const otherAcc = accMap.get(otherKey);
      if (!otherAcc) continue;
      const partnerSorted = [...co.partnerPcts].sort((a, b) => a - b);
      const selfSorted = [...co.selfPcts].sort((a, b) => a - b);
      const pA = acc.formulaCount / Math.max(1, totalFormulas);
      const pB = otherAcc.formulaCount / Math.max(1, totalFormulas);
      const pAB = co.jointCount / Math.max(1, totalFormulas);
      const lift = pA > 0 && pB > 0 ? pAB / (pA * pB) : 1;

      companionStats.push({
        key: otherKey,
        displayName: bestDisplayByKey.get(otherKey) || otherKey,
        jointCount: co.jointCount,
        coOccurrencePct: (co.jointCount / Math.max(1, acc.formulaCount)) * 100,
        lift,
        partnerMedianPct: percentile(partnerSorted, 0.5),
        selfMedianPct: percentile(selfSorted, 0.5),
      });
    }

    const frequentCompanions = [...companionStats]
      .sort((a, b) => b.jointCount - a.jointCount || b.lift - a.lift)
      .slice(0, 12);

    const minJointForSynergy = Math.max(3, Math.round(acc.formulaCount * 0.08));
    const synergyCompanions = [...companionStats]
      .filter((c) => c.jointCount >= Math.min(minJointForSynergy, 5))
      .sort((a, b) => b.lift - a.lift || b.jointCount - a.jointCount)
      .slice(0, 12);

    const topFormulas = [...acc.formulas]
      .sort((a, b) => b.sharePercent - a.sharePercent || a.rankInFormula - b.rankInFormula)
      .slice(0, 15);

    const displayName = bestDisplayByKey.get(acc.key) || acc.key;
    const materialFamily = resolveMaterialNoteFamily(
      acc.key,
      displayName,
      acc.variants,
      acc.componentFamilyVotes
    );

    const record: MaterialAnalyticsRecord = {
      key: acc.key,
      displayName,
      variants: [...acc.variants].slice(0, 8),
      formulaCount: acc.formulaCount,
      formulaSharePct: (acc.formulaCount / Math.max(1, totalFormulas)) * 100,
      minPct: sortedPcts[0] || 0,
      p25Pct: percentile(sortedPcts, 0.25),
      medianPct: percentile(sortedPcts, 0.5),
      p75Pct: percentile(sortedPcts, 0.75),
      maxPct: sortedPcts[sortedPcts.length - 1] || 0,
      avgPct,
      pureMedianPct: percentile(sortedPure, 0.5),
      leaderCount: acc.leaderCount,
      dominantTier,
      materialFamily,
      tierCounts: acc.tierCounts,
      familyCounts,
      sourceCounts,
      dosageHistogram,
      frequentCompanions,
      synergyCompanions,
      topFormulas,
    };

    materials.push(record);
    byKey.set(record.key, record);
  }

  materials.sort(
    (a, b) => b.formulaCount - a.formulaCount || b.medianPct - a.medianPct
  );

  compCountsPerFormula.sort((a, b) => a - b);
  const medianComponentsPerFormula = percentile(compCountsPerFormula, 0.5);

  const topFamilies = [...familyTotals.entries()]
    .map(([fam, count]) => ({ family: fam, count }))
    .sort((a, b) => b.count - a.count);

  const result: IngredientUsageMapResult = {
    totalFormulas,
    uniqueMaterials: materials.length,
    medianComponentsPerFormula,
    topFamilies,
    materials,
    byKey,
  };

  if (projectList.length === 0) {
    DEFAULT_CACHE.set(cacheKey, result);
  }

  return result;
}

export function matchStudioInventoryKeys(
  studioIngredients: Ingredient[],
  library: LibraryIngredient[]
): {
  inStockKeys: Set<string>;
  libraryIdByKey: Map<string, string>;
} {
  const inStockKeys = new Set<string>();
  const libraryIdByKey = new Map<string, string>();

  for (const ing of studioIngredients) {
    if (ing.status !== 'in_stock') continue;
    const { key } = canonicalizeMaterialName(ing.name, ing.synonyms);
    if (key) inStockKeys.add(key);
  }

  for (const lib of library) {
    const { key } = canonicalizeMaterialName(lib.name, lib.synonyms);
    if (key && !libraryIdByKey.has(key)) {
      libraryIdByKey.set(key, lib.id);
    }
  }

  return { inStockKeys, libraryIdByKey };
}
