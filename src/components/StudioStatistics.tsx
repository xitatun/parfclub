import {
  ArrowRight,
  BarChart3,
  Clock,
  FlaskConical,
  PackageCheck,
  Search,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  getIngredientStatusLabel,
  getJournalVerdictLabel,
  getNoteTierShort,
  getOlfactoryFamilyLabel,
  getProjectStatusLabel,
  OLFACTORY_FAMILIES,
} from '../data/constants';
import { tr } from '../data/i18n';
import type {
  AppCurrency,
  AppLanguage,
  Ingredient,
  JournalVerdict,
  NoteTier,
  OlfactoryFamilyKey,
  PerfumeProject,
  ProjectEstimateItem,
  ProjectStatus,
  ProjectTab,
  PurchaseRecord,
} from '../types/perfume';
import {
  calculateFormulaSummary,
  formatCurrencyRub,
  formatGrams,
  formatPercent,
  getIngredientUnitPriceForUnit,
  getMacerationStatus,
  resolveEstimateLinkedIngredient,
} from '../utils/calculations';
import { todayIsoDate } from '../utils/storage';

interface StudioStatisticsProps {
  projects: PerfumeProject[];
  ingredients: Ingredient[];
  estimates: ProjectEstimateItem[];
  purchases: PurchaseRecord[];
  language: AppLanguage;
  currency: AppCurrency;
  showDescription?: boolean;
  onOpenProject: (projectId: string, tab?: ProjectTab) => void;
  onOpenIngredients: () => void;
  onOpenBudget: () => void;
  onOpenProjectsOverview: () => void;
}

type StatsSubTab = 'overview' | 'materials' | 'workflow';
type UsageFilter = 'all' | 'aromatics' | 'top' | 'heart' | 'base';
type UsageSort = 'projects' | 'weight';

interface IngredientUsageEntry {
  key: string;
  name: string;
  tier: NoteTier;
  family: OlfactoryFamilyKey;
  ingredient?: Ingredient;
  projectsCount: number;
  occurrences: number;
  totalWeightGrams: number;
  totalPureGrams: number;
  projectsList: { id: string; code: string; title: string }[];
}

interface ProjectOperationalRow {
  id: string;
  code: string;
  title: string;
  status: ProjectStatus;
  componentsCount: number;
  formulaCost: number;
  plannedBudget: number;
  actualSpent: number;
  trialsCount: number;
  activeMacerations: number;
}

const PROJECT_STATUS_ORDER: ProjectStatus[] = [
  'formulating',
  'macerating',
  'completed',
  'idea',
  'archived',
];

const VERDICT_ORDER: JournalVerdict[] = [
  'approved',
  'promising',
  'needs_work',
  'rejected',
];

export function StudioStatistics({
  projects,
  ingredients,
  estimates,
  purchases,
  language,
  currency,
  showDescription = true,
  onOpenProject,
  onOpenIngredients,
  onOpenBudget,
  onOpenProjectsOverview,
}: StudioStatisticsProps) {
  const [subTab, setSubTab] = useState<StatsSubTab>('overview');
  const [usageFilter, setUsageFilter] = useState<UsageFilter>('all');
  const [usageSort, setUsageSort] = useState<UsageSort>('projects');
  const [usageQuery, setUsageQuery] = useState('');
  const [showAllIngredients, setShowAllIngredients] = useState(false);
  const [showUnusedStock, setShowUnusedStock] = useState(false);

  const todayIso = todayIsoDate();

  const analytics = useMemo(() => {
    const getEffectiveEstimateUnitPrice = (item: ProjectEstimateItem): number => {
      if (item.estimatedUnitPrice > 0) return item.estimatedUnitPrice;
      const linked = resolveEstimateLinkedIngredient(item, ingredients);
      if (linked && linked.quantityGrams > 0 && linked.priceTotal > 0) {
        return Number(getIngredientUnitPriceForUnit(linked, item.unit).toFixed(2));
      }
      return 0;
    };

    const usageMap = new Map<
      string,
      IngredientUsageEntry & { projectIds: Set<string> }
    >();

    const statusCounts: Record<ProjectStatus, number> = {
      idea: 0,
      formulating: 0,
      macerating: 0,
      completed: 0,
      archived: 0,
    };

    const verdictCounts: Record<JournalVerdict, number> = {
      promising: 0,
      needs_work: 0,
      approved: 0,
      rejected: 0,
    };

    const familyStats: Record<
      OlfactoryFamilyKey,
      { count: number; pureGrams: number }
    > = {
      citrus: { count: 0, pureGrams: 0 },
      floral: { count: 0, pureGrams: 0 },
      woody: { count: 0, pureGrams: 0 },
      spicy: { count: 0, pureGrams: 0 },
      amber: { count: 0, pureGrams: 0 },
      green: { count: 0, pureGrams: 0 },
      musk: { count: 0, pureGrams: 0 },
      gourmand: { count: 0, pureGrams: 0 },
      aquatic: { count: 0, pureGrams: 0 },
      leathery: { count: 0, pureGrams: 0 },
    };

    const projectPlannedMap = new Map<string, number>();
    let plannedBudget = 0;
    for (const est of estimates) {
      const sum = est.requiredQuantity * getEffectiveEstimateUnitPrice(est);
      plannedBudget += sum;
      projectPlannedMap.set(est.projectId, (projectPlannedMap.get(est.projectId) || 0) + sum);
    }

    const projectActualMap = new Map<string, number>();
    let actualSpent = 0;
    for (const pur of purchases) {
      actualSpent += pur.totalCost;
      if (pur.projectId) {
        projectActualMap.set(
          pur.projectId,
          (projectActualMap.get(pur.projectId) || 0) + pur.totalCost
        );
      }
    }

    const tierPureGrams = { top: 0, heart: 0, base: 0 };
    let totalFormulaLines = 0;
    let totalPureGramsAll = 0;
    let totalFormulaWeightAll = 0;
    let totalFormulaCostAll = 0;
    let totalJournalEntries = 0;
    let totalMacerations = 0;
    let activeMacerations = 0;
    let completedMacerations = 0;
    let unacknowledgedMacerations = 0;

    const usedIngredientIds = new Set<string>();
    const usedIngredientNames = new Set<string>();
    const projectRows: ProjectOperationalRow[] = [];

    for (const proj of projects) {
      statusCounts[proj.status] = (statusCounts[proj.status] || 0) + 1;

      const summary = calculateFormulaSummary(proj.components);
      totalFormulaWeightAll += summary.totalWeightGrams;
      totalFormulaCostAll += summary.totalFormulaCost;
      totalPureGramsAll += summary.pureAromaticGrams;
      tierPureGrams.top += summary.tierPureGrams.top;
      tierPureGrams.heart += summary.tierPureGrams.heart;
      tierPureGrams.base += summary.tierPureGrams.base;

      for (const comp of proj.components) {
        totalFormulaLines++;
        const normName = comp.name.trim().toLowerCase();
        const linked = resolveEstimateLinkedIngredient(
          { ingredientId: comp.ingredientId, ingredientName: comp.name },
          ingredients
        );

        if (linked) usedIngredientIds.add(linked.id);
        if (normName) usedIngredientNames.add(normName);

        const key = linked ? `id:${linked.id}` : `name:${normName || comp.id}`;
        const pureMass =
          comp.tier === 'solvent'
            ? 0
            : Math.max(0, Number(comp.weightGrams) || 0) *
              (Math.min(100, Math.max(0, Number(comp.dilutionPercent) || 0)) / 100);
        const weight = Math.max(0, Number(comp.weightGrams) || 0);

        if (comp.tier !== 'solvent') {
          const fam = linked?.family || comp.family;
          familyStats[fam].count += 1;
          familyStats[fam].pureGrams += pureMass;
        }

        const existing = usageMap.get(key);
        if (existing) {
          existing.occurrences += 1;
          existing.totalWeightGrams += weight;
          existing.totalPureGrams += pureMass;
          if (!existing.projectIds.has(proj.id)) {
            existing.projectIds.add(proj.id);
            existing.projectsCount += 1;
            existing.projectsList.push({
              id: proj.id,
              code: proj.code,
              title: proj.title,
            });
          }
        } else {
          usageMap.set(key, {
            key,
            name: linked?.name || comp.name,
            tier: linked?.tier || comp.tier,
            family: linked?.family || comp.family,
            ingredient: linked,
            projectsCount: 1,
            occurrences: 1,
            totalWeightGrams: weight,
            totalPureGrams: pureMass,
            projectIds: new Set([proj.id]),
            projectsList: [
              {
                id: proj.id,
                code: proj.code,
                title: proj.title,
              },
            ],
          });
        }
      }

      for (const entry of proj.journal) {
        totalJournalEntries++;
        verdictCounts[entry.verdict] = (verdictCounts[entry.verdict] || 0) + 1;
      }

      let projActiveMac = 0;
      for (const batch of proj.macerations || []) {
        totalMacerations++;
        const st = getMacerationStatus(batch, todayIso);
        if (st.isComplete) {
          completedMacerations++;
          if (!batch.acknowledged) unacknowledgedMacerations++;
        } else {
          activeMacerations++;
          projActiveMac++;
        }
      }

      projectRows.push({
        id: proj.id,
        code: proj.code,
        title: proj.title,
        status: proj.status,
        componentsCount: proj.components.length,
        formulaCost: summary.totalFormulaCost,
        plannedBudget: projectPlannedMap.get(proj.id) || 0,
        actualSpent: projectActualMap.get(proj.id) || 0,
        trialsCount: proj.journal.length,
        activeMacerations: projActiveMac,
      });
    }

    projectRows.sort(
      (a, b) =>
        b.actualSpent + b.plannedBudget - (a.actualSpent + a.plannedBudget) ||
        b.componentsCount - a.componentsCount
    );

    const usageEntries: IngredientUsageEntry[] = Array.from(usageMap.values()).map(
      ({ projectIds: _ignored, ...rest }) => rest
    );

    const unusedInStock = ingredients.filter(
      (ing) =>
        ing.status === 'in_stock' &&
        !usedIngredientIds.has(ing.id) &&
        !usedIngredientNames.has(ing.name.trim().toLowerCase())
    );

    const inStockIngredients = ingredients.filter((i) => i.status === 'in_stock');
    const wishlistIngredients = ingredients.filter((i) => i.status === 'wishlist');
    const orderedIngredients = ingredients.filter((i) => i.status === 'ordered');
    const inventoryValue = inStockIngredients.reduce(
      (sum, ing) => sum + Math.max(0, Number(ing.priceTotal) || 0),
      0
    );

    const unspecifiedSupplierLabel = tr(language, {
      ru: 'Поставщик не указан',
      
      
      
      
    });

    const supplierMap = new Map<
      string,
      { supplier: string; ordersCount: number; totalSpent: number }
    >();
    for (const p of purchases) {
      const label = (p.supplier || '').trim() || unspecifiedSupplierLabel;
      const cur = supplierMap.get(label);
      if (cur) {
        cur.ordersCount += 1;
        cur.totalSpent += p.totalCost;
      } else {
        supplierMap.set(label, {
          supplier: label,
          ordersCount: 1,
          totalSpent: p.totalCost,
        });
      }
    }
    const topSuppliers = Array.from(supplierMap.values()).sort(
      (a, b) => b.totalSpent - a.totalSpent
    );

    const familyList = OLFACTORY_FAMILIES.map((f) => ({
      ...f,
      count: familyStats[f.key].count,
      pureGrams: familyStats[f.key].pureGrams,
    }))
      .filter((f) => f.count > 0)
      .sort((a, b) => b.count - a.count || b.pureGrams - a.pureGrams);

    const tierSum = tierPureGrams.top + tierPureGrams.heart + tierPureGrams.base;
    const tierShare = {
      top: tierSum > 0 ? (tierPureGrams.top / tierSum) * 100 : 0,
      heart: tierSum > 0 ? (tierPureGrams.heart / tierSum) * 100 : 0,
      base: tierSum > 0 ? (tierPureGrams.base / tierSum) * 100 : 0,
    };

    return {
      usageEntries,
      unusedInStock,
      projectRows,
      statusCounts,
      verdictCounts,
      familyList,
      tierShare,
      totalFormulaLines,
      totalPureGramsAll,
      totalFormulaWeightAll,
      totalFormulaCostAll,
      totalJournalEntries,
      totalMacerations,
      activeMacerations,
      completedMacerations,
      unacknowledgedMacerations,
      inStockCount: inStockIngredients.length,
      wishlistCount: wishlistIngredients.length,
      orderedCount: orderedIngredients.length,
      inventoryValue,
      plannedBudget,
      actualSpent,
      budgetVariance: actualSpent - plannedBudget,
      topSuppliers,
    };
  }, [projects, ingredients, estimates, purchases, todayIso, language]);

  const filteredUsage = useMemo(() => {
    const q = usageQuery.trim().toLowerCase();
    const list = analytics.usageEntries.filter((item) => {
      if (usageFilter === 'aromatics' && item.tier === 'solvent') return false;
      if (
        (usageFilter === 'top' ||
          usageFilter === 'heart' ||
          usageFilter === 'base') &&
        item.tier !== usageFilter
      ) {
        return false;
      }
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (usageSort === 'weight') {
        return (
          b.totalWeightGrams - a.totalWeightGrams ||
          b.projectsCount - a.projectsCount
        );
      }
      return (
        b.projectsCount - a.projectsCount ||
        b.occurrences - a.occurrences ||
        b.totalWeightGrams - a.totalWeightGrams
      );
    });
  }, [analytics.usageEntries, usageFilter, usageSort, usageQuery]);

  const maxUsageMetric = useMemo(() => {
    if (filteredUsage.length === 0) return 1;
    if (usageSort === 'weight') {
      return Math.max(
        0.01,
        ...filteredUsage.map((item) => item.totalWeightGrams)
      );
    }
    return Math.max(1, ...filteredUsage.map((item) => item.projectsCount));
  }, [filteredUsage, usageSort]);

  const visibleUsage = showAllIngredients
    ? filteredUsage
    : filteredUsage.slice(0, 15);

  const projectsWithFormulas = projects.filter((p) => p.components.length > 0).length;
  const activeProjectsCount =
    analytics.statusCounts.idea +
    analytics.statusCounts.formulating +
    analytics.statusCounts.macerating;
  const avgComponentsPerProject =
    projectsWithFormulas > 0
      ? (analytics.totalFormulaLines / projectsWithFormulas).toFixed(1)
      : '0';

  return (
    <div className="space-y-5">
      {/* Compact Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#E1DFDD] pb-3.5">
        <div>
          <h1 className="text-2xl font-bold text-[#181917]">
            {tr(language, {
              ru: 'Статистика мастерской',
              
              
              
              
            })}
          </h1>
          {showDescription && (
            <p className="mt-0.5 text-xs text-[#605E5C] max-w-2xl">
              {tr(language, {
                ru: 'Контроль бюджета (план/факт), экономика проектов, расход сырья и динамика лабораторных проб.',
                
                
                
                
              })}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenBudget}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] whitespace-nowrap"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
            <span>
              {tr(language, {
                ru: 'Журнал покупок',
                
                
                
                
              })}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenIngredients}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] whitespace-nowrap"
          >
            <FlaskConical className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
            <span>
              {tr(language, {
                ru: 'Сырьё',
                
                
                
                
              })}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenProjectsOverview}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] whitespace-nowrap"
          >
            <span>
              {tr(language, {
                ru: 'Проекты',
                
                
                
                
              })}
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
          </button>
        </div>
      </div>

      {/* Budget Plan / Actual / Variance Strip (Moved from BudgetEstimate) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
          <div className="text-[11px] font-medium text-[#605E5C]">
            {tr(language, {
              ru: 'План по сметам',
              
              
              
              
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
            {formatCurrencyRub(analytics.plannedBudget, language, currency)}
          </div>
          <div className="mt-1 text-[11px] text-[#797775] tabular-nums">
            {estimates.length}{' '}
            {tr(language, {
              ru: 'позиций в смете',
              
              
              
              
            })}
          </div>
        </div>

        <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
          <div className="text-[11px] font-medium text-[#605E5C]">
            {tr(language, {
              ru: 'Фактические закупки',
              
              
              
              
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--theme-accent)]">
            {formatCurrencyRub(analytics.actualSpent, language, currency)}
          </div>
          <div className="mt-1 text-[11px] text-[#797775] tabular-nums">
            {purchases.length}{' '}
            {tr(language, {
              ru: 'записей в журнале',
              
              
              
              
            })}
          </div>
        </div>

        <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
          <div className="text-[11px] font-medium text-[#605E5C]">
            {tr(language, {
              ru: 'Отклонение от сметы',
              
              
              
              
            })}
          </div>
          <div
            className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
              analytics.budgetVariance > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
            }`}
          >
            {analytics.budgetVariance > 0 ? '+' : ''}
            {formatCurrencyRub(analytics.budgetVariance, language, currency)}
          </div>
          <div className="mt-1 text-[11px] text-[#797775]">
            {analytics.budgetVariance <= 0
              ? tr(language, {
                  ru: 'В рамках сметы',
                  
                  
                  
                  
                })
              : tr(language, {
                  ru: 'Превышение плана',
                  
                  
                  
                  
                })}
          </div>
        </div>
      </div>

      {/* Compact Studio Operational Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3.5 py-2.5">
          <div className="text-[11px] text-[#605E5C]">
            {tr(language, {
              ru: 'Проекты',
              
              
              
              
            })}
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-lg font-bold tabular-nums text-[#181917]">
              {projects.length}
            </span>
            <span className="text-[11px] text-[#797775] tabular-nums">
              {activeProjectsCount}{' '}
              {tr(language, { ru: 'акт.',    })} ·{' '}
              {analytics.statusCounts.completed}{' '}
              {tr(language, { ru: 'гот.',    })}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3.5 py-2.5">
          <div className="text-[11px] text-[#605E5C]">
            {tr(language, {
              ru: 'Пробы и формулы',
              
              
              
              
            })}
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-lg font-bold tabular-nums text-[#181917]">
              {analytics.totalJournalEntries}
            </span>
            <span className="text-[11px] text-[#797775] tabular-nums">
              {analytics.verdictCounts.approved}{' '}
              {tr(language, { ru: 'утв.',    })} ·{' '}
              Ø {avgComponentsPerProject}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3.5 py-2.5">
          <div className="text-[11px] text-[#605E5C]">
            {tr(language, {
              ru: 'Склад сырья',
              
              
              
              
            })}
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-lg font-bold tabular-nums text-[#181917]">
              {formatCurrencyRub(analytics.inventoryValue, language, currency)}
            </span>
            <span className="text-[11px] text-[#797775] tabular-nums">
              {analytics.inStockCount}/{ingredients.length}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3.5 py-2.5">
          <div className="text-[11px] text-[#605E5C]">
            {tr(language, {
              ru: 'Мацерации',
              
              
              
              
            })}
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-lg font-bold tabular-nums text-[#181917]">
              {analytics.activeMacerations}
              <span className="text-xs font-normal text-[#797775]">
                /{analytics.totalMacerations}
              </span>
            </span>
            <span className="text-[11px] text-[#797775] tabular-nums">
              {analytics.completedMacerations}{' '}
              {tr(language, {
                ru: 'готово',
                
                
                
                
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Practical Segmented View Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EEEEEC] p-1 w-fit">
        {(
          [
            {
              id: 'overview',
              label: tr(language, {
                ru: 'Проекты и бюджет',
                
                
                
                
              }),
            },
            {
              id: 'materials',
              label: tr(language, {
                ru: `Рейтинг сырья (${analytics.usageEntries.length})`,
                
                
                
                
              }),
            },
            {
              id: 'workflow',
              label: tr(language, {
                ru: 'Пирамида, семейства и пробы',
                
                
                
                
              }),
            },
          ] as { id: StatsSubTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-white text-[#181917] shadow-xs'
                : 'text-[#575955] hover:text-[#181917]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: PROJECTS & BUDGET OPERATIONAL CONSOLE */}
      {subTab === 'overview' && (
        <div className="space-y-4">
          {/* Actionable Projects Matrix */}
          <section className="rounded-xl border border-[#E1DFDD] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#EDEBE9] pb-2.5">
              <h2 className="text-sm font-semibold text-[#181917]">
                {tr(language, {
                  ru: 'Сводка по проектам: формула, смета и факт закупок',
                  
                  
                  
                  
                })}
              </h2>
              <span className="font-mono text-[11px] text-[#797775] tabular-nums">
                {tr(language, {
                  ru: 'Сумма формул',
                  
                  
                  
                  
                })}
                : {formatCurrencyRub(analytics.totalFormulaCostAll, language, currency)}
              </span>
            </div>

            {analytics.projectRows.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#797775]">
                {tr(language, {
                  ru: 'Проектов пока нет.',
                  
                  
                  
                  
                })}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E1DFDD] bg-[#FAF9F8] text-[11px] font-semibold text-[#605E5C]">
                      <th className="py-2 px-2">
                        {tr(language, { ru: 'Проект',    })}
                      </th>
                      <th className="py-2 px-2">
                        {tr(language, { ru: 'Этап',    })}
                      </th>
                      <th className="py-2 px-2 text-right">
                        {tr(language, { ru: 'Комп.',    })}
                      </th>
                      <th className="py-2 px-2 text-right">
                        {tr(language, { ru: 'Формула',    })}
                      </th>
                      <th className="py-2 px-2 text-right">
                        {tr(language, { ru: 'План сметы',    })}
                      </th>
                      <th className="py-2 px-2 text-right">
                        {tr(language, { ru: 'Закуплено',    })}
                      </th>
                      <th className="py-2 px-2 text-right">
                        {tr(language, { ru: 'Отклонение',    })}
                      </th>
                      <th className="py-2 px-2 text-right">
                        {tr(language, { ru: 'Пробы',    })}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDEBE9]">
                    {analytics.projectRows.map((row) => {
                      const diff = row.actualSpent - row.plannedBudget;
                      return (
                        <tr
                          key={row.id}
                          onClick={() => onOpenProject(row.id, 'formula')}
                          className="cursor-pointer hover:bg-[#FAF9F8] transition-colors"
                        >
                          <td className="py-2 px-2">
                            <span className="font-mono font-semibold text-[var(--theme-accent)] mr-2">
                              {row.code}
                            </span>
                            <span className="font-medium text-[#181917]">{row.title}</span>
                          </td>
                          <td className="py-2 px-2 text-[#605E5C] whitespace-nowrap">
                            {getProjectStatusLabel(row.status, language)}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#323130]">
                            {row.componentsCount}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#323130] whitespace-nowrap">
                            {formatCurrencyRub(row.formulaCost, language, currency)}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#323130] whitespace-nowrap">
                            {formatCurrencyRub(row.plannedBudget, language, currency)}
                          </td>
                          <td className="py-2 px-2 text-right font-mono font-medium tabular-nums text-[#181917] whitespace-nowrap">
                            {formatCurrencyRub(row.actualSpent, language, currency)}
                          </td>
                          <td
                            className={`py-2 px-2 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                              row.plannedBudget === 0 && row.actualSpent === 0
                                ? 'text-[#797775]'
                                : diff > 0
                                  ? 'text-[#B91C1C]'
                                  : 'text-[#15803D]'
                            }`}
                          >
                            {row.plannedBudget === 0 && row.actualSpent === 0
                              ? '—'
                              : `${diff > 0 ? '+' : ''}${formatCurrencyRub(diff, language, currency)}`}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#605E5C]">
                            {row.trialsCount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Bottom 2-Column: Suppliers & Warehouse Readiness */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Suppliers Spend Table */}
            <section className="rounded-xl border border-[#E1DFDD] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#EDEBE9] pb-2.5">
                <h2 className="text-sm font-semibold text-[#181917]">
                  {tr(language, {
                    ru: 'Закупки по поставщикам',
                    
                    
                    
                    
                  })}
                </h2>
                <button
                  type="button"
                  onClick={onOpenBudget}
                  className="text-xs font-medium text-[var(--theme-accent)] hover:underline"
                >
                  {tr(language, {
                    ru: 'Открыть журнал',
                    
                    
                    
                    
                  })}
                </button>
              </div>

              {analytics.topSuppliers.length === 0 ? (
                <p className="py-4 text-xs text-[#797775]">
                  {tr(language, {
                    ru: 'Записей о покупках пока нет.',
                    
                    
                    
                    
                  })}
                </p>
              ) : (
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EDEBE9] text-[11px] text-[#605E5C]">
                      <th className="py-1.5 pr-2">
                        {tr(language, { ru: 'Поставщик',    })}
                      </th>
                      <th className="py-1.5 px-2 text-right">
                        {tr(language, { ru: 'Заказов',    })}
                      </th>
                      <th className="py-1.5 pl-2 text-right">
                        {tr(language, { ru: 'Сумма',    })}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDEBE9]">
                    {analytics.topSuppliers.slice(0, 8).map((sup) => (
                      <tr key={sup.supplier} className="hover:bg-[#FAF9F8]">
                        <td className="py-2 pr-2 font-medium text-[#181917]">{sup.supplier}</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#605E5C]">
                          {sup.ordersCount}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono font-semibold tabular-nums text-[#181917] whitespace-nowrap">
                          {formatCurrencyRub(sup.totalSpent, language, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            {/* Inventory Status Readiness */}
            <section className="rounded-xl border border-[#E1DFDD] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#EDEBE9] pb-2.5">
                <h2 className="text-sm font-semibold text-[#181917]">
                  {tr(language, {
                    ru: 'Состояние склада сырья',
                    
                    
                    
                    
                  })}
                </h2>
                <button
                  type="button"
                  onClick={onOpenIngredients}
                  className="text-xs font-medium text-[var(--theme-accent)] hover:underline"
                >
                  {tr(language, {
                    ru: 'База сырья',
                    
                    
                    
                    
                  })}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#15803D] font-medium">
                    <PackageCheck className="h-3.5 w-3.5" />
                    <span>
                      {tr(language, { ru: 'На складе',    })}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#181917]">
                    {analytics.inStockCount}
                  </div>
                </div>
                <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#B45309] font-medium">
                    <Truck className="h-3.5 w-3.5" />
                    <span>
                      {tr(language, { ru: 'В пути',    })}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#181917]">
                    {analytics.orderedCount}
                  </div>
                </div>
                <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#605E5C] font-medium">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {tr(language, { ru: 'К закупке',    })}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#181917]">
                    {analytics.wishlistCount}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#EDEBE9] bg-[#FAF9F8] px-3 py-2 text-xs">
                <span className="text-[#605E5C]">
                  {tr(language, {
                    ru: 'На складе, но ещё не используется в формулах',
                    
                    
                    
                    
                  })}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#181917]">
                  {analytics.unusedInStock.length}
                </span>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: FREQUENTLY USED INGREDIENTS RANKING */}
      {subTab === 'materials' && (
        <section className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-[#EDEBE9] pb-3.5">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-[#181917]">
                  {tr(language, {
                    ru: 'Часто используемые ингредиенты',
                    
                    
                    
                    
                  })}
                </h2>
                <p className="text-[11px] text-[#605E5C] tabular-nums">
                  {tr(language, {
                    ru: `Уникальных материалов: ${analytics.usageEntries.length} · Проектов с формулой: ${projectsWithFormulas} (${analytics.totalFormulaLines} строк)`,
                    
                    
                    
                    
                  })}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-0.5">
                {(
                  [
                    { id: 'all', label: tr(language, { ru: 'Все',    }) },
                    { id: 'aromatics', label: tr(language, { ru: 'Без раств.',    }) },
                    { id: 'top', label: tr(language, { ru: 'Верх',    }) },
                    { id: 'heart', label: tr(language, { ru: 'Сердце',    }) },
                    { id: 'base', label: tr(language, { ru: 'База',    }) },
                  ] as { id: UsageFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setUsageFilter(tab.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      usageFilter === tab.id
                        ? 'bg-white text-[var(--theme-accent)] shadow-xs'
                        : 'text-[#605E5C] hover:text-[#181917]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-0.5">
                <button
                  type="button"
                  onClick={() => setUsageSort('projects')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    usageSort === 'projects'
                      ? 'bg-white text-[var(--theme-accent)] shadow-xs'
                      : 'text-[#605E5C] hover:text-[#181917]'
                  }`}
                >
                  {tr(language, { ru: 'По проектам',    })}
                </button>
                <button
                  type="button"
                  onClick={() => setUsageSort('weight')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    usageSort === 'weight'
                      ? 'bg-white text-[var(--theme-accent)] shadow-xs'
                      : 'text-[#605E5C] hover:text-[#181917]'
                  }`}
                >
                  {tr(language, { ru: 'По весу',    })}
                </button>
              </div>
            </div>
          </div>

          {analytics.usageEntries.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#797775]" />
                <input
                  type="text"
                  value={usageQuery}
                  onChange={(e) => setUsageQuery(e.target.value)}
                  placeholder={tr(language, {
                    ru: 'Поиск по названию ингредиента...',
                    
                    
                    
                    
                  })}
                  className="w-full rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] py-1.5 pl-8 pr-3 text-xs text-[#181917] placeholder:text-[#797775] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="text-[11px] text-[#797775] tabular-nums">
                {tr(language, {
                  ru: `Показано ${visibleUsage.length} из ${filteredUsage.length}`,
                  
                  
                  
                  
                })}
              </div>
            </div>
          )}

          {filteredUsage.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#D2D0CE] bg-[#FAF9F8] p-6 text-center text-xs text-[#605E5C]">
              {tr(language, {
                ru: 'Нет ингредиентов по выбранному фильтру.',
                
                
                
                
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E1DFDD] bg-[#FAF9F8] text-[11px] font-medium text-[#605E5C]">
                    <th className="py-2 px-2 w-8 font-mono">#</th>
                    <th className="py-2 px-2">
                      {tr(language, { ru: 'Ингредиент и профиль',    })}
                    </th>
                    <th className="py-2 px-2 w-40 hidden md:table-cell">
                      {tr(language, { ru: 'Доля',    })}
                    </th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">
                      {tr(language, { ru: 'Проектов',    })}
                    </th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">
                      {tr(language, { ru: 'Вес',    })}
                    </th>
                    <th className="py-2 px-2 hidden sm:table-cell">
                      {tr(language, { ru: 'Используется в',    })}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDEBE9]">
                  {visibleUsage.map((item, idx) => {
                    const metricVal =
                      usageSort === 'weight' ? item.totalWeightGrams : item.projectsCount;
                    const barPct = Math.max(
                      4,
                      Math.min(100, Math.round((metricVal / maxUsageMetric) * 100))
                    );
                    return (
                      <tr key={item.key} className="hover:bg-[#FAF9F8]">
                        <td className="py-2 px-2 font-mono text-[11px] text-[#797775] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-2 px-2">
                          <div className="font-medium text-[#181917]">{item.name}</div>
                          <div className="text-[11px] text-[#605E5C]">
                            {getNoteTierShort(item.tier, language)} ·{' '}
                            {getOlfactoryFamilyLabel(item.family, language)}
                            {item.ingredient
                              ? ` · ${getIngredientStatusLabel(item.ingredient.status, language)}`
                              : ''}
                          </div>
                        </td>
                        <td className="py-2 px-2 hidden md:table-cell">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EDEBE9]">
                            <div
                              style={{ width: `${barPct}%` }}
                              className="h-full rounded-full bg-[var(--theme-accent)]"
                            />
                          </div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="font-semibold text-[#181917]">{item.projectsCount}</span>
                          <span className="text-[#797775]">/{projects.length || 1}</span>
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#181917] whitespace-nowrap">
                          {formatGrams(item.totalWeightGrams, 2, language)}
                        </td>
                        <td className="py-2 px-2 hidden sm:table-cell">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            {item.projectsList.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => onOpenProject(p.id, 'formula')}
                                title={`${p.code} — ${p.title}`}
                                className="font-mono text-[11px] font-semibold text-[var(--theme-accent)] hover:underline"
                              >
                                {p.code}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-[#EDEBE9] pt-2.5 text-xs">
            {filteredUsage.length > 15 ? (
              <button
                type="button"
                onClick={() => setShowAllIngredients((v) => !v)}
                className="font-medium text-[var(--theme-accent)] hover:underline text-left"
              >
                {showAllIngredients
                  ? tr(language, { ru: 'Показать топ-15',    })
                  : tr(language, {
                      ru: `Показать все (${filteredUsage.length})`,
                      
                      
                      
                      
                    })}
              </button>
            ) : (
              <span />
            )}

            {analytics.unusedInStock.length > 0 && (
              <button
                type="button"
                onClick={() => setShowUnusedStock((v) => !v)}
                className="font-medium text-[var(--theme-accent)] hover:underline text-left sm:text-right"
              >
                {showUnusedStock
                  ? tr(language, { ru: 'Скрыть неиспользованное сырьё',    })
                  : tr(language, {
                      ru: `Неиспользованное на складе (${analytics.unusedInStock.length})`,
                      
                      
                      
                      
                    })}
              </button>
            )}
          </div>

          {showUnusedStock && analytics.unusedInStock.length > 0 && (
            <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1 text-xs">
              {analytics.unusedInStock.map((ing) => (
                <div key={ing.id} className="flex items-center justify-between gap-2 py-0.5 min-w-0">
                  <span className="truncate text-[#181917]">{ing.name}</span>
                  <span className="shrink-0 text-[11px] text-[#797775]">
                    {getNoteTierShort(ing.tier, language)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: PYRAMID, FAMILIES & TRIALS */}
      {subTab === 'workflow' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-5">
            <h2 className="text-sm font-semibold text-[#181917] border-b border-[#EDEBE9] pb-2.5">
              {tr(language, {
                ru: 'Этапы проектов, пирамида и пробы',
                
                
                
                
              })}
            </h2>

            {/* Project stages */}
            <div className="space-y-2">
              {PROJECT_STATUS_ORDER.map((status) => {
                const count = analytics.statusCounts[status] || 0;
                const pct = projects.length > 0 ? (count / projects.length) * 100 : 0;
                return (
                  <div key={status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#323130]">
                        {getProjectStatusLabel(status, language)}
                      </span>
                      <span className="font-mono tabular-nums text-[#605E5C]">
                        {count} ({formatPercent(pct, 0)})
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EDEBE9]">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-[var(--theme-accent)]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pyramid Balance */}
            <div className="border-t border-[#EDEBE9] pt-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#323130]">
                  {tr(language, {
                    ru: 'Средний баланс пирамиды',
                    
                    
                    
                    
                  })}
                </span>
                <span className="font-mono text-[11px] text-[#797775] tabular-nums">
                  {formatGrams(analytics.totalPureGramsAll, 2, language)}
                </span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#EDEBE9]">
                <div style={{ width: `${analytics.tierShare.top}%` }} className="bg-[#D97706]" />
                <div style={{ width: `${analytics.tierShare.heart}%` }} className="bg-[#BE185D]" />
                <div style={{ width: `${analytics.tierShare.base}%` }} className="bg-[#78350F]" />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#605E5C] font-mono tabular-nums">
                <span>
                  {tr(language, { ru: 'Верх',    })}:{' '}
                  {formatPercent(analytics.tierShare.top, 1)}
                </span>
                <span>
                  {tr(language, { ru: 'Сердце',    })}:{' '}
                  {formatPercent(analytics.tierShare.heart, 1)}
                </span>
                <span>
                  {tr(language, { ru: 'База',    })}:{' '}
                  {formatPercent(analytics.tierShare.base, 1)}
                </span>
              </div>
            </div>

            {/* Trial verdicts */}
            <div className="border-t border-[#EDEBE9] pt-4 space-y-2">
              <div className="text-xs font-semibold text-[#323130]">
                {tr(language, {
                  ru: 'Итоги лабораторных проб',
                  
                  
                  
                  
                })}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {VERDICT_ORDER.map((v) => (
                  <div
                    key={v}
                    className="flex items-center justify-between rounded-lg border border-[#EDEBE9] bg-[#FAF9F8] px-3 py-2 text-xs"
                  >
                    <span className="text-[#323130]">{getJournalVerdictLabel(v, language)}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#181917]">
                      {analytics.verdictCounts[v]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#181917] border-b border-[#EDEBE9] pb-2.5">
              {tr(language, {
                ru: 'Ольфакторные семейства в формулах',
                
                
                
                
              })}
            </h2>
            {analytics.familyList.length === 0 ? (
              <p className="text-xs text-[#797775]">
                {tr(language, {
                  ru: 'Добавьте душистые вещества в формулы, чтобы увидеть распределение по семействам.',
                  
                  
                  
                  
                })}
              </p>
            ) : (
              <div className="space-y-2.5">
                {analytics.familyList.map((fam) => {
                  const maxCount = Math.max(1, analytics.familyList[0].count);
                  const pct = Math.round((fam.count / maxCount) * 100);
                  return (
                    <div key={fam.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#323130]">
                          {getOlfactoryFamilyLabel(fam.key, language)}
                        </span>
                        <span className="font-mono tabular-nums text-[#605E5C]">
                          {fam.count} · {formatGrams(fam.pureGrams, 2, language)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EDEBE9]">
                        <div
                          style={{ width: `${pct}%`, backgroundColor: fam.color }}
                          className="h-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
