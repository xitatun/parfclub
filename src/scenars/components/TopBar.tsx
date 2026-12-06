import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  BookOpen,
  CheckCircle2,
  Database,
  DatabaseBackup,
  Download,
  Eye,
  Feather,
  FilePlus2,
  Files,
  FileText,
  FlaskConical,
  FolderOpen,
  FolderSync,
  GitBranch,
  HardDrive,
  ListTree,
  Minus,
  Moon,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  Ruler,
  Save,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react';
import { AutoSaveStatus } from '../hooks/useScenarioStore';
import { FolderConnectionStatus } from '../hooks/useWorkspaceFolder';
import { DiagnosticIssue, DocumentSettings, WorkspaceTab } from '../types/scenario';
import { useScenarsRibbonChildren } from './ScenarsRibbonPortal';
import { HubSection } from './WorkspaceHubModal';

type RibbonMode = 'context' | 'view' | 'studio';

interface TopBarProps {
  activeTab: WorkspaceTab;
  hubOpen: boolean;
  projectTitle: string;
  studioName?: string;
  darkMode: boolean;
  scenesCount: number;
  charactersCount: number;
  variablesCount: number;
  issues: DiagnosticIssue[];
  docSettings: DocumentSettings;
  saveStatus: AutoSaveStatus;
  lastSavedAt: number | null;
  folderName: string | null;
  folderStatus: FolderConnectionStatus;
  onToggleDarkMode: () => void;
  onReturnToStudio: () => void;
  onTabChange: (tab: WorkspaceTab) => void;
  onOpenHub: (section?: HubSection) => void;
  onOpenExport: () => void;
  onOpenSearch: () => void;
  onAddScene: () => void;
  onSelectScene: (sceneId: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  canDeleteProject: boolean;
  onDeleteProject: () => void;
  onSaveNow: () => void;
  onUpdateDocSettings: (patch: Partial<DocumentSettings>) => void;
  onResetDocSettings: () => void;
}

export function TopBar({
  activeTab,
  hubOpen,
  projectTitle,
  studioName,
  darkMode,
  scenesCount,
  charactersCount,
  variablesCount,
  issues,
  docSettings,
  saveStatus,
  lastSavedAt,
  folderName,
  folderStatus,
  onToggleDarkMode,
  onReturnToStudio,
  onTabChange,
  onOpenHub,
  onOpenExport,
  onOpenSearch,
  onAddScene,
  onSelectScene,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  canDeleteProject,
  onDeleteProject,
  onSaveNow,
  onUpdateDocSettings,
  onResetDocSettings,
}: TopBarProps) {
  const [ribbonMode, setRibbonMode] = useState<RibbonMode>('context');
  const [issuesOpen, setIssuesOpen] = useState(false);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const issuesRef = useRef<HTMLDivElement>(null);
  const portalChildren = useScenarsRibbonChildren();

  const studioLabel = studioName?.trim() || 'Мастерская';
  const activeRibbonTab = ribbonMode === 'view' ? 'view' : ribbonMode === 'studio' ? 'studio' : activeTab;

  useEffect(() => {
    if (!issuesOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (issuesRef.current && !issuesRef.current.contains(e.target as Node)) {
        setIssuesOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIssuesOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [issuesOpen]);

  const tabBtnClass = (isActive: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-t-md border-t-2 border-x transition-colors whitespace-nowrap shrink-0 ${
      isActive
        ? 'border-t-[var(--theme-accent)] border-x-[#D2D0CE] bg-white text-[var(--theme-accent)] font-semibold -mb-px pb-[7px] relative z-10'
        : 'border-transparent text-[#4B4D48] font-medium hover:bg-white/75 hover:text-[#181917]'
    }`;

  const level3BtnClass =
    'w-[96px] h-[48px] flex flex-col items-center justify-center rounded px-1.5 py-1 text-[11px] leading-tight transition-colors shrink-0';

  const savedClock = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  const isFolderConnected = folderStatus === 'connected' || folderStatus === 'syncing';
  const hasSaveError = saveStatus === 'error' || folderStatus === 'error';

  return (
    <header className="relative z-30 shrink-0 select-none bg-[#F3F2F1] border-b border-[#D2D0CE]">
      {/* Level 1: Parfclub Word Top Title Bar */}
      <div className="flex min-h-10 items-center justify-between gap-2 sm:gap-4 bg-[var(--theme-accent)] px-3 py-1.5 text-white transition-colors">
        {/* Left: File Backstage, New Scene, Live Save Indicator, Workspace Switcher */}
        <div className="flex items-center gap-1 shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => onOpenHub('home')}
            aria-haspopup="dialog"
            aria-expanded={hubOpen}
            title="Меню файла: главная, проекты, рабочая папка, экспорт и настройки"
            className="inline-flex items-center gap-1.5 rounded bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/30 whitespace-nowrap shrink-0"
          >
            <span>Файл</span>
          </button>

          <span className="mx-0.5 hidden sm:inline-block h-4 w-px bg-white/25" aria-hidden="true" />

          <button
            type="button"
            onClick={onAddScene}
            className="inline-flex items-center gap-1.5 rounded bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/30 whitespace-nowrap shrink-0"
            title="Создать новую сцену"
          >
            <FilePlus2 className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Новая сцена</span>
          </button>

          <span className="mx-0.5 hidden sm:inline-block h-4 w-px bg-white/25" aria-hidden="true" />

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Отменить (Ctrl+Z)"
            aria-label="Отменить"
            className="inline-flex items-center justify-center rounded p-1.5 text-white transition-colors hover:bg-white/15 disabled:opacity-40 disabled:hover:bg-transparent shrink-0"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Повторить (Ctrl+Y)"
            aria-label="Повторить"
            className="inline-flex items-center justify-center rounded p-1.5 text-white transition-colors hover:bg-white/15 disabled:opacity-40 disabled:hover:bg-transparent shrink-0"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (!deleteArmed) {
                setDeleteArmed(true);
                return;
              }
              onDeleteProject();
              setDeleteArmed(false);
            }}
            onBlur={() => setDeleteArmed(false)}
            disabled={!canDeleteProject}
            title={deleteArmed ? 'Нажмите ещё раз, чтобы удалить проект' : 'Удалить проект'}
            aria-label="Удалить проект"
            className={`inline-flex items-center justify-center rounded px-1.5 py-1.5 text-white transition-colors shrink-0 ${
              deleteArmed
                ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                : 'hover:bg-white/15 disabled:opacity-40 disabled:hover:bg-transparent'
            }`}
          >
            <Trash2 className="h-4 w-4" />
            {deleteArmed && <span className="ml-1 text-[11px] font-medium">Удалить?</span>}
          </button>

          <span className="mx-0.5 hidden sm:inline-block h-4 w-px bg-white/25" aria-hidden="true" />

          {/* Live AutoSave Status Pill (matching WordRibbon) */}
          <button
            type="button"
            onClick={() => onOpenHub('folder')}
            title={
              savedClock
                ? `Сохранено в кеш (${savedClock})${isFolderConnected && folderName ? ` · Папка: ${folderName}` : ' · Нажмите для настройки рабочей папки'}`
                : 'Автосохранение и рабочая папка на ПК'
            }
            className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              hasSaveError
                ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              {saveStatus === 'saving' ? (
                <RefreshCw className="h-3 w-3 animate-spin shrink-0" />
              ) : saveStatus === 'error' ? (
                <AlertTriangle className="h-3 w-3 shrink-0" />
              ) : (
                <Database className="h-3 w-3 shrink-0 opacity-90" />
              )}
              <span className="hidden md:inline">
                {saveStatus === 'saving' ? 'Кеш…' : saveStatus === 'error' ? 'Кеш!' : 'Кеш'}
              </span>
              {saveStatus === 'saved' && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#86EFAC] shrink-0" aria-hidden="true" />
              )}
            </span>

            <span className="text-white/40 hidden sm:inline" aria-hidden="true">
              ·
            </span>

            <span
              className={`hidden sm:inline-flex items-center gap-1 ${
                isFolderConnected ? 'text-white' : 'text-white/65'
              }`}
            >
              {folderStatus === 'syncing' ? (
                <RefreshCw className="h-3 w-3 animate-spin shrink-0" />
              ) : folderStatus === 'error' ? (
                <AlertTriangle className="h-3 w-3 shrink-0" />
              ) : (
                <HardDrive className="h-3 w-3 shrink-0" />
              )}
              <span className="hidden md:inline">
                {isFolderConnected ? 'ПК' : 'ПК: выкл'}
              </span>
              {folderStatus === 'connected' && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#86EFAC] shrink-0" aria-hidden="true" />
              )}
            </span>
          </button>

          <span className="mx-0.5 hidden sm:inline-block h-4 w-px bg-white/25" aria-hidden="true" />

          {/* Unified Workspace Switcher Bridge */}
          <div
            className="inline-flex items-center rounded bg-white/15 p-0.5 shrink-0"
            role="group"
            aria-label="Переключение рабочей среды"
          >
            <button
              type="button"
              onClick={onReturnToStudio}
              title={`Переключиться обратно в «${studioLabel}»`}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-white/90 hover:text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
            >
              <FlaskConical className="h-3 w-3 shrink-0" />
              <span className="hidden md:inline max-w-[130px] truncate">{studioLabel}</span>
            </button>
            <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[var(--theme-accent)] shadow-xs whitespace-nowrap shrink-0">
              <Feather className="h-3 w-3 shrink-0" />
              <span>Сценариум</span>
            </span>
          </div>
        </div>

        {/* Center: Document Title */}
        <div className="min-w-0 flex-1 text-center">
          <span
            title={`${projectTitle || 'Без названия'} — Сценариум`}
            className="hidden lg:block truncate text-xs font-medium text-white/95"
          >
            {projectTitle || 'Без названия'} — Сценариум
          </span>
        </div>

        {/* Right Controls: Search, Diagnostics Popover, Theme Toggle, Export */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1.5 rounded bg-white/15 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
            title="Поиск по сценарию (Ctrl+K)"
            aria-label="Поиск по сценарию (Ctrl+K)"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Поиск</span>
            <kbd className="hidden xl:inline rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] text-white/95">
              Ctrl+K
            </kbd>
          </button>

          {/* Diagnostics / Notifications Popover */}
          <div className="relative" ref={issuesRef}>
            <button
              type="button"
              onClick={() => setIssuesOpen((v) => !v)}
              aria-expanded={issuesOpen}
              aria-label="Проверка сценария и уведомления"
              title="Проверка логики ветвлений и связей"
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                issues.length > 0
                  ? 'bg-white/25 text-white hover:bg-white/35'
                  : 'bg-white/10 text-white/90 hover:bg-white/20'
              }`}
            >
              <BellRing className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden lg:inline">Проверка</span>
              {issues.length > 0 && (
                <span className="rounded bg-white/25 px-1.5 py-0.2 font-mono text-[10px] font-semibold tabular-nums">
                  {issues.length}
                </span>
              )}
            </button>

            {issuesOpen && (
              <div className="absolute right-0 top-full z-50 mt-1.5 w-80 sm:w-96 rounded-xl border border-[#D2D0CE] bg-white shadow-xl text-[#252423] overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#EDEBE9] bg-[#FAF9F8] px-4 py-2.5">
                  <span className="text-xs font-semibold text-[#181917]">
                    Проверка логики сценария
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIssuesOpen(false);
                      setRibbonMode('context');
                      onTabChange('graph');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--theme-accent)] hover:underline"
                  >
                    <span>Открыть схему</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

                <div className="max-h-[65vh] overflow-y-auto divide-y divide-[#EDEBE9]">
                  {issues.length === 0 ? (
                    <div className="flex items-center gap-2.5 px-4 py-5 text-xs text-[#605E5C]">
                      <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" />
                      <span>Замечаний не найдено — все сцены и переходы связаны корректно.</span>
                    </div>
                  ) : (
                    <div className="p-3 space-y-1.5">
                      {issues.map((issue) => (
                        <button
                          key={issue.id}
                          type="button"
                          onClick={() => {
                            setIssuesOpen(false);
                            if (issue.sceneId) {
                              setRibbonMode('context');
                              onSelectScene(issue.sceneId);
                              onTabChange('script');
                            }
                          }}
                          className="flex w-full items-start gap-2 rounded-lg border border-[#FDE68A] dark:border-[#D97706]/40 bg-[#FFFBEB] px-3 py-2 text-left text-xs text-[#181917] hover:bg-[#FEF3C7] transition-colors"
                        >
                          <AlertTriangle className="h-3.5 w-3.5 text-[#B45309] shrink-0 mt-0.5" />
                          <span className="leading-snug">{issue.message}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Dark / Light Mode Toggle (matching WordRibbon) */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-white/95 transition-colors hover:bg-white/15 whitespace-nowrap shrink-0"
            title={darkMode ? 'Светлая тема' : 'Тёмная тема'}
            aria-label={darkMode ? 'Светлая тема' : 'Тёмная тема'}
          >
            {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span className="hidden xl:inline">{darkMode ? 'Светлая' : 'Тёмная'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-1.5 rounded bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/30 whitespace-nowrap shrink-0"
            title="Экспорт сценария (Word / PDF / JSON / Ink)"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Экспорт</span>
          </button>
        </div>
      </div>

      {/* Level 2: Unified Parfclub Word Ribbon Tab Strip */}
      <div className="flex items-end gap-0.5 bg-[#F3F2F1] px-3 pt-1.5 border-b border-[#E1DFDD] overflow-x-auto overflow-y-hidden no-scrollbar">
        <button
          type="button"
          onClick={() => {
            setRibbonMode('context');
            onTabChange('overview');
          }}
          className={tabBtnClass(activeRibbonTab === 'overview')}
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>О проекте</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRibbonMode('context');
            onTabChange('script');
          }}
          className={tabBtnClass(activeRibbonTab === 'script')}
        >
          <FileText className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>Сценарий</span>
          <span className="font-mono text-[10.5px] tabular-nums opacity-65">{scenesCount}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRibbonMode('context');
            onTabChange('graph');
          }}
          className={tabBtnClass(activeRibbonTab === 'graph')}
        >
          <GitBranch className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>Схема</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRibbonMode('context');
            onTabChange('characters');
          }}
          className={tabBtnClass(activeRibbonTab === 'characters')}
        >
          <Users className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>Персонажи</span>
          <span className="font-mono text-[10.5px] tabular-nums opacity-65">
            {charactersCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRibbonMode('context');
            onTabChange('variables');
          }}
          className={tabBtnClass(activeRibbonTab === 'variables')}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>Переменные</span>
          <span className="font-mono text-[10.5px] tabular-nums opacity-65">
            {variablesCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRibbonMode('context');
            onTabChange('playtest');
          }}
          className={tabBtnClass(activeRibbonTab === 'playtest')}
        >
          <Play className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>Плейтест</span>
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

      {/* Level 3: Flush Full-Width White Ribbon Command Strip */}
      <div className="bg-white px-4 py-1.5 text-[#323130] min-h-[42px] overflow-x-auto no-scrollbar flex items-center gap-2">
        {ribbonMode === 'view' ? (
          <div className="flex flex-nowrap items-center gap-2 min-w-max py-0.5">
            <div className="flex flex-nowrap items-center gap-1 pr-3 border-r border-[#E1DFDD]">
              <button
                type="button"
                onClick={() => onUpdateDocSettings({ showSidebar: !docSettings.showSidebar })}
                className={`${level3BtnClass} hover:bg-[#F3F2F1] ${
                  docSettings.showSidebar
                    ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                    : 'text-[#323130]'
                }`}
              >
                <ListTree className="h-4 w-4 text-[var(--theme-accent)]" />
                <span className="mt-0.5 whitespace-nowrap">Панель сцен</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateDocSettings({ showInspector: !docSettings.showInspector })}
                className={`${level3BtnClass} hover:bg-[#F3F2F1] ${
                  docSettings.showInspector
                    ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                    : 'text-[#323130]'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4 text-[var(--theme-accent)]" />
                <span className="mt-0.5 whitespace-nowrap">Инспектор</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateDocSettings({ showRuler: !docSettings.showRuler })}
                className={`${level3BtnClass} hover:bg-[#F3F2F1] ${
                  docSettings.showRuler
                    ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                    : 'text-[#323130]'
                }`}
              >
                <Ruler className="h-4 w-4 text-[#605E5C]" />
                <span className="mt-0.5 whitespace-nowrap">Линейки</span>
              </button>

              <button
                type="button"
                onClick={onResetDocSettings}
                className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
              >
                <RotateCcw className="h-4 w-4 text-[#605E5C]" />
                <span className="mt-0.5 whitespace-nowrap">Сбросить вид</span>
              </button>
            </div>

            <div className="flex flex-nowrap items-center gap-1 pr-3 border-r border-[#E1DFDD]">
              <button
                type="button"
                onClick={() => onUpdateDocSettings({ viewMode: 'single' })}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  docSettings.viewMode === 'single'
                    ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                    : 'text-[#323130] hover:bg-[#F3F2F1]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Одна страница</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateDocSettings({ viewMode: 'all' })}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  docSettings.viewMode === 'all'
                    ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                    : 'text-[#323130] hover:bg-[#F3F2F1]'
                }`}
              >
                <Files className="h-3.5 w-3.5" />
                <span>Весь документ</span>
              </button>
            </div>

            <div className="flex flex-nowrap items-center gap-1.5">
              <span className="text-xs text-[#605E5C]">Масштаб:</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateDocSettings({ zoom: Math.max(80, docSettings.zoom - 10) })
                }
                aria-label="Уменьшить масштаб"
                className="rounded border border-[#D2D0CE] bg-white p-1 text-[#323130] hover:bg-[#F3F2F1]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onUpdateDocSettings({ zoom: 100 })}
                className="rounded border border-[#D2D0CE] bg-[#FAF9F8] px-2 py-0.5 text-xs font-mono tabular-nums text-[#181917] hover:bg-[#F3F2F1]"
              >
                {docSettings.zoom}%
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateDocSettings({ zoom: Math.min(125, docSettings.zoom + 10) })
                }
                aria-label="Увеличить масштаб"
                className="rounded border border-[#D2D0CE] bg-white p-1 text-[#323130] hover:bg-[#F3F2F1]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : ribbonMode === 'studio' ? (
          <div className="flex flex-nowrap items-center gap-2 min-w-max py-0.5">
            <div className="flex flex-nowrap items-center gap-1 pr-3 border-r border-[#E1DFDD]">
              <button
                type="button"
                onClick={onSaveNow}
                className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
              >
                <Save className="h-4 w-4 text-[var(--theme-accent)]" />
                <span className="mt-0.5 whitespace-nowrap">Сохранить</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenHub('projects')}
                className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
              >
                <FolderOpen className="h-4 w-4 text-[var(--theme-accent)]" />
                <span className="mt-0.5 whitespace-nowrap">Мои проекты</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenHub('folder')}
                className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
              >
                <FolderSync className="h-4 w-4 text-[var(--theme-accent)]" />
                <span className="mt-0.5 whitespace-nowrap truncate max-w-full">
                  {isFolderConnected && folderName ? folderName : 'Рабочая папка'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenExport}
                className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
              >
                <Download className="h-4 w-4 text-[var(--theme-accent)]" />
                <span className="mt-0.5 whitespace-nowrap">Экспорт</span>
              </button>
            </div>

            <div className="flex flex-nowrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenHub('current')}
                className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                <span>Свойства проекта</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenHub('settings')}
                className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap"
              >
                <Settings className="h-3.5 w-3.5 text-[#605E5C]" />
                <span>Все настройки</span>
              </button>
            </div>
          </div>
        ) : portalChildren ? (
          <div className="w-full min-w-0 flex items-center">{portalChildren}</div>
        ) : (
          <div className="text-xs text-[#605E5C]">
            {projectTitle || 'Сценариум'} · {scenesCount} сцен
          </div>
        )}
      </div>
    </header>
  );
}
