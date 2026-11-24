import React, { useMemo, useState } from 'react';
import { BookOpen, Check, ChevronDown, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { getJournalVerdictLabel, JOURNAL_VERDICT_LABELS } from '../data/constants';
import { tr } from '../data/i18n';
import type { AppLanguage, JournalEntry, JournalVerdict } from '../types/perfume';
import { ScentEvolutionMiniPreview } from './ScentEvolutionPanel';
import { UnifiedSelect } from './UnifiedSelect';

const DIARY_LOCALE_MAP: Record<AppLanguage, string> = {
  ru: 'ru-RU',
  en: 'en-US',
  it: 'it-IT',
  es: 'es-ES',
  de: 'de-DE',
};

export interface DiaryDateParts {
  dayNumber: string;
  weekdayShort: string;
  weekdayLong: string;
  monthShort: string;
  monthYearLong: string;
  monthKey: string;
  fullFormatted: string;
}

export function parseDiaryDateParts(isoDate: string, language: AppLanguage): DiaryDateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  const locale = DIARY_LOCALE_MAP[language] || 'ru-RU';
  if (!match) {
    return {
      dayNumber: isoDate.slice(-2) || '—',
      weekdayShort: '',
      weekdayLong: '',
      monthShort: '',
      monthYearLong: isoDate,
      monthKey: isoDate.slice(0, 7) || 'unknown',
      fullFormatted: isoDate,
    };
  }
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, monthIdx, day);
  return {
    dayNumber: String(day).padStart(2, '0'),
    weekdayShort: new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(dt),
    weekdayLong: new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(dt),
    monthShort: new Intl.DateTimeFormat(locale, { month: 'short' }).format(dt),
    monthYearLong: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(dt),
    monthKey: `${match[1]}-${match[2]}`,
    fullFormatted: new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(dt),
  };
}

export function calculateDiaryDayDelta(fromIso: string, toIso: string): number | null {
  const m1 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromIso.trim());
  const m2 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(toIso.trim());
  if (!m1 || !m2) return null;
  const t1 = Date.UTC(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
  const t2 = Date.UTC(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
  return Math.round((t2 - t1) / 86400000);
}

function formatDayGapLabel(absDays: number, language: AppLanguage): string {
  if (absDays === 0) {
    return tr(language, {
      ru: 'в тот же день',
      en: 'same day',
      it: 'stesso giorno',
      es: 'mismo día',
      de: 'am selben Tag',
    });
  }
  return tr(language, {
    ru: `${absDays} дн. интервал`,
    en: `${absDays}d gap`,
    it: `${absDays} gg`,
    es: `${absDays} d`,
    de: `${absDays} T.`,
  });
}

function getVerdictTextClass(verdict: JournalVerdict): string {
  switch (verdict) {
    case 'approved':
      return 'text-[#15803D]';
    case 'rejected':
      return 'text-[#B91C1C]';
    case 'needs_work':
      return 'text-[#B45309]';
    default:
      return 'text-[var(--theme-accent)]';
  }
}

function getVerdictNodeClass(verdict: JournalVerdict): string {
  switch (verdict) {
    case 'approved':
      return 'bg-[#15803D]';
    case 'rejected':
      return 'bg-[#B91C1C]';
    case 'needs_work':
      return 'bg-[#B45309]';
    default:
      return 'bg-[var(--theme-accent)]';
  }
}

export interface DiaryFeedProps {
  entries: JournalEntry[];
  entryNumberById: Map<string, number>;
  language: AppLanguage;
  sortOrder: 'desc' | 'asc';
  emptyMessage: string;
  dateLabel: string;
  verdictLabel: string;
  cancelLabel: string;
  focusChartLabel: string;
  addEvolutionLabel: string;
  deleteEntryAria: (label: string) => string;
  selectedEvolutionEntryId: string | null;
  evolutionPanelOpen: boolean;
  editingEntryId: string | null;
  editEntryDate: string;
  editEntryTrial: string;
  editEntryVerdict: JournalVerdict;
  editEntryContent: string;
  onChangeEditDate: (value: string) => void;
  onChangeEditTrial: (value: string) => void;
  onChangeEditVerdict: (value: JournalVerdict) => void;
  onChangeEditContent: (value: string) => void;
  onStartEdit: (entry: JournalEntry) => void;
  onSaveEdit: (e: React.FormEvent) => void;
  onCancelEdit: () => void;
  onDeleteEntry: (entryId: string) => void;
  onOpenPage?: (entryId: string) => void;
  onFocusEvolution: (entryId: string) => void;
}

export const DiaryFeed: React.FC<DiaryFeedProps> = ({
  entries,
  entryNumberById,
  language,
  sortOrder,
  emptyMessage,
  dateLabel,
  verdictLabel,
  cancelLabel,
  focusChartLabel,
  addEvolutionLabel,
  deleteEntryAria,
  selectedEvolutionEntryId,
  evolutionPanelOpen,
  editingEntryId,
  editEntryDate,
  editEntryTrial,
  editEntryVerdict,
  editEntryContent,
  onChangeEditDate,
  onChangeEditTrial,
  onChangeEditVerdict,
  onChangeEditContent,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDeleteEntry,
  onOpenPage,
  onFocusEvolution,
}) => {
  const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({});

  const { monthGroups, verdictStats } = useMemo(() => {
    const groups: { monthKey: string; monthLabel: string; entries: JournalEntry[] }[] = [];
    const idxMap = new Map<string, number>();
    const counts: Record<JournalVerdict, number> = {
      approved: 0,
      promising: 0,
      needs_work: 0,
      rejected: 0,
    };

    for (const entry of entries) {
      counts[entry.verdict] = (counts[entry.verdict] || 0) + 1;
      const parts = parseDiaryDateParts(entry.date, language);
      const existing = idxMap.get(parts.monthKey);
      if (existing !== undefined) {
        groups[existing].entries.push(entry);
      } else {
        idxMap.set(parts.monthKey, groups.length);
        groups.push({
          monthKey: parts.monthKey,
          monthLabel: parts.monthYearLong,
          entries: [entry],
        });
      }
    }

    return { monthGroups: groups, verdictStats: counts };
  }, [entries, language]);

  const previousEntryById = useMemo(() => {
    const map = new Map<string, JournalEntry | null>();
    entries.forEach((entry, idx) => {
      map.set(entry.id, idx > 0 ? entries[idx - 1] : null);
    });
    return map;
  }, [entries]);

  const toggleMonth = (monthKey: string) => {
    setCollapsedMonths((prev) => ({
      ...prev,
      [monthKey]: !prev[monthKey],
    }));
  };

  if (entries.length === 0) {
    return (
      <div className="rounded-xl border border-[#E4E4E0] bg-white p-10 text-center space-y-2">
        <BookOpen className="mx-auto h-6 w-6 text-[#8B8D87]" />
        <p className="text-sm text-[#787A74]">{emptyMessage}</p>
      </div>
    );
  }

  const activeVerdicts = (Object.keys(JOURNAL_VERDICT_LABELS) as JournalVerdict[]).filter(
    (v) => verdictStats[v] > 0
  );

  return (
    <div className="space-y-4">
      {/* Compact Chronological Progression Summary */}
      <div className="rounded-xl border border-[#E4E4E0] bg-white px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B6D68] tabular-nums">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-[#181917]">
            {tr(language, {
              ru: 'Хронология',
              en: 'Timeline',
              it: 'Cronologia',
              es: 'Línea temporal',
              de: 'Zeitstrahl',
            })}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {sortOrder === 'desc'
              ? tr(language, {
                  ru: 'от недавних к ранним',
                  en: 'latest to earliest',
                  it: 'dai più recenti ai primi',
                  es: 'de recientes a iniciales',
                  de: 'neueste zuerst',
                })
              : tr(language, {
                  ru: 'от первых проб к недавним',
                  en: 'earliest to latest',
                  it: 'dai primi ai più recenti',
                  es: 'de iniciales a recientes',
                  de: 'älteste zuerst',
                })}
          </span>
        </div>

        {activeVerdicts.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            {activeVerdicts.map((v, idx) => (
              <React.Fragment key={v}>
                {idx > 0 && (
                  <span aria-hidden="true" className="text-[#C8C8C2]">
                    ·
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <span className={`font-medium ${getVerdictTextClass(v)}`}>
                    {getJournalVerdictLabel(v, language)}
                  </span>
                  <span className="font-mono text-[#787A74]">{verdictStats[v]}</span>
                </span>
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Monthly Timeline Chapters */}
      {monthGroups.map((group) => {
        const isCollapsed = Boolean(collapsedMonths[group.monthKey]);
        return (
          <section
            key={group.monthKey}
            className="rounded-xl border border-[#E4E4E0] bg-white p-5 sm:p-6"
          >
            <div
              className={`flex items-center justify-between gap-3 ${
                isCollapsed ? '' : 'border-b border-[#EAEAE6] pb-3.5 mb-5'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleMonth(group.monthKey)}
                className="inline-flex items-center gap-2 text-left group"
                aria-expanded={!isCollapsed}
              >
                {isCollapsed ? (
                  <ChevronRight className="h-4 w-4 text-[#787A74] group-hover:text-[#181917]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#787A74] group-hover:text-[#181917]" />
                )}
                <h3 className="font-serif text-lg font-semibold capitalize text-[#181917] group-hover:text-[var(--theme-accent)] transition-colors">
                  {group.monthLabel}
                </h3>
              </button>

              <span className="font-mono text-xs text-[#787A74] tabular-nums">
                {group.entries.length}{' '}
                {tr(language, {
                  ru: 'зап.',
                  en: 'ent.',
                  it: 'voci',
                  es: 'ent.',
                  de: 'Eintr.',
                })}
              </span>
            </div>

            {!isCollapsed && (
              <ol className="space-y-0">
                {group.entries.map((entry, idxInMonth) => {
                  const parts = parseDiaryDateParts(entry.date, language);
                  const seqNum = entryNumberById.get(entry.id) ?? 1;
                  const isEditing = editingEntryId === entry.id;
                  const isFirstInMonth = idxInMonth === 0;
                  const isLastInMonth = idxInMonth === group.entries.length - 1;
                  const prevEntry = previousEntryById.get(entry.id);
                  const rawGap = prevEntry
                    ? calculateDiaryDayDelta(prevEntry.date, entry.date)
                    : null;
                  const gapLabel =
                    rawGap !== null ? formatDayGapLabel(Math.abs(rawGap), language) : null;

                  return (
                    <li key={entry.id} className="relative flex items-stretch gap-3 sm:gap-4">
                      {/* Date Margin Gutter */}
                      <div
                        className={`w-14 sm:w-16 shrink-0 text-right select-none ${
                          isLastInMonth ? 'pb-1' : 'pb-6'
                        }`}
                      >
                        <div className="font-serif text-2xl sm:text-[26px] font-semibold tabular-nums text-[#181917] leading-none">
                          {parts.dayNumber}
                        </div>
                        <div className="mt-1 text-[11px] font-medium text-[#6B6D68] capitalize truncate">
                          {parts.weekdayShort}
                          {parts.monthShort ? ` · ${parts.monthShort}` : ''}
                        </div>
                        <div className="mt-0.5 font-mono text-[10.5px] text-[#8B8D87] tabular-nums">
                          №{seqNum}
                        </div>
                      </div>

                      {/* Timeline Axis Spine + Verdict Node */}
                      <div className="relative flex w-5 shrink-0 justify-center" aria-hidden="true">
                        {!isFirstInMonth && (
                          <div className="absolute top-0 h-2.5 w-px bg-[#E4E4E0]" />
                        )}
                        {!isLastInMonth && (
                          <div className="absolute top-2.5 bottom-0 w-px bg-[#E4E4E0]" />
                        )}
                        <span
                          className={`relative z-10 mt-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${getVerdictNodeClass(
                            entry.verdict
                          )}`}
                        />
                      </div>

                      {/* Entry Content Column */}
                      <div
                        className={`flex-1 min-w-0 ${
                          isLastInMonth ? 'pb-1' : 'border-b border-[#EAEAE6] pb-6 mb-5'
                        }`}
                      >
                        {isEditing ? (
                          <form onSubmit={onSaveEdit} className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] text-[#6B6D68] mb-1">
                                  {dateLabel}
                                </label>
                                <input
                                  type="date"
                                  value={editEntryDate}
                                  onChange={(e) => onChangeEditDate(e.target.value)}
                                  className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-2.5 py-1.5 font-mono text-xs text-[#181917]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-[#6B6D68] mb-1">
                                  {verdictLabel}
                                </label>
                                <UnifiedSelect
                                  value={editEntryVerdict}
                                  onChange={(e) =>
                                    onChangeEditVerdict(e.target.value as JournalVerdict)
                                  }
                                  className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-2.5 py-1.5 text-xs"
                                >
                                  {(Object.keys(JOURNAL_VERDICT_LABELS) as JournalVerdict[]).map(
                                    (v) => (
                                      <option key={v} value={v}>
                                        {getJournalVerdictLabel(v, language)}
                                      </option>
                                    )
                                  )}
                                </UnifiedSelect>
                              </div>
                            </div>
                            <div>
                              <input
                                type="text"
                                value={editEntryTrial}
                                onChange={(e) => onChangeEditTrial(e.target.value)}
                                className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-1.5 text-sm font-semibold text-[#181917]"
                              />
                            </div>
                            <div>
                              <textarea
                                rows={5}
                                required
                                value={editEntryContent}
                                onChange={(e) => onChangeEditContent(e.target.value)}
                                className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-2 text-sm leading-[1.7] text-[#181917]"
                              />
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={onCancelEdit}
                                className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-1.5 text-xs font-medium text-[#3F413D] hover:bg-[#F3F2F1]"
                              >
                                {cancelLabel}
                              </button>
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1 rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>
                                  {tr(language, {
                                    ru: 'Сохранить',
                                    en: 'Save',
                                    it: 'Salva',
                                    es: 'Guardar',
                                    de: 'Speichern',
                                  })}
                                </span>
                              </button>
                            </div>
                          </form>
                        ) : (
                          <article className="space-y-2">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B6D68] tabular-nums">
                                  <span
                                    className={`font-medium ${getVerdictTextClass(entry.verdict)}`}
                                  >
                                    {getJournalVerdictLabel(entry.verdict, language)}
                                  </span>
                                  {entry.formulaSnapshotSummary && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>{entry.formulaSnapshotSummary}</span>
                                    </>
                                  )}
                                  {gapLabel && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-[#787A74]">{gapLabel}</span>
                                    </>
                                  )}
                                </div>
                                <h4 className="mt-1 font-serif text-lg font-semibold text-[#181917]">
                                  {entry.trialLabel}
                                </h4>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                {onOpenPage && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenPage(entry.id)}
                                    className="rounded px-2 py-1 text-[11px] font-medium text-[#6B6D68] hover:bg-[#FAFBF9] hover:text-[#181917] whitespace-nowrap"
                                  >
                                    {tr(language, {
                                      ru: 'Страница',
                                      en: 'Page',
                                      it: 'Pagina',
                                      es: 'Página',
                                      de: 'Seite',
                                    })}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onFocusEvolution(entry.id)}
                                  className={`rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                                    selectedEvolutionEntryId === entry.id && evolutionPanelOpen
                                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                                      : 'text-[#6B6D68] hover:bg-[#FAFBF9] hover:text-[#181917]'
                                  }`}
                                >
                                  {entry.scentEvolution?.length
                                    ? focusChartLabel
                                    : addEvolutionLabel}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onStartEdit(entry)}
                                  className="rounded p-1.5 text-[#787A74] hover:bg-[#FAFBF9] hover:text-[#181917]"
                                  aria-label={tr(language, {
                                    ru: 'Редактировать запись',
                                    en: 'Edit entry',
                                    it: 'Modifica voce',
                                    es: 'Editar entrada',
                                    de: 'Eintrag bearbeiten',
                                  })}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteEntry(entry.id)}
                                  className="rounded p-1.5 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                                  aria-label={deleteEntryAria(entry.trialLabel)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            <p className="whitespace-pre-line text-sm leading-[1.75] text-[#3F413D]">
                              {entry.content}
                            </p>

                            {entry.scentEvolution && entry.scentEvolution.length > 0 && (
                              <ScentEvolutionMiniPreview
                                points={entry.scentEvolution}
                                language={language}
                              />
                            )}
                          </article>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        );
      })}
    </div>
  );
};

export const Timeline = DiaryFeed;
export default DiaryFeed;
