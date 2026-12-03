import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  FlaskConical,
  Layers,
  MapPin,
  NotebookPen,
  PackageMinus,
  RotateCcw,
  Scale,
  Scaling,
  Tag,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  formatUnit,
  getNoteTierLabel,
  getNoteTierShort,
  getOlfactoryFamilyShort,
} from '../data/constants';
import { tr } from '../data/i18n';
import type {
  AppLanguage,
  CompoundingMode,
  CompoundingSessionState,
  FormulaComponent,
  Ingredient,
  JournalEntry,
  MacerationBatch,
  NoteTier,
  PerfumeProject,
  ProjectTab,
  ScaleReadoutMode,
  WeighingOrder,
} from '../types/perfume';
import { formatGrams, formatPercent, getIngredientStockGrams } from '../utils/calculations';
import { generateId, todayIsoDate } from '../utils/storage';
import { NumericDraftInput } from './NumericDraftInput';
import { RibbonToolbarPortal } from './RibbonToolbarPortal';
import { UnifiedSelect } from './UnifiedSelect';

interface CompoundingWorkspaceProps {
  project: PerfumeProject;
  ingredients: Ingredient[];
  language: AppLanguage;
  selectedVariantId: string | null;
  onSelectVariantId?: (variantId: string | null) => void;
  onPatchProject: (
    patch: Partial<PerfumeProject>,
    options?: { discrete?: boolean; coalesceKey?: string }
  ) => void;
  onPatchProjectWithStock?: (
    patch: Partial<PerfumeProject>,
    deductions?: Array<{ ingredientId: string; gramsUsed: number }>
  ) => void;
  onDeductIngredientsStock?: (deductions: Array<{ ingredientId: string; gramsUsed: number }>) => void;
  onChangeTab: (tab: ProjectTab) => void;
  onToast?: (message: string) => void;
}

const SESSION_STORAGE_PREFIX = 'atelier_compounding_session_v1_';
const BATCH_PRESETS_G = [5, 10, 15, 30, 50, 100];

const TIER_ORDER_BASE_TO_TOP: Record<NoteTier, number> = {
  base: 1,
  heart: 2,
  top: 3,
  solvent: 4,
};

const TIER_ORDER_TOP_TO_BASE: Record<NoteTier, number> = {
  top: 1,
  heart: 2,
  base: 3,
  solvent: 4,
};

function loadSavedSession(
  storageKey: string
): Partial<CompoundingSessionState & { activeComponentId?: string | null }> | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function CompoundingWorkspace({
  project,
  ingredients,
  language,
  selectedVariantId,
  onSelectVariantId,
  onPatchProject,
  onPatchProjectWithStock,
  onDeductIngredientsStock,
  onChangeTab,
  onToast,
}: CompoundingWorkspaceProps) {
  const variants = project.variants || [];
  const activeVariant = selectedVariantId
    ? variants.find((v) => v.id === selectedVariantId) || null
    : null;
  const sourceComponents = activeVariant ? activeVariant.components : project.components;
  const activeConcentration = activeVariant
    ? activeVariant.targetConcentration
    : project.targetConcentration;

  const sessionVariantKey = selectedVariantId || 'main';
  const sessionKey = `${SESSION_STORAGE_PREFIX}${project.id}_${sessionVariantKey}`;

  const defaultFullWeight = useMemo(() => {
    const sum = sourceComponents.reduce((acc, c) => acc + Math.max(0, Number(c.weightGrams) || 0), 0);
    return sum > 0 ? Number(sum.toFixed(2)) : 10;
  }, [sourceComponents]);

  const defaultConcWeight = useMemo(() => {
    const sum = sourceComponents
      .filter((c) => c.tier !== 'solvent')
      .reduce((acc, c) => acc + Math.max(0, Number(c.weightGrams) || 0), 0);
    return sum > 0 ? Number(sum.toFixed(2)) : 10;
  }, [sourceComponents]);

  const hasSolvent = useMemo(
    () => sourceComponents.some((c) => c.tier === 'solvent' && c.weightGrams > 0),
    [sourceComponents]
  );

  const storedSession = project.compoundingSessions?.[sessionVariantKey];
  const legacySaved = useMemo(
    () => (storedSession ? null : loadSavedSession(sessionKey)),
    [storedSession, sessionKey]
  );
  const resolvedSession = storedSession || legacySaved || null;

  const mode: CompoundingMode =
    resolvedSession?.mode === 'full' || resolvedSession?.mode === 'concentrate'
      ? resolvedSession.mode
      : hasSolvent
        ? 'full'
        : 'concentrate';
  const order: WeighingOrder = resolvedSession?.order || 'base_to_top';
  const scaleMode: ScaleReadoutMode = resolvedSession?.scaleMode || 'tare';
  const targetBatchGrams =
    resolvedSession &&
    typeof resolvedSession.targetBatchGrams === 'number' &&
    resolvedSession.targetBatchGrams > 0
      ? resolvedSession.targetBatchGrams
      : mode === 'concentrate'
        ? defaultConcWeight
        : defaultFullWeight;
  const weighedById: Record<string, number> =
    resolvedSession?.weighedById && typeof resolvedSession.weighedById === 'object'
      ? resolvedSession.weighedById
      : {};
  const checkedById: Record<string, boolean> =
    resolvedSession?.checkedById && typeof resolvedSession.checkedById === 'object'
      ? resolvedSession.checkedById
      : {};

  const [activeComponentId, setActiveComponentId] = useState<string | null>(
    () => legacySaved?.activeComponentId || null
  );

  useEffect(() => {
    setActiveComponentId(legacySaved?.activeComponentId || null);
  }, [sessionKey]);

  const defaultBatchLabel = useMemo(() => {
    const variantSuffix = activeVariant ? ` · ${activeVariant.name}` : '';
    return `${project.code}${variantSuffix} · ${todayIsoDate()}`;
  }, [project.code, activeVariant]);

  const batchLabel = resolvedSession?.batchLabel ?? defaultBatchLabel;
  const deductStock = resolvedSession?.deductStock ?? true;
  const startMaceration = resolvedSession?.startMaceration ?? true;
  const macerationDays = resolvedSession?.macerationDays ?? 14;
  const logJournal = resolvedSession?.logJournal ?? true;
  const syncFormulaWeights = resolvedSession?.syncFormulaWeights ?? false;

  const buildUpdatedSessionsMap = (
    patchSession: Partial<CompoundingSessionState>
  ): Record<string, CompoundingSessionState> => {
    const baseSession: CompoundingSessionState = {
      mode,
      order,
      scaleMode,
      targetBatchGrams,
      weighedById,
      checkedById,
      ...(resolvedSession?.batchLabel !== undefined ? { batchLabel: resolvedSession.batchLabel } : {}),
      deductStock,
      startMaceration,
      macerationDays,
      logJournal,
      syncFormulaWeights,
      ...(resolvedSession?.lastFinalizedAt ? { lastFinalizedAt: resolvedSession.lastFinalizedAt } : {}),
    };
    return {
      ...(project.compoundingSessions || {}),
      [sessionVariantKey]: {
        ...baseSession,
        ...patchSession,
      },
    };
  };

  const updateSession = (
    patchSession: Partial<CompoundingSessionState>,
    options?: { discrete?: boolean; coalesceKey?: string }
  ) => {
    try {
      localStorage.removeItem(sessionKey);
    } catch {
      // ignore storage cleanup errors
    }
    onPatchProject(
      {
        compoundingSessions: buildUpdatedSessionsMap(patchSession),
      },
      options
    );
  };

  const gUnit = formatUnit('г', language);

  // Ingredient lookup map (by id and lowercase name)
  const ingredientLookup = useMemo(() => {
    const byId = new Map<string, Ingredient>();
    const byName = new Map<string, Ingredient>();
    for (const ing of ingredients) {
      byId.set(ing.id, ing);
      byName.set(ing.name.trim().toLowerCase(), ing);
    }
    return { byId, byName };
  }, [ingredients]);

  // Filtered & sorted rows for compounding
  const compoundingRows = useMemo(() => {
    const eligible = sourceComponents.filter((c) => {
      if (Math.max(0, Number(c.weightGrams) || 0) <= 0) return false;
      if (mode === 'concentrate' && c.tier === 'solvent') return false;
      return true;
    });

    const baseSum = eligible.reduce((acc, c) => acc + Math.max(0, Number(c.weightGrams) || 0), 0);
    const scaleFactor = baseSum > 0 && targetBatchGrams > 0 ? targetBatchGrams / baseSum : 1;

    const withTargets = eligible.map((comp, origIdx) => {
      const linkedIng =
        (comp.ingredientId ? ingredientLookup.byId.get(comp.ingredientId) : undefined) ||
        ingredientLookup.byName.get(comp.name.trim().toLowerCase());
      const targetGrams = Number((Math.max(0, comp.weightGrams) * scaleFactor).toFixed(3));
      const availableGrams = linkedIng ? getIngredientStockGrams(linkedIng) : null;
      const canDeduct = Boolean(linkedIng && linkedIng.status === 'in_stock' && linkedIng.unit !== 'шт');
      const deficitGrams =
        canDeduct && availableGrams !== null && targetGrams > availableGrams + 0.001
          ? Number((targetGrams - availableGrams).toFixed(3))
          : 0;
      const isChecked = Boolean(checkedById[comp.id]);
      const actualGrams =
        typeof weighedById[comp.id] === 'number' ? weighedById[comp.id] : isChecked ? targetGrams : 0;
      const deltaGrams = isChecked || typeof weighedById[comp.id] === 'number'
        ? Number((actualGrams - targetGrams).toFixed(3))
        : 0;

      return {
        comp,
        origIdx,
        linkedIng,
        targetGrams,
        availableGrams,
        canDeduct,
        deficitGrams,
        isChecked,
        hasActual: typeof weighedById[comp.id] === 'number' || isChecked,
        actualGrams,
        deltaGrams,
        approxDrops: Math.max(1, Math.round(targetGrams / 0.03)),
      };
    });

    const sorted = [...withTargets].sort((a, b) => {
      switch (order) {
        case 'base_to_top': {
          const diff = TIER_ORDER_BASE_TO_TOP[a.comp.tier] - TIER_ORDER_BASE_TO_TOP[b.comp.tier];
          return diff !== 0 ? diff : b.targetGrams - a.targetGrams;
        }
        case 'top_to_base': {
          const diff = TIER_ORDER_TOP_TO_BASE[a.comp.tier] - TIER_ORDER_TOP_TO_BASE[b.comp.tier];
          return diff !== 0 ? diff : b.targetGrams - a.targetGrams;
        }
        case 'heavy_to_light':
          return b.targetGrams - a.targetGrams;
        case 'light_to_heavy':
          return a.targetGrams - b.targetGrams;
        case 'formula':
        default:
          return a.origIdx - b.origIdx;
      }
    });

    let runningTarget = 0;
    let runningActual = 0;
    return sorted.map((row, stepIdx) => {
      runningTarget = Number((runningTarget + row.targetGrams).toFixed(3));
      const stepContribution = row.hasActual ? row.actualGrams : row.targetGrams;
      runningActual = Number((runningActual + stepContribution).toFixed(3));
      return {
        ...row,
        stepIdx,
        cumulativeTarget: runningTarget,
        cumulativeWithPriorActual: runningActual,
      };
    });
  }, [sourceComponents, mode, targetBatchGrams, order, ingredientLookup, checkedById, weighedById]);

  const baseFormulaWeight = useMemo(() => {
    return sourceComponents
      .filter((c) => (mode === 'concentrate' ? c.tier !== 'solvent' : true))
      .reduce((acc, c) => acc + Math.max(0, Number(c.weightGrams) || 0), 0);
  }, [sourceComponents, mode]);

  const scaleMultiplier = baseFormulaWeight > 0 ? targetBatchGrams / baseFormulaWeight : 1;

  // Ensure activeComponentId points to a valid row
  const activeRow = useMemo(() => {
    if (compoundingRows.length === 0) return null;
    if (activeComponentId) {
      const found = compoundingRows.find((r) => r.comp.id === activeComponentId);
      if (found) return found;
    }
    return compoundingRows.find((r) => !r.isChecked) || compoundingRows[0];
  }, [compoundingRows, activeComponentId]);

  // Metrics summary
  const metrics = useMemo(() => {
    const totalCount = compoundingRows.length;
    const doneCount = compoundingRows.filter((r) => r.isChecked).length;
    const totalTarget = compoundingRows.reduce((acc, r) => acc + r.targetGrams, 0);
    const totalWeighed = compoundingRows.reduce(
      (acc, r) => acc + (r.hasActual ? r.actualGrams : 0),
      0
    );
    const weighedTargetBaseline = compoundingRows.reduce(
      (acc, r) => acc + (r.hasActual ? r.targetGrams : 0),
      0
    );
    const totalDelta = Number((totalWeighed - weighedTargetBaseline).toFixed(3));
    const shortageCount = compoundingRows.filter((r) => r.deficitGrams > 0).length;
    const missingCatalogCount = compoundingRows.filter((r) => !r.canDeduct).length;
    const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

    // Preview deductions for weighed items (or all target items if user finishes)
    const deductionsMap = new Map<string, number>();
    for (const r of compoundingRows) {
      if (!r.canDeduct || !r.linkedIng) continue;
      const grams = r.hasActual ? r.actualGrams : 0;
      if (grams <= 0) continue;
      deductionsMap.set(r.linkedIng.id, (deductionsMap.get(r.linkedIng.id) || 0) + grams);
    }
    const deductions = Array.from(deductionsMap.entries()).map(([ingredientId, gramsUsed]) => ({
      ingredientId,
      gramsUsed: Number(gramsUsed.toFixed(3)),
    }));
    const deductibleTotalGrams = deductions.reduce((s, d) => s + d.gramsUsed, 0);

    return {
      totalCount,
      doneCount,
      totalTarget,
      totalWeighed,
      totalDelta,
      shortageCount,
      missingCatalogCount,
      progressPct,
      deductions,
      deductibleTotalGrams,
    };
  }, [compoundingRows]);

  const handleModeChange = (nextMode: CompoundingMode) => {
    updateSession(
      {
        mode: nextMode,
        targetBatchGrams: nextMode === 'concentrate' ? defaultConcWeight : defaultFullWeight,
      },
      { discrete: true }
    );
  };

  const handleSetActual = (
    compId: string,
    grams: number,
    markChecked = true,
    discrete = false
  ) => {
    const clean = Math.max(0, Number(grams.toFixed(3)));
    updateSession(
      {
        weighedById: { ...weighedById, [compId]: clean },
        ...(markChecked ? { checkedById: { ...checkedById, [compId]: true } } : {}),
      },
      discrete
        ? { discrete: true }
        : { coalesceKey: `comp-weigh-${project.id}-${compId}` }
    );
  };

  const handleToggleRowChecked = (row: (typeof compoundingRows)[number]) => {
    const nextChecked = !row.isChecked;
    updateSession(
      {
        checkedById: { ...checkedById, [row.comp.id]: nextChecked },
        ...(nextChecked && typeof weighedById[row.comp.id] !== 'number'
          ? { weighedById: { ...weighedById, [row.comp.id]: row.targetGrams } }
          : {}),
      },
      { discrete: true }
    );
  };

  const handleConfirmActiveAndAdvance = () => {
    if (!activeRow) return;
    const finalGrams =
      typeof weighedById[activeRow.comp.id] === 'number'
        ? weighedById[activeRow.comp.id]
        : activeRow.targetGrams;
    const nextCheckedMap = { ...checkedById, [activeRow.comp.id]: true };
    updateSession(
      {
        weighedById: { ...weighedById, [activeRow.comp.id]: finalGrams },
        checkedById: nextCheckedMap,
      },
      { discrete: true }
    );

    // Jump to next unchecked step after current index, or wrap around
    const afterCurrent = compoundingRows
      .slice(activeRow.stepIdx + 1)
      .find((r) => !nextCheckedMap[r.comp.id]);
    if (afterCurrent) {
      setActiveComponentId(afterCurrent.comp.id);
      return;
    }
    const beforeCurrent = compoundingRows
      .slice(0, activeRow.stepIdx)
      .find((r) => !nextCheckedMap[r.comp.id]);
    if (beforeCurrent) {
      setActiveComponentId(beforeCurrent.comp.id);
    }
  };

  const handleStepNav = (delta: -1 | 1) => {
    if (!activeRow || compoundingRows.length === 0) return;
    const nextIdx = Math.max(0, Math.min(compoundingRows.length - 1, activeRow.stepIdx + delta));
    setActiveComponentId(compoundingRows[nextIdx].comp.id);
  };

  const handleOverpourRescale = (row: (typeof compoundingRows)[number]) => {
    if (row.targetGrams <= 0 || row.actualGrams <= row.targetGrams) return;
    const ratio = row.actualGrams / row.targetGrams;
    const nextBatch = Number((targetBatchGrams * ratio).toFixed(2));
    updateSession({ targetBatchGrams: nextBatch }, { discrete: true });
    onToast?.(
      tr(language, {
        ru: `Партия пересчитана под перелив ${row.comp.name}: ×${ratio.toFixed(2)} → ${formatGrams(nextBatch, 2, language)}`,
        en: `Batch rescaled for ${row.comp.name} over-pour: ×${ratio.toFixed(2)} → ${formatGrams(nextBatch, 2, language)}`,
        it: `Lotto ricalcolato per eccesso di ${row.comp.name}: ×${ratio.toFixed(2)} → ${formatGrams(nextBatch, 2, language)}`,
        es: `Lote reescalado por exceso de ${row.comp.name}: ×${ratio.toFixed(2)} → ${formatGrams(nextBatch, 2, language)}`,
        de: `Charge an Überdosierung von ${row.comp.name} angepasst: ×${ratio.toFixed(2)} → ${formatGrams(nextBatch, 2, language)}`,
      })
    );
  };

  const handleResetSession = () => {
    updateSession(
      {
        weighedById: {},
        checkedById: {},
        lastFinalizedAt: undefined,
      },
      { discrete: true }
    );
    setActiveComponentId(compoundingRows[0]?.comp.id || null);
    onToast?.(
      tr(language, {
        ru: 'Сессия сборки сброшена',
        en: 'Compounding session reset',
        it: 'Sessione di composizione azzerata',
        es: 'Sesión de mezcla restablecida',
        de: 'Mischsitzung zurückgesetzt',
      })
    );
  };

  const handleFinalizeCompounding = () => {
    const weighedRows = compoundingRows.filter((r) => r.hasActual && r.actualGrams > 0);
    if (weighedRows.length === 0) return;

    const today = todayIsoDate();
    const labelText =
      batchLabel.trim() ||
      `${project.code} · ${formatGrams(metrics.totalWeighed, 2, language)} · ${today}`;

    const patch: Partial<PerfumeProject> = {
      compoundingSessions: buildUpdatedSessionsMap({
        lastFinalizedAt: new Date().toISOString(),
      }),
    };
    const summaryActions: string[] = [];

    // 1. Collect stock deductions to apply atomically with project changes
    const deductionsToApply =
      deductStock && metrics.deductions.length > 0 ? metrics.deductions : undefined;
    if (deductionsToApply && (onPatchProjectWithStock || onDeductIngredientsStock)) {
      summaryActions.push(
        tr(language, {
          ru: `списано ${metrics.deductions.length} поз. (${formatGrams(metrics.deductibleTotalGrams, 2, language)})`,
          en: `deducted ${metrics.deductions.length} items (${formatGrams(metrics.deductibleTotalGrams, 2, language)})`,
          it: `scaricati ${metrics.deductions.length} materiali`,
          es: `descontados ${metrics.deductions.length} ítems`,
          de: `${metrics.deductions.length} Pos. abgebucht`,
        })
      );
    }

    // 2. Start maceration timer
    if (startMaceration) {
      const actualBatchComponents: FormulaComponent[] = sourceComponents.map((comp) => {
        const weighed = weighedById[comp.id];
        if (typeof weighed === 'number' && weighed > 0) {
          return { ...comp, weightGrams: Number(weighed.toFixed(3)) };
        }
        return { ...comp };
      });
      const macBatch: MacerationBatch = {
        id: generateId('mac'),
        stage: mode === 'concentrate' ? 'concentrate' : 'perfume',
        label: labelText,
        startDate: today,
        durationDays: Math.max(1, Math.min(365, Math.round(macerationDays) || 14)),
        notes: tr(language, {
          ru: `Собрано на весах: ${formatGrams(metrics.totalWeighed, 2, language)} (${weighedRows.length}/${metrics.totalCount} комп.)`,
          en: `Compounded on scale: ${formatGrams(metrics.totalWeighed, 2, language)} (${weighedRows.length}/${metrics.totalCount} items)`,
          it: `Composto su bilancia: ${formatGrams(metrics.totalWeighed, 2, language)}`,
          es: `Mezclado en báscula: ${formatGrams(metrics.totalWeighed, 2, language)}`,
          de: `Abgewogen: ${formatGrams(metrics.totalWeighed, 2, language)}`,
        }),
        acknowledged: false,
        variantId: activeVariant?.id,
        variantName: activeVariant
          ? activeVariant.name
          : tr(language, {
              ru: 'Основная формула',
              en: 'Main Formula',
              it: 'Formula principale',
              es: 'Fórmula principal',
              de: 'Hauptformel',
            }),
        components: actualBatchComponents,
      };
      patch.macerations = [macBatch, ...(project.macerations || [])];
      summaryActions.push(
        tr(language, {
          ru: `мацерация ${macBatch.durationDays} дн.`,
          en: `maceration ${macBatch.durationDays}d`,
          it: `macerazione ${macBatch.durationDays}g`,
          es: `maceración ${macBatch.durationDays}d`,
          de: `Mazeration ${macBatch.durationDays}T`,
        })
      );
    }

    // 3. Create journal log entry
    if (logJournal) {
      const lines = weighedRows.map((r) => {
        const deltaStr =
          Math.abs(r.deltaGrams) < 0.001
            ? '✓'
            : `${r.deltaGrams > 0 ? '+' : ''}${r.deltaGrams.toFixed(3)} ${gUnit}`;
        const bottleTag = r.linkedIng?.bottleLabel ? ` [${r.linkedIng.bottleLabel}]` : '';
        return `• ${r.comp.name}${bottleTag} (${r.comp.dilutionPercent}%): ${r.actualGrams.toFixed(3)} ${gUnit} (цель ${r.targetGrams.toFixed(3)} ${gUnit}, ${deltaStr})`;
      });
      const entry: JournalEntry = {
        id: generateId('jr'),
        date: today,
        trialLabel: `${tr(language, {
          ru: 'Сборка',
          en: 'Batch',
          it: 'Lotto',
          es: 'Lote',
          de: 'Charge',
        })}: ${labelText}`,
        verdict: 'promising',
        sectionId: 'trials',
        formulaSnapshotSummary: `${formatGrams(metrics.totalWeighed, 2, language)} · ${activeConcentration} · ${weighedRows.length} ${tr(
          language,
          { ru: 'комп.', en: 'items', it: 'comp.', es: 'comp.', de: 'Komp.' }
        )}`,
        content: [
          `${tr(language, {
            ru: 'Режим сборки:',
            en: 'Compounding mode:',
            it: 'Modalità:',
            es: 'Modo:',
            de: 'Modus:',
          })} ${
            mode === 'concentrate'
              ? tr(language, { ru: 'Концентрат', en: 'Concentrate', it: 'Concentrato', es: 'Concentrado', de: 'Konzentrat' })
              : tr(language, { ru: 'Готовый парфюм', en: 'Full Perfume', it: 'Profumo completo', es: 'Perfume completo', de: 'Fertiges Parfüm' })
          } · ${tr(language, {
            ru: 'Цель:',
            en: 'Target:',
            it: 'Target:',
            es: 'Meta:',
            de: 'Ziel:',
          })} ${formatGrams(metrics.totalTarget, 2, language)} → ${tr(language, {
            ru: 'Факт:',
            en: 'Actual:',
            it: 'Effettivo:',
            es: 'Real:',
            de: 'Ist:',
          })} ${formatGrams(metrics.totalWeighed, 3, language)}`,
          '',
          ...lines,
        ].join('\n'),
        updatedAt: today,
      };
      patch.journal = [entry, ...project.journal];
      summaryActions.push(
        tr(language, {
          ru: 'запись в журнале',
          en: 'journal logged',
          it: 'registrato in note',
          es: 'registrado en notas',
          de: 'Notiz erstellt',
        })
      );
    }

    // 4. Optional: sync formula weights to actual weighed values
    if (syncFormulaWeights) {
      const updatedComponents: FormulaComponent[] = sourceComponents.map((comp) => {
        const weighed = weighedById[comp.id];
        if (typeof weighed === 'number' && weighed > 0) {
          return { ...comp, weightGrams: Number(weighed.toFixed(3)) };
        }
        return comp;
      });
      if (activeVariant) {
        patch.variants = variants.map((v) =>
          v.id === activeVariant.id ? { ...v, components: updatedComponents } : v
        );
      } else {
        patch.components = updatedComponents;
      }
      summaryActions.push(
        tr(language, {
          ru: 'формула обновлена',
          en: 'formula updated',
          it: 'formula aggiornata',
          es: 'fórmula actualizada',
          de: 'Formel aktualisiert',
        })
      );
    }

    try {
      localStorage.removeItem(sessionKey);
    } catch {
      // ignore storage cleanup errors
    }

    if (onPatchProjectWithStock) {
      onPatchProjectWithStock(patch, deductionsToApply);
    } else {
      if (deductionsToApply && onDeductIngredientsStock) {
        onDeductIngredientsStock(deductionsToApply);
      }
      onPatchProject(patch, { discrete: true });
    }

    onToast?.(
      `${tr(language, {
        ru: 'Сборка завершена',
        en: 'Compounding completed',
        it: 'Composizione completata',
        es: 'Mezcla completada',
        de: 'Mischung abgeschlossen',
      })}${summaryActions.length > 0 ? `: ${summaryActions.join(' · ')}` : ''}`
    );
  };

  return (
    <div className="space-y-4">
      {/* Contextual Lab Bench Controls in Top Ribbon */}
      <RibbonToolbarPortal>
        {variants.length > 0 && onSelectVariantId && (
          <UnifiedSelect
            value={selectedVariantId || 'main'}
            onChange={(e) => onSelectVariantId(e.target.value === 'main' ? null : e.target.value)}
            aria-label={tr(language, {
              ru: 'Вариант формулы',
              en: 'Formula variant',
              it: 'Variante formula',
              es: 'Variante de fórmula',
              de: 'Formelvariante',
            })}
            className="rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] focus:border-[var(--theme-accent)] focus:outline-none max-w-[140px]"
          >
            <option value="main">
              {tr(language, { ru: 'Основная', en: 'Main', it: 'Principale', es: 'Principal', de: 'Hauptformel' })}
            </option>
            {variants.map((v, i) => (
              <option key={v.id} value={v.id}>
                #{i + 1} {v.name}
              </option>
            ))}
          </UnifiedSelect>
        )}

        {/* Mode Segmented Toggle: Concentrate vs Full Perfume */}
        <div
          className="inline-flex items-center rounded border border-[#E1DFDD] bg-[#F7F7F5] p-0.5 shrink-0"
          role="group"
        >
          <button
            type="button"
            onClick={() => handleModeChange('concentrate')}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
              mode === 'concentrate'
                ? 'bg-white text-[var(--theme-accent)] font-semibold shadow-2xs'
                : 'text-[#575955] hover:text-[#181917]'
            }`}
          >
            <FlaskConical className="h-3 w-3" />
            <span>
              {tr(language, { ru: 'Концентрат', en: 'Concentrate', it: 'Concentrato', es: 'Concentrado', de: 'Konzentrat' })}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('full')}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
              mode === 'full'
                ? 'bg-white text-[var(--theme-accent)] font-semibold shadow-2xs'
                : 'text-[#575955] hover:text-[#181917]'
            }`}
          >
            <Droplets className="h-3 w-3" />
            <span>
              {tr(language, { ru: 'Готовый парфюм', en: 'Full Perfume', it: 'Profumo', es: 'Perfume', de: 'Parfüm' })}
            </span>
          </button>
        </div>

        {/* Batch Target Mass Input + Quick Presets */}
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[11px] font-medium text-[#605E5C] whitespace-nowrap">
            {tr(language, { ru: 'Партия:', en: 'Batch:', it: 'Lotto:', es: 'Lote:', de: 'Charge:' })}
          </span>
          <NumericDraftInput
            showStepper
            stepperVariant="box"
            min={0.1}
            max={10000}
            step={1}
            shiftStep={10}
            value={targetBatchGrams}
            onChangeNumber={(next) =>
              updateSession(
                { targetBatchGrams: Math.max(0.1, next) },
                { coalesceKey: `comp-batch-${project.id}` }
              )
            }
            wrapperClassName="w-[74px]"
            className="font-semibold text-[var(--theme-accent)]"
            aria-label={tr(language, {
              ru: 'Целевая масса партии',
              en: 'Target batch weight',
              it: 'Peso target lotto',
              es: 'Peso objetivo lote',
              de: 'Zielgewicht Charge',
            })}
          />
          <span className="text-[11px] text-[#605E5C]">{gUnit}</span>
          <div className="hidden xl:inline-flex items-center gap-0.5 ml-0.5">
            {BATCH_PRESETS_G.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => updateSession({ targetBatchGrams: preset }, { discrete: true })}
                className={`rounded border px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums transition-colors ${
                  Math.abs(targetBatchGrams - preset) < 0.01
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                    : 'border-[#E1DFDD] bg-white text-[#575955] hover:border-[#D2D0CE] hover:text-[#181917]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <span className="h-5 w-px bg-[#E1DFDD] mx-0.5 shrink-0" aria-hidden="true" />

        {/* Weighing Order */}
        <UnifiedSelect
          value={order}
          onChange={(e) =>
            updateSession({ order: e.target.value as WeighingOrder }, { discrete: true })
          }
          aria-label={tr(language, {
            ru: 'Порядок взвешивания',
            en: 'Weighing order',
            it: 'Ordine di pesatura',
            es: 'Orden de pesaje',
            de: 'Wiege-Reihenfolge',
          })}
          className="rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] focus:border-[var(--theme-accent)] focus:outline-none"
        >
          <option value="base_to_top">
            {tr(language, { ru: 'База → Сердце → Верх', en: 'Base → Heart → Top', it: 'Fondo → Cuore → Testa', es: 'Fondo → Corazón → Salida', de: 'Basis → Herz → Kopf' })}
          </option>
          <option value="top_to_base">
            {tr(language, { ru: 'Верх → Сердце → База', en: 'Top → Heart → Base', it: 'Testa → Cuore → Fondo', es: 'Salida → Corazón → Fondo', de: 'Kopf → Herz → Basis' })}
          </option>
          <option value="heavy_to_light">
            {tr(language, { ru: 'От большего к меньшему', en: 'Heaviest first', it: 'Più pesanti prima', es: 'Mayor a menor', de: 'Größte zuerst' })}
          </option>
          <option value="light_to_heavy">
            {tr(language, { ru: 'Микродозы сначала', en: 'Micro-doses first', it: 'Microdosi prima', es: 'Microdosis primero', de: 'Mikrodosen zuerst' })}
          </option>
          <option value="formula">
            {tr(language, { ru: 'Порядок формулы', en: 'Formula order', it: 'Ordine formula', es: 'Orden de fórmula', de: 'Formelreihenfolge' })}
          </option>
        </UnifiedSelect>

        {/* Scale Readout Mode: Tare vs Cumulative */}
        <div
          className="inline-flex items-center rounded border border-[#E1DFDD] bg-[#F7F7F5] p-0.5 shrink-0"
          role="group"
          title={tr(language, {
            ru: 'Тара — обнулять весы после каждого шага; Накопит. — видеть суммарное показание на весах',
            en: 'Tare — zero scale each step; Cumulative — running scale total without taring',
            it: 'Tara — azzera a ogni passo; Cumulativo — peso totale progressivo',
            es: 'Tara — poner a cero en cada paso; Acumulado — peso total progresivo',
            de: 'Tara — pro Schritt nullen; Kumulativ — laufendes Gesamtgewicht',
          })}
        >
          <button
            type="button"
            onClick={() => updateSession({ scaleMode: 'tare' }, { discrete: true })}
            className={`rounded px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
              scaleMode === 'tare'
                ? 'bg-white text-[var(--theme-accent)] font-semibold shadow-2xs'
                : 'text-[#575955] hover:text-[#181917]'
            }`}
          >
            {tr(language, { ru: 'Тара', en: 'Tare', it: 'Tara', es: 'Tara', de: 'Tara' })}
          </button>
          <button
            type="button"
            onClick={() => updateSession({ scaleMode: 'cumulative' }, { discrete: true })}
            className={`rounded px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
              scaleMode === 'cumulative'
                ? 'bg-white text-[var(--theme-accent)] font-semibold shadow-2xs'
                : 'text-[#575955] hover:text-[#181917]'
            }`}
          >
            {tr(language, { ru: 'Накопит.', en: 'Cumulative', it: 'Cumulativo', es: 'Acumulado', de: 'Kumulativ' })}
          </button>
        </div>

        {/* Reset Session */}
        <button
          type="button"
          onClick={handleResetSession}
          disabled={metrics.doneCount === 0 && Object.keys(weighedById).length === 0}
          className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#575955] hover:bg-[#F3F2F1] hover:text-[#181917] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{tr(language, { ru: 'Сбросить', en: 'Reset', it: 'Azzera', es: 'Reiniciar', de: 'Zurücksetzen' })}</span>
        </button>
      </RibbonToolbarPortal>

      {/* Empty Formula State */}
      {compoundingRows.length === 0 ? (
        <div className="rounded-lg border border-[#E4E4E0] bg-white px-6 py-14 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-[#E4E4E0] bg-[#FAF9F8] text-[var(--theme-accent)]">
            <Scale className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-[#181917]">
            {tr(language, {
              ru: 'Нет компонентов для сборки',
              en: 'No components ready for compounding',
              it: 'Nessun componente pronto per la composizione',
              es: 'No hay componentes listos para mezclar',
              de: 'Keine Rohstoffe zum Mischen vorhanden',
            })}
          </h3>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-[#6B6D68]">
            {tr(language, {
              ru: 'Добавьте ароматические компоненты во вкладке «Ингредиенты» с ненулевой массой, чтобы перейти к пошаговому взвешиванию на весах.',
              en: 'Add aromatic materials with a positive mass in the Ingredients tab to start guided step-by-step compounding on your scale.',
              it: 'Aggiungi materie prime nella scheda Ingredienti per avviare la pesatura guidata.',
              es: 'Añade materiales en la pestaña Ingredientes para iniciar el pesaje guiado.',
              de: 'Füge Rohstoffe im Tab Rohstoffe hinzu, um das schrittweise Abwiegen zu starten.',
            })}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onChangeTab('ingredients')}
              className="inline-flex items-center gap-1.5 rounded bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] transition-colors"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>
                {tr(language, {
                  ru: 'Перейти к ингредиентам',
                  en: 'Go to Ingredients',
                  it: 'Vai agli Ingredienti',
                  es: 'Ir a Ingredientes',
                  de: 'Zu den Rohstoffen',
                })}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* 1. Precision Bench Telemetry Strip */}
          <div className="rounded-lg border border-[#E4E4E0] bg-white overflow-hidden">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#EDEBE9]">
              <div className="px-4 py-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#6B6D68]">
                  <span>
                    {tr(language, {
                      ru: 'Прогресс сборки',
                      en: 'Compounding progress',
                      it: 'Avanzamento',
                      es: 'Progreso de mezcla',
                      de: 'Mischfortschritt',
                    })}
                  </span>
                  <span className="font-mono font-semibold text-[var(--theme-accent)] tabular-nums">
                    {metrics.progressPct}%
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-lg font-semibold text-[#181917]">{metrics.doneCount}</span>
                  <span className="text-xs text-[#787A74]">/ {metrics.totalCount}</span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-[#EEEEEC]">
                  <div
                    style={{ width: `${metrics.progressPct}%` }}
                    className="h-full bg-[var(--theme-accent)] transition-all duration-200"
                  />
                </div>
              </div>

              <div className="px-4 py-3 space-y-1">
                <div className="text-[11px] text-[#6B6D68]">
                  {tr(language, {
                    ru: 'Цель партии',
                    en: 'Target batch',
                    it: 'Lotto target',
                    es: 'Meta del lote',
                    de: 'Zielcharge',
                  })}
                </div>
                <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-lg font-semibold text-[#181917]">
                    {metrics.totalTarget.toFixed(2)}
                  </span>
                  <span className="text-xs text-[#787A74]">{gUnit}</span>
                </div>
                <div className="text-[11px] text-[#6B6D68] font-mono tabular-nums">
                  ×{scaleMultiplier.toFixed(2)} · {activeConcentration}
                </div>
              </div>

              <div className="px-4 py-3 space-y-1">
                <div className="text-[11px] text-[#6B6D68]">
                  {tr(language, {
                    ru: 'Отмерено на весах',
                    en: 'Weighed on scale',
                    it: 'Pesato su bilancia',
                    es: 'Pesado en báscula',
                    de: 'Auf Waage abgewogen',
                  })}
                </div>
                <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-lg font-semibold text-[var(--theme-accent)]">
                    {metrics.totalWeighed.toFixed(3)}
                  </span>
                  <span className="text-xs text-[#787A74]">{gUnit}</span>
                </div>
                <div className="text-[11px] font-mono tabular-nums">
                  {metrics.totalWeighed === 0 ? (
                    <span className="text-[#787A74]">—</span>
                  ) : Math.abs(metrics.totalDelta) < 0.005 ? (
                    <span className="text-[#15803D]">
                      {tr(language, { ru: 'Точно по рецепту', en: 'On target', it: 'Preciso', es: 'Exacto', de: 'Exakt' })}
                    </span>
                  ) : (
                    <span className="text-[#B45309]">
                      Δ {metrics.totalDelta > 0 ? '+' : ''}
                      {metrics.totalDelta.toFixed(3)} {gUnit}
                    </span>
                  )}
                </div>
              </div>

              <div className="px-4 py-3 space-y-1">
                <div className="text-[11px] text-[#6B6D68]">
                  {tr(language, {
                    ru: 'Готовность склада',
                    en: 'Inventory readiness',
                    it: 'Disponibilità magazzino',
                    es: 'Disponibilidad stock',
                    de: 'Lagerbereitschaft',
                  })}
                </div>
                {metrics.shortageCount > 0 ? (
                  <>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#B91C1C]">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>
                        {tr(language, {
                          ru: `Нехватка: ${metrics.shortageCount} поз.`,
                          en: `Shortage: ${metrics.shortageCount} items`,
                          it: `Carenza: ${metrics.shortageCount} voci`,
                          es: `Déficit: ${metrics.shortageCount} ítems`,
                          de: `Engpass: ${metrics.shortageCount} Pos.`,
                        })}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#6B6D68]">
                      {tr(language, {
                        ru: 'Проверьте выделенные строки ниже',
                        en: 'Check highlighted rows below',
                        it: 'Verifica le righe evidenziate',
                        es: 'Revisa las filas marcadas',
                        de: 'Markierte Zeilen unten prüfen',
                      })}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#15803D]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        {tr(language, {
                          ru: 'Сырьё готово',
                          en: 'Materials ready',
                          it: 'Materiali pronti',
                          es: 'Materiales listos',
                          de: 'Rohstoffe bereit',
                        })}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#6B6D68]">
                      {metrics.missingCatalogCount > 0
                        ? tr(language, {
                            ru: `${metrics.missingCatalogCount} без привязки к складу`,
                            en: `${metrics.missingCatalogCount} not linked to stock`,
                            it: `${metrics.missingCatalogCount} non collegati`,
                            es: `${metrics.missingCatalogCount} sin vincular`,
                            de: `${metrics.missingCatalogCount} nicht verknüpft`,
                          })
                        : tr(language, {
                            ru: 'Все позиции есть на складе',
                            en: 'All linked items in stock',
                            it: 'Tutti in magazzino',
                            es: 'Todos en stock',
                            de: 'Alle Positionen vorrätig',
                          })}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* 2. Asymmetric Lab Bench: Active Step Console + Batch Completion Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start">
            {/* Left: Active Step Precision Scale Focus */}
            {activeRow && (
              <div className="rounded-lg border border-[#E4E4E0] bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B6D68] tabular-nums">
                      <span className="font-mono font-semibold text-[var(--theme-accent)]">
                        {tr(language, {
                          ru: `Шаг ${activeRow.stepIdx + 1} из ${compoundingRows.length}`,
                          en: `Step ${activeRow.stepIdx + 1} of ${compoundingRows.length}`,
                          it: `Passo ${activeRow.stepIdx + 1} di ${compoundingRows.length}`,
                          es: `Paso ${activeRow.stepIdx + 1} de ${compoundingRows.length}`,
                          de: `Schritt ${activeRow.stepIdx + 1} von ${compoundingRows.length}`,
                        })}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{getNoteTierLabel(activeRow.comp.tier, language)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getOlfactoryFamilyShort(activeRow.comp.family, language)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{activeRow.comp.dilutionPercent}%</span>
                    </div>

                    <h2 className="text-xl font-semibold text-[#181917] tracking-tight">
                      {activeRow.comp.name}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#575955]">
                      {activeRow.linkedIng?.bottleLabel && (
                        <span className="inline-flex items-center gap-1 font-mono font-medium text-[var(--theme-accent)]">
                          <Tag className="h-3 w-3 shrink-0" />
                          <span>{activeRow.linkedIng.bottleLabel}</span>
                        </span>
                      )}
                      {activeRow.linkedIng?.storageLocation && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0 text-[#787A74]" />
                          <span>{activeRow.linkedIng.storageLocation}</span>
                        </span>
                      )}
                      {activeRow.availableGrams !== null && (
                        <span
                          className={`font-mono tabular-nums ${
                            activeRow.deficitGrams > 0 ? 'font-semibold text-[#B91C1C]' : 'text-[#6B6D68]'
                          }`}
                        >
                          {tr(language, { ru: 'Остаток:', en: 'Stock:', it: 'Stock:', es: 'Stock:', de: 'Bestand:' })}{' '}
                          {formatGrams(activeRow.availableGrams, 2, language)}
                          {activeRow.deficitGrams > 0 &&
                            ` (${tr(language, { ru: 'не хватает', en: 'short', it: 'mancano', es: 'falta', de: 'fehlt' })} ${formatGrams(
                              activeRow.deficitGrams,
                              2,
                              language
                            )})`}
                        </span>
                      )}
                    </div>
                  </div>

                  {activeRow.isChecked && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] shrink-0">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        {tr(language, { ru: 'Отмерено', en: 'Weighed', it: 'Pesato', es: 'Pesado', de: 'Abgewogen' })}
                      </span>
                    </span>
                  )}
                </div>

                {/* Precision Scale Readout + Actual Entry */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-[#EDEBE9] bg-[#FAF9F8] p-4">
                  <div className="space-y-1">
                    <div className="text-[11px] font-medium text-[#6B6D68]">
                      {scaleMode === 'cumulative'
                        ? tr(language, {
                            ru: 'Довести показание весов до',
                            en: 'Pour until scale reads',
                            it: 'Porta la bilancia a',
                            es: 'Verter hasta que la báscula marque',
                            de: 'Auffüllen bis Waage anzeigt',
                          })
                        : tr(language, {
                            ru: 'Целевая навеска (после тары)',
                            en: 'Target weight (after tare)',
                            it: 'Peso target (dopo tara)',
                            es: 'Peso objetivo (tras tara)',
                            de: 'Zielgewicht (nach Tara)',
                          })}
                    </div>
                    <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                      <span className="text-3xl font-bold text-[#181917]">
                        {scaleMode === 'cumulative'
                          ? activeRow.cumulativeTarget.toFixed(3)
                          : activeRow.targetGrams.toFixed(3)}
                      </span>
                      <span className="text-sm font-medium text-[#6B6D68]">{gUnit}</span>
                    </div>
                    <div className="text-[11px] text-[#6B6D68] font-mono tabular-nums">
                      {scaleMode === 'cumulative'
                        ? `+${activeRow.targetGrams.toFixed(3)} ${gUnit} · ~${activeRow.approxDrops} ${tr(
                            language,
                            { ru: 'кап.', en: 'drops', it: 'gocce', es: 'gotas', de: 'Tr.' }
                          )}`
                        : `~${activeRow.approxDrops} ${tr(language, {
                            ru: 'капель (ориентир)',
                            en: 'drops (approx.)',
                            it: 'gocce (circa)',
                            es: 'gotas (aprox.)',
                            de: 'Tropfen (ca.)',
                          })}`}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-[#6B6D68]">
                      {tr(language, {
                        ru: 'Фактически отмерено на весах',
                        en: 'Actual weighed on scale',
                        it: 'Peso effettivo su bilancia',
                        es: 'Peso real en báscula',
                        de: 'Tatsächlich abgewogen',
                      })}
                    </label>
                    <div className="flex items-center gap-2">
                      <NumericDraftInput
                        showStepper
                        stepperVariant="box"
                        min={0}
                        step={0.01}
                        shiftStep={0.1}
                        value={
                          typeof weighedById[activeRow.comp.id] === 'number'
                            ? weighedById[activeRow.comp.id]
                            : activeRow.targetGrams
                        }
                        onChangeNumber={(nextVal) => handleSetActual(activeRow.comp.id, nextVal, true)}
                        wrapperClassName="w-36 h-9"
                        className="text-base font-semibold text-[var(--theme-accent)]"
                      />
                      <span className="text-xs font-mono text-[#6B6D68]">{gUnit}</span>
                      {typeof weighedById[activeRow.comp.id] === 'number' &&
                        Math.abs(activeRow.deltaGrams) >= 0.001 && (
                        <button
                          type="button"
                          onClick={() => handleSetActual(activeRow.comp.id, activeRow.targetGrams, true, true)}
                          className="text-[11px] font-medium text-[#6B6D68] hover:text-[var(--theme-accent)] underline underline-offset-2"
                        >
                          {tr(language, { ru: 'Точно', en: 'Exact', it: 'Esatto', es: 'Exacto', de: 'Exakt' })}
                        </button>
                        )}
                    </div>

                    {/* Smart Over-Pour Rescale Helper */}
                    {activeRow.hasActual && activeRow.actualGrams > activeRow.targetGrams * 1.005 && (
                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-medium text-[#B45309] tabular-nums">
                          {tr(language, { ru: 'Перелив', en: 'Over-pour', it: 'Eccesso', es: 'Exceso', de: 'Überdos.' })}{' '}
                          +{activeRow.deltaGrams.toFixed(3)} {gUnit}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOverpourRescale(activeRow)}
                          className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-0.5 text-[11px] font-medium text-[var(--theme-accent)] hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] transition-colors"
                        >
                          <Scaling className="h-3 w-3 shrink-0" />
                          <span>
                            {tr(language, {
                              ru: `Подогнать партию (→ ${(
                                targetBatchGrams *
                                (activeRow.actualGrams / activeRow.targetGrams)
                              ).toFixed(1)} ${gUnit})`,
                              en: `Rescale batch (→ ${(
                                targetBatchGrams *
                                (activeRow.actualGrams / activeRow.targetGrams)
                              ).toFixed(1)} ${gUnit})`,
                              it: `Adatta lotto (→ ${(
                                targetBatchGrams *
                                (activeRow.actualGrams / activeRow.targetGrams)
                              ).toFixed(1)} ${gUnit})`,
                              es: `Ajustar lote (→ ${(
                                targetBatchGrams *
                                (activeRow.actualGrams / activeRow.targetGrams)
                              ).toFixed(1)} ${gUnit})`,
                              de: `Charge anpassen (→ ${(
                                targetBatchGrams *
                                (activeRow.actualGrams / activeRow.targetGrams)
                              ).toFixed(1)} ${gUnit})`,
                            })}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {activeRow.comp.note && (
                  <p className="text-xs text-[#575955] leading-relaxed">
                    {activeRow.comp.note}
                  </p>
                )}

                {/* Step Navigation Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#EDEBE9]">
                  <button
                    type="button"
                    onClick={() => handleStepNav(-1)}
                    disabled={activeRow.stepIdx === 0}
                    className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] disabled:opacity-40 transition-colors"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{tr(language, { ru: 'Назад', en: 'Previous', it: 'Indietro', es: 'Anterior', de: 'Zurück' })}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStepNav(1)}
                      disabled={activeRow.stepIdx >= compoundingRows.length - 1}
                      className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs font-medium text-[#575955] hover:bg-[#F3F2F1] hover:text-[#181917] disabled:opacity-40 transition-colors"
                    >
                      <span>{tr(language, { ru: 'Пропустить', en: 'Skip', it: 'Salta', es: 'Omitir', de: 'Überspringen' })}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleConfirmActiveAndAdvance}
                      className="inline-flex items-center gap-1.5 rounded bg-[var(--theme-accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] transition-colors"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>
                        {activeRow.stepIdx >= compoundingRows.length - 1
                          ? tr(language, { ru: 'Отмерил', en: 'Mark Weighed', it: 'Pesato', es: 'Pesado', de: 'Abgewogen' })
                          : tr(language, { ru: 'Отмерил · Далее', en: 'Weighed · Next', it: 'Pesato · Avanti', es: 'Pesado · Siguiente', de: 'Abgewogen · Weiter' })}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Right: Finalize Compounded Batch Panel */}
            <aside className="rounded-lg border border-[#E4E4E0] bg-[#FAF9F8] p-4 space-y-3.5">
              <div>
                <h3 className="text-xs font-semibold text-[#181917]">
                  {tr(language, {
                    ru: 'Завершение сборки партии',
                    en: 'Finalize Compounded Batch',
                    it: 'Completa lotto',
                    es: 'Finalizar lote mezclado',
                    de: 'Charge abschließen',
                  })}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#6B6D68]">
                  {tr(language, {
                    ru: 'Списание остатков, таймер мацерации и запись в журнал одним действием',
                    en: 'Deduct inventory, start maceration timer, and log batch notes in one step',
                    it: 'Scarica scorte, avvia macerazione e registra note',
                    es: 'Descuenta stock, inicia maceración y guarda notas',
                    de: 'Bestand abbuchen, Mazeration starten & protokollieren',
                  })}
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#575955] mb-1">
                  {tr(language, {
                    ru: 'Подпись флакона / партии',
                    en: 'Bottle / batch label',
                    it: 'Etichetta flacone / lotto',
                    es: 'Etiqueta de frasco / lote',
                    de: 'Flakon- / Chargenbezeichnung',
                  })}
                </label>
                <input
                  type="text"
                  data-studio-undo="true"
                  value={batchLabel}
                  onChange={(e) =>
                    updateSession(
                      { batchLabel: e.target.value },
                      { coalesceKey: `comp-label-${project.id}` }
                    )
                  }
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                />
              </div>

              <div className="space-y-2 text-xs text-[#323130]">
                {(onPatchProjectWithStock || onDeductIngredientsStock) && (
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={deductStock}
                      onChange={(e) =>
                        updateSession({ deductStock: e.target.checked }, { discrete: true })
                      }
                      className="mt-0.5 accent-[var(--theme-accent)]"
                    />
                    <span className="leading-snug">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <PackageMinus className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                        <span>
                          {tr(language, {
                            ru: 'Списать отмеренное со склада',
                            en: 'Deduct weighed stock',
                            it: 'Scarica dal magazzino',
                            es: 'Descontar del stock',
                            de: 'Vom Lager abbuchen',
                          })}
                        </span>
                      </span>
                      {metrics.deductions.length > 0 && (
                        <span className="block text-[10.5px] font-mono text-[#6B6D68] tabular-nums">
                          {metrics.deductions.length}{' '}
                          {tr(language, { ru: 'поз.', en: 'items', it: 'voci', es: 'ítems', de: 'Pos.' })} ·{' '}
                          {formatGrams(metrics.deductibleTotalGrams, 2, language)}
                        </span>
                      )}
                    </span>
                  </label>
                )}

                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={startMaceration}
                      onChange={(e) =>
                        updateSession({ startMaceration: e.target.checked }, { discrete: true })
                      }
                      className="accent-[var(--theme-accent)]"
                    />
                    <Clock className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                    <span className="font-medium">
                      {tr(language, {
                        ru: 'Запустить таймер мацерации',
                        en: 'Start maceration timer',
                        it: 'Avvia timer macerazione',
                        es: 'Iniciar temporizador de maceración',
                        de: 'Mazerations-Timer starten',
                      })}
                    </span>
                  </label>
                  {startMaceration && (
                    <div className="pl-6 flex items-center gap-1.5">
                      <NumericDraftInput
                        showStepper
                        stepperVariant="box"
                        min={1}
                        max={365}
                        step={7}
                        shiftStep={14}
                        value={macerationDays}
                        onChangeNumber={(next) =>
                          updateSession(
                            { macerationDays: Math.max(1, Math.round(next)) },
                            { coalesceKey: `comp-days-${project.id}` }
                          )
                        }
                        wrapperClassName="w-20"
                      />
                      <span className="text-[11px] text-[#6B6D68]">
                        {tr(language, { ru: 'дн.', en: 'days', it: 'gg', es: 'días', de: 'Tage' })}
                      </span>
                      {[7, 14, 30].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => updateSession({ macerationDays: d }, { discrete: true })}
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] tabular-nums transition-colors ${
                            macerationDays === d
                              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                              : 'border-[#E1DFDD] bg-white text-[#575955] hover:border-[#D2D0CE]'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={logJournal}
                    onChange={(e) =>
                      updateSession({ logJournal: e.target.checked }, { discrete: true })
                    }
                    className="accent-[var(--theme-accent)]"
                  />
                  <NotebookPen className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                  <span className="font-medium">
                    {tr(language, {
                      ru: 'Создать запись в «Записях»',
                      en: 'Log batch in Notes',
                      it: 'Salva nelle Note',
                      es: 'Registrar en Notas',
                      de: 'In Notizen protokollieren',
                    })}
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncFormulaWeights}
                    onChange={(e) =>
                      updateSession({ syncFormulaWeights: e.target.checked }, { discrete: true })
                    }
                    className="accent-[var(--theme-accent)]"
                  />
                  <Layers className="h-3.5 w-3.5 text-[#6B6D68] shrink-0" />
                  <span>
                    {tr(language, {
                      ru: 'Обновить веса формулы по факту',
                      en: 'Sync formula to actual weights',
                      it: 'Aggiorna formula con pesi reali',
                      es: 'Sincronizar fórmula al peso real',
                      de: 'Formel an Ist-Gewichte anpassen',
                    })}
                  </span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleFinalizeCompounding}
                disabled={metrics.totalWeighed <= 0}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-45 transition-colors"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {tr(language, {
                    ru: `Завершить сборку (${metrics.doneCount}/${metrics.totalCount})`,
                    en: `Complete Batch (${metrics.doneCount}/${metrics.totalCount})`,
                    it: `Completa lotto (${metrics.doneCount}/${metrics.totalCount})`,
                    es: `Completar mezcla (${metrics.doneCount}/${metrics.totalCount})`,
                    de: `Mischung abschließen (${metrics.doneCount}/${metrics.totalCount})`,
                  })}
                </span>
              </button>
            </aside>
          </div>

          {/* 3. Full Compounding Weighing Checklist Table */}
          <div className="rounded-lg border border-[#E4E4E0] bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E4E4E0] bg-[#FAF9F8] text-[11px] font-semibold text-[#605E5C]">
                    <th className="w-10 py-2 pl-3 pr-1 text-center">✓</th>
                    <th className="w-9 py-2 px-1 text-center font-mono">#</th>
                    <th className="py-2 px-2">
                      {tr(language, {
                        ru: 'Компонент · Флакон · Хранение',
                        en: 'Component · Bottle · Storage',
                        it: 'Componente · Flacone · Posizione',
                        es: 'Componente · Frasco · Almacén',
                        de: 'Rohstoff · Flasche · Lagerort',
                      })}
                    </th>
                    <th className="py-2 px-2">{tr(language, { ru: 'Нота', en: 'Tier', it: 'Nota', es: 'Nota', de: 'Note' })}</th>
                    <th className="py-2 px-2 text-right">{tr(language, { ru: 'Разв.', en: 'Dil.', it: 'Dil.', es: 'Dil.', de: 'Verd.' })}</th>
                    <th className="py-2 px-2 text-right">
                      {tr(language, { ru: `Цель (${gUnit})`, en: `Target (${gUnit})`, it: `Target (${gUnit})`, es: `Meta (${gUnit})`, de: `Ziel (${gUnit})` })}
                    </th>
                    {scaleMode === 'cumulative' && (
                      <th className="py-2 px-2 text-right text-[var(--theme-accent)]">
                        {tr(language, { ru: `На весах (${gUnit})`, en: `Scale (${gUnit})`, it: `Bilancia (${gUnit})`, es: `Báscula (${gUnit})`, de: `Waage (${gUnit})` })}
                      </th>
                    )}
                    <th className="py-2 px-2 text-right">
                      {tr(language, { ru: `Факт (${gUnit})`, en: `Actual (${gUnit})`, it: `Reale (${gUnit})`, es: `Real (${gUnit})`, de: `Ist (${gUnit})` })}
                    </th>
                    <th className="py-2 pl-2 pr-3 text-right">Δ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDEBE9]">
                  {compoundingRows.map((row) => {
                    const isActive = activeRow?.comp.id === row.comp.id;
                    return (
                      <tr
                        key={row.comp.id}
                        onClick={() => setActiveComponentId(row.comp.id)}
                        className={`cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[var(--theme-accent-soft)]/55'
                            : row.isChecked
                              ? 'bg-[#FAFBF9] opacity-80 hover:opacity-100'
                              : 'hover:bg-[#FAF9F8]'
                        }`}
                      >
                        <td
                          className="py-2 pl-3 pr-1 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleRowChecked(row);
                          }}
                        >
                          <button
                            type="button"
                            aria-label={tr(language, {
                              ru: `Отметить ${row.comp.name}`,
                              en: `Toggle ${row.comp.name}`,
                              it: `Segna ${row.comp.name}`,
                              es: `Marcar ${row.comp.name}`,
                              de: `${row.comp.name} abhaken`,
                            })}
                            className={`inline-flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                              row.isChecked
                                ? 'border-[#15803D] bg-[#15803D] text-white'
                                : 'border-[#D2D0CE] bg-white text-transparent hover:border-[var(--theme-accent)]'
                            }`}
                          >
                            <Check className="h-3 w-3" />
                          </button>
                        </td>

                        <td className="py-2 px-1 text-center font-mono text-[11px] text-[#787A74] tabular-nums">
                          {row.stepIdx + 1}
                        </td>

                        <td className="py-2 px-2">
                          <div className="flex flex-col gap-0.5">
                            <span
                              className={`font-semibold ${
                                row.isChecked ? 'line-through text-[#6B6D68]' : 'text-[#181917]'
                              }`}
                            >
                              {row.comp.name}
                            </span>
                            <div className="flex flex-wrap items-center gap-x-2 text-[10.5px] text-[#6B6D68]">
                              {row.linkedIng?.bottleLabel && (
                                <span className="font-mono font-medium text-[var(--theme-accent)]">
                                  [{row.linkedIng.bottleLabel}]
                                </span>
                              )}
                              {row.linkedIng?.storageLocation && (
                                <span>{row.linkedIng.storageLocation}</span>
                              )}
                              {row.deficitGrams > 0 && (
                                <span className="inline-flex items-center gap-1 font-medium text-[#B91C1C]">
                                  <AlertTriangle className="h-3 w-3 shrink-0" />
                                  <span>
                                    {tr(language, { ru: 'Не хватает', en: 'Short', it: 'Mancano', es: 'Falta', de: 'Fehlt' })}{' '}
                                    {formatGrams(row.deficitGrams, 2, language)}
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-2 px-2 text-[#575955] whitespace-nowrap">
                          {getNoteTierShort(row.comp.tier, language)}
                        </td>

                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#575955]">
                          {row.comp.dilutionPercent}%
                        </td>

                        <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums text-[#181917]">
                          {row.targetGrams.toFixed(3)}
                        </td>

                        {scaleMode === 'cumulative' && (
                          <td className="py-2 px-2 text-right font-mono font-semibold tabular-nums text-[var(--theme-accent)]">
                            {row.cumulativeTarget.toFixed(3)}
                          </td>
                        )}

                        <td
                          className="py-1.5 px-2 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <NumericDraftInput
                            showStepper
                            stepperVariant="box"
                            emptyWhenZero={!row.hasActual}
                            placeholder={row.targetGrams.toFixed(2)}
                            min={0}
                            step={0.01}
                            shiftStep={0.1}
                            value={row.hasActual ? row.actualGrams : 0}
                            onChangeNumber={(nextVal) => handleSetActual(row.comp.id, nextVal, nextVal > 0)}
                            wrapperClassName="w-[86px]"
                            className="font-medium text-[var(--theme-accent)]"
                          />
                        </td>

                        <td className="py-2 pl-2 pr-3 text-right font-mono text-[11px] tabular-nums whitespace-nowrap">
                          {!row.hasActual ? (
                            <span className="text-[#8A8886]">—</span>
                          ) : Math.abs(row.deltaGrams) < 0.001 ? (
                            <span className="text-[#15803D] font-medium">✓</span>
                          ) : (
                            <span className={row.deltaGrams > 0 ? 'text-[#B45309] font-medium' : 'text-[#185ABD] font-medium'}>
                              {row.deltaGrams > 0 ? '+' : ''}
                              {row.deltaGrams.toFixed(3)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[#E4E4E0] bg-[#FAF9F8] text-xs font-semibold text-[#181917] tabular-nums">
                    <td colSpan={5} className="py-2.5 pl-3 pr-2 text-[#575955]">
                      {tr(language, {
                        ru: `Итого (${metrics.doneCount} из ${metrics.totalCount} отмерено)`,
                        en: `Total (${metrics.doneCount} of ${metrics.totalCount} weighed)`,
                        it: `Totale (${metrics.doneCount} di ${metrics.totalCount} pesati)`,
                        es: `Total (${metrics.doneCount} de ${metrics.totalCount} pesados)`,
                        de: `Gesamt (${metrics.doneCount} von ${metrics.totalCount} abgewogen)`,
                      })}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono">
                      {metrics.totalTarget.toFixed(3)}
                    </td>
                    {scaleMode === 'cumulative' && (
                      <td className="py-2.5 px-2 text-right font-mono text-[var(--theme-accent)]">
                        {metrics.totalTarget.toFixed(3)}
                      </td>
                    )}
                    <td className="py-2.5 px-2 text-right font-mono text-[var(--theme-accent)]">
                      {metrics.totalWeighed.toFixed(3)}
                    </td>
                    <td className="py-2.5 pl-2 pr-3 text-right font-mono text-[11px]">
                      {metrics.totalWeighed === 0 ? (
                        <span className="text-[#8A8886]">—</span>
                      ) : Math.abs(metrics.totalDelta) < 0.001 ? (
                        <span className="text-[#15803D]">✓</span>
                      ) : (
                        <span className="text-[#B45309]">
                          {metrics.totalDelta > 0 ? '+' : ''}
                          {metrics.totalDelta.toFixed(3)}
                        </span>
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
