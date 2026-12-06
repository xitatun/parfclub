import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BellRing,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  DatabaseBackup,
  Download,
  Feather,
  FileDown,
  FilePlus2,
  FileText,
  FlaskConical,
  FolderKanban,
  FolderOpen,
  FolderPlus,
  FolderSync,
  GitBranch,
  HardDrive,
  History,
  Home,
  LayoutGrid,
  Moon,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  Unlink,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { countProjectWords } from '../data/sampleProject';
import { AutoSaveStatus } from '../hooks/useScenarioStore';
import { FolderConnectionStatus } from '../hooks/useWorkspaceFolder';
import {
  DiagnosticIssue,
  DocumentSettings,
  Project,
  WorkspaceTab,
} from '../types/scenario';
import { FolderProjectFile, RestoreSnapshot } from '../utils/workspaceFolder';

export type HubSection = 'home' | 'projects' | 'current' | 'manage' | 'folder' | 'settings';

export interface WorkspaceFolderViewProps {
  supportsNativePicker: boolean;
  folderName: string | null;
  status: FolderConnectionStatus;
  autoSync: boolean;
  onSetAutoSync: (enabled: boolean) => void;
  lastSyncedAt: number | null;
  folderFiles: FolderProjectFile[];
  isFallbackFolder: boolean;
  folderNotice: string | null;
  folderError: string | null;
  snapshots: RestoreSnapshot[];
  onChooseWorkingFolder: () => Promise<unknown>;
  onReconnectFolderPermission: () => Promise<void>;
  onDisconnectWorkingFolder: () => Promise<void>;
  onSyncFolderNow: () => Promise<boolean>;
  onOpenFileFromWorkingFolder: (file: FolderProjectFile) => Promise<{ ok: boolean }>;
  onLoadFilesFromFallbackFolder: (files: FileList) => Promise<void>;
  onCreateManualSnapshot: () => Promise<void>;
  onRestoreFromSnapshot: (snapshot: RestoreSnapshot) => Promise<void>;
  onRemoveSnapshot: (id: string) => Promise<void>;
  onSaveActiveProjectToDisk: () => void;
}

interface WorkspaceHubModalProps {
  initialSection?: HubSection;
  projects: Project[];
  activeProject: Project;
  issues?: DiagnosticIssue[];
  docSettings: DocumentSettings;
  darkMode: boolean;
  saveStatus: AutoSaveStatus;
  lastSavedAt: number | null;
  saveError: string | null;
  studioName?: string;
  onReturnToStudio?: () => void;
  onOpenDiary?: () => void;
  onOpenDoska?: () => void;
  folder: WorkspaceFolderViewProps;
  onClose: () => void;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (title: string, genre: string, logline?: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onUpdateProjectMeta: (patch: Partial<Pick<Project, 'title' | 'genre' | 'logline'>>) => void;
  onImportProject: (jsonText: string) => { ok: boolean; error?: string };
  onOpenExport: () => void;
  onOpenOverview?: () => void;
  onOpenTab?: (tab: WorkspaceTab) => void;
  onSelectScene?: (sceneId: string) => void;
  onOpenSearch?: () => void;
  onSaveNow: () => void;
  onToggleDarkMode: (dark: boolean) => void;
  onUpdateDocSettings: (patch: Partial<DocumentSettings>) => void;
  onResetDocSettings: () => void;
}

const GENRE_OPTIONS = [
  'Детективный квест',
  'Визуальная новелла',
  'Ролевая игра (RPG)',
  'Интерактивная история',
  'Приключение',
  'Научная фантастика',
  'Хоррор',
];

type NavGroupKey = 'studio' | 'system';

const TAB_TO_NAV_GROUP: Record<HubSection, NavGroupKey> = {
  home: 'studio',
  projects: 'studio',
  current: 'studio',
  manage: 'system',
  folder: 'system',
  settings: 'system',
};

function formatUpdatedDate(ts: number): string {
  try {
    return new Date(ts).toLocaleString('ru-RU', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

export function WorkspaceHubModal({
  initialSection = 'home',
  projects,
  activeProject,
  issues = [],
  docSettings,
  darkMode,
  saveStatus,
  lastSavedAt,
  saveError,
  studioName,
  onReturnToStudio,
  onOpenDiary,
  onOpenDoska,
  folder,
  onClose,
  onSelectProject,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
  onUpdateProjectMeta,
  onImportProject,
  onOpenExport,
  onOpenOverview,
  onOpenTab,
  onSelectScene,
  onOpenSearch,
  onSaveNow,
  onToggleDarkMode,
  onUpdateDocSettings,
  onResetDocSettings,
}: WorkspaceHubModalProps) {
  const [section, setSection] = useState<HubSection>(initialSection);
  const [collapsedNavGroups, setCollapsedNavGroups] = useState<Record<NavGroupKey, boolean>>({
    studio: false,
    system: false,
  });
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newGenre, setNewGenre] = useState(GENRE_OPTIONS[0]);
  const [newLogline, setNewLogline] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fallbackDirInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSection(initialSection);
    const grp = TAB_TO_NAV_GROUP[initialSection];
    setCollapsedNavGroups((prev) => (prev[grp] ? { ...prev, [grp]: false } : prev));
  }, [initialSection]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeStats = useMemo(() => {
    let images = activeProject.characters.filter((c) => Boolean(c.avatarDataUrl)).length;
    for (const sc of activeProject.scenes) {
      for (const blk of sc.blocks) {
        if (blk.type === 'image' && blk.imageDataUrl) images += 1;
      }
    }
    const references = activeProject.bible?.references?.length ?? 0;
    const bibleFields = activeProject.bible
      ? [
          activeProject.bible.premise,
          activeProject.bible.worldLore,
          activeProject.bible.plotOutline,
          activeProject.bible.gameplayNotes,
          activeProject.bible.visualAudio,
          activeProject.bible.targetAudience,
        ].filter((v) => Boolean(v?.trim())).length
      : 0;

    return {
      words: countProjectWords(activeProject),
      scenes: activeProject.scenes.length,
      characters: activeProject.characters.length,
      variables: activeProject.variables.length,
      images,
      references,
      bibleFields,
      customSections: activeProject.bible?.sections?.length ?? 0,
    };
  }, [activeProject]);

  const totalScenesAcrossWorkspace = useMemo(
    () => projects.reduce((sum, p) => sum + p.scenes.length, 0),
    [projects]
  );

  const recentProjects = useMemo(
    () => [...projects].sort((a, b) => b.updatedAt - a.updatedAt),
    [projects]
  );

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const handleSelectSection = (next: HubSection) => {
    setSection(next);
    const grp = TAB_TO_NAV_GROUP[next];
    setCollapsedNavGroups((prev) => (prev[grp] ? { ...prev, [grp]: false } : prev));
  };

  const toggleNavGroup = (group: NavGroupKey) => {
    setCollapsedNavGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const allNavGroupsCollapsed = collapsedNavGroups.studio && collapsedNavGroups.system;

  const handleToggleAllNavGroups = () => {
    const next = !allNavGroupsCollapsed;
    setCollapsedNavGroups({ studio: next, system: next });
  };

  const handleJumpToWorkspaceTab = (tab: WorkspaceTab) => {
    onClose();
    if (onOpenTab) {
      onOpenTab(tab);
    } else if (tab === 'overview' && onOpenOverview) {
      onOpenOverview();
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreateProject(newTitle.trim(), newGenre, newLogline.trim());
    setNewTitle('');
    setNewLogline('');
    setShowCreateForm(false);
    onClose();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportProject(text);
      if (res.ok) {
        setImportNotice({ type: 'ok', text: 'Проект успешно импортирован и открыт.' });
      } else {
        setImportNotice({ type: 'err', text: res.error ?? 'Не удалось импортировать файл.' });
      }
    };
    reader.readAsText(file);
  };

  const studioLabel = studioName?.trim() || 'Мастерская';

  const navBtnClass = (tab: HubSection) =>
    `flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap text-left shrink-0 md:shrink md:w-full ${
      section === tab
        ? 'bg-white/22 text-white font-semibold'
        : 'text-white/85 hover:bg-white/10 hover:text-white'
    }`;

  const renderGroupHeader = (
    groupKey: NavGroupKey,
    label: string,
    itemCount: number,
    isFirst = false,
    alertCount = 0
  ) => {
    const isCollapsed = collapsedNavGroups[groupKey];
    const hasActiveTab = TAB_TO_NAV_GROUP[section] === groupKey;
    return (
      <button
        type="button"
        onClick={() => toggleNavGroup(groupKey)}
        aria-expanded={!isCollapsed}
        className={`hidden md:flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors select-none ${
          isFirst ? '' : 'mt-1.5 pt-2 border-t border-white/12 rounded-t-none'
        } ${
          isCollapsed && hasActiveTab
            ? 'text-white bg-white/10'
            : 'text-white/70 hover:text-white hover:bg-white/10'
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          {isCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" />
          )}
          <span className="truncate">{label}</span>
        </span>
        {isCollapsed && (
          <span className="font-mono text-[10.5px] tabular-nums text-white/75 shrink-0">
            {alertCount > 0 ? `${alertCount} · ${itemCount}` : itemCount}
          </span>
        )}
      </button>
    );
  };

  const groupItemsClass = (groupKey: NavGroupKey) =>
    collapsedNavGroups[groupKey]
      ? 'flex md:hidden gap-1 shrink-0'
      : 'flex md:flex-col gap-1 shrink-0 md:shrink';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Сценариум — меню файла и управление проектами"
      className="print:hidden fixed inset-0 z-50 flex flex-col md:flex-row bg-[#FAF9F8] text-[#252423]"
    >
      {/* Hidden shared JSON import input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* Left Accent Rail (Identical Microsoft Word Backstage Style to WordFileBackstage) */}
      <aside className="w-full md:w-64 shrink-0 bg-[var(--theme-accent)] text-white flex flex-col max-h-[42vh] md:max-h-none md:h-full overflow-hidden">
        {/* Pinned Top Controls */}
        <div className="shrink-0 px-3.5 pt-3 pb-2.5 border-b border-white/15 space-y-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-white/95 hover:bg-white/15 transition-colors w-full text-left"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/50 shrink-0">
              <ArrowLeft className="h-3.5 w-3.5" />
            </span>
            <span className="truncate">Назад</span>
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onSaveNow}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/25 transition-colors whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5 shrink-0" />
              <span>Сохранить</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenExport();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/25 transition-colors whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5 shrink-0" />
              <span>Экспорт</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSearch?.();
            }}
            className="flex w-full items-center justify-between gap-2 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/25 whitespace-nowrap text-left"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="h-3.5 w-3.5 shrink-0 opacity-90" />
              <span className="truncate">Поиск по сценарию</span>
            </span>
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] text-white/90 shrink-0">
              Ctrl+K
            </kbd>
          </button>

          <div className="hidden md:flex items-center justify-between pt-0.5 px-1 text-[11px] text-white/70">
            <span>Категории меню</span>
            <button
              type="button"
              onClick={handleToggleAllNavGroups}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-white/85 hover:bg-white/15 hover:text-white transition-colors whitespace-nowrap"
              title={
                allNavGroupsCollapsed ? 'Развернуть все категории' : 'Свернуть все категории'
              }
            >
              {allNavGroupsCollapsed ? (
                <ChevronsUpDown className="h-3 w-3 shrink-0" />
              ) : (
                <ChevronsDownUp className="h-3 w-3 shrink-0" />
              )}
              <span>{allNavGroupsCollapsed ? 'Развернуть' : 'Свернуть'}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Category Navigation */}
        <nav
          aria-label="Навигация Сценариум"
          className="backstage-nav-scroll flex-1 min-h-0 overflow-y-auto overflow-x-auto md:overflow-x-hidden overscroll-contain p-2 flex md:flex-col gap-1"
        >
          {/* Group 1: Studio / Scenarios */}
          {renderGroupHeader('studio', 'Сценариум', 3, true, issues.length)}
          <div className={groupItemsClass('studio')}>
            <button
              type="button"
              onClick={() => handleSelectSection('home')}
              className={navBtnClass('home')}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Home className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span className="truncate">Главная</span>
              </span>
              {issues.length > 0 && (
                <span className="font-mono text-[11px] font-semibold tabular-nums text-white shrink-0">
                  {issues.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSelectSection('projects')}
              className={navBtnClass('projects')}
            >
              <span className="flex items-center gap-2 min-w-0">
                <FolderKanban className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span className="truncate">Мои проекты</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-white/70 shrink-0">
                {projects.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSection('current')}
              className={navBtnClass('current')}
            >
              <span className="flex items-center gap-2 min-w-0">
                <FileText className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span className="truncate">Свойства проекта</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-white/70 shrink-0">
                {activeStats.scenes}
              </span>
            </button>
          </div>

          {/* Group 2: Data & System */}
          {renderGroupHeader('system', 'Данные и система', 3)}
          <div className={groupItemsClass('system')}>
            <button
              type="button"
              onClick={() => handleSelectSection('manage')}
              className={navBtnClass('manage')}
            >
              <span className="flex items-center gap-2 min-w-0">
                <FolderOpen className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span className="truncate">Управление файлами</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSection('folder')}
              className={navBtnClass('folder')}
            >
              <span className="flex items-center gap-2 min-w-0">
                <DatabaseBackup className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span className="truncate">Рабочая папка и копии</span>
              </span>
              {folder.status === 'connected' && (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#A7F3D0]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSelectSection('settings')}
              className={navBtnClass('settings')}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Settings className="h-3.5 w-3.5 shrink-0 opacity-90" />
                <span className="truncate">Настройки</span>
              </span>
            </button>
          </div>

          {(onReturnToStudio || onOpenDiary || onOpenDoska) && (
            <div className="md:hidden flex items-center gap-1.5 shrink-0">
              {onReturnToStudio && (
                <button
                  type="button"
                  onClick={onReturnToStudio}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/12 hover:bg-white/22 px-2.5 py-1.5 text-xs font-medium text-white transition-colors"
                >
                  <FlaskConical className="h-3.5 w-3.5 shrink-0 opacity-90" />
                  <span>{studioLabel}</span>
                  <ArrowLeftRight className="h-3 w-3 shrink-0 opacity-80" />
                </button>
              )}
              {onOpenDiary && (
                <button
                  type="button"
                  onClick={onOpenDiary}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/12 hover:bg-white/22 px-2.5 py-1.5 text-xs font-medium text-white transition-colors"
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-90" />
                  <span>Дневник</span>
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
          )}
        </nav>

        {/* Pinned Workspace Switcher & Footer */}
        <div className="hidden md:flex shrink-0 flex-col border-t border-white/15">
          {(onReturnToStudio || onOpenDiary || onOpenDoska) && (
            <div className="px-2.5 pt-2 pb-1.5 space-y-1">
              {onReturnToStudio && (
                <button
                  type="button"
                  onClick={onReturnToStudio}
                  title={`Переключиться обратно в «${studioLabel}»`}
                  className="w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium bg-white/12 hover:bg-white/22 text-white transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FlaskConical className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span className="truncate">{studioLabel}</span>
                  </span>
                  <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
                </button>
              )}
              {onOpenDiary && (
                <button
                  type="button"
                  onClick={onOpenDiary}
                  title="Переключиться в «Дневник»"
                  className="w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium bg-white/12 hover:bg-white/22 text-white transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span className="truncate">Дневник</span>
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
          )}
          <div className="flex items-center justify-between gap-2 px-4 py-2 border-t border-white/10 text-[11px] text-white/75">
            <span className="font-medium text-white/95 truncate inline-flex items-center gap-1.5">
              <Feather className="h-3 w-3 shrink-0 opacity-90" />
              Сценариум
            </span>
            <span className="font-mono tabular-nums shrink-0">
              {projects.length} · {totalScenesAcrossWorkspace} · {activeStats.characters}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Backstage Workspace */}
      <div className="flex-1 min-w-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 lg:px-7">
        <div className="w-full max-w-none space-y-4">
          {importNotice && (
            <div
              className={`px-3.5 py-2 rounded-lg text-xs border flex items-center justify-between gap-2 ${
                importNotice.type === 'ok'
                  ? 'bg-[#ECFDF5] border-[#107C41]/25 text-[#15803D]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
              }`}
            >
              <span>{importNotice.text}</span>
              <button
                type="button"
                onClick={() => setImportNotice(null)}
                aria-label="Скрыть уведомление"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* TAB 0: HOME DASHBOARD (Matching WordFileBackstage Cockpit) */}
          {section === 'home' && (
            <>
              {/* Compact Single-Row Header */}
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between border-b border-[#E1DFDD] pb-3">
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#181917] truncate">
                    Сценариум — Главная
                  </h1>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#605E5C] tabular-nums">
                    <span className="font-mono">{todayIso}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Проектов:{' '}
                      <strong className="font-mono text-[#181917]">{projects.length}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Сцен в проекте:{' '}
                      <strong className="font-mono text-[#181917]">{activeStats.scenes}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Слов:{' '}
                      <strong className="font-mono text-[#181917]">{activeStats.words}</strong>
                    </span>
                    {issues.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#B45309]">
                          Замечаний по ветвлениям: {issues.length}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] whitespace-nowrap shrink-0"
                  >
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                    <span className="truncate max-w-[200px]">
                      Вернуться к проекту ({activeProject.title || 'Без названия'})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1] whitespace-nowrap shrink-0"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                    <span>Открыть (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSection('settings')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#605E5C] hover:text-[#181917] hover:bg-[#F3F2F1] whitespace-nowrap shrink-0"
                    title="Настройки редактора"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Настройки</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectSection('projects');
                      setShowCreateForm(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap shrink-0"
                  >
                    <FilePlus2 className="h-3.5 w-3.5" />
                    <span>Новый проект</span>
                  </button>
                </div>
              </div>

              {/* Dense 4-Column Studio KPI & Quick-Access Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectSection('projects')}
                  className="group rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-3 text-left transition-colors hover:border-[var(--theme-accent)]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#605E5C]">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <FolderKanban className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                      <span className="truncate">Проекты</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#797775] group-hover:text-[var(--theme-accent)] shrink-0" />
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-bold text-[#181917] tabular-nums">
                      {projects.length}
                    </span>
                    <span className="text-[11px] font-medium text-[#605E5C] tabular-nums truncate">
                      {totalScenesAcrossWorkspace} сцен всего
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#605E5C] tabular-nums truncate">
                    <span className="truncate">Открыт: {activeProject.title || 'Без названия'}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleJumpToWorkspaceTab('overview')}
                  className="group rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-3 text-left transition-colors hover:border-[var(--theme-accent)]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#605E5C]">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <BookOpen className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                      <span className="truncate">О проекте и мудборд</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#797775] group-hover:text-[var(--theme-accent)] shrink-0" />
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-bold text-[#181917] tabular-nums">
                      {activeStats.references}
                    </span>
                    <span className="text-[11px] font-medium text-[#605E5C] tabular-nums truncate">
                      референсов
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#605E5C] tabular-nums truncate">
                    <span>{activeStats.bibleFields}/6 осн. разделов</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeStats.customSections} своих</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleJumpToWorkspaceTab('script')}
                  className="group rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-3 text-left transition-colors hover:border-[var(--theme-accent)]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#605E5C]">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <FileText className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                      <span className="truncate">Сценарий и мир</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#797775] group-hover:text-[var(--theme-accent)] shrink-0" />
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-bold text-[#181917] tabular-nums">
                      {activeStats.scenes}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#181917] tabular-nums truncate">
                      {activeStats.words} сл.
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#605E5C] tabular-nums truncate">
                    <span>{activeStats.characters} перс.</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeStats.variables} перем.</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeStats.images} илл.</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectSection('folder')}
                  className="group rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-3 text-left transition-colors hover:border-[var(--theme-accent)]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#605E5C]">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <HardDrive className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                      <span className="truncate">Папка и снимки</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#797775] group-hover:text-[var(--theme-accent)] shrink-0" />
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-bold text-[#181917] tabular-nums">
                      {folder.snapshots.length}
                    </span>
                    <span
                      className={`text-[11px] font-semibold truncate ${
                        folder.status === 'connected' ? 'text-[#15803D]' : 'text-[#605E5C]'
                      }`}
                    >
                      {folder.status === 'connected'
                        ? folder.folderName || 'ПК подключён'
                        : 'Локальный кеш'}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#605E5C] tabular-nums truncate">
                    <span>
                      {lastSavedAt
                        ? `Сохранено ${new Date(lastSavedAt).toLocaleTimeString('ru-RU', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}`
                        : 'Автосохранение активно'}
                    </span>
                  </div>
                </button>
              </div>

              {/* Main 2-Column Cockpit Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                {/* LEFT PRIMARY COLUMN: Recent Projects + Quick Workspace Links */}
                <div className="xl:col-span-7 2xl:col-span-8 space-y-4">
                  <section className="rounded-lg border border-[#E1DFDD] bg-white overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDEBE9] bg-[#FAF9F8] px-4 py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <FolderKanban className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                        <h2 className="text-sm font-semibold text-[#181917] truncate">
                          Недавние проекты
                        </h2>
                        <span className="font-mono text-xs text-[#605E5C] tabular-nums">
                          ({projects.length})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectSection('projects')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-accent)] hover:underline whitespace-nowrap shrink-0"
                      >
                        <span>Все проекты</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="divide-y divide-[#EDEBE9]">
                      {recentProjects.slice(0, 7).map((proj) => {
                        const isActive = proj.id === activeProject.id;
                        const words = countProjectWords(proj);
                        const refsCount = proj.bible?.references?.length ?? 0;
                        return (
                          <div
                            key={proj.id}
                            onClick={() => {
                              onSelectProject(proj.id);
                              onClose();
                            }}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onSelectProject(proj.id);
                                onClose();
                              }
                            }}
                            className="group flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between px-4 py-2.5 hover:bg-[#FAF9F8] transition-colors cursor-pointer"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="truncate text-sm font-semibold text-[#181917] group-hover:text-[var(--theme-accent)] transition-colors">
                                  {proj.title}
                                </span>
                                {isActive && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--theme-accent)] shrink-0">
                                    <Check className="h-3 w-3" />
                                    Открыт
                                  </span>
                                )}
                                <span className="hidden sm:inline text-[11px] text-[#605E5C] shrink-0 truncate">
                                  · {proj.genre || 'Без жанра'}
                                </span>
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#605E5C] tabular-nums">
                                <span className="sm:hidden">{proj.genre || 'Без жанра'}</span>
                                <span className="font-mono">{proj.scenes.length} сцен</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{proj.characters.length} перс.</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{words} сл.</span>
                                {refsCount > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono">{refsCount} реф.</span>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                              <span className="font-mono text-[11px] text-[#797775] tabular-nums hidden md:inline">
                                {formatUpdatedDate(proj.updatedAt)}
                              </span>
                              <div
                                className="flex items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectProject(proj.id);
                                    handleJumpToWorkspaceTab('overview');
                                  }}
                                  className="rounded border border-[#E1DFDD] bg-white px-2 py-0.5 text-[11px] font-medium text-[#323130] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] whitespace-nowrap"
                                >
                                  О проекте
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectProject(proj.id);
                                    handleJumpToWorkspaceTab('script');
                                  }}
                                  className="rounded border border-[#E1DFDD] bg-white px-2 py-0.5 text-[11px] font-medium text-[#323130] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] whitespace-nowrap"
                                >
                                  Сценарий
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectProject(proj.id);
                                    handleJumpToWorkspaceTab('graph');
                                  }}
                                  className="rounded border border-[#E1DFDD] bg-white px-2 py-0.5 text-[11px] font-medium text-[#605E5C] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] whitespace-nowrap"
                                >
                                  Схема
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Quick Jump to Active Project Sections */}
                  <section className="rounded-lg border border-[#E1DFDD] bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-[#181917]">
                        Разделы открытого проекта
                      </h2>
                      <span className="text-xs text-[#605E5C] truncate">
                        {activeProject.title}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {[
                        {
                          tab: 'overview' as WorkspaceTab,
                          icon: BookOpen,
                          label: 'О проекте',
                          meta: `${activeStats.references} реф.`,
                        },
                        {
                          tab: 'script' as WorkspaceTab,
                          icon: FileText,
                          label: 'Сценарий',
                          meta: `${activeStats.scenes} сцен`,
                        },
                        {
                          tab: 'graph' as WorkspaceTab,
                          icon: GitBranch,
                          label: 'Схема',
                          meta: 'Карта связей',
                        },
                        {
                          tab: 'characters' as WorkspaceTab,
                          icon: Users,
                          label: 'Персонажи',
                          meta: `${activeStats.characters} героев`,
                        },
                        {
                          tab: 'variables' as WorkspaceTab,
                          icon: SlidersHorizontal,
                          label: 'Переменные',
                          meta: `${activeStats.variables} шт.`,
                        },
                        {
                          tab: 'playtest' as WorkspaceTab,
                          icon: Play,
                          label: 'Плейтест',
                          meta: 'Проверка игры',
                        },
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.tab}
                            type="button"
                            onClick={() => handleJumpToWorkspaceTab(item.tab)}
                            className="flex items-center gap-2.5 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-2.5 text-left hover:border-[var(--theme-accent)] hover:bg-white transition-colors"
                          >
                            <Icon className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#181917] truncate">
                                {item.label}
                              </div>
                              <div className="text-[11px] text-[#605E5C] font-mono tabular-nums truncate">
                                {item.meta}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </div>

                {/* RIGHT RAIL COLUMN: Branch Diagnostics + Storage Summary */}
                <div className="xl:col-span-5 2xl:col-span-4 space-y-4">
                  <section className="rounded-lg border border-[#E1DFDD] bg-white overflow-hidden">
                    <div className="flex items-center justify-between gap-2 border-b border-[#EDEBE9] bg-[#FAF9F8] px-4 py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <BellRing
                          className={`h-4 w-4 shrink-0 ${
                            issues.length > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
                          }`}
                        />
                        <h2 className="text-sm font-semibold text-[#181917] truncate">
                          Проверка логики сценария
                        </h2>
                        {issues.length > 0 && (
                          <span className="font-mono text-xs font-semibold text-[#B45309] tabular-nums shrink-0">
                            ({issues.length})
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleJumpToWorkspaceTab('graph')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-accent)] hover:underline whitespace-nowrap shrink-0"
                      >
                        <span>На схему</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>

                    {issues.length === 0 ? (
                      <div className="flex items-center gap-2 px-4 py-3 text-xs text-[#605E5C]">
                        <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" />
                        <span>Замечаний нет — все сцены и переходы связаны корректно.</span>
                      </div>
                    ) : (
                      <div className="divide-y divide-[#EDEBE9] max-h-72 overflow-y-auto">
                        {issues.slice(0, 8).map((issue) => (
                          <button
                            key={issue.id}
                            type="button"
                            onClick={() => {
                              if (issue.sceneId) {
                                onSelectScene?.(issue.sceneId);
                                handleJumpToWorkspaceTab('script');
                              }
                            }}
                            className="w-full flex items-start gap-2.5 px-4 py-2.5 text-left hover:bg-[#FAF9F8] transition-colors"
                          >
                            <AlertTriangle className="h-3.5 w-3.5 text-[#B45309] shrink-0 mt-0.5" />
                            <span className="text-xs text-[#181917] leading-snug">
                              {issue.message}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="rounded-lg border border-[#E1DFDD] bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FolderSync className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                        <h2 className="text-sm font-semibold text-[#181917] truncate">
                          Сохранение и резервные копии
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectSection('folder')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-accent)] hover:underline whitespace-nowrap shrink-0"
                      >
                        <span>Открыть</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="text-xs text-[#605E5C] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span>Рабочая папка:</span>
                        <span className="font-medium text-[#181917] truncate">
                          {folder.folderName || 'Не подключена'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Точек восстановления:</span>
                        <span className="font-mono font-semibold tabular-nums text-[#181917]">
                          {folder.snapshots.length}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Статус кеша:</span>
                        <span className="font-mono tabular-nums text-[#181917]">
                          {saveStatus === 'error'
                            ? saveError || 'Ошибка'
                            : lastSavedAt
                              ? new Date(lastSavedAt).toLocaleTimeString('ru-RU', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Активно'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#EDEBE9] flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void folder.onCreateManualSnapshot()}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
                      >
                        <Save className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                        Создать снимок
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenExport();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
                      >
                        <Download className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                        Экспорт (Word / PDF)
                      </button>
                    </div>
                  </section>
                </div>
              </div>
            </>
          )}

          {/* TAB 1: PROJECTS */}
          {section === 'projects' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">
                    Мои проекты
                  </h1>
                  <p className="mt-1 text-sm text-[#605E5C] tabular-nums">
                    Всего проектов: {projects.length} · Все изменения сохраняются автоматически
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Открыть (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    Новый проект
                  </button>
                </div>
              </div>

              {showCreateForm && (
                <form
                  onSubmit={handleCreateSubmit}
                  className="p-4 rounded-xl border border-[#D2D0CE] bg-white space-y-3"
                >
                  <div className="text-xs font-semibold text-[#181917]">
                    Создание нового игрового сценария
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                        Название игры
                      </label>
                      <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Например: Хроники Северного ветра"
                        autoFocus
                        className="w-full px-3 py-1.5 text-xs rounded-md border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                        Жанр
                      </label>
                      <select
                        value={newGenre}
                        onChange={(e) => setNewGenre(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-md border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                      >
                        {GENRE_OPTIONS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                      Короткое описание (необязательно)
                    </label>
                    <input
                      type="text"
                      value={newLogline}
                      onChange={(e) => setNewLogline(e.target.value)}
                      placeholder="О чём ваша игра в одном предложении..."
                      className="w-full px-3 py-1.5 text-xs rounded-md border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="px-3 py-1.5 text-xs text-[#605E5C] hover:text-[#181917]"
                    >
                      Отмена
                    </button>
                    <button
                      type="submit"
                      disabled={!newTitle.trim()}
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] disabled:opacity-50 rounded-md"
                    >
                      Создать и открыть
                    </button>
                  </div>
                </form>
              )}

              <div className="divide-y divide-[#E1DFDD] border border-[#E1DFDD] rounded-xl overflow-hidden bg-white">
                {projects.map((proj) => {
                  const isActive = proj.id === activeProject.id;
                  const words = countProjectWords(proj);

                  return (
                    <div
                      key={proj.id}
                      className={`px-4 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors ${
                        isActive
                          ? 'bg-[var(--theme-accent-soft)]'
                          : 'bg-white hover:bg-[#FAF9F8]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProject(proj.id);
                          onClose();
                        }}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-sm font-semibold truncate ${
                              isActive ? 'text-[var(--theme-accent-ink)]' : 'text-[#181917]'
                            }`}
                          >
                            {proj.title}
                          </span>
                          {isActive && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--theme-accent-ink)] shrink-0">
                              <Check className="w-3 h-3" />
                              Открыт
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-[#605E5C] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                          <span>{proj.genre || 'Без жанра'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{proj.scenes.length} сцен</span>
                          <span aria-hidden="true">·</span>
                          <span>{proj.characters.length} перс.</span>
                          <span aria-hidden="true">·</span>
                          <span>{words} слов</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatUpdatedDate(proj.updatedAt)}</span>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectProject(proj.id);
                              onClose();
                            }}
                            className="px-2.5 py-1.5 text-xs font-medium text-[var(--theme-accent-ink)] hover:bg-[var(--theme-accent-soft)] rounded-md transition-colors whitespace-nowrap"
                          >
                            Открыть
                          </button>
                        )}
                        <button
                          type="button"
                          title="Создать копию проекта"
                          onClick={() => onDuplicateProject(proj.id)}
                          className="p-1.5 text-[#605E5C] hover:text-[#181917] hover:bg-[#EDEBE9] rounded-md transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        {confirmDeleteId === proj.id ? (
                            <div className="flex items-center gap-1.5 pl-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteProject(proj.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 text-xs font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-md whitespace-nowrap"
                              >
                                Удалить
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-1 text-xs text-[#605E5C] hover:text-[#181917]"
                              >
                                Отмена
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              title="Удалить проект"
                              aria-label={`Удалить проект ${proj.title}`}
                              onClick={() => setConfirmDeleteId(proj.id)}
                              className="p-1.5 text-[#787A74] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 2: FILE MANAGEMENT (Matching WordFileBackstage 'manage' tab) */}
          {section === 'manage' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">
                  Управление файлами
                </h1>
                <p className="mt-1 text-sm text-[#605E5C]">
                  Создание сценариев, открытие файлов JSON и экспорт готовых документов.
                </p>
              </div>

              <section className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#605E5C]">
                  Создать и открыть
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectSection('projects');
                      setShowCreateForm(true);
                    }}
                    className="flex items-start gap-3.5 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)]/50"
                  >
                    <span className="rounded-lg bg-[var(--theme-accent-soft)] p-2.5 text-[var(--theme-accent)] shrink-0">
                      <FilePlus2 className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#181917]">Новый проект</div>
                      <div className="mt-0.5 text-xs text-[#605E5C]">
                        Создать чистый сценарий с нуля
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-start gap-3.5 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)]/50"
                  >
                    <span className="rounded-lg bg-[#F3F2F1] p-2.5 text-[#323130] shrink-0">
                      <FolderOpen className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#181917]">Открыть (.json)</div>
                      <div className="mt-0.5 text-xs text-[#605E5C]">
                        Импортировать сценарий из сохранённого JSON-файла
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectSection('folder')}
                    className="flex items-start gap-3.5 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)]/50"
                  >
                    <span className="rounded-lg bg-[var(--theme-accent-soft)] p-2.5 text-[var(--theme-accent)] shrink-0">
                      <FolderSync className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#181917]">Рабочая папка</div>
                      <div className="mt-0.5 text-xs text-[#605E5C]">
                        Подключить папку на компьютере и автосохранение
                      </div>
                    </div>
                  </button>
                </div>
              </section>

              <section className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#605E5C]">
                  Активный проект
                </h2>
                <div className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDEBE9] pb-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#605E5C] tabular-nums">
                        <span>{activeProject.genre || 'Без жанра'}</span>
                        <span>·</span>
                        <span>{activeStats.scenes} сцен</span>
                        <span>·</span>
                        <span>{activeStats.words} слов</span>
                      </div>
                      <div className="mt-0.5 text-lg font-bold text-[#181917]">
                        {activeProject.title || 'Без названия'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDuplicateProject(activeProject.id);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Дублировать</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenExport();
                      }}
                      className="flex items-start gap-3 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 text-left hover:border-[var(--theme-accent)] hover:bg-white"
                    >
                      <FileDown className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-semibold text-[#181917]">
                          Экспорт (Word / PDF / Ren&apos;Py)
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#605E5C]">
                          Сформировать готовый документ или скрипт для движка
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={folder.onSaveActiveProjectToDisk}
                      className="flex items-start gap-3 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 text-left hover:border-[var(--theme-accent)] hover:bg-white"
                    >
                      <Save className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-semibold text-[#181917]">
                          Сохранить файл (.scenarium.json)
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#605E5C]">
                          Скачать резервный файл активного сценария на компьютер
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleJumpToWorkspaceTab('overview')}
                      className="flex items-start gap-3 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 text-left hover:border-[var(--theme-accent)] hover:bg-white"
                    >
                      <BookOpen className="h-5 w-5 text-[var(--theme-accent)] shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-semibold text-[#181917]">
                          Досье и референсы проекта
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#605E5C]">
                          Открыть раздел «О проекте» и прикреплённые материалы
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}

          {/* TAB 3: WORKING FOLDER & DATA PROTECTION */}
          {section === 'folder' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">
                  Рабочая папка и защита данных
                </h1>
                <p className="mt-1 text-sm text-[#605E5C]">
                  Подключение локальной папки на компьютере, точки восстановления в браузере и экспорт файлов.
                </p>
              </div>

              <div className="space-y-6">
                <input
                  ref={fallbackDirInputRef}
                  type="file"
                  multiple
                  accept=".json,application/json"
                  {...({ webkitdirectory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      void folder.onLoadFilesFromFallbackFolder(e.target.files);
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                {/* Working Folder Connection Card */}
                <div className="p-5 rounded-xl border border-[#E1DFDD] bg-white space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)] flex items-center justify-center shrink-0">
                        <HardDrive className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#181917]">
                          {folder.folderName
                            ? `Рабочая папка: ${folder.folderName}`
                            : 'Локальная рабочая папка на компьютере'}
                        </div>
                        <p className="text-xs text-[#605E5C] mt-0.5 leading-relaxed">
                          {folder.status === 'connected' || folder.status === 'syncing'
                            ? 'Все изменения сценария автоматически записываются в файлы .scenarium.json прямо в вашу папку.'
                            : folder.status === 'needs_permission'
                              ? 'Браузер помнит вашу папку. Подтвердите доступ, чтобы возобновить автосохранение файлов на диск.'
                              : 'Выберите папку на компьютере, чтобы хранить сценарии в реальных файлах и открывать их напрямую оттуда.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {folder.status === 'needs_permission' && (
                        <button
                          type="button"
                          onClick={() => void folder.onReconnectFolderPermission()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md whitespace-nowrap"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Возобновить доступ
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void folder.onChooseWorkingFolder()}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                          folder.status === 'disconnected'
                            ? 'text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)]'
                            : 'text-[#252423] bg-[#FAF9F8] border border-[#D2D0CE] hover:bg-[#F3F2F1]'
                        }`}
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        {folder.folderName ? 'Сменить папку' : 'Выбрать рабочую папку'}
                      </button>

                      {(folder.status === 'connected' || folder.status === 'syncing') && (
                        <button
                          type="button"
                          onClick={() => void folder.onSyncFolderNow()}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--theme-accent-ink)] bg-[var(--theme-accent-soft)] hover:opacity-90 rounded-md whitespace-nowrap"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${
                              folder.status === 'syncing' ? 'animate-spin' : ''
                            }`}
                          />
                          Синхронизировать
                        </button>
                      )}

                      {folder.folderName && (
                        <button
                          type="button"
                          title="Отключить рабочую папку"
                          onClick={() => void folder.onDisconnectWorkingFolder()}
                          className="p-2 text-[#787A74] hover:text-[#B91C1C] rounded-md hover:bg-[#EDEBE9]"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Auto-sync toggle + Fallback disk actions */}
                  <div className="pt-3 border-t border-[#E1DFDD] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-4">
                      {(folder.status === 'connected' || folder.status === 'syncing') && (
                        <label className="inline-flex items-center gap-2 cursor-pointer text-[#252423]">
                          <input
                            type="checkbox"
                            checked={folder.autoSync}
                            onChange={(e) => folder.onSetAutoSync(e.target.checked)}
                            className="w-3.5 h-3.5 rounded accent-[var(--theme-accent)]"
                          />
                          Автосохранение в папку при правках
                        </label>
                      )}
                      {folder.lastSyncedAt && (
                        <span className="text-[11px] text-[#605E5C] tabular-nums">
                          Записано на диск:{' '}
                          {new Date(folder.lastSyncedAt).toLocaleTimeString('ru-RU', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fallbackDirInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#252423] bg-[#FAF9F8] border border-[#D2D0CE] hover:bg-[#F3F2F1] rounded-md whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Открыть папку с файлами
                      </button>
                      <button
                        type="button"
                        onClick={folder.onSaveActiveProjectToDisk}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#252423] bg-[#FAF9F8] border border-[#D2D0CE] hover:bg-[#F3F2F1] rounded-md whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Сохранить файл на диск
                      </button>
                    </div>
                  </div>

                  {folder.folderNotice && (
                    <div className="px-3 py-2 rounded-lg bg-[var(--theme-accent-soft)] border border-[var(--theme-accent)]/25 text-xs text-[var(--theme-accent-ink)]">
                      {folder.folderNotice}
                    </div>
                  )}

                  {folder.folderError && (
                    <div className="px-3 py-2 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                      {folder.folderError}
                    </div>
                  )}
                </div>

                {/* Files Found Inside Working Folder */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#181917]">
                      Файлы проектов в рабочей папке
                      {folder.folderFiles.length > 0 && (
                        <span className="ml-1.5 font-mono tabular-nums text-[#787A74]">
                          ({folder.folderFiles.length})
                        </span>
                      )}
                    </h3>
                    {folder.isFallbackFolder && (
                      <span className="text-[11px] text-[#605E5C]">
                        Режим чтения папки · сохраняйте обновлённый файл кнопкой выше
                      </span>
                    )}
                  </div>

                  {folder.folderFiles.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-[#D2D0CE] bg-white text-xs text-[#605E5C]">
                      {folder.status === 'connected'
                        ? 'В подключённой папке пока нет сохранённых сценариев. Нажмите «Синхронизировать», чтобы записать текущие проекты.'
                        : 'Подключите рабочую папку или выберите папку с файлами .scenarium.json — они появятся здесь для быстрого открытия.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E1DFDD] border border-[#E1DFDD] rounded-xl overflow-hidden bg-white">
                      {folder.folderFiles.map((file) => {
                        const isLoadedActive =
                          file.projectId !== null && file.projectId === activeProject.id;
                        return (
                          <div
                            key={file.fileName}
                            className="px-4 py-3 bg-white flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-[#181917] truncate">
                                {file.title}
                              </div>
                              <div className="mt-0.5 text-[11px] text-[#605E5C] flex flex-wrap items-center gap-x-2 tabular-nums">
                                <span className="font-mono truncate max-w-[220px]">
                                  {file.fileName}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{file.sceneCount} сцен</span>
                                <span aria-hidden="true">·</span>
                                <span>{formatFileSize(file.sizeBytes)}</span>
                                <span aria-hidden="true">·</span>
                                <span>{formatUpdatedDate(file.updatedAt)}</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await folder.onOpenFileFromWorkingFolder(file);
                                if (res.ok) onClose();
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-[var(--theme-accent-ink)] bg-[var(--theme-accent-soft)] hover:opacity-90 rounded-md whitespace-nowrap"
                            >
                              {isLoadedActive ? 'Загрузить с диска' : 'Открыть'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* IndexedDB Local Vault Restore Points */}
                <div className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-semibold text-[#181917] inline-flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-[var(--theme-accent-ink)]" />
                        Локальные точки восстановления (резервное хранилище)
                      </h3>
                      <p className="text-[11px] text-[#605E5C] mt-0.5">
                        Дополнительная защита в базе браузера IndexedDB (выдерживает большие проекты с картинками).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void folder.onCreateManualSnapshot()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-[#FAF9F8] border border-[#D2D0CE] hover:bg-[#F3F2F1] rounded-md whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Создать снимок
                    </button>
                  </div>

                  {folder.snapshots.length === 0 ? (
                    <p className="text-xs text-[#605E5C]">
                      Снимки восстановления создаются автоматически в процессе работы, а также по кнопке «Создать снимок».
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E1DFDD] border border-[#E1DFDD] rounded-xl overflow-hidden">
                      {folder.snapshots.map((snap) => (
                        <div
                          key={snap.id}
                          className="px-4 py-2.5 bg-white flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#181917] truncate">
                              {snap.activeProjectTitle}
                              <span className="ml-2 font-normal text-[#605E5C]">
                                — {snap.reason}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#787A74] tabular-nums mt-0.5">
                              {formatUpdatedDate(snap.createdAt)} · {snap.projectCount} пр. ·{' '}
                              {snap.sceneCount} сцен
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {confirmRestoreId === snap.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await folder.onRestoreFromSnapshot(snap);
                                    setConfirmRestoreId(null);
                                  }}
                                  className="px-2.5 py-1 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md whitespace-nowrap"
                                >
                                  Подтвердить откат
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRestoreId(null)}
                                  className="px-2 py-1 text-xs text-[#605E5C]"
                                >
                                  Отмена
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRestoreId(snap.id)}
                                  className="px-2.5 py-1 text-xs font-medium text-[var(--theme-accent-ink)] hover:bg-[var(--theme-accent-soft)] rounded-md whitespace-nowrap"
                                >
                                  Восстановить
                                </button>
                                <button
                                  type="button"
                                  aria-label="Удалить точку восстановления"
                                  onClick={() => void folder.onRemoveSnapshot(snap.id)}
                                  className="p-1 text-[#787A74] hover:text-[#B91C1C]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* TAB 4: CURRENT PROJECT PROPERTIES */}
          {section === 'current' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">
                  Свойства текущего проекта
                </h1>
                <p className="mt-1 text-sm text-[#605E5C]">
                  Основные сведения о сценарии, статистика и быстрый переход к досье или экспорту.
                </p>
              </div>

              <div className="space-y-6 max-w-3xl">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3.5 rounded-xl bg-white border border-[#E1DFDD]">
                    <div className="text-[11px] text-[#605E5C]">Сцен</div>
                    <div className="mt-0.5 text-xl font-bold font-mono tabular-nums text-[#181917]">
                      {activeStats.scenes}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-[#E1DFDD]">
                    <div className="text-[11px] text-[#605E5C]">Персонажей</div>
                    <div className="mt-0.5 text-xl font-bold font-mono tabular-nums text-[#181917]">
                      {activeStats.characters}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-[#E1DFDD]">
                    <div className="text-[11px] text-[#605E5C]">Переменных</div>
                    <div className="mt-0.5 text-xl font-bold font-mono tabular-nums text-[#181917]">
                      {activeStats.variables}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-[#E1DFDD]">
                    <div className="text-[11px] text-[#605E5C]">Референсов</div>
                    <div className="mt-0.5 text-xl font-bold font-mono tabular-nums text-[#181917]">
                      {activeStats.references}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-[#E1DFDD]">
                    <div className="text-[11px] text-[#605E5C]">Слов</div>
                    <div className="mt-0.5 text-xl font-bold font-mono tabular-nums text-[#181917]">
                      {activeStats.words}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#605E5C] mb-1.5">
                      Название игры / сценария
                    </label>
                    <input
                      type="text"
                      value={activeProject.title}
                      onChange={(e) => onUpdateProjectMeta({ title: e.target.value })}
                      placeholder="Название вашего проекта"
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#605E5C] mb-1.5">
                      Жанр
                    </label>
                    <input
                      type="text"
                      value={activeProject.genre}
                      onChange={(e) => onUpdateProjectMeta({ genre: e.target.value })}
                      placeholder="Например: Детективный квест"
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#605E5C] mb-1.5">
                      Логлайн и описание мира
                    </label>
                    <textarea
                      rows={4}
                      value={activeProject.logline}
                      onChange={(e) => onUpdateProjectMeta({ logline: e.target.value })}
                      placeholder="Опишите главную завязку и атмосферу игры..."
                      className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white resize-y"
                    />
                  </div>

                  <div className="pt-4 border-t border-[#E1DFDD] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#605E5C] tabular-nums">
                      Последнее изменение: {formatUpdatedDate(activeProject.updatedAt)}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleJumpToWorkspaceTab('overview')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] rounded-md transition-colors whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
                        Открыть раздел «О проекте»
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenExport();
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md transition-colors whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Экспортировать проект
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 5: EDITOR & APPEARANCE SETTINGS */}
          {section === 'settings' && (
            <>
              <div className="border-b border-[#E1DFDD] pb-4">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">
                  Настройки редактора
                </h1>
                <p className="mt-1 text-sm text-[#605E5C]">
                  Оформление, типографика листа сценария и отображение рабочих панелей.
                </p>
              </div>

              <div className="space-y-6 max-w-3xl">
                {/* Appearance / Theme */}
                <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-3">
                  <div className="text-sm font-semibold text-[#181917]">
                    Тема интерфейса (синхронизирована с мастерской)
                  </div>
                  <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F3F2F1] border border-[#E1DFDD]">
                    <button
                      type="button"
                      onClick={() => onToggleDarkMode(false)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        !darkMode
                          ? 'bg-white text-[var(--theme-accent-ink)] shadow-xs font-semibold'
                          : 'text-[#605E5C] hover:text-[#181917]'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      Светлая
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleDarkMode(true)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        darkMode
                          ? 'bg-white text-[var(--theme-accent-ink)] shadow-xs font-semibold'
                          : 'text-[#605E5C] hover:text-[#181917]'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      Тёмная
                    </button>
                  </div>
                </section>

                {/* Typography */}
                <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                  <div className="text-sm font-semibold text-[#181917]">
                    Шрифт и типографика документа
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-medium text-[#605E5C] mb-1.5">
                        Гарнитура текста
                      </label>
                      <select
                        value={docSettings.fontFamily}
                        onChange={(e) =>
                          onUpdateDocSettings({
                            fontFamily: e.target.value as DocumentSettings['fontFamily'],
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
                      >
                        <option value="serif">Georgia (книжный)</option>
                        <option value="sans">Plus Jakarta Sans</option>
                        <option value="mono">JetBrains Mono (сценарный)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#605E5C] mb-1.5">
                        Размер шрифта
                      </label>
                      <select
                        value={docSettings.fontSize}
                        onChange={(e) =>
                          onUpdateDocSettings({ fontSize: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
                      >
                        {[13, 14, 15, 16, 17, 18].map((sz) => (
                          <option key={sz} value={sz}>
                            {sz} px
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#605E5C] mb-1.5">
                        Межстрочный интервал
                      </label>
                      <select
                        value={docSettings.lineHeight}
                        onChange={(e) =>
                          onUpdateDocSettings({ lineHeight: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
                      >
                        <option value={1.45}>1.45× (плотный)</option>
                        <option value={1.65}>1.65× (комфортный)</option>
                        <option value={1.85}>1.85× (свободный)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 pt-1">
                    <div>
                      <div className="text-[11px] font-medium text-[#605E5C] mb-1.5">
                        Выравнивание абзацев
                      </div>
                      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F3F2F1] border border-[#E1DFDD]">
                        <button
                          type="button"
                          onClick={() => onUpdateDocSettings({ textAlign: 'left' })}
                          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                            docSettings.textAlign === 'left'
                              ? 'bg-white text-[var(--theme-accent-ink)] shadow-xs font-semibold'
                              : 'text-[#605E5C]'
                          }`}
                        >
                          По левому краю
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateDocSettings({ textAlign: 'justify' })}
                          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                            docSettings.textAlign === 'justify'
                              ? 'bg-white text-[var(--theme-accent-ink)] shadow-xs font-semibold'
                              : 'text-[#605E5C]'
                          }`}
                        >
                          По ширине
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-medium text-[#605E5C] mb-1.5">
                        Режим отображения листа
                      </div>
                      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F3F2F1] border border-[#E1DFDD]">
                        <button
                          type="button"
                          onClick={() => onUpdateDocSettings({ viewMode: 'single' })}
                          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                            docSettings.viewMode === 'single'
                              ? 'bg-white text-[var(--theme-accent-ink)] shadow-xs font-semibold'
                              : 'text-[#605E5C]'
                          }`}
                        >
                          Одна страница
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateDocSettings({ viewMode: 'all' })}
                          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                            docSettings.viewMode === 'all'
                              ? 'bg-white text-[var(--theme-accent-ink)] shadow-xs font-semibold'
                              : 'text-[#605E5C]'
                          }`}
                        >
                          Весь документ
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Workspace Panels & Zoom */}
                <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
                  <div className="text-sm font-semibold text-[#181917]">
                    Панели и масштаб листа
                  </div>

                  <div className="flex items-center justify-between gap-4 py-1">
                    <div>
                      <div className="text-xs font-medium text-[#181917]">Масштаб страницы</div>
                      <div className="text-[11px] text-[#605E5C]">
                        Текущий масштаб листа A4 в редакторе
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={80}
                        max={125}
                        step={5}
                        value={docSettings.zoom}
                        onChange={(e) =>
                          onUpdateDocSettings({ zoom: Number(e.target.value) })
                        }
                        aria-label="Масштаб страницы"
                        className="w-28 accent-[var(--theme-accent)]"
                      />
                      <span className="w-11 text-right text-xs font-mono tabular-nums text-[#252423]">
                        {docSettings.zoom}%
                      </span>
                    </div>
                  </div>

                  <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                    <div>
                      <div className="text-xs font-medium text-[#181917]">
                        Показывать линейки документа
                      </div>
                      <div className="text-[11px] text-[#605E5C]">
                        Горизонтальная и вертикальная разметка полей
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={docSettings.showRuler}
                      onChange={(e) =>
                        onUpdateDocSettings({ showRuler: e.target.checked })
                      }
                      className="w-4 h-4 rounded accent-[var(--theme-accent)]"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                    <div>
                      <div className="text-xs font-medium text-[#181917]">
                        Левая панель навигации сцен
                      </div>
                      <div className="text-[11px] text-[#605E5C]">
                        Оглавление актов, поиск и быстрый список сцен
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={docSettings.showSidebar}
                      onChange={(e) =>
                        onUpdateDocSettings({ showSidebar: e.target.checked })
                      }
                      className="w-4 h-4 rounded accent-[var(--theme-accent)]"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                    <div>
                      <div className="text-xs font-medium text-[#181917]">
                        Правая панель свойств и проверки
                      </div>
                      <div className="text-[11px] text-[#605E5C]">
                        Связи сцены, участники диалогов и диагностика тупиков
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={docSettings.showInspector}
                      onChange={(e) =>
                        onUpdateDocSettings({ showInspector: e.target.checked })
                      }
                      className="w-4 h-4 rounded accent-[var(--theme-accent)]"
                    />
                  </label>

                  <div className="pt-4 border-t border-[#E1DFDD] flex items-center justify-between gap-4">
                    <span className="text-xs text-[#605E5C]">
                      Все настройки редактора сохраняются автоматически.
                    </span>
                    <button
                      type="button"
                      onClick={onResetDocSettings}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-[#FAF9F8] border border-[#D2D0CE] hover:bg-[#F3F2F1] rounded-md transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Сбросить вид
                    </button>
                  </div>
                </section>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
