import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Clock,
  Columns3,
  Download,
  Feather,
  FileJson,
  FilePlus2,
  FileText,
  FlaskConical,
  FolderOpen,
  HardDrive,
  Home,
  Info,
  LayoutGrid,
  Loader2,
  Moon,
  NotebookPen,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { THEME_COLOR_OPTIONS } from '../../data/i18n';
import type { ColorMode, ThemeColorKey } from '../../types/perfume';
import { saveBlobFile } from '../../utils/fileExport';
import type { DiaryStore } from '../hooks/useDiaryStore';
import type { DiaryEntry } from '../types';
import { parseDiaryWorkspace } from '../utils/diaryStorage';

export type DiaryBackstageTab =
  | 'home'
  | 'create'
  | 'open'
  | 'save'
  | 'backup'
  | 'settings'
  | 'about';

interface DiaryBackstageProps {
  initialTab?: DiaryBackstageTab;
  onClose: () => void;
  store: DiaryStore;
  studioName?: string;
  themeColor: ThemeColorKey;
  colorMode: ColorMode;
  onChangeThemeColor: (color: ThemeColorKey) => void;
  onChangeColorMode: (mode: ColorMode) => void;
  onReturnToStudio: () => void;
  onOpenMainTab: (tab: 'notes' | 'tasks' | 'board' | 'search') => void;
  onOpenScenars?: () => void;
  onOpenDoska?: () => void;
}

const TAB_ITEMS: Array<{ tab: DiaryBackstageTab; label: string; icon: typeof Home }> = [
  { tab: 'home', label: 'Главная', icon: Home },
  { tab: 'create', label: 'Создать', icon: FilePlus2 },
  { tab: 'open', label: 'Открыть', icon: FolderOpen },
  { tab: 'save', label: 'Сохранить и экспорт', icon: Save },
  { tab: 'backup', label: 'Резервная копия', icon: ShieldCheck },
  { tab: 'settings', label: 'Параметры', icon: Settings },
  { tab: 'about', label: 'О программе', icon: Info },
];

const TAB_GROUPS: Array<{ label: string; tabs: DiaryBackstageTab[] }> = [
  { label: 'Дневник', tabs: ['home', 'create', 'open'] },
  { label: 'Данные', tabs: ['save', 'backup'] },
  { label: 'Приложение', tabs: ['settings', 'about'] },
];

function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

function htmlToText(html: string): string {
  if (!html) return '';
  try {
    return new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '';
  } catch {
    return html.replace(/<[^>]*>/g, ' ');
  }
}

function entryPreview(entry: DiaryEntry): string {
  const text = (entry.content || htmlToText(entry.contentHtml)).replace(/\s+/g, ' ').trim();
  return text.slice(0, 120) || 'Пустая запись';
}

function SectionCard({
  icon,
  title,
  subtitle,
  children,
  action,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#E1DFDD] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 shrink-0 text-[var(--theme-accent)]">{icon}</span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#181917]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#605E5C]">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

function ActionTile({
  icon,
  title,
  description,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex h-full w-full flex-col items-start gap-2 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8]"
    >
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]">
        {icon}
      </span>
      <span className="text-sm font-semibold text-[#181917]">{title}</span>
      <span className="text-[11px] leading-relaxed text-[#605E5C]">{description}</span>
    </button>
  );
}

export function DiaryBackstage({
  initialTab = 'home',
  onClose,
  store,
  studioName,
  themeColor,
  colorMode,
  onChangeThemeColor,
  onChangeColorMode,
  onReturnToStudio,
  onOpenMainTab,
  onOpenScenars,
  onOpenDoska,
}: DiaryBackstageProps) {
  const [activeTab, setActiveTab] = useState<DiaryBackstageTab>(initialTab);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [quickTaskDraft, setQuickTaskDraft] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = (message: string) => {
    setNotice(message);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 4000);
  };

  useEffect(
    () => () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    },
    []
  );

  const { workspace } = store;

  const sectionById = useMemo(
    () => new Map(workspace.sections.map((section) => [section.id, section])),
    [workspace.sections]
  );

  const tasksTotal =
    workspace.entries.reduce((sum, entry) => sum + entry.tasks.length, 0) +
    workspace.quickTasks.length;
  const tasksDone =
    workspace.entries.reduce(
      (sum, entry) => sum + entry.tasks.filter((task) => task.done).length,
      0
    ) + workspace.quickTasks.filter((task) => task.done).length;

  const sortedEntries = useMemo(
    () => [...workspace.entries].sort((a, b) => b.updatedAt - a.updatedAt),
    [workspace.entries]
  );

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return sortedEntries;
    return sortedEntries.filter(
      (entry) =>
        entry.title.toLowerCase().includes(query) ||
        entry.content.toLowerCase().includes(query) ||
        entry.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  }, [sortedEntries, search]);

  const openEntry = (entryId: string) => {
    store.selectEntry(entryId);
    onOpenMainTab('notes');
    onClose();
  };

  const openSection = (sectionId: string) => {
    store.selectSection(sectionId);
    onOpenMainTab('notes');
    onClose();
  };

  const exportJson = async () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' });
    const saved = await saveBlobFile(
      blob,
      `atelier-diary-${new Date().toISOString().slice(0, 10)}.json`
    );
    showNotice(saved ? 'Резервная копия дневника сохранена.' : 'Сохранение отменено.');
  };

  const exportMarkdown = async () => {
    const markdown = sortedEntries
      .map((entry) => {
        const section = sectionById.get(entry.sectionId);
        const heading = `# ${entry.title.trim() || 'Без названия'}`;
        const meta = [
          section?.name ? `Раздел: ${section.name}` : null,
          entry.tags.length > 0 ? entry.tags.map((tag) => `#${tag}`).join(' ') : null,
          `Обновлено: ${formatDate(entry.updatedAt)}`,
        ]
          .filter(Boolean)
          .join(' · ');
        const body = entry.content || htmlToText(entry.contentHtml);
        return `${heading}\n\n_${meta}_\n\n${body.trim()}\n`;
      })
      .join('\n---\n\n');
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const saved = await saveBlobFile(
      blob,
      `atelier-diary-${new Date().toISOString().slice(0, 10)}.md`
    );
    showNotice(saved ? 'Дневник экспортирован в Markdown.' : 'Сохранение отменено.');
  };

  const importFile = async (file: File) => {
    try {
      const raw = JSON.parse(await file.text());
      const parsed = parseDiaryWorkspace(raw);
      if (!parsed) {
        showNotice('Файл не похож на резервную копию дневника.');
        return;
      }
      store.replaceWorkspace(parsed);
      showNotice(`Дневник восстановлен: записей ${parsed.entries.length}.`);
    } catch {
      showNotice('Не удалось прочитать файл резервной копии.');
    }
  };

  const addQuickTask = () => {
    if (!quickTaskDraft.trim()) return;
    store.addQuickTask(quickTaskDraft);
    setQuickTaskDraft('');
  };

  const statCard = (label: string, value: string | number, hint?: string) => (
    <div className="rounded-xl border border-[#E1DFDD] bg-white px-4 py-3">
      <div className="text-[11px] font-medium uppercase tracking-wide text-[#787A74]">
        {label}
      </div>
      <div className="mt-0.5 text-2xl font-semibold tabular-nums text-[#181917]">{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-[#605E5C]">{hint}</div>}
    </div>
  );

  const navButtonClass = (tab: DiaryBackstageTab) =>
    `flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap text-left ${
      activeTab === tab
        ? 'bg-white/22 text-white font-semibold'
        : 'text-white/85 hover:bg-white/10 hover:text-white'
    }`;

  const renderContent = () => {
    if (activeTab === 'home') {
      return (
        <>
          <div className="border-b border-[#E1DFDD] pb-4">
            <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">
              {studioName?.trim() ? `${studioName.trim()} · Дневник` : 'Дневник'}
            </h1>
            <p className="mt-1 text-sm text-[#605E5C]">
              Личное пространство для записей, задач и идей. Всё хранится локально на вашем ПК.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {statCard('Записи', workspace.entries.length, `${workspace.sections.length} разделов`)}
            {statCard('Записные книжки', workspace.notebooks.length)}
            {statCard('Задачи', `${tasksDone}/${tasksTotal}`, 'выполнено')}
            {statCard('Карточки доски', workspace.boardCards.length)}
          </div>

          <SectionCard
            icon={<Sparkles className="h-5 w-5" />}
            title="Быстрый доступ"
            subtitle="Открыть нужный раздел дневника."
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  { tab: 'notes' as const, label: 'Записи', icon: <BookOpen className="h-4 w-4" /> },
                  { tab: 'tasks' as const, label: 'Задачи', icon: <CheckSquare className="h-4 w-4" /> },
                  { tab: 'board' as const, label: 'Доска', icon: <Columns3 className="h-4 w-4" /> },
                  { tab: 'search' as const, label: 'Поиск', icon: <Search className="h-4 w-4" /> },
                ] as const
              ).map((item) => (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => {
                    onOpenMainTab(item.tab);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-3 py-2 text-xs font-medium text-[#323130] transition-colors hover:border-[var(--theme-accent)] hover:bg-white hover:text-[var(--theme-accent)]"
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            icon={<Clock className="h-5 w-5" />}
            title="Недавние записи"
            subtitle="Последние изменённые страницы дневника."
            action={
              <button
                type="button"
                onClick={() => setActiveTab('open')}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--theme-accent)] hover:underline"
              >
                Все записи
                <ChevronRight className="h-3 w-3" />
              </button>
            }
          >
            <div className="space-y-1.5">
              {sortedEntries.slice(0, 6).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => openEntry(entry.id)}
                  className="flex w-full items-start gap-2.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-2 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8]"
                >
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--theme-accent)]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-[#181917]">
                      {entry.title.trim() || 'Без названия'}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-[#605E5C]">
                      {sectionById.get(entry.sectionId)?.name ?? 'Раздел'} · {entryPreview(entry)}
                    </span>
                  </span>
                  <span className="shrink-0 text-[10px] tabular-nums text-[#9A9C96]">
                    {formatDate(entry.updatedAt)}
                  </span>
                </button>
              ))}
              {sortedEntries.length === 0 && (
                <div className="rounded-lg border border-dashed border-[#D2D0CE] px-4 py-8 text-center text-xs text-[#605E5C]">
                  Записей пока нет.
                </div>
              )}
            </div>
          </SectionCard>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--theme-accent-hover)]"
          >
            Продолжить работу
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </>
      );
    }

    if (activeTab === 'create') {
      return (
        <>
          <div className="border-b border-[#E1DFDD] pb-4">
            <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">Создать</h1>
            <p className="mt-1 text-sm text-[#605E5C]">Новые страницы, разделы и книжки дневника.</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ActionTile
              icon={<FilePlus2 className="h-4 w-4" />}
              title="Новая запись"
              description="Создать страницу в текущем разделе и открыть её."
              onClick={() => {
                store.addEntry();
                onOpenMainTab('notes');
                onClose();
              }}
            />
            <ActionTile
              icon={<NotebookPen className="h-4 w-4" />}
              title="Новая записная книжка"
              description="Добавить отдельную книжку со своим первым разделом."
              onClick={() => {
                store.addNotebook();
                onOpenMainTab('notes');
                onClose();
              }}
            />
            <ActionTile
              icon={<Tag className="h-4 w-4" />}
              title="Новый раздел"
              description="Добавить раздел в текущую записную книжку."
              onClick={() => {
                store.addSection();
                onOpenMainTab('notes');
                onClose();
              }}
            />
            <ActionTile
              icon={<Search className="h-4 w-4" />}
              title="Поиск по дневнику"
              description="Найти запись по заголовку, тексту или тегу."
              onClick={() => {
                onOpenMainTab('search');
                onClose();
              }}
            />
          </div>

          <SectionCard
            icon={<CheckSquare className="h-5 w-5" />}
            title="Быстрые задачи"
            subtitle="Задачи на лету, без привязки к записи."
          >
            <div className="flex items-center gap-1.5">
              <input
                value={quickTaskDraft}
                onChange={(e) => setQuickTaskDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addQuickTask();
                  }
                }}
                placeholder="Новая задача..."
                className="h-9 min-w-0 flex-1 rounded-lg border border-[#D2D0CE] bg-white px-2.5 text-xs focus:border-[var(--theme-accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={addQuickTask}
                className="inline-flex h-9 items-center gap-1 rounded-lg bg-[var(--theme-accent)] px-3 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
              >
                <Plus className="h-3 w-3" />
                Добавить
              </button>
            </div>
            <div className="mt-3 space-y-1">
              {workspace.quickTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-2 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1.5"
                >
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => store.toggleQuickTask(task.id)}
                    className="accent-[var(--theme-accent)]"
                  />
                  <span
                    className={`min-w-0 flex-1 truncate text-xs ${
                      task.done ? 'text-[#9A9C96] line-through' : 'text-[#252423]'
                    }`}
                  >
                    {task.text}
                  </span>
                  <button
                    type="button"
                    onClick={() => store.deleteQuickTask(task.id)}
                    className="rounded p-0.5 text-[#9A9C96] hover:text-[#B91C1C]"
                    aria-label="Удалить задачу"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {workspace.quickTasks.length === 0 && (
                <p className="text-[11px] text-[#9A9C96]">Быстрых задач пока нет.</p>
              )}
            </div>
          </SectionCard>

          <SectionCard
            icon={<FileText className="h-5 w-5" />}
            title="Быстрая заметка"
            subtitle="Черновая мысль, которая сохраняется автоматически."
          >
            <textarea
              value={workspace.quickNote}
              onChange={(e) => store.setQuickNote(e.target.value)}
              placeholder="Мысль, идея, задача на лету..."
              className="h-28 w-full resize-none rounded-lg border border-[#D2D0CE] bg-[#FEF9C3]/60 px-3 py-2 text-xs text-[#252423] placeholder:text-[#787A74] focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </SectionCard>
        </>
      );
    }

    if (activeTab === 'open') {
      return (
        <>
          <div className="border-b border-[#E1DFDD] pb-4">
            <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">Открыть</h1>
            <p className="mt-1 text-sm text-[#605E5C]">
              Разделы и страницы дневника. Всё хранится в этом приложении.
            </p>
          </div>

          <SectionCard
            icon={<NotebookPen className="h-5 w-5" />}
            title="Записные книжки и разделы"
            subtitle="Нажмите на раздел, чтобы открыть его страницы."
          >
            <div className="space-y-3">
              {workspace.notebooks.map((notebook) => {
                const sections = workspace.sections.filter(
                  (section) => section.notebookId === notebook.id
                );
                return (
                  <div key={notebook.id}>
                    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#787A74]">
                      {notebook.name}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sections.map((section) => {
                        const count = workspace.entries.filter(
                          (entry) => entry.sectionId === section.id
                        ).length;
                        return (
                          <button
                            key={section.id}
                            type="button"
                            onClick={() => openSection(section.id)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#D2D0CE] bg-white px-2.5 py-1 text-[11px] font-medium text-[#323130] transition-colors hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: section.color }}
                            />
                            {section.name}
                            <span className="tabular-nums text-[#9A9C96]">{count}</span>
                          </button>
                        );
                      })}
                      {sections.length === 0 && (
                        <span className="text-[11px] text-[#9A9C96]">Разделов нет.</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard
            icon={<Search className="h-5 w-5" />}
            title="Все страницы"
            subtitle="Поиск по заголовку, тексту и тегам."
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Найти страницу..."
                className="h-9 w-full rounded-lg border border-[#D2D0CE] bg-white pl-8 pr-3 text-xs focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>
            <div className="mt-2 text-[11px] tabular-nums text-[#9A9C96]">
              Найдено: {filteredEntries.length}
            </div>
            <div className="mt-1 max-h-[340px] space-y-1 overflow-y-auto pr-0.5">
              {filteredEntries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => openEntry(entry.id)}
                  className="flex w-full items-start gap-2 rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-2 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8]"
                >
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-[#181917]">
                      {entry.title.trim() || 'Без названия'}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-[#605E5C]">
                      {sectionById.get(entry.sectionId)?.name ?? 'Раздел'} · {entryPreview(entry)}
                    </span>
                  </span>
                  <span className="shrink-0 text-[10px] tabular-nums text-[#9A9C96]">
                    {formatDate(entry.updatedAt)}
                  </span>
                </button>
              ))}
              {filteredEntries.length === 0 && (
                <div className="rounded-lg border border-dashed border-[#D2D0CE] px-4 py-8 text-center text-xs text-[#605E5C]">
                  Ничего не найдено.
                </div>
              )}
            </div>
          </SectionCard>
        </>
      );
    }

    if (activeTab === 'save') {
      return (
        <>
          <div className="border-b border-[#E1DFDD] pb-4">
            <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">Сохранить и экспорт</h1>
            <p className="mt-1 text-sm text-[#605E5C]">
              Дневник сохраняется автоматически при каждом изменении.
            </p>
          </div>

          <SectionCard
            icon={
              store.saveError ? (
                <AlertTriangle className="h-5 w-5 text-[#B91C1C]" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-[#107C10]" />
              )
            }
            title={store.saveError ? 'Не удалось сохранить' : 'Автосохранение включено'}
            subtitle={store.saveError ?? 'Локальное хранилище приложения (localStorage).'}
          >
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-[#EAEAE6] bg-[#FAF9F8] px-3.5 py-2.5 text-[11px] text-[#605E5C]">
              <span className="inline-flex items-center gap-1.5">
                <HardDrive className="h-3.5 w-3.5" />
                Хранилище: локально на ПК
              </span>
              <span className="inline-flex items-center gap-1.5">
                {store.saveState.status === 'saving' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                Последнее сохранение:{' '}
                {store.saveState.at
                  ? new Intl.DateTimeFormat('ru-RU', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    }).format(new Date(store.saveState.at))
                  : 'ещё не было'}
              </span>
            </div>
          </SectionCard>

          <SectionCard
            icon={<Download className="h-5 w-5" />}
            title="Экспорт"
            subtitle="Сохранить содержимое дневника в файл."
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => void exportJson()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs font-medium text-[#323130] transition-colors hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
              >
                <FileJson className="h-3.5 w-3.5" />
                Копия дневника (JSON)
              </button>
              <button
                type="button"
                onClick={() => void exportMarkdown()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs font-medium text-[#323130] transition-colors hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
              >
                <FileText className="h-3.5 w-3.5" />
                Экспорт в Markdown
              </button>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-[#787A74]">
              В JSON-копию попадает текст, задачи, теги, пометки и метаданные вложений. Медиафайлы
              (картинки, музыка, рисунки) хранятся отдельно в IndexedDB и в текстовый экспорт не
              входят.
            </p>
          </SectionCard>
        </>
      );
    }

    if (activeTab === 'backup') {
      return (
        <>
          <div className="border-b border-[#E1DFDD] pb-4">
            <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">Резервная копия</h1>
            <p className="mt-1 text-sm text-[#605E5C]">
              Сохранить дневник в файл или восстановить из ранее сохранённой копии.
            </p>
          </div>

          <SectionCard
            icon={<Download className="h-5 w-5" />}
            title="Создать резервную копию"
            subtitle="Скачать все записи, разделы, задачи и доску одним JSON-файлом."
          >
            <button
              type="button"
              onClick={() => void exportJson()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--theme-accent-hover)]"
            >
              <Download className="h-3.5 w-3.5" />
              Сохранить копию
            </button>
          </SectionCard>

          <SectionCard
            icon={<Upload className="h-5 w-5" />}
            title="Восстановить из копии"
            subtitle="Текущий дневник будет заменён содержимым файла."
          >
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-white px-3.5 py-2 text-xs font-medium text-[#323130] transition-colors hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
            >
              <Upload className="h-3.5 w-3.5" />
              Выбрать файл JSON
            </button>
          </SectionCard>

          <SectionCard
            icon={<RotateCcw className="h-5 w-5" />}
            title="Сбросить дневник"
            subtitle="Вернуть демо-состояние с одной записной книжкой. Действие необратимо."
          >
            <button
              type="button"
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true);
                  return;
                }
                store.resetWorkspace();
                setConfirmReset(false);
                showNotice('Дневник сброшен к демо-состоянию.');
              }}
              onBlur={() => setConfirmReset(false)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                confirmReset
                  ? 'border-[#B91C1C] bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                  : 'border-[#E1DFDD] bg-white text-[#B91C1C] hover:border-[#B91C1C] hover:bg-[#FEF2F2]'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {confirmReset ? 'Нажмите ещё раз, чтобы сбросить' : 'Сбросить дневник'}
            </button>
          </SectionCard>
        </>
      );
    }

    if (activeTab === 'settings') {
      return (
        <>
          <div className="border-b border-[#E1DFDD] pb-4">
            <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">Параметры</h1>
            <p className="mt-1 text-sm text-[#605E5C]">
              Внешний вид приложения. Настройки общие для мастерской, Сценариума и дневника.
            </p>
          </div>

          <SectionCard
            icon={<Sun className="h-5 w-5" />}
            title="Оформление"
            subtitle="Светлая или тёмная тема интерфейса."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    mode: 'light' as const,
                    title: 'Светлая',
                    description: 'Классическая светлая тема',
                    icon: <Sun className="h-4 w-4" />,
                  },
                  {
                    mode: 'dark' as const,
                    title: 'Тёмная',
                    description: 'Тёмная тема для работы вечером',
                    icon: <Moon className="h-4 w-4" />,
                  },
                ] as const
              ).map((option) => {
                const active = colorMode === option.mode;
                return (
                  <button
                    key={option.mode}
                    type="button"
                    onClick={() => onChangeColorMode(option.mode)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                      active
                        ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                        : 'border-[#E1DFDD] bg-[#FAF9F8] hover:bg-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? 'bg-[var(--theme-accent)] text-white'
                            : 'bg-white text-[#605E5C]'
                        }`}
                      >
                        {option.icon}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[#181917]">
                          {option.title}
                        </span>
                        <span className="block text-[11px] text-[#605E5C]">
                          {option.description}
                        </span>
                      </span>
                    </span>
                    {active && <Check className="h-4 w-4 shrink-0 text-[var(--theme-accent)]" />}
                  </button>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard
            icon={<Palette className="h-5 w-5" />}
            title="Цвет темы"
            subtitle="Основной акцентный цвет интерфейса."
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {THEME_COLOR_OPTIONS.map((option) => {
                const active = themeColor === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => onChangeThemeColor(option.key)}
                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] font-semibold text-[#181917]'
                        : 'border-[#E1DFDD] bg-white text-[#323130] hover:bg-[#FAF9F8]'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                      style={{ backgroundColor: option.hex }}
                    />
                    <span className="min-w-0 flex-1 truncate">{option.labelRu}</span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />}
                  </button>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard
            icon={<Tag className="h-5 w-5" />}
            title="Язык и валюта"
            subtitle="Приложение работает офлайн на русском языке с валютами в рублях."
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-[#EAEAE6] bg-[#FAF9F8] px-3.5 py-2.5 text-xs">
                <span className="text-[#605E5C]">Язык интерфейса</span>
                <span className="font-semibold text-[#181917]">Русский</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#EAEAE6] bg-[#FAF9F8] px-3.5 py-2.5 text-xs">
                <span className="text-[#605E5C]">Валюта</span>
                <span className="font-semibold text-[#181917]">₽ (RUB)</span>
              </div>
            </div>
          </SectionCard>
        </>
      );
    }

    return (
      <>
        <div className="border-b border-[#E1DFDD] pb-4">
          <h1 className="text-2xl font-bold text-[#181917] sm:text-3xl">О программе</h1>
          <p className="mt-1 text-sm text-[#605E5C]">Ателье Эссенций — личное рабочее пространство.</p>
        </div>

        <section className="overflow-hidden rounded-xl border border-[#E1DFDD] bg-white">
          <div className="bg-[var(--theme-accent)] px-6 py-8 text-white">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-white/75">
              <FlaskConical className="h-3.5 w-3.5" />
              Atelier Essences
            </div>
            <div className="mt-2 text-2xl font-semibold">Ателье Эссенций</div>
            <div className="mt-1 text-xs text-white/80">
              Версия 1.0.0 · портативное настольное приложение
            </div>
          </div>
          <div className="space-y-3 px-6 py-5 text-xs leading-relaxed text-[#605E5C]">
            <p>
              Парфюмерная студия с модулями <span className="font-semibold text-[#323130]">Мастерская</span>,{' '}
              <span className="font-semibold text-[#323130]">Сценариум</span> и{' '}
              <span className="font-semibold text-[#323130]">Дневник</span>.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                { icon: <Feather className="h-4 w-4" />, label: 'Сценариум', hint: 'сценарии и медиа' },
                { icon: <BookOpen className="h-4 w-4" />, label: 'Дневник', hint: 'записи и задачи' },
                { icon: <HardDrive className="h-4 w-4" />, label: 'Локально', hint: 'данные на ПК' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2 rounded-lg border border-[#EAEAE6] bg-[#FAF9F8] px-3 py-2"
                >
                  <span className="text-[var(--theme-accent)]">{item.icon}</span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#323130]">{item.label}</span>
                    <span className="block text-[10px] text-[#787A74]">{item.hint}</span>
                  </span>
                </div>
              ))}
            </div>
            <p>
              Приложение работает офлайн: все данные хранятся только на этом компьютере. Сборка для
              Windows на Tauri + WebView2.
            </p>
          </div>
        </section>
      </>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#FAF9F8] text-[#252423] md:flex-row"
      role="dialog"
      aria-modal="true"
    >
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void importFile(file);
          e.target.value = '';
        }}
      />

      {/* Left accent rail */}
      <aside className="flex max-h-[42vh] w-full shrink-0 flex-col overflow-hidden bg-[var(--theme-accent)] text-white md:h-full md:max-h-none md:w-64">
        <div className="shrink-0 space-y-2 border-b border-white/15 px-3.5 pb-2.5 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-medium text-white/95 transition-colors hover:bg-white/15"
          >
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/50">
              <ArrowLeft className="h-3.5 w-3.5" />
            </span>
            <span className="truncate">Вернуться к дневнику</span>
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => void exportJson()}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/25"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Экспорт</span>
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/25"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" />
              <span>Импорт</span>
            </button>
          </div>
        </div>

        <nav className="flex flex-1 gap-1 overflow-y-auto overflow-x-auto p-2 md:flex-col md:overflow-x-hidden">
          {TAB_GROUPS.map((group) => (
            <div key={group.label} className="contents md:block">
              <div className="hidden px-2 py-1.5 text-[11px] font-semibold text-white/60 md:block">
                {group.label}
              </div>
              {group.tabs.map((tabKey) => {
                const item = TAB_ITEMS.find((entry) => entry.tab === tabKey);
                if (!item) return null;
                const Icon = item.icon;
                return (
                  <button
                    key={item.tab}
                    type="button"
                    onClick={() => setActiveTab(item.tab)}
                    className={navButtonClass(item.tab)}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-90" />
                      <span className="truncate">{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
          <div className="md:hidden flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onReturnToStudio}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/12 hover:bg-white/22 px-2.5 py-1.5 text-xs font-medium text-white transition-colors"
            >
              <FlaskConical className="h-3.5 w-3.5 shrink-0 opacity-90" />
              <span>{studioName?.trim() || 'Мастерская'}</span>
              <ArrowLeftRight className="h-3 w-3 shrink-0 opacity-80" />
            </button>
            {onOpenScenars && (
              <button
                type="button"
                onClick={onOpenScenars}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/12 hover:bg-white/22 px-2.5 py-1.5 text-xs font-medium text-white transition-colors"
              >
                <Feather className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span>Сценариум</span>
                <ArrowLeftRight className="h-3 w-3 shrink-0 opacity-80" />
              </button>
            )}
            {onOpenDoska && (
              <button
                type="button"
                onClick={onOpenDoska}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/12 hover:bg-white/22 px-2.5 py-1.5 text-xs font-medium text-white transition-colors"
              >
                <LayoutGrid className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span>Доска</span>
                <ArrowLeftRight className="h-3 w-3 shrink-0 opacity-80" />
              </button>
            )}
          </div>
        </nav>

        <div className="hidden md:flex shrink-0 flex-col border-t border-white/15">
          <div className="px-2.5 pt-2 pb-1.5 space-y-1">
            <button
              type="button"
              onClick={onReturnToStudio}
              title={`Переключиться в «${studioName?.trim() || 'Мастерская'}»`}
              className="w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium bg-white/12 hover:bg-white/22 text-white transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <FlaskConical className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span className="truncate">{studioName?.trim() || 'Мастерская'}</span>
              </span>
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
            </button>
            {onOpenScenars && (
              <button
                type="button"
                onClick={onOpenScenars}
                title="Переключиться в «Сценариум»"
                className="w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium bg-white/12 hover:bg-white/22 text-white transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Feather className="h-3.5 w-3.5 shrink-0 opacity-90" />
                  <span className="truncate">Сценариум</span>
                </span>
                <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
              </button>
            )}
            {onOpenDoska && (
              <button
                type="button"
                onClick={onOpenDoska}
                title="Переключиться в «Доску»"
                className="w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium bg-white/12 hover:bg-white/22 text-white transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0 opacity-90" />
                  <span className="truncate">Доска</span>
                </span>
                <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 px-4 py-2 border-t border-white/10 text-[11px] text-white/75">
            <span className="font-medium text-white/95 truncate inline-flex items-center gap-1.5">
              <BookOpen className="h-3 w-3 shrink-0 opacity-90" />
              Дневник
            </span>
            <span className="font-mono tabular-nums shrink-0">
              {store.workspace.notebooks.length} · {store.workspace.sections.length} ·{' '}
              {store.workspace.entries.length}
            </span>
          </div>
        </div>
      </aside>

      {/* Content */}
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl space-y-4 px-5 py-6 sm:px-8 sm:py-8">
          {notice && (
            <div className="rounded-lg border border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] px-3.5 py-2 text-xs font-medium text-[var(--theme-accent-ink)]">
              {notice}
            </div>
          )}
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
