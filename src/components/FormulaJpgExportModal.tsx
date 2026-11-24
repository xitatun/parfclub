import { Check, Download, Image as ImageIcon, Loader2, X } from 'lucide-react';
import { domToCanvas } from 'modern-screenshot';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FAMILY_HEX_MAP,
  getConcentrationLabel,
  getNoteTierLabel,
  getNoteTierShort,
  getOlfactoryFamilyLabel,
  getOlfactoryFamilyShort,
  getSillageLabel,
  OLFACTORY_FAMILIES,
} from '../data/constants';
import { tr } from '../data/i18n';
import type {
  AppCurrency,
  AppLanguage,
  FormulaComponent,
  Ingredient,
  NoteTier,
  OlfactoryFamilyKey,
  PerfumeProject,
} from '../types/perfume';
import {
  calculateFormulaSummary,
  deriveOlfactoryProfileFromFormula,
  formatGrams,
  formatPercent,
  getIntlLocale,
} from '../utils/calculations';

interface FormulaJpgExportModalProps {
  open: boolean;
  onClose: () => void;
  project: PerfumeProject | null;
  ingredients: Ingredient[];
  language: AppLanguage;
  currency?: AppCurrency;
  selectedVariantId?: string | null;
  onToast?: (msg: string) => void;
}

export function FormulaJpgExportModal({
  open,
  onClose,
  project,
  ingredients,
  language,
  selectedVariantId = null,
  onToast,
}: FormulaJpgExportModalProps) {
  const [includeIdea, setIncludeIdea] = useState(true);
  const [includeOlfactory, setIncludeOlfactory] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const captureRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const activeVariant = useMemo(() => {
    if (!project || !selectedVariantId) return null;
    return (project.variants || []).find((v) => v.id === selectedVariantId) || null;
  }, [project, selectedVariantId]);

  const activeComponents: FormulaComponent[] = useMemo(
    () => (activeVariant ? activeVariant.components : project?.components || []),
    [activeVariant, project]
  );

  const summary = useMemo(
    () => calculateFormulaSummary(activeComponents),
    [activeComponents]
  );

  const effectiveProfile = useMemo(() => {
    if (!project) return {} as Record<OlfactoryFamilyKey, number>;
    const rawProfile = project.olfactoryMap?.profile;
    const hasManual =
      rawProfile && Object.values(rawProfile).some((v) => (Number(v) || 0) > 0);
    return hasManual
      ? rawProfile
      : deriveOlfactoryProfileFromFormula(activeComponents);
  }, [project, activeComponents]);

  const sortedProfileFamilies = useMemo(() => {
    return OLFACTORY_FAMILIES.map((f) => ({
      ...f,
      value: Number(effectiveProfile[f.key] || 0),
    }))
      .filter((f) => f.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [effectiveProfile]);

  const tierBreakdown = useMemo(() => {
    const map: Record<NoteTier, FormulaComponent[]> = {
      top: [],
      heart: [],
      base: [],
      solvent: [],
    };
    for (const c of activeComponents) {
      map[c.tier].push(c);
    }
    return map;
  }, [activeComponents]);

  const ingById = useMemo(() => {
    const map = new Map<string, Ingredient>();
    for (const i of ingredients) map.set(i.id, i);
    return map;
  }, [ingredients]);

  if (!open || !project) return null;

  const targetConcType = activeVariant
    ? activeVariant.targetConcentration
    : project.targetConcentration;
  const targetBottleMl = activeVariant
    ? activeVariant.targetBottleMl
    : project.targetBottleMl;

  const totalWeight = summary.totalWeightGrams;
  const totalConcWeight = summary.aromaticMixtureGrams;

  const dateText = new Date().toLocaleDateString(getIntlLocale(language), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleDownloadJpg = async () => {
    if (!captureRef.current || isExporting) return;
    setIsExporting(true);
    try {
      if (typeof document !== 'undefined' && 'fonts' in document && document.fonts?.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // ignore
        }
      }
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

      const el = captureRef.current;
      const width = el.offsetWidth || 900;
      const height = el.scrollHeight || el.offsetHeight || 1100;

      const canvas = await domToCanvas(el, {
        width,
        height,
        scale: 2,
        backgroundColor: '#FFFFFF',
        maximumCanvasSize: 16384,
        timeout: 6000,
        font: navigator.onLine ? { preferredFormat: 'woff2' } : false,
      });

      const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
      const safeTitle = (project.title || 'formula')
        .replace(/[^\p{L}\p{N}_-]+/gu, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);
      const fileName = `${project.code || 'PRJ'}-${safeTitle || 'formula'}-formula.jpg`;

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      onToast?.(
        tr(language, {
          ru: `Формула сохранена в ${fileName}`,
          en: `Formula saved to ${fileName}`,
          it: `Formula salvata in ${fileName}`,
          es: `Fórmula guardada en ${fileName}`,
          de: `Formel gespeichert als ${fileName}`,
        })
      );
      onClose();
    } catch {
      onToast?.(
        tr(language, {
          ru: 'Не удалось сформировать JPG-изображение',
          en: 'Failed to export JPG image',
          it: 'Impossibile esportare immagine JPG',
          es: 'No se pudo exportar la imagen JPG',
          de: 'JPG-Export fehlgeschlagen',
        })
      );
    } finally {
      setIsExporting(false);
    }
  };

  const sheetContent = (
    <div
      style={{ width: '900px' }}
      className="bg-[#FFFFFF] text-[#181917] p-9 space-y-6 box-border font-sans"
    >
      {/* Document Header */}
      <header className="border-b-2 border-[#181917] pb-4 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--theme-accent)]">
            {tr(language, {
              ru: 'Ателье Эссенций · Карта формулы',
              en: 'Atelier Essences · Formula Sheet',
              it: 'Atelier Essences · Scheda Formula',
              es: 'Atelier Essences · Ficha de Fórmula',
              de: 'Atelier Essences · Formelblatt',
            })}
          </div>
          <h1 className="mt-1.5 font-serif text-[24px] font-bold leading-tight text-[#181917]">
            {project.title || '—'}
            {activeVariant ? ` — ${activeVariant.name}` : ''}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#575955]">
            <span className="font-mono font-semibold text-[#181917]">{project.code}</span>
            <span>·</span>
            <span>{getConcentrationLabel(targetConcType, language)}</span>
            <span>·</span>
            <span className="font-mono tabular-nums">
              {targetBottleMl} {language === 'ru' ? 'мл' : 'ml'}
            </span>
            <span>·</span>
            <span className="font-mono tabular-nums">
              {tr(language, {
                ru: `Масса: ${formatGrams(totalWeight, 2, language)}`,
                en: `Total: ${formatGrams(totalWeight, 2, language)}`,
                it: `Totale: ${formatGrams(totalWeight, 2, language)}`,
                es: `Total: ${formatGrams(totalWeight, 2, language)}`,
                de: `Gesamt: ${formatGrams(totalWeight, 2, language)}`,
              })}
            </span>
            <span>·</span>
            <span className="font-mono tabular-nums">
              {tr(language, {
                ru: `Концентрат: ${formatGrams(totalConcWeight, 2, language)}`,
                en: `Concentrate: ${formatGrams(totalConcWeight, 2, language)}`,
                it: `Concentrato: ${formatGrams(totalConcWeight, 2, language)}`,
                es: `Concentrado: ${formatGrams(totalConcWeight, 2, language)}`,
                de: `Konzentrat: ${formatGrams(totalConcWeight, 2, language)}`,
              })}
            </span>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] uppercase tracking-wider text-[#6B6D68]">
            {tr(language, {
              ru: 'Дата',
              en: 'Date',
              it: 'Data',
              es: 'Fecha',
              de: 'Datum',
            })}
          </div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-[#181917]">{dateText}</div>
        </div>
      </header>

      {/* Optional: Idea & Inspiration */}
      {includeIdea && (project.idea?.trim() || project.inspiration?.trim()) && (
        <section className="rounded-lg border border-[#E4E4E0] bg-[#FAF9F8] p-4 space-y-2.5">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--theme-accent)]">
            {tr(language, {
              ru: 'Идея и задумка аромата',
              en: 'Concept & Inspiration',
              it: 'Idea e Ispirazione',
              es: 'Idea e Inspiración',
              de: 'Idee & Inspiration',
            })}
          </h2>
          {project.idea?.trim() && (
            <div>
              <div className="text-[11px] font-semibold text-[#575955]">
                {tr(language, {
                  ru: 'Идея',
                  en: 'Concept',
                  it: 'Idea',
                  es: 'Idea',
                  de: 'Idee',
                })}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-[#181917] whitespace-pre-line">
                {project.idea.trim()}
              </p>
            </div>
          )}
          {project.inspiration?.trim() && (
            <div>
              <div className="text-[11px] font-semibold text-[#575955]">
                {tr(language, {
                  ru: 'Задумка / Вдохновение',
                  en: 'Inspiration / Mood',
                  it: 'Ispirazione',
                  es: 'Inspiración',
                  de: 'Inspiration',
                })}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-[#181917] whitespace-pre-line">
                {project.inspiration.trim()}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Required: Composition Table */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#181917] whitespace-nowrap">
            {tr(language, {
              ru: `Состав формулы (${activeComponents.length} комп.)`,
              en: `Formula Composition (${activeComponents.length} items)`,
              it: `Composizione Formula (${activeComponents.length})`,
              es: `Composición de Fórmula (${activeComponents.length})`,
              de: `Formelzusammensetzung (${activeComponents.length})`,
            })}
          </h2>
          <span className="font-mono text-[11px] text-[#575955] tabular-nums whitespace-nowrap shrink-0">
            {tr(language, {
              ru: `Чистая душа: ${formatGrams(summary.pureAromaticGrams, 2, language)} (${formatPercent(summary.pureConcentrationPercent, 1)})`,
              en: `Neat oil: ${formatGrams(summary.pureAromaticGrams, 2, language)} (${formatPercent(summary.pureConcentrationPercent, 1)})`,
              it: `Olio puro: ${formatGrams(summary.pureAromaticGrams, 2, language)} (${formatPercent(summary.pureConcentrationPercent, 1)})`,
              es: `Aceite puro: ${formatGrams(summary.pureAromaticGrams, 2, language)} (${formatPercent(summary.pureConcentrationPercent, 1)})`,
              de: `Reinöl: ${formatGrams(summary.pureAromaticGrams, 2, language)} (${formatPercent(summary.pureConcentrationPercent, 1)})`,
            })}
          </span>
        </div>

        <table className="w-full table-auto border-collapse text-left text-xs border border-[#E4E4E0]">
          <thead>
            <tr className="bg-[#FAF9F8] border-b border-[#E4E4E0] text-[10.5px] font-semibold uppercase tracking-wider text-[#575955]">
              <th className="py-2 px-2.5 w-8 text-center whitespace-nowrap">#</th>
              <th className="py-2 px-2.5 whitespace-nowrap">
                {tr(language, {
                  ru: 'Название ингредиента',
                  en: 'Ingredient Name',
                  it: 'Nome Ingrediente',
                  es: 'Nombre del Ingrediente',
                  de: 'Rohstoffname',
                })}
              </th>
              <th className="py-2 px-2 whitespace-nowrap">
                {tr(language, {
                  ru: 'Ярус',
                  en: 'Tier',
                  it: 'Livello',
                  es: 'Nivel',
                  de: 'Ebene',
                })}
              </th>
              <th className="py-2 px-2 text-right whitespace-nowrap">
                {tr(language, {
                  ru: 'Развед.',
                  en: 'Dil.',
                  it: 'Dil.',
                  es: 'Dil.',
                  de: 'Verd.',
                })}
              </th>
              <th className="py-2 px-2 text-right whitespace-nowrap">
                {tr(language, {
                  ru: 'Вес',
                  en: 'Weight',
                  it: 'Peso',
                  es: 'Peso',
                  de: 'Gewicht',
                })}
              </th>
              <th className="py-2 px-2.5 text-right whitespace-nowrap">
                {tr(language, {
                  ru: '% в формуле',
                  en: '% Formula',
                  it: '% Formula',
                  es: '% Fórmula',
                  de: '% Formel',
                })}
              </th>
              <th className="py-2 px-2.5 text-right whitespace-nowrap">
                {tr(language, {
                  ru: '% в конц.',
                  en: '% Conc.',
                  it: '% Conc.',
                  es: '% Conc.',
                  de: '% Konz.',
                })}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDEBE9]">
            {activeComponents.map((comp, idx) => {
              const pctFormula =
                totalWeight > 0 ? (Math.max(0, comp.weightGrams) / totalWeight) * 100 : 0;
              const pctConc =
                comp.tier !== 'solvent' && totalConcWeight > 0
                  ? (Math.max(0, comp.weightGrams) / totalConcWeight) * 100
                  : null;
              const linked = comp.ingredientId ? ingById.get(comp.ingredientId) : undefined;
              return (
                <tr key={comp.id} className={idx % 2 === 1 ? 'bg-[#FAF9F8]/50' : 'bg-white'}>
                  <td className="py-1.5 px-2.5 text-center font-mono text-[11px] text-[#787A74] tabular-nums whitespace-nowrap">
                    {idx + 1}
                  </td>
                  <td className="py-1.5 px-2.5">
                    <div className="flex items-baseline gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-xs shrink-0 translate-y-[1px]"
                        style={{ backgroundColor: FAMILY_HEX_MAP[comp.family] || '#6B6D68' }}
                      />
                      <div className="min-w-0 leading-snug">
                        <span className="font-medium text-[#181917]">{comp.name}</span>
                        {linked?.inciOrCas && (
                          <span className="ml-2 font-mono text-[10px] text-[#787A74] whitespace-nowrap">
                            ({linked.inciOrCas})
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-1.5 px-2 text-[11px] text-[#575955] whitespace-nowrap">
                    {getNoteTierShort(comp.tier, language)}
                  </td>
                  <td className="py-1.5 px-2 text-right font-mono text-[11px] tabular-nums text-[#575955] whitespace-nowrap">
                    {comp.dilutionPercent}%
                  </td>
                  <td className="py-1.5 px-2 text-right font-mono font-semibold tabular-nums text-[#181917] whitespace-nowrap">
                    {formatGrams(comp.weightGrams, 3, language)}
                  </td>
                  <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums text-[var(--theme-accent)] whitespace-nowrap">
                    {formatPercent(pctFormula, 2)}
                  </td>
                  <td className="py-1.5 px-2.5 text-right font-mono tabular-nums text-[#4B4D48] whitespace-nowrap">
                    {pctConc !== null ? formatPercent(pctConc, 2) : '—'}
                  </td>
                </tr>
              );
            })}
            {activeComponents.length === 0 && (
              <tr>
                <td colSpan={7} className="py-6 text-center text-xs text-[#787A74]">
                  {tr(language, {
                    ru: 'В формуле пока нет компонентов',
                    en: 'No components in this formula yet',
                    it: 'Nessun componente nella formula',
                    es: 'Sin componentes en la fórmula',
                    de: 'Noch keine Komponenten in dieser Formel',
                  })}
                </td>
              </tr>
            )}
          </tbody>
          {activeComponents.length > 0 && (
            <tfoot>
              <tr className="bg-[#FAF9F8] border-t border-[#D2D0CE] font-semibold text-xs text-[#181917]">
                <td colSpan={4} className="py-2 px-2.5 text-right">
                  {tr(language, {
                    ru: 'Итого:',
                    en: 'Total:',
                    it: 'Totale:',
                    es: 'Total:',
                    de: 'Gesamt:',
                  })}
                </td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">
                  {formatGrams(totalWeight, 2, language)}
                </td>
                <td className="py-2 px-2.5 text-right font-mono tabular-nums">100.00%</td>
                <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                  {totalConcWeight > 0 ? '100.00%' : '—'}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </section>

      {/* Optional: Olfactory Map / Pyramid / Profile */}
      {includeOlfactory && (
        <section className="rounded-lg border border-[#E4E4E0] bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDEBE9] pb-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--theme-accent)]">
              {tr(language, {
                ru: 'Ольфакторная карта · Пирамида · Профиль',
                en: 'Olfactory Map · Pyramid · Profile',
                it: 'Mappa Olfattiva · Piramide · Profilo',
                es: 'Mapa Olfativo · Pirámide · Perfil',
                de: 'Duftkarte · Pyramide · Duftprofil',
              })}
            </h2>
            <div className="flex items-center gap-3 text-[11px] text-[#575955]">
              <span>
                {tr(language, {
                  ru: 'Стойкость:',
                  en: 'Longevity:',
                  it: 'Persistenza:',
                  es: 'Duración:',
                  de: 'Haltbarkeit:',
                })}{' '}
                <strong className="font-mono text-[#181917]">
                  ~{project.olfactoryMap?.longevityHours || 8}{' '}
                  {language === 'ru' ? 'ч' : 'h'}
                </strong>
              </span>
              <span>·</span>
              <span>
                {tr(language, {
                  ru: 'Шлейф:',
                  en: 'Sillage:',
                  it: 'Sillage:',
                  es: 'Estela:',
                  de: 'Sillage:',
                })}{' '}
                <strong className="text-[#181917]">
                  {getSillageLabel(project.olfactoryMap?.sillageLevel || 'moderate', language)}
                </strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Pyramid T/H/B */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold text-[#181917]">
                {tr(language, {
                  ru: 'Ольфакторная пирамида',
                  en: 'Olfactory Pyramid',
                  it: 'Piramide Olfattiva',
                  es: 'Pirámide Olfativa',
                  de: 'Duftpyramide',
                })}
              </div>
              {(['top', 'heart', 'base'] as const).map((tierKey) => {
                const mapNotes =
                  tierKey === 'top'
                    ? project.olfactoryMap?.topNotes || []
                    : tierKey === 'heart'
                      ? project.olfactoryMap?.heartNotes || []
                      : project.olfactoryMap?.baseNotes || [];
                const desiredText =
                  tierKey === 'top'
                    ? project.desiredNotes?.top
                    : tierKey === 'heart'
                      ? project.desiredNotes?.heart
                      : project.desiredNotes?.base;
                const formulaTierComps = tierBreakdown[tierKey];
                const pctOfPure = summary.tierPercentOfPure[tierKey];

                const notesSummary =
                  mapNotes.length > 0
                    ? mapNotes.map((n) => n.name).join(', ')
                    : desiredText?.trim()
                      ? desiredText.trim()
                      : formulaTierComps.length > 0
                        ? formulaTierComps.map((c) => c.name).join(', ')
                        : '—';

                return (
                  <div
                    key={tierKey}
                    className="rounded border border-[#EDEBE9] bg-[#FAF9F8] px-3 py-2 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#181917]">
                        {getNoteTierLabel(tierKey, language)}
                      </span>
                      <span className="font-mono font-semibold text-[var(--theme-accent)] tabular-nums">
                        {formatPercent(pctOfPure, 1)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#575955] leading-snug">
                      {notesSummary}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Olfactory Family Profile */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold text-[#181917]">
                {tr(language, {
                  ru: 'Ольфакторный профиль',
                  en: 'Olfactory Profile',
                  it: 'Profilo Olfattivo',
                  es: 'Perfil Olfativo',
                  de: 'Duftprofil',
                })}
              </div>
              {sortedProfileFamilies.length > 0 ? (
                <div className="space-y-2">
                  {sortedProfileFamilies.map((fam) => {
                    const pct = Math.max(0, Math.min(100, (fam.value / 10) * 100));
                    return (
                      <div key={fam.key} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#323130] font-medium">
                            {getOlfactoryFamilyLabel(fam.key, language)}
                          </span>
                          <span className="font-mono text-[10.5px] text-[#6B6D68] tabular-nums">
                            {fam.value}/10
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#EDEBE9] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: FAMILY_HEX_MAP[fam.key] || 'var(--theme-accent)',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded border border-dashed border-[#E4E4E0] p-4 text-center text-xs text-[#787A74]">
                  {tr(language, {
                    ru: 'Профиль не заполнен',
                    en: 'Profile not set yet',
                    it: 'Profilo non compilato',
                    es: 'Perfil sin completar',
                    de: 'Profil nicht ausgefüllt',
                  })}
                </div>
              )}

              {project.olfactoryMap?.evaporationNotes?.trim() && (
                <div className="pt-1 text-[11px] text-[#575955] leading-snug">
                  <span className="font-semibold text-[#181917]">
                    {tr(language, {
                      ru: 'Раскрытие: ',
                      en: 'Evolution: ',
                      it: 'Evoluzione: ',
                      es: 'Evolución: ',
                      de: 'Verlauf: ',
                    })}
                  </span>
                  {project.olfactoryMap.evaporationNotes.trim()}
                </div>
              )}
            </div>
          </div>

          {project.components.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1 border-t border-[#EDEBE9]">
              {OLFACTORY_FAMILIES.filter((f) => (effectiveProfile[f.key] || 0) > 0).map((f) => (
                <span
                  key={f.key}
                  className="inline-flex items-center gap-1.5 rounded border border-[#E4E4E0] bg-[#FAF9F8] px-2 py-0.5 text-[10.5px] text-[#323130]"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: FAMILY_HEX_MAP[f.key] }}
                  />
                  <span>{getOlfactoryFamilyShort(f.key, language)}</span>
                </span>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );

  return (
    <div
      data-capture-ignore="true"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="formula-jpg-export-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[min(90vh,780px)] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#D2D0CE] bg-white shadow-2xl text-[#181917]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E4E4E0] bg-[#FAF9F8] px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] shrink-0">
              <ImageIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="formula-jpg-export-title"
                className="text-sm font-semibold text-[#181917] truncate"
              >
                {tr(language, {
                  ru: 'Сохранить формулу в JPG (.jpg)',
                  en: 'Export Formula as JPG (.jpg)',
                  it: 'Esporta Formula in JPG (.jpg)',
                  es: 'Exportar Fórmula en JPG (.jpg)',
                  de: 'Formel als JPG (.jpg) speichern',
                })}
              </h2>
              <p className="text-[11px] text-[#605E5C] truncate">
                {project.code} · {project.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#797775] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors shrink-0"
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

        {/* Controls Bar: Selectable Sections */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E0] bg-white px-5 py-3 shrink-0">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#181917]">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[var(--theme-accent)] text-white">
                <Check className="h-3 w-3" />
              </span>
              <span>
                {tr(language, {
                  ru: 'Состав (название, вес, %)',
                  en: 'Composition (name, weight, %)',
                  it: 'Composizione (nome, peso, %)',
                  es: 'Composición (nombre, peso, %)',
                  de: 'Zusammensetzung (Name, Gewicht, %)',
                })}
              </span>
            </span>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeIdea}
                onChange={(e) => setIncludeIdea(e.target.checked)}
                className="h-4 w-4 rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
              />
              <span className="font-medium text-[#323130]">
                {tr(language, {
                  ru: 'Идея и задумка',
                  en: 'Idea & Concept',
                  it: 'Idea e Concept',
                  es: 'Idea y Concepto',
                  de: 'Idee & Konzept',
                })}
              </span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeOlfactory}
                onChange={(e) => setIncludeOlfactory(e.target.checked)}
                className="h-4 w-4 rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
              />
              <span className="font-medium text-[#323130]">
                {tr(language, {
                  ru: 'Ольфакторная карта / пирамида / профиль',
                  en: 'Olfactory Map / Pyramid / Profile',
                  it: 'Mappa Olfattiva / Piramide / Profilo',
                  es: 'Mapa Olfativo / Pirámide / Perfil',
                  de: 'Duftkarte / Pyramide / Duftprofil',
                })}
              </span>
            </label>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D2D0CE] bg-white px-3.5 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1]"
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
              disabled={isExporting}
              onClick={() => void handleDownloadJpg()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-60"
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>
                {tr(language, {
                  ru: 'Скачать .jpg',
                  en: 'Download .jpg',
                  it: 'Scarica .jpg',
                  es: 'Descargar .jpg',
                  de: 'Als .jpg laden',
                })}
              </span>
            </button>
          </div>
        </div>

        {/* Live Preview */}
        <div className="flex-1 min-h-0 overflow-auto bg-[#EEEEEC] p-4 sm:p-6 flex justify-center">
          <div className="rounded-lg border border-[#D2D0CE] bg-white shadow-md overflow-hidden self-start max-w-full overflow-x-auto">
            {sheetContent}
          </div>
        </div>

        {/* Offscreen full-size clean target for capture */}
        <div
          aria-hidden="true"
          className="fixed -left-[99999px] top-0 pointer-events-none select-none bg-[#FFFFFF]"
        >
          <div ref={captureRef}>{sheetContent}</div>
        </div>
      </div>
    </div>
  );
}
