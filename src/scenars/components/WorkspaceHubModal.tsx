import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Download,
  Feather,
  FileText,
  FolderOpen,
  FolderPlus,
  FolderSync,
  HardDrive,
  History,
  Moon,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import { countProjectWords } from '../data/sampleProject';
import { AutoSaveStatus } from '../hooks/useScenarioStore';
import { FolderConnectionStatus } from '../hooks/useWorkspaceFolder';
import { DocumentSettings, Project } from '../types/scenario';
import { FolderProjectFile, RestoreSnapshot } from '../utils/workspaceFolder';

export type HubSection = 'projects' | 'folder' | 'current' | 'settings';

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
  docSettings: DocumentSettings;
  darkMode: boolean;
  saveStatus: AutoSaveStatus;
  lastSavedAt: number | null;
  saveError: string | null;
  studioName?: string;
  onReturnToStudio?: () => void;
  folder: WorkspaceFolderViewProps;
  onClose: () => void;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (title: string, genre: string, logline?: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onUpdateProjectMeta: (patch: Partial<Pick<Project, 'title' | 'genre' | 'logline'>>) => void;
  onImportProject: (jsonText: string) => { ok: boolean; error?: string };
  onOpenExport: () => void;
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
  initialSection = 'projects',
  projects,
  activeProject,
  docSettings,
  darkMode,
  saveStatus,
  lastSavedAt,
  saveError,
  studioName,
  onReturnToStudio,
  folder,
  onClose,
  onSelectProject,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
  onUpdateProjectMeta,
  onImportProject,
  onOpenExport,
  onSaveNow,
  onToggleDarkMode,
  onUpdateDocSettings,
  onResetDocSettings,
}: WorkspaceHubModalProps) {
  const [section, setSection] = useState<HubSection>(initialSection);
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
    return {
      words: countProjectWords(activeProject),
      scenes: activeProject.scenes.length,
      characters: activeProject.characters.length,
      variables: activeProject.variables.length,
      images,
    };
  }, [activeProject]);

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Сценариум — управление проектами, рабочая папка и настройки"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#181917]/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl h-[min(88vh,700px)] flex flex-col sm:flex-row rounded-xl bg-white border border-[#D2D0CE] shadow-2xl overflow-hidden"
      >
        {/* Left Office-Style Accent Backstage Navigation (matching WordFileBackstage) */}
        <aside className="w-full sm:w-56 shrink-0 bg-[var(--theme-accent)] text-white flex flex-col justify-between p-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2 min-w-0">
                <Feather className="w-4 h-4 shrink-0 text-white/90" />
                <div className="min-w-0">
                  <div className="text-sm font-bold tracking-tight text-white truncate">
                    Сценариум
                  </div>
                  <div className="text-[11px] text-white/70">Меню программы</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть меню"
                className="sm:hidden p-1.5 rounded-md text-white/80 hover:text-white hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav aria-label="Разделы меню Сценариум" className="flex sm:flex-col gap-1 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSection('projects')}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap text-left ${
                  section === 'projects'
                    ? 'bg-white/22 text-white font-semibold'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <FolderOpen className="w-4 h-4 shrink-0" />
                Мои проекты
              </button>

              <button
                type="button"
                onClick={() => setSection('folder')}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap text-left ${
                  section === 'folder'
                    ? 'bg-white/22 text-white font-semibold'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <FolderSync className="w-4 h-4 shrink-0" />
                  Рабочая папка
                </span>
                {folder.status === 'connected' && (
                  <Check className="w-3.5 h-3.5 shrink-0 opacity-90" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setSection('current')}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap text-left ${
                  section === 'current'
                    ? 'bg-white/22 text-white font-semibold'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <FileText className="w-4 h-4 shrink-0" />
                Текущий проект
              </button>

              <button
                type="button"
                onClick={() => setSection('settings')}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap text-left ${
                  section === 'settings'
                    ? 'bg-white/22 text-white font-semibold'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Settings className="w-4 h-4 shrink-0" />
                Настройки
              </button>
            </nav>
          </div>

          <div className="hidden sm:flex flex-col gap-1.5 pt-3 border-t border-white/15">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenExport();
              }}
              className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium text-white/90 hover:text-white hover:bg-white/12 transition-colors"
            >
              <Download className="w-3.5 h-3.5 opacity-90" />
              Экспорт (Word / PDF)
            </button>
            <button
              type="button"
              onClick={onSaveNow}
              className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium text-white/90 hover:text-white hover:bg-white/12 transition-colors"
            >
              <Save className="w-3.5 h-3.5 opacity-90" />
              Сохранить сейчас
            </button>

            {onReturnToStudio && (
              <button
                type="button"
                onClick={onReturnToStudio}
                className="mt-1 w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-xs font-semibold bg-white/14 hover:bg-white/24 text-white transition-colors"
              >
                <span className="truncate">{studioLabel}</span>
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0 opacity-90" />
              </button>
            )}

            <div className="px-3 pt-1 text-[11px] text-white/65 tabular-nums">
              {saveStatus === 'error'
                ? saveError || 'Ошибка сохранения'
                : lastSavedAt
                  ? `Сохранено в ${new Date(lastSavedAt).toLocaleTimeString('ru-RU', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : 'Автосохранение активно'}
            </div>
          </div>
        </aside>

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-white">
          {/* Header Bar */}
          <div className="h-14 shrink-0 px-6 border-b border-[#E1DFDD] bg-[#FAF9F8] flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold tracking-tight text-[#181917] truncate">
              {section === 'projects'
                ? 'Управление проектами'
                : section === 'folder'
                  ? 'Рабочая папка и защита от потери'
                  : section === 'current'
                    ? 'Свойства текущего проекта'
                    : 'Настройки редактора'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть окно"
              className="hidden sm:flex p-1.5 rounded-md text-[#605E5C] hover:text-[#181917] hover:bg-[#EDEBE9] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {/* SECTION 1: PROJECTS */}
            {section === 'projects' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#605E5C]">
                    Всего проектов:{' '}
                    <span className="font-mono tabular-nums font-semibold text-[#181917]">
                      {projects.length}
                    </span>{' '}
                    · Все изменения сохраняются автоматически
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-[#F3F2F1] border border-[#D2D0CE] hover:bg-[#EDEBE9] rounded-md transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Открыть файл
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreateForm((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md transition-colors whitespace-nowrap"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      Новый проект
                    </button>
                  </div>
                </div>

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

                {showCreateForm && (
                  <form
                    onSubmit={handleCreateSubmit}
                    className="p-4 rounded-xl border border-[#D2D0CE] bg-[#FAF9F8] space-y-3"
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
                          className="w-full px-3 py-1.5 text-xs rounded-md border border-[#D2D0CE] bg-white text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
                          Жанр
                        </label>
                        <select
                          value={newGenre}
                          onChange={(e) => setNewGenre(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs rounded-md border border-[#D2D0CE] bg-white text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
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
                        className="w-full px-3 py-1.5 text-xs rounded-md border border-[#D2D0CE] bg-white text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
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

                <div className="divide-y divide-[#E1DFDD] border border-[#E1DFDD] rounded-xl overflow-hidden">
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

                          {projects.length > 1 &&
                            (confirmDeleteId === proj.id ? (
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
                            ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SECTION 2: WORKING FOLDER & DATA PROTECTION */}
            {section === 'folder' && (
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
                <div className="p-5 rounded-xl border border-[#E1DFDD] bg-[#FAF9F8] space-y-4">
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
                            : 'text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1]'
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
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] rounded-md whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Открыть папку с файлами
                      </button>
                      <button
                        type="button"
                        onClick={folder.onSaveActiveProjectToDisk}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] rounded-md whitespace-nowrap"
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
                    <div className="p-4 rounded-xl border border-dashed border-[#D2D0CE] text-xs text-[#605E5C]">
                      {folder.status === 'connected'
                        ? 'В подключённой папке пока нет сохранённых сценариев. Нажмите «Синхронизировать», чтобы записать текущие проекты.'
                        : 'Подключите рабочую папку или выберите папку с файлами .scenarium.json — они появятся здесь для быстрого открытия.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E1DFDD] border border-[#E1DFDD] rounded-xl overflow-hidden">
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
                <div className="pt-4 border-t border-[#E1DFDD] space-y-3">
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] rounded-md whitespace-nowrap"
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
            )}

            {/* SECTION 3: CURRENT PROJECT PROPERTIES */}
            {section === 'current' && (
              <div className="space-y-6 max-w-2xl">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3 rounded-lg bg-[#FAF9F8] border border-[#E1DFDD]">
                    <div className="text-[11px] text-[#605E5C]">Сцен</div>
                    <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-[#181917]">
                      {activeStats.scenes}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAF9F8] border border-[#E1DFDD]">
                    <div className="text-[11px] text-[#605E5C]">Персонажей</div>
                    <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-[#181917]">
                      {activeStats.characters}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAF9F8] border border-[#E1DFDD]">
                    <div className="text-[11px] text-[#605E5C]">Переменных</div>
                    <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-[#181917]">
                      {activeStats.variables}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAF9F8] border border-[#E1DFDD]">
                    <div className="text-[11px] text-[#605E5C]">Картинок</div>
                    <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-[#181917]">
                      {activeStats.images}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAF9F8] border border-[#E1DFDD]">
                    <div className="text-[11px] text-[#605E5C]">Слов</div>
                    <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-[#181917]">
                      {activeStats.words}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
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
                </div>

                <div className="pt-4 border-t border-[#E1DFDD] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#605E5C] tabular-nums">
                    Последнее изменение: {formatUpdatedDate(activeProject.updatedAt)}
                  </span>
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
            )}

            {/* SECTION 4: EDITOR & APPEARANCE SETTINGS */}
            {section === 'settings' && (
              <div className="space-y-6 max-w-2xl">
                {/* Appearance / Theme */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-[#181917]">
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
                </div>

                {/* Typography */}
                <div className="pt-5 border-t border-[#E1DFDD] space-y-4">
                  <div className="text-xs font-semibold text-[#181917]">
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
                </div>

                {/* Workspace Panels & Zoom */}
                <div className="pt-5 border-t border-[#E1DFDD] space-y-3">
                  <div className="text-xs font-semibold text-[#181917]">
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
                </div>

                <div className="pt-4 border-t border-[#E1DFDD] flex items-center justify-between gap-4">
                  <span className="text-xs text-[#605E5C]">
                    Все настройки редактора сохраняются автоматически.
                  </span>
                  <button
                    type="button"
                    onClick={onResetDocSettings}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] rounded-md transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Сбросить вид
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
