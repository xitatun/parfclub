import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Database,
  DatabaseBackup,
  Download,
  FilePlus2,
  FileText,
  HardDrive,
  History,
  Loader2,
  Moon,
  PanelLeft,
  Presentation,
  Redo2,
  RefreshCw,
  Settings,
  Sun,
  Table2,
  Undo2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { THEME_COLOR_OPTIONS } from '../../data/i18n';
import type { ColorMode, ThemeColorKey } from '../../types/perfume';
import type { DoskaStore } from '../hooks/useDoskaStore';
import { useDoskaStore } from '../hooks/useDoskaStore';
import type { DoskaAppKind } from '../types';
import { DoskaBackstage, type DoskaBackstageTab } from './DoskaBackstage';
import { useDoskaRibbonChildren } from './DoskaRibbonPortal';
import { DoskaSheetEditor } from './DoskaSheetEditor';
import { DoskaSlidesEditor } from './DoskaSlidesEditor';
import {
  describeDoskaSessionStep,
  DoskaVersionHistoryPane,
} from './DoskaVersionHistoryPane';
import { DoskaWordEditor } from './DoskaWordEditor';

type DoskaRibbonMode = 'context' | 'studio';

interface DoskaAppProps {
  studioName?: string;
  onReturnToStudio: () => void;
  themeColor: ThemeColorKey;
  colorMode: ColorMode;
  onChangeThemeColor: (color: ThemeColorKey) => void;
  onChangeColorMode: (mode: ColorMode) => void;
  onOpenScenars?: () => void;
  onOpenDiary?: () => void;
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

function DoskaRibbonContextContent({
  wordCount,
  sheetCount,
  slidesCount,
}: {
  wordCount: number;
  sheetCount: number;
  slidesCount: number;
}) {
  const portalChildren = useDoskaRibbonChildren();
  if (portalChildren.length > 0) {
    return <div className="flex min-w-max flex-nowrap items-center gap-1.5">{portalChildren}</div>;
  }
  return (
    <div className="inline-flex items-center gap-2 text-xs text-[#605E5C]">
      <FileText className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
      <span>
        Доска · Word ({wordCount}) · Excel ({sheetCount}) · PowerPoint ({slidesCount})
      </span>
    </div>
  );
}

function DoskaStatusBar({
  store,
  officeApp,
  popoverOpen,
  onTogglePopover,
  onClosePopover,
  onOpenVersionsPane,
  onUndo,
  onRedo,
}: {
  store: DoskaStore;
  officeApp: DoskaAppKind;
  popoverOpen: boolean;
  onTogglePopover: () => void;
  onClosePopover: () => void;
  onOpenVersionsPane: (tab: 'versions' | 'session') => void;
  onUndo: () => void;
  onRedo: () => void;
}) {
  const savedTime = formatClockTime(store.saveState.at);
  const saveLabel = store.saveError
    ? store.saveError
    : store.saveState.status === 'saving'
      ? 'Сохранение…'
      : savedTime
        ? `Сохранено в ${savedTime}`
        : 'Сохранено локально';

  const activeDoc =
    officeApp === 'word'
      ? store.activeWordDoc
      : officeApp === 'excel'
        ? store.activeSheetDoc
        : store.activeSlidesDoc;

  const activeName =
    activeDoc?.title ||
    (officeApp === 'word' ? 'Документ' : officeApp === 'excel' ? 'Таблица' : 'Презентация');

  const versionsCount = activeDoc?.versions?.length ?? 0;

  const modeLabel =
    officeApp === 'word'
      ? 'Word · Документы'
      : officeApp === 'excel'
        ? 'Excel · Таблицы'
        : 'PowerPoint · Презентации';

  return (
    <div className="print:hidden relative z-20 flex min-h-7 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#D2D0CE] bg-[#F3F2F1] px-3 py-1 text-[11px] text-[#605E5C]">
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
            {activeDoc && (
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
                    <span>Версии файла</span>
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
                        <span className="truncate">↪ {describeDoskaSessionStep(prevSnap, snap)}</span>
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
                          #{actualPastIdx + 1} · {describeDoskaSessionStep(snap, nextSnap)}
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
        <span className="font-medium text-[#323130] whitespace-nowrap">{modeLabel}</span>
        <StatusSeparator />
        <span className="max-w-[300px] truncate">{activeName}</span>
        <StatusSeparator />
        <button
          type="button"
          onClick={onTogglePopover}
          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] transition-colors whitespace-nowrap tabular-nums ${
            popoverOpen
              ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
              : 'hover:bg-[#E1DFDD] text-[#323130]'
          }`}
          title="Открыть шаги Undo/Redo и версии документа"
        >
          <History className="h-3 w-3 text-[var(--theme-accent)]" />
          <span>
            История: {store.undoCount}/{store.redoCount} · {versionsCount} верс.
          </span>
        </button>
        <StatusSeparator />
        <span className="whitespace-nowrap tabular-nums">
          Файлов: {store.workspace.wordDocs.length + store.workspace.sheetDocs.length + store.workspace.slidesDocs.length}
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
          Локально
        </span>
        <StatusSeparator />
        <span className="whitespace-nowrap">Русский — Доска</span>
      </div>
    </div>
  );
}

export function DoskaApp({
  studioName,
  onReturnToStudio,
  themeColor,
  colorMode,
  onChangeThemeColor,
  onChangeColorMode,
  onOpenScenars,
  onOpenDiary,
}: DoskaAppProps) {
  const store = useDoskaStore();
  const [officeApp, setOfficeApp] = useState<DoskaAppKind>('word');
  const [ribbonMode, setRibbonMode] = useState<DoskaRibbonMode>('context');
  const [showDocsPane, setShowDocsPane] = useState(true);
  const [historyPaneOpen, setHistoryPaneOpen] = useState(false);
  const [historyPaneTab, setHistoryPaneTab] = useState<'versions' | 'session'>('versions');
  const [statusPopoverOpen, setStatusPopoverOpen] = useState(false);
  const [backstageOpen, setBackstageOpen] = useState(false);
  const [backstageTab, setBackstageTab] = useState<DoskaBackstageTab>('home');
  const [toast, setToast] = useState<string | null>(null);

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

  // Global Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y shortcuts for Doska
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (backstageOpen) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.altKey) return;

      const keyLower = e.key.toLowerCase();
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

  const savedTime = formatClockTime(store.saveState.at);
  const saveTooltip = store.saveError
    ? store.saveError
    : store.saveState.status === 'saving'
      ? 'Сохранение…'
      : savedTime
        ? `Сохранено локально (${savedTime})`
        : 'Сохранено локально в кеше браузера';

  const activeDoc =
    officeApp === 'word'
      ? store.activeWordDoc
      : officeApp === 'excel'
        ? store.activeSheetDoc
        : store.activeSlidesDoc;

  const activeTitle = activeDoc?.title?.trim();
  const activeVersionsCount = activeDoc?.versions?.length ?? 0;

  const studioLabel = studioName?.trim();
  const headerTitle = activeTitle
    ? `${activeTitle} — ${studioLabel ? `${studioLabel} · Доска` : 'Доска'}`
    : studioLabel
      ? `${studioLabel} — Доска`
      : 'Доска';

  const openBackstage = (tab: DoskaBackstageTab) => {
    setBackstageTab(tab);
    setBackstageOpen(true);
  };

  const handleQuickCreate = () => {
    setRibbonMode('context');
    if (officeApp === 'word') store.addWordDoc();
    else if (officeApp === 'excel') store.addSheetDoc();
    else store.addSlidesDoc();
  };

  const activeRibbonTab = ribbonMode === 'studio' ? 'studio' : officeApp;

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
      {/* Unified 3-Level Ribbon Header */}
      <header className="print:hidden relative z-30 shrink-0 select-none border-b border-[#D2D0CE] bg-[#F3F2F1]">
        {/* Level 1: Accent Title Bar */}
        <div className="flex min-h-10 items-center justify-between gap-2 bg-[var(--theme-accent)] px-3 py-1.5 text-white transition-colors sm:gap-4">
          <div className="flex min-w-0 shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => openBackstage('home')}
              aria-haspopup="dialog"
              aria-expanded={backstageOpen}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/30"
            >
              <span>Файл</span>
            </button>

            <span className="mx-0.5 hidden h-4 w-px bg-white/25 sm:inline-block" aria-hidden="true" />

            <button
              type="button"
              onClick={handleQuickCreate}
              title={
                officeApp === 'word'
                  ? 'Создать документ Word'
                  : officeApp === 'excel'
                    ? 'Создать таблицу Excel'
                    : 'Создать презентацию PowerPoint'
              }
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/30"
            >
              <FilePlus2 className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {officeApp === 'word'
                  ? 'Новый документ'
                  : officeApp === 'excel'
                    ? 'Новая таблица'
                    : 'Новая презентация'}
              </span>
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

            <button
              type="button"
              onClick={() => openBackstage('backup')}
              title={saveTooltip}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                store.saveError
                  ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              <span className="inline-flex items-center gap-1">
                {store.saveError ? (
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                ) : store.saveState.status === 'saving' ? (
                  <RefreshCw className="h-3 w-3 shrink-0 animate-spin" />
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
              </span>
              <span className="hidden text-white/40 sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden items-center gap-1 text-white/85 sm:inline-flex">
                <HardDrive className="h-3 w-3 shrink-0" />
                <span className="hidden md:inline">Локально</span>
              </span>
            </button>
          </div>

          <div className="min-w-0 flex-1 text-center">
            <span title={headerTitle} className="hidden truncate text-xs font-medium text-white/95 lg:block">
              {headerTitle}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHistoryPaneOpen((v) => !v)}
              title="История версий и откат документа"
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
              onClick={() => setShowDocsPane((v) => !v)}
              title={showDocsPane ? 'Скрыть список файлов' : 'Показать список файлов'}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium text-white transition-colors ${
                showDocsPane ? 'bg-white/25' : 'bg-white/15 hover:bg-white/25'
              }`}
            >
              <PanelLeft className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden md:inline">Файлы</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeColorMode(colorMode === 'dark' ? 'light' : 'dark')}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded px-2 py-1 text-xs font-medium text-white/95 transition-colors hover:bg-white/15"
              title={colorMode === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            >
              {colorMode === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden xl:inline">{colorMode === 'dark' ? 'Светлая' : 'Тёмная'}</span>
            </button>
          </div>
        </div>

        {/* Level 2: Office Apps Tab Strip */}
        <div className="no-scrollbar flex items-end gap-0.5 overflow-x-auto overflow-y-hidden border-b border-[#E1DFDD] bg-[#F3F2F1] px-3 pt-1.5">
          <button
            type="button"
            onClick={() => {
              setRibbonMode('context');
              setOfficeApp('word');
            }}
            className={tabBtnClass(activeRibbonTab === 'word')}
          >
            <FileText className="h-3.5 w-3.5 shrink-0 text-[#185ABD]" />
            <span>Документы (Word)</span>
            <span className="font-mono text-[10.5px] tabular-nums opacity-65">
              {store.workspace.wordDocs.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRibbonMode('context');
              setOfficeApp('excel');
            }}
            className={tabBtnClass(activeRibbonTab === 'excel')}
          >
            <Table2 className="h-3.5 w-3.5 shrink-0 text-[#107C41]" />
            <span>Таблицы (Excel)</span>
            <span className="font-mono text-[10.5px] tabular-nums opacity-65">
              {store.workspace.sheetDocs.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRibbonMode('context');
              setOfficeApp('powerpoint');
            }}
            className={tabBtnClass(activeRibbonTab === 'powerpoint')}
          >
            <Presentation className="h-3.5 w-3.5 shrink-0 text-[#D24726]" />
            <span>Презентации (PowerPoint)</span>
            <span className="font-mono text-[10.5px] tabular-nums opacity-65">
              {store.workspace.slidesDocs.length}
            </span>
          </button>

          <span className="mx-1 mb-1.5 h-4 w-px shrink-0 bg-[#D2D0CE]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setRibbonMode('studio')}
            className={tabBtnClass(activeRibbonTab === 'studio')}
          >
            <DatabaseBackup className="h-3.5 w-3.5 shrink-0 opacity-80" />
            <span>Студия</span>
          </button>
        </div>

        {/* Level 3: Contextual Ribbon */}
        <div className="no-scrollbar flex min-h-[42px] items-center gap-2 overflow-x-auto bg-white px-4 py-1.5 text-[#323130]">
          {ribbonMode === 'studio' ? (
            <div className="flex min-w-max flex-nowrap items-center gap-2 py-0.5">
              <div className="flex flex-nowrap items-center gap-1 border-r border-[#E1DFDD] pr-3">
                <button
                  type="button"
                  onClick={() => {
                    store.addWordDoc();
                    setRibbonMode('context');
                    setOfficeApp('word');
                  }}
                  className={`${level3BtnClass} text-[#323130] hover:bg-[#F3F2F1]`}
                >
                  <FileText className="h-4 w-4 text-[#185ABD]" />
                  <span className="mt-0.5 whitespace-nowrap">+ Word</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    store.addSheetDoc();
                    setRibbonMode('context');
                    setOfficeApp('excel');
                  }}
                  className={`${level3BtnClass} text-[#323130] hover:bg-[#F3F2F1]`}
                >
                  <Table2 className="h-4 w-4 text-[#107C41]" />
                  <span className="mt-0.5 whitespace-nowrap">+ Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    store.addSlidesDoc();
                    setRibbonMode('context');
                    setOfficeApp('powerpoint');
                  }}
                  className={`${level3BtnClass} text-[#323130] hover:bg-[#F3F2F1]`}
                >
                  <Presentation className="h-4 w-4 text-[#D24726]" />
                  <span className="mt-0.5 whitespace-nowrap">+ Слайды</span>
                </button>
              </div>

              <div className="flex flex-nowrap items-center gap-1 border-r border-[#E1DFDD] pr-3">
                <button
                  type="button"
                  onClick={() => openBackstage('backup')}
                  className={`${level3BtnClass} text-[#323130] hover:bg-[#F3F2F1]`}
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
                  className={`${level3BtnClass} text-[#323130] hover:bg-[#F3F2F1]`}
                >
                  <History className="h-4 w-4 text-[var(--theme-accent)]" />
                  <span className="mt-0.5 whitespace-nowrap">Версии</span>
                </button>
              </div>

              <div
                className="inline-flex shrink-0 items-center gap-1 rounded border border-[#E1DFDD] bg-[#FAF9F8] px-1.5 py-1"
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
                      title={opt.labelRu}
                      className={`h-4 w-4 rounded-sm transition-transform ${
                        active ? 'scale-105 ring-2 ring-[#181917] ring-offset-1' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: opt.hex }}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => openBackstage('settings')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] transition-colors hover:border-[var(--theme-accent)] hover:bg-[#F3F2F1]"
              >
                <Settings className="h-3.5 w-3.5 text-[#605E5C]" />
                <span>Параметры</span>
              </button>
            </div>
          ) : (
            <DoskaRibbonContextContent
              wordCount={store.workspace.wordDocs.length}
              sheetCount={store.workspace.sheetDocs.length}
              slidesCount={store.workspace.slidesDocs.length}
            />
          )}
        </div>
      </header>

      {/* Content + Optional Version History Pane */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="min-w-0 flex-1 overflow-hidden bg-white">
          {officeApp === 'word' && (
            <DoskaWordEditor store={store} showDocsPane={showDocsPane} onNotice={setToast} />
          )}
          {officeApp === 'excel' && (
            <DoskaSheetEditor store={store} showDocsPane={showDocsPane} onNotice={setToast} />
          )}
          {officeApp === 'powerpoint' && (
            <DoskaSlidesEditor store={store} showDocsPane={showDocsPane} onNotice={setToast} />
          )}
        </main>

        <DoskaVersionHistoryPane
          open={historyPaneOpen}
          onClose={() => setHistoryPaneOpen(false)}
          store={store}
          officeApp={officeApp}
          onNotice={setToast}
          activeTab={historyPaneTab}
          onChangeTab={setHistoryPaneTab}
        />
      </div>

      <DoskaStatusBar
        store={store}
        officeApp={officeApp}
        popoverOpen={statusPopoverOpen}
        onTogglePopover={() => setStatusPopoverOpen((v) => !v)}
        onClosePopover={() => setStatusPopoverOpen(false)}
        onOpenVersionsPane={(tab) => {
          setHistoryPaneTab(tab);
          setHistoryPaneOpen(true);
        }}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />

      {toast && (
        <div className="print:hidden fixed bottom-10 right-4 z-40 rounded-lg border border-[#D2D0CE] bg-white px-3.5 py-2 text-xs font-medium text-[#181917] shadow-lg">
          {toast}
        </div>
      )}

      {backstageOpen && (
        <DoskaBackstage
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
          onOpenScenars={
            onOpenScenars
              ? () => {
                  setBackstageOpen(false);
                  onOpenScenars();
                }
              : undefined
          }
          onOpenDiary={
            onOpenDiary
              ? () => {
                  setBackstageOpen(false);
                  onOpenDiary();
                }
              : undefined
          }
          onSelectOfficeApp={(kind) => {
            setRibbonMode('context');
            setOfficeApp(kind);
          }}
        />
      )}
    </div>
  );
}
