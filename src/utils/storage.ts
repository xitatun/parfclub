import {
  formatUnit,
  getBudgetCategoryLabel,
  getJournalVerdictLabel,
  getNoteTierShort,
  getOlfactoryFamilyLabel,
  getProjectStatusLabel,
  getSillageLabel,
} from '../data/constants';
import {
  DEFAULT_PRIMARY_FACET_LABEL,
  FRATERWORKS_REFERENCE_MATERIALS,
  inferMaterialOlfactoryFamily,
} from '../data/fraterworksProfiles';
import { resolveIfraStandard } from '../data/ifraStandards';
import { tr } from '../data/i18n';
import { getSeedSnapshotForLanguage } from '../data/seedTranslations';
import type {
  AppCurrency,
  AppLanguage,
  FormulaComponent,
  Ingredient,
  LibraryIngredient,
  PerfumeProject,
  ProjectEstimateItem,
  PurchaseRecord,
  SaleRecord,
} from '../types/perfume';
import { calculateFormulaSummary, formatCurrencyDecimal, formatCurrencyRub, formatGrams, formatPercent } from './calculations';
import {
  classifyStorageError,
  clearStorageError,
  idbGetMany,
  idbSet,
  idbSetMany,
  isIndexedDbAvailable,
  reportStorageError,
} from './idbStorage';

export const STUDIO_STORAGE_KEYS = {
  projects: 'atelier_essences_projects_v2',
  ingredients: 'atelier_essences_ingredients_v2',
  estimates: 'atelier_essences_estimates_v2',
  purchases: 'atelier_essences_purchases_v2',
  sales: 'atelier_essences_sales_v1',
  library: 'atelier_essences_library_v1',
} as const;

export const STUDIO_STORAGE_KEY_LIST: string[] = Object.values(STUDIO_STORAGE_KEYS);

const STORAGE_KEYS = STUDIO_STORAGE_KEYS;

export interface StudioDataSnapshot {
  projects: PerfumeProject[];
  ingredients: Ingredient[];
  estimates: ProjectEstimateItem[];
  purchases: PurchaseRecord[];
  sales: SaleRecord[];
  library: LibraryIngredient[];
}

export interface StudioBackupPayload {
  type?: 'atelier_studio';
  version: number;
  exportedAt: string;
  projects: PerfumeProject[];
  ingredients: Ingredient[];
  estimates: ProjectEstimateItem[];
  purchases: PurchaseRecord[];
  sales?: SaleRecord[];
  library?: LibraryIngredient[];
}

export interface SingleProjectPayload {
  type: 'atelier_project';
  version: 1;
  exportedAt: string;
  project: PerfumeProject;
  estimates: ProjectEstimateItem[];
  purchases: PurchaseRecord[];
  sales?: SaleRecord[];
}

export type ParsedImportFile =
  | { kind: 'studio'; data: StudioBackupPayload }
  | { kind: 'project'; data: SingleProjectPayload };

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const STALE_SEED_IFRA_VALUES: Record<string, number> = {
  'ing-bergamot': 0.4,
  'ing-iso-e': 21.4,
  'ing-ambroxan': 15.0,
  'ing-cedar-atlas': 25.0,
  'ing-galaxolide': 30.0,
  'ing-pink-pepper': 6.0,
  'ing-jasmine-sambac': 4.0,
  'ing-galbanum': 5.0,
};

const LIBRARY_REGION_REGEX =
  /(?<![A-Za-zА-Яа-яЁё])(haiti|haitian|гаити|java|ява|india|индия|madagascar|мадагаскар|bulgarie|bulgaria|болгария|italy|италия|calabria|calabrian|калабрия|sicily|сицилия|france|франция|spain|испания|tunisia|тунис|egypt|египет|morocco|марокко|somalia|сомали|ethiopia|эфиопия|oman|оман|comores|комор|paraguay|парагвай|brazil|бразилия|guatemala|гватемала|ceylon|цейлон|indonesia|индонезия|ghana|гана|grasse|грасс|bourbon|бурбон|usa|сша)(?![A-Za-zА-Яа-яЁё])/gi;

function getLibrarySourceRank(id: string): number {
  if (id.startsWith('customlib-')) return 0;
  if (id.startsWith('src3-pc-')) return 1;
  if (id.startsWith('fw-')) return 2;
  if (id.startsWith('src3-prm-')) return 3;
  return 4;
}

function extractNumericCas(raw?: string): string {
  const m = (raw || '').match(/\b\d{2,7}-\d{2}-\d\b/);
  return m ? m[0] : '';
}

function stripRegionFromLibraryName(name: string): string {
  return name
    .replace(LIBRARY_REGION_REGEX, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+-\s+-/g, ' -')
    .replace(/\s*-\s*$/g, '')
    .replace(/\s*\/\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function extractLibrarySignature(item: LibraryIngredient): {
  cas: string;
  baseName: string;
  formKey: string;
  nameKey: string;
  regions: Set<string>;
} {
  const rawName = (item.name || '').trim();
  const low = rawName.toLowerCase();

  const rawPct =
    low.match(/(\d+(?:[.,]\d+)?)\s*%/)?.[1]?.replace(',', '.') ||
    low.match(/\b(10|15|20|25|50)\s*(?=\/|in\b|dpg|tec|ipm|pg|bb)/)?.[1] ||
    '';
  const conc = rawPct === '100' ? '' : rawPct;

  let solvent = '';
  if (conc) {
    if (/(?<![a-zа-яё])(dpg|дпг)(?![a-zа-яё])/i.test(low)) solvent = 'dpg';
    else if (/(?<![a-zа-яё])(tec|тэк)(?![a-zа-яё])/i.test(low)) solvent = 'tec';
    else if (/(?<![a-zа-яё])(ipm)(?![a-zа-яё])/i.test(low)) solvent = 'ipm';
    else if (/(?<![a-zа-яё])(bb|бензил бензоат)(?![a-zа-яё])/i.test(low)) solvent = 'bb';
    else if (/(?<![a-zа-яё])(pg)(?![a-zа-яё])/i.test(low)) solvent = 'pg';
    else if (/(?<![a-zа-яё])(dowanol)(?![a-zа-яё])/i.test(low)) solvent = 'dowanol';
    else if (/(?<![a-zа-яё])(alc|alcohol|этанол|спирт)(?![a-zа-яё])/i.test(low)) solvent = 'alc';
  }

  const forms: string[] = [];
  if (/bergaptene[-\s]?free|без\s+бергаптена|\bfcf\b/i.test(low)) forms.push('fcf');
  if (/(?<![a-zа-яё])(abs|absolute|абсолют)(?![a-zа-яё])/i.test(low)) forms.push('abs');
  if (/(?<![a-zа-яё])(res|resinoid|резиноид)(?![a-zа-яё])/i.test(low)) forms.push('res');
  if (/(?<![a-zа-яё])(s?co2|со2)(?![a-zа-яё])/i.test(low)) forms.push('co2');
  if (/(?<![a-zа-яё])(eo|he|essential oil|эфирное масло)(?![a-zа-яё])/i.test(low)) forms.push('eo');
  if (/(?<![a-zа-яё])(concrete|конкрет)(?![a-zа-яё])/i.test(low)) forms.push('concrete');
  if (/(?<![a-zа-яё])(terpenes|терпены)(?![a-zа-яё])/i.test(low)) forms.push('terpenes');
  if (/(?<![a-zа-яё])(base|база|givco|reconstit|реконструкция|accord)(?![a-zа-яё])/i.test(low)) forms.push('base');
  if (/(?<![a-zа-яё])(attar|аттар)(?![a-zа-яё])/i.test(low)) forms.push('attar');
  if (/(?<![a-zа-яё])(pyrogenated|пирогенной)(?![a-zа-яё])/i.test(low)) forms.push('pyro');
  if (/(?<![a-zа-яё])(molecular distilled|md|молекулярная дистилляция)(?![a-zа-яё])/i.test(low)) forms.push('md');
  if (/\b(extra)\b/i.test(low)) forms.push('extra');
  if (/\b(complete)\b/i.test(low)) forms.push('complete');
  if (/\b(redist)\b/i.test(low)) forms.push('redist');
  for (const mod of ['green', 'red', 'yellow', 'black', 'white', 'blue', 'atlas', 'texas', 'virginia', 'china', 'wild']) {
    if (new RegExp(`\\b${mod}\\b`, 'i').test(low)) forms.push(mod);
  }
  forms.sort();

  const regions = new Set<string>();
  const regMatches = rawName.match(LIBRARY_REGION_REGEX);
  if (regMatches) {
    for (const r of regMatches) regions.add(r.toLowerCase());
  }

  // Strip Cyrillic translation suffix after "/" in bilingual ParfClub titles
  const primarySegment = rawName.replace(/\s*\/[^/]*[А-Яа-яЁё][^/]*$/, '');
  const baseName = primarySegment
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(LIBRARY_REGION_REGEX, ' ')
    .replace(/bergaptene[-\s]?free/gi, ' ')
    .replace(
      /\b(iff|firmenich|givaudan|symrise|takasago|biolandes|robertet|bedoukian|vigon|ventos|kao|synarome|penta|pcw|pfw|dsm|payan bertrand|albert vieille|dpg|tec|ipm|pg|bb|alc|alcohol|in|ex|aka|nat|natural|pure|extra|fine|min|special|complete|total|redist|coeur|heart|super|hc|lt|md|fg|rco|fc|fcf|crystals?|crist|abs|absolute|res|resinoid|s?co2|eo|he|essential oil|oil|berries|leaf|\d+(?:[.,]\d+)?\s*%|\d{2,7})\b/gi,
      ' '
    )
    .replace(/[®™\-_,.:;|'"№/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const formKey = `${conc}|${solvent}|${forms.join('+')}`;
  const nameKey = baseName ? `${baseName}||${formKey}` : '';

  return {
    cas: extractNumericCas(item.inciOrCas),
    baseName,
    formKey,
    nameKey,
    regions,
  };
}

function mergeLibraryEntry(
  kept: LibraryIngredient,
  dup: LibraryIngredient,
  hadConflictingRegions: boolean
): LibraryIngredient {
  const keptCas = extractNumericCas(kept.inciOrCas);
  const dupCas = extractNumericCas(dup.inciOrCas);
  const mergedSynonyms = Array.from(
    new Set([
      ...(kept.synonyms || []),
      ...(dup.synonyms || []),
      ...(dup.name && dup.name !== kept.name ? [dup.name] : []),
    ])
  ).filter(Boolean);

  const nextName =
    hadConflictingRegions && getLibrarySourceRank(kept.id) === getLibrarySourceRank(dup.id)
      ? stripRegionFromLibraryName(kept.name)
      : kept.name;

  return {
    ...kept,
    name: nextName || kept.name,
    inciOrCas: keptCas ? kept.inciOrCas : dupCas ? `CAS ${dupCas}` : kept.inciOrCas,
    synonyms: mergedSynonyms.length > 0 ? mergedSynonyms : kept.synonyms,
    odorImpact: kept.odorImpact ?? dup.odorImpact,
    substantivityHours: kept.substantivityHours ?? dup.substantivityHours,
    averageUsePercent: kept.averageUsePercent ?? dup.averageUsePercent,
    scentBreakdown:
      kept.scentBreakdown && kept.scentBreakdown.length > 0
        ? kept.scentBreakdown
        : dup.scentBreakdown,
    ifraLimitPercent: kept.ifraLimitPercent ?? dup.ifraLimitPercent,
    blotterLongevity: kept.blotterLongevity ?? dup.blotterLongevity,
    scentDescription:
      kept.scentDescription && kept.scentDescription.length >= (dup.scentDescription?.length || 0)
        ? kept.scentDescription
        : dup.scentDescription || kept.scentDescription,
    notes:
      kept.notes.length > 0
        ? [...kept.notes, ...dup.notes.filter((dn) => !kept.notes.some((kn) => kn.text === dn.text))]
        : dup.notes,
  };
}

export function deduplicateLibrary(items: LibraryIngredient[]): LibraryIngredient[] {
  // 1. Remove legacy/auto personal records (lib-*) while keeping customlib-*, src3-pc-*, fw-*, src3-prm-*
  const cleaned = items.filter(
    (item) => !item.id.startsWith('fc-') && !item.id.startsWith('lib-')
  );

  // 2. Sort strictly by priority: customlib (0) -> ParfClub (1) -> Fraterworks (2) -> PerfumeRawMaterial (3)
  const sorted = [...cleaned].sort((a, b) => getLibrarySourceRank(a.id) - getLibrarySourceRank(b.id));

  const keptList: LibraryIngredient[] = [];
  const keptSigs: ReturnType<typeof extractLibrarySignature>[] = [];
  const indexByNameKey = new Map<string, number>();

  for (const candidate of sorted) {
    const sig = extractLibrarySignature(candidate);
    let matchIndex = sig.nameKey ? indexByNameKey.get(sig.nameKey) : undefined;

    // Cross-source CAS + same concentration/form + overlapping word or synonym fallback
    if (matchIndex === undefined && sig.cas) {
      const candWords = new Set(sig.baseName.split(' ').filter((w) => w.length >= 3));
      const candAllNames = [candidate.name, ...(candidate.synonyms || [])].map((s) =>
        s.toLowerCase()
      );
      for (let i = 0; i < keptList.length; i++) {
        const kSig = keptSigs[i];
        if (!kSig.cas || kSig.cas !== sig.cas) continue;
        if (kSig.formKey !== sig.formKey) continue;

        const keptWords = kSig.baseName.split(' ').filter((w) => w.length >= 3);
        const sharesWord = keptWords.some((w) => candWords.has(w));
        const keptSynLow = (keptList[i].synonyms || []).map((s) => s.toLowerCase());
        const sharesSynonym =
          keptSynLow.some((s) => candAllNames.some((c) => c.includes(s) || s.includes(c))) ||
          (candidate.synonyms || []).some((s) =>
            keptList[i].name.toLowerCase().includes(s.toLowerCase())
          );

        if (sharesWord || sharesSynonym) {
          matchIndex = i;
          break;
        }
      }
    }

    if (matchIndex !== undefined) {
      const existingSig = keptSigs[matchIndex];
      const hasConflictingRegions =
        sig.regions.size > 0 &&
        existingSig.regions.size > 0 &&
        Array.from(sig.regions).some((r) => !existingSig.regions.has(r));
      keptList[matchIndex] = mergeLibraryEntry(
        keptList[matchIndex],
        candidate,
        hasConflictingRegions
      );
      continue;
    }

    const newIdx = keptList.length;
    keptList.push(candidate);
    keptSigs.push(sig);
    if (sig.nameKey) {
      indexByNameKey.set(sig.nameKey, newIdx);
    }
  }

  return keptList;
}

function normalizeStudioSnapshot(
  raw: {
    projects: PerfumeProject[];
    ingredients: Ingredient[];
    estimates: ProjectEstimateItem[];
    purchases: PurchaseRecord[];
    sales: SaleRecord[];
    library: LibraryIngredient[];
  },
  language: AppLanguage = 'ru'
): StudioDataSnapshot {
  const seed = loadSeedStudioSnapshot(language);
  const { projects, ingredients, estimates, purchases, sales, library } = raw;

  const autoFacetLabels = new Set<string>(Object.values(DEFAULT_PRIMARY_FACET_LABEL));
  const normalizeSavedComponent = (c: FormulaComponent): FormulaComponent => {
    const resolvedFamily =
      c.tier === 'solvent'
        ? c.family
        : inferMaterialOlfactoryFamily(c.name, undefined, c.family);
    const hasAutoBreakdown =
      Array.isArray(c.scentBreakdown) &&
      c.scentBreakdown.length > 0 &&
      autoFacetLabels.has(c.scentBreakdown[0].facet);
    const cleanedNote =
      typeof c.note === 'string'
        ? c.note.replace(/^[^·]+·\s*(?=(?:Скетч\s+ParfClub|ParfClub\s+sketch|Sketch\s+ParfClub|Boceto\s+ParfClub|ParfClub-Skizze))/i, '')
        : c.note;

    return {
      ...c,
      family: resolvedFamily,
      note: cleanedNote,
      scentBreakdown: hasAutoBreakdown ? undefined : c.scentBreakdown,
      odorImpact: hasAutoBreakdown ? undefined : c.odorImpact,
      substantivityHours: hasAutoBreakdown ? undefined : c.substantivityHours,
    };
  };

  const loadedProjects = Array.isArray(projects) ? projects : seed.projects;
  const normalizedProjects = loadedProjects.map((p) => {
    const seedMatch = seed.projects.find((sp) => sp.id === p.id);
    return {
      ...p,
      tags: Array.isArray(p.tags)
        ? p.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        : seedMatch?.tags
          ? [...seedMatch.tags]
          : [],
      components: Array.isArray(p.components) ? p.components.map(normalizeSavedComponent) : [],
      variants: Array.isArray(p.variants)
        ? p.variants.map((v) => ({
            ...v,
            components: Array.isArray(v.components) ? v.components.map(normalizeSavedComponent) : [],
          }))
        : undefined,
      macerations:
        p.macerations !== undefined
          ? p.macerations
          : seedMatch?.macerations
            ? structuredClone(seedMatch.macerations)
            : [],
      revisions:
        p.revisions !== undefined
          ? p.revisions
          : seedMatch?.revisions
            ? structuredClone(seedMatch.revisions)
            : [],
      compoundingSessions:
        p.compoundingSessions &&
        typeof p.compoundingSessions === 'object' &&
        !Array.isArray(p.compoundingSessions)
          ? p.compoundingSessions
          : undefined,
    };
  });

  const seedLibraryById = new Map(seed.library.map((sl) => [sl.id, sl]));
  const loadedLibrary = (Array.isArray(library) ? library : seed.library).filter(
    (item) => !item.id.startsWith('fc-') && !item.id.startsWith('lib-')
  );
  const normalizedLibrary = loadedLibrary.map((item) => {
    const seedMatch = seedLibraryById.get(item.id);
    const std = resolveIfraStandard({
      name: item.name,
      inciOrCas: item.inciOrCas,
      synonyms: item.synonyms,
    });

    if (seedMatch && item.id.startsWith('src3-')) {
      const hasStaleRecText =
        typeof item.properties === 'string' &&
        (/\. Рекомендация:/i.test(item.properties) ||
          /IFRA 51 Cat\. 4: не ограничен \(/i.test(item.properties) ||
          /Рекомендуемый\s+ввод\s*:/i.test(item.properties));
      return {
        ...item,
        family: seedMatch.family,
        tier: seedMatch.tier,
        blotterLongevity: seedMatch.blotterLongevity,
        ifraLimitPercent: seedMatch.ifraLimitPercent,
        ifraNote: undefined,
        properties:
          hasStaleRecText || item.updatedAt === '2026-11-14' || !item.updatedAt
            ? seedMatch.properties
            : item.properties,
      };
    }

    if (std) {
      const cleanedProps =
        typeof item.properties === 'string'
          ? item.properties.replace(/\s*Рекомендуемый\s+ввод\s*:[^.]*(?:\.|$)/gi, '').trim()
          : item.properties;
      return {
        ...item,
        tier: std.id === 'ifra-unres-dpg' ? 'solvent' : item.tier,
        blotterLongevity: item.blotterLongevity ?? seedMatch?.blotterLongevity,
        ifraLimitPercent:
          std.status === 'exempt_fcf' || std.status === 'unrestricted'
            ? undefined
            : std.category4LimitPercent,
        ifraNote: undefined,
        properties: cleanedProps,
      };
    }

    const cleanedItem = item.ifraNote ? { ...item, ifraNote: undefined } : item;
    return cleanedItem.blotterLongevity === undefined && seedMatch?.blotterLongevity
      ? { ...cleanedItem, blotterLongevity: seedMatch.blotterLongevity }
      : cleanedItem;
  });
  const existingLibIds = new Set(normalizedLibrary.map((item) => item.id));
  const missingSeedLib = seed.library.filter((sl) => !existingLibIds.has(sl.id));
  const baseMergedLibrary =
    missingSeedLib.length > 0 ? [...normalizedLibrary, ...missingSeedLib] : normalizedLibrary;

  const existingIdSet = new Set(baseMergedLibrary.map((item) => item.id));
  const fraterworksLibItems: LibraryIngredient[] = FRATERWORKS_REFERENCE_MATERIALS.filter(
    (fw) => !existingIdSet.has(fw.id)
  ).map((fw) => {
    const std = resolveIfraStandard({
      name: fw.name,
      inciOrCas: fw.inciOrCas,
      synonyms: fw.synonyms,
    });
    const ifraLimit =
      std
        ? std.status === 'exempt_fcf' || std.status === 'unrestricted'
          ? undefined
          : std.category4LimitPercent
        : fw.ifraLimitPercent;
    const ifraSuffix =
      ifraLimit !== undefined
        ? ` IFRA 51 Cat. 4: до ${ifraLimit}%.`
        : std?.status === 'exempt_fcf'
          ? ' IFRA 51 Cat. 4: FCF (не ограничен).'
          : std?.status === 'unrestricted'
            ? ' IFRA 51 Cat. 4: не ограничен.'
            : '';
    return {
      id: fw.id,
      name: fw.name,
      inciOrCas: fw.inciOrCas,
      synonyms: fw.synonyms,
      family: fw.family,
      tier: fw.tier,
      origin: fw.origin,
      blotterLongevity: `${fw.substantivityHours} ч`,
      odorImpact: fw.odorImpact,
      substantivityHours: fw.substantivityHours,
      averageUsePercent: fw.averageUsePercent,
      scentBreakdown: fw.scentBreakdown,
      ifraLimitPercent: ifraLimit,
      properties: `Летучесть: ${fw.volatilityLabel}.${ifraSuffix}`,
      scentDescription: fw.scentDescription,
      scentRating: 9,
      futureIdeasRating: 9,
      notes: [],
      createdAt: '2026-01-15',
      updatedAt: '2026-01-15',
    };
  });
  const mergedLibrary = deduplicateLibrary([...baseMergedLibrary, ...fraterworksLibItems]);

  const loadedIngredients = Array.isArray(ingredients) ? ingredients : seed.ingredients;
  const normalizedIngredients = loadedIngredients.map((ing) => {
    const seedMatch = seed.ingredients.find((si) => si.id === ing.id);
    const std = resolveIfraStandard({
      name: ing.name,
      inciOrCas: ing.inciOrCas,
      synonyms: ing.synonyms,
    });

    let nextIfra = ing.ifraLimitPercent;
    const staleVal = STALE_SEED_IFRA_VALUES[ing.id];
    if (staleVal !== undefined && ing.ifraLimitPercent === staleVal) {
      nextIfra = seedMatch?.ifraLimitPercent;
    } else if (std) {
      if (std.status === 'exempt_fcf' || std.status === 'unrestricted') {
        if (
          ing.ifraLimitPercent === 0.4 ||
          ing.ifraLimitPercent === 15 ||
          ing.ifraLimitPercent === 25 ||
          ing.ifraLimitPercent === 30 ||
          ing.ifraLimitPercent === 5 ||
          ing.ifraLimitPercent === 0.2 ||
          ing.ifraLimitPercent === 4.295
        ) {
          nextIfra = undefined;
        }
      } else if (std.category4LimitPercent !== undefined) {
        if (
          ing.ifraLimitPercent === undefined ||
          ing.ifraLimitPercent === 21.4 ||
          ing.ifraLimitPercent === 0.02
        ) {
          nextIfra = std.category4LimitPercent;
        }
      }
    }

    return {
      ...ing,
      tags: ing.tags !== undefined ? ing.tags : seedMatch?.tags ? [...seedMatch.tags] : ing.tags,
      ifraLimitPercent: nextIfra,
    };
  });

  return {
    projects: normalizedProjects,
    ingredients: normalizedIngredients,
    estimates: Array.isArray(estimates) ? estimates : seed.estimates,
    purchases: Array.isArray(purchases) ? purchases : seed.purchases,
    sales: Array.isArray(sales) ? sales : seed.sales,
    library: mergedLibrary,
  };
}

export function loadInitialData(language: AppLanguage = 'ru'): StudioDataSnapshot {
  const seed = loadSeedStudioSnapshot(language);
  let rawProjects: string | null = null;
  let rawIngredients: string | null = null;
  let rawEstimates: string | null = null;
  let rawPurchases: string | null = null;
  let rawSales: string | null = null;
  let rawLibrary: string | null = null;

  try {
    rawProjects = localStorage.getItem(STORAGE_KEYS.projects);
    rawIngredients = localStorage.getItem(STORAGE_KEYS.ingredients);
    rawEstimates = localStorage.getItem(STORAGE_KEYS.estimates);
    rawPurchases = localStorage.getItem(STORAGE_KEYS.purchases);
    rawSales = localStorage.getItem(STORAGE_KEYS.sales);
    rawLibrary = localStorage.getItem(STORAGE_KEYS.library);
  } catch {
    // ignore storage read errors
  }

  return normalizeStudioSnapshot(
    {
      projects: safeParse<PerfumeProject[]>(rawProjects, seed.projects),
      ingredients: safeParse<Ingredient[]>(rawIngredients, seed.ingredients),
      estimates: safeParse<ProjectEstimateItem[]>(rawEstimates, seed.estimates),
      purchases: safeParse<PurchaseRecord[]>(rawPurchases, seed.purchases),
      sales: safeParse<SaleRecord[]>(rawSales, seed.sales),
      library: safeParse<LibraryIngredient[]>(rawLibrary, seed.library),
    },
    language
  );
}

function clearLegacyStudioKeysFromLocalStorage(): void {
  try {
    for (const key of STUDIO_STORAGE_KEY_LIST) {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore localStorage cleanup errors
  }
}

export async function hydrateStudioDataFromIndexedDB(
  language: AppLanguage,
  fallbackSnapshot: StudioDataSnapshot
): Promise<{
  snapshot: StudioDataSnapshot;
  hydratedFromIdb: boolean;
  backend: 'indexeddb' | 'localstorage';
}> {
  if (!isIndexedDbAvailable()) {
    return { snapshot: fallbackSnapshot, hydratedFromIdb: false, backend: 'localstorage' };
  }

  try {
    const records = await idbGetMany(STUDIO_STORAGE_KEY_LIST);
    const hasAnyIdbData = Object.keys(records).length > 0;

    if (hasAnyIdbData) {
      const mergedRaw: StudioDataSnapshot = {
        projects: Array.isArray(records[STORAGE_KEYS.projects])
          ? (records[STORAGE_KEYS.projects] as PerfumeProject[])
          : fallbackSnapshot.projects,
        ingredients: Array.isArray(records[STORAGE_KEYS.ingredients])
          ? (records[STORAGE_KEYS.ingredients] as Ingredient[])
          : fallbackSnapshot.ingredients,
        estimates: Array.isArray(records[STORAGE_KEYS.estimates])
          ? (records[STORAGE_KEYS.estimates] as ProjectEstimateItem[])
          : fallbackSnapshot.estimates,
        purchases: Array.isArray(records[STORAGE_KEYS.purchases])
          ? (records[STORAGE_KEYS.purchases] as PurchaseRecord[])
          : fallbackSnapshot.purchases,
        sales: Array.isArray(records[STORAGE_KEYS.sales])
          ? (records[STORAGE_KEYS.sales] as SaleRecord[])
          : fallbackSnapshot.sales,
        library: Array.isArray(records[STORAGE_KEYS.library])
          ? (records[STORAGE_KEYS.library] as LibraryIngredient[])
          : fallbackSnapshot.library,
      };

      const normalized = normalizeStudioSnapshot(mergedRaw, language);

      // Persist any missing keys into IndexedDB so all 6 collections live in IDB
      const missingEntries: Record<string, unknown> = {};
      if (records[STORAGE_KEYS.projects] === undefined) {
        missingEntries[STORAGE_KEYS.projects] = normalized.projects;
      }
      if (records[STORAGE_KEYS.ingredients] === undefined) {
        missingEntries[STORAGE_KEYS.ingredients] = normalized.ingredients;
      }
      if (records[STORAGE_KEYS.estimates] === undefined) {
        missingEntries[STORAGE_KEYS.estimates] = normalized.estimates;
      }
      if (records[STORAGE_KEYS.purchases] === undefined) {
        missingEntries[STORAGE_KEYS.purchases] = normalized.purchases;
      }
      if (records[STORAGE_KEYS.sales] === undefined) {
        missingEntries[STORAGE_KEYS.sales] = normalized.sales;
      }
      if (records[STORAGE_KEYS.library] === undefined) {
        missingEntries[STORAGE_KEYS.library] = normalized.library;
      }

      if (Object.keys(missingEntries).length > 0) {
        await idbSetMany(missingEntries);
      }
      clearLegacyStudioKeysFromLocalStorage();
      clearStorageError();
      return { snapshot: normalized, hydratedFromIdb: true, backend: 'indexeddb' };
    }

    // First-time migration from localStorage / seed snapshot into IndexedDB
    await idbSetMany({
      [STORAGE_KEYS.projects]: fallbackSnapshot.projects,
      [STORAGE_KEYS.ingredients]: fallbackSnapshot.ingredients,
      [STORAGE_KEYS.estimates]: fallbackSnapshot.estimates,
      [STORAGE_KEYS.purchases]: fallbackSnapshot.purchases,
      [STORAGE_KEYS.sales]: fallbackSnapshot.sales,
      [STORAGE_KEYS.library]: fallbackSnapshot.library,
    });
    clearLegacyStudioKeysFromLocalStorage();
    clearStorageError();
    return { snapshot: fallbackSnapshot, hydratedFromIdb: false, backend: 'indexeddb' };
  } catch (err) {
    const info = classifyStorageError(err);
    if (info.kind === 'quota') {
      reportStorageError({
        key: 'studio_migration',
        kind: info.kind,
        message: info.message,
        backend: 'indexeddb',
        timestamp: Date.now(),
      });
    }
    return { snapshot: fallbackSnapshot, hydratedFromIdb: false, backend: 'localstorage' };
  }
}

export function loadSeedStudioSnapshot(language: AppLanguage = 'ru'): {
  projects: PerfumeProject[];
  ingredients: Ingredient[];
  estimates: ProjectEstimateItem[];
  purchases: PurchaseRecord[];
  sales: SaleRecord[];
  library: LibraryIngredient[];
} {
  return getSeedSnapshotForLanguage(language);
}

const ALL_LANGUAGES: AppLanguage[] = ['ru', 'en', 'it', 'es', 'de'];

export function localizeSeedSnapshot(
  current: {
    projects: PerfumeProject[];
    ingredients: Ingredient[];
    estimates: ProjectEstimateItem[];
    purchases: PurchaseRecord[];
    sales: SaleRecord[];
    library: LibraryIngredient[];
  },
  targetLang: AppLanguage
) {
  const snapshots: Record<AppLanguage, ReturnType<typeof getSeedSnapshotForLanguage>> = {
    ru: getSeedSnapshotForLanguage('ru'),
    en: getSeedSnapshotForLanguage('en'),
    it: getSeedSnapshotForLanguage('it'),
    es: getSeedSnapshotForLanguage('es'),
    de: getSeedSnapshotForLanguage('de'),
  };
  const dstSnap = snapshots[targetLang];

  const projects = current.projects.map((p) => {
    const src = ALL_LANGUAGES.map((l) => snapshots[l].projects.find((s) => s.id === p.id)).find(
      (s): s is PerfumeProject => Boolean(s && p.title === s.title)
    );
    const dst = dstSnap.projects.find((s) => s.id === p.id);
    if (!src || !dst) return p;
    return {
      ...p,
      title: dst.title,
      idea: p.idea === src.idea ? dst.idea : p.idea,
      inspiration: p.inspiration === src.inspiration ? dst.inspiration : p.inspiration,
      components: p.components.map((c) => {
        const srcC = src.components.find((sc) => sc.id === c.id);
        const dstC = dst.components.find((dc) => dc.id === c.id);
        if (!srcC || !dstC) return c;
        return {
          ...c,
          name: c.name === srcC.name ? dstC.name : c.name,
          note: c.note === srcC.note ? dstC.note : c.note,
        };
      }),
      olfactoryMap: {
        ...p.olfactoryMap,
        evaporationNotes:
          p.olfactoryMap.evaporationNotes === src.olfactoryMap.evaporationNotes
            ? dst.olfactoryMap.evaporationNotes
            : p.olfactoryMap.evaporationNotes,
        topNotes: p.olfactoryMap.topNotes.map((n) => {
          const sn = src.olfactoryMap.topNotes.find((x) => x.id === n.id);
          const dn = dst.olfactoryMap.topNotes.find((x) => x.id === n.id);
          if (!sn || !dn) return n;
          return {
            ...n,
            name: n.name === sn.name ? dn.name : n.name,
            description: n.description === sn.description ? dn.description : n.description,
          };
        }),
        heartNotes: p.olfactoryMap.heartNotes.map((n) => {
          const sn = src.olfactoryMap.heartNotes.find((x) => x.id === n.id);
          const dn = dst.olfactoryMap.heartNotes.find((x) => x.id === n.id);
          if (!sn || !dn) return n;
          return {
            ...n,
            name: n.name === sn.name ? dn.name : n.name,
            description: n.description === sn.description ? dn.description : n.description,
          };
        }),
        baseNotes: p.olfactoryMap.baseNotes.map((n) => {
          const sn = src.olfactoryMap.baseNotes.find((x) => x.id === n.id);
          const dn = dst.olfactoryMap.baseNotes.find((x) => x.id === n.id);
          if (!sn || !dn) return n;
          return {
            ...n,
            name: n.name === sn.name ? dn.name : n.name,
            description: n.description === sn.description ? dn.description : n.description,
          };
        }),
      },
      journal: p.journal.map((j) => {
        const sj = src.journal.find((x) => x.id === j.id);
        const dj = dst.journal.find((x) => x.id === j.id);
        if (!sj || !dj) return j;
        return {
          ...j,
          trialLabel: j.trialLabel === sj.trialLabel ? dj.trialLabel : j.trialLabel,
          content: j.content === sj.content ? dj.content : j.content,
          formulaSnapshotSummary:
            j.formulaSnapshotSummary === sj.formulaSnapshotSummary
              ? dj.formulaSnapshotSummary
              : j.formulaSnapshotSummary,
          scentEvolution: j.scentEvolution?.map((pt) => {
            const spt = sj.scentEvolution?.find((x) => x.id === pt.id);
            const dpt = dj.scentEvolution?.find((x) => x.id === pt.id);
            if (!spt || !dpt) return pt;
            return {
              ...pt,
              timeLabel: pt.timeLabel === spt.timeLabel ? dpt.timeLabel : pt.timeLabel,
              impression: pt.impression === spt.impression ? dpt.impression : pt.impression,
            };
          }),
        };
      }),
      macerations: (p.macerations || []).map((m) => {
        const sm = (src.macerations || []).find((x) => x.id === m.id);
        const dm = (dst.macerations || []).find((x) => x.id === m.id);
        if (!sm || !dm) return m;
        return {
          ...m,
          label: m.label === sm.label ? dm.label : m.label,
          notes: m.notes === sm.notes ? dm.notes : m.notes,
        };
      }),
      revisions: (p.revisions || []).map((r) => {
        const sr = (src.revisions || []).find((x) => x.id === r.id);
        const dr = (dst.revisions || []).find((x) => x.id === r.id);
        return {
          ...r,
          title: sr && dr && r.title === sr.title ? dr.title : r.title,
          notes: sr && dr && r.notes === sr.notes ? dr.notes : r.notes,
          components: r.components.map((c) => {
            const srcC = src.components.find((sc) => sc.id === c.id);
            const dstC = dst.components.find((dc) => dc.id === c.id);
            if (!srcC || !dstC) return c;
            return {
              ...c,
              name: c.name === srcC.name ? dstC.name : c.name,
              note: c.note === srcC.note ? dstC.note : c.note,
            };
          }),
        };
      }),
    };
  });

  const ingredients = current.ingredients.map((ing) => {
    const src = ALL_LANGUAGES.map((l) => snapshots[l].ingredients.find((s) => s.id === ing.id)).find(
      (s): s is Ingredient => Boolean(s && ing.name === s.name)
    );
    const dst = dstSnap.ingredients.find((s) => s.id === ing.id);
    if (!src || !dst) return ing;
    const sameTags =
      JSON.stringify(ing.tags || []) === JSON.stringify(src.tags || []);
    return {
      ...ing,
      name: dst.name,
      solventNote: ing.solventNote === src.solventNote ? dst.solventNote : ing.solventNote,
      longevityLabel:
        ing.longevityLabel === src.longevityLabel ? dst.longevityLabel : ing.longevityLabel,
      supplier: ing.supplier === src.supplier ? dst.supplier : ing.supplier,
      storageLocation:
        ing.storageLocation === src.storageLocation ? dst.storageLocation : ing.storageLocation,
      olfactoryNotes:
        ing.olfactoryNotes === src.olfactoryNotes ? dst.olfactoryNotes : ing.olfactoryNotes,
      tags: sameTags ? (dst.tags ? [...dst.tags] : undefined) : ing.tags,
    };
  });

  const estimates = current.estimates.map((est) => {
    const src = ALL_LANGUAGES.map((l) => snapshots[l].estimates.find((s) => s.id === est.id)).find(
      (s): s is ProjectEstimateItem => Boolean(s && est.ingredientName === s.ingredientName)
    );
    const dst = dstSnap.estimates.find((s) => s.id === est.id);
    if (!src || !dst) return est;
    return {
      ...est,
      ingredientName: dst.ingredientName,
      notes: est.notes === src.notes ? dst.notes : est.notes,
    };
  });

  const purchases = current.purchases.map((pur) => {
    const src = ALL_LANGUAGES.map((l) => snapshots[l].purchases.find((s) => s.id === pur.id)).find(
      (s): s is PurchaseRecord => Boolean(s && pur.ingredientName === s.ingredientName)
    );
    const dst = dstSnap.purchases.find((s) => s.id === pur.id);
    if (!src || !dst) return pur;
    return {
      ...pur,
      ingredientName: dst.ingredientName,
      supplier: pur.supplier === src.supplier ? dst.supplier : pur.supplier,
      notes: pur.notes === src.notes ? dst.notes : pur.notes,
    };
  });

  const sales = current.sales.map((sale) => {
    const src = ALL_LANGUAGES.map((l) => snapshots[l].sales.find((s) => s.id === sale.id)).find(
      (s): s is SaleRecord => Boolean(s && sale.fragranceName === s.fragranceName)
    );
    const dst = dstSnap.sales.find((s) => s.id === sale.id);
    if (!src || !dst) return sale;
    return {
      ...sale,
      fragranceName: dst.fragranceName,
      customerOrOrder:
        sale.customerOrOrder === src.customerOrOrder
          ? dst.customerOrOrder
          : sale.customerOrOrder,
      notes: sale.notes === src.notes ? dst.notes : sale.notes,
    };
  });

  const library = (current.library || []).map((item) => {
    const src = ALL_LANGUAGES.map((l) => snapshots[l].library.find((s) => s.id === item.id)).find(
      (s): s is LibraryIngredient => Boolean(s && item.name === s.name)
    );
    const dst = dstSnap.library.find((s) => s.id === item.id);
    if (!src || !dst) return item;
    return {
      ...item,
      name: dst.name,
      blotterLongevity:
        item.blotterLongevity === src.blotterLongevity
          ? dst.blotterLongevity
          : item.blotterLongevity,
      properties: item.properties === src.properties ? dst.properties : item.properties,
      scentDescription:
        item.scentDescription === src.scentDescription ? dst.scentDescription : item.scentDescription,
      notes: item.notes.map((n) => {
        const sn = src.notes.find((x) => x.id === n.id);
        const dn = dst.notes.find((x) => x.id === n.id);
        if (!sn || !dn) return n;
        return {
          ...n,
          text: n.text === sn.text ? dn.text : n.text,
        };
      }),
    };
  });

  return { projects, ingredients, estimates, purchases, sales, library };
}

function writeToLocalStorageFallback(key: string, data: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    clearStorageError();
    return true;
  } catch (err) {
    const info = classifyStorageError(err);
    reportStorageError({
      key,
      kind: info.kind,
      message: info.message,
      backend: 'localstorage',
      timestamp: Date.now(),
    });
    return false;
  }
}

function persistCollection(key: string, data: unknown): void {
  if (!isIndexedDbAvailable()) {
    writeToLocalStorageFallback(key, data);
    return;
  }

  void idbSet(key, data)
    .then(() => {
      clearStorageError();
    })
    .catch((err) => {
      const info = classifyStorageError(err);
      if (info.kind === 'blocked') {
        // Fallback to localStorage only when IndexedDB is unavailable/blocked (e.g. restricted private mode)
        writeToLocalStorageFallback(key, data);
        return;
      }
      reportStorageError({
        key,
        kind: info.kind,
        message: info.message,
        backend: 'indexeddb',
        timestamp: Date.now(),
      });
    });
}

export async function saveAllStudioData(snapshot: StudioDataSnapshot): Promise<boolean> {
  const entries: Record<string, unknown> = {
    [STORAGE_KEYS.projects]: snapshot.projects,
    [STORAGE_KEYS.ingredients]: snapshot.ingredients,
    [STORAGE_KEYS.estimates]: snapshot.estimates,
    [STORAGE_KEYS.purchases]: snapshot.purchases,
    [STORAGE_KEYS.sales]: snapshot.sales,
    [STORAGE_KEYS.library]: snapshot.library,
  };

  if (!isIndexedDbAvailable()) {
    let allOk = true;
    for (const [k, v] of Object.entries(entries)) {
      if (!writeToLocalStorageFallback(k, v)) {
        allOk = false;
      }
    }
    return allOk;
  }

  try {
    await idbSetMany(entries);
    clearLegacyStudioKeysFromLocalStorage();
    clearStorageError();
    return true;
  } catch (err) {
    const info = classifyStorageError(err);
    if (info.kind === 'blocked') {
      let allOk = true;
      for (const [k, v] of Object.entries(entries)) {
        if (!writeToLocalStorageFallback(k, v)) {
          allOk = false;
        }
      }
      return allOk;
    }
    reportStorageError({
      key: 'studio_all',
      kind: info.kind,
      message: info.message,
      backend: 'indexeddb',
      timestamp: Date.now(),
    });
    return false;
  }
}

export function saveProjects(projects: PerfumeProject[]): void {
  persistCollection(STORAGE_KEYS.projects, projects);
}

export function saveIngredients(ingredients: Ingredient[]): void {
  persistCollection(STORAGE_KEYS.ingredients, ingredients);
}

export function saveEstimates(estimates: ProjectEstimateItem[]): void {
  persistCollection(STORAGE_KEYS.estimates, estimates);
}

export function savePurchases(purchases: PurchaseRecord[]): void {
  persistCollection(STORAGE_KEYS.purchases, purchases);
}

export function saveSales(sales: SaleRecord[]): void {
  persistCollection(STORAGE_KEYS.sales, sales);
}

export function saveLibrary(library: LibraryIngredient[]): void {
  persistCollection(STORAGE_KEYS.library, library);
}

export function buildBackupPayload(
  projects: PerfumeProject[],
  ingredients: Ingredient[],
  estimates: ProjectEstimateItem[],
  purchases: PurchaseRecord[],
  sales: SaleRecord[] = [],
  library: LibraryIngredient[] = []
): StudioBackupPayload {
  return {
    type: 'atelier_studio',
    version: 4,
    exportedAt: new Date().toISOString(),
    projects,
    ingredients,
    estimates,
    purchases,
    sales,
    library,
  };
}

export function buildSingleProjectPayload(
  project: PerfumeProject,
  estimates: ProjectEstimateItem[],
  purchases: PurchaseRecord[],
  sales: SaleRecord[] = []
): SingleProjectPayload {
  return {
    type: 'atelier_project',
    version: 1,
    exportedAt: new Date().toISOString(),
    project,
    estimates: estimates.filter((e) => e.projectId === project.id),
    purchases: purchases.filter((p) => p.projectId === project.id),
    sales: sales.filter((s) => s.projectId === project.id),
  };
}

export function parseImportedFile(raw: unknown): ParsedImportFile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  // Single project file ({ type: 'atelier_project', project: { ... } })
  if (obj.type === 'atelier_project' && obj.project && typeof obj.project === 'object') {
    const proj = obj.project as PerfumeProject;
    if (!proj.id || !Array.isArray(proj.components)) return null;
    return {
      kind: 'project',
      data: {
        type: 'atelier_project',
        version: 1,
        exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
        project: proj,
        estimates: Array.isArray(obj.estimates) ? (obj.estimates as ProjectEstimateItem[]) : [],
        purchases: Array.isArray(obj.purchases) ? (obj.purchases as PurchaseRecord[]) : [],
        sales: Array.isArray(obj.sales) ? (obj.sales as SaleRecord[]) : [],
      },
    };
  }

  // Direct PerfumeProject object ({ id, title, components: [...] })
  if (
    typeof obj.id === 'string' &&
    typeof obj.title === 'string' &&
    Array.isArray(obj.components) &&
    obj.olfactoryMap &&
    typeof obj.olfactoryMap === 'object'
  ) {
    const proj = obj as unknown as PerfumeProject;
    return {
      kind: 'project',
      data: {
        type: 'atelier_project',
        version: 1,
        exportedAt: new Date().toISOString(),
        project: proj,
        estimates: [],
        purchases: [],
        sales: [],
      },
    };
  }

  // Full studio file
  if (Array.isArray(obj.projects) && Array.isArray(obj.ingredients)) {
    return {
      kind: 'studio',
      data: {
        type: 'atelier_studio',
        version: typeof obj.version === 'number' ? obj.version : 2,
        exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
        projects: obj.projects as PerfumeProject[],
        ingredients: obj.ingredients as Ingredient[],
        estimates: Array.isArray(obj.estimates) ? (obj.estimates as ProjectEstimateItem[]) : [],
        purchases: Array.isArray(obj.purchases) ? (obj.purchases as PurchaseRecord[]) : [],
        sales: Array.isArray(obj.sales) ? (obj.sales as SaleRecord[]) : [],
        library: Array.isArray(obj.library) ? (obj.library as LibraryIngredient[]) : undefined,
      },
    };
  }

  return null;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function buildProjectWordHtml(
  project: PerfumeProject,
  estimates: ProjectEstimateItem[],
  purchases: PurchaseRecord[],
  lang: AppLanguage = 'ru',
  currency: AppCurrency = 'RUB'
): string {
  const gUnit = lang === 'ru' ? 'г' : 'g';
  const mlUnit = lang === 'ru' ? 'мл' : 'ml';
  const hUnit = tr(lang, { ru: 'ч', en: 'h', it: 'h', es: 'h', de: 'Std' });
  const notSpecified = tr(lang, {
    ru: 'Не указаны',
    en: 'Not specified',
    it: 'Non specificate',
    es: 'No especificadas',
    de: 'Nicht angegeben',
  });
  const summary = calculateFormulaSummary(project.components);
  const projectEstimates = estimates.filter((e) => e.projectId === project.id);

  const componentRows = project.components
    .map((comp) => {
      const pureMass =
        comp.tier === 'solvent'
          ? 0
          : comp.weightGrams * (Math.min(100, Math.max(0, comp.dilutionPercent)) / 100);
      const pctFormula =
        summary.totalWeightGrams > 0 ? (comp.weightGrams / summary.totalWeightGrams) * 100 : 0;
      const pctConc =
        comp.tier !== 'solvent' && summary.pureAromaticGrams > 0
          ? (pureMass / summary.pureAromaticGrams) * 100
          : 0;
      const lineCost = (comp.weightGrams || 0) * (comp.costPerGram || 0);
      return `<tr>
        <td>${escapeHtml(comp.name)}</td>
        <td>${escapeHtml(getNoteTierShort(comp.tier, lang))}</td>
        <td style="text-align:right">${comp.dilutionPercent}%</td>
        <td style="text-align:right">${comp.weightGrams.toFixed(2)} ${gUnit}</td>
        <td style="text-align:right">${formatPercent(pctFormula, 1)}</td>
        <td style="text-align:right">${comp.tier === 'solvent' ? '—' : formatPercent(pctConc, 1)}</td>
        <td style="text-align:right">${escapeHtml(formatCurrencyDecimal(lineCost, lang, currency))}</td>
      </tr>`;
    })
    .join('');

  const renderTierNotes = (title: string, notes: { name: string; percentage: number; description: string }[]) => {
    const items = notes.length
      ? notes
          .map(
            (n) =>
              `<li><b>${escapeHtml(n.name)} (${n.percentage}%)</b>${n.description ? ` — ${escapeHtml(n.description)}` : ''}</li>`
          )
          .join('')
      : `<li>${notSpecified}</li>`;
    return `<p><b>${escapeHtml(title)}:</b></p><ul>${items}</ul>`;
  };

  const journalRows = project.journal.length
    ? project.journal
        .map(
          (j) =>
            `<p><b>${escapeHtml(j.date)} · ${escapeHtml(j.trialLabel)}</b> (${escapeHtml(getJournalVerdictLabel(j.verdict, lang))})<br/>${escapeHtml(j.content)}</p>`
        )
        .join('')
    : `<p>${tr(lang, {
        ru: 'Записей пока нет.',
        en: 'No entries yet.',
        it: 'Nessuna nota ancora.',
        es: 'Aún no hay entradas.',
        de: 'Noch keine Einträge.',
      })}</p>`;

  const estimateRows = projectEstimates
    .map((item) => {
      const matched = purchases.filter(
        (p) =>
          p.estimateItemId === item.id ||
          (p.projectId === project.id && item.ingredientId && p.ingredientId === item.ingredientId)
      );
      const boughtSum = matched.reduce((s, p) => s + p.totalCost, 0);
      const plannedSum = item.requiredQuantity * item.estimatedUnitPrice;
      return `<tr>
        <td>${escapeHtml(item.ingredientName)}</td>
        <td>${escapeHtml(getBudgetCategoryLabel(item.category, lang))}</td>
        <td style="text-align:right">${item.requiredQuantity} ${escapeHtml(formatUnit(item.unit, lang))}</td>
        <td style="text-align:right">${escapeHtml(formatCurrencyRub(plannedSum, lang, currency))}</td>
        <td style="text-align:right">${escapeHtml(formatCurrencyRub(boughtSum, lang, currency))}</td>
      </tr>`;
    })
    .join('');

  const profileList = (
    ['citrus', 'floral', 'woody', 'spicy', 'amber', 'green', 'musk', 'gourmand', 'aquatic', 'leathery'] as const
  )
    .filter((key) => (project.olfactoryMap.profile[key] || 0) > 0)
    .map((key) => `${getOlfactoryFamilyLabel(key, lang)}: ${project.olfactoryMap.profile[key]}/10`)
    .join(' · ');

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(project.code)} — ${escapeHtml(project.title)}</title>
  <style>
    body { font-family: Roboto, Calibri, Arial, sans-serif; color: #252423; line-height: 1.5; }
    h1 { color: #185ABD; font-size: 20pt; margin-bottom: 4pt; }
    h2 { color: #185ABD; font-size: 13pt; border-bottom: 1px solid #D2D0CE; padding-bottom: 3pt; margin-top: 16pt; }
    table { width: 100%; border-collapse: collapse; margin-top: 8pt; font-size: 10pt; }
    th, td { border: 1px solid #D2D0CE; padding: 5pt 7pt; text-align: left; }
    th { background: #F3F2F1; font-weight: bold; }
  </style>
</head>
<body>
  <h1>${escapeHtml(project.code)} · ${escapeHtml(project.title)}</h1>
  <p>${tr(lang, { ru: 'Статус', en: 'Status', it: 'Stato', es: 'Estado', de: 'Status' })}: <b>${escapeHtml(getProjectStatusLabel(project.status, lang))}</b> · ${tr(lang, { ru: 'Концентрация', en: 'Concentration', it: 'Concentrazione', es: 'Concentración', de: 'Konzentration' })}: <b>${escapeHtml(project.targetConcentration)}</b> · ${tr(lang, { ru: 'Флакон', en: 'Bottle', it: 'Flacone', es: 'Frasco', de: 'Flakon' })}: <b>${project.targetBottleMl} ${mlUnit}</b> · ${tr(lang, { ru: 'Дата обновления', en: 'Updated', it: 'Aggiornato', es: 'Actualizado', de: 'Aktualisiert' })}: ${escapeHtml(project.updatedAt)}</p>

  <h2>${tr(lang, { ru: 'Идея и вдохновение', en: 'Idea & Inspiration', it: 'Idea e ispirazione', es: 'Idea e inspiración', de: 'Idee & Inspiration' })}</h2>
  <p>${escapeHtml(project.idea || notSpecified)}</p>
  ${project.inspiration ? `<p><i>${tr(lang, { ru: 'Вдохновение', en: 'Inspiration', it: 'Ispirazione', es: 'Inspiración', de: 'Inspiration' })}: ${escapeHtml(project.inspiration)}</i></p>` : ''}

  <h2>${tr(lang, { ru: 'Формула', en: 'Formula', it: 'Formula', es: 'Fórmula', de: 'Formel' })} (${formatGrams(summary.totalWeightGrams, 2, lang)} · ${tr(lang, { ru: 'конц.', en: 'conc.', it: 'conc.', es: 'conc.', de: 'Konz.' })} ${formatPercent(summary.pureConcentrationPercent, 1)} · ${tr(lang, { ru: 'стоимость', en: 'cost', it: 'costo', es: 'costo', de: 'Kosten' })} ${escapeHtml(formatCurrencyDecimal(summary.totalFormulaCost, lang, currency))})</h2>
  <table>
    <thead>
      <tr>
        <th>${tr(lang, { ru: 'Компонент', en: 'Component', it: 'Componente', es: 'Componente', de: 'Komponente' })}</th>
        <th>${tr(lang, { ru: 'Уровень', en: 'Tier', it: 'Livello', es: 'Nivel', de: 'Ebene' })}</th>
        <th style="text-align:right">${tr(lang, { ru: 'Развед.', en: 'Dilut.', it: 'Diluiz.', es: 'Diluc.', de: 'Verdünn.' })}</th>
        <th style="text-align:right">${tr(lang, { ru: 'Масса', en: 'Mass', it: 'Massa', es: 'Masa', de: 'Masse' })}</th>
        <th style="text-align:right">${tr(lang, { ru: '% формулы', en: '% formula', it: '% formula', es: '% fórmula', de: '% Formel' })}</th>
        <th style="text-align:right">${tr(lang, { ru: '% конц.', en: '% conc.', it: '% conc.', es: '% conc.', de: '% Konz.' })}</th>
        <th style="text-align:right">${tr(lang, { ru: 'Стоим.', en: 'Cost', it: 'Costo', es: 'Costo', de: 'Kosten' })}</th>
      </tr>
    </thead>
    <tbody>${componentRows || `<tr><td colspan="7">${tr(lang, { ru: 'Компоненты не добавлены', en: 'No components added', it: 'Nessun componente aggiunto', es: 'Sin componentes añadidos', de: 'Keine Komponenten hinzugefügt' })}</td></tr>`}</tbody>
  </table>

  <h2>${tr(lang, { ru: 'Ольфакторная карта', en: 'Olfactory Map', it: 'Mappa olfattiva', es: 'Mapa olfativo', de: 'Duftkarte' })}</h2>
  ${renderTierNotes(tr(lang, { ru: 'Верхние ноты', en: 'Top Notes', it: 'Note di Testa', es: 'Notas de Salida', de: 'Kopfnoten' }), project.olfactoryMap.topNotes)}
  ${renderTierNotes(tr(lang, { ru: 'Ноты сердца', en: 'Heart Notes', it: 'Note di Cuore', es: 'Notas de Corazón', de: 'Herznoten' }), project.olfactoryMap.heartNotes)}
  ${renderTierNotes(tr(lang, { ru: 'Базовые ноты', en: 'Base Notes', it: 'Note di Fondo', es: 'Notas de Fondo', de: 'Basisnoten' }), project.olfactoryMap.baseNotes)}
  <p><b>${tr(lang, { ru: 'Стойкость', en: 'Longevity', it: 'Persistenza', es: 'Duración', de: 'Haltbarkeit' })}:</b> ${project.olfactoryMap.longevityHours} ${hUnit} · <b>${tr(lang, { ru: 'Шлейф', en: 'Sillage', it: 'Scia', es: 'Estela', de: 'Sillage' })}:</b> ${escapeHtml(getSillageLabel(project.olfactoryMap.sillageLevel, lang))}</p>
  ${profileList ? `<p><b>${tr(lang, { ru: 'Профиль', en: 'Profile', it: 'Profilo', es: 'Perfil', de: 'Profil' })}:</b> ${escapeHtml(profileList)}</p>` : ''}
  ${project.olfactoryMap.evaporationNotes ? `<p>${escapeHtml(project.olfactoryMap.evaporationNotes)}</p>` : ''}

  <h2>${tr(lang, { ru: 'Записи и пробы', en: 'Trials & Notes', it: 'Prove e note', es: 'Pruebas y notas', de: 'Tests & Notizen' })}</h2>
  ${journalRows}

  <h2>${tr(lang, { ru: 'Смета проекта', en: 'Project Budget', it: 'Preventivo progetto', es: 'Presupuesto del proyecto', de: 'Projektbudget' })}</h2>
  <table>
    <thead>
      <tr>
        <th>${tr(lang, { ru: 'Позиция', en: 'Item', it: 'Voce', es: 'Concepto', de: 'Position' })}</th>
        <th>${tr(lang, { ru: 'Категория', en: 'Category', it: 'Categoria', es: 'Categoría', de: 'Kategorie' })}</th>
        <th style="text-align:right">${tr(lang, { ru: 'Требуется', en: 'Required', it: 'Richiesto', es: 'Requerido', de: 'Benötigt' })}</th>
        <th style="text-align:right">${tr(lang, { ru: 'План', en: 'Planned', it: 'Previsto', es: 'Planificado', de: 'Geplant' })}</th>
        <th style="text-align:right">${tr(lang, { ru: 'Факт', en: 'Actual', it: 'Effettivo', es: 'Real', de: 'Tatsächlich' })}</th>
      </tr>
    </thead>
    <tbody>${estimateRows || `<tr><td colspan="5">${tr(lang, { ru: 'Позиций в смете нет', en: 'No budget items', it: 'Nessuna voce di budget', es: 'Sin partidas presupuestarias', de: 'Keine Budgetpositionen' })}</td></tr>`}</tbody>
  </table>
</body>
</html>`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
