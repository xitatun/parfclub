import {
  Activity,
  AlignLeft,
  ArrowUpDown,
  Bookmark,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  FilePlus2,
  FileText,
  FlaskConical,
  FolderPlus,
  Grid2x2,
  History,
  Layers,
  ListTodo,
  PanelLeft,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Square,
  Tag,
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
import { formatGrams, formatPercent } from '../utils/calculations';
import {
  buildRevisionHistoryJournalEntry,
  getRevisionHistoryJournalEntryId,
  syncRevisionsToJournal,
} from '../utils/revisions';
import { generateId, todayIsoDate } from '../utils/storage';
import { parseDiaryDateParts } from './DiaryFeed';
import { RibbonToolbarPortal } from './RibbonToolbarPortal';
import { UnifiedSelect } from './UnifiedSelect';

type PaperStyle = 'blank' | 'ruled' | 'grid';

interface OneNoteJournalWorkspaceProps {
  project: PerfumeProject;
  language: AppLanguage;
  totalWeightGrams: number;
  pureConcentrationPercent: number;
  componentsCount: number;
  focusEntryId?: string | null;
  onPatchProject: (patch: Partial<PerfumeProject>) => void;
  onOpenHistoryPane?: () => void;
  onToast?: (msg: string) => void;
}

const SECTION_COLOR_PALETTE = [
  '#7719AA', // Classic OneNote Plum
  '#185ABD', // Fluent Cobalt
  '#038387', // Teal
  '#107C41', // Emerald
  '#B45309', // Amber
  '#B91C1C', // Crimson
];

const DEFAULT_SECTION_IDS = ['trials', 'blotter', 'ideas', 'adjustments'] as const;

function getDefaultSections(language: AppLanguage): JournalSection[] {
  return [
    {
      id: 'trials',
      name: tr(language, {
        ru: 'Пробы и тесты',
        
        
        
        
      }),
      color: '#7719AA',
    },
    {
      id: 'blotter',
      name: tr(language, {
        ru: 'Блоттер и кожа',
        
        
        
        
      }),
      color: '#185ABD',
    },
    {
      id: 'ideas',
      name: tr(language, {
        ru: 'Идеи и заметки',
        
        
        
        
      }),
      color: '#038387',
    },
    {
      id: 'adjustments',
      name: tr(language, {
        ru: 'Корректировки',
        
        
        
        
      }),
      color: '#B45309',
    },
  ];
}

function getVerdictColorClass(verdict: JournalVerdict): string {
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

function buildFormulaSnapshotText(
  language: AppLanguage,
  totalWeightGrams: number,
  pureConcentrationPercent: number,
  componentsCount: number
): string {
  const g = formatGrams(totalWeightGrams, 2, language);
  const pct = formatPercent(pureConcentrationPercent, 1);
  return tr(language, {
    ru: `${g} · ${pct} чистых веществ · ${componentsCount} комп.`,
    
    
    
    
  });
}

function getPageTemplates(language: AppLanguage) {
  return [
    {
      id: 'blotter',
      label: tr(language, {
        ru: 'Тест на блоттере',
        
        
        
        
      }),
      body: tr(language, {
        ru: 'Старт (0–15 мин):\n\nСердце (30–90 мин):\n\nБаза и остаток (4+ ч):\n\nВывод и правки:',
        
        
        
        
      }),
    },
    {
      id: 'skin',
      label: tr(language, {
        ru: 'Тест на коже',
        
        
        
        
      }),
      body: tr(language, {
        ru: 'Посадка на коже:\n\nШлейф и диффузия:\n\nСтойкость (часы):\n\nУсловия (температура / влажность):',
        
        
        
        
      }),
    },
    {
      id: 'maceration',
      label: tr(language, {
        ru: 'Контроль мацерации',
        
        
        
        
      }),
      body: tr(language, {
        ru: 'Срок выдержки:\n\nСглаженность спирта и переходов:\n\nЧто изменилось в балансе:\n\nДальнейшие шаги:',
        
        
        
        
      }),
    },
  ];
}

export function OneNoteJournalWorkspace({
  project,
  language,
  totalWeightGrams,
  pureConcentrationPercent,
  componentsCount,
  focusEntryId,
  onPatchProject,
  onOpenHistoryPane,
  onToast,
}: OneNoteJournalWorkspaceProps) {
  const revisionHistoryEntryId = getRevisionHistoryJournalEntryId(project.id);
  const [dismissedVirtualHistory, setDismissedVirtualHistory] = useState(false);

  const effectiveJournal = useMemo(() => {
    const revs = project.revisions || [];
    if (revs.length === 0 || dismissedVirtualHistory) return project.journal;
    if (project.journal.some((e) => e.id === revisionHistoryEntryId)) {
      return project.journal;
    }
    const generated = buildRevisionHistoryJournalEntry(project, revs, language);
    return generated ? [generated, ...project.journal] : project.journal;
  }, [project, language, revisionHistoryEntryId, dismissedVirtualHistory]);

  const [activeSectionId, setActiveSectionId] = useState<string>('all');
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(
    () => focusEntryId || effectiveJournal[0]?.id || null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [verdictFilter, setVerdictFilter] = useState<'all' | JournalVerdict>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [showSectionsPane, setShowSectionsPane] = useState(true);
  const [showPagesPane, setShowPagesPane] = useState(true);
  const [paperStyle, setPaperStyle] = useState<PaperStyle>('blank');
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [pagesGroupBy, setPagesGroupBy] = useState<'date' | 'tag' | 'none'>('date');
  const [collapsedPageGroups, setCollapsedPageGroups] = useState<Record<string, boolean>>({});
  const [addingPageTag, setAddingPageTag] = useState(false);
  const [pageTagDraft, setPageTagDraft] = useState('');

  // Add custom section inline state
  const [addingSection, setAddingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [newSectionColor, setNewSectionColor] = useState(SECTION_COLOR_PALETTE[0]);

  // Safe two-step inline delete confirmation (no window.confirm)
  const [confirmDeleteEntryId, setConfirmDeleteEntryId] = useState<string | null>(null);
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);

  // Подгоняем поверхность записной книжки под видимую область рабочей зоны,
  // чтобы не появлялась внешняя прокрутка страницы.
  const notebookSurfaceRef = useRef<HTMLDivElement>(null);
  const [notebookHeight, setNotebookHeight] = useState<number | null>(null);

  useEffect(() => {
    const surface = notebookSurfaceRef.current;
    if (!surface) return;

    let scrollParent: HTMLElement | null = surface.parentElement;
    while (scrollParent) {
      const style = getComputedStyle(scrollParent);
      if (/(auto|scroll)/.test(style.overflowY) && scrollParent.clientHeight > 0) break;
      scrollParent = scrollParent.parentElement;
    }
    if (!scrollParent) return;

    const measure = () => {
      const parentRect = scrollParent.getBoundingClientRect();
      const surfaceRect = surface.getBoundingClientRect();
      const topOffset = surfaceRect.top - parentRect.top + scrollParent.scrollTop;
      const available = Math.floor(scrollParent.clientHeight - topOffset - 24);
      setNotebookHeight(Math.max(420, available));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scrollParent);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [project.id]);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const newSectionInputRef = useRef<HTMLInputElement>(null);
  const templateMenuRef = useRef<HTMLDivElement>(null);

  // Sync active entry when switching projects
  useEffect(() => {
    const revs = project.revisions || [];
    const fallbackId =
      project.journal[0]?.id || (revs.length > 0 ? getRevisionHistoryJournalEntryId(project.id) : null);
    setDismissedVirtualHistory(false);
    setSelectedEntryId(focusEntryId || fallbackId);
    setActiveSectionId('all');
    setConfirmDeleteEntryId(null);
    setConfirmDeleteSectionId(null);
  }, [project.id]);

  // Focus newly created or linked entry triggered from another tab or History pane
  useEffect(() => {
    if (!focusEntryId) return;
    if (focusEntryId === revisionHistoryEntryId) {
      setDismissedVirtualHistory(false);
    }
    setSelectedEntryId(focusEntryId);
    setActiveSectionId('all');
    setSearchQuery('');
    setVerdictFilter('all');
    window.requestAnimationFrame(() => {
      bodyTextareaRef.current?.focus();
    });
  }, [focusEntryId, revisionHistoryEntryId]);

  // Close template menu on outside click
  useEffect(() => {
    if (!templateMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (templateMenuRef.current && !templateMenuRef.current.contains(e.target as Node)) {
        setTemplateMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [templateMenuOpen]);

  // Focus new section input when opened
  useEffect(() => {
    if (addingSection) {
      newSectionInputRef.current?.focus();
    }
  }, [addingSection]);

  const sections = useMemo(() => {
    const defaults = getDefaultSections(language);
    const custom = (project.journalSections || []).filter(
      (s) => !DEFAULT_SECTION_IDS.includes(s.id as (typeof DEFAULT_SECTION_IDS)[number])
    );
    return [...defaults, ...custom];
  }, [language, project.journalSections]);

  const sectionById = useMemo(
    () => new Map(sections.map((s) => [s.id, s])),
    [sections]
  );

  const resolveEntrySectionId = (entry: JournalEntry): string => {
    if (entry.sectionId && sectionById.has(entry.sectionId)) {
      return entry.sectionId;
    }
    return 'trials';
  };

  // Chronological numbering
  const entryNumberById = useMemo(() => {
    const chronological = effectiveJournal
      .map((entry, idx) => ({ entry, idx }))
      .sort((a, b) => {
        const cmp = a.entry.date.localeCompare(b.entry.date);
        if (cmp !== 0) return cmp;
        return b.idx - a.idx;
      });
    const map = new Map<string, number>();
    chronological.forEach(({ entry }, idx) => {
      map.set(entry.id, idx + 1);
    });
    return map;
  }, [effectiveJournal]);

  const sectionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of effectiveJournal) {
      const sid = resolveEntrySectionId(entry);
      counts.set(sid, (counts.get(sid) || 0) + 1);
    }
    return counts;
  }, [effectiveJournal, sectionById]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectiveJournal
      .map((entry, idx) => ({ entry, idx }))
      .filter(({ entry }) => {
        if (activeSectionId !== 'all' && resolveEntrySectionId(entry) !== activeSectionId) {
          return false;
        }
        if (verdictFilter !== 'all' && entry.verdict !== verdictFilter) {
          return false;
        }
        if (q) {
          const todoText = (entry.todos || []).map((td) => td.text).join(' ');
          const tagsText = (entry.tags || []).join(' ');
          const hay = `${entry.trialLabel} ${entry.content} ${entry.date} ${entry.formulaSnapshotSummary || ''} ${todoText} ${tagsText}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Pinned entries gently float to the top inside the page list
        const pinA = a.entry.pinned ? 1 : 0;
        const pinB = b.entry.pinned ? 1 : 0;
        if (pinA !== pinB) return pinB - pinA;

        const cmp =
          sortOrder === 'desc'
            ? b.entry.date.localeCompare(a.entry.date)
            : a.entry.date.localeCompare(b.entry.date);
        if (cmp !== 0) return cmp;
        return sortOrder === 'desc' ? a.idx - b.idx : b.idx - a.idx;
      })
      .map(({ entry }) => entry);
  }, [effectiveJournal, activeSectionId, verdictFilter, searchQuery, sortOrder, sectionById]);

  const allJournalTags = useMemo(() => {
    const set = new Set<string>();
    for (const entry of effectiveJournal) {
      for (const tag of entry.tags || []) {
        const trimmed = tag.trim();
        if (trimmed) set.add(trimmed);
      }
    }
    return Array.from(set);
  }, [effectiveJournal]);

  const suggestedJournalTags = useMemo(() => {
    const defaults = tr(language, {
      ru: 'проба,правка,мацерация,блоттер,идея',
      
      
      
      
    }).split(',');
    return Array.from(new Set([...allJournalTags, ...defaults]));
  }, [allJournalTags, language]);

  const groupedPages = useMemo(() => {
    if (pagesGroupBy === 'none') return [];

    const groups: { key: string; label: string; isTag?: boolean; entries: JournalEntry[] }[] = [];
    const idxByKey = new Map<string, number>();

    if (pagesGroupBy === 'date') {
      for (const entry of filteredEntries) {
        const key = entry.date || 'no-date';
        const parts = parseDiaryDateParts(entry.date, language);
        const label = entry.date
          ? parts.fullFormatted || entry.date
          : tr(language, {
              ru: 'Без даты',
              
              
              
              
            });
        const existingIdx = idxByKey.get(key);
        if (existingIdx !== undefined) {
          groups[existingIdx].entries.push(entry);
        } else {
          idxByKey.set(key, groups.length);
          groups.push({ key, label, entries: [entry] });
        }
      }
      return groups;
    }

    // Group by tags
    const untaggedEntries: JournalEntry[] = [];
    for (const entry of filteredEntries) {
      const tags = (entry.tags || []).map((t) => t.trim()).filter(Boolean);
      if (tags.length === 0) {
        untaggedEntries.push(entry);
        continue;
      }
      for (const tag of tags) {
        const key = `tag:${tag.toLowerCase()}`;
        const existingIdx = idxByKey.get(key);
        if (existingIdx !== undefined) {
          groups[existingIdx].entries.push(entry);
        } else {
          idxByKey.set(key, groups.length);
          groups.push({ key, label: `#${tag}`, isTag: true, entries: [entry] });
        }
      }
    }
    if (untaggedEntries.length > 0) {
      groups.push({
        key: 'tag:__untagged__',
        label: tr(language, {
          ru: 'Без тега',
          
          
          
          
        }),
        entries: untaggedEntries,
      });
    }
    return groups;
  }, [filteredEntries, pagesGroupBy, language]);

  const areAllGroupsCollapsed = useMemo(() => {
    if (groupedPages.length === 0) return false;
    return groupedPages.every((g) => Boolean(collapsedPageGroups[g.key]));
  }, [groupedPages, collapsedPageGroups]);

  const togglePageGroup = (key: string) => {
    setCollapsedPageGroups((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleToggleAllPageGroups = () => {
    if (groupedPages.length === 0) return;
    if (areAllGroupsCollapsed) {
      setCollapsedPageGroups({});
    } else {
      const next: Record<string, boolean> = {};
      for (const g of groupedPages) {
        next[g.key] = true;
      }
      setCollapsedPageGroups(next);
    }
  };

  const activeEntry = useMemo(() => {
    if (selectedEntryId) {
      const exact = filteredEntries.find((e) => e.id === selectedEntryId);
      if (exact) return exact;
      const inAll = effectiveJournal.find((e) => e.id === selectedEntryId);
      if (inAll && activeSectionId === 'all' && !searchQuery && verdictFilter === 'all') {
        return inAll;
      }
    }
    return filteredEntries[0] || null;
  }, [selectedEntryId, filteredEntries, effectiveJournal, activeSectionId, searchQuery, verdictFilter]);

  useEffect(() => {
    setAddingPageTag(false);
    setPageTagDraft('');
  }, [activeEntry?.id]);

  // Auto-resize textarea smoothly to fit content
  useEffect(() => {
    const el = bodyTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(320, el.scrollHeight)}px`;
  }, [activeEntry?.id, activeEntry?.content]);

  const updateEntry = (entryId: string, patch: Partial<JournalEntry>) => {
    const existsInProject = project.journal.some((j) => j.id === entryId);
    if (existsInProject) {
      onPatchProject({
        journal: project.journal.map((j) =>
          j.id === entryId ? { ...j, ...patch, updatedAt: todayIsoDate() } : j
        ),
      });
      return;
    }
    const virtualEntry = effectiveJournal.find((j) => j.id === entryId);
    if (!virtualEntry) return;
    onPatchProject({
      journal: [{ ...virtualEntry, ...patch, updatedAt: todayIsoDate() }, ...project.journal],
    });
  };

  const handleResyncRevisionHistory = () => {
    const revs = project.revisions || [];
    if (revs.length === 0) return;
    const nextJournal = syncRevisionsToJournal(project, revs, language);
    setDismissedVirtualHistory(false);
    onPatchProject({ journal: nextJournal });
    setSelectedEntryId(revisionHistoryEntryId);
    onToast?.(
      tr(language, {
        ru: 'История правок обновлена из версий формулы',
        
        
        
        
      })
    );
  };

  const handleCreatePage = (targetSectionId?: string) => {
    const resolvedSection =
      targetSectionId && targetSectionId !== 'all'
        ? targetSectionId
        : activeSectionId !== 'all'
          ? activeSectionId
          : 'trials';
    const nextNum = project.journal.length + 1;
    const defaultTitle = tr(language, {
      ru: `Проба №${nextNum}`,
      
      
      
      
    });
    const newId = generateId('j');
    const newEntry: JournalEntry = {
      id: newId,
      date: todayIsoDate(),
      trialLabel: defaultTitle,
      verdict: 'promising',
      content: '',
      sectionId: resolvedSection,
      formulaSnapshotSummary: buildFormulaSnapshotText(
        language,
        totalWeightGrams,
        pureConcentrationPercent,
        componentsCount
      ),
      updatedAt: todayIsoDate(),
    };
    onPatchProject({
      journal: [newEntry, ...project.journal],
    });
    setSelectedEntryId(newId);
    setConfirmDeleteEntryId(null);
    if (verdictFilter !== 'all' && verdictFilter !== 'promising') {
      setVerdictFilter('all');
    }
    if (searchQuery) {
      setSearchQuery('');
    }
    window.requestAnimationFrame(() => {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    });
  };

  const handleDuplicateEntry = (entry: JournalEntry) => {
    const copyId = generateId('j');
    const copySuffix = tr(language, {
      ru: 'копия',
      
      
      
      
    });
    const cloned: JournalEntry = {
      ...entry,
      id: copyId,
      trialLabel: `${entry.trialLabel} (${copySuffix})`,
      date: todayIsoDate(),
      pinned: false,
      todos: entry.todos?.map((td) => ({ ...td, id: generateId('td') })),
      scentEvolution: entry.scentEvolution?.map((pt) => ({ ...pt, id: generateId('ev') })),
      updatedAt: todayIsoDate(),
    };
    onPatchProject({
      journal: [cloned, ...project.journal],
    });
    setSelectedEntryId(copyId);
    onToast?.(
      tr(language, {
        ru: 'Страница дублирована',
        
        
        
        
      })
    );
  };

  const handleDeleteEntry = (entryId: string) => {
    if (entryId === revisionHistoryEntryId) {
      setDismissedVirtualHistory(true);
    }
    const hasStored = project.journal.some((j) => j.id === entryId);
    const remaining = hasStored
      ? project.journal.filter((j) => j.id !== entryId)
      : project.journal;
    if (hasStored) {
      onPatchProject({ journal: remaining });
    }
    setConfirmDeleteEntryId(null);
    if (selectedEntryId === entryId) {
      const nextVisible = filteredEntries.find((e) => e.id !== entryId) || remaining[0] || null;
      setSelectedEntryId(nextVisible?.id || null);
    }
  };

  const handleAddCustomSection = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSectionName.trim();
    if (!trimmed) return;
    const newSec: JournalSection = {
      id: generateId('sec'),
      name: trimmed,
      color: newSectionColor,
    };
    const existingCustom = project.journalSections || [];
    onPatchProject({
      journalSections: [...existingCustom, newSec],
    });
    setActiveSectionId(newSec.id);
    setNewSectionName('');
    setAddingSection(false);
    setNewSectionColor(
      SECTION_COLOR_PALETTE[(existingCustom.length + 1) % SECTION_COLOR_PALETTE.length]
    );
  };

  const handleDeleteCustomSection = (sectionId: string) => {
    const nextCustom = (project.journalSections || []).filter((s) => s.id !== sectionId);
    const migratedJournal = project.journal.map((entry) =>
      entry.sectionId === sectionId ? { ...entry, sectionId: 'trials' } : entry
    );
    onPatchProject({
      journalSections: nextCustom,
      journal: migratedJournal,
    });
    if (activeSectionId === sectionId) {
      setActiveSectionId('all');
    }
    setConfirmDeleteSectionId(null);
  };

  const handleAttachCurrentSnapshot = () => {
    if (!activeEntry) {
      handleCreatePage();
      return;
    }
    const snap = buildFormulaSnapshotText(
      language,
      totalWeightGrams,
      pureConcentrationPercent,
      componentsCount
    );
    updateEntry(activeEntry.id, { formulaSnapshotSummary: snap });
    onToast?.(
      tr(language, {
        ru: 'Срез текущей формулы добавлен на страницу',
        
        
        
        
      })
    );
  };

  const handleInsertTemplate = (templateBody: string) => {
    setTemplateMenuOpen(false);
    if (!activeEntry) {
      const resolvedSection = activeSectionId !== 'all' ? activeSectionId : 'trials';
      const newId = generateId('j');
      const newEntry: JournalEntry = {
        id: newId,
        date: todayIsoDate(),
        trialLabel: tr(language, {
          ru: `Проба №${project.journal.length + 1}`,
          
          
          
          
        }),
        verdict: 'promising',
        content: templateBody,
        sectionId: resolvedSection,
        formulaSnapshotSummary: buildFormulaSnapshotText(
          language,
          totalWeightGrams,
          pureConcentrationPercent,
          componentsCount
        ),
        updatedAt: todayIsoDate(),
      };
      onPatchProject({ journal: [newEntry, ...project.journal] });
      setSelectedEntryId(newId);
      return;
    }
    const nextContent = activeEntry.content.trim()
      ? `${activeEntry.content.trimEnd()}\n\n${templateBody}`
      : templateBody;
    updateEntry(activeEntry.id, { content: nextContent });
    window.requestAnimationFrame(() => {
      bodyTextareaRef.current?.focus();
    });
  };

  const handleAddTodoItem = () => {
    if (!activeEntry) {
      handleCreatePage();
      return;
    }
    const newTodo: JournalTodoItem = {
      id: generateId('td'),
      text: '',
      done: false,
    };
    const nextTodos = [...(activeEntry.todos || []), newTodo];
    updateEntry(activeEntry.id, { todos: nextTodos });
    window.requestAnimationFrame(() => {
      const el = document.getElementById(`onenote-todo-${newTodo.id}`);
      el?.focus();
    });
  };

  const handleUpdateTodo = (todoId: string, patch: Partial<JournalTodoItem>) => {
    if (!activeEntry) return;
    const nextTodos = (activeEntry.todos || []).map((td) =>
      td.id === todoId ? { ...td, ...patch } : td
    );
    updateEntry(activeEntry.id, { todos: nextTodos });
  };

  const handleDeleteTodo = (todoId: string) => {
    if (!activeEntry) return;
    const nextTodos = (activeEntry.todos || []).filter((td) => td.id !== todoId);
    updateEntry(activeEntry.id, { todos: nextTodos.length > 0 ? nextTodos : undefined });
  };

  const handleCopyPageText = async (entry: JournalEntry) => {
    const todosText =
      entry.todos && entry.todos.length > 0
        ? `\n\n${entry.todos.map((td) => `${td.done ? '[x]' : '[ ]'} ${td.text}`).join('\n')}`
        : '';
    const full = `${entry.trialLabel}\n${entry.date} · ${getJournalVerdictLabel(entry.verdict, language)}${
      entry.formulaSnapshotSummary ? `\n${entry.formulaSnapshotSummary}` : ''
    }\n\n${entry.content}${todosText}`;
    try {
      await navigator.clipboard.writeText(full);
      onToast?.(
        tr(language, {
          ru: 'Текст страницы скопирован',
          
          
          
          
        })
      );
    } catch {
      // Ignore clipboard permission denials cleanly
    }
  };

  const templates = useMemo(() => getPageTemplates(language), [language]);
  const activeSectionObj =
    activeSectionId === 'all' ? null : sectionById.get(activeSectionId) || null;
  const activeEntryDateParts = activeEntry
    ? parseDiaryDateParts(activeEntry.date || todayIsoDate(), language)
    : null;
  const activeEntrySection = activeEntry
    ? sectionById.get(resolveEntrySectionId(activeEntry)) || sections[0]
    : null;
  const activeWordCount = useMemo(() => {
    if (!activeEntry?.content.trim()) return 0;
    return activeEntry.content.trim().split(/\s+/).filter(Boolean).length;
  }, [activeEntry?.content]);

  const paperCanvasClass =
    paperStyle === 'ruled'
      ? 'onenote-paper-ruled'
      : paperStyle === 'grid'
        ? 'onenote-paper-grid'
        : '';

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      {/* Contextual OneNote-style WordRibbon Controls */}
      <RibbonToolbarPortal>
        {/* New Page & New Section */}
        <button
          type="button"
          onClick={() => handleCreatePage()}
          className="inline-flex items-center gap-1 rounded bg-[var(--theme-accent)] px-2.5 py-1 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          <span>
            {tr(language, {
              ru: 'Страница',
              
              
              
              
            })}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowSectionsPane(true);
            setAddingSection(true);
          }}
          className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
        >
          <FolderPlus className="h-3.5 w-3.5 text-[#7719AA]" />
          <span>
            {tr(language, {
              ru: 'Раздел',
              
              
              
              
            })}
          </span>
        </button>

        <span className="h-5 w-px bg-[#E1DFDD] mx-0.5 shrink-0" aria-hidden="true" />

        {/* Insert Controls: To-Do, Formula Snapshot, Template, Evolution Curve */}
        <button
          type="button"
          onClick={handleAddTodoItem}
          className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
          title={tr(language, {
            ru: 'Добавить флажок задачи на страницу',
            
            
            
            
          })}
        >
          <ListTodo className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
          <span>
            {tr(language, {
              ru: 'Задача',
              
              
              
              
            })}
          </span>
        </button>

        <button
          type="button"
          onClick={handleAttachCurrentSnapshot}
          className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
          title={tr(language, {
            ru: 'Зафиксировать текущие вес и концентрацию формулы',
            
            
            
            
          })}
        >
          <FlaskConical className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
          <span>
            {tr(language, {
              ru: 'Срез формулы',
              
              
              
              
            })}
          </span>
        </button>

        <div className="relative shrink-0" ref={templateMenuRef}>
          <button
            type="button"
            onClick={() => setTemplateMenuOpen((v) => !v)}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              templateMenuOpen
                ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                : 'border-[#D2D0CE] bg-white text-[#323130] hover:bg-[#F3F2F1]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>
              {tr(language, {
                ru: 'Шаблон',
                
                
                
                
              })}
            </span>
            <ChevronDown className="h-3 w-3 opacity-70" />
          </button>

          {templateMenuOpen && (
            <div className="absolute left-0 top-full z-40 mt-1 w-48 rounded-md border border-[#E1DFDD] bg-white py-1 shadow-lg">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleInsertTemplate(tpl.body)}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-[#252423] hover:bg-[#F3F2F1] transition-colors"
                >
                  <FileText className="h-3.5 w-3.5 text-[#605E5C] shrink-0" />
                  <span className="truncate">{tpl.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="h-5 w-px bg-[#E1DFDD] mx-0.5 shrink-0" aria-hidden="true" />

        {/* Navigation Pane Toggle & OneNote Paper Rule Style */}
        <button
          type="button"
          onClick={() => {
            const bothOpen = showSectionsPane && showPagesPane;
            setShowSectionsPane(!bothOpen);
            setShowPagesPane(!bothOpen);
          }}
          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            showSectionsPane || showPagesPane
              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
              : 'border-[#D2D0CE] bg-white text-[#323130] hover:bg-[#F3F2F1]'
          }`}
          title={tr(language, {
            ru: 'Показать или скрыть панели разделов и страниц',
            
            
            
            
          })}
        >
          <PanelLeft className="h-3.5 w-3.5" />
          <span>
            {tr(language, {
              ru: 'Панели',
              
              
              
              
            })}
          </span>
        </button>

        <div
          className="inline-flex items-center rounded border border-[#E1DFDD] bg-[#F7F7F5] p-0.5 shrink-0"
          role="group"
          aria-label={tr(language, {
            ru: 'Стиль листа',
            
            
            
            
          })}
        >
          {(
            [
              {
                id: 'blank',
                label: tr(language, { ru: 'Чистый',    }),
                icon: Square,
              },
              {
                id: 'ruled',
                label: tr(language, { ru: 'Линейка',    }),
                icon: AlignLeft,
              },
              {
                id: 'grid',
                label: tr(language, { ru: 'Клетка',    }),
                icon: Grid2x2,
              },
            ] as const
          ).map((styleOpt) => {
            const Icon = styleOpt.icon;
            const active = paperStyle === styleOpt.id;
            return (
              <button
                key={styleOpt.id}
                type="button"
                onClick={() => setPaperStyle(styleOpt.id)}
                title={styleOpt.label}
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-white text-[var(--theme-accent)] font-semibold shadow-2xs'
                    : 'text-[#575955] hover:text-[#181917]'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span className="hidden xl:inline">{styleOpt.label}</span>
              </button>
            );
          })}
        </div>

        <span className="h-5 w-px bg-[#E1DFDD] mx-0.5 shrink-0" aria-hidden="true" />

        {/* Verdict Filter + Search + Sort */}
        <UnifiedSelect
          value={verdictFilter}
          onChange={(e) => setVerdictFilter(e.target.value as 'all' | JournalVerdict)}
          aria-label={tr(language, {
            ru: 'Фильтр вердикта',
            
            
            
            
          })}
          className="rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] focus:border-[var(--theme-accent)] focus:outline-none max-w-[126px]"
        >
          <option value="all">
            {tr(language, { ru: 'Все вердикты',    })}
          </option>
          {(Object.keys(JOURNAL_VERDICT_LABELS) as JournalVerdict[]).map((v) => (
            <option key={v} value={v}>
              {getJournalVerdictLabel(v, language)}
            </option>
          ))}
        </UnifiedSelect>

        <div className="relative w-[148px] sm:w-[172px] shrink-0">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(language, {
              ru: 'Поиск страниц...',
              
              
              
              
            })}
            className="w-full rounded border border-[#D2D0CE] bg-white pl-7 pr-6 py-1 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={tr(language, {
                ru: 'Очистить поиск',
                
                
                
                
              })}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#787A74] hover:text-[#181917]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
          className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
          <span>
            {sortOrder === 'desc'
              ? tr(language, { ru: 'Новые',    })
              : tr(language, { ru: 'Старые',    })}
          </span>
        </button>
      </RibbonToolbarPortal>

      {/* Minimalist Microsoft OneNote 3-Pane Notebook Surface */}
      <div
        ref={notebookSurfaceRef}
        style={notebookHeight ? { height: notebookHeight } : undefined}
        className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-[#E1DFDD] bg-white"
      >
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* PANE 1: SECTIONS RAIL (Разделы) */}
          {showSectionsPane ? (
            <aside
              aria-label={tr(language, {
                ru: 'Разделы записной книжки',
                
                
                
                
              })}
              className="w-full md:w-[196px] min-h-0 shrink-0 bg-[#FAF9F8] border-b md:border-b-0 md:border-r border-[#EDEBE9] flex flex-col"
            >
              {/* Notebook Header */}
              <div className="px-3 py-2.5 border-b border-[#EDEBE9] flex items-center justify-between gap-1.5">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#6B6D68] truncate">
                    {tr(language, {
                      ru: 'Записная книжка',
                      
                      
                      
                      
                    })}
                  </div>
                  <div className="text-xs font-semibold text-[#181917] truncate">
                    {project.code}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="font-mono text-[11px] text-[#787A74] tabular-nums">
                    {effectiveJournal.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSectionsPane(false)}
                    title={tr(language, {
                      ru: 'Свернуть записную книжку',
                      
                      
                      
                      
                    })}
                    aria-label={tr(language, {
                      ru: 'Свернуть записную книжку',
                      
                      
                      
                      
                    })}
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Section List */}
              <nav className="flex-1 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto p-1.5 flex md:flex-col gap-0.5 no-scrollbar">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSectionId('all');
                    setConfirmDeleteSectionId(null);
                  }}
                  className={`flex items-center justify-between gap-2 rounded px-2.5 py-2 text-xs transition-colors whitespace-nowrap shrink-0 md:w-full ${
                    activeSectionId === 'all'
                      ? 'bg-[#EDEBE9] text-[#181917] font-semibold'
                      : 'text-[#4B4D48] hover:bg-[#F3F2F1] hover:text-[#181917]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Layers className="h-3.5 w-3.5 text-[#605E5C] shrink-0" />
                    <span className="truncate">
                      {tr(language, {
                        ru: 'Все страницы',
                        
                        
                        
                        
                      })}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] text-[#787A74] tabular-nums">
                    {effectiveJournal.length}
                  </span>
                </button>

                <div className="hidden md:block my-1 h-px bg-[#EDEBE9] mx-1.5" aria-hidden="true" />

                {sections.map((section) => {
                  const isActive = activeSectionId === section.id;
                  const count = sectionCounts.get(section.id) || 0;
                  const isCustom = !DEFAULT_SECTION_IDS.includes(
                    section.id as (typeof DEFAULT_SECTION_IDS)[number]
                  );
                  const isConfirmingDel = confirmDeleteSectionId === section.id;

                  return (
                    <div
                      key={section.id}
                      className={`group flex items-center justify-between gap-1 rounded transition-colors shrink-0 md:w-full ${
                        isActive
                          ? 'bg-[#EDEBE9] text-[#181917] font-semibold'
                          : 'text-[#4B4D48] hover:bg-[#F3F2F1] hover:text-[#181917]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSectionId(section.id);
                          setConfirmDeleteSectionId(null);
                        }}
                        className="flex flex-1 items-center gap-2 px-2.5 py-2 text-left text-xs min-w-0 whitespace-nowrap"
                      >
                        <Bookmark
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: section.color, fill: isActive ? section.color : 'none' }}
                        />
                        <span className="truncate">{section.name}</span>
                      </button>

                      <div className="flex items-center gap-1 pr-2 shrink-0">
                        {isCustom && isConfirmingDel ? (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomSection(section.id)}
                              className="rounded px-1 py-0.5 text-[10px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                              title={tr(language, {
                                ru: 'Подтвердить удаление раздела',
                                
                                
                                
                                
                              })}
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSectionId(null)}
                              className="rounded p-0.5 text-[#787A74] hover:text-[#181917]"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="font-mono text-[11px] text-[#787A74] tabular-nums">
                              {count}
                            </span>
                            {isCustom && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeleteSectionId(section.id);
                                }}
                                aria-label={tr(language, {
                                  ru: `Удалить раздел ${section.name}`,
                                  
                                  
                                  
                                  
                                })}
                                className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded p-0.5 text-[#787A74] hover:text-[#B91C1C] transition-opacity"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </nav>

              {/* Inline Add Section Form / Footer Button */}
              <div className="border-t border-[#EDEBE9] p-2">
                {addingSection ? (
                  <form onSubmit={handleAddCustomSection} className="space-y-2">
                    <input
                      ref={newSectionInputRef}
                      type="text"
                      value={newSectionName}
                      onChange={(e) => setNewSectionName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setAddingSection(false);
                          setNewSectionName('');
                        }
                      }}
                      placeholder={tr(language, {
                        ru: 'Название раздела...',
                        
                        
                        
                        
                      })}
                      className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                    />
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1">
                        {SECTION_COLOR_PALETTE.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setNewSectionColor(hex)}
                            aria-label={hex}
                            className={`h-3.5 w-3.5 rounded-sm transition-transform ${
                              newSectionColor === hex ? 'scale-110 ring-1 ring-offset-1 ring-[#181917]' : 'opacity-70 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setAddingSection(false);
                            setNewSectionName('');
                          }}
                          className="rounded p-1 text-[#787A74] hover:text-[#181917]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="submit"
                          disabled={!newSectionName.trim()}
                          className="rounded bg-[var(--theme-accent)] p-1 text-white disabled:opacity-40"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAddingSection(true)}
                    className="flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium text-[#575955] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {tr(language, {
                        ru: 'Добавить раздел',
                        
                        
                        
                        
                      })}
                    </span>
                  </button>
                )}
              </div>
            </aside>
          ) : (
            <aside
              aria-label={tr(language, {
                ru: 'Записная книжка (свёрнута)',
                
                
                
                
              })}
              className="w-full md:w-10 shrink-0 bg-[#FAF9F8] border-b md:border-b-0 md:border-r border-[#EDEBE9] flex md:flex-col items-center justify-between md:justify-start px-2.5 py-1.5 md:px-0 md:py-2.5 gap-1.5"
            >
              <div className="flex md:flex-col items-center gap-2 md:gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowSectionsPane(true)}
                  title={tr(language, {
                    ru: 'Развернуть записную книжку',
                    
                    
                    
                    
                  })}
                  aria-label={tr(language, {
                    ru: 'Развернуть записную книжку',
                    
                    
                    
                    
                  })}
                  className="inline-flex h-7 w-7 items-center justify-center rounded text-[#575955] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors shrink-0"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <span className="md:hidden text-xs font-medium text-[#575955] truncate">
                  {tr(language, {
                    ru: 'Записная книжка',
                    
                    
                    
                    
                  })}{' '}
                  · {project.code}
                </span>
              </div>

              <div className="hidden md:flex flex-col items-center gap-1 pt-1.5 border-t border-[#EDEBE9] w-full px-1">
                <button
                  type="button"
                  onClick={() => setActiveSectionId('all')}
                  title={`${tr(language, {
                    ru: 'Все страницы',
                    
                    
                    
                    
                  })} (${effectiveJournal.length})`}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded transition-colors ${
                    activeSectionId === 'all'
                      ? 'bg-[#EDEBE9] text-[#181917]'
                      : 'text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                </button>
                {sections.map((section) => {
                  const isActive = activeSectionId === section.id;
                  const count = sectionCounts.get(section.id) || 0;
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => setActiveSectionId(section.id)}
                      title={`${section.name} (${count})`}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded transition-colors ${
                        isActive ? 'bg-[#EDEBE9]' : 'hover:bg-[#F3F2F1]'
                      }`}
                    >
                      <Bookmark
                        className="h-3.5 w-3.5"
                        style={{ color: section.color, fill: isActive ? section.color : 'none' }}
                      />
                    </button>
                  );
                })}
              </div>

              <span className="md:hidden font-mono text-[11px] text-[#787A74] tabular-nums">
                {effectiveJournal.length}
              </span>
            </aside>
          )}

          {/* PANE 2: PAGES COLUMN (Страницы) */}
          {showPagesPane ? (
            <aside
              aria-label={tr(language, {
                ru: 'Список страниц',
                
                
                
                
              })}
              className="w-full md:w-[238px] min-h-0 shrink-0 bg-[#FAF9F8] md:bg-[#FDFCFB] dark:md:bg-[#222220] border-b md:border-b-0 md:border-r border-[#EDEBE9] flex flex-col"
            >
              {/* Pages Column Header */}
              <div className="px-3 py-2.5 border-b border-[#EDEBE9] flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  {activeSectionObj && (
                    <Bookmark
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: activeSectionObj.color, fill: activeSectionObj.color }}
                    />
                  )}
                  <span className="text-xs font-semibold text-[#181917] truncate">
                    {activeSectionObj
                      ? activeSectionObj.name
                      : tr(language, {
                          ru: 'Все страницы',
                          
                          
                          
                          
                        })}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="font-mono text-[11px] text-[#787A74] tabular-nums">
                    {filteredEntries.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPagesPane(false)}
                    title={tr(language, {
                      ru: 'Свернуть список страниц',
                      
                      
                      
                      
                    })}
                    aria-label={tr(language, {
                      ru: 'Свернуть список страниц',
                      
                      
                      
                      
                    })}
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Grouping Switcher (Date / Tags / Flat) + Collapse All */}
              {filteredEntries.length > 0 && (
                <div className="px-2.5 py-1.5 border-b border-[#EDEBE9] bg-[#FAF9F8] flex items-center justify-between gap-1.5">
                  <div className="inline-flex items-center rounded border border-[#E1DFDD] bg-white p-0.5 text-[10.5px] font-medium">
                    {(
                      [
                        {
                          id: 'date',
                          label: tr(language, {
                            ru: 'Даты',
                            
                            
                            
                            
                          }),
                        },
                        {
                          id: 'tag',
                          label: tr(language, {
                            ru: 'Теги',
                            
                            
                            
                            
                          }),
                        },
                        {
                          id: 'none',
                          label: tr(language, {
                            ru: 'Список',
                            
                            
                            
                            
                          }),
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPagesGroupBy(opt.id)}
                        className={`rounded px-1.5 py-0.5 transition-colors whitespace-nowrap ${
                          pagesGroupBy === opt.id
                            ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                            : 'text-[#6B6D68] hover:text-[#181917]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {pagesGroupBy !== 'none' && groupedPages.length > 0 && (
                    <button
                      type="button"
                      onClick={handleToggleAllPageGroups}
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors whitespace-nowrap"
                      title={
                        areAllGroupsCollapsed
                          ? tr(language, {
                              ru: 'Развернуть все группы',
                              
                              
                              
                              
                            })
                          : tr(language, {
                              ru: 'Свернуть все группы',
                              
                              
                              
                              
                            })
                      }
                    >
                      {areAllGroupsCollapsed ? (
                        <ChevronsUpDown className="h-3 w-3" />
                      ) : (
                        <ChevronsDownUp className="h-3 w-3" />
                      )}
                      <span>
                        {areAllGroupsCollapsed
                          ? tr(language, {
                              ru: 'Разверн.',
                              
                              
                              
                              
                            })
                          : tr(language, {
                              ru: 'Сверн.',
                              
                              
                              
                              
                            })}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* Pages Scroll List */}
              <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#EDEBE9]">
                {filteredEntries.length === 0 ? (
                  <div className="px-4 py-10 text-center space-y-2">
                    <p className="text-xs text-[#6B6D68]">
                      {effectiveJournal.length === 0
                        ? tr(language, {
                            ru: 'В записной книжке пока нет страниц',
                            
                            
                            
                            
                          })
                        : tr(language, {
                            ru: 'Нет страниц по текущему фильтру',
                            
                            
                            
                            
                          })}
                    </p>
                    {(searchQuery || verdictFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setVerdictFilter('all');
                        }}
                        className="text-xs font-medium text-[var(--theme-accent)] hover:underline"
                      >
                        {tr(language, {
                          ru: 'Сбросить фильтр',
                          
                          
                          
                          
                        })}
                      </button>
                    )}
                  </div>
                ) : (() => {
                  const renderEntryButton = (entry: JournalEntry, keySuffix = '') => {
                    const isSelected = activeEntry?.id === entry.id;
                    const parts = parseDiaryDateParts(entry.date, language);
                    const previewLine = entry.content.trim().split('\n')[0] || '';
                    const entrySec = sectionById.get(resolveEntrySectionId(entry));
                    const openTodos = (entry.todos || []).filter((td) => !td.done).length;
                    const entryTags = (entry.tags || []).filter(Boolean);

                    return (
                      <button
                        key={`${entry.id}${keySuffix}`}
                        type="button"
                        onClick={() => {
                          setSelectedEntryId(entry.id);
                          setConfirmDeleteEntryId(null);
                        }}
                        className={`group w-full px-3.5 py-2.5 text-left transition-colors ${
                          isSelected
                            ? 'bg-[var(--theme-accent-soft)]'
                            : 'hover:bg-[#F3F2F1]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`text-xs leading-snug truncate ${
                              isSelected
                                ? 'font-semibold text-[var(--theme-accent)]'
                                : 'font-medium text-[#181917]'
                            }`}
                          >
                            {entry.trialLabel.trim() ||
                              tr(language, {
                                ru: 'Без названия',
                                
                                
                                
                                
                              })}
                          </span>
                          <div className="flex items-center gap-1 shrink-0 pt-0.5">
                            {entry.pinned && (
                              <Pin className="h-3 w-3 text-[var(--theme-accent)]" />
                            )}
                            {entry.scentEvolution && entry.scentEvolution.length > 0 && (
                              <Activity className="h-3 w-3 text-[#6B6D68]" />
                            )}
                          </div>
                        </div>

                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#6B6D68] tabular-nums truncate">
                          <span>
                            {parts.dayNumber} {parts.monthShort}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={getVerdictColorClass(entry.verdict)}>
                            {getJournalVerdictLabel(entry.verdict, language)}
                          </span>
                          {activeSectionId === 'all' && entrySec && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{entrySec.name}</span>
                            </>
                          )}
                          {openTodos > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{openTodos} ☐</span>
                            </>
                          )}
                        </div>

                        {entryTags.length > 0 && (
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            {entryTags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="rounded bg-[#EDEBE9] px-1.5 py-0.2 text-[10px] font-medium text-[#4B4D48]"
                              >
                                #{tag}
                              </span>
                            ))}
                            {entryTags.length > 3 && (
                              <span className="text-[10px] text-[#787A74]">
                                +{entryTags.length - 3}
                              </span>
                            )}
                          </div>
                        )}

                        {previewLine && (
                          <p className="mt-1 text-[11px] text-[#787A74] line-clamp-1">
                            {previewLine}
                          </p>
                        )}
                      </button>
                    );
                  };

                  if (pagesGroupBy === 'none') {
                    return filteredEntries.map((entry) => renderEntryButton(entry));
                  }

                  return groupedPages.map((group) => {
                    const isCollapsed = Boolean(collapsedPageGroups[group.key]);
                    const hasSelectedInside = group.entries.some((e) => e.id === activeEntry?.id);
                    return (
                      <div key={group.key} className="divide-y divide-[#EDEBE9]">
                        <button
                          type="button"
                          onClick={() => togglePageGroup(group.key)}
                          aria-expanded={!isCollapsed}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 text-left text-[11px] font-semibold transition-colors select-none ${
                            isCollapsed && hasSelectedInside
                              ? 'bg-[var(--theme-accent-soft)]/60 text-[var(--theme-accent)]'
                              : 'bg-[#F5F4F2] text-[#4B4D48] hover:bg-[#EDEBE9] hover:text-[#181917]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                            {isCollapsed ? (
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#6B6D68]" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B6D68]" />
                            )}
                            <span className="truncate">{group.label}</span>
                          </span>
                          <span className="font-mono text-[10.5px] text-[#787A74] tabular-nums shrink-0">
                            {group.entries.length}
                          </span>
                        </button>
                        {!isCollapsed &&
                          group.entries.map((entry) =>
                            renderEntryButton(entry, `-${group.key}`)
                          )}
                      </div>
                    );
                  });
                })()}
              </div>

              {/* Classic OneNote "+ Add Page" Footer */}
              <div className="border-t border-[#EDEBE9] p-2">
                <button
                  type="button"
                  onClick={() => handleCreatePage()}
                  className="flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] transition-colors whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {tr(language, {
                      ru: 'Добавить страницу',
                      
                      
                      
                      
                    })}
                  </span>
                </button>
              </div>
            </aside>
          ) : (
            <aside
              aria-label={tr(language, {
                ru: 'Список страниц (свёрнут)',
                
                
                
                
              })}
              className="w-full md:w-9 shrink-0 bg-[#FAF9F8] md:bg-[#FDFCFB] dark:md:bg-[#222220] border-b md:border-b-0 md:border-r border-[#EDEBE9] flex md:flex-col items-center justify-between md:justify-start px-2.5 py-1.5 md:px-0 md:py-2.5 gap-2"
            >
              <div className="flex md:flex-col items-center gap-2 md:gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowPagesPane(true)}
                  title={tr(language, {
                    ru: 'Развернуть список страниц',
                    
                    
                    
                    
                  })}
                  aria-label={tr(language, {
                    ru: 'Развернуть список страниц',
                    
                    
                    
                    
                  })}
                  className="inline-flex h-7 w-7 items-center justify-center rounded text-[#575955] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors shrink-0"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <span className="md:hidden text-xs font-medium text-[#575955] truncate">
                  {activeSectionObj
                    ? activeSectionObj.name
                    : tr(language, {
                        ru: 'Все страницы',
                        
                        
                        
                        
                      })}
                </span>
              </div>

              <div className="hidden md:flex flex-col items-center gap-1.5 pt-1.5 border-t border-[#EDEBE9] w-full px-1">
                <button
                  type="button"
                  onClick={() => setShowPagesPane(true)}
                  title={`${
                    activeSectionObj
                      ? activeSectionObj.name
                      : tr(language, {
                          ru: 'Все страницы',
                          
                          
                          
                          
                        })
                  } (${filteredEntries.length})`}
                  className="inline-flex flex-col items-center justify-center gap-0.5 rounded px-1 py-1.5 text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span className="font-mono text-[10px] tabular-nums">
                    {filteredEntries.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCreatePage()}
                  title={tr(language, {
                    ru: 'Добавить страницу',
                    
                    
                    
                    
                  })}
                  aria-label={tr(language, {
                    ru: 'Добавить страницу',
                    
                    
                    
                    
                  })}
                  className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex md:hidden items-center gap-2 shrink-0">
                <span className="font-mono text-[11px] text-[#787A74] tabular-nums">
                  {filteredEntries.length}
                </span>
                <button
                  type="button"
                  onClick={() => handleCreatePage()}
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] transition-colors"
                  aria-label={tr(language, {
                    ru: 'Добавить страницу',
                    
                    
                    
                    
                  })}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </aside>
          )}

          {/* PANE 3: OPEN ONENOTE PAGE SHEET */}
          <main className={`flex-1 min-w-0 min-h-0 bg-white flex flex-col ${paperCanvasClass}`}>
            {!activeEntry ? (
              <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="max-w-sm space-y-3">
                  <h3 className="text-lg font-semibold text-[#181917]">
                    {tr(language, {
                      ru: 'Чистый лист записной книжки',
                      
                      
                      
                      
                    })}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#6B6D68]">
                    {tr(language, {
                      ru: 'Создайте страницу для фиксации проб на блоттере и коже, задач по доработке формулы и кривой раскрытия аромата.',
                      
                      
                      
                      
                    })}
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => handleCreatePage()}
                      className="inline-flex items-center gap-1.5 rounded bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] transition-colors"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" />
                      <span>
                        {tr(language, {
                          ru: 'Создать первую страницу',
                          
                          
                          
                          
                        })}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto flex flex-col px-6 py-5 sm:px-10 sm:py-7">
                {/* Quiet Page Utility Bar (Breadcrumb + Page Actions) */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 text-xs text-[#6B6D68]">
                  <div className="flex items-center gap-1.5 min-w-0 tabular-nums">
                    {activeEntrySection && (
                      <Bookmark
                        className="h-3.5 w-3.5 shrink-0"
                        style={{
                          color: activeEntrySection.color,
                          fill: activeEntrySection.color,
                        }}
                      />
                    )}
                    <UnifiedSelect
                      value={resolveEntrySectionId(activeEntry)}
                      onChange={(e) => {
                        const nextSecId = e.target.value;
                        updateEntry(activeEntry.id, { sectionId: nextSecId });
                        if (activeSectionId !== 'all') {
                          setActiveSectionId(nextSecId);
                        }
                      }}
                      aria-label={tr(language, {
                        ru: 'Раздел страницы',
                        
                        
                        
                        
                      })}
                      className="bg-transparent text-xs font-medium text-[#575955] hover:text-[#181917] focus:outline-none cursor-pointer max-w-[160px]"
                    >
                      {sections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.name}
                        </option>
                      ))}
                    </UnifiedSelect>
                    <span aria-hidden="true" className="text-[#C8C8C2]">
                      /
                    </span>
                    <span className="font-mono text-[11px] text-[#787A74]">
                      №{entryNumberById.get(activeEntry.id) ?? 1}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateEntry(activeEntry.id, { pinned: !activeEntry.pinned })
                      }
                      title={
                        activeEntry.pinned
                          ? tr(language, {
                              ru: 'Открепить страницу',
                              
                              
                              
                              
                            })
                          : tr(language, {
                              ru: 'Закрепить страницу сверху',
                              
                              
                              
                              
                            })
                      }
                      className={`rounded p-1.5 transition-colors ${
                        activeEntry.pinned
                          ? 'text-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                          : 'text-[#787A74] hover:bg-[#F3F2F1] hover:text-[#181917]'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDuplicateEntry(activeEntry)}
                      title={tr(language, {
                        ru: 'Дублировать страницу',
                        
                        
                        
                        
                      })}
                      className="rounded p-1.5 text-[#787A74] hover:bg-[#F3F2F1] hover:text-[#181917] transition-colors"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyPageText(activeEntry)}
                      title={tr(language, {
                        ru: 'Скопировать текст страницы',
                        
                        
                        
                        
                      })}
                      className="rounded p-1.5 text-[#787A74] hover:bg-[#F3F2F1] hover:text-[#181917] transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>

                    {confirmDeleteEntryId === activeEntry.id ? (
                      <div className="inline-flex items-center gap-1 pl-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(activeEntry.id)}
                          className="rounded bg-[#B91C1C] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#991B1B] whitespace-nowrap"
                        >
                          {tr(language, {
                            ru: 'Удалить',
                            
                            
                            
                            
                          })}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEntryId(null)}
                          className="rounded border border-[#D2D0CE] bg-white px-1.5 py-1 text-[11px] text-[#575955] hover:bg-[#F3F2F1]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteEntryId(activeEntry.id)}
                        title={tr(language, {
                          ru: 'Удалить страницу',
                          
                          
                          
                          
                        })}
                        className="rounded p-1.5 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Iconic OneNote Page Title + Underlined Rule + Metadata Subline */}
                <header className="max-w-[74ch] space-y-2 pb-5">
                  <input
                    ref={titleInputRef}
                    type="text"
                    data-studio-undo="true"
                    value={activeEntry.trialLabel}
                    onChange={(e) =>
                      updateEntry(activeEntry.id, { trialLabel: e.target.value })
                    }
                    placeholder={tr(language, {
                      ru: 'Заголовок страницы',
                      
                      
                      
                      
                    })}
                    className="w-full border-b border-[#E1DFDD] bg-transparent pb-2 text-2xl sm:text-[26px] font-semibold tracking-tight text-[#181917] placeholder:text-[#8B8D87] focus:border-[var(--theme-accent)] focus:outline-none"
                  />

                  {/* Clean unboxed OneNote Date, Verdict & Snapshot line */}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6B6D68] tabular-nums">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer hover:text-[#181917] transition-colors">
                      <span className="capitalize">
                        {activeEntryDateParts?.fullFormatted}
                        {activeEntryDateParts?.weekdayLong
                          ? `, ${activeEntryDateParts.weekdayLong}`
                          : ''}
                      </span>
                      <input
                        type="date"
                        value={activeEntry.date}
                        onChange={(e) =>
                          updateEntry(activeEntry.id, {
                            date: e.target.value || todayIsoDate(),
                          })
                        }
                        aria-label={tr(language, {
                          ru: 'Дата страницы',
                          
                          
                          
                          
                        })}
                        className="w-[18px] opacity-60 hover:opacity-100 bg-transparent text-xs cursor-pointer focus:outline-none"
                      />
                    </label>

                    <span aria-hidden="true">·</span>

                    <UnifiedSelect
                      value={activeEntry.verdict}
                      onChange={(e) =>
                        updateEntry(activeEntry.id, {
                          verdict: e.target.value as JournalVerdict,
                        })
                      }
                      aria-label={tr(language, {
                        ru: 'Вердикт пробы',
                        
                        
                        
                        
                      })}
                      className={`bg-transparent text-xs font-medium focus:outline-none cursor-pointer ${getVerdictColorClass(
                        activeEntry.verdict
                      )}`}
                    >
                      {(Object.keys(JOURNAL_VERDICT_LABELS) as JournalVerdict[]).map((v) => (
                        <option key={v} value={v} className="text-[#181917]">
                          {getJournalVerdictLabel(v, language)}
                        </option>
                      ))}
                    </UnifiedSelect>

                    {activeEntry.formulaSnapshotSummary && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#575955]">
                          <span>{activeEntry.formulaSnapshotSummary}</span>
                          <button
                            type="button"
                            onClick={handleAttachCurrentSnapshot}
                            title={tr(language, {
                              ru: 'Обновить срез по текущей формуле',
                              
                              
                              
                              
                            })}
                            className="rounded p-0.5 text-[#787A74] hover:text-[var(--theme-accent)]"
                          >
                            <RefreshCw className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateEntry(activeEntry.id, { formulaSnapshotSummary: undefined })
                            }
                            title={tr(language, {
                              ru: 'Убрать срез формулы',
                              
                              
                              
                              
                            })}
                            className="rounded p-0.5 text-[#787A74] hover:text-[#B91C1C]"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      </>
                    )}
                  </div>

                  {/* Inline Page Tags */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <Tag className="h-3 w-3 text-[#787A74] shrink-0" />
                    {(activeEntry.tags || []).map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded border border-[#E1DFDD] bg-[#FAF9F8] px-1.5 py-0.2 text-[11px] font-medium text-[#3F413D]"
                      >
                        <span>#{tag}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateEntry(activeEntry.id, {
                              tags: (activeEntry.tags || []).filter((t) => t !== tag),
                            })
                          }
                          className="text-[#787A74] hover:text-[#B91C1C]"
                          aria-label={tr(language, {
                            ru: `Удалить тег ${tag}`,
                            
                            
                            
                            
                          })}
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))}

                    {addingPageTag ? (
                      <div className="inline-flex flex-wrap items-center gap-1">
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const clean = pageTagDraft.trim().replace(/^#+/, '');
                            if (!clean) {
                              setAddingPageTag(false);
                              return;
                            }
                            const current = activeEntry.tags || [];
                            if (!current.includes(clean)) {
                              updateEntry(activeEntry.id, { tags: [...current, clean] });
                            }
                            setPageTagDraft('');
                            setAddingPageTag(false);
                          }}
                          className="inline-flex items-center gap-1"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={pageTagDraft}
                            onChange={(e) => setPageTagDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setAddingPageTag(false);
                                setPageTagDraft('');
                              }
                            }}
                            placeholder={tr(language, {
                              ru: 'Тег...',
                              
                              
                              
                              
                            })}
                            className="w-24 rounded border border-[var(--theme-accent)] bg-white px-1.5 py-0.5 text-[11px] text-[#181917] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="rounded bg-[var(--theme-accent)] p-0.5 text-white"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAddingPageTag(false);
                              setPageTagDraft('');
                            }}
                            className="rounded p-0.5 text-[#787A74] hover:text-[#181917]"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </form>
                        {suggestedJournalTags
                          .filter((s) => !(activeEntry.tags || []).includes(s))
                          .slice(0, 5)
                          .map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => {
                                const current = activeEntry.tags || [];
                                if (!current.includes(sug)) {
                                  updateEntry(activeEntry.id, { tags: [...current, sug] });
                                }
                              }}
                              className="rounded border border-[#E1DFDD] bg-white px-1.5 py-0.2 text-[10.5px] text-[#6B6D68] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
                            >
                              +#{sug}
                            </button>
                          ))}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAddingPageTag(true)}
                        className="inline-flex items-center gap-0.5 rounded border border-dashed border-[#D2D0CE] px-1.5 py-0.2 text-[10.5px] text-[#6B6D68] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors"
                      >
                        <Plus className="h-2.5 w-2.5" />
                        <span>
                          {tr(language, {
                            ru: 'Тег',
                            
                            
                            
                            
                          })}
                        </span>
                      </button>
                    )}
                  </div>

                  {activeEntry.id === revisionHistoryEntryId && (project.revisions || []).length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 text-[11px] text-[#6B6D68]">
                      <span className="inline-flex items-center gap-1.5">
                        <History className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                        <span>
                          {tr(language, {
                            ru: `Синхронизировано с «Историей правок» (${(project.revisions || []).length} верс.)`,
                            
                            
                            
                            
                          })}
                        </span>
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={handleResyncRevisionHistory}
                          className="inline-flex items-center gap-1 font-medium text-[#575955] hover:text-[var(--theme-accent)] transition-colors"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>
                            {tr(language, {
                              ru: 'Обновить из версий',
                              
                              
                              
                              
                            })}
                          </span>
                        </button>
                        {onOpenHistoryPane && (
                          <button
                            type="button"
                            onClick={onOpenHistoryPane}
                            className="inline-flex items-center gap-1 font-medium text-[var(--theme-accent)] hover:underline"
                          >
                            <History className="h-3 w-3" />
                            <span>
                              {tr(language, {
                                ru: 'Открыть «Историю правок»',
                                
                                
                                
                                
                              })}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </header>

                {/* Interactive OneNote To-Do Checkboxes (shown only when present) */}
                {activeEntry.todos && activeEntry.todos.length > 0 && (
                  <div className="max-w-[74ch] pb-4 space-y-1.5">
                    {activeEntry.todos.map((todo) => (
                      <div key={todo.id} className="group flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateTodo(todo.id, { done: !todo.done })}
                          aria-label={todo.done ? 'Mark incomplete' : 'Mark complete'}
                          className={`shrink-0 transition-colors ${
                            todo.done
                              ? 'text-[var(--theme-accent)]'
                              : 'text-[#787A74] hover:text-[var(--theme-accent)]'
                          }`}
                        >
                          {todo.done ? (
                            <CheckSquare className="h-4 w-4" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                        <input
                          id={`onenote-todo-${todo.id}`}
                          type="text"
                          data-studio-undo="true"
                          value={todo.text}
                          onChange={(e) => handleUpdateTodo(todo.id, { text: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddTodoItem();
                            } else if (e.key === 'Backspace' && !todo.text) {
                              e.preventDefault();
                              handleDeleteTodo(todo.id);
                            }
                          }}
                          placeholder={tr(language, {
                            ru: 'Задача по доработке...',
                            
                            
                            
                            
                          })}
                          className={`flex-1 bg-transparent text-sm focus:outline-none ${
                            todo.done
                              ? 'line-through text-[#8B8D87]'
                              : 'text-[#181917] placeholder:text-[#8B8D87]'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteTodo(todo.id)}
                          aria-label={tr(language, {
                            ru: 'Удалить задачу',
                            
                            
                            
                            
                          })}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded p-0.5 text-[#787A74] hover:text-[#B91C1C] transition-opacity"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={handleAddTodoItem}
                      className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-medium text-[#787A74] hover:text-[var(--theme-accent)] transition-colors"
                    >
                      <Plus className="h-3 w-3" />
                      <span>
                        {tr(language, {
                          ru: 'Ещё задача',
                          
                          
                          
                          
                        })}
                      </span>
                    </button>
                  </div>
                )}

                {/* Freeform OneNote Body Canvas */}
                <div className="flex-1 max-w-[74ch]">
                  <textarea
                    ref={bodyTextareaRef}
                    data-studio-undo="true"
                    value={activeEntry.content}
                    onChange={(e) =>
                      updateEntry(activeEntry.id, { content: e.target.value })
                    }
                    placeholder={tr(language, {
                      ru: 'Начните печатать наблюдения по пробе, впечатления на блоттере и коже, идеи по балансу аккорда...',
                      
                      
                      
                      
                    })}
                    className="w-full min-h-[320px] resize-none bg-transparent text-[15px] leading-[30px] text-[#252423] placeholder:text-[#8B8D87] focus:outline-none"
                  />
                </div>

                {/* Page Footer: Scent Evolution Preview & Quiet Word Count */}
                <footer className="mt-6 max-w-[74ch] border-t border-[#EDEBE9] pt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#787A74] tabular-nums">
                    <div className="flex items-center gap-3">
                      {(!activeEntry.todos || activeEntry.todos.length === 0) && (
                        <button
                          type="button"
                          onClick={handleAddTodoItem}
                          className="inline-flex items-center gap-1 text-[#6B6D68] hover:text-[var(--theme-accent)] transition-colors"
                        >
                          <ListTodo className="h-3 w-3" />
                          <span>
                            {tr(language, {
                              ru: 'Добавить чек-лист',
                              
                              
                              
                              
                            })}
                          </span>
                        </button>
                      )}
                    </div>

                    <span>
                      {tr(language, {
                        ru: `Слов: ${activeWordCount}`,
                        
                        
                        
                        
                      })}
                    </span>
                  </div>
                </footer>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
