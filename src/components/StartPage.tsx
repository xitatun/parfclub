import {
  ArrowRight,
  Feather,
  FlaskConical,
  FolderOpen,
  Home,
  Info,
  LayoutGrid,
  Search,
  Settings,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../data/i18n';
import type { AppLanguage } from '../types/perfume';

export interface StartProjectEntry {
  kind: 'perfume' | 'scenario';
  id: string;
  title: string;
  code?: string;
  itemsCount: number;
  updatedAt: string;
  lastOpenedAt?: string;
}

interface StartPageProps {
  language: AppLanguage;
  studioName?: string;
  appVersion?: string;
  counts: {
    projects: number;
    ingredients: number;
    scenarsProjects: number;
    scenarsScenes: number;
  };
  projects: StartProjectEntry[];
  lastWorkspaceApp: 'perfumery' | 'scenars';
  showOnStartup: boolean;
  scenarsEnabled: boolean;
  onChangeShowOnStartup: (value: boolean) => void;
  onCreateProject: () => void;
  onImportProject: (file: File) => void;
  onOpenPerfumery: () => void;
  onOpenScenars: () => void;
  onOpenProject: (entry: StartProjectEntry) => void;
  onOpenStudioSettings: () => void;
  onDismiss: () => void;
}

type StartView = 'home' | 'open' | 'settings' | 'about';
type KindFilter = 'all' | 'perfume' | 'scenario';

const DATE_LOCALES: Record<string, string> = {
  ru: 'ru-RU',
  en: 'en-US',
  it: 'it-IT',
  es: 'es-ES',
  de: 'de-DE',
};

function formatDateTime(iso: string, language: AppLanguage): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';

  const locale = DATE_LOCALES[language] || 'en-US';
  const time = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  const days = Math.round((today.getTime() - target.getTime()) / 86_400_000);

  if (days === 0) {
    return `${tr(language, { ru: 'сегодня', en: 'today', it: 'oggi', es: 'hoy', de: 'heute' })} ${time}`;
  }
  if (days === 1) {
    return `${tr(language, { ru: 'вчера', en: 'yesterday', it: 'ieri', es: 'ayer', de: 'gestern' })} ${time}`;
  }
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: days > 300 ? 'numeric' : undefined,
  }).format(date);
}

function getTimeGreeting(language: AppLanguage): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return tr(language, {
      ru: 'Доброе утро',
      en: 'Good morning',
      it: 'Buongiorno',
      es: 'Buenos días',
      de: 'Guten Morgen',
    });
  }
  if (hour >= 12 && hour < 18) {
    return tr(language, {
      ru: 'Добрый день',
      en: 'Good afternoon',
      it: 'Buon pomeriggio',
      es: 'Buenas tardes',
      de: 'Guten Tag',
    });
  }
  if (hour >= 18 && hour < 23) {
    return tr(language, {
      ru: 'Добрый вечер',
      en: 'Good evening',
      it: 'Buonasera',
      es: 'Buenas noches',
      de: 'Guten Abend',
    });
  }
  return tr(language, {
    ru: 'Доброй ночи',
    en: 'Welcome back',
    it: 'Bentornato',
    es: 'Bienvenido',
    de: 'Willkommen zurück',
  });
}

const CARD_CLASS =
  'rounded-xl border border-[#E1DFDD] bg-white dark:border-[#3A3A38] dark:bg-[#262625]';
const MUTED_CLASS = 'text-[#605E5C] dark:text-[#A6A5A0]';
const SECTION_TITLE_CLASS =
  'text-[11px] font-semibold uppercase tracking-wider text-[#787A74] dark:text-[#A6A5A0]';

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
        checked
          ? 'bg-[var(--theme-accent)] justify-end'
          : 'bg-[#D2D0CE] justify-start dark:bg-[#4A4A47]'
      }`}
    >
      <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
    </button>
  );
}

function ProjectsTable({
  entries,
  language,
  onOpen,
  emptyText,
}: {
  entries: StartProjectEntry[];
  language: AppLanguage;
  onOpen: (entry: StartProjectEntry) => void;
  emptyText: string;
}) {
  return (
    <div className={`mt-3 overflow-hidden ${CARD_CLASS}`}>
      <div
        className={`hidden grid-cols-[1fr_170px_170px] gap-3 border-b border-[#E1DFDD] bg-[#FAF9F8] px-4 py-2 text-[11px] font-semibold text-[#6B6D68] sm:grid dark:border-[#3A3A38] dark:bg-[#2E2E2C] dark:text-[#A6A5A0]`}
      >
        <span>{tr(language, { ru: 'Имя', en: 'Name', it: 'Nome', es: 'Nombre', de: 'Name' })}</span>
        <span>
          {tr(language, {
            ru: 'Дата изменения',
            en: 'Modified',
            it: 'Modificato',
            es: 'Modificado',
            de: 'Geändert',
          })}
        </span>
        <span>
          {tr(language, {
            ru: 'Последнее открытие',
            en: 'Last opened',
            it: 'Ultima apertura',
            es: 'Última apertura',
            de: 'Zuletzt geöffnet',
          })}
        </span>
      </div>

      <div className="max-h-[46vh] divide-y divide-[#E1DFDD] overflow-y-auto dark:divide-[#3A3A38]">
        {entries.length === 0 ? (
          <div className={`px-4 py-10 text-center text-sm ${MUTED_CLASS}`}>{emptyText}</div>
        ) : (
          entries.map((entry) => {
            const subtitle =
              entry.kind === 'perfume'
                ? `${entry.code || '—'} · ${tr(language, {
                    ru: `ингредиентов: ${entry.itemsCount}`,
                    en: `ingredients: ${entry.itemsCount}`,
                    it: `ingredienti: ${entry.itemsCount}`,
                    es: `ingredientes: ${entry.itemsCount}`,
                    de: `Rohstoffe: ${entry.itemsCount}`,
                  })}`
                : tr(language, {
                    ru: `Сценарий · сцен: ${entry.itemsCount}`,
                    en: `Screenplay · scenes: ${entry.itemsCount}`,
                    it: `Sceneggiatura · scene: ${entry.itemsCount}`,
                    es: `Guion · escenas: ${entry.itemsCount}`,
                    de: `Drehbuch · Szenen: ${entry.itemsCount}`,
                  });

            return (
              <button
                key={`${entry.kind}:${entry.id}`}
                type="button"
                onClick={() => onOpen(entry)}
                className="group grid w-full grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#F3F2F1] sm:grid-cols-[1fr_170px_170px] dark:hover:bg-[#333331]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]">
                    {entry.kind === 'perfume' ? (
                      <FlaskConical className="h-4 w-4" />
                    ) : (
                      <Feather className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-[#181917] dark:text-[#EDEDEC]">
                      {entry.title ||
                        tr(language, {
                          ru: 'Без названия',
                          en: 'Untitled',
                          it: 'Senza titolo',
                          es: 'Sin título',
                          de: 'Ohne Titel',
                        })}
                    </span>
                    <span className={`block truncate text-[11px] ${MUTED_CLASS}`}>{subtitle}</span>
                  </span>
                </span>
                <span className={`hidden truncate text-xs sm:block ${MUTED_CLASS}`}>
                  {formatDateTime(entry.updatedAt, language)}
                </span>
                <span className={`hidden truncate text-xs sm:block ${MUTED_CLASS}`}>
                  {entry.lastOpenedAt ? formatDateTime(entry.lastOpenedAt, language) : '—'}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

export function StartPage({
  language,
  studioName,
  appVersion = '1.0.0',
  counts,
  projects,
  lastWorkspaceApp,
  showOnStartup,
  scenarsEnabled,
  onChangeShowOnStartup,
  onCreateProject,
  onImportProject,
  onOpenPerfumery,
  onOpenScenars,
  onOpenProject,
  onOpenStudioSettings,
  onDismiss,
}: StartPageProps) {
  const [view, setView] = useState<StartView>('home');
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const greeting = useMemo(() => getTimeGreeting(language), [language]);
  const cleanStudioName = studioName?.trim() || '';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  const sortedProjects = useMemo(
    () =>
      [...projects].sort((a, b) => {
        const aDate = a.lastOpenedAt || a.updatedAt || '';
        const bDate = b.lastOpenedAt || b.updatedAt || '';
        return bDate.localeCompare(aDate);
      }),
    [projects]
  );

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sortedProjects.filter((entry) => {
      if (kindFilter !== 'all' && entry.kind !== kindFilter) return false;
      if (!query) return true;
      return (
        entry.title.toLowerCase().includes(query) ||
        (entry.code || '').toLowerCase().includes(query)
      );
    });
  }, [sortedProjects, search, kindFilter]);

  const continueLabel =
    lastWorkspaceApp === 'scenars'
      ? tr(language, { ru: 'Сценариум', en: 'Scenarium', it: 'Scenarium', es: 'Scenarium', de: 'Scenarium' })
      : cleanStudioName ||
        tr(language, {
          ru: 'Парфюмерия',
          en: 'Perfumery',
          it: 'Profumeria',
          es: 'Perfumería',
          de: 'Parfümerie',
        });

  const navItems: Array<{ id: StartView; icon: typeof Home; label: string; badge?: number }> = [
    {
      id: 'home',
      icon: Home,
      label: tr(language, { ru: 'Главная', en: 'Home', it: 'Home', es: 'Inicio', de: 'Start' }),
    },
    {
      id: 'open',
      icon: FolderOpen,
      label: tr(language, { ru: 'Открыть', en: 'Open', it: 'Apri', es: 'Abrir', de: 'Öffnen' }),
      badge: projects.length,
    },
    {
      id: 'settings',
      icon: Settings,
      label: tr(language, {
        ru: 'Настройки',
        en: 'Settings',
        it: 'Impostazioni',
        es: 'Ajustes',
        de: 'Einstellungen',
      }),
    },
    {
      id: 'about',
      icon: Info,
      label: tr(language, {
        ru: 'О программе',
        en: 'About',
        it: 'Informazioni',
        es: 'Acerca de',
        de: 'Über',
      }),
    },
  ];

  const tileClass =
    'group flex items-start gap-3 rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8] dark:border-[#3A3A38] dark:bg-[#262625] dark:hover:bg-[#2E2E2C]';

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F5F4F2] text-[#252423] dark:bg-[#1B1B1A] dark:text-[#EDEDEC]">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onImportProject(file);
          e.target.value = '';
        }}
      />

      {/* Left navigation */}
      <aside className="flex w-[210px] shrink-0 flex-col border-r border-[#E1DFDD] bg-white dark:border-[#3A3A38] dark:bg-[#262625]">
        <div className="flex items-center gap-2.5 px-4 py-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]">
            <FlaskConical className="h-4.5 w-4.5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-[#181917] dark:text-[#EDEDEC]">
              {tr(language, {
                ru: 'Ателье Эссенций',
                en: 'Atelier Essences',
                it: 'Atelier Essenze',
                es: 'Atelier Esencias',
                de: 'Atelier Essenzen',
              })}
            </span>
            {cleanStudioName && (
              <span className={`block truncate text-[11px] ${MUTED_CLASS}`}>{cleanStudioName}</span>
            )}
          </span>
        </div>

        <nav className="flex flex-col gap-0.5 px-2 py-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--theme-accent)] text-white'
                    : 'text-[#4B4D48] hover:bg-[#F3F2F1] dark:text-[#D0CFCA] dark:hover:bg-[#333331]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                      isActive ? 'bg-white/20 text-white' : 'bg-[#EDEBE9] text-[#605E5C] dark:bg-[#3A3A38] dark:text-[#D0CFCA]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-[#E1DFDD] p-3 dark:border-[#3A3A38]">
          <div className={`text-[11px] ${MUTED_CLASS}`}>
            {tr(language, {
              ru: `Проектов: ${counts.projects} · Материалов: ${counts.ingredients}`,
              en: `Projects: ${counts.projects} · Materials: ${counts.ingredients}`,
              it: `Progetti: ${counts.projects} · Materiali: ${counts.ingredients}`,
              es: `Proyectos: ${counts.projects} · Materiales: ${counts.ingredients}`,
              de: `Projekte: ${counts.projects} · Stoffe: ${counts.ingredients}`,
            })}
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="mt-2 inline-flex w-full items-center justify-between gap-1.5 rounded-md border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-1.5 text-left text-xs font-medium text-[var(--theme-accent)] transition-colors hover:border-[var(--theme-accent)] hover:bg-white dark:border-[#3A3A38] dark:bg-[#2E2E2C] dark:hover:bg-[#333331]"
          >
            <span className="min-w-0 truncate">
              {tr(language, {
                ru: `Продолжить: ${continueLabel}`,
                en: `Continue: ${continueLabel}`,
                it: `Continua: ${continueLabel}`,
                es: `Continuar: ${continueLabel}`,
                de: `Fortsetzen: ${continueLabel}`,
              })}
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-w-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8">
        {view === 'home' && (
          <>
            <header>
              <p className={`text-xs ${MUTED_CLASS}`}>
                {cleanStudioName ? `${greeting} · ${cleanStudioName}` : greeting}
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#181917] dark:text-white">
                {tr(language, {
                  ru: 'Каким проектом займёмся сегодня?',
                  en: 'Which project are we working on today?',
                  it: 'Su quale progetto lavoriamo oggi?',
                  es: '¿En qué proyecto trabajamos hoy?',
                  de: 'Woran möchten Sie heute arbeiten?',
                })}
              </h1>
            </header>

            <section className="mt-7">
              <h2 className={SECTION_TITLE_CLASS}>
                {tr(language, { ru: 'Создать', en: 'Create', it: 'Crea', es: 'Crear', de: 'Erstellen' })}
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <button type="button" onClick={onCreateProject} className={tileClass}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]">
                    <FlaskConical className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[#181917] group-hover:text-[var(--theme-accent)] dark:text-[#EDEDEC]">
                      {tr(language, {
                        ru: 'Проект парфюма',
                        en: 'Perfume project',
                        it: 'Progetto profumo',
                        es: 'Proyecto de perfume',
                        de: 'Parfümprojekt',
                      })}
                    </span>
                    <span className={`mt-0.5 block text-[11px] ${MUTED_CLASS}`}>
                      {tr(language, {
                        ru: 'Новая формула и смета',
                        en: 'New formula and budget',
                        it: 'Nuova formula e budget',
                        es: 'Nueva fórmula y presupuesto',
                        de: 'Neue Formel und Budget',
                      })}
                    </span>
                  </span>
                </button>

                {scenarsEnabled && (
                  <button type="button" onClick={onOpenScenars} className={tileClass}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]">
                      <Feather className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#181917] group-hover:text-[var(--theme-accent)] dark:text-[#EDEDEC]">
                        {tr(language, {
                          ru: 'Сценарий',
                          en: 'Screenplay',
                          it: 'Sceneggiatura',
                          es: 'Guion',
                          de: 'Drehbuch',
                        })}
                      </span>
                      <span className={`mt-0.5 block text-[11px] ${MUTED_CLASS}`}>
                        {tr(language, {
                          ru: `Проектов: ${counts.scenarsProjects} · Сцен: ${counts.scenarsScenes}`,
                          en: `Projects: ${counts.scenarsProjects} · Scenes: ${counts.scenarsScenes}`,
                          it: `Progetti: ${counts.scenarsProjects} · Scene: ${counts.scenarsScenes}`,
                          es: `Proyectos: ${counts.scenarsProjects} · Escenas: ${counts.scenarsScenes}`,
                          de: `Projekte: ${counts.scenarsProjects} · Szenen: ${counts.scenarsScenes}`,
                        })}
                      </span>
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={tileClass}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]">
                    <Upload className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[#181917] group-hover:text-[var(--theme-accent)] dark:text-[#EDEDEC]">
                      {tr(language, {
                        ru: 'Импорт проекта',
                        en: 'Import project',
                        it: 'Importa progetto',
                        es: 'Importar proyecto',
                        de: 'Projekt importieren',
                      })}
                    </span>
                    <span className={`mt-0.5 block text-[11px] ${MUTED_CLASS}`}>
                      {tr(language, {
                        ru: 'Файл .json',
                        en: '.json file',
                        it: 'File .json',
                        es: 'Archivo .json',
                        de: '.json-Datei',
                      })}
                    </span>
                  </span>
                </button>

                <button type="button" onClick={onOpenPerfumery} className={tileClass}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]">
                    <LayoutGrid className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[#181917] group-hover:text-[var(--theme-accent)] dark:text-[#EDEDEC]">
                      {tr(language, {
                        ru: 'Открыть мастерскую',
                        en: 'Open workspace',
                        it: 'Apri laboratorio',
                        es: 'Abrir taller',
                        de: 'Werkstatt öffnen',
                      })}
                    </span>
                    <span className={`mt-0.5 block text-[11px] ${MUTED_CLASS}`}>
                      {tr(language, {
                        ru: `Проектов: ${counts.projects} · Материалов: ${counts.ingredients}`,
                        en: `Projects: ${counts.projects} · Materials: ${counts.ingredients}`,
                        it: `Progetti: ${counts.projects} · Materiali: ${counts.ingredients}`,
                        es: `Proyectos: ${counts.projects} · Materiales: ${counts.ingredients}`,
                        de: `Projekte: ${counts.projects} · Stoffe: ${counts.ingredients}`,
                      })}
                    </span>
                  </span>
                </button>
              </div>
            </section>

            <section className="mt-7">
              <div className="flex items-center justify-between gap-3">
                <h2 className={SECTION_TITLE_CLASS}>
                  {tr(language, {
                    ru: 'Недавние проекты',
                    en: 'Recent projects',
                    it: 'Progetti recenti',
                    es: 'Proyectos recientes',
                    de: 'Letzte Projekte',
                  })}
                </h2>
                <button
                  type="button"
                  onClick={() => setView('open')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-accent)] hover:underline"
                >
                  {tr(language, {
                    ru: 'Все проекты',
                    en: 'All projects',
                    it: 'Tutti i progetti',
                    es: 'Todos los proyectos',
                    de: 'Alle Projekte',
                  })}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <ProjectsTable
                entries={sortedProjects}
                language={language}
                onOpen={onOpenProject}
                emptyText={tr(language, {
                  ru: 'Пока нет проектов — создайте первый.',
                  en: 'No projects yet — create your first one.',
                  it: 'Ancora nessun progetto — crea il primo.',
                  es: 'Aún no hay proyectos: crea el primero.',
                  de: 'Noch keine Projekte — erstellen Sie das erste.',
                })}
              />
            </section>
          </>
        )}

        {view === 'open' && (
          <>
            <header className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-[#181917] dark:text-white">
                  {tr(language, {
                    ru: 'Открыть проект',
                    en: 'Open project',
                    it: 'Apri progetto',
                    es: 'Abrir proyecto',
                    de: 'Projekt öffnen',
                  })}
                </h1>
                <p className={`mt-1 text-xs ${MUTED_CLASS}`}>
                  {tr(language, {
                    ru: 'Все проекты парфюмерной мастерской и «Сценариума».',
                    en: 'All projects from the perfumery studio and Scenarium.',
                    it: 'Tutti i progetti del laboratorio e di Scenarium.',
                    es: 'Todos los proyectos del taller y de Scenarium.',
                    de: 'Alle Projekte aus Parfümatelier und Scenarium.',
                  })}
                </p>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#787A74]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tr(language, {
                    ru: 'Поиск по названию или коду',
                    en: 'Search by name or code',
                    it: 'Cerca per nome o codice',
                    es: 'Buscar por nombre o código',
                    de: 'Nach Name oder Code suchen',
                  })}
                  className="h-9 w-64 rounded-lg border border-[#D2D0CE] bg-white pl-8 pr-3 text-sm text-[#181917] placeholder:text-[#9A9C96] focus:border-[var(--theme-accent)] focus:outline-none dark:border-[#3A3A38] dark:bg-[#262625] dark:text-[#EDEDEC]"
                />
              </div>
            </header>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {(
                [
                  ['all', { ru: 'Все', en: 'All', it: 'Tutti', es: 'Todos', de: 'Alle' }],
                  ['perfume', { ru: 'Парфюм', en: 'Perfume', it: 'Profumi', es: 'Perfume', de: 'Parfüm' }],
                  ['scenario', { ru: 'Сценарии', en: 'Screenplays', it: 'Scenari', es: 'Guiones', de: 'Drehbücher' }],
                ] as Array<[KindFilter, Record<string, string>]>
              ).map(([id, labels]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setKindFilter(id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    kindFilter === id
                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)] text-white'
                      : 'border-[#D2D0CE] bg-white text-[#605E5C] hover:border-[var(--theme-accent)] dark:border-[#3A3A38] dark:bg-[#262625] dark:text-[#D0CFCA]'
                  }`}
                >
                  {tr(language, labels)}
                </button>
              ))}
            </div>

            <ProjectsTable
              entries={filteredProjects}
              language={language}
              onOpen={onOpenProject}
              emptyText={tr(language, {
                ru: 'Ничего не найдено.',
                en: 'Nothing found.',
                it: 'Nessun risultato.',
                es: 'No se encontró nada.',
                de: 'Nichts gefunden.',
              })}
            />
          </>
        )}

        {view === 'settings' && (
          <>
            <h1 className="text-2xl font-semibold tracking-tight text-[#181917] dark:text-white">
              {tr(language, {
                ru: 'Настройки',
                en: 'Settings',
                it: 'Impostazioni',
                es: 'Ajustes',
                de: 'Einstellungen',
              })}
            </h1>

            <div className={`mt-4 max-w-2xl p-5 ${CARD_CLASS}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[#181917] dark:text-[#EDEDEC]">
                    {tr(language, {
                      ru: 'Показывать стартовый экран при запуске',
                      en: 'Show start screen on launch',
                      it: 'Mostra schermata iniziale all’avvio',
                      es: 'Mostrar pantalla de inicio al abrir',
                      de: 'Startbildschirm beim Start anzeigen',
                    })}
                  </h2>
                  <p className={`mt-1 text-xs leading-relaxed ${MUTED_CLASS}`}>
                    {tr(language, {
                      ru: 'Если выключить, приложение сразу откроет последнюю мастерскую. Включить обратно можно здесь или в настройках студии.',
                      en: 'When off, the app opens your last workspace immediately. You can turn it back on here or in the studio settings.',
                      it: 'Se disattivato, l’app apre subito l’ultimo laboratorio. Puoi riattivarlo qui o nelle impostazioni dello studio.',
                      es: 'Si está desactivado, la app abre directamente el último taller. Puedes activarlo aquí o en los ajustes del estudio.',
                      de: 'Wenn deaktiviert, öffnet die App sofort die letzte Werkstatt. Sie können es hier oder in den Studio-Einstellungen wieder aktivieren.',
                    })}
                  </p>
                </div>
                <ToggleSwitch
                  checked={showOnStartup}
                  onChange={onChangeShowOnStartup}
                  label={tr(language, {
                    ru: 'Показывать стартовый экран при запуске',
                    en: 'Show start screen on launch',
                    it: 'Mostra schermata iniziale all’avvio',
                    es: 'Mostrar pantalla de inicio al abrir',
                    de: 'Startbildschirm beim Start anzeigen',
                  })}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenStudioSettings}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-2 text-xs font-medium text-[#323130] transition-colors hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] dark:border-[#3A3A38] dark:bg-[#262625] dark:text-[#D0CFCA]"
            >
              {tr(language, {
                ru: 'Настройки студии',
                en: 'Studio settings',
                it: 'Impostazioni studio',
                es: 'Ajustes del estudio',
                de: 'Studio-Einstellungen',
              })}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </>
        )}

        {view === 'about' && (
          <>
            <h1 className="text-2xl font-semibold tracking-tight text-[#181917] dark:text-white">
              {tr(language, {
                ru: 'О программе',
                en: 'About',
                it: 'Informazioni',
                es: 'Acerca de',
                de: 'Über',
              })}
            </h1>

            <div className={`mt-4 max-w-2xl p-5 ${CARD_CLASS}`}>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]">
                  <FlaskConical className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <div className="text-lg font-semibold text-[#181917] dark:text-white">
                    {tr(language, {
                      ru: 'Ателье Эссенций',
                      en: 'Atelier Essences',
                      it: 'Atelier Essenze',
                      es: 'Atelier Esencias',
                      de: 'Atelier Essenzen',
                    })}
                  </div>
                  <div className={`text-xs ${MUTED_CLASS}`}>
                    {tr(language, {
                      ru: `Версия ${appVersion}`,
                      en: `Version ${appVersion}`,
                      it: `Versione ${appVersion}`,
                      es: `Versión ${appVersion}`,
                      de: `Version ${appVersion}`,
                    })}
                  </div>
                </div>
              </div>

              <p className={`mt-4 text-sm leading-relaxed ${MUTED_CLASS}`}>
                {tr(language, {
                  ru: 'Парфюмерная мастерская: проекты, формулы и соотношение компонентов, ольфакторные карты, журнал проб, мацерация, смета и каталог ингредиентов.',
                  en: 'Perfumery studio: projects, formulas and ratios, olfactory maps, trial journal, maceration, budgets and the ingredient catalog.',
                  it: 'Laboratorio di profumeria: progetti, formule e proporzioni, mappe olfattive, diario prove, macerazione, budget e catalogo materie prime.',
                  es: 'Taller de perfumería: proyectos, fórmulas y proporciones, mapas olfativos, diario de pruebas, maceración, presupuestos y catálogo de ingredientes.',
                  de: 'Parfümatelier: Projekte, Formeln und Anteile, Duftkarten, Testjournal, Mazeration, Budget und Rohstoffkatalog.',
                })}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {['Tauri', 'React', 'TypeScript', 'Vite', 'WebView2'].map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full border border-[#E1DFDD] bg-[#FAF9F8] px-2.5 py-0.5 text-[11px] font-medium text-[#605E5C] dark:border-[#3A3A38] dark:bg-[#2E2E2C] dark:text-[#D0CFCA]"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <a
                href="https://github.com/xitatun/parfclub"
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex text-xs font-medium text-[var(--theme-accent)] hover:underline"
              >
                github.com/xitatun/parfclub
              </a>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
