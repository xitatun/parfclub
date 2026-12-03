import { useMemo, useState } from 'react';
import {
  FilePlus2,
  FolderOpen,
  FolderPlus,
  ListTree,
  Moon,
  Search,
  Settings2,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { countProjectWords } from '../data/sampleProject';
import { DiagnosticIssue, Project, Scene } from '../types/scenario';

type LeftDrawerTab = 'outline' | 'search' | 'projects';

interface SceneSidebarProps {
  projects: Project[];
  activeProject: Project;
  selectedSceneId: string | null;
  issues: DiagnosticIssue[];
  isOpen: boolean;
  darkMode: boolean;
  onToggleOpen: (open: boolean) => void;
  onToggleDarkMode: () => void;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (title: string, genre: string) => void;
  onDeleteProject: (projectId: string) => void;
  onUpdateProjectMeta: (patch: Partial<Pick<Project, 'title' | 'genre' | 'logline'>>) => void;
  onSelectScene: (sceneId: string) => void;
  onAddScene: () => void;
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

export function SceneSidebar({
  projects,
  activeProject,
  selectedSceneId,
  issues,
  isOpen,
  darkMode,
  onToggleOpen,
  onToggleDarkMode,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  onUpdateProjectMeta,
  onSelectScene,
  onAddScene,
}: SceneSidebarProps) {
  const [drawerTab, setDrawerTab] = useState<LeftDrawerTab>('outline');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewProjectForm, setShowNewProjectForm] = useState(false);
  const [showProjectSettings, setShowProjectSettings] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newGenre, setNewGenre] = useState(GENRE_OPTIONS[0]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const wordCount = useMemo(() => countProjectWords(activeProject), [activeProject]);

  const issueSceneSet = useMemo(() => {
    const map = new Map<string, number>();
    for (const issue of issues) {
      if (issue.sceneId) {
        map.set(issue.sceneId, (map.get(issue.sceneId) ?? 0) + 1);
      }
    }
    return map;
  }, [issues]);

  const sceneIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    activeProject.scenes.forEach((sc, idx) => map.set(sc.id, idx + 1));
    return map;
  }, [activeProject.scenes]);

  const groupedScenes = useMemo(() => {
    const groups = new Map<string, Scene[]>();
    for (const scene of activeProject.scenes) {
      const actKey = scene.act.trim() || 'Без раздела';
      const arr = groups.get(actKey) ?? [];
      arr.push(scene);
      groups.set(actKey, arr);
    }
    return Array.from(groups.entries());
  }, [activeProject.scenes]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeProject.scenes;
    return activeProject.scenes.filter((scene) => {
      if (
        scene.title.toLowerCase().includes(q) ||
        scene.act.toLowerCase().includes(q) ||
        scene.location.toLowerCase().includes(q) ||
        scene.summary.toLowerCase().includes(q)
      ) {
        return true;
      }
      return scene.blocks.some((b) => b.text.toLowerCase().includes(q));
    });
  }, [activeProject.scenes, searchQuery]);

  const handleRailClick = (tab: LeftDrawerTab) => {
    if (isOpen && drawerTab === tab) {
      onToggleOpen(false);
    } else {
      setDrawerTab(tab);
      onToggleOpen(true);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreateProject(newTitle.trim(), newGenre);
    setNewTitle('');
    setShowNewProjectForm(false);
  };

  return (
    <div className="shrink-0 flex h-full overflow-hidden">
      {/* Slim Left Icon Rail */}
      <div className="w-10 shrink-0 bg-[#F3F2F1] border-r border-[#E1DFDD] flex flex-col items-center justify-between py-2.5 select-none">
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            title="Заголовки и сцены"
            aria-label="Заголовки и сцены"
            onClick={() => handleRailClick('outline')}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
              isOpen && drawerTab === 'outline'
                ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                : 'text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]'
            }`}
          >
            <ListTree className="w-4 h-4" />
          </button>

          <button
            type="button"
            title="Поиск по тексту сценария"
            aria-label="Поиск по тексту сценария"
            onClick={() => handleRailClick('search')}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
              isOpen && drawerTab === 'search'
                ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                : 'text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            title="Проекты и свойства документа"
            aria-label="Проекты и свойства документа"
            onClick={() => handleRailClick('projects')}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
              isOpen && drawerTab === 'projects'
                ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                : 'text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]'
            }`}
          >
            <FolderOpen className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          title={darkMode ? 'Светлая тема' : 'Тёмная тема'}
          aria-label={darkMode ? 'Светлая тема' : 'Тёмная тема'}
          onClick={onToggleDarkMode}
          className="w-8 h-8 rounded-md flex items-center justify-center text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Collapsible Side Navigation Pane */}
      {isOpen && (
        <aside className="w-64 shrink-0 flex flex-col bg-white border-r border-[#E1DFDD] h-full overflow-hidden">
          {/* Drawer Header */}
          <div className="h-10 shrink-0 px-3.5 border-b border-[#E1DFDD] bg-[#FAF9F8] flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#181917] truncate">
              {drawerTab === 'outline'
                ? 'Заголовки сцен'
                : drawerTab === 'search'
                  ? 'Поиск по сценарию'
                  : 'Документы и проект'}
            </span>
            <div className="flex items-center gap-1">
              {drawerTab === 'outline' && (
                <button
                  type="button"
                  title="Добавить новую сцену"
                  aria-label="Добавить новую сцену"
                  onClick={onAddScene}
                  className="p-1 rounded text-[var(--theme-accent-ink)] hover:bg-[var(--theme-accent-soft)] transition-colors"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                aria-label="Скрыть панель"
                onClick={() => onToggleOpen(false)}
                className="p-1 rounded text-[#787A74] hover:text-[#181917] hover:bg-[#EDEBE9] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Drawer Content */}
          {drawerTab === 'outline' && (
            <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
              <div className="px-2 pb-2 border-b border-[#E1DFDD]">
                <div className="text-xs font-semibold text-[#181917] truncate">
                  {activeProject.title}
                </div>
                <div className="text-[11px] text-[#605E5C] tabular-nums mt-0.5">
                  {activeProject.scenes.length} сцен · {wordCount} слов
                </div>
              </div>

              {groupedScenes.map(([actName, scenes]) => (
                <div key={actName} className="space-y-0.5">
                  <div className="px-2 py-1 text-[11px] font-semibold text-[#605E5C] truncate">
                    {actName}
                  </div>
                  {scenes.map((scene) => {
                    const isSelected = scene.id === selectedSceneId;
                    const num = sceneIndexMap.get(scene.id) ?? 1;
                    const warnCount = issueSceneSet.get(scene.id) ?? 0;
                    const roleText =
                      scene.role === 'start'
                        ? 'Старт'
                        : scene.role === 'ending'
                          ? 'Финал'
                          : null;

                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => onSelectScene(scene.id)}
                        className={`w-full text-left pl-3 pr-2.5 py-1.5 rounded-md transition-colors border-l-2 ${
                          isSelected
                            ? 'bg-[var(--theme-accent-soft)] border-[var(--theme-accent)] text-[var(--theme-accent-ink)] font-medium'
                            : 'border-transparent text-[#252423] hover:bg-[#FAF9F8]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs truncate">
                            <span className="font-mono tabular-nums opacity-60 mr-1.5">
                              {num}.
                            </span>
                            {scene.title}
                          </span>
                          {warnCount > 0 && (
                            <span className="text-[10px] font-semibold text-[#B45309] shrink-0">
                              !
                            </span>
                          )}
                        </div>
                        {(roleText || scene.location) && (
                          <div className="pl-4 mt-0.5 text-[11px] text-[#787A74] truncate">
                            {roleText ? `${roleText} · ` : ''}
                            {scene.location}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          {drawerTab === 'search' && (
            <div className="flex-1 flex flex-col overflow-hidden p-3 space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#787A74] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Найти сцену или реплику..."
                  autoFocus
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-md border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                />
              </div>

              <div className="text-[11px] text-[#605E5C] tabular-nums">
                Найдено сцен: {searchResults.length}
              </div>

              <div className="flex-1 overflow-y-auto space-y-1">
                {searchResults.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#787A74]">
                    Совпадений не найдено.
                  </p>
                ) : (
                  searchResults.map((scene) => {
                    const isSelected = scene.id === selectedSceneId;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => onSelectScene(scene.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-md transition-colors ${
                          isSelected
                            ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                            : 'hover:bg-[#FAF9F8] text-[#252423]'
                        }`}
                      >
                        <div className="text-xs font-medium truncate">{scene.title}</div>
                        <div className="text-[11px] text-[#787A74] truncate mt-0.5">
                          {scene.location || scene.act}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {drawerTab === 'projects' && (
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-semibold text-[#605E5C]">
                    Ваши сценарии
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewProjectForm((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--theme-accent-ink)] hover:underline"
                  >
                    <FolderPlus className="w-3 h-3" />
                    Новый
                  </button>
                </div>

                {projects.map((proj) => {
                  const active = proj.id === activeProject.id;
                  return (
                    <div
                      key={proj.id}
                      className={`flex items-center justify-between gap-1 rounded-md px-2.5 py-2 text-xs ${
                        active
                          ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)] font-semibold'
                          : 'text-[#252423] hover:bg-[#FAF9F8]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProject(proj.id);
                          setConfirmDeleteId(null);
                        }}
                        className="flex-1 text-left truncate"
                      >
                        {proj.title}
                      </button>
                      {projects.length > 1 && (
                        confirmDeleteId === proj.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProject(proj.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-[11px] text-[#B91C1C] font-medium hover:underline whitespace-nowrap"
                          >
                            Удалить
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Удалить проект ${proj.title}`}
                            onClick={() => setConfirmDeleteId(proj.id)}
                            className="p-0.5 text-[#787A74] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  );
                })}

                {showNewProjectForm && (
                  <form
                    onSubmit={handleCreateSubmit}
                    className="mt-2 p-2.5 rounded-md border border-[#E1DFDD] bg-[#FAF9F8] space-y-2"
                  >
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Название игры..."
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#D2D0CE] bg-white text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
                      autoFocus
                    />
                    <select
                      value={newGenre}
                      onChange={(e) => setNewGenre(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs rounded border border-[#D2D0CE] bg-white text-[#181917]"
                    >
                      {GENRE_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowNewProjectForm(false)}
                        className="px-2 py-1 text-xs text-[#605E5C] hover:text-[#181917]"
                      >
                        Отмена
                      </button>
                      <button
                        type="submit"
                        className="px-2.5 py-1 text-xs font-medium text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded"
                      >
                        Создать
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="pt-3 border-t border-[#E1DFDD] space-y-2.5">
                <button
                  type="button"
                  onClick={() => setShowProjectSettings((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-[#252423]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Settings2 className="w-3.5 h-3.5 text-[#787A74]" />
                    Свойства текущего проекта
                  </span>
                  <span className="text-[11px] font-normal text-[var(--theme-accent-ink)]">
                    {showProjectSettings ? 'Скрыть' : 'Изменить'}
                  </span>
                </button>

                {showProjectSettings && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={activeProject.title}
                      onChange={(e) => onUpdateProjectMeta({ title: e.target.value })}
                      placeholder="Название игры"
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                    />
                    <input
                      type="text"
                      value={activeProject.genre}
                      onChange={(e) => onUpdateProjectMeta({ genre: e.target.value })}
                      placeholder="Жанр"
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                    />
                    <textarea
                      rows={3}
                      value={activeProject.logline}
                      onChange={(e) => onUpdateProjectMeta({ logline: e.target.value })}
                      placeholder="Логлайн и описание мира..."
                      className="w-full px-2.5 py-1.5 text-xs rounded border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white resize-none"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
