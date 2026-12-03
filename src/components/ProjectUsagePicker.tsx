import { Check, ChevronDown, FolderKanban, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../data/i18n';
import type {
  AppLanguage,
  Ingredient,
  PerfumeProject,
  ProjectEstimateItem,
} from '../types/perfume';
import { getIngredientProjectUsageSummary } from '../utils/calculations';

interface ProjectUsagePickerProps {
  mode: 'planned' | 'used';
  variant?: 'cell' | 'inline' | 'form';
  language: AppLanguage;
  projects: PerfumeProject[];
  estimates?: ProjectEstimateItem[];
  ingredient?: Ingredient;
  selectedProjectIds: string[];
  note: string;
  onChange: (next: { projectIds: string[]; note: string }) => void;
  placeholder?: string;
  dataCell?: string;
  onCellFocus?: () => void;
  onCellKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void;
  className?: string;
}

export function ProjectUsagePicker({
  mode,
  variant = 'inline',
  language,
  projects,
  estimates = [],
  ingredient,
  selectedProjectIds,
  note,
  onChange,
  placeholder,
  dataCell,
  onCellFocus,
  onCellKeyDown,
  className = '',
}: ProjectUsagePickerProps) {
  const [open, setOpen] = useState(false);
  const [popoverCoords, setPopoverCoords] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const noteInputRef = useRef<HTMLInputElement>(null);

  const summary = useMemo(() => {
    if (ingredient) {
      return getIngredientProjectUsageSummary(
        {
          ...ingredient,
          ...(mode === 'planned'
            ? { plannedProjectIds: selectedProjectIds, plannedProjectNote: note }
            : { usedInProjectIds: selectedProjectIds, usedInProjectNote: note }),
        },
        projects,
        estimates,
        mode
      );
    }
    const selectedSet = new Set(selectedProjectIds);
    const selectedProjects = projects.filter((p) => selectedSet.has(p.id));
    const parts = selectedProjects.map((p) => (p.code ? `${p.code} · ${p.title}` : p.title));
    if (note.trim()) parts.push(note.trim());
    return {
      autoProjects: [] as PerfumeProject[],
      selectedProjects,
      allProjects: selectedProjects,
      customNote: note.trim(),
      displayText: parts.join(', '),
    };
  }, [ingredient, projects, estimates, mode, selectedProjectIds, note]);

  const autoProjectIdSet = useMemo(
    () => new Set(summary.autoProjects.map((p) => p.id)),
    [summary.autoProjects]
  );

  const selectedIdSet = useMemo(() => new Set(selectedProjectIds), [selectedProjectIds]);

  const defaultPlaceholder =
    placeholder ||
    (mode === 'planned'
      ? tr(language, {
          ru: 'Указать проект…',
          en: 'Select project…',
          it: 'Seleziona progetto…',
          es: 'Elegir proyecto…',
          de: 'Projekt wählen…',
        })
      : tr(language, {
          ru: 'Где использовался…',
          en: 'Used in project…',
          it: 'Usato nel progetto…',
          es: 'Usado en proyecto…',
          de: 'Verwendet in…',
        }));

  const notePlaceholder =
    mode === 'planned'
      ? tr(language, {
          ru: 'Название будущего проекта или заметка…',
          en: 'Planned project name or note…',
          it: 'Nome progetto previsto o nota…',
          es: 'Nombre del proyecto o nota…',
          de: 'Geplantes Projekt oder Notiz…',
        })
      : tr(language, {
          ru: 'Другой проект или пробник (вручную)…',
          en: 'Other project or trial (manual)…',
          it: 'Altro progetto o prova…',
          es: 'Otro proyecto o prueba…',
          de: 'Anderes Projekt oder Test…',
        });

  useLayoutEffect(() => {
    if (!open || variant === 'form') return;
    const updatePosition = () => {
      const btn = triggerRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const popWidth = Math.max(290, Math.min(340, rect.width + 110));
      const popHeight = 290;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openAbove = spaceBelow < popHeight && rect.top > spaceBelow;
      const top = openAbove
        ? Math.max(8, rect.top - popHeight - 4)
        : Math.min(window.innerHeight - popHeight - 8, rect.bottom + 4);
      const left = Math.max(
        8,
        Math.min(rect.left, window.innerWidth - popWidth - 8)
      );
      setPopoverCoords({ top, left, width: popWidth });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, variant]);

  useEffect(() => {
    if (!open || variant === 'form') return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    const raf = window.requestAnimationFrame(() => {
      noteInputRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open, variant]);

  const toggleProject = (projectId: string) => {
    const nextIds = selectedIdSet.has(projectId)
      ? selectedProjectIds.filter((id) => id !== projectId)
      : [...selectedProjectIds, projectId];
    onChange({ projectIds: nextIds, note });
  };

  if (variant === 'form') {
    return (
      <div className={`space-y-2 ${className}`}>
        <input
          type="text"
          value={note}
          onChange={(e) => onChange({ projectIds: selectedProjectIds, note: e.target.value })}
          placeholder={notePlaceholder}
          className="w-full rounded-lg border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] placeholder:text-[#8B8D87] focus:border-[var(--theme-accent)] focus:outline-none"
        />
        {projects.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {projects.map((p) => {
              const isAuto = autoProjectIdSet.has(p.id);
              const isSelected = selectedIdSet.has(p.id) || isAuto;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isAuto}
                  onClick={() => toggleProject(p.id)}
                  title={
                    isAuto
                      ? tr(language, {
                          ru: 'Добавлено автоматически из формулы проекта',
                          en: 'Detected automatically from project formula',
                          it: 'Rilevato automaticamente dalla formula',
                          es: 'Detectado automáticamente en la fórmula',
                          de: 'Automatisch aus Formel erkannt',
                        })
                      : `${p.code} — ${p.title}`
                  }
                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] transition-colors ${
                    isAuto
                      ? 'border-[#C8D7EC] bg-[#EFF6FF] text-[#185ABD] font-medium cursor-default'
                      : isSelected
                        ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                        : 'border-[#D2D0CE] bg-white text-[#575955] hover:bg-[#FAF9F8]'
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3 shrink-0" />}
                  <span className="truncate max-w-[170px]">
                    {p.code ? `${p.code} · ${p.title}` : p.title}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const popoverPanel =
    open && popoverCoords ? (
      <div
        ref={popoverRef}
        style={{
          position: 'fixed',
          top: `${popoverCoords.top}px`,
          left: `${popoverCoords.left}px`,
          width: `${popoverCoords.width}px`,
          zIndex: 80,
        }}
        onClick={(e) => e.stopPropagation()}
        className="rounded-lg border border-[#D2D0CE] bg-white shadow-xl overflow-hidden text-xs"
      >
        <div className="flex items-center justify-between border-b border-[#E1DFDD] bg-[#FAF9F8] px-3 py-2">
          <div className="flex items-center gap-1.5 font-semibold text-[#181917]">
            <FolderKanban className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
            <span>
              {mode === 'planned'
                ? tr(language, {
                    ru: 'Хочу использовать в проекте',
                    en: 'Planned for project',
                    it: 'Previsto per progetto',
                    es: 'Para proyecto',
                    de: 'Geplant für Projekt',
                  })
                : tr(language, {
                    ru: 'Использовался в проекте',
                    en: 'Used in project',
                    it: 'Usato nel progetto',
                    es: 'Usado en proyecto',
                    de: 'Verwendet in Projekt',
                  })}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded p-0.5 text-[#605E5C] hover:bg-[#EDEBE9]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="p-2.5 space-y-2.5">
          <div>
            <label className="block text-[11px] font-medium text-[#605E5C] mb-1">
              {tr(language, {
                ru: 'Свой вариант / заметка',
                en: 'Custom project / note',
                it: 'Nota / progetto personalizzato',
                es: 'Proyecto / nota manual',
                de: 'Eigenes Projekt / Notiz',
              })}
            </label>
            <input
              ref={noteInputRef}
              type="text"
              value={note}
              onChange={(e) => onChange({ projectIds: selectedProjectIds, note: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  setOpen(false);
                  triggerRef.current?.focus();
                }
              }}
              placeholder={notePlaceholder}
              className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] placeholder:text-[#8B8D87] focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </div>

          {projects.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] font-medium text-[#605E5C]">
                {tr(language, {
                  ru: 'Проекты мастерской',
                  en: 'Studio projects',
                  it: 'Progetti studio',
                  es: 'Proyectos del taller',
                  de: 'Atelier-Projekte',
                })}
              </div>
              <div className="max-h-40 overflow-y-auto rounded border border-[#E1DFDD] divide-y divide-[#F3F2F1]">
                {projects.map((p) => {
                  const isAuto = autoProjectIdSet.has(p.id);
                  const isManual = selectedIdSet.has(p.id);
                  const checked = isAuto || isManual;
                  return (
                    <label
                      key={p.id}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 select-none ${
                        isAuto
                          ? 'bg-[#FAF9F8] text-[#181917] cursor-default'
                          : 'hover:bg-[#FAF9F8] text-[#181917] cursor-pointer'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={isAuto}
                          onChange={() => {
                            if (!isAuto) toggleProject(p.id);
                          }}
                          className="rounded border-[#D2D0CE] accent-[var(--theme-accent)] shrink-0"
                        />
                        <span className="truncate font-medium">
                          {p.code ? `${p.code} · ${p.title}` : p.title}
                        </span>
                      </span>
                      {isAuto && (
                        <span className="text-[10px] font-medium text-[#185ABD] shrink-0">
                          {tr(language, {
                            ru: 'в формуле',
                            en: 'in formula',
                            it: 'in formula',
                            es: 'en fórmula',
                            de: 'in Formel',
                          })}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-0.5">
            {(selectedProjectIds.length > 0 || note.trim().length > 0) ? (
              <button
                type="button"
                onClick={() => onChange({ projectIds: [], note: '' })}
                className="text-[11px] font-medium text-[#605E5C] hover:text-[#B91C1C]"
              >
                {tr(language, {
                  ru: 'Очистить',
                  en: 'Clear',
                  it: 'Pulisci',
                  es: 'Limpiar',
                  de: 'Leeren',
                })}
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded bg-[var(--theme-accent)] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[var(--theme-accent-hover)]"
            >
              {tr(language, {
                ru: 'Готово',
                en: 'Done',
                it: 'Fatto',
                es: 'Listo',
                de: 'Fertig',
              })}
            </button>
          </div>
        </div>
      </div>
    ) : null;

  if (variant === 'cell') {
    return (
      <>
        <button
          ref={triggerRef}
          type="button"
          data-cell={dataCell}
          onFocus={onCellFocus}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'F2') {
              e.preventDefault();
              setOpen((v) => !v);
              return;
            }
            onCellKeyDown?.(e);
          }}
          onClick={() => {
            onCellFocus?.();
            setOpen((v) => !v);
          }}
          title={summary.displayText || defaultPlaceholder}
          className={`flex w-full min-w-0 items-center justify-between gap-1 bg-transparent px-[0.5em] py-[0.42em] text-left text-[0.95em] focus:outline-none ${className}`}
        >
          <span
            className={`truncate ${
              summary.displayText ? 'text-[#181917] font-medium' : 'text-[#8B8D87]'
            }`}
          >
            {summary.displayText || defaultPlaceholder}
          </span>
          <ChevronDown className="h-[0.88em] w-[0.88em] shrink-0 text-[#8A8886] opacity-70" />
        </button>
        {popoverPanel}
      </>
    );
  }

  return (
    <div className={`inline-flex items-center min-w-0 max-w-full ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={summary.displayText || defaultPlaceholder}
        className={`group inline-flex items-center gap-1.5 rounded border px-2 py-1 text-left text-xs transition-colors max-w-full ${
          summary.displayText
            ? 'border-[#D2D0CE] bg-white text-[#181917] hover:bg-[#FAF9F8]'
            : 'border-dashed border-[#D2D0CE] bg-[#FAF9F8] text-[#605E5C] hover:bg-white hover:text-[#181917]'
        }`}
      >
        <FolderKanban className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
        <span className="truncate max-w-[240px] font-medium">
          {summary.displayText || defaultPlaceholder}
        </span>
        <ChevronDown className="h-3 w-3 shrink-0 text-[#8A8886]" />
      </button>
      {popoverPanel}
    </div>
  );
}
