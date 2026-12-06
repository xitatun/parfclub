import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Columns3,
  Database,
  Feather,
  FilePlus2,
  FlaskConical,
  HardDrive,
  Loader2,
  Moon,
  RefreshCw,
  Search,
  StickyNote,
  Sun,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ColorMode, ThemeColorKey } from '../../types/perfume';
import type { DiaryStore } from '../hooks/useDiaryStore';
import { useDiaryStore } from '../hooks/useDiaryStore';
import { DiaryBackstage, type DiaryBackstageTab } from './DiaryBackstage';
import { DiaryBoard } from './DiaryBoard';
import { DiaryNotebook } from './DiaryNotebook';
import { useDiaryRibbonChildren } from './DiaryRibbonPortal';
import { DiarySearchView } from './DiarySearchView';
import { DiaryTasksView } from './DiaryTasksView';

type DiaryTab = 'notes' | 'tasks' | 'board' | 'search';

interface DiaryAppProps {
  studioName?: string;
  onReturnToStudio: () => void;
  themeColor: ThemeColorKey;
  colorMode: ColorMode;
  onChangeThemeColor: (color: ThemeColorKey) => void;
  onChangeColorMode: (mode: ColorMode) => void;
  onOpenScenars?: () => void;
}

function DiaryRibbonStrip() {
  const children = useDiaryRibbonChildren();
  return (
    <div className="flex min-h-[42px] items-center gap-2 overflow-x-auto border-b border-[#E1DFDD] bg-white px-4 py-1.5 text-[#323130] no-scrollbar">
      {children.length > 0 ? (
        children
      ) : (
        <span className="text-[11px] text-[#9A9C96]">Команды для текущего раздела</span>
      )}
    </div>
  );
}

function StatusSeparator() {
  return <span className="h-3 w-px shrink-0 bg-[#D2D0CE]" aria-hidden="true" />;
}

function formatClockTime(timestamp: number | null): string | null {
  if (!timestamp) return null;
  return new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(timestamp));
}

function countWords(text: string): number {
  const plain = text
    .replace(/&nbsp;/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain ? plain.split(' ').length : 0;
}

function DiaryStatusBar({ store }: { store: DiaryStore }) {
  const { entries, quickTasks } = store.workspace;

  const { tasksDone, tasksTotal } = useMemo(() => {
    let done = 0;
    let total = 0;
    for (const entry of entries) {
      for (const task of entry.tasks) {
        total += 1;
        if (task.done) done += 1;
      }
    }
    for (const task of quickTasks) {
      total += 1;
      if (task.done) done += 1;
    }
    return { tasksDone: done, tasksTotal: total };
  }, [entries, quickTasks]);

  const words = useMemo(
    () => countWords(store.activeEntry?.content ?? ''),
    [store.activeEntry?.content]
  );

  const savedTime = formatClockTime(store.saveState.at);

  const saveLabel = store.saveError
    ? store.saveError
    : store.saveState.status === 'saving'
      ? 'Сохранение…'
      : savedTime
        ? `Сохранено в ${savedTime}`
        : 'Сохранено локально';

  return (
    <div className="flex min-h-7 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#D2D0CE] bg-[#F3F2F1] px-3 py-1 text-[11px] text-[#605E5C]">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="whitespace-nowrap">
          Записей:{' '}
          <span className="font-semibold tabular-nums text-[#323130]">{entries.length}</span>
        </span>
        <StatusSeparator />
        <span className="whitespace-nowrap">
          Задач:{' '}
          <span className="font-semibold tabular-nums text-[#323130]">
            {tasksDone}/{tasksTotal}
          </span>
        </span>
        <StatusSeparator />
        <span className="whitespace-nowrap">
          Слов: <span className="font-semibold tabular-nums text-[#323130]">{words}</span>
        </span>
        <StatusSeparator />
        <span className="min-w-0 max-w-[340px] truncate">
          {store.activeSection ? (
            <>
              Раздел:{' '}
              <span className="font-medium text-[#323130]">{store.activeSection.name}</span>
            </>
          ) : (
            'Раздел не выбран'
          )}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span
          className={`inline-flex items-center gap-1 whitespace-nowrap ${
            store.saveError ? 'text-[#B91C1C]' : ''
          }`}
        >
          {store.saveError ? (
            <AlertCircle className="h-3 w-3" />
          ) : store.saveState.status === 'saving' ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <CheckCircle2 className="h-3 w-3 text-[#107C10]" />
          )}
          {saveLabel}
        </span>
        <StatusSeparator />
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <HardDrive className="h-3 w-3" />
          Локальное хранилище
        </span>
        <StatusSeparator />
        <span className="whitespace-nowrap">Русский — Дневник</span>
      </div>
    </div>
  );
}

export function DiaryApp({
  studioName,
  onReturnToStudio,
  colorMode,
  onChangeColorMode,
  themeColor,
  onChangeThemeColor,
  onOpenScenars,
}: DiaryAppProps) {
  const store = useDiaryStore();
  const [tab, setTab] = useState<DiaryTab>('notes');
  const [quickNoteOpen, setQuickNoteOpen] = useState(false);
  const [backstageOpen, setBackstageOpen] = useState(false);
  const [backstageTab, setBackstageTab] = useState<DiaryBackstageTab>('home');

  const tasksCount =
    store.workspace.entries.reduce((sum, entry) => sum + entry.tasks.length, 0) +
    store.workspace.quickTasks.length;

  const savedTime = formatClockTime(store.saveState.at);
  const saveLabel = store.saveError
    ? store.saveError
    : store.saveState.status === 'saving'
      ? 'Сохранение…'
      : savedTime
        ? `Сохранено в ${savedTime}`
        : 'Сохранено локально';

  const title = studioName?.trim() ? `${studioName.trim()} — Дневник` : 'Дневник';

  const openBackstage = (nextTab: DiaryBackstageTab) => {
    setBackstageTab(nextTab);
    setBackstageOpen(true);
  };

  const tabBtnClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-t-md border-t-2 border-x transition-colors whitespace-nowrap shrink-0 ${
      active
        ? 'border-t-[var(--theme-accent)] border-x-[#D2D0CE] bg-white text-[var(--theme-accent)] font-semibold -mb-px pb-[7px] relative z-10'
        : 'border-transparent text-[#4B4D48] font-medium hover:bg-white/75 hover:text-[#181917]'
    }`;

  const workspaceLinkClass =
    'inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-white/90 transition-colors hover:bg-white/15 hover:text-white whitespace-nowrap shrink-0';

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#EAE9E7] text-[#252423]">
      {/* Level 1: blue title bar (studio style) */}
      <div className="flex min-h-10 items-center justify-between gap-2 bg-[var(--theme-accent)] px-3 py-1.5 text-white transition-colors sm:gap-4">
        <div className="flex min-w-0 shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => openBackstage('home')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/30"
          >
            Файл
          </button>

          <span className="mx-0.5 hidden h-4 w-px bg-white/25 sm:inline-block" aria-hidden="true" />

          <button
            type="button"
            onClick={() => store.addEntry()}
            title="Новая запись"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/30"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Новая запись</span>
          </button>

          <span className="mx-0.5 hidden h-4 w-px bg-white/25 sm:inline-block" aria-hidden="true" />

          <button
            type="button"
            onClick={() => openBackstage('save')}
            title="Статус сохранения и экспорт"
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded px-2 py-1 text-[11px] font-medium transition-colors ${
              store.saveError
                ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            {store.saveError ? (
              <AlertTriangle className="h-3 w-3 shrink-0" />
            ) : store.saveState.status === 'saving' ? (
              <RefreshCw className="h-3 w-3 shrink-0 animate-spin" />
            ) : (
              <Database className="h-3 w-3 shrink-0 opacity-90" />
            )}
            <span className="max-w-[190px] truncate">{saveLabel}</span>
          </button>

          <span className="mx-0.5 hidden h-4 w-px bg-white/25 sm:inline-block" aria-hidden="true" />

          <div className="flex items-center gap-0.5">
            <button type="button" onClick={onReturnToStudio} className={workspaceLinkClass}>
              <FlaskConical className="h-3 w-3 shrink-0" />
              <span className="hidden md:inline max-w-[130px] truncate">Мастерская</span>
            </button>
            {onOpenScenars && (
              <button type="button" onClick={onOpenScenars} className={workspaceLinkClass}>
                <Feather className="h-3 w-3 shrink-0" />
                <span className="hidden md:inline">Сценариум</span>
              </button>
            )}
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[var(--theme-accent)] shadow-xs">
              <BookOpen className="h-3 w-3 shrink-0" />
              <span className="hidden max-w-[130px] truncate md:inline">Дневник</span>
            </span>
          </div>
        </div>

        {/* Centered document title */}
        <div className="min-w-0 flex-1 text-center">
          <span className="hidden truncate text-xs font-medium text-white/95 lg:block">{title}</span>
        </div>

        {/* Right controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setQuickNoteOpen((v) => !v)}
            title="Быстрая заметка"
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
              quickNoteOpen
                ? 'bg-white/25 text-white'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <StickyNote className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Заметка</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeColorMode(colorMode === 'dark' ? 'light' : 'dark')}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-white/95 transition-colors hover:bg-white/15"
            title="Сменить тему"
            aria-label="Сменить тему"
          >
            {colorMode === 'dark' ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
            <span className="hidden xl:inline">
              {colorMode === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            </span>
          </button>
        </div>
      </div>

      {/* Level 2: tabs */}
      <div className="flex items-end gap-0.5 overflow-x-auto border-b border-[#E1DFDD] bg-[#F3F2F1] px-3 pt-1.5 no-scrollbar">
        <button type="button" onClick={() => setTab('notes')} className={tabBtnClass(tab === 'notes')}>
          <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>Записи</span>
          <span className="font-mono text-[10.5px] tabular-nums opacity-65">
            {store.workspace.entries.length}
          </span>
        </button>
        <button type="button" onClick={() => setTab('tasks')} className={tabBtnClass(tab === 'tasks')}>
          <CheckSquare className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>Задачи</span>
          <span className="font-mono text-[10.5px] tabular-nums opacity-65">{tasksCount}</span>
        </button>
        <button type="button" onClick={() => setTab('board')} className={tabBtnClass(tab === 'board')}>
          <Columns3 className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>Доска</span>
          <span className="font-mono text-[10.5px] tabular-nums opacity-65">
            {store.workspace.boardCards.length}
          </span>
        </button>
        <button type="button" onClick={() => setTab('search')} className={tabBtnClass(tab === 'search')}>
          <Search className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>Поиск</span>
        </button>
      </div>

      {/* Level 3: contextual ribbon */}
      <DiaryRibbonStrip />

      {/* Level 4: content */}
      <main className="min-h-0 flex-1 overflow-hidden bg-white">
        {tab === 'notes' && <DiaryNotebook store={store} />}
        {tab === 'tasks' && (
          <DiaryTasksView
            store={store}
            onOpenEntry={(entryId) => {
              store.selectEntry(entryId);
              setTab('notes');
            }}
          />
        )}
        {tab === 'board' && <DiaryBoard store={store} />}
        {tab === 'search' && (
          <DiarySearchView
            store={store}
            onOpenEntry={(entryId) => {
              store.selectEntry(entryId);
              setTab('notes');
            }}
          />
        )}
      </main>

      <DiaryStatusBar store={store} />

      {quickNoteOpen && (
        <div className="fixed bottom-10 right-4 z-40 w-[320px] overflow-hidden rounded-xl border border-[#D2D0CE] bg-[#FEF9C3] shadow-2xl">
          <div className="flex items-center justify-between gap-2 border-b border-black/10 px-3 py-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#323130]">
              <StickyNote className="h-3.5 w-3.5" />
              Быстрая заметка
            </span>
            <button
              type="button"
              onClick={() => setQuickNoteOpen(false)}
              className="rounded p-0.5 text-[#605E5C] hover:bg-black/10"
              aria-label="Закрыть"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <textarea
            value={store.workspace.quickNote}
            onChange={(e) => store.setQuickNote(e.target.value)}
            placeholder="Мысль, идея, задача на лету..."
            className="h-40 w-full resize-none bg-transparent px-3 py-2 text-xs text-[#252423] placeholder:text-[#787A74] focus:outline-none"
          />
        </div>
      )}

      {backstageOpen && (
        <DiaryBackstage
          initialTab={backstageTab}
          onClose={() => setBackstageOpen(false)}
          store={store}
          studioName={studioName}
          themeColor={themeColor}
          colorMode={colorMode}
          onChangeThemeColor={onChangeThemeColor}
          onChangeColorMode={onChangeColorMode}
          onReturnToStudio={() => {
            setBackstageOpen(false);
            onReturnToStudio();
          }}
          onOpenMainTab={(nextTab) => setTab(nextTab)}
          onOpenScenars={
            onOpenScenars
              ? () => {
                  setBackstageOpen(false);
                  onOpenScenars();
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
