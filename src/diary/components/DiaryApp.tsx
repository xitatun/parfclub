import {
  AlertCircle,
  AlertTriangle,
  AlignLeft,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Columns3,
  Database,
  DatabaseBackup,
  Download,
  Eye,
  FilePlus2,
  FileText,
  FolderPlus,
  Grid2x2,
  HardDrive,
  History,
  ListTree,
  Loader2,
  Moon,
  PanelLeft,
  Redo2,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  Square,
  StickyNote,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { THEME_COLOR_OPTIONS } from '../../data/i18n';
import type { ColorMode, ThemeColorKey } from '../../types/perfume';
import type { DiaryStore } from '../hooks/useDiaryStore';
import { useDiaryStore } from '../hooks/useDiaryStore';
import { DiaryBackstage, type DiaryBackstageTab } from './DiaryBackstage';
import { DiaryBoard } from './DiaryBoard';
import { DiaryNotebook } from './DiaryNotebook';
import { useDiaryRibbonChildren } from './DiaryRibbonPortal';
import { DiarySearchView } from './DiarySearchView';
import { DiaryTasksView } from './DiaryTasksView';
import {
  describeDiarySessionStep,
  DiaryVersionHistoryPane,
} from './DiaryVersionHistoryPane';

type DiaryTab = 'notes' | 'tasks' | 'board' | 'search';
type DiaryRibbonMode = 'context' | 'view' | 'studio';

export type DiaryPaperStyle = 'blank' | 'ruled' | 'grid';
export type DiaryPagesGroupBy = 'date' | 'tag' | 'none';

export interface DiaryViewSettings {
  showSectionsPane: boolean;
  showPagesPane: boolean;
  paperStyle: DiaryPaperStyle;
  pagesGroupBy: DiaryPagesGroupBy;
  sortOrder: 'desc' | 'asc';
}

const DIARY_VIEW_SETTINGS_KEY = 'atelier_diary_view_v1';

const DEFAULT_DIARY_VIEW_SETTINGS: DiaryViewSettings = {
  showSectionsPane: true,
  showPagesPane: true,
  paperStyle: 'blank',
  pagesGroupBy: 'date',
  sortOrder: 'desc',
};

function loadDiaryViewSettings(): DiaryViewSettings {
  try {
    const raw = localStorage.getItem(DIARY_VIEW_SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_DIARY_VIEW_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // fallback to defaults
  }
  return DEFAULT_DIARY_VIEW_SETTINGS;
}

interface DiaryAppProps {
  studioName?: string;
  onReturnToStudio: () => void;
  themeColor: ThemeColorKey;
  colorMode: ColorMode;
  onChangeThemeColor: (color: ThemeColorKey) => void;
  onChangeColorMode: (mode: ColorMode) => void;
  onOpenScenars?: () => void;
  onOpenDoska?: () => void;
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

function DiaryStatusBar({
  store,
  popoverOpen,
  onTogglePopover,
  onClosePopover,
  onOpenVersionsPane,
  onUndo,
  onRedo,
}: {
  store: DiaryStore;
  popoverOpen: boolean;
  onTogglePopover: () => void;
  onClosePopover: () => void;
  onOpenVersionsPane: (tab: 'versions' | 'session') => void;
  onUndo: () => void;
  onRedo: () => void;
}) {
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

  const activeName = store.activeEntry?.title?.trim() || 'Без названия';
  const versionsCount = store.activeEntry?.versions?.length ?? 0;

  return (
    <div className="relative z-20 flex min-h-7 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#D2D0CE] bg-[#F3F2F1] px-3 py-1 text-[11px] text-[#605E5C]">
      {popoverOpen && (
        <div className="absolute bottom-full left-3 z-50 mb-1.5 w-96 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-lg border border-[#D2D0CE] bg-white text-[#323130] shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b border-[#EDEBE9] bg-[#FAF9F8] px-3 py-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <History className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
              <span className="truncate text-xs font-semibold text-[#181917]">
                История правок и версий
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={onUndo}
                disabled={!store.canUndo}
                className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-0.5 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1] disabled:opacity-40"
                title="Отменить (Ctrl+Z)"
              >
                <Undo2 className="h-3 w-3" />
                <span>Отмена</span>
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!store.canRedo}
                className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-0.5 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1] disabled:opacity-40"
                title="Повторить (Ctrl+Y)"
              >
                <Redo2 className="h-3 w-3" />
                <span>Повтор</span>
              </button>
              <button
                type="button"
                onClick={onClosePopover}
                className="rounded p-1 text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]"
                aria-label="Закрыть"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="max-h-80 space-y-3 overflow-y-auto p-3">
            {store.activeEntry && (
              <div className="space-y-2 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate font-semibold text-[#181917]">{activeName}</span>
                  <span className="shrink-0 font-mono text-[10px] text-[#605E5C] tabular-nums">
                    {versionsCount} верс.
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenVersionsPane('versions');
                      onClosePopover();
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-[11px] font-medium text-[var(--theme-accent)] hover:bg-[#F3F2F1]"
                  >
                    <History className="h-3 w-3" />
                    <span>Версии страницы</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenVersionsPane('session');
                      onClosePopover();
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-[11px] font-medium text-[var(--theme-accent)] hover:bg-[#F3F2F1]"
                  >
                    <Undo2 className="h-3 w-3" />
                    <span>Шаги сессии</span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[10.5px] font-semibold text-[#605E5C] tabular-nums">
                Действия в сессии (отмена: {store.undoCount}, возврат: {store.redoCount})
              </div>
              {store.pastStates.length === 0 && store.futureStates.length === 0 ? (
                <div className="rounded border border-dashed border-[#D2D0CE] bg-[#FAF9F8] p-2.5 text-center text-[11px] text-[#605E5C]">
                  Правок в текущей сессии пока не было.
                </div>
              ) : (
                <div className="space-y-1">
                  {store.futureStates.slice(0, 4).map((snap, fIdx) => {
                    const prevSnap = fIdx === 0 ? store.workspace : store.futureStates[fIdx - 1];
                    return (
                      <button
                        key={`f-${fIdx}`}
                        type="button"
                        onClick={() => store.jumpToFuture(fIdx)}
                        className="flex w-full items-center justify-between gap-2 rounded border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1 text-left text-[11px] text-[#605E5C] hover:border-[var(--theme-accent)] hover:bg-white"
                      >
                        <span className="truncate">↪ {describeDiarySessionStep(prevSnap, snap)}</span>
                        <span className="shrink-0 font-mono text-[10px] text-[var(--theme-accent)]">
                          Вернуть
                        </span>
                      </button>
                    );
                  })}

                  <div className="flex items-center justify-between rounded bg-[var(--theme-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--theme-accent)]">
                    <span>● Текущее состояние</span>
                    <span className="font-mono text-[10px]">Активно</span>
                  </div>

                  {[...store.pastStates].reverse().slice(0, 6).map((snap, revIdx) => {
                    const actualPastIdx = store.pastStates.length - 1 - revIdx;
                    const nextSnap =
                      actualPastIdx === store.pastStates.length - 1
                        ? store.workspace
                        : store.pastStates[actualPastIdx + 1];
                    return (
                      <button
                        key={`p-${actualPastIdx}`}
                        type="button"
                        onClick={() => store.jumpToPast(actualPastIdx)}
                        className="flex w-full items-center justify-between gap-2 rounded border border-[#E1DFDD] bg-white px-2.5 py-1 text-left text-[11px] text-[#323130] hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8]"
                      >
                        <span className="truncate tabular-nums">
                          #{actualPastIdx + 1} · {describeDiarySessionStep(snap, nextSnap)}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-[var(--theme-accent)]">
                          Откатить
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="whitespace-nowrap">
          Записей:{' '}
          <span className="font-semibold tabular-nums text-[#323130]">{entries.length}</span>
        </span>
        <StatusSeparator />
        <button
          type="button"
          onClick={onTogglePopover}
          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] transition-colors whitespace-nowrap tabular-nums ${
            popoverOpen
              ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
              : 'hover:bg-[#E1DFDD] text-[#323130]'
          }`}
          title="Открыть шаги Undo/Redo и версии страницы"
        >
          <History className="h-3 w-3 text-[var(--theme-accent)]" />
          <span>
            История: {store.undoCount}/{store.redoCount} · {versionsCount} верс.
          </span>
        </button>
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

function DiaryRibbonContextContent({
  notebooksCount,
  sectionsCount,
  entriesCount,
}: {
  notebooksCount: number;
  sectionsCount: number;
  entriesCount: number;
}) {
  const portalChildren = useDiaryRibbonChildren();
  if (portalChildren.length > 0) {
    return <div className="flex flex-nowrap items-center gap-1.5 min-w-max">{portalChildren}</div>;
  }
  return (
    <div className="inline-flex items-center gap-2 text-xs text-[#605E5C]">
      <FileText className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
      <span>
        Дневник · {notebooksCount} кн. · {sectionsCount} разд. · {entriesCount} стр.
      </span>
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
  onOpenDoska,
}: DiaryAppProps) {
  const store = useDiaryStore();
  const [tab, setTab] = useState<DiaryTab>('notes');
  const [ribbonMode, setRibbonMode] = useState<DiaryRibbonMode>('context');
  const [quickNoteOpen, setQuickNoteOpen] = useState(false);
  const [historyPaneOpen, setHistoryPaneOpen] = useState(false);
  const [historyPaneTab, setHistoryPaneTab] = useState<'versions' | 'session'>('versions');
  const [statusPopoverOpen, setStatusPopoverOpen] = useState(false);
  const [backstageOpen, setBackstageOpen] = useState(false);
  const [backstageTab, setBackstageTab] = useState<DiaryBackstageTab>('home');
  const [viewSettings, setViewSettings] = useState<DiaryViewSettings>(loadDiaryViewSettings);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(DIARY_VIEW_SETTINGS_KEY, JSON.stringify(viewSettings));
    } catch {
      // ignore storage failure
    }
  }, [viewSettings]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleUndo = useCallback(() => {
    if (!store.canUndo) return;
    store.undo();
    setToast('Действие отменено');
  }, [store]);

  const handleRedo = useCallback(() => {
    if (!store.canRedo) return;
    store.redo();
    setToast('Действие возвращено');
  }, [store]);

  // Ctrl+K / Cmd+K opens Diary search; Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y undo/redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (backstageOpen) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.altKey) return;

      const keyLower = e.key.toLowerCase();
      if (keyLower === 'k' || e.code === 'KeyK') {
        e.preventDefault();
        setRibbonMode('context');
        setTab('search');
        return;
      }

      const isZ = keyLower === 'z' || e.code === 'KeyZ';
      const isY = keyLower === 'y' || e.code === 'KeyY';
      if (!isZ && !isY) return;

      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-native-undo="true"], [role="dialog"]')) return;

      const inputEl = target instanceof HTMLInputElement ? target : null;
      const textareaEl = target instanceof HTMLTextAreaElement ? target : null;
      const placeholder = inputEl?.placeholder || textareaEl?.placeholder || '';
      const isSearchInput = Boolean(
        inputEl?.type === 'search' || /поиск|search|фильтр|filter|найти/i.test(placeholder)
      );
      if (isSearchInput) return;

      if (isZ && !e.shiftKey) {
        if (!store.canUndo) return;
        e.preventDefault();
        handleUndo();
      } else if (isY || (isZ && e.shiftKey)) {
        if (!store.canRedo) return;
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [backstageOpen, store.canUndo, store.canRedo, handleUndo, handleRedo]);

  const updateViewSettings = (patch: Partial<DiaryViewSettings>) => {
    setViewSettings((prev) => ({ ...prev, ...patch }));
  };

  const tasksCount =
    store.workspace.entries.reduce((sum, entry) => sum + entry.tasks.length, 0) +
    store.workspace.quickTasks.length;

  const savedTime = formatClockTime(store.saveState.at);
  const saveTooltip = store.saveError
    ? store.saveError
    : store.saveState.status === 'saving'
      ? 'Сохранение в кеш браузера…'
      : savedTime
        ? `Сохранено в кеш (${savedTime}) · Нажмите для экспорта и резервных копий`
        : 'Сохранено локально в кеше браузера';

  const studioLabel = studioName?.trim();
  const activeEntryTitle = store.activeEntry?.title?.trim();
  const activeVersionsCount = store.activeEntry?.versions?.length ?? 0;
  const docTitle =
    tab === 'notes' && activeEntryTitle
      ? `${activeEntryTitle} — ${studioLabel ? `${studioLabel} · Дневник` : 'Дневник'}`
      : studioLabel
        ? `${studioLabel} — Дневник`
        : 'Дневник';

  const openBackstage = (nextTab: DiaryBackstageTab) => {
    setBackstageTab(nextTab);
    setBackstageOpen(true);
  };

  const activeRibbonTab =
    ribbonMode === 'view' ? 'view' : ribbonMode === 'studio' ? 'studio' : tab;

  const tabBtnClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-t-md border-t-2 border-x transition-colors whitespace-nowrap shrink-0 ${
      active
        ? 'border-t-[var(--theme-accent)] border-x-[#D2D0CE] bg-white text-[var(--theme-accent)] font-semibold -mb-px pb-[7px] relative z-10'
        : 'border-transparent text-[#4B4D48] font-medium hover:bg-white/75 hover:text-[#181917]'
    }`;

  const level3BtnClass =
    'w-[92px] h-[48px] flex flex-col items-center justify-center rounded px-1.5 py-1 text-[11px] leading-tight transition-colors shrink-0';

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#EAE9E7] text-[#252423]">
      {/* Unified Parfclub Word 3-Level Header */}
      <header className="relative z-30 shrink-0 select-none bg-[#F3F2F1] border-b border-[#D2D0CE]">
        {/* Level 1: Accent Title Bar */}
        <div className="flex min-h-10 items-center justify-between gap-2 sm:gap-4 bg-[var(--theme-accent)] px-3 py-1.5 text-white transition-colors">
          <div className="flex min-w-0 shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => openBackstage('home')}
              aria-haspopup="dialog"
              aria-expanded={backstageOpen}
              title="Меню файла: главная, создание, экспорт, переключение модулей и настройки"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/30 shrink-0"
            >
              <span>Файл</span>
            </button>

            <span className="mx-0.5 hidden h-4 w-px bg-white/25 sm:inline-block" aria-hidden="true" />

            <button
              type="button"
              onClick={() => {
                store.addEntry();
                setRibbonMode('context');
                setTab('notes');
              }}
              title="Создать новую страницу в записной книжке"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/30 shrink-0"
            >
              <FilePlus2 className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Новая страница</span>
            </button>

            <span className="mx-0.5 hidden h-4 w-px bg-white/25 sm:inline-block" aria-hidden="true" />

            <button
              type="button"
              onClick={handleUndo}
              disabled={!store.canUndo}
              className="inline-flex items-center justify-center rounded p-1.5 text-white transition-colors hover:bg-white/15 disabled:opacity-40 disabled:hover:bg-transparent shrink-0"
              title={`Отменить (Ctrl+Z)${store.undoCount > 0 ? ` · ${store.undoCount}` : ''}`}
              aria-label="Отменить"
            >
              <Undo2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={!store.canRedo}
              className="inline-flex items-center justify-center rounded p-1.5 text-white transition-colors hover:bg-white/15 disabled:opacity-40 disabled:hover:bg-transparent shrink-0"
              title={`Повторить (Ctrl+Y)${store.redoCount > 0 ? ` · ${store.redoCount}` : ''}`}
              aria-label="Повторить"
            >
              <Redo2 className="h-4 w-4" />
            </button>

            <span className="mx-0.5 hidden h-4 w-px bg-white/25 sm:inline-block" aria-hidden="true" />

            {/* Live Save Indicator Pill (matching Workshop / Scenarium) */}
            <button
              type="button"
              onClick={() => openBackstage('save')}
              title={saveTooltip}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded px-2 py-1 text-[11px] font-medium transition-colors shrink-0 ${
                store.saveError
                  ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              <span className="inline-flex items-center gap-1">
                {store.saveError ? (
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                ) : store.saveState.status === 'saving' ? (
                  <RefreshCw className="h-3 w-3 animate-spin shrink-0" />
                ) : (
                  <Database className="h-3 w-3 shrink-0 opacity-90" />
                )}
                <span className="hidden md:inline">
                  {store.saveState.status === 'saving'
                    ? 'Кеш…'
                    : store.saveError
                      ? 'Кеш!'
                      : 'Кеш'}
                </span>
                {store.saveState.status === 'saved' && !store.saveError && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#86EFAC] shrink-0" aria-hidden="true" />
                )}
              </span>

              <span className="text-white/40 hidden sm:inline" aria-hidden="true">
                ·
              </span>

              <span className="hidden sm:inline-flex items-center gap-1 text-white/85">
                <HardDrive className="h-3 w-3 shrink-0" />
                <span className="hidden md:inline">Локально</span>
              </span>
            </button>
          </div>

          {/* Centered Document Title */}
          <div className="min-w-0 flex-1 text-center">
            <span title={docTitle} className="hidden truncate text-xs font-medium text-white/95 lg:block">
              {docTitle}
            </span>
          </div>

          {/* Right Controls: Versions, Search (Ctrl+K), Quick Note, Theme Toggle */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setHistoryPaneOpen((v) => !v)}
              title="История версий и откат страницы"
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium text-white transition-colors tabular-nums ${
                historyPaneOpen ? 'bg-white/25' : 'bg-white/15 hover:bg-white/25'
              }`}
            >
              <History className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Версии</span>
              {activeVersionsCount > 0 && (
                <span className="font-mono text-[10.5px] opacity-85">({activeVersionsCount})</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setRibbonMode('context');
                setTab('search');
              }}
              className="inline-flex items-center gap-1.5 rounded bg-white/15 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
              title="Поиск по дневнику (Ctrl+K)"
              aria-label="Поиск по дневнику (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden md:inline">Поиск</span>
              <kbd className="hidden sm:inline rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] text-white/95">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setQuickNoteOpen((v) => !v)}
              title="Быстрая заметка"
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors shrink-0 ${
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
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-white/95 transition-colors hover:bg-white/15 whitespace-nowrap shrink-0"
              title={colorMode === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
              aria-label={colorMode === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            >
              {colorMode === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
              <span className="hidden xl:inline">
                {colorMode === 'dark' ? 'Светлая' : 'Тёмная'}
              </span>
            </button>
          </div>
        </div>

        {/* Level 2: Unified Word Ribbon Tab Strip */}
        <div className="flex items-end gap-0.5 overflow-x-auto overflow-y-hidden border-b border-[#E1DFDD] bg-[#F3F2F1] px-3 pt-1.5 no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setRibbonMode('context');
              setTab('notes');
            }}
            className={tabBtnClass(activeRibbonTab === 'notes')}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-80" />
            <span>Записи</span>
            <span className="font-mono text-[10.5px] tabular-nums opacity-65">
              {store.workspace.entries.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRibbonMode('context');
              setTab('tasks');
            }}
            className={tabBtnClass(activeRibbonTab === 'tasks')}
          >
            <CheckSquare className="h-3.5 w-3.5 shrink-0 opacity-80" />
            <span>Задачи</span>
            <span className="font-mono text-[10.5px] tabular-nums opacity-65">{tasksCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRibbonMode('context');
              setTab('board');
            }}
            className={tabBtnClass(activeRibbonTab === 'board')}
          >
            <Columns3 className="h-3.5 w-3.5 shrink-0 opacity-80" />
            <span>Доска</span>
            <span className="font-mono text-[10.5px] tabular-nums opacity-65">
              {store.workspace.boardCards.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRibbonMode('context');
              setTab('search');
            }}
            className={tabBtnClass(activeRibbonTab === 'search')}
          >
            <Search className="h-3.5 w-3.5 shrink-0 opacity-80" />
            <span>Поиск</span>
          </button>

          <span className="mx-1 mb-1.5 h-4 w-px bg-[#D2D0CE] shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setRibbonMode('view')}
            className={tabBtnClass(activeRibbonTab === 'view')}
          >
            <Eye className="h-3.5 w-3.5 shrink-0 opacity-80" />
            <span>Вид</span>
          </button>

          <button
            type="button"
            onClick={() => setRibbonMode('studio')}
            className={tabBtnClass(activeRibbonTab === 'studio')}
          >
            <DatabaseBackup className="h-3.5 w-3.5 shrink-0 opacity-80" />
            <span>Студия</span>
          </button>
        </div>

        {/* Level 3: Flush White Ribbon Command Strip */}
        <div className="bg-white px-4 py-1.5 text-[#323130] min-h-[42px] overflow-x-auto no-scrollbar flex items-center gap-2">
          {ribbonMode === 'view' ? (
            <div className="flex flex-nowrap items-center gap-2 min-w-max py-0.5">
              <div className="flex flex-nowrap items-center gap-1 pr-3 border-r border-[#E1DFDD]">
                <button
                  type="button"
                  onClick={() =>
                    updateViewSettings({ showSectionsPane: !viewSettings.showSectionsPane })
                  }
                  className={`${level3BtnClass} hover:bg-[#F3F2F1] ${
                    viewSettings.showSectionsPane
                      ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                      : 'text-[#323130]'
                  }`}
                >
                  <PanelLeft className="h-4 w-4 text-[var(--theme-accent)]" />
                  <span className="mt-0.5 whitespace-nowrap">Разделы</span>
                </button>

                <button
                  type="button"
                  onClick={() => updateViewSettings({ showPagesPane: !viewSettings.showPagesPane })}
                  className={`${level3BtnClass} hover:bg-[#F3F2F1] ${
                    viewSettings.showPagesPane
                      ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                      : 'text-[#323130]'
                  }`}
                >
                  <ListTree className="h-4 w-4 text-[var(--theme-accent)]" />
                  <span className="mt-0.5 whitespace-nowrap">Страницы</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewSettings(DEFAULT_DIARY_VIEW_SETTINGS)}
                  className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
                >
                  <RotateCcw className="h-4 w-4 text-[#605E5C]" />
                  <span className="mt-0.5 whitespace-nowrap">Сбросить вид</span>
                </button>
              </div>

              <div className="flex flex-nowrap items-center gap-1 pr-3 border-r border-[#E1DFDD]">
                <span className="text-xs text-[#605E5C] mr-1">Лист:</span>
                {(
                  [
                    { id: 'blank', label: 'Чистый', icon: Square },
                    { id: 'ruled', label: 'Линейка', icon: AlignLeft },
                    { id: 'grid', label: 'Клетка', icon: Grid2x2 },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = viewSettings.paperStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateViewSettings({ paperStyle: opt.id })}
                      className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                          : 'text-[#323130] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-nowrap items-center gap-1">
                <span className="text-xs text-[#605E5C] mr-1">Группировка:</span>
                {(
                  [
                    { id: 'date', label: 'Даты' },
                    { id: 'tag', label: 'Теги' },
                    { id: 'none', label: 'Список' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateViewSettings({ pagesGroupBy: opt.id })}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      viewSettings.pagesGroupBy === opt.id
                        ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                        : 'text-[#323130] hover:bg-[#F3F2F1]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ) : ribbonMode === 'studio' ? (
            <div className="flex flex-nowrap items-center gap-2 min-w-max py-0.5">
              <div className="flex flex-nowrap items-center gap-1 pr-3 border-r border-[#E1DFDD]">
                <button
                  type="button"
                  onClick={() => {
                    store.addEntry();
                    setRibbonMode('context');
                    setTab('notes');
                  }}
                  className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
                >
                  <FilePlus2 className="h-4 w-4 text-[var(--theme-accent)]" />
                  <span className="mt-0.5 whitespace-nowrap">Страница</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    store.addSection();
                    setRibbonMode('context');
                    setTab('notes');
                  }}
                  className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
                >
                  <FolderPlus className="h-4 w-4 text-[#7719AA]" />
                  <span className="mt-0.5 whitespace-nowrap">Раздел</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    store.addNotebook();
                    setRibbonMode('context');
                    setTab('notes');
                  }}
                  className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
                >
                  <BookOpen className="h-4 w-4 text-[var(--theme-accent)]" />
                  <span className="mt-0.5 whitespace-nowrap">Книжка</span>
                </button>
              </div>

              <div className="flex flex-nowrap items-center gap-1 pr-3 border-r border-[#E1DFDD]">
                <button
                  type="button"
                  onClick={() => openBackstage('save')}
                  className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
                >
                  <Save className="h-4 w-4 text-[var(--theme-accent)]" />
                  <span className="mt-0.5 whitespace-nowrap">Экспорт</span>
                </button>

                <button
                  type="button"
                  onClick={() => openBackstage('backup')}
                  className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
                >
                  <Download className="h-4 w-4 text-[var(--theme-accent)]" />
                  <span className="mt-0.5 whitespace-nowrap">Бэкап (.json)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setHistoryPaneTab('versions');
                    setHistoryPaneOpen(true);
                  }}
                  className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
                >
                  <History className="h-4 w-4 text-[var(--theme-accent)]" />
                  <span className="mt-0.5 whitespace-nowrap">Версии</span>
                </button>
              </div>

              <div
                className="inline-flex items-center gap-1 rounded border border-[#E1DFDD] bg-[#FAF9F8] px-1.5 py-1 shrink-0"
                role="radiogroup"
                aria-label="Цвет темы"
              >
                {THEME_COLOR_OPTIONS.map((opt) => {
                  const active = themeColor === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onChangeThemeColor(opt.key)}
                      title={opt.labels.ru}
                      className={`h-4 w-4 rounded-sm transition-transform ${
                        active ? 'ring-2 ring-[#181917] ring-offset-1 scale-105' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: opt.hex }}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => openBackstage('settings')}
                className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap"
              >
                <Settings className="h-3.5 w-3.5 text-[#605E5C]" />
                <span>Параметры</span>
              </button>
            </div>
          ) : (
            <DiaryRibbonContextContent
              notebooksCount={store.workspace.notebooks.length}
              sectionsCount={store.workspace.sections.length}
              entriesCount={store.workspace.entries.length}
            />
          )}
        </div>
      </header>

      {/* Level 4: Content + Optional Version History Pane */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="min-w-0 flex-1 overflow-hidden bg-white">
          {tab === 'notes' && (
            <DiaryNotebook
              store={store}
              viewSettings={viewSettings}
              onUpdateViewSettings={updateViewSettings}
            />
          )}
          {tab === 'tasks' && (
            <DiaryTasksView
              store={store}
              onOpenEntry={(entryId) => {
                store.selectEntry(entryId);
                setRibbonMode('context');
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
                setRibbonMode('context');
                setTab('notes');
              }}
            />
          )}
        </main>

        <DiaryVersionHistoryPane
          open={historyPaneOpen}
          onClose={() => setHistoryPaneOpen(false)}
          store={store}
          onNotice={setToast}
          activeTab={historyPaneTab}
          onChangeTab={setHistoryPaneTab}
        />
      </div>

      <DiaryStatusBar
        store={store}
        popoverOpen={statusPopoverOpen}
        onTogglePopover={() => setStatusPopoverOpen((v) => !v)}
        onClosePopover={() => setStatusPopoverOpen(false)}
        onOpenVersionsPane={(nextPaneTab) => {
          setHistoryPaneTab(nextPaneTab);
          setHistoryPaneOpen(true);
        }}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />

      {toast && (
        <div
          className={`fixed bottom-10 z-50 rounded-lg border border-[#D2D0CE] bg-white px-3.5 py-2 text-xs font-medium text-[#181917] shadow-lg ${
            quickNoteOpen ? 'left-4' : 'right-4'
          }`}
        >
          {toast}
        </div>
      )}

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
          onOpenMainTab={(nextTab) => {
            setRibbonMode('context');
            setTab(nextTab);
          }}
          onOpenScenars={
            onOpenScenars
              ? () => {
                  setBackstageOpen(false);
                  onOpenScenars();
                }
              : undefined
          }
          onOpenDoska={
            onOpenDoska
              ? () => {
                  setBackstageOpen(false);
                  onOpenDoska();
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
