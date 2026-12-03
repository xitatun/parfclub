import {
  Activity,
  ArrowRight,
  ArrowUpDown,
  Bookmark,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  FilePlus2,
  ListTodo,
  NotebookPen,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getJournalVerdictLabel, JOURNAL_VERDICT_LABELS } from '../data/constants';
import { tr } from '../data/i18n';
import type {
  AppLanguage,
  JournalEntry,
  JournalSection,
  JournalTodoItem,
  JournalVerdict,
  PerfumeProject,
} from '../types/perfume';
import {
  buildRevisionHistoryJournalEntry,
  getRevisionHistoryJournalEntryId,
} from '../utils/revisions';
import { generateId, todayIsoDate } from '../utils/storage';
import { parseDiaryDateParts } from './DiaryFeed';
import { ScentEvolutionMiniPreview } from './ScentEvolutionPanel';
import { UnifiedSelect } from './UnifiedSelect';

const DEFAULT_SECTION_IDS = ['trials', 'blotter', 'ideas', 'adjustments'] as const;

function getDefaultJournalSections(language: AppLanguage): JournalSection[] {
  return [
    {
      id: 'trials',
      name: tr(language, {
        ru: 'Пробы и тесты',
        en: 'Trials & Tests',
        it: 'Prove e test',
        es: 'Pruebas y tests',
        de: 'Proben & Tests',
      }),
      color: '#7719AA',
    },
    {
      id: 'blotter',
      name: tr(language, {
        ru: 'Блоттер и кожа',
        en: 'Blotter & Skin',
        it: 'Mouillette e pelle',
        es: 'Secante y piel',
        de: 'Streifen & Haut',
      }),
      color: '#185ABD',
    },
    {
      id: 'ideas',
      name: tr(language, {
        ru: 'Идеи и заметки',
        en: 'Ideas & Notes',
        it: 'Idee e note',
        es: 'Ideas y notas',
        de: 'Ideen & Notizen',
      }),
      color: '#038387',
    },
    {
      id: 'adjustments',
      name: tr(language, {
        ru: 'Корректировки',
        en: 'Adjustments',
        it: 'Correzioni',
        es: 'Ajustes',
        de: 'Anpassungen',
      }),
      color: '#B45309',
    },
  ];
}

function getProjectSections(project: PerfumeProject, language: AppLanguage): JournalSection[] {
  const defaults = getDefaultJournalSections(language);
  const custom = (project.journalSections || []).filter(
    (s) => !DEFAULT_SECTION_IDS.includes(s.id as (typeof DEFAULT_SECTION_IDS)[number])
  );
  return [...defaults, ...custom];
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

interface AggregatedNoteItem {
  key: string;
  project: PerfumeProject;
  entry: JournalEntry;
  section: JournalSection;
  isVirtualRevision: boolean;
  originalIndex: number;
}

export interface AllNotesWorkspaceProps {
  projects: PerfumeProject[];
  selectedProjectId?: string | null;
  language: AppLanguage;
  onOpenProjectJournal: (projectId: string, entryId?: string) => void;
  onUpdateProject?: (updated: PerfumeProject) => void;
  onCreateProject?: () => void;
  onToast?: (msg: string) => void;
}

export function AllNotesWorkspace({
  projects,
  selectedProjectId,
  language,
  onOpenProjectJournal,
  onUpdateProject,
  onCreateProject,
  onToast,
}: AllNotesWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [verdictFilter, setVerdictFilter] = useState<'all' | JournalVerdict>('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [showListPane, setShowListPane] = useState(true);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [newTodoText, setNewTodoText] = useState('');

  // Inline new note composer state
  const [showNewComposer, setShowNewComposer] = useState(false);
  const [newProjectId, setNewProjectId] = useState<string>(
    selectedProjectId || projects[0]?.id || ''
  );
  const [newSectionId, setNewSectionId] = useState<string>('trials');
  const [newDate, setNewDate] = useState<string>(todayIsoDate());
  const [newVerdict, setNewVerdict] = useState<JournalVerdict>('promising');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');

  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (projects.length > 0 && !projects.some((p) => p.id === newProjectId)) {
      setNewProjectId(selectedProjectId || projects[0].id);
    }
  }, [projects, newProjectId, selectedProjectId]);

  const defaultSections = useMemo(() => getDefaultJournalSections(language), [language]);

  const allSectionOptions = useMemo(() => {
    const map = new Map<string, JournalSection>();
    for (const s of defaultSections) {
      map.set(s.id, s);
    }
    for (const proj of projects) {
      for (const s of proj.journalSections || []) {
        if (!map.has(s.id)) {
          map.set(s.id, s);
        }
      }
    }
    return Array.from(map.values());
  }, [defaultSections, projects]);

  const allNotes = useMemo<AggregatedNoteItem[]>(() => {
    const result: AggregatedNoteItem[] = [];
    for (const proj of projects) {
      const sections = getProjectSections(proj, language);
      const sectionById = new Map(sections.map((s) => [s.id, s]));
      const fallbackSection = sections[0];
      const revEntryId = getRevisionHistoryJournalEntryId(proj.id);

      const entries: Array<{ entry: JournalEntry; isVirtualRevision: boolean; idx: number }> = [];
      const revs = proj.revisions || [];
      if (revs.length > 0 && !proj.journal.some((e) => e.id === revEntryId)) {
        const generated = buildRevisionHistoryJournalEntry(proj, revs, language);
        if (generated) {
          entries.push({ entry: generated, isVirtualRevision: true, idx: -1 });
        }
      }
      proj.journal.forEach((entry, idx) => {
        entries.push({ entry, isVirtualRevision: false, idx });
      });

      for (const item of entries) {
        const sid =
          item.entry.sectionId && sectionById.has(item.entry.sectionId)
            ? item.entry.sectionId
            : 'trials';
        const section = sectionById.get(sid) || fallbackSection;
        result.push({
          key: `${proj.id}::${item.entry.id}`,
          project: proj,
          entry: item.entry,
          section,
          isVirtualRevision: item.isVirtualRevision,
          originalIndex: item.idx,
        });
      }
    }
    return result;
  }, [projects, language]);

  const noteCountByProject = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of allNotes) {
      map.set(item.project.id, (map.get(item.project.id) || 0) + 1);
    }
    return map;
  }, [allNotes]);

  const stats = useMemo(() => {
    let pinned = 0;
    let approved = 0;
    let needsWork = 0;
    const projectIds = new Set<string>();
    for (const item of allNotes) {
      projectIds.add(item.project.id);
      if (item.entry.pinned) pinned += 1;
      if (item.entry.verdict === 'approved') approved += 1;
      if (item.entry.verdict === 'needs_work') needsWork += 1;
    }
    return {
      total: allNotes.length,
      projectsWithNotes: projectIds.size,
      pinned,
      approved,
      needsWork,
    };
  }, [allNotes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allNotes
      .filter((item) => {
        if (projectFilter !== 'all' && item.project.id !== projectFilter) return false;
        if (sectionFilter !== 'all' && item.section.id !== sectionFilter) return false;
        if (verdictFilter !== 'all' && item.entry.verdict !== verdictFilter) return false;
        if (pinnedOnly && !item.entry.pinned) return false;
        if (q) {
          const todosText = (item.entry.todos || []).map((t) => t.text).join(' ');
          const hay = [
            item.entry.trialLabel,
            item.entry.content,
            item.entry.date,
            item.entry.formulaSnapshotSummary || '',
            item.project.code,
            item.project.title,
            item.section.name,
            todosText,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const pinA = a.entry.pinned ? 1 : 0;
        const pinB = b.entry.pinned ? 1 : 0;
        if (pinA !== pinB) return pinB - pinA;

        const dateCmp =
          sortOrder === 'desc'
            ? b.entry.date.localeCompare(a.entry.date)
            : a.entry.date.localeCompare(b.entry.date);
        if (dateCmp !== 0) return dateCmp;

        return a.originalIndex - b.originalIndex;
      });
  }, [allNotes, projectFilter, sectionFilter, verdictFilter, pinnedOnly, searchQuery, sortOrder]);

  const activeItem = useMemo(() => {
    if (selectedKey) {
      const exact = filteredNotes.find((n) => n.key === selectedKey);
      if (exact) return exact;
    }
    return filteredNotes[0] || null;
  }, [selectedKey, filteredNotes]);

  useEffect(() => {
    setConfirmDeleteKey(null);
    setNewTodoText('');
  }, [activeItem?.key]);

  useEffect(() => {
    const el = bodyTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(240, el.scrollHeight)}px`;
  }, [activeItem?.key, activeItem?.entry.content]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    projectFilter !== 'all' ||
    sectionFilter !== 'all' ||
    verdictFilter !== 'all' ||
    pinnedOnly;

  const resetFilters = () => {
    setSearchQuery('');
    setProjectFilter('all');
    setSectionFilter('all');
    setVerdictFilter('all');
    setPinnedOnly(false);
  };

  const patchActiveEntry = (patch: Partial<JournalEntry>) => {
    if (!activeItem || !onUpdateProject) return;
    const { project, entry, isVirtualRevision } = activeItem;
    const updatedEntry: JournalEntry = {
      ...entry,
      ...patch,
      updatedAt: todayIsoDate(),
    };
    const nextJournal = isVirtualRevision
      ? [updatedEntry, ...project.journal]
      : project.journal.map((e) => (e.id === entry.id ? updatedEntry : e));

    onUpdateProject({
      ...project,
      journal: nextJournal,
      updatedAt: todayIsoDate(),
    });
  };

  const handleDeleteActiveEntry = () => {
    if (!activeItem || !onUpdateProject) return;
    const { project, entry, isVirtualRevision } = activeItem;
    if (isVirtualRevision) {
      setConfirmDeleteKey(null);
      return;
    }
    const nextJournal = project.journal.filter((e) => e.id !== entry.id);
    onUpdateProject({
      ...project,
      journal: nextJournal,
      updatedAt: todayIsoDate(),
    });
    setConfirmDeleteKey(null);
    setSelectedKey(null);
    onToast?.(
      tr(language, {
        ru: 'Запись удалена',
        en: 'Note deleted',
        it: 'Nota eliminata',
        es: 'Nota eliminada',
        de: 'Notiz gelöscht',
      })
    );
  };

  const handleCopyActiveEntry = async () => {
    if (!activeItem) return;
    const text = [
      `${activeItem.project.code} · ${activeItem.project.title}`,
      `${activeItem.entry.trialLabel} (${activeItem.entry.date})`,
      '',
      activeItem.entry.content,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onToast?.(
        tr(language, {
          ru: 'Текст записи скопирован',
          en: 'Note copied to clipboard',
          it: 'Testo copiato',
          es: 'Nota copiada',
          de: 'Notiz kopiert',
        })
      );
    } catch {
      // ignore clipboard errors
    }
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTodoText.trim();
    if (!trimmed || !activeItem) return;
    const nextTodos: JournalTodoItem[] = [
      ...(activeItem.entry.todos || []),
      { id: generateId('todo'), text: trimmed, done: false },
    ];
    patchActiveEntry({ todos: nextTodos });
    setNewTodoText('');
  };

  const handleToggleTodo = (todoId: string) => {
    if (!activeItem) return;
    const nextTodos = (activeItem.entry.todos || []).map((td) =>
      td.id === todoId ? { ...td, done: !td.done } : td
    );
    patchActiveEntry({ todos: nextTodos });
  };

  const handleDeleteTodo = (todoId: string) => {
    if (!activeItem) return;
    const nextTodos = (activeItem.entry.todos || []).filter((td) => td.id !== todoId);
    patchActiveEntry({ todos: nextTodos });
  };

  const handleOpenComposer = () => {
    const targetProjId =
      projectFilter !== 'all'
        ? projectFilter
        : selectedProjectId || projects[0]?.id || '';
    setNewProjectId(targetProjId);
    setNewSectionId(sectionFilter !== 'all' ? sectionFilter : 'trials');
    setNewDate(todayIsoDate());
    setNewVerdict('promising');
    setNewTitle('');
    setNewContent('');
    setShowNewComposer(true);
  };

  const composerProject = useMemo(
    () => projects.find((p) => p.id === newProjectId) || projects[0] || null,
    [projects, newProjectId]
  );

  const composerSections = useMemo(
    () => (composerProject ? getProjectSections(composerProject, language) : defaultSections),
    [composerProject, language, defaultSections]
  );

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerProject || !onUpdateProject) return;
    const title =
      newTitle.trim() ||
      tr(language, {
        ru: `Запись от ${newDate}`,
        en: `Note ${newDate}`,
        it: `Nota ${newDate}`,
        es: `Nota ${newDate}`,
        de: `Notiz ${newDate}`,
      });
    const entry: JournalEntry = {
      id: generateId('jr'),
      date: newDate || todayIsoDate(),
      trialLabel: title,
      verdict: newVerdict,
      content: newContent.trim(),
      sectionId: newSectionId || 'trials',
      updatedAt: todayIsoDate(),
    };
    onUpdateProject({
      ...composerProject,
      journal: [entry, ...composerProject.journal],
      updatedAt: todayIsoDate(),
    });
    setShowNewComposer(false);
    setNewTitle('');
    setNewContent('');
    if (projectFilter !== 'all' && projectFilter !== composerProject.id) {
      setProjectFilter('all');
    }
    if (sectionFilter !== 'all' && sectionFilter !== (entry.sectionId || 'trials')) {
      setSectionFilter('all');
    }
    if (verdictFilter !== 'all' && verdictFilter !== entry.verdict) {
      setVerdictFilter('all');
    }
    if (pinnedOnly) {
      setPinnedOnly(false);
    }
    setSelectedKey(`${composerProject.id}::${entry.id}`);
    onToast?.(
      tr(language, {
        ru: `Запись добавлена в проект «${composerProject.title}»`,
        en: `Note added to "${composerProject.title}"`,
        it: `Nota aggiunta a "${composerProject.title}"`,
        es: `Nota añadida a "${composerProject.title}"`,
        de: `Notiz zu „${composerProject.title}“ hinzugefügt`,
      })
    );
  };

  const activeProjectSections = useMemo(
    () => (activeItem ? getProjectSections(activeItem.project, language) : defaultSections),
    [activeItem, language, defaultSections]
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E1DFDD] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">
            {tr(language, {
              ru: 'Все записи',
              en: 'All Notes',
              it: 'Tutte le note',
              es: 'Todas las notas',
              de: 'Alle Notizen',
            })}
          </h1>
          <p className="mt-1 text-sm text-[#605E5C]">
            {tr(language, {
              ru: 'Единый журнал всех проб, идей, наблюдений с блоттера и корректировок по всем проектам мастерской.',
              en: 'Unified studio notebook of all trial logs, ideas, blotter impressions, and formula adjustments across every project.',
              it: 'Diario unificato di tutte le prove, idee, test su mouillette e correzioni di tutti i progetti.',
              es: 'Cuaderno unificado de todas las pruebas, ideas, notas de secante y ajustes de todos los proyectos.',
              de: 'Einheitliches Notizbuch aller Proben, Ideen, Riechstreifen-Notizen und Anpassungen über alle Projekte.',
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {projects.length > 0 && onUpdateProject && (
            <button
              type="button"
              onClick={() => (showNewComposer ? setShowNewComposer(false) : handleOpenComposer())}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] transition-colors whitespace-nowrap"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>
                {tr(language, {
                  ru: 'Новая запись',
                  en: 'New Note',
                  it: 'Nuova nota',
                  es: 'Nueva nota',
                  de: 'Neue Notiz',
                })}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Compact KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-3.5">
          <div className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: 'Всего записей',
              en: 'Total notes',
              it: 'Note totali',
              es: 'Notas totales',
              de: 'Notizen gesamt',
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
            {stats.total}
          </div>
        </div>

        <div className="rounded-xl border border-[#E1DFDD] bg-white p-3.5">
          <div className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: 'Проектов с записями',
              en: 'Projects with notes',
              it: 'Progetti con note',
              es: 'Proyectos con notas',
              de: 'Projekte mit Notizen',
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
            {stats.projectsWithNotes}
            <span className="text-sm font-normal text-[#797775]"> / {projects.length}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPinnedOnly((v) => !v)}
          className={`rounded-xl border p-3.5 text-left transition-colors ${
            pinnedOnly
              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
              : 'border-[#E1DFDD] bg-white hover:bg-[#FAF9F8]'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#605E5C]">
            <span>
              {tr(language, {
                ru: 'Закреплённые',
                en: 'Pinned',
                it: 'Fissate',
                es: 'Fijadas',
                de: 'Angeheftet',
              })}
            </span>
            <Pin className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--theme-accent)]">
            {stats.pinned}
          </div>
        </button>

        <div className="rounded-xl border border-[#E1DFDD] bg-white p-3.5">
          <div className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: 'Одобрено / Правки',
              en: 'Approved / Needs work',
              it: 'Approvate / Da rivedere',
              es: 'Aprobadas / Ajustar',
              de: 'Freigegeben / Offen',
            })}
          </div>
          <div className="mt-1 flex items-baseline gap-2 font-mono text-2xl font-bold tabular-nums">
            <span className="text-[#15803D]">{stats.approved}</span>
            <span className="text-sm font-normal text-[#C8C6C4]">/</span>
            <span className="text-[#B45309]">{stats.needsWork}</span>
          </div>
        </div>
      </div>

      {/* Inline New Note Composer */}
      {showNewComposer && composerProject && (
        <form
          onSubmit={handleCreateNote}
          className="rounded-xl border border-[var(--theme-accent)]/40 bg-white p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#181917] flex items-center gap-2">
              <NotebookPen className="h-4 w-4 text-[var(--theme-accent)]" />
              <span>
                {tr(language, {
                  ru: 'Новая запись в журнал проекта',
                  en: 'New project journal note',
                  it: 'Nuova nota nel diario del progetto',
                  es: 'Nueva nota en el diario del proyecto',
                  de: 'Neue Notiz im Projektjournal',
                })}
              </span>
            </h2>
            <button
              type="button"
              onClick={() => setShowNewComposer(false)}
              className="rounded-md p-1 text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Проект',
                  en: 'Project',
                  it: 'Progetto',
                  es: 'Proyecto',
                  de: 'Projekt',
                })}
              </label>
              <UnifiedSelect
                value={composerProject.id}
                onChange={(e) => {
                  setNewProjectId(e.target.value);
                  setNewSectionId('trials');
                }}
                className="w-full rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1.5 text-xs text-[#181917]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.title}
                  </option>
                ))}
              </UnifiedSelect>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Раздел',
                  en: 'Section',
                  it: 'Sezione',
                  es: 'Sección',
                  de: 'Abschnitt',
                })}
              </label>
              <UnifiedSelect
                value={newSectionId}
                onChange={(e) => setNewSectionId(e.target.value)}
                className="w-full rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1.5 text-xs text-[#181917]"
              >
                {composerSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name}
                  </option>
                ))}
              </UnifiedSelect>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Дата',
                  en: 'Date',
                  it: 'Data',
                  es: 'Fecha',
                  de: 'Datum',
                })}
              </label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1.5 font-mono text-xs text-[#181917]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Статус пробы',
                  en: 'Verdict',
                  it: 'Esito',
                  es: 'Resultado',
                  de: 'Bewertung',
                })}
              </label>
              <UnifiedSelect
                value={newVerdict}
                onChange={(e) => setNewVerdict(e.target.value as JournalVerdict)}
                className="w-full rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1.5 text-xs text-[#181917]"
              >
                {(Object.keys(JOURNAL_VERDICT_LABELS) as JournalVerdict[]).map((v) => (
                  <option key={v} value={v}>
                    {getJournalVerdictLabel(v, language)}
                  </option>
                ))}
              </UnifiedSelect>
            </div>
          </div>

          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={tr(language, {
              ru: 'Заголовок записи (например: Проба №4 — день 7 на блоттере)',
              en: 'Note title (e.g. Trial #4 — Day 7 blotter check)',
              it: 'Titolo nota (es. Prova #4 — Giorno 7 su mouillette)',
              es: 'Título de la nota (ej. Prueba #4 — Día 7 en secante)',
              de: 'Notiztitel (z. B. Probe #4 — Tag 7 auf Riechstreifen)',
            })}
            className="w-full rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-2 text-sm font-medium text-[#181917] placeholder:text-[#8A8886] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
          />

          <textarea
            rows={4}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder={tr(language, {
              ru: 'Опишите впечатления, баланс нот, стойкость или идеи правок...',
              en: 'Describe scent impressions, note balance, longevity, or adjustment ideas...',
              it: 'Descrivi impressioni, equilibrio delle note, persistenza o idee...',
              es: 'Describe impresiones, equilibrio de notas, duración o ajustes...',
              de: 'Beschreibe Dufteindrücke, Balance, Haltbarkeit oder Anpassungsideen...',
            })}
            className="w-full rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-2 text-sm leading-relaxed text-[#181917] placeholder:text-[#8A8886] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
          />

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewComposer(false)}
              className="rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1]"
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
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>
                {tr(language, {
                  ru: 'Сохранить запись',
                  en: 'Save Note',
                  it: 'Salva nota',
                  es: 'Guardar nota',
                  de: 'Notiz speichern',
                })}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Toolbar */}
      <div className="rounded-xl border border-[#E1DFDD] bg-white p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#797775]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(language, {
              ru: 'Поиск по всем записям, проектам, задачам...',
              en: 'Search all notes, projects, tasks...',
              it: 'Cerca tra tutte le note, progetti, attività...',
              es: 'Buscar en todas las notas, proyectos, tareas...',
              de: 'Alle Notizen, Projekte, Aufgaben durchsuchen...',
            })}
            className="w-full rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] pl-8 pr-8 py-1.5 text-xs text-[#181917] placeholder:text-[#8A8886] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#797775] hover:bg-[#EDEBE9] hover:text-[#181917]"
              aria-label={tr(language, {
                ru: 'Очистить поиск',
                en: 'Clear search',
                it: 'Cancella ricerca',
                es: 'Limpiar búsqueda',
                de: 'Suche leeren',
              })}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <UnifiedSelect
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1.5 text-xs text-[#181917] max-w-[220px]"
          aria-label={tr(language, {
            ru: 'Фильтр по проекту',
            en: 'Filter by project',
            it: 'Filtra per progetto',
            es: 'Filtrar por proyecto',
            de: 'Nach Projekt filtern',
          })}
        >
          <option value="all">
            {tr(language, {
              ru: `Все проекты (${projects.length})`,
              en: `All projects (${projects.length})`,
              it: `Tutti i progetti (${projects.length})`,
              es: `Todos los proyectos (${projects.length})`,
              de: `Alle Projekte (${projects.length})`,
            })}
          </option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} · {p.title} ({noteCountByProject.get(p.id) || 0})
            </option>
          ))}
        </UnifiedSelect>

        <UnifiedSelect
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1.5 text-xs text-[#181917]"
          aria-label={tr(language, {
            ru: 'Фильтр по разделу',
            en: 'Filter by section',
            it: 'Filtra per sezione',
            es: 'Filtrar por sección',
            de: 'Nach Abschnitt filtern',
          })}
        >
          <option value="all">
            {tr(language, {
              ru: 'Все разделы',
              en: 'All sections',
              it: 'Tutte le sezioni',
              es: 'Todas las secciones',
              de: 'Alle Abschnitte',
            })}
          </option>
          {allSectionOptions.map((sec) => (
            <option key={sec.id} value={sec.id}>
              {sec.name}
            </option>
          ))}
        </UnifiedSelect>

        <UnifiedSelect
          value={verdictFilter}
          onChange={(e) => setVerdictFilter(e.target.value as 'all' | JournalVerdict)}
          className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1.5 text-xs text-[#181917]"
          aria-label={tr(language, {
            ru: 'Фильтр по статусу',
            en: 'Filter by verdict',
            it: 'Filtra per esito',
            es: 'Filtrar por resultado',
            de: 'Nach Bewertung filtern',
          })}
        >
          <option value="all">
            {tr(language, {
              ru: 'Все статусы',
              en: 'All verdicts',
              it: 'Tutti gli esiti',
              es: 'Todos los estados',
              de: 'Alle Bewertungen',
            })}
          </option>
          {(Object.keys(JOURNAL_VERDICT_LABELS) as JournalVerdict[]).map((v) => (
            <option key={v} value={v}>
              {getJournalVerdictLabel(v, language)}
            </option>
          ))}
        </UnifiedSelect>

        <button
          type="button"
          onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#FAF9F8] whitespace-nowrap"
          title={tr(language, {
            ru: 'Порядок сортировки по дате',
            en: 'Sort order by date',
            it: 'Ordine per data',
            es: 'Ordenar por fecha',
            de: 'Nach Datum sortieren',
          })}
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-[#605E5C]" />
          <span>
            {sortOrder === 'desc'
              ? tr(language, {
                  ru: 'Сначала новые',
                  en: 'Newest first',
                  it: 'Più recenti',
                  es: 'Más recientes',
                  de: 'Neueste zuerst',
                })
              : tr(language, {
                  ru: 'Сначала ранние',
                  en: 'Oldest first',
                  it: 'Più vecchie',
                  es: 'Más antiguas',
                  de: 'Älteste zuerst',
                })}
          </span>
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3" />
            <span>
              {tr(language, {
                ru: 'Сбросить',
                en: 'Reset',
                it: 'Ripristina',
                es: 'Restablecer',
                de: 'Zurücksetzen',
              })}
            </span>
          </button>
        )}
      </div>

      {/* Empty States or Master-Detail Split */}
      {allNotes.length === 0 ? (
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-10 text-center space-y-3">
          <NotebookPen className="mx-auto h-8 w-8 text-[#A19F9D]" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#181917]">
              {tr(language, {
                ru: 'Записей пока нет',
                en: 'No notes yet',
                it: 'Nessuna nota ancora',
                es: 'Aún no hay notas',
                de: 'Noch keine Notizen',
              })}
            </p>
            <p className="text-xs text-[#605E5C] max-w-md mx-auto">
              {tr(language, {
                ru: 'Добавьте первую запись пробы, идею или заметку с блоттера — все записи из всех проектов будут автоматически собираться здесь.',
                en: 'Create your first trial note, idea, or blotter impression — notes from every project will automatically appear here.',
                it: 'Crea la tua prima nota o idea: le note di tutti i progetti appariranno automaticamente qui.',
                es: 'Crea tu primera nota de prueba o idea: todas las notas de tus proyectos aparecerán aquí.',
                de: 'Erstelle deine erste Probennotiz oder Idee – alle Notizen aus allen Projekten erscheinen hier.',
              })}
            </p>
          </div>
          {projects.length > 0 && onUpdateProject ? (
            <button
              type="button"
              onClick={handleOpenComposer}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>
                {tr(language, {
                  ru: 'Создать первую запись',
                  en: 'Create first note',
                  it: 'Crea la prima nota',
                  es: 'Crear primera nota',
                  de: 'Erste Notiz erstellen',
                })}
              </span>
            </button>
          ) : (
            onCreateProject && (
              <button
                type="button"
                onClick={onCreateProject}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {tr(language, {
                    ru: 'Создать проект',
                    en: 'Create project',
                    it: 'Crea progetto',
                    es: 'Crear proyecto',
                    de: 'Projekt erstellen',
                  })}
                </span>
              </button>
            )
          )}
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-10 text-center space-y-2.5">
          <Search className="mx-auto h-7 w-7 text-[#A19F9D]" />
          <p className="text-sm font-medium text-[#181917]">
            {tr(language, {
              ru: 'По выбранным фильтрам записей не найдено',
              en: 'No notes match the current filters',
              it: 'Nessuna nota corrisponde ai filtri',
              es: 'No se encontraron notas con los filtros actuales',
              de: 'Keine Notizen für diese Filter gefunden',
            })}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs font-medium text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>
              {tr(language, {
                ru: 'Сбросить фильтры',
                en: 'Reset filters',
                it: 'Ripristina filtri',
                es: 'Restablecer filtros',
                de: 'Filter zurücksetzen',
              })}
            </span>
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E1DFDD] bg-white overflow-hidden flex flex-col lg:flex-row min-h-[540px]">
          {/* Left Notes List Pane */}
          {showListPane && (
            <div className="w-full lg:w-[340px] xl:w-[380px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#EDEBE9] flex flex-col bg-[#FAF9F8]/60 max-h-[420px] lg:max-h-[72vh]">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#EDEBE9] bg-[#FAF9F8] shrink-0">
                <span className="text-xs font-semibold text-[#181917] tabular-nums">
                  {tr(language, {
                    ru: `Записи (${filteredNotes.length})`,
                    en: `Notes (${filteredNotes.length})`,
                    it: `Note (${filteredNotes.length})`,
                    es: `Notas (${filteredNotes.length})`,
                    de: `Notizen (${filteredNotes.length})`,
                  })}
                </span>
                <button
                  type="button"
                  onClick={() => setShowListPane(false)}
                  className="hidden lg:inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors"
                  title={tr(language, {
                    ru: 'Свернуть список записей',
                    en: 'Collapse notes list',
                    it: 'Comprimi elenco note',
                    es: 'Contraer lista de notas',
                    de: 'Notizliste einklappen',
                  })}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#EDEBE9]">
                {filteredNotes.map((item) => {
                  const isSelected = activeItem?.key === item.key;
                  const dateParts = parseDiaryDateParts(item.entry.date, language);
                  const todos = item.entry.todos || [];
                  const doneTodos = todos.filter((td) => td.done).length;
                  const preview = item.entry.content.replace(/\s+/g, ' ').trim();

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setSelectedKey(item.key)}
                      className={`w-full text-left px-3.5 py-3 transition-colors border-l-2 ${
                        isSelected
                          ? 'bg-[var(--theme-accent-soft)] border-l-[var(--theme-accent)]'
                          : 'bg-transparent border-l-transparent hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#605E5C]">
                        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                          <span className="font-mono font-semibold text-[#181917] shrink-0">
                            {item.project.code}
                          </span>
                          <span className="truncate">{item.project.title}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 shrink-0">
                          {item.entry.pinned && (
                            <Pin className="h-3 w-3 text-[var(--theme-accent)]" />
                          )}
                          {item.entry.scentEvolution && item.entry.scentEvolution.length > 0 && (
                            <Activity className="h-3 w-3 text-[#605E5C]" />
                          )}
                        </span>
                      </div>

                      <div
                        className={`mt-1 text-sm font-semibold truncate ${
                          isSelected ? 'text-[var(--theme-accent)]' : 'text-[#181917]'
                        }`}
                      >
                        {item.entry.trialLabel ||
                          tr(language, {
                            ru: 'Без заголовка',
                            en: 'Untitled',
                            it: 'Senza titolo',
                            es: 'Sin título',
                            de: 'Ohne Titel',
                          })}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] tabular-nums">
                        <span className="text-[#605E5C]">
                          {dateParts.dayNumber} {dateParts.monthShort}
                        </span>
                        <span aria-hidden="true" className="text-[#C8C6C4]">
                          ·
                        </span>
                        <span className={`font-medium ${getVerdictTextClass(item.entry.verdict)}`}>
                          {getJournalVerdictLabel(item.entry.verdict, language)}
                        </span>
                        <span aria-hidden="true" className="text-[#C8C6C4]">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#605E5C] truncate max-w-[130px]">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: item.section.color }}
                          />
                          <span className="truncate">{item.section.name}</span>
                        </span>
                        {todos.length > 0 && (
                          <>
                            <span aria-hidden="true" className="text-[#C8C6C4]">
                              ·
                            </span>
                            <span className="font-mono text-[#605E5C]">
                              {doneTodos}/{todos.length}
                            </span>
                          </>
                        )}
                      </div>

                      {preview && (
                        <p className="mt-1.5 text-xs text-[#605E5C] line-clamp-2 leading-relaxed">
                          {preview}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Right Active Note Reader & Live Editor */}
          {activeItem && (
            <div className="flex-1 min-w-0 flex flex-col bg-white">
              {/* Top Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2.5 border-b border-[#EDEBE9] bg-[#FAF9F8]/50">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  {!showListPane && (
                    <button
                      type="button"
                      onClick={() => setShowListPane(true)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E1DFDD] bg-white px-2 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1]"
                      title={tr(language, {
                        ru: 'Показать список записей',
                        en: 'Show notes list',
                        it: 'Mostra elenco note',
                        es: 'Mostrar lista de notas',
                        de: 'Notizliste einblenden',
                      })}
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">
                        {tr(language, {
                          ru: 'Список',
                          en: 'List',
                          it: 'Elenco',
                          es: 'Lista',
                          de: 'Liste',
                        })}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenProjectJournal(activeItem.project.id, activeItem.entry.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E1DFDD] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors max-w-[260px]"
                    title={tr(language, {
                      ru: 'Открыть запись в проекте',
                      en: 'Open note in project',
                      it: 'Apri nota nel progetto',
                      es: 'Abrir nota en el proyecto',
                      de: 'Notiz im Projekt öffnen',
                    })}
                  >
                    <span className="font-mono font-semibold text-[var(--theme-accent)] shrink-0">
                      {activeItem.project.code}
                    </span>
                    <span className="truncate">{activeItem.project.title}</span>
                    <ArrowRight className="h-3 w-3 shrink-0 opacity-75" />
                  </button>

                  {onUpdateProject ? (
                    <div className="inline-flex items-center gap-1.5">
                      <Bookmark
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: activeItem.section.color }}
                      />
                      <UnifiedSelect
                        value={activeItem.section.id}
                        onChange={(e) => patchActiveEntry({ sectionId: e.target.value })}
                        className="rounded-md border border-transparent hover:border-[#E1DFDD] bg-transparent px-1.5 py-0.5 text-xs font-medium text-[#323130] focus:border-[var(--theme-accent)] focus:bg-white"
                      >
                        {activeProjectSections.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            {sec.name}
                          </option>
                        ))}
                      </UnifiedSelect>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#605E5C]">
                      <Bookmark
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: activeItem.section.color }}
                      />
                      <span>{activeItem.section.name}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {onUpdateProject && (
                    <button
                      type="button"
                      onClick={() => patchActiveEntry({ pinned: !activeItem.entry.pinned })}
                      className={`rounded-md p-1.5 transition-colors ${
                        activeItem.entry.pinned
                          ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                          : 'text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]'
                      }`}
                      title={
                        activeItem.entry.pinned
                          ? tr(language, {
                              ru: 'Открепить запись',
                              en: 'Unpin note',
                              it: 'Rimuovi fissaggio',
                              es: 'Desfijar nota',
                              de: 'Notiz lösen',
                            })
                          : tr(language, {
                              ru: 'Закрепить запись',
                              en: 'Pin note',
                              it: 'Fissa nota',
                              es: 'Fijar nota',
                              de: 'Notiz anheften',
                            })
                      }
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleCopyActiveEntry()}
                    className="rounded-md p-1.5 text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors"
                    title={tr(language, {
                      ru: 'Копировать текст записи',
                      en: 'Copy note text',
                      it: 'Copia testo',
                      es: 'Copiar nota',
                      de: 'Notiztext kopieren',
                    })}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>

                  {onUpdateProject && !activeItem.isVirtualRevision && (
                    confirmDeleteKey === activeItem.key ? (
                      <div className="inline-flex items-center gap-1 pl-1">
                        <button
                          type="button"
                          onClick={handleDeleteActiveEntry}
                          className="rounded-md bg-[#B91C1C] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#991B1B]"
                        >
                          {tr(language, {
                            ru: 'Удалить',
                            en: 'Delete',
                            it: 'Elimina',
                            es: 'Eliminar',
                            de: 'Löschen',
                          })}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="rounded-md border border-[#E1DFDD] bg-white px-2 py-1 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1]"
                        >
                          {tr(language, {
                            ru: 'Отмена',
                            en: 'Cancel',
                            it: 'Annulla',
                            es: 'Cancelar',
                            de: 'Abbrechen',
                          })}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(activeItem.key)}
                        className="rounded-md p-1.5 text-[#605E5C] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
                        title={tr(language, {
                          ru: 'Удалить запись',
                          en: 'Delete note',
                          it: 'Elimina nota',
                          es: 'Eliminar nota',
                          de: 'Notiz löschen',
                        })}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Editable Page Canvas */}
              <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-5 space-y-4">
                <div>
                  {onUpdateProject ? (
                    <input
                      type="text"
                      value={activeItem.entry.trialLabel}
                      onChange={(e) => patchActiveEntry({ trialLabel: e.target.value })}
                      placeholder={tr(language, {
                        ru: 'Заголовок записи',
                        en: 'Note title',
                        it: 'Titolo nota',
                        es: 'Título de la nota',
                        de: 'Notiztitel',
                      })}
                      className="w-full border-b border-[#EDEBE9] pb-2 text-xl sm:text-2xl font-bold text-[#181917] placeholder:text-[#A19F9D] bg-transparent focus:border-[var(--theme-accent)] focus:outline-none"
                    />
                  ) : (
                    <h2 className="border-b border-[#EDEBE9] pb-2 text-xl sm:text-2xl font-bold text-[#181917]">
                      {activeItem.entry.trialLabel}
                    </h2>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#605E5C]">
                    {onUpdateProject ? (
                      <input
                        type="date"
                        value={activeItem.entry.date}
                        onChange={(e) => patchActiveEntry({ date: e.target.value })}
                        className="rounded-md border border-[#E1DFDD] bg-[#FAF9F8] px-2 py-1 font-mono text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
                      />
                    ) : (
                      <span className="font-mono">
                        {parseDiaryDateParts(activeItem.entry.date, language).fullFormatted}
                      </span>
                    )}

                    {onUpdateProject ? (
                      <UnifiedSelect
                        value={activeItem.entry.verdict}
                        onChange={(e) =>
                          patchActiveEntry({ verdict: e.target.value as JournalVerdict })
                        }
                        className={`rounded-md border border-[#E1DFDD] bg-[#FAF9F8] px-2 py-1 text-xs font-medium ${getVerdictTextClass(
                          activeItem.entry.verdict
                        )}`}
                      >
                        {(Object.keys(JOURNAL_VERDICT_LABELS) as JournalVerdict[]).map((v) => (
                          <option key={v} value={v}>
                            {getJournalVerdictLabel(v, language)}
                          </option>
                        ))}
                      </UnifiedSelect>
                    ) : (
                      <span
                        className={`font-medium ${getVerdictTextClass(activeItem.entry.verdict)}`}
                      >
                        {getJournalVerdictLabel(activeItem.entry.verdict, language)}
                      </span>
                    )}

                    {activeItem.entry.formulaSnapshotSummary && (
                      <span className="font-mono text-[11px] text-[#605E5C] bg-[#FAF9F8] border border-[#EDEBE9] rounded-md px-2 py-1">
                        {activeItem.entry.formulaSnapshotSummary}
                      </span>
                    )}
                  </div>
                </div>

                {/* Body Editor */}
                {onUpdateProject ? (
                  <textarea
                    ref={bodyTextareaRef}
                    value={activeItem.entry.content}
                    onChange={(e) => patchActiveEntry({ content: e.target.value })}
                    placeholder={tr(language, {
                      ru: 'Напишите заметку, наблюдения с блоттера или план следующей правки...',
                      en: 'Write your notes, blotter impressions, or next adjustment plan...',
                      it: 'Scrivi appunti, impressioni su mouillette o prossime correzioni...',
                      es: 'Escribe notas, impresiones en secante o plan de ajustes...',
                      de: 'Notizen, Riechstreifen-Eindrücke oder nächste Anpassungen eingeben...',
                    })}
                    className="w-full min-h-[240px] resize-none bg-transparent text-sm leading-[1.75] text-[#181917] placeholder:text-[#A19F9D] focus:outline-none"
                  />
                ) : (
                  <div className="whitespace-pre-line text-sm leading-[1.75] text-[#323130]">
                    {activeItem.entry.content}
                  </div>
                )}

                {/* Todos Checklist */}
                {((activeItem.entry.todos && activeItem.entry.todos.length > 0) ||
                  onUpdateProject) && (
                  <div className="border-t border-[#EDEBE9] pt-4 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#605E5C]">
                      <ListTodo className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                      <span>
                        {tr(language, {
                          ru: 'Задачи по записи',
                          en: 'Note checklist',
                          it: 'Attività della nota',
                          es: 'Lista de tareas',
                          de: 'Aufgaben zur Notiz',
                        })}
                      </span>
                    </div>

                    {activeItem.entry.todos && activeItem.entry.todos.length > 0 && (
                      <ul className="space-y-1.5">
                        {activeItem.entry.todos.map((td) => (
                          <li
                            key={td.id}
                            className="flex items-center justify-between gap-2 rounded-md px-2 py-1 hover:bg-[#FAF9F8] group"
                          >
                            <button
                              type="button"
                              disabled={!onUpdateProject}
                              onClick={() => handleToggleTodo(td.id)}
                              className="flex items-center gap-2 text-left text-xs text-[#181917] min-w-0 flex-1"
                            >
                              {td.done ? (
                                <CheckSquare className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                              ) : (
                                <Square className="h-3.5 w-3.5 text-[#797775] shrink-0" />
                              )}
                              <span
                                className={
                                  td.done ? 'line-through text-[#8A8886]' : 'text-[#181917]'
                                }
                              >
                                {td.text}
                              </span>
                            </button>
                            {onUpdateProject && (
                              <button
                                type="button"
                                onClick={() => handleDeleteTodo(td.id)}
                                className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-[#797775] hover:text-[#B91C1C]"
                                aria-label={tr(language, {
                                  ru: 'Удалить задачу',
                                  en: 'Delete task',
                                  it: 'Elimina attività',
                                  es: 'Eliminar tarea',
                                  de: 'Aufgabe löschen',
                                })}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}

                    {onUpdateProject && (
                      <form onSubmit={handleAddTodo} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={newTodoText}
                          onChange={(e) => setNewTodoText(e.target.value)}
                          placeholder={tr(language, {
                            ru: 'Добавить задачу...',
                            en: 'Add checklist item...',
                            it: 'Aggiungi attività...',
                            es: 'Añadir tarea...',
                            de: 'Aufgabe hinzufügen...',
                          })}
                          className="flex-1 rounded-md border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1.5 text-xs text-[#181917] placeholder:text-[#8A8886] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!newTodoText.trim()}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                          <span>
                            {tr(language, {
                              ru: 'Добавить',
                              en: 'Add',
                              it: 'Aggiungi',
                              es: 'Añadir',
                              de: 'Hinzufügen',
                            })}
                          </span>
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {/* Scent Evolution Mini Preview */}
                {activeItem.entry.scentEvolution && activeItem.entry.scentEvolution.length > 0 && (
                  <div className="border-t border-[#EDEBE9] pt-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#605E5C]">
                        {tr(language, {
                          ru: 'Кривая раскрытия аромата',
                          en: 'Scent evolution curve',
                          it: 'Curva di evoluzione olfattiva',
                          es: 'Curva de evolución olfativa',
                          de: 'Duftverlaufskurve',
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenProjectJournal(activeItem.project.id, activeItem.entry.id)
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-accent)] hover:underline"
                      >
                        <span>
                          {tr(language, {
                            ru: 'Открыть редактор в проекте',
                            en: 'Open editor in project',
                            it: 'Apri editor nel progetto',
                            es: 'Abrir editor en el proyecto',
                            de: 'Editor im Projekt öffnen',
                          })}
                        </span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                    <ScentEvolutionMiniPreview
                      points={activeItem.entry.scentEvolution}
                      language={language}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
