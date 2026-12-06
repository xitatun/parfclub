import {
  ArrowUpDown,
  BookOpen,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Folder,
  FolderPlus,
  Home,
  Layers,
  ListChecks,
  PanelLeft,
  Pencil,
  Plus,
  Search,
  Star,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { UnifiedSelect } from '../../components/UnifiedSelect';
import type { DiaryStore } from '../hooks/useDiaryStore';
import type { DiarySection, DiaryTask, DiaryTaskList, DiaryTaskStep } from '../types';
import { createDiaryId, DIARY_SECTION_COLORS } from '../utils/diaryStorage';
import { DiaryRibbonPortal } from './DiaryRibbonPortal';

interface DiaryTasksViewProps {
  store: DiaryStore;
  onOpenEntry: (entryId: string) => void;
}

type SmartListId = 'my-day' | 'important' | 'planned' | 'entries' | 'tasks' | 'all';
type SortMode = 'default' | 'important' | 'dueDate' | 'alpha';
type GroupMode = 'none' | 'section' | 'project' | 'dueDate';

const DIARY_TASKS_GROUP_MODE_KEY = 'atelier_diary_tasks_group_v1';

function loadTasksGroupMode(): GroupMode {
  try {
    const raw = localStorage.getItem(DIARY_TASKS_GROUP_MODE_KEY);
    if (raw === 'none' || raw === 'section' || raw === 'project' || raw === 'dueDate') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'none';
}

interface UnifiedTaskItem {
  key: string;
  source: 'quick' | 'entry';
  task: DiaryTask;
  entryId?: string;
  entryTitle?: string;
  sectionId?: string;
  sectionName?: string;
  sectionColor?: string;
}

interface TaskGroup {
  key: string;
  label: string;
  subtitle?: string;
  kind: 'section' | 'list' | 'entry' | 'general' | 'due';
  color?: string;
  entryId?: string;
  listId?: string;
  items: UnifiedTaskItem[];
}

function getLocalIsoDate(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDateLocal(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day);
}

function formatTodaySubtitle(): string {
  const label = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatDueLabel(iso: string, todayIso: string, tomorrowIso: string): {
  label: string;
  overdue: boolean;
  isToday: boolean;
} {
  if (iso === todayIso) return { label: 'Сегодня', overdue: false, isToday: true };
  if (iso === tomorrowIso) return { label: 'Завтра', overdue: false, isToday: false };
  const parsed = parseIsoDateLocal(iso);
  if (!parsed) return { label: iso, overdue: false, isToday: false };
  const label = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
  }).format(parsed);
  return { label, overdue: iso < todayIso, isToday: false };
}

function formatCreatedDate(timestamp: number): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(timestamp));
}

export function DiaryTasksView({ store, onOpenEntry }: DiaryTasksViewProps) {
  const todayIso = getLocalIsoDate(0);
  const tomorrowIso = getLocalIsoDate(1);
  const nextWeekIso = getLocalIsoDate(7);

  const [activeView, setActiveView] = useState<string>('my-day');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showCompleted, setShowCompleted] = useState(true);
  const [completedExpanded, setCompletedExpanded] = useState(true);
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [groupMode, setGroupMode] = useState<GroupMode>(loadTasksGroupMode);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(DIARY_TASKS_GROUP_MODE_KEY, groupMode);
    } catch {
      // ignore storage failure
    }
  }, [groupMode]);

  // Add task bar state
  const [draftText, setDraftText] = useState('');
  const [draftMyDayOverride, setDraftMyDayOverride] = useState<boolean | null>(null);
  const [draftImportantOverride, setDraftImportantOverride] = useState<boolean | null>(null);
  const [draftDueOverride, setDraftDueOverride] = useState<string | null>(null);
  const [draftTargetEntryId, setDraftTargetEntryId] = useState<string>('');

  // Custom list management
  const [addingList, setAddingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListColor, setNewListColor] = useState(DIARY_SECTION_COLORS[0]);
  const [renamingListId, setRenamingListId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteListId, setConfirmDeleteListId] = useState<string | null>(null);

  // Inspector state
  const [newStepText, setNewStepText] = useState('');
  const [confirmDeleteTaskKey, setConfirmDeleteTaskKey] = useState<string | null>(null);

  const addListInputRef = useRef<HTMLInputElement>(null);
  const taskInputRef = useRef<HTMLInputElement>(null);

  const taskLists: DiaryTaskList[] = store.workspace.taskLists ?? [];

  const listById = useMemo(() => {
    const map = new Map<string, DiaryTaskList>();
    for (const list of taskLists) map.set(list.id, list);
    return map;
  }, [taskLists]);

  const sectionById = useMemo(() => {
    const map = new Map<string, DiarySection>();
    for (const sec of store.workspace.sections) map.set(sec.id, sec);
    return map;
  }, [store.workspace.sections]);

  const allItems = useMemo<UnifiedTaskItem[]>(() => {
    const quick: UnifiedTaskItem[] = store.workspace.quickTasks.map((task) => ({
      key: `quick:${task.id}`,
      source: 'quick',
      task,
    }));
    const fromEntries: UnifiedTaskItem[] = [];
    for (const entry of store.workspace.entries) {
      const section = sectionById.get(entry.sectionId);
      for (const task of entry.tasks) {
        fromEntries.push({
          key: `entry:${entry.id}:${task.id}`,
          source: 'entry',
          task,
          entryId: entry.id,
          entryTitle: entry.title || 'Без названия',
          sectionId: entry.sectionId,
          sectionName: section?.name || 'Без раздела',
          sectionColor: section?.color,
        });
      }
    }
    return [...quick, ...fromEntries];
  }, [store.workspace.quickTasks, store.workspace.entries, sectionById]);

  const openCounts = useMemo(() => {
    const counts: Record<string, number> = {
      'my-day': 0,
      important: 0,
      planned: 0,
      entries: 0,
      tasks: 0,
      all: 0,
    };
    for (const list of taskLists) counts[`list:${list.id}`] = 0;

    for (const item of allItems) {
      if (item.task.done) continue;
      counts.all += 1;
      if (item.task.myDayDate === todayIso) counts['my-day'] += 1;
      if (item.task.important) counts.important += 1;
      if (item.task.dueDate) counts.planned += 1;
      if (item.source === 'entry') {
        counts.entries += 1;
      } else if (item.task.listId && listById.has(item.task.listId)) {
        counts[`list:${item.task.listId}`] = (counts[`list:${item.task.listId}`] || 0) + 1;
      } else {
        counts.tasks += 1;
      }
    }
    return counts;
  }, [allItems, taskLists, listById, todayIso]);

  const activeCustomList = activeView.startsWith('list:')
    ? listById.get(activeView.slice(5)) ?? null
    : null;

  const effectiveView = activeView.startsWith('list:') && !activeCustomList ? 'tasks' : activeView;

  const viewMeta = useMemo(() => {
    if (activeCustomList) {
      return {
        title: activeCustomList.name,
        subtitle: 'Пользовательский список',
        color: activeCustomList.color || 'var(--theme-accent)',
        kind: 'custom' as const,
      };
    }
    switch (effectiveView as SmartListId) {
      case 'my-day':
        return {
          title: 'Мой день',
          subtitle: formatTodaySubtitle(),
          color: '#185ABD',
          kind: 'smart' as const,
        };
      case 'important':
        return {
          title: 'Важно',
          subtitle: 'Помеченные звёздочкой задачи',
          color: '#B91C1C',
          kind: 'smart' as const,
        };
      case 'planned':
        return {
          title: 'Запланировано',
          subtitle: 'Задачи с указанным сроком',
          color: '#0F766E',
          kind: 'smart' as const,
        };
      case 'entries':
        return {
          title: 'Из записей',
          subtitle: 'Задачи со страниц дневника',
          color: '#6B21A8',
          kind: 'smart' as const,
        };
      case 'tasks':
        return {
          title: 'Задачи',
          subtitle: 'Общий список без привязки к категориям',
          color: '#107C41',
          kind: 'smart' as const,
        };
      case 'all':
      default:
        return {
          title: 'Все задачи',
          subtitle: 'Быстрые задачи и задачи из записей',
          color: '#4B4D48',
          kind: 'smart' as const,
        };
    }
  }, [activeCustomList, effectiveView]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const listMatched = allItems.filter((item) => {
      if (activeCustomList) {
        return item.source === 'quick' && item.task.listId === activeCustomList.id;
      }
      switch (effectiveView as SmartListId) {
        case 'my-day':
          return item.task.myDayDate === todayIso;
        case 'important':
          return Boolean(item.task.important);
        case 'planned':
          return Boolean(item.task.dueDate);
        case 'entries':
          return item.source === 'entry';
        case 'tasks':
          return item.source === 'quick' && (!item.task.listId || !listById.has(item.task.listId));
        case 'all':
        default:
          return true;
      }
    });

    const searched = q
      ? listMatched.filter((item) => {
          const listName =
            item.source === 'quick' && item.task.listId
              ? listById.get(item.task.listId)?.name
              : undefined;
          return (
            item.task.text.toLowerCase().includes(q) ||
            (item.task.note && item.task.note.toLowerCase().includes(q)) ||
            (item.entryTitle && item.entryTitle.toLowerCase().includes(q)) ||
            (item.sectionName && item.sectionName.toLowerCase().includes(q)) ||
            (listName && listName.toLowerCase().includes(q))
          );
        })
      : listMatched;

    const sorted = [...searched].sort((a, b) => {
      if (sortMode === 'important') {
        if (Boolean(a.task.important) !== Boolean(b.task.important)) {
          return a.task.important ? -1 : 1;
        }
      } else if (sortMode === 'dueDate') {
        const ad = a.task.dueDate || '9999-12-31';
        const bd = b.task.dueDate || '9999-12-31';
        if (ad !== bd) return ad.localeCompare(bd);
      } else if (sortMode === 'alpha') {
        const cmp = a.task.text.localeCompare(b.task.text, 'ru');
        if (cmp !== 0) return cmp;
      }
      return b.task.createdAt - a.task.createdAt;
    });

    return sorted;
  }, [allItems, activeCustomList, effectiveView, todayIso, listById, searchQuery, sortMode]);

  const openItems = useMemo(
    () => filteredItems.filter((item) => !item.task.done),
    [filteredItems]
  );
  const completedItems = useMemo(
    () => filteredItems.filter((item) => item.task.done),
    [filteredItems]
  );

  const groupedOpenItems = useMemo<TaskGroup[]>(() => {
    if (groupMode === 'none') return [];

    if (groupMode === 'section') {
      const sectionOrder = new Map<string, number>();
      store.workspace.sections.forEach((sec, idx) => sectionOrder.set(sec.id, idx));
      const listOrder = new Map<string, number>();
      taskLists.forEach((list, idx) => listOrder.set(list.id, idx));

      const groups = new Map<string, TaskGroup>();
      for (const item of openItems) {
        if (item.source === 'entry') {
          const secId = item.sectionId || 'unknown';
          const key = `section:${secId}`;
          const existing = groups.get(key);
          if (existing) {
            existing.items.push(item);
          } else {
            groups.set(key, {
              key,
              label: item.sectionName || 'Раздел дневника',
              subtitle: 'Раздел дневника',
              kind: 'section',
              color: item.sectionColor || '#6B21A8',
              items: [item],
            });
          }
        } else if (item.task.listId && listById.has(item.task.listId)) {
          const list = listById.get(item.task.listId)!;
          const key = `list:${list.id}`;
          const existing = groups.get(key);
          if (existing) {
            existing.items.push(item);
          } else {
            groups.set(key, {
              key,
              label: list.name,
              subtitle: 'Список задач',
              kind: 'list',
              color: list.color || '#185ABD',
              listId: list.id,
              items: [item],
            });
          }
        } else {
          const key = 'general';
          const existing = groups.get(key);
          if (existing) {
            existing.items.push(item);
          } else {
            groups.set(key, {
              key,
              label: 'Вне разделов',
              subtitle: 'Общие задачи',
              kind: 'general',
              color: '#107C41',
              items: [item],
            });
          }
        }
      }

      return Array.from(groups.values()).sort((a, b) => {
        const rank = (g: TaskGroup) => {
          if (g.kind === 'section') {
            const id = g.key.slice(8);
            return sectionOrder.get(id) ?? 999;
          }
          if (g.kind === 'list') {
            return 1000 + (listOrder.get(g.listId || '') ?? 999);
          }
          return 2000;
        };
        return rank(a) - rank(b);
      });
    }

    if (groupMode === 'project') {
      const listOrder = new Map<string, number>();
      taskLists.forEach((list, idx) => listOrder.set(list.id, idx));

      const groups = new Map<string, TaskGroup>();
      for (const item of openItems) {
        if (item.source === 'quick') {
          if (item.task.listId && listById.has(item.task.listId)) {
            const list = listById.get(item.task.listId)!;
            const key = `list:${list.id}`;
            const existing = groups.get(key);
            if (existing) {
              existing.items.push(item);
            } else {
              groups.set(key, {
                key,
                label: list.name,
                subtitle: 'Проект / список',
                kind: 'list',
                color: list.color || '#185ABD',
                listId: list.id,
                items: [item],
              });
            }
          } else {
            const key = 'general';
            const existing = groups.get(key);
            if (existing) {
              existing.items.push(item);
            } else {
              groups.set(key, {
                key,
                label: 'Общие задачи',
                kind: 'general',
                color: '#107C41',
                items: [item],
              });
            }
          }
        } else {
          const entryKey = `entry:${item.entryId || 'unknown'}`;
          const existing = groups.get(entryKey);
          if (existing) {
            existing.items.push(item);
          } else {
            groups.set(entryKey, {
              key: entryKey,
              label: item.entryTitle || 'Без названия',
              subtitle: item.sectionName,
              kind: 'entry',
              color: item.sectionColor || '#6B21A8',
              entryId: item.entryId,
              items: [item],
            });
          }
        }
      }

      return Array.from(groups.values()).sort((a, b) => {
        const rank = (g: TaskGroup) => {
          if (g.kind === 'list') return listOrder.get(g.listId || '') ?? 999;
          if (g.kind === 'general') return 1000;
          return 2000;
        };
        return rank(a) - rank(b);
      });
    }

    // groupMode === 'dueDate'
    const buckets: Record<'overdue' | 'today' | 'tomorrow' | 'later' | 'none', TaskGroup> = {
      overdue: { key: 'due:overdue', label: 'Просрочено', kind: 'due', color: '#B91C1C', items: [] },
      today: { key: 'due:today', label: 'Сегодня', kind: 'due', color: '#185ABD', items: [] },
      tomorrow: { key: 'due:tomorrow', label: 'Завтра', kind: 'due', color: '#0F766E', items: [] },
      later: { key: 'due:later', label: 'Позже', kind: 'due', color: '#4B4D48', items: [] },
      none: { key: 'due:none', label: 'Без срока', kind: 'due', color: '#787A74', items: [] },
    };

    for (const item of openItems) {
      const due = item.task.dueDate;
      if (!due) buckets.none.items.push(item);
      else if (due < todayIso) buckets.overdue.items.push(item);
      else if (due === todayIso) buckets.today.items.push(item);
      else if (due === tomorrowIso) buckets.tomorrow.items.push(item);
      else buckets.later.items.push(item);
    }

    return Object.values(buckets).filter((g) => g.items.length > 0);
  }, [
    groupMode,
    openItems,
    store.workspace.sections,
    taskLists,
    listById,
    todayIso,
    tomorrowIso,
  ]);

  const areAllGroupsCollapsed =
    groupedOpenItems.length > 0 && groupedOpenItems.every((g) => Boolean(collapsedGroups[g.key]));

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleAllGroups = () => {
    if (groupedOpenItems.length === 0) return;
    const nextState = !areAllGroupsCollapsed;
    const nextMap: Record<string, boolean> = {};
    for (const group of groupedOpenItems) nextMap[group.key] = nextState;
    setCollapsedGroups(nextMap);
  };

  const selectedItem = useMemo(
    () => (selectedKey ? allItems.find((item) => item.key === selectedKey) ?? null : null),
    [allItems, selectedKey]
  );

  // Effective creation defaults based on active list + user overrides
  const effectiveAddMyDay = draftMyDayOverride ?? (effectiveView === 'my-day');
  const effectiveAddImportant = draftImportantOverride ?? (effectiveView === 'important');
  const effectiveAddDue =
    draftDueOverride !== null
      ? draftDueOverride || undefined
      : effectiveView === 'planned'
        ? todayIso
        : undefined;

  const resolvedTargetEntryId =
    draftTargetEntryId && store.workspace.entries.some((e) => e.id === draftTargetEntryId)
      ? draftTargetEntryId
      : store.activeEntry?.id ?? store.workspace.entries[0]?.id ?? '';

  const handleSelectView = (nextView: string) => {
    setActiveView(nextView);
    setDraftMyDayOverride(null);
    setDraftImportantOverride(null);
    setDraftDueOverride(null);
    setConfirmDeleteListId(null);
  };

  const handleCreateTask = () => {
    const trimmed = draftText.trim();
    if (!trimmed) return;

    if (effectiveView === 'entries' && resolvedTargetEntryId) {
      store.addTask(resolvedTargetEntryId, trimmed);
    } else {
      store.addQuickTask(trimmed, {
        important: effectiveAddImportant || undefined,
        myDayDate: effectiveAddMyDay ? todayIso : undefined,
        dueDate: effectiveAddDue,
        listId: activeCustomList?.id,
      });
    }
    setDraftText('');
    setDraftMyDayOverride(null);
    setDraftImportantOverride(null);
    setDraftDueOverride(null);
  };

  const handleToggleDone = (item: UnifiedTaskItem) => {
    if (item.source === 'quick') {
      store.toggleQuickTask(item.task.id);
    } else if (item.entryId) {
      store.toggleTask(item.entryId, item.task.id);
    }
  };

  const handlePatchItem = (item: UnifiedTaskItem, patch: Partial<DiaryTask>) => {
    if (item.source === 'quick') {
      store.updateQuickTask(item.task.id, patch);
    } else if (item.entryId) {
      store.updateTask(item.entryId, item.task.id, patch);
    }
  };

  const handleDeleteItem = (item: UnifiedTaskItem) => {
    if (item.source === 'quick') {
      store.deleteQuickTask(item.task.id);
    } else if (item.entryId) {
      store.deleteTask(item.entryId, item.task.id);
    }
    if (selectedKey === item.key) setSelectedKey(null);
    setConfirmDeleteTaskKey(null);
  };

  const handleCreateList = () => {
    const created = store.addTaskList(newListName, newListColor);
    if (!created) return;
    setNewListName('');
    setAddingList(false);
    handleSelectView(`list:${created.id}`);
  };

  const handleAddStep = (item: UnifiedTaskItem) => {
    const trimmed = newStepText.trim();
    if (!trimmed) return;
    const nextStep: DiaryTaskStep = {
      id: createDiaryId('step'),
      text: trimmed,
      done: false,
    };
    handlePatchItem(item, {
      steps: [...(item.task.steps ?? []), nextStep],
    });
    setNewStepText('');
  };

  const handleToggleStep = (item: UnifiedTaskItem, stepId: string) => {
    const steps = (item.task.steps ?? []).map((step) =>
      step.id === stepId ? { ...step, done: !step.done } : step
    );
    handlePatchItem(item, { steps });
  };

  const handleDeleteStep = (item: UnifiedTaskItem, stepId: string) => {
    const steps = (item.task.steps ?? []).filter((step) => step.id !== stepId);
    handlePatchItem(item, { steps });
  };

  const openNewListForm = () => {
    setSidebarOpen(true);
    setAddingList(true);
    window.setTimeout(() => addListInputRef.current?.focus(), 0);
  };

  const smartLists: Array<{
    id: SmartListId;
    label: string;
    icon: typeof Sun;
    color: string;
  }> = [
    { id: 'my-day', label: 'Мой день', icon: Sun, color: '#185ABD' },
    { id: 'important', label: 'Важно', icon: Star, color: '#B91C1C' },
    { id: 'planned', label: 'Запланировано', icon: Calendar, color: '#0F766E' },
    { id: 'entries', label: 'Из записей', icon: BookOpen, color: '#6B21A8' },
    { id: 'tasks', label: 'Задачи', icon: Home, color: '#107C41' },
    { id: 'all', label: 'Все задачи', icon: Layers, color: '#4B4D48' },
  ];

  const renderTaskRow = (item: UnifiedTaskItem) => {
    const isSelected = selectedKey === item.key;
    const isMyDay = item.task.myDayDate === todayIso;
    const stepsTotal = item.task.steps?.length ?? 0;
    const stepsDone = item.task.steps?.filter((s) => s.done).length ?? 0;
    const dueInfo = item.task.dueDate
      ? formatDueLabel(item.task.dueDate, todayIso, tomorrowIso)
      : null;
    const listObj =
      item.source === 'quick' && item.task.listId ? listById.get(item.task.listId) : undefined;

    const showSourceLabel =
      item.source === 'entry'
        ? effectiveView !== 'entries' || true
        : listObj
          ? activeCustomList?.id !== listObj.id
          : effectiveView !== 'tasks';

    const hasMeta =
      showSourceLabel ||
      (isMyDay && effectiveView !== 'my-day') ||
      stepsTotal > 0 ||
      Boolean(dueInfo) ||
      Boolean(item.task.note);

    return (
      <div
        key={item.key}
        onClick={() => {
          setSelectedKey(item.key);
          setConfirmDeleteTaskKey(null);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedKey(item.key);
          }
        }}
        className={`group flex items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
          isSelected
            ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
            : 'border-[#E1DFDD] bg-white hover:bg-[#FAF9F8]'
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleToggleDone(item);
          }}
          aria-label={item.task.done ? 'Снять отметку выполнения' : 'Отметить выполненной'}
          className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
            item.task.done
              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)] text-white'
              : 'border-[#8B8D87] bg-white text-transparent hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]'
          }`}
        >
          <Check className="h-3 w-3 stroke-[2.5]" />
        </button>

        <div className="min-w-0 flex-1">
          <div
            className={`text-sm leading-snug break-words ${
              item.task.done ? 'text-[#8B8D87] line-through' : 'text-[#181917]'
            }`}
          >
            {item.task.text}
          </div>

          {hasMeta && (
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#605E5C] tabular-nums">
              {item.source === 'entry' && item.entryId && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenEntry(item.entryId!);
                  }}
                  title="Открыть страницу в Дневнике"
                  className="inline-flex items-center gap-1 text-[#605E5C] hover:text-[var(--theme-accent)] hover:underline"
                >
                  <BookOpen className="h-3 w-3 shrink-0" />
                  <span className="max-w-[180px] truncate">
                    {item.entryTitle || 'Без названия'}
                  </span>
                </button>
              )}

              {item.source === 'quick' && listObj && activeCustomList?.id !== listObj.id && (
                <span className="inline-flex items-center gap-1">
                  <span
                    className="h-2 w-2 rounded-sm shrink-0"
                    style={{ backgroundColor: listObj.color || '#185ABD' }}
                  />
                  <span className="truncate max-w-[140px]">{listObj.name}</span>
                </span>
              )}

              {item.source === 'quick' && !listObj && effectiveView !== 'tasks' && (
                <span className="inline-flex items-center gap-1">
                  <Home className="h-3 w-3 shrink-0" />
                  <span>Задачи</span>
                </span>
              )}

              {isMyDay && effectiveView !== 'my-day' && (
                <span className="inline-flex items-center gap-1 text-[#185ABD]">
                  <Sun className="h-3 w-3 shrink-0" />
                  <span>Мой день</span>
                </span>
              )}

              {stepsTotal > 0 && (
                <span className="inline-flex items-center gap-1">
                  <ListChecks className="h-3 w-3 shrink-0" />
                  <span>
                    {stepsDone} из {stepsTotal}
                  </span>
                </span>
              )}

              {dueInfo && (
                <span
                  className={`inline-flex items-center gap-1 ${
                    dueInfo.overdue && !item.task.done
                      ? 'font-medium text-[#B91C1C]'
                      : dueInfo.isToday && !item.task.done
                        ? 'font-medium text-[var(--theme-accent)]'
                        : ''
                  }`}
                >
                  <Calendar className="h-3 w-3 shrink-0" />
                  <span>{dueInfo.label}</span>
                </span>
              )}

              {item.task.note && (
                <span className="inline-flex items-center gap-1">
                  <FileText className="h-3 w-3 shrink-0" />
                  <span>Заметка</span>
                </span>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePatchItem(item, { important: !item.task.important });
          }}
          title={item.task.important ? 'Снять отметку важности' : 'Отметить как важную'}
          aria-label={item.task.important ? 'Снять отметку важности' : 'Отметить как важную'}
          className={`mt-0.5 shrink-0 rounded p-1 transition-colors ${
            item.task.important
              ? 'text-[#D97706] hover:bg-[#FEF3C7]'
              : 'text-[#B0B2AC] opacity-60 hover:opacity-100 hover:text-[#605E5C]'
          }`}
        >
          <Star className={`h-4 w-4 ${item.task.important ? 'fill-current' : ''}`} />
        </button>
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row bg-[#FAF9F8]">
      {/* Contextual Ribbon Commands */}
      <DiaryRibbonPortal>
        <div className="flex flex-nowrap items-center gap-1 pr-2.5 border-r border-[#E1DFDD]">
          {(
            [
              { id: 'my-day', label: 'Мой день', icon: Sun },
              { id: 'important', label: 'Важно', icon: Star },
              { id: 'planned', label: 'План', icon: Calendar },
              { id: 'tasks', label: 'Задачи', icon: Home },
              { id: 'all', label: 'Все', icon: Layers },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = effectiveView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectView(item.id)}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                    : 'text-[#323130] hover:bg-[#F3F2F1]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-nowrap items-center gap-1 pr-2.5 border-r border-[#E1DFDD]">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              sidebarOpen
                ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                : 'text-[#323130] hover:bg-[#F3F2F1]'
            }`}
            title="Показать или скрыть левую панель списков"
          >
            <PanelLeft className="h-3.5 w-3.5 shrink-0" />
            <span>Списки</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCompleted((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              showCompleted
                ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                : 'text-[#323130] hover:bg-[#F3F2F1]'
            }`}
            title="Показать или скрыть завершённые задачи"
          >
            {showCompleted ? (
              <Eye className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>Завершённые</span>
          </button>

          <button
            type="button"
            onClick={openNewListForm}
            className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] whitespace-nowrap transition-colors"
            title="Создать новый список задач"
          >
            <FolderPlus className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
            <span>Новый список</span>
          </button>
        </div>

        <div className="flex flex-nowrap items-center gap-2">
          <div className="flex flex-nowrap items-center gap-1.5">
            <ArrowUpDown className="h-3.5 w-3.5 text-[#605E5C] shrink-0" />
            <UnifiedSelect
              value={sortMode}
              onValueChange={(val) => setSortMode(val as SortMode)}
              aria-label="Сортировка задач"
              className="w-[144px] py-0.5 text-[11px]"
            >
              <option value="default">По дате создания</option>
              <option value="important">По важности</option>
              <option value="dueDate">По сроку</option>
              <option value="alpha">По алфавиту</option>
            </UnifiedSelect>
          </div>

          <div className="flex flex-nowrap items-center gap-1.5 pl-2 border-l border-[#E1DFDD]">
            <Layers className="h-3.5 w-3.5 text-[#605E5C] shrink-0" />
            <UnifiedSelect
              value={groupMode}
              onValueChange={(val) => setGroupMode(val as GroupMode)}
              aria-label="Группировка задач"
              className="w-[152px] py-0.5 text-[11px]"
            >
              <option value="none">Без группировки</option>
              <option value="section">По разделам</option>
              <option value="project">По проектам</option>
              <option value="dueDate">По срокам</option>
            </UnifiedSelect>

            {groupMode !== 'none' && groupedOpenItems.length > 0 && (
              <button
                type="button"
                onClick={handleToggleAllGroups}
                title={areAllGroupsCollapsed ? 'Развернуть все группы' : 'Свернуть все группы'}
                aria-label={areAllGroupsCollapsed ? 'Развернуть все группы' : 'Свернуть все группы'}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1] whitespace-nowrap"
              >
                {areAllGroupsCollapsed ? (
                  <ChevronsUpDown className="h-3.5 w-3.5 text-[#605E5C]" />
                ) : (
                  <ChevronsDownUp className="h-3.5 w-3.5 text-[#605E5C]" />
                )}
                <span>{areAllGroupsCollapsed ? 'Развернуть' : 'Свернуть'}</span>
              </button>
            )}
          </div>
        </div>
      </DiaryRibbonPortal>

      {/* Left Pane: Microsoft To Do Lists Navigation */}
      {sidebarOpen ? (
        <aside className="flex w-full md:w-[236px] shrink-0 flex-col border-b md:border-b-0 md:border-r border-[#E1DFDD] bg-[#F3F2F1]">
          <div className="flex items-center justify-between px-3 pt-3 pb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#605E5C]">
              Списки задач
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="hidden md:inline-flex rounded p-1 text-[#605E5C] hover:bg-[#E1DFDD] hover:text-[#181917]"
              title="Свернуть панель"
              aria-label="Свернуть панель"
            >
              <PanelLeft className="h-3.5 w-3.5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
            {smartLists.map((item) => {
              const Icon = item.icon;
              const active = effectiveView === item.id;
              const count = openCounts[item.id] ?? 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectView(item.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs transition-colors ${
                    active
                      ? 'bg-white font-semibold text-[#181917] shadow-2xs'
                      : 'font-medium text-[#323130] hover:bg-[#EDEBE9]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" style={{ color: item.color }} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {count > 0 && (
                    <span className="text-[11px] font-medium text-[#605E5C] tabular-nums">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="my-2.5 border-t border-[#E1DFDD]" />

            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#605E5C]">
                Мои списки
              </span>
              <button
                type="button"
                onClick={openNewListForm}
                title="Создать список"
                aria-label="Создать список"
                className="rounded p-0.5 text-[#605E5C] hover:bg-[#E1DFDD] hover:text-[#181917]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {taskLists.length === 0 && !addingList ? (
              <p className="px-2.5 py-1.5 text-[11px] text-[#787A74]">
                Создайте свой список для проектов или заметок.
              </p>
            ) : (
              taskLists.map((list) => {
                const viewKey = `list:${list.id}`;
                const active = activeView === viewKey;
                const count = openCounts[viewKey] ?? 0;
                const isRenaming = renamingListId === list.id;
                const isConfirmDelete = confirmDeleteListId === list.id;

                return (
                  <div
                    key={list.id}
                    className={`group flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                      active
                        ? 'bg-white font-semibold text-[#181917] shadow-2xs'
                        : 'font-medium text-[#323130] hover:bg-[#EDEBE9]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: list.color || '#185ABD' }}
                    />
                    {isRenaming ? (
                      <input
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            store.renameTaskList(list.id, renameDraft);
                            setRenamingListId(null);
                          } else if (e.key === 'Escape') {
                            setRenamingListId(null);
                          }
                        }}
                        onBlur={() => {
                          if (renameDraft.trim()) store.renameTaskList(list.id, renameDraft);
                          setRenamingListId(null);
                        }}
                        autoFocus
                        className="min-w-0 flex-1 rounded border border-[var(--theme-accent)] bg-white px-1.5 py-0.5 text-xs focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSelectView(viewKey)}
                        onDoubleClick={() => {
                          setRenamingListId(list.id);
                          setRenameDraft(list.name);
                        }}
                        className="min-w-0 flex-1 truncate text-left"
                      >
                        {list.name}
                      </button>
                    )}

                    {!isRenaming && (
                      <div className="flex shrink-0 items-center gap-1">
                        {isConfirmDelete ? (
                          <button
                            type="button"
                            onClick={() => {
                              store.deleteTaskList(list.id);
                              setConfirmDeleteListId(null);
                              if (active) handleSelectView('tasks');
                            }}
                            className="rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-semibold text-[#B91C1C]"
                          >
                            Удалить
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingListId(list.id);
                                setRenameDraft(list.name);
                              }}
                              title="Переименовать"
                              className="hidden rounded p-0.5 text-[#787A74] hover:text-[#181917] group-hover:inline-flex"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteListId(list.id)}
                              title="Удалить список"
                              className="hidden rounded p-0.5 text-[#787A74] hover:text-[#B91C1C] group-hover:inline-flex"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                            {count > 0 && (
                              <span className="text-[11px] font-medium text-[#605E5C] tabular-nums">
                                {count}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </nav>

          {/* Create custom list bar */}
          <div className="border-t border-[#E1DFDD] p-2">
            {addingList ? (
              <div className="space-y-2 rounded-md border border-[#D2D0CE] bg-white p-2">
                <input
                  ref={addListInputRef}
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCreateList();
                    } else if (e.key === 'Escape') {
                      setAddingList(false);
                      setNewListName('');
                    }
                  }}
                  placeholder="Название списка..."
                  className="h-7 w-full rounded border border-[#D2D0CE] px-2 text-xs focus:border-[var(--theme-accent)] focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {DIARY_SECTION_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setNewListColor(hex)}
                        className={`h-4 w-4 rounded-sm transition-transform ${
                          newListColor === hex ? 'ring-2 ring-[#181917] ring-offset-1' : 'opacity-75 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Цвет ${hex}`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAddingList(false);
                        setNewListName('');
                      }}
                      className="rounded px-1.5 py-0.5 text-[11px] text-[#605E5C] hover:bg-[#F3F2F1]"
                    >
                      Отмена
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateList}
                      className="rounded bg-[var(--theme-accent)] px-2 py-0.5 text-[11px] font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                    >
                      Создать
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={openNewListForm}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#EDEBE9]"
              >
                <Plus className="h-4 w-4 text-[var(--theme-accent)]" />
                <span>Создать список</span>
              </button>
            )}
          </div>
        </aside>
      ) : (
        <div className="hidden md:flex w-10 shrink-0 flex-col items-center border-r border-[#E1DFDD] bg-[#F3F2F1] py-2 gap-1">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded p-1.5 text-[#605E5C] hover:bg-[#E1DFDD] hover:text-[#181917]"
            title="Развернуть списки"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
          {smartLists.map((item) => {
            const Icon = item.icon;
            const active = effectiveView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectView(item.id)}
                title={item.label}
                className={`rounded p-1.5 transition-colors ${
                  active ? 'bg-white shadow-2xs' : 'hover:bg-[#EDEBE9]'
                }`}
              >
                <Icon className="h-4 w-4" style={{ color: item.color }} />
              </button>
            );
          })}
        </div>
      )}

      {/* Center Pane: Microsoft To Do Active List */}
      <section className="flex min-w-0 flex-1 flex-col bg-white">
        {/* List Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1DFDD] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F3F2F1]"
                style={{ color: viewMeta.color }}
              >
                {effectiveView === 'my-day' ? (
                  <Sun className="h-4 w-4" />
                ) : effectiveView === 'important' ? (
                  <Star className="h-4 w-4" />
                ) : effectiveView === 'planned' ? (
                  <Calendar className="h-4 w-4" />
                ) : effectiveView === 'entries' ? (
                  <BookOpen className="h-4 w-4" />
                ) : effectiveView === 'all' ? (
                  <Layers className="h-4 w-4" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
              </span>
              <h1 className="truncate text-lg font-semibold text-[#181917]">{viewMeta.title}</h1>
              <span className="text-xs font-medium text-[#787A74] tabular-nums">
                {openItems.length}
              </span>
            </div>
            <p className="mt-0.5 pl-9.5 text-xs text-[#605E5C]">{viewMeta.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <UnifiedSelect
                value={groupMode}
                onValueChange={(val) => setGroupMode(val as GroupMode)}
                aria-label="Группировка задач"
                className="w-[144px]"
              >
                <option value="none">Без группировки</option>
                <option value="section">По разделам</option>
                <option value="project">По проектам</option>
                <option value="dueDate">По срокам</option>
              </UnifiedSelect>

              {groupMode !== 'none' && groupedOpenItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleAllGroups}
                  title={areAllGroupsCollapsed ? 'Развернуть все группы' : 'Свернуть все группы'}
                  aria-label={areAllGroupsCollapsed ? 'Развернуть все группы' : 'Свернуть все группы'}
                  className="inline-flex h-7.5 w-7.5 items-center justify-center rounded border border-[#D2D0CE] bg-[#FAF9F8] text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
                >
                  {areAllGroupsCollapsed ? (
                    <ChevronsUpDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronsDownUp className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Фильтр задач..."
                className="h-8 w-44 sm:w-52 rounded-md border border-[#D2D0CE] bg-[#FAF9F8] pl-8 pr-7 text-xs focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#787A74] hover:text-[#181917]"
                  aria-label="Очистить поиск"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Add Task Input Bar */}
        <div className="border-b border-[#EDEBE9] px-5 py-3 bg-[#FAF9F8]">
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#D2D0CE] bg-white px-3 py-1.5 focus-within:border-[var(--theme-accent)]">
            <button
              type="button"
              onClick={() => taskInputRef.current?.focus()}
              className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border border-[var(--theme-accent)] text-[var(--theme-accent)]"
              aria-label="Добавить задачу"
            >
              <Plus className="h-3 w-3" />
            </button>

            <input
              ref={taskInputRef}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreateTask();
                }
              }}
              placeholder={
                effectiveView === 'entries'
                  ? 'Добавить задачу на выбранную страницу дневника...'
                  : `Добавить задачу в «${viewMeta.title}»...`
              }
              className="h-7 min-w-[160px] flex-1 bg-transparent text-sm text-[#181917] placeholder:text-[#787A74] focus:outline-none"
            />

            {effectiveView === 'entries' && store.workspace.entries.length > 0 ? (
              <UnifiedSelect
                value={resolvedTargetEntryId}
                onValueChange={setDraftTargetEntryId}
                aria-label="Страница дневника для задачи"
                className="w-[180px] py-0.5 text-[11px]"
              >
                {store.workspace.entries.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.title || 'Без названия'}
                  </option>
                ))}
              </UnifiedSelect>
            ) : (
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setDraftMyDayOverride(!effectiveAddMyDay)}
                  title="Добавить в Мой день"
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    effectiveAddMyDay
                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                      : 'text-[#605E5C] hover:bg-[#F3F2F1]'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Мой день</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDraftImportantOverride(!effectiveAddImportant)}
                  title="Отметить как важную"
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    effectiveAddImportant
                      ? 'bg-[#FFFBEB] text-[#B45309]'
                      : 'text-[#605E5C] hover:bg-[#F3F2F1]'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${effectiveAddImportant ? 'fill-current' : ''}`} />
                  <span className="hidden sm:inline">Важно</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setDraftDueOverride(effectiveAddDue === todayIso ? '' : todayIso)
                  }
                  title="Установить срок на сегодня"
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    effectiveAddDue
                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                      : 'text-[#605E5C] hover:bg-[#F3F2F1]'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {effectiveAddDue
                      ? formatDueLabel(effectiveAddDue, todayIso, tomorrowIso).label
                      : 'Срок'}
                  </span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleCreateTask}
              disabled={!draftText.trim() || (effectiveView === 'entries' && !resolvedTargetEntryId)}
              className="h-7 rounded bg-[var(--theme-accent)] px-3 text-xs font-medium text-white transition-colors hover:bg-[var(--theme-accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Добавить
            </button>
          </div>
        </div>

        {/* Tasks List Area */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {openItems.length === 0 && (!showCompleted || completedItems.length === 0) ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D2D0CE] bg-[#FAF9F8] px-6 py-12 text-center">
              <CheckCircle2 className="h-9 w-9 text-[#8B8D87]" />
              <p className="mt-3 text-sm font-semibold text-[#181917]">
                {searchQuery
                  ? 'По вашему запросу ничего не найдено'
                  : `В списке «${viewMeta.title}» пока пусто`}
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#605E5C]">
                {searchQuery
                  ? 'Попробуйте изменить текст фильтра или выберите другой список слева.'
                  : 'Введите задачу в поле сверху и нажмите Enter — она сразу появится здесь.'}
              </p>
            </div>
          ) : (
            <>
              {groupMode === 'none' ? (
                <div className="space-y-1.5">{openItems.map(renderTaskRow)}</div>
              ) : (
                <div className="space-y-3.5">
                  {groupedOpenItems.map((group) => {
                    const isCollapsed = Boolean(collapsedGroups[group.key]);
                    return (
                      <div key={group.key} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 border-b border-[#EDEBE9] pb-1.5">
                          <button
                            type="button"
                            onClick={() => toggleGroup(group.key)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left group"
                          >
                            {isCollapsed ? (
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#787A74]" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#787A74]" />
                            )}
                            {group.kind === 'section' ? (
                              <Bookmark
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: group.color, fill: group.color }}
                              />
                            ) : group.kind === 'entry' ? (
                              <BookOpen
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: group.color }}
                              />
                            ) : group.kind === 'list' ? (
                              <Folder
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: group.color }}
                              />
                            ) : group.kind === 'due' ? (
                              <Calendar
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: group.color }}
                              />
                            ) : (
                              <Home
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: group.color }}
                              />
                            )}
                            <span className="truncate text-xs font-semibold text-[#181917] group-hover:text-[var(--theme-accent)]">
                              {group.label}
                            </span>
                            {group.subtitle && (
                              <>
                                <span className="text-[#B0B2AC]" aria-hidden="true">
                                  ·
                                </span>
                                <span className="truncate text-[11px] text-[#787A74]">
                                  {group.subtitle}
                                </span>
                              </>
                            )}
                            <span className="text-[11px] font-medium text-[#787A74] tabular-nums shrink-0">
                              {group.items.length}
                            </span>
                          </button>

                          {group.entryId && (
                            <button
                              type="button"
                              onClick={() => onOpenEntry(group.entryId!)}
                              title="Открыть страницу в Дневнике"
                              className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[var(--theme-accent)] whitespace-nowrap"
                            >
                              <span>Открыть</span>
                              <ExternalLink className="h-3 w-3" />
                            </button>
                          )}

                          {group.listId && activeCustomList?.id !== group.listId && (
                            <button
                              type="button"
                              onClick={() => handleSelectView(`list:${group.listId}`)}
                              title="Перейти в этот список"
                              className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[var(--theme-accent)] whitespace-nowrap"
                            >
                              <span>Список</span>
                              <ChevronRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>

                        {!isCollapsed && (
                          <div className="space-y-1.5">{group.items.map(renderTaskRow)}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {showCompleted && completedItems.length > 0 && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setCompletedExpanded((v) => !v)}
                    className="mb-2 inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-semibold text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
                  >
                    {completedExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    <span>Завершённые</span>
                    <span className="tabular-nums text-[#787A74]">{completedItems.length}</span>
                  </button>
                  {completedExpanded && (
                    <div className="space-y-1.5">{completedItems.map(renderTaskRow)}</div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Right Pane: Microsoft To Do Task Details Inspector */}
      {selectedItem && (
        <aside className="flex w-full md:w-[308px] shrink-0 flex-col border-t md:border-t-0 md:border-l border-[#E1DFDD] bg-[#F3F2F1]">
          <div className="flex items-center justify-between border-b border-[#E1DFDD] px-4 py-3">
            <span className="text-xs font-semibold text-[#323130]">Детали задачи</span>
            <button
              type="button"
              onClick={() => {
                setSelectedKey(null);
                setConfirmDeleteTaskKey(null);
              }}
              className="rounded p-1 text-[#605E5C] hover:bg-[#E1DFDD] hover:text-[#181917]"
              aria-label="Закрыть панель деталей"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {/* Task title + completion + star */}
            <div className="rounded-lg border border-[#E1DFDD] bg-white p-3">
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() => handleToggleDone(selectedItem)}
                  className={`mt-1 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    selectedItem.task.done
                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)] text-white'
                      : 'border-[#8B8D87] bg-white text-transparent hover:border-[var(--theme-accent)]'
                  }`}
                  aria-label="Выполнить"
                >
                  <Check className="h-3 w-3 stroke-[2.5]" />
                </button>

                <input
                  value={selectedItem.task.text}
                  onChange={(e) => handlePatchItem(selectedItem, { text: e.target.value })}
                  className={`min-w-0 flex-1 bg-transparent text-sm font-medium focus:outline-none ${
                    selectedItem.task.done ? 'text-[#8B8D87] line-through' : 'text-[#181917]'
                  }`}
                />

                <button
                  type="button"
                  onClick={() =>
                    handlePatchItem(selectedItem, { important: !selectedItem.task.important })
                  }
                  className={`rounded p-1 transition-colors ${
                    selectedItem.task.important
                      ? 'text-[#D97706] hover:bg-[#FEF3C7]'
                      : 'text-[#8B8D87] hover:text-[#323130]'
                  }`}
                  aria-label="Важная задача"
                >
                  <Star
                    className={`h-4 w-4 ${selectedItem.task.important ? 'fill-current' : ''}`}
                  />
                </button>
              </div>

              {/* Steps / Subtasks */}
              <div className="mt-3 space-y-1 border-t border-[#EDEBE9] pt-2.5">
                {(selectedItem.task.steps ?? []).map((step) => (
                  <div
                    key={step.id}
                    className="group flex items-center gap-2 rounded px-1 py-1 hover:bg-[#FAF9F8]"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleStep(selectedItem, step.id)}
                      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        step.done
                          ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)] text-white'
                          : 'border-[#8B8D87] bg-white text-transparent hover:border-[var(--theme-accent)]'
                      }`}
                      aria-label="Переключить шаг"
                    >
                      <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                    </button>
                    <span
                      className={`min-w-0 flex-1 text-xs break-words ${
                        step.done ? 'text-[#8B8D87] line-through' : 'text-[#252423]'
                      }`}
                    >
                      {step.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteStep(selectedItem, step.id)}
                      className="hidden rounded p-0.5 text-[#8B8D87] hover:text-[#B91C1C] group-hover:inline-flex"
                      aria-label="Удалить шаг"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}

                <div className="flex items-center gap-2 pt-1">
                  <Plus className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
                  <input
                    value={newStepText}
                    onChange={(e) => setNewStepText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddStep(selectedItem);
                      }
                    }}
                    placeholder="Добавить шаг..."
                    className="h-6 min-w-0 flex-1 bg-transparent text-xs text-[#181917] placeholder:text-[#787A74] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* My Day toggle */}
            <div className="rounded-lg border border-[#E1DFDD] bg-white">
              <div className="flex items-center justify-between px-3 py-2.5">
                <button
                  type="button"
                  onClick={() =>
                    handlePatchItem(selectedItem, {
                      myDayDate:
                        selectedItem.task.myDayDate === todayIso ? undefined : todayIso,
                    })
                  }
                  className={`flex flex-1 items-center gap-2.5 text-left text-xs font-medium ${
                    selectedItem.task.myDayDate === todayIso
                      ? 'text-[var(--theme-accent)]'
                      : 'text-[#323130] hover:text-[#181917]'
                  }`}
                >
                  <Sun className="h-4 w-4 shrink-0" />
                  <span>
                    {selectedItem.task.myDayDate === todayIso
                      ? 'Добавлено в «Мой день»'
                      : 'Добавить в «Мой день»'}
                  </span>
                </button>
                {selectedItem.task.myDayDate === todayIso && (
                  <button
                    type="button"
                    onClick={() => handlePatchItem(selectedItem, { myDayDate: undefined })}
                    className="rounded p-0.5 text-[#787A74] hover:text-[#181917]"
                    title="Убрать из «Моего дня»"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Due date */}
            <div className="rounded-lg border border-[#E1DFDD] bg-white p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#323130]">
                  <Calendar className="h-3.5 w-3.5 text-[#605E5C]" />
                  Срок выполнения
                </span>
                {selectedItem.task.dueDate && (
                  <button
                    type="button"
                    onClick={() => handlePatchItem(selectedItem, { dueDate: undefined })}
                    className="text-[11px] text-[#787A74] hover:text-[#B91C1C]"
                  >
                    Сбросить
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { label: 'Сегодня', iso: todayIso },
                    { label: 'Завтра', iso: tomorrowIso },
                    { label: '+7 дней', iso: nextWeekIso },
                  ] as const
                ).map((preset) => {
                  const active = selectedItem.task.dueDate === preset.iso;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handlePatchItem(selectedItem, { dueDate: preset.iso })}
                      className={`rounded border py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                          : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#323130] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <input
                type="date"
                value={selectedItem.task.dueDate ?? ''}
                onChange={(e) =>
                  handlePatchItem(selectedItem, {
                    dueDate: e.target.value || undefined,
                  })
                }
                className="h-7.5 w-full rounded border border-[#D2D0CE] bg-[#FAF9F8] px-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
              />
            </div>

            {/* List assignment or Diary page link */}
            <div className="rounded-lg border border-[#E1DFDD] bg-white p-3">
              {selectedItem.source === 'quick' ? (
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-medium text-[#605E5C]">Список</span>
                  <UnifiedSelect
                    value={selectedItem.task.listId ?? ''}
                    onValueChange={(val) =>
                      handlePatchItem(selectedItem, { listId: val || undefined })
                    }
                    aria-label="Список задачи"
                    className="w-full"
                  >
                    <option value="">Задачи (общий)</option>
                    {taskLists.map((list) => (
                      <option key={list.id} value={list.id}>
                        {list.name}
                      </option>
                    ))}
                  </UnifiedSelect>
                </div>
              ) : (
                <div className="space-y-2">
                  <span className="block text-[11px] font-medium text-[#605E5C]">
                    Привязана к странице дневника
                  </span>
                  <button
                    type="button"
                    onClick={() => selectedItem.entryId && onOpenEntry(selectedItem.entryId)}
                    className="flex w-full items-center justify-between gap-2 rounded border border-[#D2D0CE] bg-[#FAF9F8] px-2.5 py-1.5 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
                  >
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {selectedItem.entryTitle || 'Без названия'}
                      </span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </button>
                </div>
              )}
            </div>

            {/* Note */}
            <div className="rounded-lg border border-[#E1DFDD] bg-white p-3">
              <span className="mb-1.5 block text-[11px] font-medium text-[#605E5C]">Заметка</span>
              <textarea
                rows={4}
                value={selectedItem.task.note ?? ''}
                onChange={(e) =>
                  handlePatchItem(selectedItem, { note: e.target.value || undefined })
                }
                placeholder="Добавить заметку..."
                className="w-full resize-none rounded border border-[#E1DFDD] bg-[#FAF9F8] p-2 text-xs text-[#181917] placeholder:text-[#787A74] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Inspector Footer */}
          <div className="flex items-center justify-between border-t border-[#E1DFDD] px-4 py-2.5 text-[11px] text-[#605E5C]">
            <span className="tabular-nums">
              Создано {formatCreatedDate(selectedItem.task.createdAt)}
            </span>

            {confirmDeleteTaskKey === selectedItem.key ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteTaskKey(null)}
                  className="rounded px-1.5 py-0.5 text-[#605E5C] hover:bg-[#E1DFDD]"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteItem(selectedItem)}
                  className="rounded bg-[#FEE2E2] px-2 py-0.5 font-semibold text-[#B91C1C]"
                >
                  Удалить
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteTaskKey(selectedItem.key)}
                title="Удалить задачу"
                aria-label="Удалить задачу"
                className="rounded p-1 text-[#605E5C] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
