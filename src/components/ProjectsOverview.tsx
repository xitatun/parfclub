import {
  Check,
  Clock,
  Copy,
  FlaskConical,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  DEFAULT_VIEW_SETTINGS,
  getProjectStatusLabel,
  getProjectTagBadgeClass,
  getProjectTagLabel,
  getProjectTagPresetMeta,
  PROJECT_TAG_PRESETS,
} from '../data/constants';
import { tr } from '../data/i18n';
import type {
  AppCurrency,
  AppLanguage,
  PerfumeProject,
  ProjectStatus,
  ViewSettings,
} from '../types/perfume';
import {
  calculateFormulaReadiness,
  calculateFormulaSummary,
  formatCurrencyRub,
  formatGrams,
  formatPercent,
} from '../utils/calculations';

interface ProjectsOverviewProps {
  projects: PerfumeProject[];
  viewSettings?: ViewSettings;
  language?: AppLanguage;
  currency?: AppCurrency;
  onSelectProject: (projectId: string) => void;
  onCreateProject: () => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onUpdateProject?: (updated: PerfumeProject) => void;
}

const STATUS_FILTER_KEYS: ('all' | ProjectStatus)[] = [
  'all',
  'idea',
  'formulating',
  'macerating',
  'completed',
  'archived',
];

const STATUS_DOT_COLOR: Record<ProjectStatus, string> = {
  idea: '#64748B',
  formulating: '#2563EB',
  macerating: '#D97706',
  completed: '#107C41',
  archived: '#8A8886',
};

export function ProjectsOverview({
  projects,
  viewSettings = DEFAULT_VIEW_SETTINGS,
  language = 'ru',
  currency = 'RUB',
  onSelectProject,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
  onUpdateProject,
}: ProjectsOverviewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [tagFilter, setTagFilter] = useState<'all' | string>('all');
  const [tagPopoverProjectId, setTagPopoverProjectId] = useState<string | null>(null);
  const [inlineCustomTagDraft, setInlineCustomTagDraft] = useState('');

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | ProjectStatus, number> = {
      all: projects.length,
      idea: 0,
      formulating: 0,
      macerating: 0,
      completed: 0,
      archived: 0,
    };
    for (const p of projects) {
      counts[p.status] = (counts[p.status] || 0) + 1;
    }
    return counts;
  }, [projects]);

  const { allAvailableTags, tagCounts } = useMemo(() => {
    const presetKeys = PROJECT_TAG_PRESETS.map((p) => p.key as string);
    const customSet = new Set<string>();
    const counts: Record<string, number> = {};
    for (const p of projects) {
      for (const tag of p.tags || []) {
        counts[tag] = (counts[tag] || 0) + 1;
        if (!presetKeys.includes(tag)) {
          customSet.add(tag);
        }
      }
    }
    return {
      allAvailableTags: [...presetKeys, ...Array.from(customSet)],
      tagCounts: counts,
    };
  }, [projects]);

  const toggleProjectTag = (project: PerfumeProject, tag: string) => {
    if (!onUpdateProject) return;
    const current = project.tags || [];
    const exists = current.includes(tag);
    const nextTags = exists ? current.filter((t) => t !== tag) : [...current, tag];
    onUpdateProject({
      ...project,
      tags: nextTags,
    });
  };

  const addCustomProjectTag = (project: PerfumeProject, rawTag: string) => {
    if (!onUpdateProject) return;
    const clean = rawTag.trim();
    if (!clean) return;
    const presetMatch = PROJECT_TAG_PRESETS.find(
      (p) =>
        p.key.toLowerCase() === clean.toLowerCase() ||
        Object.values(p.labels).some((lbl) => lbl.toLowerCase() === clean.toLowerCase())
    );
    const normalizedTag = presetMatch ? presetMatch.key : clean;
    const current = project.tags || [];
    if (!current.includes(normalizedTag)) {
      onUpdateProject({
        ...project,
        tags: [...current, normalizedTag],
      });
    }
    setInlineCustomTagDraft('');
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (tagFilter !== 'all' && !(p.tags || []).includes(tagFilter)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.idea.toLowerCase().includes(q) ||
        (p.tags || []).some(
          (tag) =>
            tag.toLowerCase().includes(q) ||
            getProjectTagLabel(tag, language).toLowerCase().includes(q)
        ) ||
        p.olfactoryMap.topNotes.some((n) => n.name.toLowerCase().includes(q)) ||
        p.olfactoryMap.heartNotes.some((n) => n.name.toLowerCase().includes(q)) ||
        p.olfactoryMap.baseNotes.some((n) => n.name.toLowerCase().includes(q))
      );
    });
  }, [projects, searchQuery, statusFilter, tagFilter, language]);

  const enrichedProjects = useMemo(
    () =>
      filteredProjects.map((project) => {
        const summary = calculateFormulaSummary(project.components);
        const readiness = calculateFormulaReadiness(project.components, language);
        const topCount = project.components.filter((c) => c.tier === 'top').length;
        const heartCount = project.components.filter((c) => c.tier === 'heart').length;
        const baseCount = project.components.filter((c) => c.tier === 'base').length;
        const activeMaceration = (project.macerations || []).find((m) => !m.acknowledged);
        const allNotes = [
          ...project.olfactoryMap.topNotes.slice(0, 2).map((n) => n.name),
          ...project.olfactoryMap.heartNotes.slice(0, 2).map((n) => n.name),
          ...project.olfactoryMap.baseNotes.slice(0, 2).map((n) => n.name),
        ];
        return {
          project,
          summary,
          readiness,
          topCount,
          heartCount,
          baseCount,
          activeMaceration,
          allNotes,
        };
      }),
    [filteredProjects, language]
  );

  return (
    <div className="space-y-5">
      {/* Unified Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E1DFDD] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">
            {tr(language, {
              ru: 'Парфюмерные проекты',
              en: 'Perfume Projects',
              it: 'Progetti di Profumeria',
              es: 'Proyectos de Perfumería',
              de: 'Parfümprojekte',
            })}
          </h1>
          {viewSettings.showPageDescriptions && (
            <p className="mt-1 text-sm text-[#605E5C]">
              {tr(language, {
                ru: 'Идеи композиций, рабочие формулы, ольфакторные карты и журнал проб.',
                en: 'Fragrance concepts, active formulas, olfactory maps, and trial logs.',
                it: 'Idee olfattive, formule, mappe olfattive e diario delle prove.',
                es: 'Conceptos de fragancias, fórmulas, mapas olfativos y diario de pruebas.',
                de: 'Duftkonzepte, Rezepturen, Duftpyramiden und Labornotizen.',
              })}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <span className="text-xs text-[#605E5C] font-mono tabular-nums">
            {tr(language, {
              ru: `Показано ${filteredProjects.length} из ${projects.length}`,
              en: `Showing ${filteredProjects.length} of ${projects.length}`,
              it: `${filteredProjects.length} di ${projects.length}`,
              es: `${filteredProjects.length} de ${projects.length}`,
              de: `${filteredProjects.length} von ${projects.length}`,
            })}
          </span>

          <button
            type="button"
            onClick={onCreateProject}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--theme-accent-hover)] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            <span>
              {tr(language, {
                ru: 'Новый проект',
                en: 'New Project',
                it: 'Nuovo Progetto',
                es: 'Nuevo Proyecto',
                de: 'Neues Projekt',
              })}
            </span>
          </button>
        </div>
      </div>

      {/* Unified Filter, Search & View Mode Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E1DFDD] bg-white p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Status Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3F2F1] p-0.5">
            {STATUS_FILTER_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === key
                    ? 'bg-white text-[#181917] shadow-sm'
                    : 'text-[#605E5C] hover:text-[#181917]'
                }`}
              >
                <span>
                  {key === 'all'
                    ? tr(language, {
                        ru: 'Все',
                        en: 'All',
                        it: 'Tutti',
                        es: 'Todos',
                        de: 'Alle',
                      })
                    : getProjectStatusLabel(key, language)}
                </span>
                <span className="font-mono text-[10.5px] text-[#8A8886] tabular-nums">
                  {statusCounts[key]}
                </span>
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#605E5C]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr(language, {
                ru: 'Поиск по названию, нотам, тегам, коду...',
                en: 'Search by title, notes, tags, code...',
                it: 'Cerca per titolo, note, tag, codice...',
                es: 'Buscar por título, notas, etiquetas, código...',
                de: 'Suche nach Titel, Noten, Tags, Code...',
              })}
              className="w-full rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] py-1.5 pl-9 pr-7 text-xs text-[#181917] placeholder:text-[#8A8886] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={tr(language, {
                  ru: 'Очистить поиск',
                  en: 'Clear search',
                  it: 'Cancella ricerca',
                  es: 'Limpiar búsqueda',
                  de: 'Suche leeren',
                })}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#797775] hover:text-[#181917]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Tag Filter Chips Row */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#EDEBE9]">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#605E5C] mr-1">
            <Tag className="h-3 w-3" />
            <span>
              {tr(language, {
                ru: 'Теги:',
                en: 'Tags:',
                it: 'Tag:',
                es: 'Etiquetas:',
                de: 'Tags:',
              })}
            </span>
          </span>

          <button
            type="button"
            onClick={() => setTagFilter('all')}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
              tagFilter === 'all'
                ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#605E5C] hover:text-[#181917]'
            }`}
          >
            <span>
              {tr(language, {
                ru: 'Все теги',
                en: 'All tags',
                it: 'Tutti i tag',
                es: 'Todas',
                de: 'Alle Tags',
              })}
            </span>
          </button>

          {allAvailableTags.map((tag) => {
            const preset = getProjectTagPresetMeta(tag);
            const active = tagFilter === tag;
            const count = tagCounts[tag] || 0;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter((prev) => (prev === tag ? 'all' : tag))}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  active
                    ? preset?.activeClass ||
                      'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                    : 'border-[#E1DFDD] bg-white text-[#323130] hover:bg-[#FAF9F8]'
                }`}
              >
                {preset && (
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: preset.dotColor }}
                  />
                )}
                <span>{getProjectTagLabel(tag, language)}</span>
                <span className="font-mono text-[10px] text-[#8A8886] tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {enrichedProjects.length === 0 ? (
        <div className="rounded-xl border border-[#E1DFDD] bg-white px-6 py-12 text-center">
          <FlaskConical className="mx-auto h-7 w-7 text-[#8A8886]" />
          <p className="mt-2 text-sm font-semibold text-[#181917]">
            {projects.length === 0
              ? tr(language, {
                  ru: 'У вас пока нет проектов',
                  en: 'No projects yet',
                  it: 'Nessun progetto presente',
                  es: 'Aún no tienes proyectos',
                  de: 'Noch keine Projekte vorhanden',
                })
              : tr(language, {
                  ru: 'Ничего не найдено по фильтрам',
                  en: 'No matching projects',
                  it: 'Nessun progetto trovato',
                  es: 'No hay proyectos coincidentes',
                  de: 'Keine passenden Projekte',
                })}
          </p>
          <p className="mt-1 text-xs text-[#605E5C]">
            {projects.length === 0
              ? tr(language, {
                  ru: 'Создайте первый парфюмерный проект, чтобы записать идею, формулу и ольфакторную карту.',
                  en: 'Create your first perfume project to record a formula and olfactory map.',
                  it: 'Crea il tuo primo progetto per registrare idea, formula e mappa olfattiva.',
                  es: 'Crea tu primer proyecto para registrar la idea, fórmula y mapa olfativo.',
                  de: 'Erstellen Sie Ihr erstes Parfümprojekt für Konzept, Rezeptur und Duftpyramide.',
                })
              : tr(language, {
                  ru: 'Попробуйте изменить поисковый запрос или выбрать другой статус.',
                  en: 'Try changing your search query or selecting another status.',
                  it: 'Prova a modificare la ricerca o a selezionare un altro stato.',
                  es: 'Prueba a cambiar la búsqueda o seleccionar otro estado.',
                  de: 'Ändern Sie die Suchanfrage oder wählen Sie einen anderen Status.',
                })}
          </p>
          {projects.length === 0 ? (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={onCreateProject}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--theme-accent-hover)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {tr(language, {
                    ru: 'Создать первый проект',
                    en: 'Create First Project',
                    it: 'Crea il Primo Progetto',
                    es: 'Crear Primer Proyecto',
                    de: 'Erstes Projekt erstellen',
                  })}
                </span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setTagFilter('all');
              }}
              className="mt-3 rounded-lg border border-[#D2D0CE] bg-white px-3.5 py-1.5 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
            >
              {tr(language, {
                ru: 'Сбросить фильтры',
                en: 'Reset filters',
                it: 'Reimposta filtri',
                es: 'Restablecer filtros',
                de: 'Filter zurücksetzen',
              })}
            </button>
          )}
        </div>
      ) : (
        /* Compact Spreadsheet Table View */
        <div className="overflow-x-auto rounded-xl border border-[#E1DFDD] bg-white">
          <table className="w-full min-w-[880px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-[11px] font-semibold text-[#605E5C]">
                <th className="py-2.5 pl-4 pr-2 whitespace-nowrap">
                  {tr(language, { ru: 'Код', en: 'Code', it: 'Codice', es: 'Código', de: 'Code' })}
                </th>
                <th className="py-2.5 px-2">
                  {tr(language, { ru: 'Проект', en: 'Project', it: 'Progetto', es: 'Proyecto', de: 'Projekt' })}
                </th>
                <th className="py-2.5 px-2 whitespace-nowrap">
                  {tr(language, { ru: 'Статус', en: 'Status', it: 'Stato', es: 'Estado', de: 'Status' })}
                </th>
                <th className="py-2.5 px-2 whitespace-nowrap">
                  {tr(language, { ru: 'Готовность', en: 'Readiness', it: 'Maturità', es: 'Madurez', de: 'Reife' })}
                </th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">
                  {tr(language, { ru: 'Конц.', en: 'Conc.', it: 'Conc.', es: 'Conc.', de: 'Konz.' })}
                </th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">
                  {tr(language, { ru: 'Комп.', en: 'Mat.', it: 'Comp.', es: 'Comp.', de: 'Komp.' })}
                </th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">
                  {tr(language, { ru: 'Флакон / Вес', en: 'Bottle / Mass', it: 'Flac. / Peso', es: 'Frasco / Masa', de: 'Fl. / Masse' })}
                </th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">
                  {tr(language, { ru: 'Себест.', en: 'Cost', it: 'Costo', es: 'Coste', de: 'Kosten' })}
                </th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">
                  {tr(language, { ru: 'Обновлён', en: 'Updated', it: 'Aggiorn.', es: 'Actual.', de: 'Aktual.' })}
                </th>
                <th className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                  {tr(language, { ru: 'Действия', en: 'Actions', it: 'Azioni', es: 'Acciones', de: 'Aktionen' })}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDEBE9]">
              {enrichedProjects.map(
                ({
                  project,
                  summary,
                  readiness,
                  topCount,
                  heartCount,
                  baseCount,
                  activeMaceration,
                  allNotes,
                }) => (
                  <tr
                    key={project.id}
                    onClick={() => onSelectProject(project.id)}
                    className="group cursor-pointer transition-colors hover:bg-[#FAF9F8]"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono font-semibold text-[#181917] whitespace-nowrap">
                      {project.code}
                    </td>
                    <td className="py-2.5 px-2 max-w-[300px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#181917] group-hover:text-[var(--theme-accent)] transition-colors truncate">
                          {project.title ||
                            tr(language, {
                              ru: 'Без названия',
                              en: 'Untitled',
                              it: 'Senza titolo',
                              es: 'Sin título',
                              de: 'Ohne Titel',
                            })}
                        </span>
                        {activeMaceration && (
                          <span
                            className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#B45309] shrink-0"
                            title={tr(language, {
                              ru: 'Активная мацерация',
                              en: 'Active maceration',
                              it: 'Macerazione attiva',
                              es: 'Maceración activa',
                              de: 'Aktive Reifung',
                            })}
                          >
                            <Clock className="h-3 w-3" />
                            <span className="font-mono tabular-nums">
                              {activeMaceration.durationDays}
                              {tr(language, { ru: 'д', en: 'd', it: 'g', es: 'd', de: 'T' })}
                            </span>
                          </span>
                        )}
                      </div>
                      {(allNotes.length > 0 || project.idea) && (
                        <div className="truncate text-[11px] text-[#605E5C]">
                          {allNotes.length > 0 ? allNotes.join(' · ') : project.idea}
                        </div>
                      )}
                      {((project.tags && project.tags.length > 0) || onUpdateProject) && (
                        <div
                          className="relative mt-1 flex flex-wrap items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {(project.tags || []).map((tag) => (
                            <span
                              key={tag}
                              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.2 text-[10px] font-medium ${getProjectTagBadgeClass(
                                tag
                              )}`}
                            >
                              <span>{getProjectTagLabel(tag, language)}</span>
                            </span>
                          ))}

                          {onUpdateProject && (
                            <button
                              type="button"
                              onClick={() => {
                                setTagPopoverProjectId((prev) =>
                                  prev === project.id ? null : project.id
                                );
                                setInlineCustomTagDraft('');
                              }}
                              className="opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-0.5 rounded border border-dashed border-[#D2D0CE] bg-white px-1.5 py-0.2 text-[10px] text-[#605E5C] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-opacity"
                              title={tr(language, {
                                ru: 'Назначить теги',
                                en: 'Assign tags',
                                it: 'Assegna tag',
                                es: 'Asignar etiquetas',
                                de: 'Tags zuweisen',
                              })}
                            >
                              <Tag className="h-2.5 w-2.5" />
                              <span>+</span>
                            </button>
                          )}

                          {onUpdateProject && tagPopoverProjectId === project.id && (
                            <div className="absolute left-0 top-full z-30 mt-1 w-56 rounded-lg border border-[#E1DFDD] bg-white p-2.5 shadow-lg space-y-2">
                              <div className="flex items-center justify-between text-[11px] font-semibold text-[#181917]">
                                <span>
                                  {tr(language, {
                                    ru: 'Теги проекта',
                                    en: 'Project tags',
                                    it: 'Tag progetto',
                                    es: 'Etiquetas del proyecto',
                                    de: 'Projekt-Tags',
                                  })}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setTagPopoverProjectId(null)}
                                  className="rounded p-0.5 text-[#605E5C] hover:text-[#181917]"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {allAvailableTags.map((tag) => {
                                  const selected = (project.tags || []).includes(tag);
                                  const preset = getProjectTagPresetMeta(tag);
                                  return (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() => toggleProjectTag(project, tag)}
                                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium transition-colors ${
                                        selected
                                          ? preset?.activeClass ||
                                            'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                                          : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#605E5C] hover:text-[#181917]'
                                      }`}
                                    >
                                      {selected && <Check className="h-2.5 w-2.5" />}
                                      <span>{getProjectTagLabel(tag, language)}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  addCustomProjectTag(project, inlineCustomTagDraft);
                                }}
                                className="flex items-center gap-1 pt-1 border-t border-[#EDEBE9]"
                              >
                                <input
                                  type="text"
                                  value={inlineCustomTagDraft}
                                  onChange={(e) => setInlineCustomTagDraft(e.target.value)}
                                  placeholder={tr(language, {
                                    ru: 'Свой тег...',
                                    en: 'Custom tag...',
                                    it: 'Tag personalizzato...',
                                    es: 'Etiqueta...',
                                    de: 'Eigener Tag...',
                                  })}
                                  className="flex-1 min-w-0 rounded border border-[#D2D0CE] px-2 py-1 text-[11px] text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                                />
                                <button
                                  type="submit"
                                  disabled={!inlineCustomTagDraft.trim()}
                                  className="rounded bg-[var(--theme-accent)] px-2 py-1 text-[11px] font-medium text-white disabled:opacity-40"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </form>
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-[#323130]">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: STATUS_DOT_COLOR[project.status] }}
                        />
                        <span>{getProjectStatusLabel(project.status, language)}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#EDEBE9]">
                          <div
                            className={`h-full rounded-full ${
                              readiness.isComplete
                                ? 'bg-[#107C41]'
                                : 'bg-[var(--theme-accent)]'
                            }`}
                            style={{
                              width: `${Math.max(readiness.percent > 0 ? 6 : 0, readiness.percent)}%`,
                            }}
                          />
                        </div>
                        <span
                          className={`font-mono text-[11px] font-semibold tabular-nums ${
                            readiness.isComplete
                              ? 'text-[#107C41]'
                              : 'text-[#323130]'
                          }`}
                        >
                          {readiness.percent}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#181917]">{project.targetConcentration}</div>
                      <div className="text-[10.5px] text-[#605E5C]">
                        {formatPercent(summary.pureConcentrationPercent, 1)}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#181917]">{project.components.length}</div>
                      <div className="text-[10.5px] text-[#605E5C]">
                        {topCount}·{heartCount}·{baseCount}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#181917]">
                        {project.targetBottleMl} {tr(language, { ru: 'мл', en: 'ml', it: 'ml', es: 'ml', de: 'ml' })}
                      </div>
                      <div className="text-[10.5px] text-[#605E5C]">
                        {formatGrams(summary.totalWeightGrams, 1, language)}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono font-semibold text-[#181917] tabular-nums whitespace-nowrap">
                      {formatCurrencyRub(summary.totalFormulaCost, language, currency)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono text-[11px] text-[#605E5C] tabular-nums whitespace-nowrap">
                      {project.updatedAt}
                    </td>
                    <td
                      className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDuplicateProject(project.id)}
                          className="rounded-md p-1.5 text-[#605E5C] transition-colors hover:bg-[#F3F2F1] hover:text-[#181917]"
                          title={tr(language, {
                            ru: 'Дублировать проект',
                            en: 'Duplicate project',
                            it: 'Duplica progetto',
                            es: 'Duplicar proyecto',
                            de: 'Projekt duplizieren',
                          })}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject(project.id)}
                          className="rounded-md p-1.5 text-[#605E5C] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                          title={tr(language, {
                            ru: 'Удалить проект',
                            en: 'Delete project',
                            it: 'Elimina progetto',
                            es: 'Eliminar proyecto',
                            de: 'Projekt löschen',
                          })}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
