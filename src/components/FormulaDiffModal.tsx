import { ArrowLeftRight, GitCompareArrows, Minus, Plus, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  FAMILY_HEX_MAP,
  getNoteTierShort,
  getOlfactoryFamilyShort,
} from '../data/constants';
import { tr } from '../data/i18n';
import type {
  AppCurrency,
  AppLanguage,
  FormulaComponent,
  Ingredient,
  OlfactoryFamilyKey,
  PerfumeProject,
} from '../types/perfume';
import {
  calculateFormulaSummary,
  deriveOlfactoryProfileFromFormula,
  formatCurrencyDecimal,
  formatGrams,
  formatPercent,
  getIngredientCostPerGram,
} from '../utils/calculations';
import { UnifiedSelect } from './UnifiedSelect';

interface FormulaDiffModalProps {
  open: boolean;
  onClose: () => void;
  project: PerfumeProject;
  ingredients: Ingredient[];
  language: AppLanguage;
  currency: AppCurrency;
  initialLeftId?: string;
  initialRightId?: string;
}

interface FormulaSourceOption {
  id: string;
  label: string;
  kind: 'main' | 'variant' | 'revision';
  components: FormulaComponent[];
  concentration: string;
}

interface ComponentDiffRow {
  key: string;
  name: string;
  tier: FormulaComponent['tier'];
  status: 'added' | 'removed' | 'changed' | 'unchanged';
  weightA: number;
  weightB: number;
  deltaWeight: number;
  pctA: number;
  pctB: number;
  deltaPct: number;
  costA: number;
  costB: number;
  deltaCost: number;
  dilutionA?: number;
  dilutionB?: number;
}

export function FormulaDiffModal({
  open,
  onClose,
  project,
  ingredients,
  language,
  currency,
  initialLeftId,
  initialRightId,
}: FormulaDiffModalProps) {
  const sources = useMemo<FormulaSourceOption[]>(() => {
    const list: FormulaSourceOption[] = [
      {
        id: 'main',
        label: tr(language, {
          ru: `Основная формула (${project.targetConcentration})`,
          en: `Main Formula (${project.targetConcentration})`,
          it: `Formula principale (${project.targetConcentration})`,
          es: `Fórmula principal (${project.targetConcentration})`,
          de: `Hauptformel (${project.targetConcentration})`,
        }),
        kind: 'main',
        components: project.components,
        concentration: project.targetConcentration,
      },
    ];

    for (const v of project.variants || []) {
      list.push({
        id: `variant:${v.id}`,
        label: `${tr(language, {
          ru: 'Вариант',
          en: 'Variant',
          it: 'Variante',
          es: 'Variante',
          de: 'Variante',
        })}: ${v.name} (${v.targetConcentration})`,
        kind: 'variant',
        components: v.components,
        concentration: v.targetConcentration,
      });
    }

    for (const r of project.revisions || []) {
      list.push({
        id: `rev:${r.id}`,
        label: `${r.versionCode} · ${r.title} (${r.date})`,
        kind: 'revision',
        components: r.components,
        concentration: r.targetConcentration,
      });
    }

    return list;
  }, [project, language]);

  const [leftId, setLeftId] = useState<string>('main');
  const [rightId, setRightId] = useState<string>('main');
  const [onlyDifferences, setOnlyDifferences] = useState(false);

  useEffect(() => {
    if (!open) return;
    const defaultRight =
      initialRightId && sources.some((s) => s.id === initialRightId)
        ? initialRightId
        : sources[0]?.id || 'main';
    const defaultLeft =
      initialLeftId && sources.some((s) => s.id === initialLeftId)
        ? initialLeftId
        : sources.length > 1
          ? sources[1].id
          : sources[0]?.id || 'main';
    setLeftId(defaultLeft);
    setRightId(defaultRight);
  }, [open, initialLeftId, initialRightId, sources]);

  const leftSource = sources.find((s) => s.id === leftId) || sources[0];
  const rightSource = sources.find((s) => s.id === rightId) || sources[0];

  const resolveComponentsWithCost = (comps: FormulaComponent[]) => {
    const ingById = new Map(ingredients.map((i) => [i.id, i]));
    const ingByName = new Map(ingredients.map((i) => [i.name.trim().toLowerCase(), i]));
    return comps.map((c) => {
      if ((c.costPerGram || 0) > 0) return c;
      const linked =
        (c.ingredientId ? ingById.get(c.ingredientId) : undefined) ||
        ingByName.get(c.name.trim().toLowerCase());
      const cost = linked ? getIngredientCostPerGram(linked) : 0;
      return cost > 0 ? { ...c, costPerGram: Number(cost.toFixed(2)) } : c;
    });
  };

  const analysis = useMemo(() => {
    if (!leftSource || !rightSource) return null;
    const compsA = resolveComponentsWithCost(leftSource.components);
    const compsB = resolveComponentsWithCost(rightSource.components);
    const sumA = calculateFormulaSummary(compsA);
    const sumB = calculateFormulaSummary(compsB);

    const mapA = new Map<string, FormulaComponent>();
    const mapB = new Map<string, FormulaComponent>();
    for (const c of compsA) {
      mapA.set(c.name.trim().toLowerCase(), c);
    }
    for (const c of compsB) {
      mapB.set(c.name.trim().toLowerCase(), c);
    }

    const allKeys = Array.from(new Set([...mapA.keys(), ...mapB.keys()]));
    const rows: ComponentDiffRow[] = allKeys.map((key) => {
      const a = mapA.get(key);
      const b = mapB.get(key);
      const weightA = a ? Math.max(0, Number(a.weightGrams) || 0) : 0;
      const weightB = b ? Math.max(0, Number(b.weightGrams) || 0) : 0;
      const pctA = sumA.totalWeightGrams > 0 ? (weightA / sumA.totalWeightGrams) * 100 : 0;
      const pctB = sumB.totalWeightGrams > 0 ? (weightB / sumB.totalWeightGrams) * 100 : 0;
      const costA = weightA * (a?.costPerGram || 0);
      const costB = weightB * (b?.costPerGram || 0);

      let status: ComponentDiffRow['status'] = 'unchanged';
      if (!a && b) status = 'added';
      else if (a && !b) status = 'removed';
      else if (
        Math.abs(weightB - weightA) > 0.0005 ||
        Math.abs((b?.dilutionPercent || 0) - (a?.dilutionPercent || 0)) > 0.01
      ) {
        status = 'changed';
      }

      return {
        key,
        name: b?.name || a?.name || key,
        tier: b?.tier || a?.tier || 'heart',
        status,
        weightA,
        weightB,
        deltaWeight: weightB - weightA,
        pctA,
        pctB,
        deltaPct: pctB - pctA,
        costA,
        costB,
        deltaCost: costB - costA,
        dilutionA: a?.dilutionPercent,
        dilutionB: b?.dilutionPercent,
      };
    });

    const statusOrder: Record<ComponentDiffRow['status'], number> = {
      added: 0,
      removed: 1,
      changed: 2,
      unchanged: 3,
    };
    rows.sort(
      (x, y) =>
        statusOrder[x.status] - statusOrder[y.status] ||
        Math.abs(y.deltaWeight) - Math.abs(x.deltaWeight)
    );

    const profA = deriveOlfactoryProfileFromFormula(compsA);
    const profB = deriveOlfactoryProfileFromFormula(compsB);
    const profileDeltas = (Object.keys(profA) as OlfactoryFamilyKey[])
      .map((family) => ({
        family,
        a: profA[family] || 0,
        b: profB[family] || 0,
        delta: (profB[family] || 0) - (profA[family] || 0),
      }))
      .filter((x) => x.a > 0 || x.b > 0)
      .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta) || y.b - x.b);

    return {
      sumA,
      sumB,
      rows,
      addedCount: rows.filter((r) => r.status === 'added').length,
      removedCount: rows.filter((r) => r.status === 'removed').length,
      changedCount: rows.filter((r) => r.status === 'changed').length,
      profileDeltas,
    };
  }, [leftSource, rightSource, ingredients]);

  if (!open || !analysis) return null;

  const visibleRows = onlyDifferences
    ? analysis.rows.filter((r) => r.status !== 'unchanged')
    : analysis.rows;

  const formatSigned = (val: number, decimals = 2, suffix = '') => {
    const sign = val > 0.0005 ? '+' : '';
    return `${sign}${val.toFixed(decimals)}${suffix}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-[#E1DFDD] bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E1DFDD] px-5 py-4 bg-[#FAFBF9]">
          <div className="flex items-center gap-2.5">
            <GitCompareArrows className="h-5 w-5 text-[var(--theme-accent)]" />
            <div>
              <h2 className="text-base font-bold text-[#181917]">
                {tr(language, {
                  ru: 'Сравнение формул (A / B)',
                  en: 'Formula A / B Comparison',
                  it: 'Confronto formule (A / B)',
                  es: 'Comparación de fórmulas (A / B)',
                  de: 'Formelvergleich (A / B)',
                })}
              </h2>
              <p className="text-xs text-[#605E5C]">
                {project.code} · {project.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Source pickers */}
        <div className="border-b border-[#EAEAE6] px-5 py-3.5 bg-white">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-end gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Базовая версия (A)',
                  en: 'Baseline (A)',
                  it: 'Versione base (A)',
                  es: 'Base (A)',
                  de: 'Basis (A)',
                })}
              </label>
              <UnifiedSelect
                value={leftId}
                onChange={(e) => setLeftId(e.target.value)}
                className="w-full rounded-lg border border-[#E1DFDD] bg-white px-3 py-2 text-xs font-medium text-[#181917]"
              >
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </UnifiedSelect>
            </div>

            <button
              type="button"
              onClick={() => {
                setLeftId(rightId);
                setRightId(leftId);
              }}
              className="inline-flex items-center justify-center rounded-lg border border-[#E1DFDD] bg-[#FAFBF9] p-2 text-[#575955] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
              title={tr(language, {
                ru: 'Поменять местами A и B',
                en: 'Swap A and B',
                it: 'Scambia A e B',
                es: 'Intercambiar A y B',
                de: 'A und B tauschen',
              })}
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Сравниваемая версия (B)',
                  en: 'Compared (B)',
                  it: 'Confrontata (B)',
                  es: 'Comparada (B)',
                  de: 'Vergleich (B)',
                })}
              </label>
              <UnifiedSelect
                value={rightId}
                onChange={(e) => setRightId(e.target.value)}
                className="w-full rounded-lg border border-[#E1DFDD] bg-white px-3 py-2 text-xs font-medium text-[#181917]"
              >
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </UnifiedSelect>
            </div>
          </div>

          {sources.length < 2 && (
            <p className="mt-2 text-xs text-[#B45309]">
              {tr(language, {
                ru: 'Чтобы сравнить две разные версии, сохраните ревизию (v1, v2...) или создайте параллельный вариант формулы.',
                en: 'Save a revision or create a parallel variant to compare two different formula versions.',
                it: 'Salva una revisione o crea una variante per confrontare due formule diverse.',
                es: 'Guarda una revisión o crea una variante para comparar dos fórmulas distintas.',
                de: 'Speichern Sie eine Revision oder Variante, um zwei Versionen zu vergleichen.',
              })}
            </p>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* KPI delta strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                label: tr(language, {
                  ru: 'Общая масса',
                  en: 'Total Mass',
                  it: 'Massa totale',
                  es: 'Masa total',
                  de: 'Gesamtmasse',
                }),
                valA: formatGrams(analysis.sumA.totalWeightGrams, 2, language),
                valB: formatGrams(analysis.sumB.totalWeightGrams, 2, language),
                delta: analysis.sumB.totalWeightGrams - analysis.sumA.totalWeightGrams,
                deltaLabel: formatSigned(
                  analysis.sumB.totalWeightGrams - analysis.sumA.totalWeightGrams,
                  2,
                  language === 'ru' ? ' г' : ' g'
                ),
              },
              {
                label: tr(language, {
                  ru: 'Чистая концентрация',
                  en: 'Pure Concentration',
                  it: 'Concentrazione pura',
                  es: 'Concentración pura',
                  de: 'Reine Konzentration',
                }),
                valA: formatPercent(analysis.sumA.pureConcentrationPercent, 1),
                valB: formatPercent(analysis.sumB.pureConcentrationPercent, 1),
                delta:
                  analysis.sumB.pureConcentrationPercent - analysis.sumA.pureConcentrationPercent,
                deltaLabel: formatSigned(
                  analysis.sumB.pureConcentrationPercent - analysis.sumA.pureConcentrationPercent,
                  1,
                  '%'
                ),
              },
              {
                label: tr(language, {
                  ru: 'Себестоимость',
                  en: 'Formula Cost',
                  it: 'Costo formula',
                  es: 'Costo fórmula',
                  de: 'Formelkosten',
                }),
                valA: formatCurrencyDecimal(analysis.sumA.totalFormulaCost, language, currency),
                valB: formatCurrencyDecimal(analysis.sumB.totalFormulaCost, language, currency),
                delta: analysis.sumB.totalFormulaCost - analysis.sumA.totalFormulaCost,
                deltaLabel: `${
                  analysis.sumB.totalFormulaCost - analysis.sumA.totalFormulaCost > 0.005 ? '+' : ''
                }${formatCurrencyDecimal(
                  analysis.sumB.totalFormulaCost - analysis.sumA.totalFormulaCost,
                  language,
                  currency
                )}`,
              },
              {
                label: tr(language, {
                  ru: 'Изменения состава',
                  en: 'Composition Diff',
                  it: 'Modifiche',
                  es: 'Cambios',
                  de: 'Änderungen',
                }),
                valA: `${leftSource.components.length}`,
                valB: `${rightSource.components.length}`,
                delta: 0,
                deltaLabel: `+${analysis.addedCount} / -${analysis.removedCount} / ~${analysis.changedCount}`,
              },
            ].map((card, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#EAEAE6] bg-[#FAFBF9] p-3 space-y-1"
              >
                <div className="text-[11px] font-medium text-[#605E5C]">{card.label}</div>
                <div className="text-xs font-mono text-[#575955] tabular-nums">
                  {card.valA} → <strong className="text-[#181917]">{card.valB}</strong>
                </div>
                <div
                  className={`text-xs font-mono font-bold tabular-nums ${
                    card.delta > 0.005
                      ? 'text-[#15803D]'
                      : card.delta < -0.005
                        ? 'text-[#B91C1C]'
                        : 'text-[#605E5C]'
                  }`}
                >
                  {card.deltaLabel}
                </div>
              </div>
            ))}
          </div>

          {/* Filter bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-xs text-[#605E5C]">
              <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                <Plus className="h-3.5 w-3.5" /> {analysis.addedCount}
              </span>
              <span className="inline-flex items-center gap-1 text-[#B91C1C] font-medium">
                <Minus className="h-3.5 w-3.5" /> {analysis.removedCount}
              </span>
              <span className="text-[#B45309] font-medium">~ {analysis.changedCount}</span>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#323130] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyDifferences}
                onChange={(e) => setOnlyDifferences(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--theme-accent)]"
              />
              <span>
                {tr(language, {
                  ru: 'Показать только отличия',
                  en: 'Show only differences',
                  it: 'Mostra solo differenze',
                  es: 'Mostrar solo diferencias',
                  de: 'Nur Unterschiede anzeigen',
                })}
              </span>
            </label>
          </div>

          {/* Diff Table */}
          <div className="overflow-x-auto rounded-xl border border-[#E1DFDD]">
            <table className="w-full text-xs">
              <thead className="bg-[#FAFBF9] border-b border-[#E1DFDD] text-[11px] text-[#605E5C]">
                <tr>
                  <th className="py-2.5 px-3 text-left">
                    {tr(language, {
                      ru: 'Компонент',
                      en: 'Component',
                      it: 'Componente',
                      es: 'Componente',
                      de: 'Komponente',
                    })}
                  </th>
                  <th className="py-2.5 px-2 text-right">A</th>
                  <th className="py-2.5 px-2 text-right">B</th>
                  <th className="py-2.5 px-2 text-right">Δ</th>
                  <th className="py-2.5 px-2 text-right">% A → B</th>
                  <th className="py-2.5 px-3 text-right">
                    {tr(language, {
                      ru: 'Δ Цена',
                      en: 'Δ Cost',
                      it: 'Δ Costo',
                      es: 'Δ Costo',
                      de: 'Δ Kosten',
                    })}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAE6]">
                {visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-[#605E5C]">
                      {tr(language, {
                        ru: 'Отличий между выбранными версиями не найдено.',
                        en: 'No differences found between selected versions.',
                        it: 'Nessuna differenza trovata.',
                        es: 'No se encontraron diferencias.',
                        de: 'Keine Unterschiede gefunden.',
                      })}
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => {
                    const rowBg =
                      row.status === 'added'
                        ? 'bg-[#F0FDF4]'
                        : row.status === 'removed'
                          ? 'bg-[#FEF2F2]'
                          : row.status === 'changed'
                            ? 'bg-[#FFFBEB]'
                            : 'bg-white';
                    const deltaColor =
                      row.deltaWeight > 0.0005
                        ? 'text-[#15803D]'
                        : row.deltaWeight < -0.0005
                          ? 'text-[#B91C1C]'
                          : 'text-[#605E5C]';
                    return (
                      <tr key={row.key} className={rowBg}>
                        <td className="py-2 px-3">
                          <div className="font-medium text-[#181917] flex items-center gap-1.5">
                            <span>{row.name}</span>
                            <span className="text-[10px] font-normal text-[#605E5C]">
                              ({getNoteTierShort(row.tier, language)})
                            </span>
                          </div>
                          {row.dilutionA !== undefined &&
                            row.dilutionB !== undefined &&
                            row.dilutionA !== row.dilutionB && (
                              <div className="text-[10px] text-[#B45309] font-mono">
                                {tr(language, {
                                  ru: `Разведение: ${row.dilutionA}% → ${row.dilutionB}%`,
                                  en: `Dilution: ${row.dilutionA}% → ${row.dilutionB}%`,
                                  it: `Diluizione: ${row.dilutionA}% → ${row.dilutionB}%`,
                                  es: `Dilución: ${row.dilutionA}% → ${row.dilutionB}%`,
                                  de: `Verdünnung: ${row.dilutionA}% → ${row.dilutionB}%`,
                                })}
                              </div>
                            )}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#575955]">
                          {row.weightA > 0 ? formatGrams(row.weightA, 2, language) : '—'}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums font-medium text-[#181917]">
                          {row.weightB > 0 ? formatGrams(row.weightB, 2, language) : '—'}
                        </td>
                        <td
                          className={`py-2 px-2 text-right font-mono tabular-nums font-semibold ${deltaColor}`}
                        >
                          {Math.abs(row.deltaWeight) > 0.0005
                            ? formatSigned(
                                row.deltaWeight,
                                2,
                                language === 'ru' ? ' г' : ' g'
                              )
                            : '0'}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#575955]">
                          {formatPercent(row.pctA, 1)} → {formatPercent(row.pctB, 1)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-mono tabular-nums ${
                            row.deltaCost > 0.01
                              ? 'text-[#B91C1C]'
                              : row.deltaCost < -0.01
                                ? 'text-[#15803D]'
                                : 'text-[#605E5C]'
                          }`}
                        >
                          {Math.abs(row.deltaCost) > 0.01
                            ? `${row.deltaCost > 0 ? '+' : ''}${formatCurrencyDecimal(
                                row.deltaCost,
                                language,
                                currency
                              )}`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Olfactory profile shift */}
          {analysis.profileDeltas.length > 0 && (
            <div className="rounded-xl border border-[#EAEAE6] bg-[#FAFBF9] p-3.5 space-y-2">
              <div className="text-xs font-semibold text-[#181917]">
                {tr(language, {
                  ru: 'Сдвиг ольфакторного профиля (A → B)',
                  en: 'Olfactory Profile Shift (A → B)',
                  it: 'Variazione profilo olfattivo (A → B)',
                  es: 'Cambio en el perfil olfativo (A → B)',
                  de: 'Verschiebung des Duftprofils (A → B)',
                })}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {analysis.profileDeltas.map((p) => (
                  <div
                    key={p.family}
                    className="rounded-lg border border-[#EAEAE6] bg-white px-2.5 py-2 text-xs"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: FAMILY_HEX_MAP[p.family] }}
                      />
                      <span className="truncate font-medium text-[#181917]">
                        {getOlfactoryFamilyShort(p.family, language)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between font-mono text-[11px] tabular-nums">
                      <span className="text-[#605E5C]">
                        {p.a} → {p.b}
                      </span>
                      <span
                        className={`font-bold ${
                          p.delta > 0
                            ? 'text-[#15803D]'
                            : p.delta < 0
                              ? 'text-[#B91C1C]'
                              : 'text-[#8B8D87]'
                        }`}
                      >
                        {p.delta > 0 ? `+${p.delta}` : p.delta}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
