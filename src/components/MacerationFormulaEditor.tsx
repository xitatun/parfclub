import {
  Check,
  FlaskConical,
  GitBranch,
  History,
  PackageMinus,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getNoteTierShort } from '../data/constants';
import { tr } from '../data/i18n';
import type {
  AppLanguage,
  FormulaComponent,
  Ingredient,
  MacerationAdjustmentLog,
  MacerationBatch,
  NoteTier,
  PerfumeProject,
  ProjectFormulaVariant,
  ProjectRevision,
} from '../types/perfume';
import {
  calculateFormulaSummary,
  formatGrams,
  formatPercent,
  getIngredientCostPerGram,
  getIngredientStockGrams,
} from '../utils/calculations';
import {
  compareFormulaComponents,
  formatCurrentTimeHHMM,
  getNextRevisionVersionCode,
  syncRevisionsToJournal,
} from '../utils/revisions';
import { generateId, todayIsoDate } from '../utils/storage';
import { NumericDraftInput } from './NumericDraftInput';
import { UnifiedSelect } from './UnifiedSelect';

type ApplyTargetMode = 'update_variant' | 'new_variant' | 'batch_only';

interface MacerationFormulaEditorProps {
  project: PerfumeProject;
  batch: MacerationBatch;
  ingredients: Ingredient[];
  language: AppLanguage;
  onPatchProject: (
    patch: Partial<PerfumeProject>,
    options?: { discrete?: boolean; coalesceKey?: string }
  ) => void;
  onPatchProjectWithStock?: (
    patch: Partial<PerfumeProject>,
    deductions?: Array<{ ingredientId: string; gramsUsed: number }>
  ) => void;
  onSelectVariantId?: (variantId: string | null) => void;
  onDeductIngredientsStock?: (deductions: Array<{ ingredientId: string; gramsUsed: number }>) => void;
  onClose: () => void;
  onToast?: (message: string) => void;
}

const TIER_DOT_CLASS: Record<NoteTier, string> = {
  top: 'bg-[#D97706]',
  heart: 'bg-[#DB2777]',
  base: 'bg-[#92400E]',
  solvent: 'bg-[#64748B]',
};

export function MacerationFormulaEditor({
  project,
  batch,
  ingredients,
  language,
  onPatchProject,
  onPatchProjectWithStock,
  onSelectVariantId,
  onDeductIngredientsStock,
  onClose,
  onToast,
}: MacerationFormulaEditorProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const variants = project.variants || [];

  useEffect(() => {
    rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [batch.id]);
  const mainFormulaLabel = tr(language, {
    ru: 'Основная формула',
    en: 'Main Formula',
    it: 'Formula principale',
    es: 'Fórmula principal',
    de: 'Hauptformel',
  });
  const gUnit = tr(language, { ru: 'г', en: 'g', it: 'g', es: 'g', de: 'g' });

  const initialVariantId =
    batch.variantId && variants.some((v) => v.id === batch.variantId) ? batch.variantId : 'main';

  const resolveVariantComponents = (varId: string): FormulaComponent[] => {
    if (varId !== 'main') {
      const found = variants.find((v) => v.id === varId);
      if (found) return structuredClone(found.components);
    }
    return structuredClone(project.components);
  };

  const baselineComponents = useMemo<FormulaComponent[]>(() => {
    if (batch.components && batch.components.length > 0) {
      return structuredClone(batch.components);
    }
    return resolveVariantComponents(initialVariantId);
  }, [batch.id]);

  const [linkedVariantId, setLinkedVariantId] = useState<string>(initialVariantId);
  const [draftComponents, setDraftComponents] = useState<FormulaComponent[]>(() =>
    structuredClone(baselineComponents)
  );
  const [applyMode, setApplyMode] = useState<ApplyTargetMode>('update_variant');
  const [newVariantName, setNewVariantName] = useState(() => {
    const nextNum = variants.length + 1;
    return tr(language, {
      ru: `Вариант ${nextNum} (правка из мацерации)`,
      en: `Variant ${nextNum} (maceration tweak)`,
      it: `Variante ${nextNum} (modifica macerazione)`,
      es: `Variante ${nextNum} (ajuste maceración)`,
      de: `Variante ${nextNum} (Mazerations-Anpassung)`,
    });
  });
  const [tweakNote, setTweakNote] = useState('');
  const [saveRevisionAndJournal, setSaveRevisionAndJournal] = useState(true);
  const [restartTimerFromToday, setRestartTimerFromToday] = useState(false);
  const [deductAddedFromStock, setDeductAddedFromStock] = useState(false);

  // Add component inline controls
  const [addIngId, setAddIngId] = useState('');
  const [addCustomName, setAddCustomName] = useState('');
  const [addTier, setAddTier] = useState<NoteTier>('heart');
  const [addDilution, setAddDilution] = useState<number>(100);
  const [addGrams, setAddGrams] = useState<number>(0.1);

  const selectedVariantObj =
    linkedVariantId !== 'main' ? variants.find((v) => v.id === linkedVariantId) || null : null;
  const linkedVariantLabel = selectedVariantObj ? selectedVariantObj.name : mainFormulaLabel;

  const draftSummary = useMemo(
    () => calculateFormulaSummary(draftComponents),
    [draftComponents]
  );

  const diffSummary = useMemo(
    () => compareFormulaComponents(baselineComponents, draftComponents),
    [baselineComponents, draftComponents]
  );

  // Calculate positive weight additions linked to inventory stock for optional stock deduction
  const positiveStockDeductions = useMemo(() => {
    const baseByKey = new Map<string, number>();
    for (const c of baselineComponents) {
      const k = c.ingredientId ? `id:${c.ingredientId}` : `name:${c.name.trim().toLowerCase()}`;
      baseByKey.set(k, (baseByKey.get(k) || 0) + c.weightGrams);
    }

    const nextByKey = new Map<string, { grams: number; comp: FormulaComponent }>();
    for (const c of draftComponents) {
      const k = c.ingredientId ? `id:${c.ingredientId}` : `name:${c.name.trim().toLowerCase()}`;
      const prev = nextByKey.get(k);
      nextByKey.set(k, { grams: (prev?.grams || 0) + c.weightGrams, comp: prev?.comp || c });
    }

    const result: Array<{ ingredientId: string; name: string; gramsUsed: number }> = [];
    for (const [k, { grams, comp }] of nextByKey.entries()) {
      const delta = Number((grams - (baseByKey.get(k) || 0)).toFixed(3));
      if (delta <= 0.0005) continue;
      const matched =
        (comp.ingredientId ? ingredients.find((i) => i.id === comp.ingredientId) : undefined) ||
        ingredients.find((i) => i.name.trim().toLowerCase() === comp.name.trim().toLowerCase());
      if (
        matched &&
        matched.status === 'in_stock' &&
        matched.unit !== 'шт' &&
        (getIngredientStockGrams(matched) ?? 0) > 0
      ) {
        result.push({
          ingredientId: matched.id,
          name: matched.name,
          gramsUsed: delta,
        });
      }
    }
    return result;
  }, [baselineComponents, draftComponents, ingredients]);

  const handleLoadSelectedVariantFormula = (nextVarId: string) => {
    setLinkedVariantId(nextVarId);
    setDraftComponents(resolveVariantComponents(nextVarId));
  };

  const handleUpdateCompWeight = (compId: string, nextWeight: number) => {
    const clean = Math.max(0, Number(nextWeight.toFixed(3)));
    setDraftComponents((prev) =>
      prev.map((c) => (c.id === compId ? { ...c, weightGrams: clean } : c))
    );
  };

  const handleBumpCompWeight = (compId: string, delta: number) => {
    setDraftComponents((prev) =>
      prev.map((c) =>
        c.id === compId
          ? { ...c, weightGrams: Math.max(0, Number((c.weightGrams + delta).toFixed(3))) }
          : c
      )
    );
  };

  const handleUpdateCompDilution = (compId: string, nextDil: number) => {
    const clean = Math.max(0.1, Math.min(100, Number(nextDil.toFixed(2))));
    setDraftComponents((prev) =>
      prev.map((c) => (c.id === compId ? { ...c, dilutionPercent: clean } : c))
    );
  };

  const handleRemoveComp = (compId: string) => {
    setDraftComponents((prev) => prev.filter((c) => c.id !== compId));
  };

  const handlePickStockIngredient = (ingId: string) => {
    setAddIngId(ingId);
    const found = ingredients.find((i) => i.id === ingId);
    if (found) {
      setAddCustomName(found.name);
      setAddTier(found.tier);
      setAddDilution(found.dilutionPercent || 100);
    }
  };

  const handleAddComponent = () => {
    const picked = addIngId ? ingredients.find((i) => i.id === addIngId) : undefined;
    const cleanName = (addCustomName.trim() || picked?.name || '').trim();
    if (!cleanName || addGrams <= 0) return;

    const existingIdx = draftComponents.findIndex((c) =>
      picked
        ? c.ingredientId === picked.id && c.tier === addTier
        : c.name.trim().toLowerCase() === cleanName.toLowerCase() && c.tier === addTier
    );

    if (existingIdx >= 0) {
      setDraftComponents((prev) =>
        prev.map((c, i) =>
          i === existingIdx
            ? { ...c, weightGrams: Number((c.weightGrams + addGrams).toFixed(3)) }
            : c
        )
      );
    } else {
      const newComp: FormulaComponent = {
        id: generateId('comp'),
        ingredientId: picked?.id,
        name: cleanName,
        tier: addTier,
        family: picked?.family || 'floral',
        dilutionPercent: Math.max(0.1, Math.min(100, addDilution || 100)),
        weightGrams: Number(addGrams.toFixed(3)),
        costPerGram: picked ? getIngredientCostPerGram(picked) : undefined,
        odorImpact: picked?.odorImpact,
        substantivityHours: picked?.substantivityHours,
      };
      setDraftComponents((prev) => [...prev, newComp]);
    }

    setAddIngId('');
    setAddCustomName('');
    setAddGrams(0.1);
  };

  const buildShortDiffString = (): string => {
    if (!diffSummary.hasChanges) {
      return tr(language, {
        ru: `Смена варианта → ${linkedVariantLabel}`,
        en: `Switched variant → ${linkedVariantLabel}`,
        it: `Cambio variante → ${linkedVariantLabel}`,
        es: `Cambio de variante → ${linkedVariantLabel}`,
        de: `Variante gewechselt → ${linkedVariantLabel}`,
      });
    }
    const parts: string[] = [];
    for (const item of diffSummary.items) {
      if (item.kind === 'added') {
        parts.push(`+${item.name} ${item.toWeight.toFixed(2)}${gUnit}`);
      } else if (item.kind === 'removed') {
        parts.push(`−${item.name}`);
      } else if (item.kind === 'modified') {
        const sign = item.weightDelta > 0 ? '+' : '';
        parts.push(`${item.name} ${sign}${item.weightDelta.toFixed(2)}${gUnit}`);
      }
      if (parts.length >= 4) break;
    }
    const totalChanged = diffSummary.addedCount + diffSummary.modifiedCount + diffSummary.removedCount;
    if (totalChanged > parts.length) {
      parts.push(`+${totalChanged - parts.length}`);
    }
    return parts.join(', ');
  };

  const handleApplyAdjustment = () => {
    const today = todayIsoDate();
    const nowTime = formatCurrentTimeHHMM();
    const cleanComps = structuredClone(draftComponents);
    const shortDiff = buildShortDiffString();

    let nextVariantId: string | undefined =
      linkedVariantId === 'main' ? undefined : linkedVariantId;
    let nextVariantName = linkedVariantLabel;
    let nextVariants = project.variants ? [...project.variants] : [];
    let nextMainComponents = project.components;

    if (applyMode === 'update_variant') {
      if (linkedVariantId === 'main') {
        nextMainComponents = cleanComps;
      } else {
        nextVariants = nextVariants.map((v) =>
          v.id === linkedVariantId ? { ...v, components: cleanComps } : v
        );
      }
    } else if (applyMode === 'new_variant') {
      const createdVarId = generateId('var');
      const createdName =
        newVariantName.trim() ||
        tr(language, {
          ru: `Вариант ${nextVariants.length + 1}`,
          en: `Variant ${nextVariants.length + 1}`,
          it: `Variante ${nextVariants.length + 1}`,
          es: `Variante ${nextVariants.length + 1}`,
          de: `Variante ${nextVariants.length + 1}`,
        });
      const newVariant: ProjectFormulaVariant = {
        id: createdVarId,
        name: createdName,
        createdAt: `${today} ${nowTime}`,
        targetConcentration: project.targetConcentration,
        targetBottleMl: project.targetBottleMl,
        components: cleanComps,
        notes: tweakNote.trim()
          ? `${tr(language, {
              ru: `Из мацерации «${batch.label}»`,
              en: `From maceration "${batch.label}"`,
              it: `Da macerazione "${batch.label}"`,
              es: `De maceración "${batch.label}"`,
              de: `Aus Mazeration „${batch.label}“`,
            })}: ${tweakNote.trim()}`
          : tr(language, {
              ru: `Создан из правки в мацерации «${batch.label}»`,
              en: `Created from maceration tweak "${batch.label}"`,
              it: `Creato da modifica macerazione "${batch.label}"`,
              es: `Creado desde ajuste de maceración "${batch.label}"`,
              de: `Aus Mazerations-Anpassung „${batch.label}“ erstellt`,
            }),
      };
      nextVariants = [...nextVariants, newVariant];
      nextVariantId = createdVarId;
      nextVariantName = createdName;
      onSelectVariantId?.(createdVarId);
    }

    const adjustmentLog: MacerationAdjustmentLog = {
      id: generateId('madj'),
      date: today,
      time: nowTime,
      summary: shortDiff,
      note: tweakNote.trim() || undefined,
      targetVariantLabel:
        applyMode === 'batch_only'
          ? tr(language, {
              ru: 'Только партия',
              en: 'Batch only',
              it: 'Solo lotto',
              es: 'Solo lote',
              de: 'Nur Charge',
            })
          : nextVariantName,
    };

    const nextMacerations = (project.macerations || []).map((m) =>
      m.id === batch.id
        ? {
            ...m,
            variantId: nextVariantId,
            variantName: nextVariantName,
            components: cleanComps,
            startDate: restartTimerFromToday ? today : m.startDate,
            acknowledged: restartTimerFromToday ? false : m.acknowledged,
            adjustments: [adjustmentLog, ...(m.adjustments || [])],
          }
        : m
    );

    const patch: Partial<PerfumeProject> = {
      macerations: nextMacerations,
    };

    if (applyMode === 'update_variant' && linkedVariantId === 'main') {
      patch.components = nextMainComponents;
    }
    if (applyMode === 'new_variant' || (applyMode === 'update_variant' && linkedVariantId !== 'main')) {
      patch.variants = nextVariants;
    }

    if (saveRevisionAndJournal) {
      const existingRevisions = project.revisions || [];
      const nextCode = getNextRevisionVersionCode(existingRevisions);
      const revTitle = tr(language, {
        ru: `Правка в мацерации: ${batch.label}`,
        en: `Maceration tweak: ${batch.label}`,
        it: `Modifica macerazione: ${batch.label}`,
        es: `Ajuste en maceración: ${batch.label}`,
        de: `Mazerations-Anpassung: ${batch.label}`,
      });
      const revNoteParts = [
        `${tr(language, {
          ru: 'Вариант',
          en: 'Variant',
          it: 'Variante',
          es: 'Variante',
          de: 'Variante',
        })}: ${nextVariantName}`,
      ];
      if (tweakNote.trim()) {
        revNoteParts.push(tweakNote.trim());
      }
      if (restartTimerFromToday) {
        revNoteParts.push(
          tr(language, {
            ru: 'Отсчёт мацерации перезапущен с сегодняшней даты',
            en: 'Maceration timer restarted from today',
            it: 'Timer macerazione riavviato da oggi',
            es: 'Temporizador de maceración reiniciado desde hoy',
            de: 'Mazerationstimer ab heute neu gestartet',
          })
        );
      }

      const newRev: ProjectRevision = {
        id: generateId('rev'),
        versionCode: nextCode,
        title: revTitle,
        date: today,
        createdAtTime: nowTime,
        targetConcentration: project.targetConcentration,
        targetBottleMl: project.targetBottleMl,
        components: cleanComps,
        notes: revNoteParts.join(' · '),
        isBaseline: existingRevisions.length === 0,
      };
      const nextRevisions = [newRev, ...existingRevisions];
      patch.revisions = nextRevisions;
      patch.journal = syncRevisionsToJournal(project, nextRevisions, language);
    }

    const deductionsToApply =
      deductAddedFromStock && positiveStockDeductions.length > 0
        ? positiveStockDeductions.map((d) => ({
            ingredientId: d.ingredientId,
            gramsUsed: d.gramsUsed,
          }))
        : undefined;

    if (onPatchProjectWithStock) {
      onPatchProjectWithStock(patch, deductionsToApply);
    } else {
      if (deductionsToApply && onDeductIngredientsStock) {
        onDeductIngredientsStock(deductionsToApply);
      }
      onPatchProject(patch, { discrete: true });
    }
    onToast?.(
      tr(language, {
        ru: `Правка применена к «${batch.label}» (${nextVariantName})`,
        en: `Adjustment applied to "${batch.label}" (${nextVariantName})`,
        it: `Modifica applicata a "${batch.label}" (${nextVariantName})`,
        es: `Ajuste aplicado a "${batch.label}" (${nextVariantName})`,
        de: `Anpassung auf „${batch.label}“ (${nextVariantName}) angewendet`,
      })
    );
    onClose();
  };

  return (
    <div
      ref={rootRef}
      className="rounded-xl border-2 border-[var(--theme-accent)] bg-white p-5 space-y-4 shadow-sm"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAEAE6] pb-3.5">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
            <h3 className="text-sm font-bold text-[#181917] truncate">
              {tr(language, {
                ru: `Правка формулы в мацерации: ${batch.label}`,
                en: `Formula adjustment in maceration: ${batch.label}`,
                it: `Modifica formula in macerazione: ${batch.label}`,
                es: `Ajuste de fórmula en maceración: ${batch.label}`,
                de: `Formelanpassung in Mazeration: ${batch.label}`,
              })}
            </h3>
          </div>
          <p className="text-xs text-[#6B6D68]">
            {tr(language, {
              ru: 'Поменяйте связанный вариант или скорректируйте граммы компонентов прямо в этой партии — изменения можно применить к формуле и записать в историю правок.',
              en: 'Switch the linked variant or tweak component weights directly in this batch — apply changes to the formula and log them in revision history.',
              it: 'Cambia la variante collegata o regola i grammi direttamente in questo lotto e registra nella cronologia.',
              es: 'Cambia la variante vinculada o ajusta los gramos directamente en este lote y regístralo en el historial.',
              de: 'Wechseln Sie die Variante oder passen Sie die Grammzahlen direkt in dieser Charge an.',
            })}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1.5 text-[#787A74] hover:bg-[#F3F2F1] hover:text-[#181917]"
          aria-label={tr(language, {
            ru: 'Закрыть редактор правки',
            en: 'Close adjustment editor',
            it: 'Chiudi',
            es: 'Cerrar',
            de: 'Schließen',
          })}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Linked Variant Selector & Quick Load */}
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg border border-[#EAEAE6] bg-[#FAFBF9] p-3">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-[11px] font-medium text-[#575955] mb-1">
            {tr(language, {
              ru: 'Вариант формулы для этой партии',
              en: 'Formula variant for this batch',
              it: 'Variante formula per questo lotto',
              es: 'Variante de fórmula para este lote',
              de: 'Formelvariante für diese Charge',
            })}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <UnifiedSelect
              value={linkedVariantId}
              onChange={(e) => setLinkedVariantId(e.target.value)}
              className="min-w-[200px] flex-1 rounded-lg border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
            >
              <option value="main">{mainFormulaLabel}</option>
              {variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.components.length})
                </option>
              ))}
            </UnifiedSelect>
            <button
              type="button"
              onClick={() => handleLoadSelectedVariantFormula(linkedVariantId)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3F413D] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap"
              title={tr(language, {
                ru: 'Загрузить текущий состав выбранного варианта в таблицу ниже',
                en: 'Load the selected variant composition into the table below',
                it: 'Carica composizione variante',
                es: 'Cargar composición de variante',
                de: 'Zusammensetzung der Variante laden',
              })}
            >
              <RotateCcw className="h-3 w-3 text-[var(--theme-accent)]" />
              <span>
                {tr(language, {
                  ru: 'Загрузить состав варианта',
                  en: 'Load variant formula',
                  it: 'Carica composizione',
                  es: 'Cargar fórmula',
                  de: 'Formel laden',
                })}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-[#3F413D]">
          <div>
            <span className="text-[#6B6D68]">{tr(language, { ru: 'Вес: ', en: 'Weight: ', it: 'Peso: ', es: 'Peso: ', de: 'Gewicht: ' })}</span>
            <span className="font-semibold text-[#181917]">
              {formatGrams(draftSummary.totalWeightGrams, 2, language)}
            </span>
          </div>
          <div>
            <span className="text-[#6B6D68]">{tr(language, { ru: 'Конц.: ', en: 'Conc.: ', it: 'Conc.: ', es: 'Conc.: ', de: 'Konz.: ' })}</span>
            <span className="font-semibold text-[var(--theme-accent)]">
              {formatPercent(draftSummary.pureConcentrationPercent, 1)}
            </span>
          </div>
        </div>
      </div>

      {/* Editable Components Table */}
      <div className="rounded-lg border border-[#E4E4E0] overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#EAEAE6] bg-[#FAF9F8] text-[11px] font-semibold text-[#575955]">
              <th className="px-3 py-2 text-left">
                {tr(language, { ru: 'Компонент', en: 'Component', it: 'Componente', es: 'Componente', de: 'Komponente' })}
              </th>
              <th className="px-2.5 py-2 text-right w-[94px]">
                {tr(language, { ru: 'Разв. %', en: 'Dil. %', it: 'Dil. %', es: 'Dil. %', de: 'Verd. %' })}
              </th>
              <th className="px-2.5 py-2 text-right w-[136px]">
                {tr(language, { ru: `Вес (${gUnit})`, en: `Weight (${gUnit})`, it: `Peso (${gUnit})`, es: `Peso (${gUnit})`, de: `Gewicht (${gUnit})` })}
              </th>
              <th className="px-2.5 py-2 text-center w-[124px]">
                {tr(language, { ru: 'Быстро добавить', en: 'Quick tweak', it: 'Aggiungi', es: 'Ajuste rápido', de: 'Schnell +/-' })}
              </th>
              <th className="px-2.5 py-2 text-right w-[74px]">%</th>
              <th className="px-2 py-2 text-right w-[40px]" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0EC]">
            {draftComponents.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-5 text-center text-xs text-[#6B6D68]">
                  {tr(language, {
                    ru: 'В составе пока нет компонентов. Добавьте ингредиент ниже или загрузите состав варианта.',
                    en: 'No components yet. Add an ingredient below or load a variant formula.',
                    it: 'Nessun componente ancora.',
                    es: 'Sin componentes aún.',
                    de: 'Noch keine Komponenten.',
                  })}
                </td>
              </tr>
            ) : (
              draftComponents.map((comp) => {
                const orig = baselineComponents.find((b) =>
                  comp.ingredientId
                    ? b.ingredientId === comp.ingredientId && b.tier === comp.tier
                    : b.name.trim().toLowerCase() === comp.name.trim().toLowerCase() && b.tier === comp.tier
                );
                const delta = orig ? Number((comp.weightGrams - orig.weightGrams).toFixed(3)) : comp.weightGrams;
                const isNew = !orig;
                const sharePct =
                  draftSummary.totalWeightGrams > 0
                    ? (comp.weightGrams / draftSummary.totalWeightGrams) * 100
                    : 0;

                return (
                  <tr
                    key={comp.id}
                    className={
                      isNew
                        ? 'bg-[#ECFDF5]/60'
                        : Math.abs(delta) >= 0.001
                          ? 'bg-[#FFFBEB]/60'
                          : 'hover:bg-[#FAFBF9]'
                    }
                  >
                    <td className="px-3 py-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${TIER_DOT_CLASS[comp.tier]}`}
                          title={getNoteTierShort(comp.tier, language)}
                        />
                        <span className="font-medium text-[#181917] truncate">{comp.name}</span>
                        <span className="text-[10px] font-mono text-[#787A74] shrink-0">
                          {getNoteTierShort(comp.tier, language)}
                        </span>
                        {isNew ? (
                          <span className="font-mono text-[10px] font-semibold text-[#15803D] shrink-0">
                            +{comp.weightGrams.toFixed(2)} {gUnit}
                          </span>
                        ) : Math.abs(delta) >= 0.001 ? (
                          <span
                            className={`font-mono text-[10px] font-semibold tabular-nums shrink-0 ${
                              delta > 0 ? 'text-[#15803D]' : 'text-[#B45309]'
                            }`}
                          >
                            ({delta > 0 ? '+' : ''}
                            {delta.toFixed(2)} {gUnit})
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-2.5 py-1.5">
                      <NumericDraftInput
                        value={comp.dilutionPercent}
                        min={0.1}
                        max={100}
                        step={5}
                        shiftStep={10}
                        showStepper
                        stepperVariant="box"
                        onChangeNumber={(val) => handleUpdateCompDilution(comp.id, val)}
                        className="w-full rounded border border-[#E1DFDD] bg-white px-2 py-1 text-right font-mono text-xs tabular-nums text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                    </td>
                    <td className="px-2.5 py-1.5">
                      <NumericDraftInput
                        value={comp.weightGrams}
                        min={0}
                        max={10000}
                        step={0.05}
                        shiftStep={0.5}
                        showStepper
                        stepperVariant="box"
                        onChangeNumber={(val) => handleUpdateCompWeight(comp.id, val)}
                        className="w-full rounded border border-[#E1DFDD] bg-white px-2 py-1 text-right font-mono text-xs tabular-nums font-medium text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <div className="flex items-center justify-center gap-1 font-mono text-[10.5px] tabular-nums">
                        <button
                          type="button"
                          onClick={() => handleBumpCompWeight(comp.id, 0.05)}
                          className="rounded border border-[#E1DFDD] bg-white px-1.5 py-0.5 text-[#15803D] hover:border-[#15803D] hover:bg-[#ECFDF5] transition-colors"
                          title="+0.05"
                        >
                          +0.05
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBumpCompWeight(comp.id, 0.2)}
                          className="rounded border border-[#E1DFDD] bg-white px-1.5 py-0.5 text-[#15803D] hover:border-[#15803D] hover:bg-[#ECFDF5] transition-colors"
                          title="+0.2"
                        >
                          +0.2
                        </button>
                      </div>
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono text-[11px] tabular-nums text-[#575955]">
                      {sharePct.toFixed(1)}%
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveComp(comp.id)}
                        className="rounded p-1 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        aria-label={tr(language, {
                          ru: 'Удалить компонент',
                          en: 'Remove component',
                          it: 'Rimuovi',
                          es: 'Eliminar',
                          de: 'Entfernen',
                        })}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Quick Add New Ingredient to Maceration */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-lg border border-[#EAEAE6] bg-[#FAFBF9] p-3">
        <div className="sm:col-span-4">
          <label className="block text-[10.5px] text-[#6B6D68] mb-1">
            {tr(language, {
              ru: 'Долить / добавить из базы сырья',
              en: 'Add from ingredient stock',
              it: 'Aggiungi dal magazzino',
              es: 'Añadir del inventario',
              de: 'Aus Rohstofflager hinzufügen',
            })}
          </label>
          <UnifiedSelect
            value={addIngId}
            onChange={(e) => handlePickStockIngredient(e.target.value)}
            className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
          >
            <option value="">
              {tr(language, {
                ru: '— Выбрать или ввести вручную —',
                en: '— Select or type manually —',
                it: '— Seleziona o scrivi —',
                es: '— Seleccionar o escribir —',
                de: '— Auswählen oder eingeben —',
              })}
            </option>
            {ingredients.map((ing) => (
              <option key={ing.id} value={ing.id}>
                {ing.name} ({ing.dilutionPercent || 100}%)
              </option>
            ))}
          </UnifiedSelect>
        </div>
        <div className="sm:col-span-3">
          <label className="block text-[10.5px] text-[#6B6D68] mb-1">
            {tr(language, { ru: 'Название', en: 'Name', it: 'Nome', es: 'Nombre', de: 'Name' })}
          </label>
          <input
            type="text"
            value={addCustomName}
            onChange={(e) => setAddCustomName(e.target.value)}
            placeholder={tr(language, {
              ru: 'Напр. Бергамот FCF',
              en: 'e.g. Bergamot FCF',
              it: 'es. Bergamotto FCF',
              es: 'ej. Bergamota FCF',
              de: 'z. B. Bergamotte FCF',
            })}
            className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[10.5px] text-[#6B6D68] mb-1">
            {tr(language, { ru: 'Нота', en: 'Tier', it: 'Nota', es: 'Nota', de: 'Note' })}
          </label>
          <UnifiedSelect
            value={addTier}
            onChange={(e) => setAddTier(e.target.value as NoteTier)}
            className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
          >
            <option value="top">{getNoteTierShort('top', language)}</option>
            <option value="heart">{getNoteTierShort('heart', language)}</option>
            <option value="base">{getNoteTierShort('base', language)}</option>
            <option value="solvent">{getNoteTierShort('solvent', language)}</option>
          </UnifiedSelect>
        </div>
        <div className="sm:col-span-1">
          <label className="block text-[10.5px] text-[#6B6D68] mb-1">
            {tr(language, { ru: `Вес (${gUnit})`, en: `Grams`, it: `g`, es: `g`, de: `g` })}
          </label>
          <NumericDraftInput
            value={addGrams}
            min={0.01}
            max={5000}
            step={0.05}
            shiftStep={0.5}
            onChangeNumber={(val) => setAddGrams(Math.max(0.01, val))}
            className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1.5 text-right font-mono text-xs tabular-nums text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="button"
            onClick={handleAddComponent}
            disabled={!addCustomName.trim() && !addIngId}
            className="w-full inline-flex items-center justify-center gap-1 rounded border border-[var(--theme-accent)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>
              {tr(language, { ru: 'Добавить', en: 'Add', it: 'Aggiungi', es: 'Añadir', de: 'Hinzufügen' })}
            </span>
          </button>
        </div>
      </div>

      {/* Smell Impression / Reason Note */}
      <div>
        <label className="block text-xs font-medium text-[#3F413D] mb-1">
          {tr(language, {
            ru: 'Впечатление и причина правки (сохранится в мацерации и «Записях»)',
            en: 'Impression & adjustment reason (saved in maceration & Notes)',
            it: 'Impressione e motivo della modifica',
            es: 'Impresión y motivo del ajuste',
            de: 'Eindruck & Grund der Anpassung',
          })}
        </label>
        <input
          type="text"
          value={tweakNote}
          onChange={(e) => setTweakNote(e.target.value)}
          placeholder={tr(language, {
            ru: 'Например: сразу после смешивания старт показался резким — добавил 0.25 г бергамота и чуть снизил кедр',
            en: 'e.g. Opening felt too sharp right after mixing — added 0.25 g bergamot and toned down cedar',
            it: 'es. Apertura troppo pungente — aggiunto 0.25 g bergamotto',
            es: 'ej. Salida demasiado intensa — añadido 0.25 g bergamota',
            de: 'z. B. Auftakt zu scharf — 0,25 g Bergamotte ergänzt',
          })}
          className="w-full rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
        />
      </div>

      {/* Target Mode Selector: Update Current Variant / Create New Variant / Batch Only */}
      <div className="space-y-2.5 rounded-lg border border-[#EAEAE6] bg-[#FAFBF9] p-3.5">
        <div className="text-xs font-semibold text-[#181917]">
          {tr(language, {
            ru: 'Куда применить правку формулы',
            en: 'Where to apply the formula adjustment',
            it: 'Dove applicare la modifica',
            es: 'Dónde aplicar el ajuste',
            de: 'Wo die Formelanpassung anwenden',
          })}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(
            [
              {
                id: 'update_variant' as const,
                title: tr(language, {
                  ru: `Обновить «${linkedVariantLabel}»`,
                  en: `Update "${linkedVariantLabel}"`,
                  it: `Aggiorna "${linkedVariantLabel}"`,
                  es: `Actualizar "${linkedVariantLabel}"`,
                  de: `„${linkedVariantLabel}“ aktualisieren`,
                }),
                desc: tr(language, {
                  ru: 'Обновит выбранный вариант и эту партию',
                  en: 'Updates selected variant & this batch',
                  it: 'Aggiorna variante e lotto',
                  es: 'Actualiza variante y lote',
                  de: 'Aktualisiert Variante & Charge',
                }),
              },
              {
                id: 'new_variant' as const,
                title: tr(language, {
                  ru: 'Создать новый вариант',
                  en: 'Create new variant',
                  it: 'Crea nuova variante',
                  es: 'Crear nueva variante',
                  de: 'Neue Variante anlegen',
                }),
                desc: tr(language, {
                  ru: 'Сохранит исходник, а партию переведёт на новый вариант',
                  en: 'Keeps original, links batch to new variant',
                  it: 'Mantiene l’originale e collega la nuova',
                  es: 'Conserva original y vincula la nueva',
                  de: 'Behält Original, verknüpft neue Variante',
                }),
              },
              {
                id: 'batch_only' as const,
                title: tr(language, {
                  ru: 'Только в этой мацерации',
                  en: 'Only in this batch',
                  it: 'Solo in questo lotto',
                  es: 'Solo en este lote',
                  de: 'Nur in dieser Charge',
                }),
                desc: tr(language, {
                  ru: 'Рабочая формула проекта останется без изменений',
                  en: 'Project formula stays untouched',
                  it: 'La formula del progetto resta invariata',
                  es: 'La fórmula del proyecto no cambia',
                  de: 'Projektformel bleibt unverändert',
                }),
              },
            ] as const
          ).map((opt) => {
            const active = applyMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setApplyMode(opt.id)}
                className={`rounded-lg border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-[var(--theme-accent)] bg-white ring-1 ring-[var(--theme-accent)]/25'
                    : 'border-[#E1DFDD] bg-white/70 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#181917]">
                  {opt.id === 'new_variant' && (
                    <GitBranch className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                  )}
                  <span className="truncate">{opt.title}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-[#6B6D68] leading-snug">{opt.desc}</div>
              </button>
            );
          })}
        </div>

        {applyMode === 'new_variant' && (
          <div className="pt-1">
            <input
              type="text"
              value={newVariantName}
              onChange={(e) => setNewVariantName(e.target.value)}
              placeholder={tr(language, {
                ru: 'Название нового варианта формулы...',
                en: 'New formula variant name...',
                it: 'Nome nuova variante...',
                es: 'Nombre de la nueva variante...',
                de: 'Name der neuen Variante...',
              })}
              className="w-full rounded-lg border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </div>
        )}

        {/* Lab Checkboxes */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t border-[#EAEAE6] text-xs text-[#3F413D]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={saveRevisionAndJournal}
              onChange={(e) => setSaveRevisionAndJournal(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[#C8C6C4] accent-[var(--theme-accent)]"
            />
            <History className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
            <span>
              {tr(language, {
                ru: 'Записать в «Историю правок» и «Записи»',
                en: 'Log to Revision History & Notes',
                it: 'Registra in Cronologia e Note',
                es: 'Guardar en Historial y Notas',
                de: 'In Änderungsverlauf & Notizen speichern',
              })}
            </span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={restartTimerFromToday}
              onChange={(e) => setRestartTimerFromToday(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[#C8C6C4] accent-[var(--theme-accent)]"
            />
            <span>
              {tr(language, {
                ru: 'Перезапустить отсчёт мацерации с сегодня',
                en: 'Restart maceration timer from today',
                it: 'Riavvia timer da oggi',
                es: 'Reiniciar temporizador desde hoy',
                de: 'Mazeration ab heute neu starten',
              })}
            </span>
          </label>

          {onDeductIngredientsStock && positiveStockDeductions.length > 0 && (
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={deductAddedFromStock}
                onChange={(e) => setDeductAddedFromStock(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#C8C6C4] accent-[var(--theme-accent)]"
              />
              <PackageMinus className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
              <span>
                {tr(language, {
                  ru: `Списать добавленное со склада (${positiveStockDeductions.length} поз.)`,
                  en: `Deduct added raw materials (${positiveStockDeductions.length} items)`,
                  it: `Scarica aggiunte (${positiveStockDeductions.length})`,
                  es: `Descontar añadidos (${positiveStockDeductions.length})`,
                  de: `Zugaben abbuchen (${positiveStockDeductions.length})`,
                })}
              </span>
            </label>
          )}
        </div>
      </div>

      {/* Footer Actions & Live Delta */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
          {diffSummary.hasChanges ? (
            <>
              {diffSummary.addedCount > 0 && (
                <span className="text-[#15803D] font-semibold">+{diffSummary.addedCount}</span>
              )}
              {diffSummary.modifiedCount > 0 && (
                <span className="text-[#B45309] font-semibold">~{diffSummary.modifiedCount}</span>
              )}
              {diffSummary.removedCount > 0 && (
                <span className="text-[#B91C1C] font-semibold">−{diffSummary.removedCount}</span>
              )}
              <span className="text-[#6B6D68]">
                Δ {diffSummary.totalDeltaGrams > 0 ? '+' : ''}
                {diffSummary.totalDeltaGrams.toFixed(2)} {gUnit}
              </span>
            </>
          ) : (
            <span className="font-sans text-[#6B6D68]">
              {tr(language, {
                ru: 'Состав не изменён (можно перепривязать вариант или оставить заметку)',
                en: 'Composition unchanged (you can still switch variant or log a note)',
                it: 'Composizione invariata',
                es: 'Composición sin cambios',
                de: 'Zusammensetzung unverändert',
              })}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D2D0CE] bg-white px-3.5 py-2 text-xs font-medium text-[#3F413D] hover:bg-[#F3F2F1] transition-colors"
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
            type="button"
            onClick={handleApplyAdjustment}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--theme-accent-hover)] transition-colors"
          >
            <Check className="h-3.5 w-3.5" />
            <span>
              {tr(language, {
                ru: 'Применить правку',
                en: 'Apply Adjustment',
                it: 'Applica modifica',
                es: 'Aplicar ajuste',
                de: 'Anpassung übernehmen',
              })}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
