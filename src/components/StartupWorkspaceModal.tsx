import { ArrowRight, Feather, FlaskConical, X } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { tr } from '../data/i18n';
import type { AppLanguage } from '../types/perfume';

interface StartupWorkspaceModalProps {
  language: AppLanguage;
  studioName?: string;
  perfumeryCounts: {
    projects: number;
    ingredients: number;
  };
  lastWorkspaceApp: 'perfumery' | 'scenars';
  onSelectPerfumery: () => void;
  onSelectScenars: () => void;
  onDismiss: () => void;
}

interface ScenarsSummary {
  projects: number;
  scenes: number;
  activeTitle: string | null;
}

function readScenarsSummary(): ScenarsSummary {
  try {
    const raw =
      localStorage.getItem('scenarium_workspace_v1') ||
      localStorage.getItem('scenarium_workspace_backup_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as {
        projects?: Array<{ id?: string; title?: string; scenes?: unknown[] }>;
        activeProjectId?: string;
      };
      if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
        const totalScenes = parsed.projects.reduce(
          (sum, p) => sum + (Array.isArray(p.scenes) ? p.scenes.length : 0),
          0
        );
        const activeProj =
          parsed.projects.find((p) => p.id === parsed.activeProjectId) ?? parsed.projects[0];
        return {
          projects: parsed.projects.length,
          scenes: totalScenes,
          activeTitle: typeof activeProj?.title === 'string' && activeProj.title.trim()
            ? activeProj.title.trim()
            : null,
        };
      }
    }
  } catch {
    // ignore storage read errors
  }
  return {
    projects: 1,
    scenes: 5,
    activeTitle: null,
  };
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

export function StartupWorkspaceModal({
  language,
  studioName,
  perfumeryCounts,
  lastWorkspaceApp,
  onSelectPerfumery,
  onSelectScenars,
  onDismiss,
}: StartupWorkspaceModalProps) {
  const scenarsSummary = useMemo(() => readScenarsSummary(), []);
  const greeting = useMemo(() => getTimeGreeting(language), [language]);
  const cleanStudioName = studioName?.trim() || '';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDismiss();
      } else if (e.key === '1' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        onSelectPerfumery();
      } else if (e.key === '2' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        onSelectScenars();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss, onSelectPerfumery, onSelectScenars]);

  const lastLabel =
    lastWorkspaceApp === 'scenars'
      ? tr(language, {
          ru: 'Сценариум',
          en: 'Scenarium',
          it: 'Scenarium',
          es: 'Scenarium',
          de: 'Scenarium',
        })
      : cleanStudioName ||
        tr(language, {
          ru: 'Парфюмерия',
          en: 'Perfumery',
          it: 'Profumeria',
          es: 'Perfumería',
          de: 'Parfümerie',
        });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#181917]/35 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="startup-workspace-title"
        className="w-full max-w-[780px] rounded-xl border border-[#D2D0CE] bg-white text-[#252423] shadow-2xl overflow-hidden"
      >
        {/* Top Accent Greeting Header */}
        <div className="bg-[var(--theme-accent)] text-white px-6 py-5 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-white/80">
              {cleanStudioName
                ? `${greeting} · ${cleanStudioName}`
                : greeting}
            </p>
            <h1
              id="startup-workspace-title"
              className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-white"
            >
              {tr(language, {
                ru: 'Каким проектом займёмся сегодня?',
                en: 'Which workspace would you like to open?',
                it: 'Su quale progetto lavoriamo oggi?',
                es: '¿En qué proyecto trabajamos hoy?',
                de: 'Woran möchten Sie heute arbeiten?',
              })}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-white/80">
              {tr(language, {
                ru: 'Выберите парфюмерную мастерскую или редактор сценариев «Сценариум».',
                en: 'Choose between your perfumery studio and the Scenarium script workspace.',
                it: 'Scegli tra il laboratorio di profumeria e lo studio sceneggiature Scenarium.',
                es: 'Elige entre tu taller de perfumería y el editor de guiones Scenarium.',
                de: 'Wählen Sie zwischen Ihrem Parfümatelier und dem Drehbuch-Studio Scenarium.',
              })}
            </p>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label={tr(language, {
              ru: 'Продолжить последний проект',
              en: 'Continue last workspace',
              it: 'Continua ultimo progetto',
              es: 'Continuar último proyecto',
              de: 'Letzten Bereich fortsetzen',
            })}
            title={tr(language, {
              ru: `Продолжить: ${lastLabel} (Esc)`,
              en: `Continue: ${lastLabel} (Esc)`,
              it: `Continua: ${lastLabel} (Esc)`,
              es: `Continuar: ${lastLabel} (Esc)`,
              de: `Fortsetzen: ${lastLabel} (Esc)`,
            })}
            className="shrink-0 rounded-md p-1.5 text-white/75 hover:text-white hover:bg-white/15 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Workspace Choice Cards */}
        <div className="p-5 sm:p-6 bg-white">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {/* Option 1: Perfumery */}
            <button
              type="button"
              onClick={onSelectPerfumery}
              autoFocus={lastWorkspaceApp === 'perfumery'}
              className="group flex flex-col justify-between text-left rounded-xl border border-[#E1DFDD] bg-[#FAF9F8] hover:bg-white hover:border-[var(--theme-accent)] p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-ink)]"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="h-11 w-11 rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)] flex items-center justify-center shrink-0">
                    <FlaskConical className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#787A74]">1</span>
                </div>

                <h2 className="mt-4 text-lg font-semibold text-[#181917] group-hover:text-[var(--theme-accent)] transition-colors">
                  {tr(language, {
                    ru: 'Парфюм',
                    en: 'Perfumery',
                    it: 'Profumeria',
                    es: 'Perfumería',
                    de: 'Parfümerie',
                  })}
                </h2>

                {cleanStudioName && (
                  <p className="mt-0.5 text-xs font-medium text-[#575955] truncate">
                    {cleanStudioName}
                  </p>
                )}

                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#575955]">
                  {tr(language, {
                    ru: 'Формулы ароматов, склад ингредиентов, мацерация, закупки и расчёт себестоимости.',
                    en: 'Fragrance formulas, raw material stock, maceration timers, purchases, and cost math.',
                    it: 'Formule di fragranze, magazzino materie prime, macerazione, acquisti e costi.',
                    es: 'Fórmulas de fragancias, inventario de ingredientes, maceración, compras y costes.',
                    de: 'Duftformeln, Rohstoffbestand, Mazeration, Einkäufe und Kostenkalkulation.',
                  })}
                </p>
              </div>

              <div className="mt-5 pt-3.5 border-t border-[#E1DFDD] flex items-center justify-between gap-3">
                <span className="text-xs text-[#787A74] tabular-nums truncate">
                  {tr(language, {
                    ru: `Проектов: ${perfumeryCounts.projects} · Материалов: ${perfumeryCounts.ingredients}`,
                    en: `Projects: ${perfumeryCounts.projects} · Materials: ${perfumeryCounts.ingredients}`,
                    it: `Progetti: ${perfumeryCounts.projects} · Materiali: ${perfumeryCounts.ingredients}`,
                    es: `Proyectos: ${perfumeryCounts.projects} · Materiales: ${perfumeryCounts.ingredients}`,
                    de: `Projekte: ${perfumeryCounts.projects} · Stoffe: ${perfumeryCounts.ingredients}`,
                  })}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-accent)] whitespace-nowrap shrink-0">
                  <span>
                    {tr(language, {
                      ru: 'Открыть',
                      en: 'Open',
                      it: 'Apri',
                      es: 'Abrir',
                      de: 'Öffnen',
                    })}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>

            {/* Option 2: Screenplay (Scenarium) */}
            <button
              type="button"
              onClick={onSelectScenars}
              autoFocus={lastWorkspaceApp === 'scenars'}
              className="group flex flex-col justify-between text-left rounded-xl border border-[#E1DFDD] bg-[#FAF9F8] hover:bg-white hover:border-[var(--theme-accent)] p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent-ink)]"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="h-11 w-11 rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)] flex items-center justify-center shrink-0">
                    <Feather className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#787A74]">2</span>
                </div>

                <h2 className="mt-4 text-lg font-semibold text-[#181917] group-hover:text-[var(--theme-accent)] transition-colors">
                  {tr(language, {
                    ru: 'Сценарий',
                    en: 'Screenplay',
                    it: 'Sceneggiatura',
                    es: 'Guion',
                    de: 'Drehbuch',
                  })}
                </h2>

                <p className="mt-0.5 text-xs font-medium text-[#575955] truncate">
                  {scenarsSummary.activeTitle ? `Сценариум · ${scenarsSummary.activeTitle}` : 'Сценариум'}
                </p>

                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#575955]">
                  {tr(language, {
                    ru: 'Редактор сценариев, схема сцен и ветвлений, досье персонажей, переменные и плейтест.',
                    en: 'Script editor, branching scene graph, character bible, state variables, and playtest.',
                    it: 'Editor di sceneggiatura, grafo delle scene, personaggi, variabili e playtest.',
                    es: 'Editor de guiones, mapa de escenas, personajes, variables y prueba interactiva.',
                    de: 'Drehbuch-Editor, Szenendiagramm, Charaktere, Variablen und Playtest.',
                  })}
                </p>
              </div>

              <div className="mt-5 pt-3.5 border-t border-[#E1DFDD] flex items-center justify-between gap-3">
                <span className="text-xs text-[#787A74] tabular-nums truncate">
                  {tr(language, {
                    ru: `Проектов: ${scenarsSummary.projects} · Сцен: ${scenarsSummary.scenes}`,
                    en: `Projects: ${scenarsSummary.projects} · Scenes: ${scenarsSummary.scenes}`,
                    it: `Progetti: ${scenarsSummary.projects} · Scene: ${scenarsSummary.scenes}`,
                    es: `Proyectos: ${scenarsSummary.projects} · Escenas: ${scenarsSummary.scenes}`,
                    de: `Projekte: ${scenarsSummary.projects} · Szenen: ${scenarsSummary.scenes}`,
                  })}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-accent)] whitespace-nowrap shrink-0">
                  <span>
                    {tr(language, {
                      ru: 'Открыть',
                      en: 'Open',
                      it: 'Apri',
                      es: 'Abrir',
                      de: 'Öffnen',
                    })}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Footer Hint & Quick Continue */}
        <div className="px-6 py-3 bg-[#FAF9F8] border-t border-[#E1DFDD] flex flex-wrap items-center justify-between gap-3 text-xs text-[#605E5C]">
          <span>
            {tr(language, {
              ru: 'Переключаться между проектами можно в любой момент из бокового или верхнего меню.',
              en: 'You can switch between workspaces anytime from the sidebar or top bar.',
              it: 'Puoi cambiare area di lavoro in qualsiasi momento dalla barra laterale o superiore.',
              es: 'Puedes cambiar de espacio de trabajo en cualquier momento desde el menú.',
              de: 'Sie können jederzeit über die Seiten- oder Kopfleiste zwischen beiden Bereichen wechseln.',
            })}
          </span>
          <button
            type="button"
            onClick={onDismiss}
            className="font-medium text-[var(--theme-accent)] hover:underline whitespace-nowrap shrink-0"
          >
            {tr(language, {
              ru: `Продолжить: ${lastLabel}`,
              en: `Continue: ${lastLabel}`,
              it: `Continua: ${lastLabel}`,
              es: `Continuar: ${lastLabel}`,
              de: `Fortsetzen: ${lastLabel}`,
            })}
          </button>
        </div>
      </div>
    </div>
  );
}
