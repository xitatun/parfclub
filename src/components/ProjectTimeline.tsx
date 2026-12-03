import {
  ArrowDownUp,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  FlaskConical,
  GitBranch,
  History,
  NotebookPen,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getJournalVerdictLabel, getProjectStatusLabel } from '../data/constants';
import { tr } from '../data/i18n';
import type { AppLanguage, PerfumeProject, ProjectTab } from '../types/perfume';
import {
  diffDaysBetweenIsoDates,
  getIntlLocale,
  getMacerationStatus,
} from '../utils/calculations';
import { todayIsoDate } from '../utils/storage';

type TimelineCategory = 'all' | 'formula' | 'maceration' | 'testing';

type MilestoneKind =
  | 'created'
  | 'revision'
  | 'variant'
  | 'maceration_start'
  | 'maceration_end'
  | 'testing'
  | 'updated';

interface TimelineMilestone {
  id: string;
  date: string;
  category: Exclude<TimelineCategory, 'all'>;
  kind: MilestoneKind;
  title: string;
  phaseLabel: string;
  subtitle?: string;
  detail?: string;
  targetTab: ProjectTab;
  journalEntryId?: string;
  statusTone: 'accent' | 'green' | 'amber' | 'blue' | 'red' | 'neutral';
  isFuture: boolean;
  progressPercent?: number;
  sortOrder: number;
}

interface MacerationSpanBar {
  id: string;
  label: string;
  stageLabel: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  elapsedDays: number;
  remainingDays: number;
  progressPercent: number;
  isComplete: boolean;
  startMilestoneId: string;
  endMilestoneId: string;
}

interface ProjectTimelineProps {
  project: PerfumeProject;
  language: AppLanguage;
  onChangeTab: (tab: ProjectTab) => void;
  onOpenJournalEntry?: (entryId: string) => void;
}

function isValidIsoDate(value?: string): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
}

function formatShortDate(isoDate: string, language: AppLanguage): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return isoDate;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  try {
    return new Intl.DateTimeFormat(getIntlLocale(language), {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return isoDate;
  }
}

function formatAxisDate(isoDate: string, language: AppLanguage): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return isoDate;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  try {
    return new Intl.DateTimeFormat(getIntlLocale(language), {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return isoDate.slice(5);
  }
}

function formatRelativeDays(dateIso: string, todayIso: string, language: AppLanguage): string {
  const delta = diffDaysBetweenIsoDates(todayIso, dateIso);
  if (delta === 0) {
    return tr(language, {
      ru: 'сегодня',
      en: 'today',
      it: 'oggi',
      es: 'hoy',
      de: 'heute',
    });
  }
  if (delta > 0) {
    return tr(language, {
      ru: `через ${delta} дн.`,
      en: `in ${delta}d`,
      it: `tra ${delta}g`,
      es: `en ${delta}d`,
      de: `in ${delta} T.`,
    });
  }
  const ago = Math.abs(delta);
  return tr(language, {
    ru: `${ago} дн. назад`,
    en: `${ago}d ago`,
    it: `${ago}g fa`,
    es: `hace ${ago}d`,
    de: `vor ${ago} T.`,
  });
}

function getToneDotColor(tone: TimelineMilestone['statusTone']): string {
  switch (tone) {
    case 'green':
      return '#15803D';
    case 'amber':
      return '#D97706';
    case 'blue':
      return '#1D4ED8';
    case 'red':
      return '#B91C1C';
    case 'neutral':
      return '#6B6D68';
    case 'accent':
    default:
      return 'var(--theme-accent)';
  }
}

function getToneTextClass(tone: TimelineMilestone['statusTone']): string {
  switch (tone) {
    case 'green':
      return 'text-[#15803D]';
    case 'amber':
      return 'text-[#B45309]';
    case 'blue':
      return 'text-[#1D4ED8]';
    case 'red':
      return 'text-[#B91C1C]';
    case 'neutral':
      return 'text-[#6B6D68]';
    case 'accent':
    default:
      return 'text-[var(--theme-accent)]';
  }
}

function renderMilestoneIcon(kind: MilestoneKind, className = 'h-3.5 w-3.5') {
  switch (kind) {
    case 'created':
      return <Sparkles className={className} />;
    case 'revision':
      return <History className={className} />;
    case 'variant':
      return <GitBranch className={className} />;
    case 'maceration_start':
      return <Clock className={className} />;
    case 'maceration_end':
      return <CheckCircle2 className={className} />;
    case 'testing':
      return <NotebookPen className={className} />;
    case 'updated':
    default:
      return <FlaskConical className={className} />;
  }
}

export function ProjectTimeline({
  project,
  language,
  onChangeTab,
  onOpenJournalEntry,
}: ProjectTimelineProps) {
  const todayIso = useMemo(() => todayIsoDate(), []);
  const [categoryFilter, setCategoryFilter] = useState<TimelineCategory>('all');
  const [sortDesc, setSortDesc] = useState(false);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(null);

  const { allMilestones, macerationSpans } = useMemo(() => {
    const items: TimelineMilestone[] = [];
    const spans: MacerationSpanBar[] = [];

    const createdDate = isValidIsoDate(project.createdAt) ? project.createdAt : todayIso;
    items.push({
      id: `created-${project.id}`,
      date: createdDate,
      category: 'formula',
      kind: 'created',
      phaseLabel: tr(language, {
        ru: 'Создание формулы',
        en: 'Formula Creation',
        it: 'Creazione Formula',
        es: 'Creación de Fórmula',
        de: 'Formelerstellung',
      }),
      title: tr(language, {
        ru: `Старт проекта ${project.code}`,
        en: `Project ${project.code} initiated`,
        it: `Avvio progetto ${project.code}`,
        es: `Inicio del proyecto ${project.code}`,
        de: `Projektstart ${project.code}`,
      }),
      subtitle: `${project.targetConcentration} · ${project.targetBottleMl} ml · ${project.components.length} ${tr(
        language,
        {
          ru: 'комп.',
          en: 'comp.',
          it: 'comp.',
          es: 'comp.',
          de: 'Komp.',
        }
      )}`,
      detail: project.idea?.trim() ? project.idea.trim().slice(0, 140) : undefined,
      targetTab: 'ingredients',
      statusTone: 'accent',
      isFuture: createdDate > todayIso,
      sortOrder: 0,
    });

    // Formula Revisions
    const revisions = project.revisions || [];
    revisions.forEach((rev, idx) => {
      const date = isValidIsoDate(rev.date) ? rev.date : createdDate;
      items.push({
        id: `rev-${rev.id}`,
        date,
        category: 'formula',
        kind: 'revision',
        phaseLabel: rev.isBaseline
          ? tr(language, {
              ru: 'Базовая ревизия',
              en: 'Baseline Revision',
              it: 'Revisione Base',
              es: 'Revisión Base',
              de: 'Basisrevision',
            })
          : tr(language, {
              ru: 'Ревизия формулы',
              en: 'Formula Revision',
              it: 'Revisione Formula',
              es: 'Revisión de Fórmula',
              de: 'Formelrevision',
            }),
        title: `${rev.versionCode}${rev.title ? ` — ${rev.title}` : ''}`,
        subtitle: `${rev.targetConcentration} · ${rev.components.length} ${tr(language, {
          ru: 'комп.',
          en: 'materials',
          it: 'materiali',
          es: 'materiales',
          de: 'Stoffe',
        })}`,
        detail: rev.notes?.trim() ? rev.notes.trim().slice(0, 140) : undefined,
        targetTab: 'ingredients',
        statusTone: 'accent',
        isFuture: date > todayIso,
        sortOrder: 10 + idx,
      });
    });

    // Formula Variants
    const variants = project.variants || [];
    variants.forEach((variant, idx) => {
      const date = isValidIsoDate(variant.createdAt) ? variant.createdAt : createdDate;
      items.push({
        id: `var-${variant.id}`,
        date,
        category: 'formula',
        kind: 'variant',
        phaseLabel: tr(language, {
          ru: 'Вариант формулы',
          en: 'Formula Variant',
          it: 'Variante Formula',
          es: 'Variante de Fórmula',
          de: 'Formelvariante',
        }),
        title: variant.name,
        subtitle: `${variant.targetConcentration} · ${variant.components.length} ${tr(language, {
          ru: 'комп.',
          en: 'materials',
          it: 'materiali',
          es: 'materiales',
          de: 'Stoffe',
        })}`,
        detail: variant.notes?.trim() ? variant.notes.trim().slice(0, 140) : undefined,
        targetTab: 'ingredients',
        statusTone: 'blue',
        isFuture: date > todayIso,
        sortOrder: 20 + idx,
      });
    });

    // Maceration Start & End milestones + visual duration spans
    const macerations = project.macerations || [];
    macerations.forEach((batch, idx) => {
      const startDate = isValidIsoDate(batch.startDate) ? batch.startDate : todayIso;
      const progress = getMacerationStatus({ ...batch, startDate }, todayIso);
      const stageLabel =
        batch.stage === 'concentrate'
          ? tr(language, {
              ru: 'Концентрат',
              en: 'Concentrate',
              it: 'Concentrato',
              es: 'Concentrado',
              de: 'Konzentrat',
            })
          : tr(language, {
              ru: 'Готовый парфюм',
              en: 'Finished Perfume',
              it: 'Profumo Finito',
              es: 'Perfume Final',
              de: 'Fertiges Parfüm',
            });

      const startId = `mac-start-${batch.id}`;
      const endId = `mac-end-${batch.id}`;

      spans.push({
        id: batch.id,
        label: batch.label || stageLabel,
        stageLabel,
        startDate,
        endDate: progress.endDate,
        durationDays: progress.totalDays,
        elapsedDays: progress.elapsedDays,
        remainingDays: progress.remainingDays,
        progressPercent: progress.progressPercent,
        isComplete: progress.isComplete,
        startMilestoneId: startId,
        endMilestoneId: endId,
      });

      items.push({
        id: startId,
        date: startDate,
        category: 'maceration',
        kind: 'maceration_start',
        phaseLabel: tr(language, {
          ru: 'Старт мацерации',
          en: 'Maceration Start',
          it: 'Inizio Macerazione',
          es: 'Inicio Maceración',
          de: 'Mazerationsstart',
        }),
        title: batch.label || stageLabel,
        subtitle: `${stageLabel} · ${progress.totalDays} ${tr(language, {
          ru: 'дн.',
          en: 'days',
          it: 'giorni',
          es: 'días',
          de: 'Tage',
        })} → ${formatShortDate(progress.endDate, language)}`,
        detail: batch.notes?.trim() ? batch.notes.trim().slice(0, 140) : undefined,
        targetTab: 'maceration',
        statusTone: progress.isComplete ? 'green' : 'amber',
        isFuture: startDate > todayIso,
        progressPercent: progress.progressPercent,
        sortOrder: 30 + idx * 2,
      });

      items.push({
        id: endId,
        date: progress.endDate,
        category: 'maceration',
        kind: 'maceration_end',
        phaseLabel: progress.isComplete
          ? tr(language, {
              ru: 'Мацерация завершена',
              en: 'Maceration Complete',
              it: 'Macerazione Completata',
              es: 'Maceración Completada',
              de: 'Mazeration abgeschlossen',
            })
          : tr(language, {
              ru: 'Готовность мацерации',
              en: 'Maceration Ready Date',
              it: 'Fine Macerazione',
              es: 'Fin de Maceración',
              de: 'Mazerationsende',
            }),
        title: batch.label || stageLabel,
        subtitle: progress.isComplete
          ? `${stageLabel} · 100% (${progress.totalDays} ${tr(language, {
              ru: 'дн.',
              en: 'days',
              it: 'giorni',
              es: 'días',
              de: 'Tage',
            })})`
          : `${stageLabel} · ${progress.progressPercent}% (${tr(language, {
              ru: `осталось ${progress.remainingDays} дн.`,
              en: `${progress.remainingDays}d remaining`,
              it: `${progress.remainingDays}g rimanenti`,
              es: `faltan ${progress.remainingDays}d`,
              de: `noch ${progress.remainingDays} T.`,
            })})`,
        targetTab: 'maceration',
        statusTone: progress.isComplete ? 'green' : 'amber',
        isFuture: progress.endDate > todayIso,
        progressPercent: progress.progressPercent,
        sortOrder: 31 + idx * 2,
      });
    });

    // Testing Phases (Journal entries)
    const journalEntries = project.journal || [];
    journalEntries.forEach((entry, idx) => {
      const date = isValidIsoDate(entry.date) ? entry.date : createdDate;
      const verdictTone: TimelineMilestone['statusTone'] =
        entry.verdict === 'approved'
          ? 'green'
          : entry.verdict === 'promising'
            ? 'blue'
            : entry.verdict === 'rejected'
              ? 'red'
              : 'amber';
      const verdictText = getJournalVerdictLabel(entry.verdict, language);
      const evolutionCount = entry.scentEvolution?.length || 0;
      const evolutionNote =
        evolutionCount > 0
          ? ` · ${evolutionCount} ${tr(language, {
              ru: 'точек раскрытия',
              en: 'evolution pts',
              it: 'punti evol.',
              es: 'ptos. evol.',
              de: 'Verlaufspkt.',
            })}`
          : '';

      items.push({
        id: `test-${entry.id}`,
        date,
        category: 'testing',
        kind: 'testing',
        phaseLabel: tr(language, {
          ru: 'Фаза тестирования',
          en: 'Testing Phase',
          it: 'Fase di Test',
          es: 'Fase de Prueba',
          de: 'Testphase',
        }),
        title:
          entry.trialLabel?.trim() ||
          tr(language, {
            ru: `Тест #${idx + 1}`,
            en: `Trial #${idx + 1}`,
            it: `Prova #${idx + 1}`,
            es: `Prueba #${idx + 1}`,
            de: `Test #${idx + 1}`,
          }),
        subtitle: `${verdictText}${evolutionNote}`,
        detail: entry.content?.trim() ? entry.content.trim().slice(0, 150) : undefined,
        targetTab: 'journal',
        journalEntryId: entry.id,
        statusTone: verdictTone,
        isFuture: date > todayIso,
        sortOrder: 40 + idx,
      });
    });

    // Latest Update / Completed Milestone (only if distinct date from creation or project is completed)
    if (
      isValidIsoDate(project.updatedAt) &&
      (project.updatedAt !== createdDate || project.status === 'completed')
    ) {
      const isCompleted = project.status === 'completed';
      items.push({
        id: `updated-${project.id}`,
        date: project.updatedAt,
        category: 'formula',
        kind: 'updated',
        phaseLabel: isCompleted
          ? tr(language, {
              ru: 'Завершение проекта',
              en: 'Project Completed',
              it: 'Progetto Completato',
              es: 'Proyecto Completado',
              de: 'Projekt abgeschlossen',
            })
          : tr(language, {
              ru: 'Последнее обновление',
              en: 'Latest Update',
              it: 'Ultimo Aggiornamento',
              es: 'Última Actualización',
              de: 'Letztes Update',
            }),
        title: isCompleted
          ? tr(language, {
              ru: `Финальная стадия: ${getProjectStatusLabel(project.status, language)}`,
              en: `Final status: ${getProjectStatusLabel(project.status, language)}`,
              it: `Stato finale: ${getProjectStatusLabel(project.status, language)}`,
              es: `Estado final: ${getProjectStatusLabel(project.status, language)}`,
              de: `Endstatus: ${getProjectStatusLabel(project.status, language)}`,
            })
          : tr(language, {
              ru: `Актуальное состояние (${getProjectStatusLabel(project.status, language)})`,
              en: `Current state (${getProjectStatusLabel(project.status, language)})`,
              it: `Stato attuale (${getProjectStatusLabel(project.status, language)})`,
              es: `Estado actual (${getProjectStatusLabel(project.status, language)})`,
              de: `Aktueller Stand (${getProjectStatusLabel(project.status, language)})`,
            }),
        subtitle: `${project.components.length} ${tr(language, {
          ru: 'комп. в активной формуле',
          en: 'components in active formula',
          it: 'componenti nella formula attiva',
          es: 'componentes en fórmula activa',
          de: 'Stoffe in aktiver Formel',
        })}`,
        targetTab: 'management',
        statusTone: isCompleted ? 'green' : 'neutral',
        isFuture: project.updatedAt > todayIso,
        sortOrder: 90,
      });
    }

    items.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.sortOrder - b.sortOrder;
    });

    spans.sort((a, b) => a.startDate.localeCompare(b.startDate));

    return { allMilestones: items, macerationSpans: spans };
  }, [project, language, todayIso]);

  const counts = useMemo(() => {
    let formula = 0;
    let maceration = 0;
    let testing = 0;
    for (const m of allMilestones) {
      if (m.category === 'formula') formula++;
      else if (m.category === 'maceration') maceration++;
      else if (m.category === 'testing') testing++;
    }
    return { all: allMilestones.length, formula, maceration, testing };
  }, [allMilestones]);

  const visibleMilestones = useMemo(() => {
    const filtered =
      categoryFilter === 'all'
        ? allMilestones
        : allMilestones.filter((m) => m.category === categoryFilter);
    return sortDesc ? [...filtered].reverse() : filtered;
  }, [allMilestones, categoryFilter, sortDesc]);

  // Compute proportional horizontal timeline axis bounds across visible milestones (+ today when within span)
  const axisData = useMemo(() => {
    const source = visibleMilestones.length > 0 ? visibleMilestones : allMilestones;
    if (source.length === 0) {
      return {
        minDate: todayIso,
        maxDate: todayIso,
        spanDays: 0,
        todayPercent: 50,
        showTodayMarker: true,
        nodes: [] as Array<{ milestone: TimelineMilestone; xPercent: number; rowOffset: number }>,
        spans: [] as Array<{
          span: MacerationSpanBar;
          leftPercent: number;
          widthPercent: number;
        }>,
      };
    }

    let minDate = source[0].date;
    let maxDate = source[0].date;
    for (const m of source) {
      if (m.date < minDate) minDate = m.date;
      if (m.date > maxDate) maxDate = m.date;
    }

    const visibleSpans =
      categoryFilter === 'all' || categoryFilter === 'maceration' ? macerationSpans : [];
    for (const s of visibleSpans) {
      if (s.startDate < minDate) minDate = s.startDate;
      if (s.endDate > maxDate) maxDate = s.endDate;
    }

    const rawSpan = Math.max(0, diffDaysBetweenIsoDates(minDate, maxDate));
    const toPercent = (iso: string): number => {
      if (rawSpan === 0) return 50;
      const offset = diffDaysBetweenIsoDates(minDate, iso);
      const ratio = Math.max(0, Math.min(1, offset / rawSpan));
      // Keep 4% horizontal breathing room on both sides so edge dots never clip
      return 4 + ratio * 92;
    };

    // Plot nodes chronologically and gently stagger nodes that share nearly identical X coordinates
    const chronoNodes = [...source].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.sortOrder - b.sortOrder;
    });

    const placedNodes: Array<{ milestone: TimelineMilestone; xPercent: number; rowOffset: number }> = [];
    for (const m of chronoNodes) {
      const x = toPercent(m.date);
      let rowOffset = 0;
      const nearby = placedNodes.filter((p) => Math.abs(p.xPercent - x) < 3.4);
      if (nearby.length > 0) {
        const usedRows = new Set(nearby.map((p) => p.rowOffset));
        for (const candidate of [0, 1, -1, 2, -2]) {
          if (!usedRows.has(candidate)) {
            rowOffset = candidate;
            break;
          }
        }
      }
      placedNodes.push({ milestone: m, xPercent: x, rowOffset });
    }

    const mappedSpans = visibleSpans.map((span) => {
      const left = toPercent(span.startDate);
      const right = toPercent(span.endDate);
      return {
        span,
        leftPercent: left,
        widthPercent: Math.max(2.5, right - left),
      };
    });

    const showTodayMarker =
      rawSpan === 0 ? todayIso === minDate : todayIso >= minDate && todayIso <= maxDate;
    const todayPercent = toPercent(todayIso);

    return {
      minDate,
      maxDate,
      spanDays: rawSpan,
      todayPercent,
      showTodayMarker,
      nodes: placedNodes,
      spans: mappedSpans,
    };
  }, [visibleMilestones, allMilestones, macerationSpans, categoryFilter, todayIso]);

  const handleOpenMilestone = (m: TimelineMilestone) => {
    if (m.journalEntryId && onOpenJournalEntry) {
      onOpenJournalEntry(m.journalEntryId);
      return;
    }
    onChangeTab(m.targetTab);
  };

  const handleSelectAxisNode = (milestoneId: string) => {
    setSelectedMilestoneId((prev) => (prev === milestoneId ? null : milestoneId));
    const el = document.getElementById(`timeline-card-${milestoneId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const filterOptions: Array<{ key: TimelineCategory; label: string; count: number }> = [
    {
      key: 'all',
      label: tr(language, {
        ru: 'Все',
        en: 'All',
        it: 'Tutti',
        es: 'Todo',
        de: 'Alle',
      }),
      count: counts.all,
    },
    {
      key: 'formula',
      label: tr(language, {
        ru: 'Формула',
        en: 'Formula',
        it: 'Formula',
        es: 'Fórmula',
        de: 'Formel',
      }),
      count: counts.formula,
    },
    {
      key: 'maceration',
      label: tr(language, {
        ru: 'Мацерация',
        en: 'Maceration',
        it: 'Macerazione',
        es: 'Maceración',
        de: 'Mazeration',
      }),
      count: counts.maceration,
    },
    {
      key: 'testing',
      label: tr(language, {
        ru: 'Тестирование',
        en: 'Testing',
        it: 'Test',
        es: 'Pruebas',
        de: 'Tests',
      }),
      count: counts.testing,
    },
  ];

  return (
    <section className="rounded-xl border border-[#E4E4E0] bg-white p-5 sm:p-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-[#EAEAE6] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
            <h2 className="font-serif text-xl font-semibold text-[#181917]">
              {tr(language, {
                ru: 'Хронология проекта',
                en: 'Project Timeline',
                it: 'Cronologia Progetto',
                es: 'Línea Temporal del Proyecto',
                de: 'Projekt-Zeitachse',
              })}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B6D68] font-mono tabular-nums">
            <span>{formatShortDate(axisData.minDate, language)}</span>
            <span aria-hidden="true">→</span>
            <span>{formatShortDate(axisData.maxDate, language)}</span>
            <span aria-hidden="true">·</span>
            <span>
              {axisData.spanDays > 0
                ? tr(language, {
                    ru: `${axisData.spanDays} дн.`,
                    en: `${axisData.spanDays} days`,
                    it: `${axisData.spanDays} giorni`,
                    es: `${axisData.spanDays} días`,
                    de: `${axisData.spanDays} Tage`,
                  })
                : tr(language, {
                    ru: '1 день',
                    en: '1 day',
                    it: '1 giorno',
                    es: '1 día',
                    de: '1 Tag',
                  })}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {visibleMilestones.length}{' '}
              {tr(language, {
                ru: 'вех',
                en: 'milestones',
                it: 'tappe',
                es: 'hitos',
                de: 'Meilensteine',
              })}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter Segmented Control */}
          <div
            role="tablist"
            aria-label={tr(language, {
              ru: 'Фильтр этапов',
              en: 'Filter milestones',
              it: 'Filtra tappe',
              es: 'Filtrar hitos',
              de: 'Meilensteine filtern',
            })}
            className="inline-flex items-center rounded-md border border-[#E1DFDD] bg-[#F7F7F5] p-0.5"
          >
            {filterOptions.map((opt) => {
              const active = categoryFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(opt.key)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                    active
                      ? 'bg-white text-[var(--theme-accent)] font-semibold shadow-2xs'
                      : 'text-[#575955] hover:text-[#181917]'
                  }`}
                >
                  {opt.label}{' '}
                  <span className="font-mono text-[10px] opacity-70">{opt.count}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSortDesc((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap"
            title={tr(language, {
              ru: 'Переключить порядок дат',
              en: 'Toggle chronological order',
              it: 'Inverti ordine cronologico',
              es: 'Invertir orden cronológico',
              de: 'Reihenfolge umkehren',
            })}
          >
            <ArrowDownUp className="h-3.5 w-3.5 text-[#6B6D68]" />
            <span>
              {sortDesc
                ? tr(language, {
                    ru: 'Сначала новые',
                    en: 'Newest first',
                    it: 'Più recenti',
                    es: 'Más recientes',
                    de: 'Neueste zuerst',
                  })
                : tr(language, {
                    ru: 'Хронологически',
                    en: 'Chronological',
                    it: 'Cronologico',
                    es: 'Cronológico',
                    de: 'Chronologisch',
                  })}
            </span>
          </button>
        </div>
      </div>

      {/* Visual Proportional Time Axis + Maceration Duration Bands */}
      <div className="rounded-lg border border-[#EAEAE6] bg-[#FAFBF9] px-4 py-4 space-y-3">
        {/* Maceration Duration Span Bars (when present) */}
        {axisData.spans.length > 0 && (
          <div className="space-y-2 pb-2 border-b border-[#EAEAE6]">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#6B6D68]">
              <span>
                {tr(language, {
                  ru: 'Окна мацерации',
                  en: 'Maceration Windows',
                  it: 'Periodi di macerazione',
                  es: 'Ventanas de maceración',
                  de: 'Mazerationszeiträume',
                })}
              </span>
              <span className="font-mono text-[10px] tabular-nums">
                {axisData.spans.length}{' '}
                {tr(language, {
                  ru: 'парт.',
                  en: 'batches',
                  it: 'lotti',
                  es: 'lotes',
                  de: 'Chargen',
                })}
              </span>
            </div>

            <div className="space-y-2">
              {axisData.spans.map(({ span, leftPercent, widthPercent }) => {
                const isSelected =
                  selectedMilestoneId === span.startMilestoneId ||
                  selectedMilestoneId === span.endMilestoneId;
                return (
                  <div key={span.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => handleSelectAxisNode(span.startMilestoneId)}
                        className="font-medium text-[#181917] hover:text-[var(--theme-accent)] truncate text-left"
                      >
                        {span.label}
                      </button>
                      <span className="font-mono text-[10px] text-[#6B6D68] tabular-nums shrink-0">
                        {formatAxisDate(span.startDate, language)} →{' '}
                        {formatAxisDate(span.endDate, language)} · {span.progressPercent}%
                      </span>
                    </div>
                    <div className="relative h-2.5 w-full rounded bg-[#EDEBE9]/80 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => handleSelectAxisNode(span.startMilestoneId)}
                        aria-label={`${span.label}: ${span.startDate} — ${span.endDate}`}
                        style={{
                          left: `${leftPercent}%`,
                          width: `${widthPercent}%`,
                        }}
                        className={`absolute top-0 bottom-0 rounded transition-opacity ${
                          span.isComplete
                            ? 'bg-[#15803D]/25 border border-[#15803D]/55'
                            : 'bg-[#D97706]/20 border border-[#D97706]/55'
                        } ${isSelected ? 'ring-2 ring-[var(--theme-accent)]/40' : ''}`}
                      >
                        <span
                          className={`block h-full rounded-l ${
                            span.isComplete ? 'bg-[#15803D]' : 'bg-[#D97706]'
                          }`}
                          style={{ width: `${span.progressPercent}%` }}
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Horizontal Milestone Rail */}
        <div className="relative pt-5 pb-4">
          {/* Baseline rail */}
          <div className="absolute left-[4%] right-[4%] top-1/2 -translate-y-1/2 h-[2px] bg-[#D8D8D2]" />

          {/* Vertical Today Cursor */}
          {axisData.showTodayMarker && (
            <div
              style={{ left: `${axisData.todayPercent}%` }}
              className="pointer-events-none absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center"
            >
              <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[var(--theme-accent)] leading-none">
                {tr(language, {
                  ru: 'Сегодня',
                  en: 'Today',
                  it: 'Oggi',
                  es: 'Hoy',
                  de: 'Heute',
                })}
              </span>
              <div className="mt-1 flex-1 w-px border-l border-dashed border-[var(--theme-accent)]" />
            </div>
          )}

          {/* Plotted Milestone Nodes */}
          <div className="relative h-10">
            {axisData.nodes.map(({ milestone, xPercent, rowOffset }) => {
              const isSelected = selectedMilestoneId === milestone.id;
              const dotColor = getToneDotColor(milestone.statusTone);
              return (
                <button
                  key={milestone.id}
                  type="button"
                  onClick={() => handleSelectAxisNode(milestone.id)}
                  title={`${formatShortDate(milestone.date, language)} · ${milestone.phaseLabel}: ${milestone.title}`}
                  aria-label={`${formatShortDate(milestone.date, language)} — ${milestone.phaseLabel}: ${milestone.title}`}
                  style={{
                    left: `${xPercent}%`,
                    top: `calc(50% + ${rowOffset * 9}px)`,
                  }}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full transition-transform focus:outline-none ${
                    isSelected ? 'scale-125 z-20' : 'hover:scale-125 z-10'
                  }`}
                >
                  <span
                    style={{
                      backgroundColor: milestone.isFuture ? '#FFFFFF' : dotColor,
                      borderColor: dotColor,
                    }}
                    className={`block h-3.5 w-3.5 rounded-full border-2 shadow-2xs transition-shadow ${
                      isSelected ? 'ring-4 ring-[var(--theme-accent)]/25' : ''
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Axis Edge Date Labels + Legend */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B6D68]">
            <span className="font-mono tabular-nums">
              {formatShortDate(axisData.minDate, language)}
            </span>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: 'var(--theme-accent)' }}
                />
                {tr(language, {
                  ru: 'Формула',
                  en: 'Formula',
                  it: 'Formula',
                  es: 'Fórmula',
                  de: 'Formel',
                })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                {tr(language, {
                  ru: 'Мацерация',
                  en: 'Maceration',
                  it: 'Macerazione',
                  es: 'Maceración',
                  de: 'Mazeration',
                })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                {tr(language, {
                  ru: 'Готово / одобрено',
                  en: 'Ready / Approved',
                  it: 'Pronto / Approvato',
                  es: 'Listo / Aprobado',
                  de: 'Fertig / Freigegeben',
                })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border-2 border-[#D97706] bg-white" />
                {tr(language, {
                  ru: 'Плановая дата',
                  en: 'Upcoming',
                  it: 'Pianificato',
                  es: 'Próximo',
                  de: 'Geplant',
                })}
              </span>
            </div>

            <span className="font-mono tabular-nums">
              {formatShortDate(axisData.maxDate, language)}
            </span>
          </div>
        </div>
      </div>

      {/* Chronological Milestone List */}
      {visibleMilestones.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D8D8D2] bg-[#FAFBF9] px-4 py-6 text-center space-y-2">
          <p className="text-xs text-[#6B6D68]">
            {tr(language, {
              ru: 'В выбранной категории пока нет зафиксированных дат.',
              en: 'No dated milestones in this category yet.',
              it: 'Nessuna tappa registrata in questa categoria.',
              es: 'Aún no hay hitos con fecha en esta categoría.',
              de: 'In dieser Kategorie gibt es noch keine datierten Meilensteine.',
            })}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {categoryFilter === 'maceration' && (
              <button
                type="button"
                onClick={() => onChangeTab('maceration')}
                className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors"
              >
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {tr(language, {
                    ru: 'Добавить мацерацию',
                    en: 'Add maceration batch',
                    it: 'Aggiungi macerazione',
                    es: 'Añadir maceración',
                    de: 'Mazeration anlegen',
                  })}
                </span>
              </button>
            )}
            {categoryFilter === 'testing' && (
              <button
                type="button"
                onClick={() => onChangeTab('journal')}
                className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors"
              >
                <NotebookPen className="h-3.5 w-3.5" />
                <span>
                  {tr(language, {
                    ru: 'Добавить запись теста',
                    en: 'Add testing note',
                    it: 'Aggiungi nota di test',
                    es: 'Añadir nota de prueba',
                    de: 'Testnotiz hinzufügen',
                  })}
                </span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <ol className="relative space-y-2.5 before:absolute before:left-[15px] before:top-3 before:bottom-3 before:w-px before:bg-[#E4E4E0]">
          {visibleMilestones.map((m) => {
            const isSelected = selectedMilestoneId === m.id;
            const dotColor = getToneDotColor(m.statusTone);
            return (
              <li
                key={m.id}
                id={`timeline-card-${m.id}`}
                className="relative pl-10"
              >
                {/* Timeline Spine Node */}
                <span
                  style={{
                    borderColor: dotColor,
                    backgroundColor: m.isFuture ? '#FFFFFF' : dotColor,
                    color: m.isFuture ? dotColor : '#FFFFFF',
                  }}
                  className={`absolute left-[3px] top-3.5 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-transform ${
                    isSelected ? 'scale-110 ring-4 ring-[var(--theme-accent)]/20' : ''
                  }`}
                >
                  {renderMilestoneIcon(m.kind, 'h-3 w-3')}
                </span>

                <div
                  onClick={() => setSelectedMilestoneId(isSelected ? null : m.id)}
                  className={`group rounded-lg border px-4 py-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]/35'
                      : 'border-[#EAEAE6] bg-[#FAFBF9]/70 hover:border-[#D2D0CE] hover:bg-white'
                  }`}
                >
                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wider ${getToneTextClass(
                            m.statusTone
                          )}`}
                        >
                          {m.phaseLabel}
                        </span>
                        <span className="text-[#C8C6C4]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-[11px] font-medium text-[#181917] tabular-nums">
                          {formatShortDate(m.date, language)}
                        </span>
                        <span className="font-mono text-[10px] text-[#8B8D87] tabular-nums">
                          ({formatRelativeDays(m.date, todayIso, language)})
                        </span>
                      </div>

                      <div className="text-sm font-semibold text-[#181917] leading-snug">
                        {m.title}
                      </div>

                      {m.subtitle && (
                        <div className="text-xs text-[#575955] font-mono tabular-nums">
                          {m.subtitle}
                        </div>
                      )}

                      {m.detail && (
                        <p className="pt-0.5 text-xs text-[#6B6D68] leading-relaxed line-clamp-2">
                          {m.detail}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenMilestone(m);
                      }}
                      className="inline-flex items-center gap-1 self-start rounded border border-transparent px-2 py-1 text-[11px] font-medium text-[var(--theme-accent)] hover:border-[var(--theme-accent)]/30 hover:bg-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>
                        {tr(language, {
                          ru: 'Открыть',
                          en: 'Open',
                          it: 'Apri',
                          es: 'Abrir',
                          de: 'Öffnen',
                        })}
                      </span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>

                  {/* Inline progress bar for active maceration milestones */}
                  {(m.kind === 'maceration_start' || m.kind === 'maceration_end') &&
                    typeof m.progressPercent === 'number' && (
                      <div className="mt-2.5 flex items-center gap-2.5">
                        <div className="flex-1 h-1.5 rounded-full bg-[#EAEAE6] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              m.progressPercent >= 100 ? 'bg-[#15803D]' : 'bg-[#D97706]'
                            }`}
                            style={{ width: `${Math.max(2, Math.min(100, m.progressPercent))}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] font-medium text-[#575955] tabular-nums shrink-0">
                          {m.progressPercent}%
                        </span>
                      </div>
                    )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {/* Footer Quick Milestone Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAEAE6] pt-3 text-xs text-[#6B6D68]">
        <span>
          {tr(language, {
            ru: 'Вехи автоматически синхронизируются с формулой, мацерациями и записями тестов.',
            en: 'Milestones stay automatically in sync with formula revisions, maceration batches, and testing logs.',
            it: 'Le tappe si aggiornano automaticamente da formula, macerazioni e note di test.',
            es: 'Los hitos se sincronizan automáticamente con la fórmula, maceraciones y pruebas.',
            de: 'Meilensteine synchronisieren sich automatisch mit Formel, Mazerationen und Testnotizen.',
          })}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeTab('maceration')}
            className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-[11px] font-medium text-[#323130] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors whitespace-nowrap"
          >
            <Clock className="h-3 w-3" />
            <span>
              {tr(language, {
                ru: '+ Мацерация',
                en: '+ Maceration',
                it: '+ Macerazione',
                es: '+ Maceración',
                de: '+ Mazeration',
              })}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('journal')}
            className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-[11px] font-medium text-[#323130] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors whitespace-nowrap"
          >
            <NotebookPen className="h-3 w-3" />
            <span>
              {tr(language, {
                ru: '+ Запись теста',
                en: '+ Test Log',
                it: '+ Nota Test',
                es: '+ Registro Prueba',
                de: '+ Testnotiz',
              })}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
