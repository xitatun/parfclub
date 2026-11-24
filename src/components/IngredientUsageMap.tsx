import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Layers,
  Network,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  FAMILY_HEX_MAP,
  getNoteTierLabel,
  getNoteTierShort,
  getOlfactoryFamilyShort,
  OLFACTORY_FAMILIES,
} from '../data/constants';
import { tr } from '../data/i18n';
import {
  getFormulaSourceLabel,
  type StarterFormulaSource,
} from '../data/starterFormulasData';
import type {
  AppLanguage,
  Ingredient,
  LibraryIngredient,
  NoteTier,
  OlfactoryFamilyKey,
} from '../types/perfume';
import { formatPercent } from '../utils/calculations';
import {
  buildIngredientUsageMap,
  matchStudioInventoryKeys,
  type MaterialAnalyticsRecord,
} from '../utils/ingredientAnalytics';
import { UnifiedSelect } from './UnifiedSelect';

interface IngredientUsageMapProps {
  language: AppLanguage;
  studioIngredients: Ingredient[];
  library: LibraryIngredient[];
  onOpenStarterFormula?: (formulaId: string) => void;
  onOpenLibraryItem?: (libraryId: string) => void;
}

type MapSortBy = 'frequency' | 'median_desc' | 'max_desc' | 'leader_desc' | 'name_asc';
type CompanionViewMode = 'frequent' | 'synergy';

const SOURCE_OPTIONS: ('all' | StarterFormulaSource)[] = [
  'all',
  'ParfClub',
  'Fraterworks',
  'TGSC',
  'Jean Carles',
  'Givaudan / IFF',
  'Basenotes / Reddit',
];

export function IngredientUsageMap({
  language,
  studioIngredients,
  library,
  onOpenStarterFormula,
  onOpenLibraryItem,
}: IngredientUsageMapProps) {
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | StarterFormulaSource>('all');
  const [familyFilter, setFamilyFilter] = useState<'all' | OlfactoryFamilyKey>('all');
  const [materialFamilyFilter, setMaterialFamilyFilter] = useState<'all' | OlfactoryFamilyKey>('all');
  const [tierFilter, setTierFilter] = useState<'all' | NoteTier>('all');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState<MapSortBy>('frequency');
  const [companionMode, setCompanionMode] = useState<CompanionViewMode>('frequent');
  const [visibleCount, setVisibleCount] = useState(60);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [historyKeys, setHistoryKeys] = useState<string[]>([]);

  const usageMap = useMemo(
    () =>
      buildIngredientUsageMap({
        source: sourceFilter,
        family: familyFilter,
      }),
    [sourceFilter, familyFilter]
  );

  const { inStockKeys, libraryIdByKey } = useMemo(
    () => matchStudioInventoryKeys(studioIngredients, library),
    [studioIngredients, library]
  );

  const materialNoteCounts = useMemo(() => {
    const counts = new Map<OlfactoryFamilyKey, number>();
    for (const m of usageMap.materials) {
      if (tierFilter !== 'all' && m.dominantTier !== tierFilter) continue;
      if (onlyInStock && !inStockKeys.has(m.key)) continue;
      counts.set(m.materialFamily, (counts.get(m.materialFamily) || 0) + 1);
    }
    return counts;
  }, [usageMap.materials, tierFilter, onlyInStock, inStockKeys]);

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = usageMap.materials.filter((m) => {
      if (materialFamilyFilter !== 'all' && m.materialFamily !== materialFamilyFilter) return false;
      if (tierFilter !== 'all' && m.dominantTier !== tierFilter) return false;
      if (onlyInStock && !inStockKeys.has(m.key)) return false;
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.key.includes(q) ||
        m.variants.some((v) => v.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'median_desc') return b.medianPct - a.medianPct || b.formulaCount - a.formulaCount;
      if (sortBy === 'max_desc') return b.maxPct - a.maxPct || b.formulaCount - a.formulaCount;
      if (sortBy === 'leader_desc') return b.leaderCount - a.leaderCount || b.formulaCount - a.formulaCount;
      if (sortBy === 'name_asc') return a.displayName.localeCompare(b.displayName);
      return b.formulaCount - a.formulaCount || b.medianPct - a.medianPct;
    });

    return sorted;
  }, [usageMap.materials, materialFamilyFilter, tierFilter, onlyInStock, inStockKeys, search, sortBy]);

  useEffect(() => {
    setVisibleCount(60);
  }, [search, sourceFilter, familyFilter, materialFamilyFilter, tierFilter, onlyInStock, sortBy]);

  useEffect(() => {
    if (selectedKey && !usageMap.byKey.has(selectedKey)) {
      setSelectedKey(null);
      setHistoryKeys([]);
    }
  }, [selectedKey, usageMap]);

  useEffect(() => {
    if (!selectedKey) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setSelectedKey(null);
        setHistoryKeys([]);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [selectedKey]);

  const activeMaterial: MaterialAnalyticsRecord | null = useMemo(() => {
    return selectedKey ? usageMap.byKey.get(selectedKey) || null : null;
  }, [usageMap, selectedKey]);

  const activeLibraryId = activeMaterial ? libraryIdByKey.get(activeMaterial.key) : undefined;

  const stockCoveredCount = useMemo(() => {
    let count = 0;
    for (const m of usageMap.materials) {
      if (inStockKeys.has(m.key)) count += 1;
    }
    return count;
  }, [usageMap.materials, inStockKeys]);

  const handleDrillToMaterial = (nextKey: string) => {
    if (!usageMap.byKey.has(nextKey) || nextKey === activeMaterial?.key) return;
    if (activeMaterial) {
      setHistoryKeys((prev) => [...prev.slice(-8), activeMaterial.key]);
    }
    setSelectedKey(nextKey);
  };

  const handleGoBack = () => {
    if (historyKeys.length === 0) return;
    const prevKey = historyKeys[historyKeys.length - 1];
    setHistoryKeys((prev) => prev.slice(0, -1));
    setSelectedKey(prevKey);
  };

  const visibleMaterials = useMemo(
    () => filteredMaterials.slice(0, visibleCount),
    [filteredMaterials, visibleCount]
  );

  const companions = useMemo(() => {
    if (!activeMaterial) return [];
    if (companionMode === 'synergy' && activeMaterial.synergyCompanions.length > 0) {
      return activeMaterial.synergyCompanions;
    }
    return activeMaterial.frequentCompanions;
  }, [activeMaterial, companionMode]);

  const tierTotal = activeMaterial
    ? activeMaterial.tierCounts.top + activeMaterial.tierCounts.heart + activeMaterial.tierCounts.base || 1
    : 1;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E1DFDD] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#181917] flex items-center gap-2.5">
            <Network className="h-6 w-6 text-[var(--theme-accent)] shrink-0" />
            <span>
              {tr(language, {
                ru: 'Карта ингредиентов и дозировок',
                en: 'Ingredients Usage & Dosage Map',
                it: 'Mappa degli Ingredienti e Dosaggi',
                es: 'Mapa de Ingredientes y Dosificación',
                de: 'Rohstoff- & Dosierungskarte',
              })}
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#605E5C]">
            {tr(language, {
              ru: `Статистический разбор всех ${usageMap.totalFormulas} формул и скетчей: встречаемость веществ, типичные рабочие коридоры дозировок, синергия и главные пары.`,
              en: `Statistical analysis across ${usageMap.totalFormulas} formulas & sketches: material frequency, working dosage ranges, synergy lift, and key pairings.`,
              it: `Analisi statistica su ${usageMap.totalFormulas} formule e bozze: frequenza, intervalli di dosaggio e abbinamenti.`,
              es: `Análisis estadístico de ${usageMap.totalFormulas} fórmulas y bocetos: frecuencia, rangos de dosificación y sinergias.`,
              de: `Statistische Auswertung von ${usageMap.totalFormulas} Formeln & Skizzen: Häufigkeit, Dosierbereiche und Synergien.`,
            })}
          </p>
        </div>

        <div className="text-xs text-[#605E5C] tabular-nums">
          {tr(language, {
            ru: `Найдено веществ: ${filteredMaterials.length}`,
            en: `Materials matched: ${filteredMaterials.length}`,
            it: `Materiali: ${filteredMaterials.length}`,
            es: `Materiales: ${filteredMaterials.length}`,
            de: `Rohstoffe: ${filteredMaterials.length}`,
          })}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#E1DFDD] bg-white px-4 py-3">
          <div className="text-[11px] font-medium text-[#605E5C]">
            {tr(language, {
              ru: 'Проанализировано формул',
              en: 'Formulas Analyzed',
              it: 'Formule Analizzate',
              es: 'Fórmulas Analizadas',
              de: 'Analysierte Formeln',
            })}
          </div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#181917]">
            {usageMap.totalFormulas}
          </div>
        </div>

        <div className="rounded-xl border border-[#E1DFDD] bg-white px-4 py-3">
          <div className="text-[11px] font-medium text-[#605E5C]">
            {tr(language, {
              ru: 'Уникальных веществ',
              en: 'Canonical Materials',
              it: 'Materiali Unici',
              es: 'Materiales Únicos',
              de: 'Eindeutige Rohstoffe',
            })}
          </div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#181917]">
            {usageMap.uniqueMaterials}
          </div>
        </div>

        <div className="rounded-xl border border-[#E1DFDD] bg-white px-4 py-3">
          <div className="text-[11px] font-medium text-[#605E5C]">
            {tr(language, {
              ru: 'Медиана нот в формуле',
              en: 'Median Materials / Formula',
              it: 'Mediana Componenti',
              es: 'Mediana Componentes',
              de: 'Median Rohstoffe / Formel',
            })}
          </div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#181917]">
            {Math.round(usageMap.medianComponentsPerFormula)}
          </div>
        </div>

        <div className="rounded-xl border border-[#E1DFDD] bg-white px-4 py-3">
          <div className="text-[11px] font-medium text-[#605E5C]">
            {tr(language, {
              ru: 'Из вашего склада в карте',
              en: 'Your Stock Mapped',
              it: 'Nel tuo magazzino',
              es: 'De tu stock en el mapa',
              de: 'Aus deinem Lager',
            })}
          </div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--theme-accent)]">
            {stockCoveredCount}
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E1DFDD] bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#605E5C]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr(language, {
                ru: 'Поиск вещества (Hedione, Bergamot, Ambroxan, Ванилин...)',
                en: 'Search material (Hedione, Bergamot, Ambroxan, Vanillin...)',
                it: 'Cerca materiale...',
                es: 'Buscar material...',
                de: 'Rohstoff suchen...',
              })}
              className="w-full rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] py-1.5 pl-9 pr-3 text-xs text-[#181917] placeholder:text-[#8A8886] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
            />
          </div>

          <UnifiedSelect
            value={familyFilter}
            onChange={(e) => setFamilyFilter(e.target.value as 'all' | OlfactoryFamilyKey)}
            className="rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-2.5 py-1.5 text-xs font-medium text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
          >
            <option value="all">
              {tr(language, {
                ru: 'Все семейства формул',
                en: 'All formula families',
                it: 'Tutte le famiglie',
                es: 'Todas las familias',
                de: 'Alle Duftfamilien',
              })}
            </option>
            {OLFACTORY_FAMILIES.map((fam) => (
              <option key={fam.key} value={fam.key}>
                {getOlfactoryFamilyShort(fam.key, language)}
              </option>
            ))}
          </UnifiedSelect>

          <UnifiedSelect
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value as 'all' | NoteTier)}
            className="rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-2.5 py-1.5 text-xs font-medium text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
          >
            <option value="all">
              {tr(language, {
                ru: 'Все ярусы нот',
                en: 'All tiers',
                it: 'Tutti i livelli',
                es: 'Todas las notas',
                de: 'Alle Ebenen',
              })}
            </option>
            {(['top', 'heart', 'base'] as NoteTier[]).map((t) => (
              <option key={t} value={t}>
                {getNoteTierLabel(t, language)}
              </option>
            ))}
          </UnifiedSelect>

          <UnifiedSelect
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as MapSortBy)}
            className="rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-2.5 py-1.5 text-xs font-medium text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
          >
            <option value="frequency">
              {tr(language, {
                ru: 'Чаще используется ↓',
                en: 'Most frequent ↓',
                it: 'Più frequenti ↓',
                es: 'Más frecuentes ↓',
                de: 'Häufigste ↓',
              })}
            </option>
            <option value="median_desc">
              {tr(language, {
                ru: 'Выше медианная доза ↓',
                en: 'Highest median dosage ↓',
                it: 'Dosaggio mediano ↓',
                es: 'Mayor dosis mediana ↓',
                de: 'Höchste Mediandosis ↓',
              })}
            </option>
            <option value="max_desc">
              {tr(language, {
                ru: 'Выше максимальная доза ↓',
                en: 'Highest peak dosage ↓',
                it: 'Dosaggio massimo ↓',
                es: 'Mayor dosis máxima ↓',
                de: 'Höchste Maximaldosis ↓',
              })}
            </option>
            <option value="leader_desc">
              {tr(language, {
                ru: 'Чаще главный компонент ↓',
                en: 'Most often #1 lead ↓',
                it: 'Più spesso #1 ↓',
                es: 'Más veces #1 ↓',
                de: 'Am häufigsten #1 ↓',
              })}
            </option>
            <option value="name_asc">
              {tr(language, {
                ru: 'По алфавиту A–Z',
                en: 'Name A–Z',
                it: 'Nome A–Z',
                es: 'Nombre A–Z',
                de: 'Name A–Z',
              })}
            </option>
          </UnifiedSelect>

          <label className="inline-flex items-center gap-2 rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-2.5 py-1.5 text-xs font-medium text-[#181917] cursor-pointer hover:bg-white">
            <input
              type="checkbox"
              checked={onlyInStock}
              onChange={(e) => setOnlyInStock(e.target.checked)}
              className="rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
            />
            <span>
              {tr(language, {
                ru: 'Только мои на складе',
                en: 'In my stock only',
                it: 'Solo in magazzino',
                es: 'Solo en mi stock',
                de: 'Nur mein Lager',
              })}
            </span>
          </label>
        </div>

        {/* Material Note / Olfactory Group Filter Row (Цветы, Дерево, Зелень...) */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#EDEBE9] pt-2.5">
          <span className="text-[11px] font-medium text-[#605E5C] mr-1">
            {tr(language, {
              ru: 'Ноты (тип):',
              en: 'Note type:',
              it: 'Note:',
              es: 'Notas:',
              de: 'Duftnote:',
            })}
          </span>
          <button
            type="button"
            onClick={() => setMaterialFamilyFilter('all')}
            className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap transition-colors ${
              materialFamilyFilter === 'all'
                ? 'bg-[var(--theme-accent)] text-white'
                : 'bg-[#FAF9F8] text-[#4B4E49] hover:bg-[#EDEBE9]'
            }`}
          >
            {tr(language, {
              ru: 'Все ноты',
              en: 'All notes',
              it: 'Tutte',
              es: 'Todas',
              de: 'Alle',
            })}
          </button>
          {OLFACTORY_FAMILIES.map((fam) => {
            const cnt = materialNoteCounts.get(fam.key) || 0;
            const active = materialFamilyFilter === fam.key;
            return (
              <button
                key={fam.key}
                type="button"
                onClick={() => setMaterialFamilyFilter(fam.key)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[var(--theme-accent)] text-white'
                    : 'bg-[#FAF9F8] text-[#323130] hover:bg-[#EDEBE9]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: active ? '#FFFFFF' : FAMILY_HEX_MAP[fam.key],
                  }}
                />
                <span>{getOlfactoryFamilyShort(fam.key, language)}</span>
                <span
                  className={`font-mono text-[10.5px] tabular-nums ${
                    active ? 'text-white/85' : 'text-[#797775]'
                  }`}
                >
                  {cnt}
                </span>
              </button>
            );
          })}
        </div>

        {/* Source filter row */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#EDEBE9] pt-2.5">
          <span className="text-[11px] font-medium text-[#605E5C] mr-1">
            {tr(language, {
              ru: 'Срез по базе:',
              en: 'Dataset:',
              it: 'Fonte:',
              es: 'Base:',
              de: 'Datenbasis:',
            })}
          </span>
          {SOURCE_OPTIONS.map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSourceFilter(src)}
              className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                sourceFilter === src
                  ? 'bg-[var(--theme-accent)] text-white'
                  : 'bg-[#FAF9F8] text-[#4B4E49] hover:bg-[#EDEBE9]'
              }`}
            >
              {src === 'all'
                ? tr(language, {
                    ru: 'Все 978 формул',
                    en: 'All formulas',
                    it: 'Tutte',
                    es: 'Todas',
                    de: 'Alle Formeln',
                  })
                : getFormulaSourceLabel(src, language)}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail Workspace */}
      {filteredMaterials.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D2D0CE] bg-white px-6 py-12 text-center space-y-2">
          <Network className="mx-auto h-7 w-7 text-[#8A8886]" />
          <div className="text-sm font-semibold text-[#181917]">
            {tr(language, {
              ru: 'По выбранным фильтрам веществ не найдено',
              en: 'No materials match your filters',
              it: 'Nessun materiale trovato',
              es: 'Sin materiales coincidentes',
              de: 'Keine Rohstoffe gefunden',
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSourceFilter('all');
              setFamilyFilter('all');
              setMaterialFamilyFilter('all');
              setTierFilter('all');
              setOnlyInStock(false);
            }}
            className="mt-2 rounded-lg border border-[#D2D0CE] bg-white px-3.5 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
          >
            {tr(language, {
              ru: 'Сбросить фильтры',
              en: 'Reset filters',
              it: 'Reimposta filtri',
              es: 'Restablecer filtros',
              de: 'Filter zurücksetzen',
            })}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Full-Width Ranked Directory */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {visibleMaterials.map((m, idx) => {
              const isInStock = inStockKeys.has(m.key);
              const barWidth = Math.min(100, Math.max(4, m.formulaSharePct));

              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    setHistoryKeys([]);
                    setSelectedKey(m.key);
                  }}
                  className="group w-full rounded-xl border border-[#E1DFDD] bg-white px-4 py-3.5 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8]/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[#797775] w-7 shrink-0">
                        #{idx + 1}
                      </span>
                      <span className="truncate text-sm font-semibold text-[#181917] group-hover:text-[var(--theme-accent)] transition-colors">
                        {m.displayName}
                      </span>
                      {isInStock && (
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-[#15803D] shrink-0"
                          aria-label={tr(language, {
                            ru: 'Есть у вас на складе',
                            en: 'In your stock',
                            it: 'In magazzino',
                            es: 'En tu stock',
                            de: 'Auf Lager',
                          })}
                        />
                      )}
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-[var(--theme-accent)] shrink-0">
                      {m.formulaCount}{' '}
                      <span className="text-[11px] font-normal text-[#605E5C]">
                        ({m.formulaSharePct.toFixed(0)}%)
                      </span>
                    </span>
                  </div>

                  {/* Frequency bar */}
                  <div className="mt-2 ml-9 h-1.5 w-auto overflow-hidden rounded-full bg-[#EDEBE9]">
                    <div
                      className="h-full bg-[var(--theme-accent)] transition-all"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>

                  <div className="mt-2 ml-9 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#605E5C]">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: FAMILY_HEX_MAP[m.materialFamily] }}
                      />
                      <span>{getOlfactoryFamilyShort(m.materialFamily, language)}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{getNoteTierShort(m.dominantTier, language)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {tr(language, { ru: 'мед.', en: 'med.', it: 'med.', es: 'med.', de: 'Med.' })}{' '}
                      <strong className="text-[#181917]">{formatPercent(m.medianPct)}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatPercent(m.p25Pct)}–{formatPercent(m.p75Pct)}
                    </span>
                    {m.leaderCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#92400E] font-medium">
                          №1 × {m.leaderCount}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {filteredMaterials.length > visibleCount && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E1DFDD] bg-white px-4 py-3 text-xs">
              <span className="text-[#605E5C] font-mono tabular-nums">
                {visibleMaterials.length} / {filteredMaterials.length}
              </span>
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 60)}
                className="rounded-lg border border-[#D2D0CE] bg-white px-3 py-1.5 font-semibold text-[#181917] hover:bg-[#F3F2F1]"
              >
                {tr(language, {
                  ru: 'Показать ещё 60',
                  en: 'Show 60 more',
                  it: 'Mostra altri 60',
                  es: 'Mostrar 60 más',
                  de: '60 weitere zeigen',
                })}
              </button>
            </div>
          )}

          {/* Full-Screen Detailed Ingredient Map Overlay (opens only on click) */}
          {activeMaterial && (
            <div
              className="fixed inset-0 z-[60] flex flex-col bg-[#FAF9F8]"
              role="dialog"
              aria-modal="true"
              aria-label={activeMaterial.displayName}
            >
              {/* Sticky Top Bar */}
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#E1DFDD] bg-white px-4 sm:px-8 py-3">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedKey(null);
                      setHistoryKeys([]);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-3 py-1.5 text-xs font-medium text-[#181917] hover:bg-white whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>
                      {tr(language, {
                        ru: 'Назад к карте',
                        en: 'Back to Map',
                        it: 'Torna alla Mappa',
                        es: 'Volver al Mapa',
                        de: 'Zurück zur Karte',
                      })}
                    </span>
                  </button>

                  {historyKeys.length > 0 && (
                    <button
                      type="button"
                      onClick={handleGoBack}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#FAF9F8] whitespace-nowrap shrink-0"
                    >
                      <ArrowLeft className="h-3 w-3" />
                      <span>
                        {usageMap.byKey.get(historyKeys[historyKeys.length - 1])?.displayName || ''}
                      </span>
                    </button>
                  )}

                  <div className="min-w-0 hidden sm:block ml-1">
                    <div className="truncate text-sm font-semibold text-[#181917]">
                      {activeMaterial.displayName}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeLibraryId && onOpenLibraryItem && (
                    <button
                      type="button"
                      onClick={() => onOpenLibraryItem(activeLibraryId)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-3 py-1.5 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:bg-white whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                      <span>
                        {tr(language, {
                          ru: 'Открыть паспорт',
                          en: 'Open Passport',
                          it: 'Apri Passaporto',
                          es: 'Abrir Ficha',
                          de: 'Steckbrief öffnen',
                        })}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedKey(null);
                      setHistoryKeys([]);
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E1DFDD] bg-white text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917] shrink-0"
                    aria-label={tr(language, {
                      ru: 'Закрыть',
                      en: 'Close',
                      it: 'Chiudi',
                      es: 'Cerrar',
                      de: 'Schließen',
                    })}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Full-Screen Map Body */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
                <div className="mx-auto max-w-5xl rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-5">
                  {/* Inspector Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EDEBE9] pb-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-2xl font-bold text-[#181917]">
                          {activeMaterial.displayName}
                        </h2>
                      <span className="inline-flex items-center gap-1.5 rounded border border-[#E1DFDD] bg-[#FAF9F8] px-2 py-0.5 text-[11px] font-medium text-[#323130]">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: FAMILY_HEX_MAP[activeMaterial.materialFamily] }}
                        />
                        <span>{getOlfactoryFamilyShort(activeMaterial.materialFamily, language)}</span>
                      </span>
                      {inStockKeys.has(activeMaterial.key) && (
                        <span className="inline-flex items-center gap-1 rounded bg-[#F0FDF4] border border-[#BBF7D0] px-2 py-0.5 text-[11px] font-semibold text-[#166534]">
                          <CheckCircle2 className="h-3 w-3" />
                          {tr(language, {
                            ru: 'На складе',
                            en: 'In stock',
                            it: 'In magazzino',
                            es: 'En stock',
                            de: 'Auf Lager',
                          })}
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#605E5C]">
                      <span>
                        {tr(language, {
                          ru: `Встречается в ${activeMaterial.formulaCount} из ${usageMap.totalFormulas} формул (${activeMaterial.formulaSharePct.toFixed(1)}%)`,
                          en: `Used in ${activeMaterial.formulaCount} of ${usageMap.totalFormulas} formulas (${activeMaterial.formulaSharePct.toFixed(1)}%)`,
                          it: `Presente in ${activeMaterial.formulaCount} su ${usageMap.totalFormulas} formule`,
                          es: `Presente en ${activeMaterial.formulaCount} de ${usageMap.totalFormulas} fórmulas`,
                          de: `In ${activeMaterial.formulaCount} von ${usageMap.totalFormulas} Formeln`,
                        })}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {tr(language, {
                          ru: `Основа (№1): ${activeMaterial.leaderCount} раз`,
                          en: `#1 lead: ${activeMaterial.leaderCount}x`,
                          it: `Leader #1: ${activeMaterial.leaderCount}x`,
                          es: `Líder #1: ${activeMaterial.leaderCount}x`,
                          de: `#1 Hauptstoff: ${activeMaterial.leaderCount}x`,
                        })}
                      </span>
                    </div>
                  </div>

                  {activeLibraryId && onOpenLibraryItem && (
                    <button
                      type="button"
                      onClick={() => onOpenLibraryItem(activeLibraryId)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-3 py-1.5 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:bg-white shrink-0"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                      <span>
                        {tr(language, {
                          ru: 'Открыть паспорт',
                          en: 'Open Passport',
                          it: 'Apri Passaporto',
                          es: 'Abrir Ficha',
                          de: 'Steckbrief öffnen',
                        })}
                      </span>
                    </button>
                  )}
                </div>

                {/* Dosage Range Stats + Histogram */}
                <div className="rounded-xl border border-[#EDEBE9] bg-[#FAF9F8] p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#181917] flex items-center gap-1.5">
                      <BarChart3 className="h-4 w-4 text-[var(--theme-accent)]" />
                      <span>
                        {tr(language, {
                          ru: 'Карта дозировок (% в концентрате)',
                          en: 'Dosage Map (% in Concentrate)',
                          it: 'Mappa dei Dosaggi (% nel concentrato)',
                          es: 'Mapa de Dosificación (% en concentrado)',
                          de: 'Dosierungskarte (% im Konzentrat)',
                        })}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-[#605E5C]">
                      {tr(language, {
                        ru: `С поправкой на разведение (чистое в-во): ~${formatPercent(activeMaterial.pureMedianPct)}`,
                        en: `Pure-active median: ~${formatPercent(activeMaterial.pureMedianPct)}`,
                        it: `Mediana puro: ~${formatPercent(activeMaterial.pureMedianPct)}`,
                        es: `Mediana puro: ~${formatPercent(activeMaterial.pureMedianPct)}`,
                        de: `Reinanteil-Median: ~${formatPercent(activeMaterial.pureMedianPct)}`,
                      })}
                    </span>
                  </div>

                  {/* 5-Point Dosage Strip */}
                  <div className="grid grid-cols-5 gap-2">
                    {[
                      {
                        label: tr(language, { ru: 'Мин.', en: 'Min', it: 'Min', es: 'Mín', de: 'Min' }),
                        value: activeMaterial.minPct,
                        highlight: false,
                      },
                      {
                        label: tr(language, { ru: '25% (лёгк.)', en: '25% (subtle)', it: '25%', es: '25%', de: '25%' }),
                        value: activeMaterial.p25Pct,
                        highlight: false,
                      },
                      {
                        label: tr(language, { ru: 'Медиана', en: 'Median', it: 'Mediana', es: 'Mediana', de: 'Median' }),
                        value: activeMaterial.medianPct,
                        highlight: true,
                      },
                      {
                        label: tr(language, { ru: '75% (каркас)', en: '75% (core)', it: '75%', es: '75%', de: '75%' }),
                        value: activeMaterial.p75Pct,
                        highlight: false,
                      },
                      {
                        label: tr(language, { ru: 'Макс.', en: 'Max', it: 'Max', es: 'Máx', de: 'Max' }),
                        value: activeMaterial.maxPct,
                        highlight: false,
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className={`rounded-lg border px-2.5 py-2 text-center ${
                          stat.highlight
                            ? 'border-[var(--theme-accent)] bg-white shadow-xs'
                            : 'border-[#E1DFDD] bg-white'
                        }`}
                      >
                        <div className="text-[10.5px] text-[#605E5C]">{stat.label}</div>
                        <div
                          className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${
                            stat.highlight ? 'text-[var(--theme-accent)]' : 'text-[#181917]'
                          }`}
                        >
                          {formatPercent(stat.value)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Histogram */}
                  <div className="h-44 w-full rounded-lg border border-[#E1DFDD] bg-white p-2.5">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={activeMaterial.dosageHistogram}
                        margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#605E5C' }}
                          axisLine={{ stroke: '#E1DFDD' }}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#605E5C' }}
                          axisLine={false}
                          tickLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip
                          formatter={(value) => [
                            `${value} ${tr(language, {
                              ru: 'форм.',
                              en: 'formulas',
                              it: 'form.',
                              es: 'fórm.',
                              de: 'Formeln',
                            })}`,
                            tr(language, {
                              ru: 'Частота',
                              en: 'Frequency',
                              it: 'Frequenza',
                              es: 'Frecuencia',
                              de: 'Häufigkeit',
                            }),
                          ]}
                          contentStyle={{
                            fontSize: '12px',
                            borderRadius: '8px',
                            border: '1px solid #E1DFDD',
                          }}
                        />
                        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                          {activeMaterial.dosageHistogram.map((bucket, idx) => (
                            <Cell
                              key={bucket.label}
                              fill={
                                bucket.count ===
                                Math.max(...activeMaterial.dosageHistogram.map((b) => b.count))
                                  ? 'var(--theme-accent)'
                                  : idx % 2 === 0
                                    ? '#94A3B8'
                                    : '#CBD5E1'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Where it's used: Olfactory Families & Pyramid Tiers */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 space-y-2.5">
                    <div className="text-xs font-semibold text-[#181917] flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                      <span>
                        {tr(language, {
                          ru: 'В каких направлениях чаще встречается',
                          en: 'Most Common Formula Families',
                          it: 'Famiglie più frequenti',
                          es: 'Familias más frecuentes',
                          de: 'Häufigste Duftfamilien',
                        })}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {activeMaterial.familyCounts.slice(0, 5).map((fc) => (
                        <div key={fc.family} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[11.5px]">
                            <span className="inline-flex items-center gap-1.5 font-medium text-[#181917]">
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: FAMILY_HEX_MAP[fc.family] }}
                              />
                              <span>{getOlfactoryFamilyShort(fc.family, language)}</span>
                            </span>
                            <span className="font-mono text-[11px] tabular-nums text-[#605E5C]">
                              {fc.count} ({fc.percent}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E1DFDD]">
                            <div
                              className="h-full"
                              style={{
                                width: `${fc.percent}%`,
                                backgroundColor: FAMILY_HEX_MAP[fc.family],
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 space-y-3">
                    <div className="text-xs font-semibold text-[#181917] flex items-center gap-1.5">
                      <Activity className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                      <span>
                        {tr(language, {
                          ru: 'Положение в пирамиде и базы',
                          en: 'Pyramid Tier & Sources',
                          it: 'Posizione in piramide e fonti',
                          es: 'Nivel en pirámide y fuentes',
                          de: 'Pyramidenposition & Quellen',
                        })}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {(
                        [
                          ['top', '#EAB308'],
                          ['heart', '#EC4899'],
                          ['base', '#8B5CF6'],
                        ] as const
                      ).map(([tierKey, color]) => {
                        const cnt = activeMaterial.tierCounts[tierKey];
                        const pct = Math.round((cnt / tierTotal) * 100);
                        return (
                          <div key={tierKey} className="flex items-center gap-2 text-[11.5px]">
                            <span className="w-16 text-[#4B4E49] shrink-0">
                              {getNoteTierShort(tierKey, language)}
                            </span>
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E1DFDD]">
                              <div
                                className="h-full"
                                style={{ width: `${pct}%`, backgroundColor: color }}
                              />
                            </div>
                            <span className="w-14 text-right font-mono text-[11px] tabular-nums text-[#605E5C]">
                              {pct}% ({cnt})
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="border-t border-[#E1DFDD] pt-2 flex flex-wrap gap-1.5">
                      {activeMaterial.sourceCounts.map((sc) => (
                        <span
                          key={sc.source}
                          className="rounded border border-[#E1DFDD] bg-white px-2 py-0.5 text-[11px] text-[#323130]"
                        >
                          {getFormulaSourceLabel(sc.source, language)}:{' '}
                          <strong className="font-mono">{sc.count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Co-Occurring Companion Network */}
                <div className="border-t border-[#EDEBE9] pt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[var(--theme-accent)]" />
                      <h3 className="text-sm font-semibold text-[#181917]">
                        {tr(language, {
                          ru: 'С какими ингредиентами сочетается (нажмите для перехода)',
                          en: 'Co-Occurring Materials (click to explore)',
                          it: 'Ingredienti abbinati più spesso',
                          es: 'Ingredientes más combinados',
                          de: 'Häufig kombinierte Rohstoffe',
                        })}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 rounded-lg bg-[#F3F2F1] p-0.5">
                      <button
                        type="button"
                        onClick={() => setCompanionMode('frequent')}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          companionMode === 'frequent'
                            ? 'bg-white text-[#181917] shadow-xs'
                            : 'text-[#605E5C] hover:text-[#181917]'
                        }`}
                      >
                        {tr(language, {
                          ru: 'Частые спутники',
                          en: 'Most Frequent',
                          it: 'Più frequenti',
                          es: 'Más frecuentes',
                          de: 'Am häufigsten',
                        })}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompanionMode('synergy')}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          companionMode === 'synergy'
                            ? 'bg-white text-[#181917] shadow-xs'
                            : 'text-[#605E5C] hover:text-[#181917]'
                        }`}
                      >
                        {tr(language, {
                          ru: 'Характерные связки (Lift)',
                          en: 'Signature Synergy (Lift)',
                          it: 'Sinergia (Lift)',
                          es: 'Sinergia (Lift)',
                          de: 'Synergie (Lift)',
                        })}
                      </button>
                    </div>
                  </div>

                  {companions.length === 0 ? (
                    <p className="text-xs text-[#605E5C]">
                      {tr(language, {
                        ru: 'Недостаточно совместных формул для расчёта связей.',
                        en: 'Not enough shared formulas to compute companions.',
                        it: 'Dati insufficienti.',
                        es: 'Datos insuficientes.',
                        de: 'Nicht genügend Daten.',
                      })}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {companions.slice(0, 10).map((co) => {
                        const partnerInStock = inStockKeys.has(co.key);
                        return (
                          <button
                            key={co.key}
                            type="button"
                            onClick={() => handleDrillToMaterial(co.key)}
                            className="group flex items-center justify-between gap-2.5 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-2 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-white"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                {partnerInStock && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#107C10] shrink-0" />
                                )}
                                <span className="truncate text-xs font-semibold text-[#181917] group-hover:text-[var(--theme-accent)]">
                                  {co.displayName}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[11px] text-[#605E5C] tabular-nums">
                                {co.jointCount}{' '}
                                {tr(language, {
                                  ru: 'совм.',
                                  en: 'shared',
                                  it: 'com.',
                                  es: 'com.',
                                  de: 'gem.',
                                })}{' '}
                                ({co.coOccurrencePct.toFixed(0)}%)
                                {companionMode === 'synergy' && (
                                  <span className="ml-1.5 font-semibold text-[var(--theme-accent)]">
                                    ×{co.lift.toFixed(1)}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="font-mono text-[11px] font-bold tabular-nums text-[#181917]">
                                ~{formatPercent(co.partnerMedianPct)}
                              </div>
                              <div className="text-[10px] text-[#797775]">
                                {tr(language, {
                                  ru: 'доза партн.',
                                  en: 'partner med.',
                                  it: 'dose part.',
                                  es: 'dosis acomp.',
                                  de: 'Partner-Dos.',
                                })}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Top Formulas Examples */}
                <div className="border-t border-[#EDEBE9] pt-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FlaskConical className="h-4 w-4 text-[var(--theme-accent)]" />
                      <h3 className="text-sm font-semibold text-[#181917]">
                        {tr(language, {
                          ru: 'Формулы с максимальной долей',
                          en: 'Formulas With Highest Dosage',
                          it: 'Formule con dosaggio più alto',
                          es: 'Fórmulas con mayor dosis',
                          de: 'Formeln mit höchster Dosierung',
                        })}
                      </h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    {activeMaterial.topFormulas.slice(0, 6).map((ex) => (
                      <button
                        key={ex.formulaId}
                        type="button"
                        onClick={() => onOpenStarterFormula?.(ex.formulaId)}
                        disabled={!onOpenStarterFormula}
                        className="group flex items-center justify-between gap-3 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-2 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-white"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-[#181917] group-hover:text-[var(--theme-accent)]">
                            {ex.title[language]}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#605E5C] truncate">
                            {getFormulaSourceLabel(ex.source, language)} ·{' '}
                            {getOlfactoryFamilyShort(ex.family, language)} · {ex.componentName}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${
                              ex.rankInFormula === 1
                                ? 'bg-[#FEF3C7] text-[#92400E]'
                                : 'bg-[#EDEBE9] text-[#4B4E49]'
                            }`}
                          >
                            №{ex.rankInFormula}/{ex.totalComponents}
                          </span>
                          <span className="font-mono text-xs font-bold tabular-nums text-[var(--theme-accent)]">
                            {formatPercent(ex.sharePercent)}
                          </span>
                          {onOpenStarterFormula && (
                            <ArrowUpRight className="h-3.5 w-3.5 text-[#797775] group-hover:text-[var(--theme-accent)]" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
