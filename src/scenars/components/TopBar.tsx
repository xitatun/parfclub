import { ArrowLeftRight, ChevronDown, Download, Feather } from 'lucide-react';
import { WorkspaceTab } from '../types/scenario';

interface TopBarProps {
  activeTab: WorkspaceTab;
  hubOpen: boolean;
  projectTitle: string;
  studioName?: string;
  onReturnToStudio: () => void;
  onTabChange: (tab: WorkspaceTab) => void;
  onOpenHub: () => void;
  onOpenExport: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'script', label: 'Сценарий' },
  { id: 'graph', label: 'Схема' },
  { id: 'characters', label: 'Персонажи' },
  { id: 'variables', label: 'Переменные' },
  { id: 'playtest', label: 'Плейтест' },
];

export function TopBar({
  activeTab,
  hubOpen,
  projectTitle,
  studioName,
  onReturnToStudio,
  onTabChange,
  onOpenHub,
  onOpenExport,
}: TopBarProps) {
  const studioLabel = studioName?.trim() || 'Мастерская';

  return (
    <header className="h-11 shrink-0 flex items-center justify-between gap-4 px-3 bg-[var(--theme-accent)] text-white select-none">
      {/* Left: File/Menu Backstage button + Switch back to Perfumery Studio */}
      <div className="flex items-center gap-1.5 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onOpenHub}
          aria-haspopup="dialog"
          aria-expanded={hubOpen}
          title="Меню Сценариума: проекты, рабочая папка и настройки"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold tracking-tight transition-colors whitespace-nowrap shrink-0 ${
            hubOpen
              ? 'bg-white text-[var(--theme-accent)] shadow-xs'
              : 'bg-white/15 hover:bg-white/25 text-white'
          }`}
        >
          <Feather className="w-3.5 h-3.5 shrink-0" />
          <span>Сценариум</span>
          <ChevronDown className="w-3 h-3 opacity-80 shrink-0" />
        </button>

        <span aria-hidden="true" className="h-4 w-px bg-white/20 mx-0.5 shrink-0" />

        <button
          type="button"
          onClick={onReturnToStudio}
          title={`Переключиться обратно в «${studioLabel}»`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-white/90 hover:text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 opacity-85 shrink-0" />
          <span className="max-w-[140px] truncate">{studioLabel}</span>
        </button>
      </div>

      {/* Center: Primary Workspace Tabs */}
      <nav
        aria-label="Основные разделы"
        className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar h-full"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`relative h-full px-2.5 flex items-center text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-white font-semibold'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-1.5 right-1.5 h-[2.5px] rounded-t-full bg-white"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right: Active Project Title (xl+) + Export */}
      <div className="flex items-center gap-3 shrink-0">
        <span
          title={projectTitle}
          className="hidden xl:inline-block max-w-[200px] truncate text-xs text-white/80 font-medium"
        >
          {projectTitle}
        </span>
        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--theme-accent)] bg-white hover:bg-white/92 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Экспорт</span>
        </button>
      </div>
    </header>
  );
}
