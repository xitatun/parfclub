import { ChevronDown, ChevronUp, Filter, Plus, RotateCcw, Search, Tag, X } from 'lucide-react';
import { useState } from 'react';
import {
  getIngredientOriginLabel,
  getIngredientStatusLabel,
  getNoteTierLabel,
  getOlfactoryFamilyLabel,
  getSillageLabel,
  OLFACTORY_FAMILIES,
  STARTER_INGREDIENT_TAGS,
} from '../data/constants';
import { tr } from '../data/i18n';
import { UnifiedSelect } from './UnifiedSelect';
import type {
  AppLanguage,
  IngredientFilters,
  IngredientOrigin,
  IngredientSortBy,
  IngredientStatus,
  NoteTier,
  OlfactoryFamilyKey,
  SillageLevel,
} from '../types/perfume';

interface IngredientsFilterPaneProps {
  open: boolean;
  onClose: () => void;
  onToggle?: () => void;
  variant?: 'docked' | 'sticky' | 'inline';
  placement?: 'top' | 'bottom';
  hideClosedHandle?: boolean;
  embedded?: boolean;
  filters: IngredientFilters;
  onChangeFilters: (patch: Partial<IngredientFilters>) => void;
  onResetFilters: () => void;
  activeFiltersCount: number;
  totalCount: number;
  filteredCount: number;
  statusCounts: {
    all: number;
    in_stock: number;
    wishlist: number;
    ordered: number;
  };
  uniqueSuppliers: string[];
  availableTags?: string[];
  tagCounts?: Record<string, number>;
  onCreateTag?: (tag: string) => void;
  onDeleteTag?: (tag: string) => void;
  criticalStockGrams?: number;
  language?: AppLanguage;
  onManageSuppliers?: () => void;
}

const STATUS_KEYS: ('all' | IngredientStatus)[] = ['all', 'in_stock', 'ordered'];

export function IngredientsFilterPane({
  open,
  onClose,
  onToggle,
  variant = 'inline',
  placement = 'top',
  hideClosedHandle = false,
  embedded = false,
  filters,
  onChangeFilters,
  onResetFilters,
  activeFiltersCount,
  totalCount,
  filteredCount,
  statusCounts,
  uniqueSuppliers,
  availableTags = [],
  tagCounts = {},
  onCreateTag,
  onDeleteTag,
  language = 'ru',
  onManageSuppliers,
}: IngredientsFilterPaneProps) {
  const [newTagInput, setNewTagInput] = useState('');
  const [manageTagsMode, setManageTagsMode] = useState(false);
  const selectedTags = filters.tags || [];
  const selectedLower = new Set(selectedTags.map((t) => t.toLowerCase()));
  const matchMode = filters.tagMatchMode || 'any';
  const existingTagLower = new Set(availableTags.map((t) => t.toLowerCase()));
  const unusedStarterTags = STARTER_INGREDIENT_TAGS[language].filter(
    (preset) => !existingTagLower.has(preset.toLowerCase())
  );

  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    } else if (open) {
      onClose();
    }
  };

  const handleToggleTag = (tag: string) => {
    const low = tag.toLowerCase();
    const exists = selectedTags.some((t) => t.toLowerCase() === low);
    const nextTags = exists
      ? selectedTags.filter((t) => t.toLowerCase() !== low)
      : [...selectedTags, tag];
    onChangeFilters({ tags: nextTags });
  };

  const handleCreatePaneTag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTagInput.trim().replace(/^#+/, '');
    if (!clean) return;
    onCreateTag?.(clean);
    setNewTagInput('');
  };

  const isTopPlacement = placement === 'top';

  if (isTopPlacement && hideClosedHandle && !open) {
    return null;
  }

  const wrapperClass = isTopPlacement
    ? 'print:hidden w-full'
    : variant === 'sticky'
      ? 'print:hidden sticky bottom-0 z-30 mt-4'
      : 'print:hidden shrink-0 z-30 border-t border-[#D2D0CE] bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.06)]';

  const innerSurfaceClass =
    isTopPlacement && embedded
      ? 'border-b border-[#D2D0CE] bg-[#FAF9F8]'
      : isTopPlacement
        ? 'rounded-xl border border-[#E4E4E0] bg-white overflow-hidden'
        : variant === 'sticky'
          ? 'rounded-t-xl border border-[#D2D0CE] bg-white shadow-[0_-6px_24px_rgba(0,0,0,0.08)] overflow-hidden'
          : 'bg-white overflow-hidden';

  const ChevronIcon = isTopPlacement
    ? open
      ? ChevronUp
      : ChevronDown
    : open
      ? ChevronDown
      : ChevronUp;

  const toggleLabel = open
    ? tr(language, {
        ru: 'Свернуть фильтры',
        en: 'Collapse filters',
        it: 'Comprimi filtri',
        es: 'Contraer filtros',
        de: 'Filter einklappen',
      })
    : tr(language, {
        ru: 'Открыть фильтры',
        en: 'Open filters',
        it: 'Apri filtri',
        es: 'Abrir filtros',
        de: 'Filter öffnen',
      });

  return (
    <div className={wrapperClass}>
      <div className={innerSurfaceClass}>
        {/* Top / Bottom Filter Handle Bar (hidden when embedded & controlled by Excel Ribbon) */}
        {!(isTopPlacement && embedded) && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2 ${
              open ? 'border-b border-[#EDEBE9] bg-[#FAF9F8]' : 'bg-[#FAF9F8] hover:bg-[#F3F2F1]'
            } transition-colors`}
          >
          <button
            type="button"
            onClick={handleToggle}
            aria-expanded={open}
            title={toggleLabel}
            className="flex flex-1 min-w-0 items-center gap-2.5 text-left focus:outline-none"
          >
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#D2D0CE] bg-white text-[var(--theme-accent)] shadow-xs">
              <ChevronIcon className="h-4 w-4" />
            </span>
            <Filter className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
            <span className="text-xs font-semibold text-[#181917] whitespace-nowrap">
              {tr(language, {
                ru: 'Фильтры сырья',
                en: 'Material Filters',
                it: 'Filtri materie prime',
                es: 'Filtros de materias primas',
                de: 'Rohstofffilter',
              })}
            </span>
            {activeFiltersCount > 0 && (
              <span className="font-mono text-xs font-semibold text-[var(--theme-accent)] tabular-nums whitespace-nowrap">
                ({activeFiltersCount})
              </span>
            )}
            <span className="text-[#C8C6C4]" aria-hidden="true">
              ·
            </span>
            <span className="text-[11px] text-[#605E5C] tabular-nums truncate">
              {tr(language, {
                ru: 'Показано',
                en: 'Showing',
                it: 'Mostrati',
                es: 'Mostrando',
                de: 'Angezeigt',
              })}{' '}
              <strong className="text-[#181917]">{filteredCount}</strong>{' '}
              {tr(language, { ru: 'из', en: 'of', it: 'su', es: 'de', de: 'von' })} {totalCount}
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {(activeFiltersCount > 0 || filters.sortBy !== 'default') && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 rounded-md border border-[#E1DFDD] bg-white px-2.5 py-1 text-[11px] font-medium text-[var(--theme-accent)] hover:bg-[#F3F2F1] whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                <span>
                  {tr(language, {
                    ru: 'Сбросить',
                    en: 'Reset',
                    it: 'Ripristina',
                    es: 'Restablecer',
                    de: 'Zurücksetzen',
                  })}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleToggle}
              aria-label={toggleLabel}
              title={toggleLabel}
              className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1] whitespace-nowrap"
            >
              <span>
                {open
                  ? tr(language, {
                      ru: 'Свернуть',
                      en: 'Hide',
                      it: 'Nascondi',
                      es: 'Ocultar',
                      de: 'Einklappen',
                    })
                  : tr(language, {
                      ru: 'Открыть',
                      en: 'Open',
                      it: 'Apri',
                      es: 'Abrir',
                      de: 'Öffnen',
                    })}
              </span>
              <ChevronIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        )}

        {/* Expanded Filter Body (opens downward when placed on top) */}
        {open && (
          <div
            className={`${isTopPlacement ? '' : 'max-h-[48vh] overflow-y-auto'} ${
              isTopPlacement && embedded
                ? 'px-3 py-2.5 space-y-2.5 bg-[#FAF9F8]'
                : 'px-4 py-3.5 space-y-3.5 bg-white'
            } text-[#323130]`}
          >
            {/* Row 1: Status Segmented Strip + Quick Search + Quick Checkboxes */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2.5 ${
                isTopPlacement && embedded ? 'pb-2' : 'pb-3'
              } border-b border-[#EDEBE9]`}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {STATUS_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChangeFilters({ status: key })}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors whitespace-nowrap ${
                      filters.status === key
                        ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                        : 'border-[#E4E4E0] bg-white text-[#323130] hover:bg-[#F3F2F1]'
                    }`}
                  >
                    <span>
                      {key === 'all'
                        ? tr(language, {
                            ru: 'Все позиции',
                            en: 'All items',
                            it: 'Tutte le voci',
                            es: 'Todos los artículos',
                            de: 'Alle Positionen',
                          })
                        : getIngredientStatusLabel(key, language)}
                    </span>
                    <span className="font-mono text-[11px] opacity-75 tabular-nums">
                      {statusCounts[key]}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-1.5 text-xs text-[#323130] cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={filters.ifraOnly}
                    onChange={(e) => onChangeFilters({ ifraOnly: e.target.checked })}
                    className="rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
                  />
                  <span>
                    {tr(language, {
                      ru: 'Только с лимитом IFRA',
                      en: 'With IFRA limit only',
                      it: 'Solo con limite IFRA',
                      es: 'Solo con límite IFRA',
                      de: 'Nur mit IFRA-Limit',
                    })}
                  </span>
                </label>

                <label className="inline-flex items-center gap-1.5 text-xs text-[#B45309] font-medium cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={filters.lowStockOnly}
                    onChange={(e) =>
                      onChangeFilters({
                        lowStockOnly: e.target.checked,
                        outOfStockOnly: e.target.checked ? false : filters.outOfStockOnly,
                        status: e.target.checked ? 'in_stock' : filters.status,
                      })
                    }
                    className="rounded border-[#D2D0CE] accent-[#B45309]"
                  />
                  <span>
                    {tr(language, {
                      ru: 'Заканчивается',
                      en: 'Running low',
                      it: 'In esaurimento',
                      es: 'Agotándose',
                      de: 'Wird knapp',
                    })}
                  </span>
                </label>

                <label className="inline-flex items-center gap-1.5 text-xs text-[#B91C1C] font-medium cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={Boolean(filters.outOfStockOnly)}
                    onChange={(e) =>
                      onChangeFilters({
                        outOfStockOnly: e.target.checked,
                        lowStockOnly: e.target.checked ? false : filters.lowStockOnly,
                        status: e.target.checked ? 'in_stock' : filters.status,
                      })
                    }
                    className="rounded border-[#D2D0CE] accent-[#B91C1C]"
                  />
                  <span>
                    {tr(language, {
                      ru: 'Закончилось (0)',
                      en: 'Out of stock (0)',
                      it: 'Esaurito (0)',
                      es: 'Agotado (0)',
                      de: 'Leer (0)',
                    })}
                  </span>
                </label>

                <div className="relative w-52">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#605E5C]" />
                  <input
                    type="text"
                    value={filters.searchQuery}
                    onChange={(e) => onChangeFilters({ searchQuery: e.target.value })}
                    placeholder={tr(language, {
                      ru: 'Название, CAS, полка...',
                      en: 'Name, CAS, shelf...',
                      it: 'Nome, CAS, scaffale...',
                      es: 'Nombre, CAS, estante...',
                      de: 'Name, CAS, Regal...',
                    })}
                    className="w-full rounded border border-[#D2D0CE] bg-[#FAF9F8] py-1.5 pl-8 pr-7 text-xs text-[#252423] placeholder:text-[#797775] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
                  />
                  {filters.searchQuery && (
                    <button
                      type="button"
                      onClick={() => onChangeFilters({ searchQuery: '' })}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#797775] hover:bg-[#EDEBE9] hover:text-[#252423] transition-colors"
                      aria-label={tr(language, {
                        ru: 'Очистить поиск',
                        en: 'Clear search',
                        it: 'Cancella ricerca',
                        es: 'Limpiar búsqueda',
                        de: 'Suche leeren',
                      })}
                      title={tr(language, {
                        ru: 'Очистить поиск',
                        en: 'Clear search',
                        it: 'Cancella ricerca',
                        es: 'Limpiar búsqueda',
                        de: 'Suche leeren',
                      })}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Row 2: Compact Multi-Column Select Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#605E5C] mb-1">
                  {tr(language, {
                    ru: 'Категория аромата',
                    en: 'Olfactory family',
                    it: 'Famiglia olfattiva',
                    es: 'Familia olfativa',
                    de: 'Duftfamilie',
                  })}
                </label>
                <UnifiedSelect
                  value={filters.family}
                  onChange={(e) =>
                    onChangeFilters({ family: e.target.value as 'all' | OlfactoryFamilyKey })
                  }
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#252423] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  <option value="all">
                    {tr(language, {
                      ru: 'Все категории',
                      en: 'All families',
                      it: 'Tutte le famiglie',
                      es: 'Todas las familias',
                      de: 'Alle Familien',
                    })}
                  </option>
                  {OLFACTORY_FAMILIES.map((f) => (
                    <option key={f.key} value={f.key}>
                      {getOlfactoryFamilyLabel(f.key, language)}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#605E5C] mb-1">
                  {tr(language, {
                    ru: 'Уровень пирамиды',
                    en: 'Pyramid tier',
                    it: 'Livello piramide',
                    es: 'Nivel de pirámide',
                    de: 'Pyramidenebene',
                  })}
                </label>
                <UnifiedSelect
                  value={filters.tier}
                  onChange={(e) => onChangeFilters({ tier: e.target.value as 'all' | NoteTier })}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#252423] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  <option value="all">
                    {tr(language, {
                      ru: 'Любой уровень',
                      en: 'Any tier',
                      it: 'Qualsiasi livello',
                      es: 'Cualquier nivel',
                      de: 'Jede Ebene',
                    })}
                  </option>
                  {(['top', 'heart', 'base', 'solvent'] as NoteTier[]).map((t) => (
                    <option key={t} value={t}>
                      {getNoteTierLabel(t, language)}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#605E5C] mb-1">
                  {tr(language, {
                    ru: 'Происхождение',
                    en: 'Origin',
                    it: 'Origine',
                    es: 'Origen',
                    de: 'Herkunft',
                  })}
                </label>
                <UnifiedSelect
                  value={filters.origin}
                  onChange={(e) =>
                    onChangeFilters({ origin: e.target.value as 'all' | IngredientOrigin })
                  }
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#252423] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  <option value="all">
                    {tr(language, {
                      ru: 'Любое сырьё',
                      en: 'Any origin',
                      it: 'Qualsiasi origine',
                      es: 'Cualquier origen',
                      de: 'Jede Herkunft',
                    })}
                  </option>
                  {(['natural', 'synthetic', 'base', 'solvent', 'fragrance_oil'] as IngredientOrigin[]).map((o) => (
                    <option key={o} value={o}>
                      {getIngredientOriginLabel(o, language)}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#605E5C] mb-1">
                  {tr(language, {
                    ru: 'Шлейф',
                    en: 'Sillage',
                    it: 'Scia',
                    es: 'Estela',
                    de: 'Sillage',
                  })}
                </label>
                <UnifiedSelect
                  value={filters.sillage}
                  onChange={(e) =>
                    onChangeFilters({ sillage: e.target.value as 'all' | SillageLevel })
                  }
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#252423] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  <option value="all">
                    {tr(language, {
                      ru: 'Любой шлейф',
                      en: 'Any sillage',
                      it: 'Qualsiasi scia',
                      es: 'Cualquier estela',
                      de: 'Jede Sillage',
                    })}
                  </option>
                  {(['intimate', 'moderate', 'strong'] as SillageLevel[]).map((s) => (
                    <option key={s} value={s}>
                      {getSillageLabel(s, language).split(' (')[0]}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-[11px] font-semibold text-[#605E5C] truncate">
                    {tr(language, {
                      ru: 'Магазин',
                      en: 'Store',
                      it: 'Negozio',
                      es: 'Tienda',
                      de: 'Shop',
                    })}
                  </label>
                  {onManageSuppliers && (
                    <button
                      type="button"
                      onClick={onManageSuppliers}
                      className="text-[11px] font-medium text-[var(--theme-accent)] hover:underline shrink-0"
                    >
                      {tr(language, {
                        ru: 'Управлять',
                        en: 'Manage',
                        it: 'Gestisci',
                        es: 'Gestionar',
                        de: 'Verwalten',
                      })}
                    </button>
                  )}
                </div>
                <UnifiedSelect
                  value={filters.supplier}
                  onChange={(e) => onChangeFilters({ supplier: e.target.value })}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#252423] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  <option value="all">
                    {tr(language, {
                      ru: 'Все магазины',
                      en: 'All stores',
                      it: 'Tutti i negozi',
                      es: 'Todas las tiendas',
                      de: 'Alle Shops',
                    })}
                  </option>
                  {uniqueSuppliers.map((sup) => (
                    <option key={sup} value={sup}>
                      {sup}
                    </option>
                  ))}
                </UnifiedSelect>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#605E5C] mb-1">
                  {tr(language, {
                    ru: 'Ссылка на товар',
                    en: 'Product link',
                    it: 'Link prodotto',
                    es: 'Enlace del producto',
                    de: 'Produktlink',
                  })}
                </label>
                <UnifiedSelect
                  value={filters.url}
                  onChange={(e) =>
                    onChangeFilters({ url: e.target.value as 'all' | 'with_url' | 'without_url' })
                  }
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#252423] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  <option value="all">
                    {tr(language, {
                      ru: 'Любые позиции',
                      en: 'Any items',
                      it: 'Tutte le voci',
                      es: 'Cualquier artículo',
                      de: 'Alle Positionen',
                    })}
                  </option>
                  <option value="with_url">
                    {tr(language, {
                      ru: 'Только со ссылкой',
                      en: 'With link only',
                      it: 'Solo con link',
                      es: 'Solo con enlace',
                      de: 'Nur mit Link',
                    })}
                  </option>
                  <option value="without_url">
                    {tr(language, {
                      ru: 'Без ссылки',
                      en: 'Without link',
                      it: 'Senza link',
                      es: 'Sin enlace',
                      de: 'Ohne Link',
                    })}
                  </option>
                </UnifiedSelect>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#605E5C] mb-1">
                  {tr(language, {
                    ru: 'Сортировка',
                    en: 'Sort',
                    it: 'Ordina',
                    es: 'Ordenar',
                    de: 'Sortieren',
                  })}
                </label>
                <UnifiedSelect
                  value={filters.sortBy}
                  onChange={(e) => onChangeFilters({ sortBy: e.target.value as IngredientSortBy })}
                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#252423] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  <option value="default">
                    {tr(language, {
                      ru: 'По умолчанию',
                      en: 'Default',
                      it: 'Predefinito',
                      es: 'Predeterminado',
                      de: 'Standard',
                    })}
                  </option>
                  <option value="name_asc">
                    {tr(language, {
                      ru: 'По названию (А–Я)',
                      en: 'Name (A–Z)',
                      it: 'Nome (A–Z)',
                      es: 'Nombre (A–Z)',
                      de: 'Name (A–Z)',
                    })}
                  </option>
                  <option value="unit_price_asc">
                    {tr(language, {
                      ru: 'Сначала дешевле (за ед.)',
                      en: 'Lowest unit price',
                      it: 'Prezzo unitario crescente',
                      es: 'Menor precio por unidad',
                      de: 'Günstigste pro Einheit',
                    })}
                  </option>
                  <option value="unit_price_desc">
                    {tr(language, {
                      ru: 'Сначала дороже (за ед.)',
                      en: 'Highest unit price',
                      it: 'Prezzo unitario decrescente',
                      es: 'Mayor precio por unidad',
                      de: 'Teuerste pro Einheit',
                    })}
                  </option>
                  <option value="total_price_desc">
                    {tr(language, {
                      ru: 'Дорогие упаковки сверху',
                      en: 'Most expensive packs first',
                      it: 'Confezioni più costose prima',
                      es: 'Envases más caros primero',
                      de: 'Teuerste Gebinde zuerst',
                    })}
                  </option>
                </UnifiedSelect>
              </div>
            </div>

            {/* Row 3: Custom Categories & Tags Horizontal Strip */}
            {(availableTags.length > 0 || onCreateTag) && (
              <div className="flex flex-col gap-2 pt-2.5 border-t border-[#EDEBE9]">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#605E5C] mr-1">
                      <Tag className="h-3 w-3 text-[var(--theme-accent)]" />
                      <span>
                        {tr(language, {
                          ru: 'Категории и теги:',
                          en: 'Categories & Tags:',
                          it: 'Categorie e tag:',
                          es: 'Categorías y etiquetas:',
                          de: 'Kategorien & Tags:',
                        })}
                      </span>
                    </span>

                    <button
                      type="button"
                      onClick={() => onChangeFilters({ tags: [] })}
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs transition-colors whitespace-nowrap ${
                        selectedTags.length === 0
                          ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                          : 'border-[#E4E4E0] bg-white text-[#575955] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      {tr(language, { ru: 'Все', en: 'All', it: 'Tutti', es: 'Todas', de: 'Alle' })}
                    </button>

                    {availableTags.map((tag) => {
                      const isSelected = selectedLower.has(tag.toLowerCase());
                      const count = tagCounts[tag.toLowerCase()] || 0;
                      return (
                        <div key={tag} className="inline-flex items-center">
                          <button
                            type="button"
                            onClick={() => handleToggleTag(tag)}
                            className={`inline-flex items-center gap-1 border px-2 py-0.5 text-xs transition-colors whitespace-nowrap ${
                              manageTagsMode && onDeleteTag ? 'rounded-l-md border-r-0' : 'rounded-md'
                            } ${
                              isSelected
                                ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                                : 'border-[#E4E4E0] bg-white text-[#323130] hover:bg-[#F3F2F1]'
                            }`}
                          >
                            <span>#{tag}</span>
                            <span className="font-mono text-[10.5px] opacity-70 tabular-nums">
                              {count}
                            </span>
                          </button>
                          {manageTagsMode && onDeleteTag && (
                            <button
                              type="button"
                              onClick={() => onDeleteTag(tag)}
                              className="inline-flex items-center justify-center rounded-r-md border border-[#E4E4E0] bg-white px-1 py-0.5 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                              aria-label={`Delete ${tag}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}

                    {selectedTags.length >= 2 && (
                      <div className="inline-flex rounded bg-[#EEEEEC] p-0.5 ml-1">
                        <button
                          type="button"
                          onClick={() => onChangeFilters({ tagMatchMode: 'any' })}
                          className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                            matchMode === 'any'
                              ? 'bg-white text-[#181917] shadow-xs'
                              : 'text-[#605E5C]'
                          }`}
                        >
                          {tr(language, {
                            ru: 'Любой',
                            en: 'Any',
                            it: 'Almeno 1',
                            es: 'Cualquiera',
                            de: 'Mind. 1',
                          })}
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeFilters({ tagMatchMode: 'all' })}
                          className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                            matchMode === 'all'
                              ? 'bg-white text-[#181917] shadow-xs'
                              : 'text-[#605E5C]'
                          }`}
                        >
                          {tr(language, {
                            ru: 'Все',
                            en: 'All',
                            it: 'Tutti',
                            es: 'Todas',
                            de: 'Alle',
                          })}
                        </button>
                      </div>
                    )}

                    {availableTags.length > 0 && onDeleteTag && (
                      <button
                        type="button"
                        onClick={() => setManageTagsMode((v) => !v)}
                        className={`text-[11px] font-medium hover:underline ml-1 ${
                          manageTagsMode ? 'text-[#B91C1C]' : 'text-[#605E5C]'
                        }`}
                      >
                        {manageTagsMode
                          ? tr(language, { ru: 'Готово', en: 'Done', it: 'Fatto', es: 'Listo', de: 'Fertig' })
                          : tr(language, { ru: 'Удалить', en: 'Manage', it: 'Gestisci', es: 'Gestionar', de: 'Verwalten' })}
                      </button>
                    )}
                  </div>

                  {onCreateTag && (
                    <form onSubmit={handleCreatePaneTag} className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="text"
                        value={newTagInput}
                        onChange={(e) => setNewTagInput(e.target.value)}
                        placeholder={tr(language, {
                          ru: 'Новый тег...',
                          en: 'New tag...',
                          it: 'Nuovo tag...',
                          es: 'Nueva etiqueta...',
                          de: 'Neues Tag...',
                        })}
                        className="w-36 rounded border border-[#D2D0CE] bg-[#FAF9F8] px-2 py-1 text-xs text-[#252423] placeholder:text-[#797775] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!newTagInput.trim()}
                        className="inline-flex items-center justify-center rounded border border-[#D2D0CE] bg-white p-1.5 text-[#323130] hover:bg-[#F3F2F1] disabled:opacity-40"
                        aria-label={tr(language, {
                          ru: 'Создать тег',
                          en: 'Create tag',
                          it: 'Crea tag',
                          es: 'Crear etiqueta',
                          de: 'Tag erstellen',
                        })}
                      >
                        <Plus className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                      </button>
                    </form>
                  )}
                </div>

                {unusedStarterTags.length > 0 && onCreateTag && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#797775]">
                      {tr(language, {
                        ru: 'Быстрые идеи:',
                        en: 'Quick ideas:',
                        it: 'Idee rapide:',
                        es: 'Ideas rápidas:',
                        de: 'Schnellideen:',
                      })}
                    </span>
                    {unusedStarterTags.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onCreateTag(preset)}
                        className="inline-flex items-center gap-1 rounded border border-dashed border-[#D2D0CE] bg-transparent px-2 py-0.5 text-[11px] text-[#605E5C] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] whitespace-nowrap"
                      >
                        <Plus className="h-3 w-3" />
                        <span>{preset}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
