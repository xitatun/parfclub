import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { tr } from '../data/i18n';
import type {
  AppLanguage,
  ConcentrationType,
  FormulaComponent,
  IfraCategoryCode,
  Ingredient,
} from '../types/perfume';
import {
  analyzeFormulaIfra,
  IFRA_CATEGORY_LIST,
} from '../utils/ifraCumulative';
import { UnifiedSelect } from './UnifiedSelect';

interface IfraCompliancePanelProps {
  components: FormulaComponent[];
  ingredients: Ingredient[];
  category: IfraCategoryCode;
  onChangeCategory: (category: IfraCategoryCode) => void;
  targetConcentration: ConcentrationType;
  language: AppLanguage;
}

export function IfraCompliancePanel({
  components,
  ingredients,
  category,
  onChangeCategory,
  targetConcentration,
  language,
}: IfraCompliancePanelProps) {
  const [expanded, setExpanded] = useState(false);

  const analysis = useMemo(
    () => analyzeFormulaIfra(components, ingredients, category, targetConcentration),
    [components, ingredients, category, targetConcentration]
  );

  const restrictedComponents = useMemo(
    () =>
      analysis.componentRows
        .filter((r) => r.status !== 'unrestricted')
        .sort((a, b) => {
          const rank = (s: typeof a.status) =>
            s === 'prohibited' ? 0 : s === 'exceeded' ? 1 : s === 'warning' ? 2 : 3;
          return rank(a.status) - rank(b.status) || b.percentInFinished - a.percentInFinished;
        }),
    [analysis.componentRows]
  );

  const hasIssues = analysis.exceededCount > 0;
  const hasWarnings = analysis.warningCount > 0;

  return (
    <div
      className={`rounded-xl border transition-colors ${
        hasIssues
          ? 'border-[#FECACA] bg-[#FEF2F2]/60'
          : hasWarnings
            ? 'border-[#FDE68A] bg-[#FFFBEB]/60'
            : 'border-[#E1DFDD] bg-white'
      }`}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {hasIssues ? (
            <ShieldAlert className="h-5 w-5 text-[#DC2626] shrink-0" />
          ) : hasWarnings ? (
            <AlertTriangle className="h-5 w-5 text-[#D97706] shrink-0" />
          ) : (
            <ShieldCheck className="h-5 w-5 text-[#15803D] shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#181917]">
                {tr(language, {
                  ru: 'IFRA 51 · Суммарный контроль аллергенов',
                  en: 'IFRA 51st · Cumulative Allergen Check',
                  it: 'IFRA 51 · Controllo cumulativo allergeni',
                  es: 'IFRA 51 · Control acumulado de alérgenos',
                  de: 'IFRA 51 · Kumulative Allergenprüfung',
                })}
              </span>
              {hasIssues ? (
                <span className="text-[11px] font-semibold text-[#DC2626]">
                  {tr(language, {
                    ru: `Превышений: ${analysis.exceededCount}`,
                    en: `Exceeded: ${analysis.exceededCount}`,
                    it: `Superamenti: ${analysis.exceededCount}`,
                    es: `Excesos: ${analysis.exceededCount}`,
                    de: `Überschreitungen: ${analysis.exceededCount}`,
                  })}
                </span>
              ) : hasWarnings ? (
                <span className="text-[11px] font-semibold text-[#B45309]">
                  {tr(language, {
                    ru: `Близко к лимиту: ${analysis.warningCount}`,
                    en: `Near limit: ${analysis.warningCount}`,
                    it: `Vicino al limite: ${analysis.warningCount}`,
                    es: `Cerca del límite: ${analysis.warningCount}`,
                    de: `Nahe Limit: ${analysis.warningCount}`,
                  })}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#15803D]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    {tr(language, {
                      ru: 'В пределах нормы',
                      en: 'Compliant',
                      it: 'Conforme',
                      es: 'Conforme',
                      de: 'Konform',
                    })}
                  </span>
                </span>
              )}
              {analysis.euAllergensCount > 0 && (
                <span className="text-[11px] text-[#605E5C] font-mono tabular-nums">
                  · EU ≥ {analysis.categoryMeta.euAllergenThresholdPercent}%: {analysis.euAllergensCount}
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#605E5C]">
              {analysis.basisMode === 'actual_total_weight'
                ? tr(language, {
                    ru: `Расчёт по фактическому весу готовой смеси (конц. ${analysis.effectiveConcentrationPercent.toFixed(1)}%)`,
                    en: `Calculated on actual total weight (${analysis.effectiveConcentrationPercent.toFixed(1)}% conc.)`,
                    it: `Calcolato sul peso totale reale (${analysis.effectiveConcentrationPercent.toFixed(1)}%)`,
                    es: `Calculado sobre el peso total real (${analysis.effectiveConcentrationPercent.toFixed(1)}%)`,
                    de: `Berechnet auf realem Gesamtgewicht (${analysis.effectiveConcentrationPercent.toFixed(1)}%)`,
                  })
                : tr(language, {
                    ru: `Спирт ещё не добавлен — оценка для целевой концентрации ${targetConcentration} (${analysis.effectiveConcentrationPercent}%)`,
                    en: `No solvent added yet — evaluated at target ${targetConcentration} (${analysis.effectiveConcentrationPercent}%)`,
                    it: `Senza solvente — valutato per ${targetConcentration} (${analysis.effectiveConcentrationPercent}%)`,
                    es: `Sin solvente — evaluado para ${targetConcentration} (${analysis.effectiveConcentrationPercent}%)`,
                    de: `Ohne Lösungsmittel — bewertet für ${targetConcentration} (${analysis.effectiveConcentrationPercent}%)`,
                  })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <UnifiedSelect
            value={category}
            onChange={(e) => onChangeCategory(e.target.value as IfraCategoryCode)}
            className="rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181917]"
          >
            {IFRA_CATEGORY_LIST.map((cat) => (
              <option key={cat.code} value={cat.code}>
                {cat.shortLabel[language]}
              </option>
            ))}
          </UnifiedSelect>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#FAF9F8]"
          >
            <span>
              {expanded
                ? tr(language, {
                    ru: 'Скрыть детали',
                    en: 'Hide details',
                    it: 'Nascondi',
                    es: 'Ocultar',
                    de: 'Ausblenden',
                  })
                : tr(language, {
                    ru: `Аллергены (${analysis.cumulativeAllergens.length})`,
                    en: `Allergens (${analysis.cumulativeAllergens.length})`,
                    it: `Allergeni (${analysis.cumulativeAllergens.length})`,
                    es: `Alérgenos (${analysis.cumulativeAllergens.length})`,
                    de: `Allergene (${analysis.cumulativeAllergens.length})`,
                  })}
            </span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="border-t border-[#EAEAE6] px-4 py-3.5 space-y-4 bg-white rounded-b-xl">
          <p className="text-[11px] text-[#605E5C]">
            <strong className="text-[#181917]">{analysis.categoryMeta.label[language]}:</strong>{' '}
            {analysis.categoryMeta.description[language]}
          </p>

          {/* Cumulative Allergens */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-[#181917]">
              {tr(language, {
                ru: 'Суммарные аллергены и ограниченные вещества (натуральные масла + синтетика)',
                en: 'Cumulative Allergens & Restricted Substances (Natural Oils + Synthetics)',
                it: 'Allergeni cumulativi e sostanze soggette a restrizione',
                es: 'Alérgenos acumulados y sustancias restringidas',
                de: 'Kumulative Allergene & beschränkte Stoffe',
              })}
            </h4>

            {analysis.cumulativeAllergens.length === 0 ? (
              <p className="text-xs text-[#605E5C]">
                {tr(language, {
                  ru: 'В текущей формуле не обнаружены отслеживаемые суммарные аллергены.',
                  en: 'No tracked cumulative allergens detected in this formula.',
                  it: 'Nessun allergene cumulativo rilevato.',
                  es: 'No se detectaron alérgenos acumulados.',
                  de: 'Keine kumulativen Allergene erkannt.',
                })}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {analysis.cumulativeAllergens.map((al) => {
                  const pctOfLimit =
                    al.limitPercent && al.limitPercent > 0
                      ? Math.min(100, (al.totalPercentInFinished / al.limitPercent) * 100)
                      : 0;
                  return (
                    <div
                      key={al.id}
                      className={`rounded-lg border p-2.5 space-y-1.5 ${
                        al.status === 'exceeded'
                          ? 'border-[#FECACA] bg-[#FEF2F2]'
                          : al.status === 'warning'
                            ? 'border-[#FDE68A] bg-[#FFFBEB]'
                            : 'border-[#EAEAE6] bg-[#FAFBF9]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#181917] truncate">{al.name}</div>
                          <div className="text-[10px] font-mono text-[#605E5C]">CAS {al.cas}</div>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <div
                            className={`font-bold ${
                              al.status === 'exceeded'
                                ? 'text-[#DC2626]'
                                : al.status === 'warning'
                                  ? 'text-[#B45309]'
                                  : 'text-[#181917]'
                            }`}
                          >
                            {al.totalPercentInFinished.toFixed(3)}%
                          </div>
                          <div className="text-[10px] text-[#605E5C]">
                            {al.limitPercent !== undefined
                              ? `max ${al.limitPercent}%`
                              : al.euDeclarationRequired
                                ? 'EU label'
                                : '—'}
                          </div>
                        </div>
                      </div>

                      {al.limitPercent !== undefined && al.limitPercent > 0 && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E4E4E0]">
                          <div
                            className={`h-full ${
                              al.status === 'exceeded'
                                ? 'bg-[#DC2626]'
                                : al.status === 'warning'
                                  ? 'bg-[#D97706]'
                                  : 'bg-[#15803D]'
                            }`}
                            style={{ width: `${Math.max(3, pctOfLimit)}%` }}
                          />
                        </div>
                      )}

                      <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-[#605E5C]">
                        {al.contributors.map((c) => (
                          <span key={`${al.id}-${c.componentId}`} className="font-mono">
                            {c.componentName}: {c.contributionPercent.toFixed(3)}%
                            {c.isNaturalSource ? ` (~${c.typicalPercentInMaterial}%)` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Individual Restricted Materials Table */}
          {restrictedComponents.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-[#181917]">
                {tr(language, {
                  ru: `Индивидуальные ограничения IFRA (${analysis.categoryMeta.shortLabel[language]})`,
                  en: `Individual IFRA Material Limits (${analysis.categoryMeta.shortLabel[language]})`,
                  it: `Limiti individuali IFRA (${analysis.categoryMeta.shortLabel[language]})`,
                  es: `Límites individuales IFRA (${analysis.categoryMeta.shortLabel[language]})`,
                  de: `Individuelle IFRA-Grenzwerte (${analysis.categoryMeta.shortLabel[language]})`,
                })}
              </h4>
              <div className="overflow-x-auto rounded-lg border border-[#EAEAE6]">
                <table className="w-full text-xs">
                  <thead className="bg-[#FAFBF9] text-[11px] text-[#605E5C] border-b border-[#EAEAE6]">
                    <tr>
                      <th className="py-1.5 px-2.5 text-left">
                        {tr(language, {
                          ru: 'Материал',
                          en: 'Material',
                          it: 'Materiale',
                          es: 'Material',
                          de: 'Material',
                        })}
                      </th>
                      <th className="py-1.5 px-2 text-right">
                        {tr(language, {
                          ru: 'В продукте',
                          en: 'In finished',
                          it: 'Nel finito',
                          es: 'En final',
                          de: 'Im Endprodukt',
                        })}
                      </th>
                      <th className="py-1.5 px-2 text-right">
                        {tr(language, {
                          ru: 'Лимит категории',
                          en: 'Category limit',
                          it: 'Limite cat.',
                          es: 'Límite cat.',
                          de: 'Kat.-Limit',
                        })}
                      </th>
                      <th className="py-1.5 px-2.5 text-right">
                        {tr(language, {
                          ru: 'Статус',
                          en: 'Status',
                          it: 'Stato',
                          es: 'Estado',
                          de: 'Status',
                        })}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAEAE6]">
                    {restrictedComponents.map((r) => (
                      <tr key={r.componentId}>
                        <td className="py-1.5 px-2.5 font-medium text-[#181917]">{r.name}</td>
                        <td className="py-1.5 px-2 text-right font-mono tabular-nums">
                          {r.percentInFinished.toFixed(3)}%
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono tabular-nums text-[#605E5C]">
                          {r.effectiveLimitPercent !== undefined
                            ? `${r.effectiveLimitPercent}%`
                            : '—'}
                        </td>
                        <td className="py-1.5 px-2.5 text-right text-[11px] font-semibold">
                          {r.status === 'prohibited' ? (
                            <span className="text-[#DC2626]">
                              {tr(language, {
                                ru: 'Запрещён',
                                en: 'Prohibited',
                                it: 'Vietato',
                                es: 'Prohibido',
                                de: 'Verboten',
                              })}
                            </span>
                          ) : r.status === 'exceeded' ? (
                            <span className="text-[#DC2626]">
                              {tr(language, {
                                ru: 'Превышен',
                                en: 'Exceeded',
                                it: 'Superato',
                                es: 'Excedido',
                                de: 'Überschritten',
                              })}
                            </span>
                          ) : r.status === 'warning' ? (
                            <span className="text-[#B45309]">
                              {tr(language, {
                                ru: '≥ 80% лимита',
                                en: '≥ 80% limit',
                                it: '≥ 80% limite',
                                es: '≥ 80% límite',
                                de: '≥ 80% Limit',
                              })}
                            </span>
                          ) : (
                            <span className="text-[#15803D]">OK</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
