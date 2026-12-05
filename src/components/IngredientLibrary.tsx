import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  Clock,
  ExternalLink,
  FlaskConical,
  Lightbulb,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  getIngredientOriginLabel,
  getNoteTierShort,
  getOlfactoryFamilyLabel,
  INGREDIENT_ORIGIN_LABELS,
  NOTE_TIER_LABELS,
  OLFACTORY_FAMILIES,
} from '../data/constants';
import { NoteTierBadge } from './NoteTierBadge';
import { tr } from '../data/i18n';
import { resolveIfraStandard } from '../data/ifraStandards';
import {
  findProjectFormulasForLibraryItem,
  findTopFormulasForLibraryItem,
  getFormulaSourceLabel,
} from '../data/starterFormulasData';
import type {
  AppLanguage,
  Ingredient,
  IngredientOrigin,
  LibraryIngredient,
  LibraryNote,
  NoteTier,
  OlfactoryFamilyKey,
  PerfumeProject,
} from '../types/perfume';
import { formatPercent } from '../utils/calculations';
import {
  buildRfShopSearchUrl,
  pickBestRfShopMatch,
  searchRfShopProducts,
  toSafeHttpUrl,
  type RfShopProductMatch,
} from '../utils/shopLinks';
import { generateId, todayIsoDate } from '../utils/storage';
import { UnifiedSelect } from './UnifiedSelect';

interface IngredientLibraryProps {
  library: LibraryIngredient[];
  studioIngredients: Ingredient[];
  projects?: PerfumeProject[];
  selectedProjectId?: string | null;
  language: AppLanguage;
  onAddLibraryItem: (item: LibraryIngredient) => void;
  onUpdateLibraryItem: (item: LibraryIngredient) => void;
  onDeleteLibraryItem: (id: string) => void;
  onAddToStudioWishlist: (item: LibraryIngredient) => void;
  onAddToProjectFormula?: (
    item: LibraryIngredient,
    projectId: string,
    weightGrams: number
  ) => void;
  onOpenStarterFormula?: (formulaId: string) => void;
  onOpenProjectFormula?: (projectId: string) => void;
  initialSelectedItemId?: string | null;
}

type LibrarySortBy = 'updated' | 'name_asc' | 'scent_desc' | 'ideas_desc';
type LibraryRatingFilter = 'all' | 'scent_8' | 'ideas_8';

const BLOTTER_PRESETS: Record<AppLanguage, string[]> = {
  ru: ['1–2 часа', '6–8 часов', '24 часа', '48+ часов', '5–7 дней'],
  en: ['1–2 hours', '6–8 hours', '24 hours', '48+ hours', '5–7 days'],
  it: ['1–2 ore', '6–8 ore', '24 ore', '48+ ore', '5–7 giorni'],
  es: ['1–2 horas', '6–8 horas', '24 horas', '48+ horas', '5–7 días'],
  de: ['1–2 Std.', '6–8 Std.', '24 Std.', '48+ Std.', '5–7 Tage'],
};

const PROPERTY_ROW_LABELS = [
  'Источник',
  'Source',
  'Fonte',
  'Fuente',
  'Quelle',
  'Производитель',
  'Manufacturer',
  'Produttore',
  'Fabricante',
  'Hersteller',
  'CAS',
  'Стойкость на блоттере',
  'Blotter longevity',
  'Persistenza su mouillette',
  'Persistencia en secante',
  'Haltbarkeit auf Riechstreifen',
  'Субстантивность',
  'Нота',
  'Ограничение IFRA',
  'IFRA 51 Cat\\. 4',
  'IFRA limit',
  'Limite IFRA',
  'Límite IFRA',
  'IFRA-Grenzwert',
  'Рекомендуемый ввод в композицию',
  'Рекомендуемый ввод',
  'Рекомендуемые ввод',
  'Recommended dosage',
  'Dosaggio consigliato',
  'Dosificación recomendada',
  'Empfohlene Dosierung',
];

const SCENT_ROW_LABELS = [
  'Применение в композициях',
  'Синонимы',
  'Синоним',
  'Ограничение IFRA',
  'Производитель',
];

function parseStructuredRows(
  text: string,
  knownLabels: string[],
  stripTrailingDot = false
): Array<{ label: string; value: string }> {
  if (!text || !text.trim()) return [];
  const labelPattern = knownLabels.join('|');
  const re = new RegExp(`(?:^|\\n|(?:\\.|;)\\s+)(${labelPattern})\\s*:`, 'gi');
  const matches = [...text.matchAll(re)];

  if (matches.length === 0) {
    return text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({
        label: '',
        value: stripTrailingDot ? line.replace(/\.$/, '').trim() : line,
      }));
  }

  const rows: Array<{ label: string; value: string }> = [];
  const firstIdx = matches[0].index ?? 0;
  const lead = text.slice(0, firstIdx).trim();
  if (lead) {
    for (const part of lead.split(/\n+/)) {
      const cleaned = part.trim();
      if (!cleaned) continue;
      rows.push({
        label: '',
        value: stripTrailingDot ? cleaned.replace(/\.$/, '').trim() : cleaned,
      });
    }
  }

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const fullMatch = m[0];
    const label = m[1].trim();
    const matchIdx = m.index ?? 0;
    const valStart = matchIdx + fullMatch.length;
    const valEnd = i + 1 < matches.length ? (matches[i + 1].index ?? text.length) : text.length;
    let val = text.slice(valStart, valEnd).trim();
    if (stripTrailingDot || i + 1 < matches.length) {
      val = val.replace(/\.$/, '').trim();
    }
    if (val) rows.push({ label, value: val });
  }
  return rows;
}

function getParfclubSearchName(name: string): string {
  const withoutRuSuffix = (name || '')
    .replace(/\s*\/[^/]*[А-Яа-яЁё][^/]*$/, '')
    .trim();
  return withoutRuSuffix || (name || '').trim();
}

function getParfclubBuySearchUrl(
  item: Pick<LibraryIngredient, 'name' | 'inciOrCas'>
): string {
  return buildRfShopSearchUrl(getParfclubSearchName(item.name), item.inciOrCas);
}

function RatingScaleInput({
  label,
  value,
  onChange,
  accentClass,
  icon,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
  accentClass: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#323130]">
          {icon}
          <span>{label}</span>
        </span>
        <span className="font-mono text-xs font-bold tabular-nums text-[#181917]">
          {value}/10
        </span>
      </div>
      <div className="grid grid-cols-10 gap-1">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
          const active = value === num;
          const filled = num <= value;
          return (
            <button
              key={num}
              type="button"
              onClick={() => onChange(num)}
              className={`h-7 rounded border font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                active
                  ? `${accentClass} border-transparent text-white`
                  : filled
                    ? 'border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] hover:border-[#8A8886]'
                    : 'border-[#E1DFDD] bg-white text-[#797775] hover:bg-[#FAF9F8]'
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function IngredientLibrary({
  library,
  studioIngredients,
  projects = [],
  selectedProjectId = null,
  language,
  onAddLibraryItem,
  onUpdateLibraryItem,
  onDeleteLibraryItem,
  onAddToStudioWishlist,
  onAddToProjectFormula,
  onOpenStarterFormula,
  onOpenProjectFormula,
  initialSelectedItemId = null,
}: IngredientLibraryProps) {
  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | NoteTier>('all');
  const [familyFilter, setFamilyFilter] = useState<'all' | OlfactoryFamilyKey>('all');
  const [originFilter, setOriginFilter] = useState<'all' | IngredientOrigin>('all');
  const [ratingFilter, setRatingFilter] = useState<LibraryRatingFilter>('all');
  const [sortBy, setSortBy] = useState<LibrarySortBy>('updated');
  const [visibleCount, setVisibleCount] = useState<number>(40);

  // Selection & editor state (list-first: open detail full-screen only on click or deep link)
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedItemId || null);
  const [formMode, setFormMode] = useState<'closed' | 'create' | 'edit'>('closed');

  // Formula quick-add state inside Library Inspector
  const [targetProjectId, setTargetProjectId] = useState<string>(
    selectedProjectId || projects[0]?.id || ''
  );
  const [addWeight, setAddWeight] = useState('0.50');
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Form fields
  const [formName, setFormName] = useState('');
  const [formCas, setFormCas] = useState('');
  const [formFamily, setFormFamily] = useState<OlfactoryFamilyKey>('citrus');
  const [formTier, setFormTier] = useState<NoteTier>('heart');
  const [formOrigin, setFormOrigin] = useState<IngredientOrigin>('natural');
  const [formBlotterLongevity, setFormBlotterLongevity] = useState('');
  const [formProperties, setFormProperties] = useState('');
  const [formScentDesc, setFormScentDesc] = useState('');
  const [formScentRating, setFormScentRating] = useState(8);
  const [formIdeasRating, setFormIdeasRating] = useState(8);
  const [formInitialNote, setFormInitialNote] = useState('');

  // Quick note state on selected item
  const [newNoteDate, setNewNoteDate] = useState(todayIsoDate());
  const [newNoteText, setNewNoteText] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  useEffect(() => {
    if (selectedProjectId) {
      setTargetProjectId(selectedProjectId);
    } else if (!targetProjectId && projects[0]?.id) {
      setTargetProjectId(projects[0].id);
    }
  }, [selectedProjectId, projects, targetProjectId]);

  useEffect(() => {
    setVisibleCount(40);
  }, [
    searchQuery,
    tierFilter,
    familyFilter,
    originFilter,
    ratingFilter,
    sortBy,
  ]);

  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = library.filter((item) => {
      if (tierFilter !== 'all' && item.tier !== tierFilter) return false;
      if (familyFilter !== 'all' && item.family !== familyFilter) return false;
      if (originFilter !== 'all' && item.origin !== originFilter) return false;
      if (ratingFilter === 'scent_8' && item.scentRating < 8) return false;
      if (ratingFilter === 'ideas_8' && item.futureIdeasRating < 8) return false;

      if (q) {
        const hay = [
          item.name,
          item.inciOrCas || '',
          item.blotterLongevity || '',
          item.properties,
          item.scentDescription,
          ...(item.synonyms || []),
          ...item.notes.map((n) => n.text),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'scent_desc')
        return b.scentRating - a.scentRating || a.name.localeCompare(b.name);
      if (sortBy === 'ideas_desc')
        return b.futureIdeasRating - a.futureIdeasRating || a.name.localeCompare(b.name);
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      return b.updatedAt.localeCompare(a.updatedAt) || a.name.localeCompare(b.name);
    });
  }, [
    library,
    searchQuery,
    tierFilter,
    familyFilter,
    originFilter,
    ratingFilter,
    sortBy,
  ]);

  const visibleLibrary = useMemo(
    () => filteredLibrary.slice(0, visibleCount),
    [filteredLibrary, visibleCount]
  );

  useEffect(() => {
    if (initialSelectedItemId && library.some((item) => item.id === initialSelectedItemId)) {
      setSelectedId(initialSelectedItemId);
      setFormMode('closed');
      setSearchQuery('');
      setTierFilter('all');
      setFamilyFilter('all');
      setOriginFilter('all');
      setRatingFilter('all');
    }
  }, [initialSelectedItemId, library]);

  useEffect(() => {
    if (selectedId && !library.some((item) => item.id === selectedId)) {
      setSelectedId(null);
    }
  }, [library, selectedId]);

  useEffect(() => {
    if (!selectedId || formMode === 'edit') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [selectedId, formMode]);

  const selectedItem = useMemo(
    () => library.find((item) => item.id === selectedId) || null,
    [library, selectedId]
  );

  const [parfclubMatch, setParfclubMatch] = useState<RfShopProductMatch | null>(null);

  useEffect(() => {
    setParfclubMatch(null);
    if (!selectedItem || formMode === 'edit') return;

    const queryName = getParfclubSearchName(selectedItem.name);
    if (!queryName && !selectedItem.inciOrCas) return;

    const controller = new AbortController();
    void searchRfShopProducts(queryName, selectedItem.inciOrCas, controller.signal).then(
      (res) => {
        if (controller.signal.aborted) return;
        const best = pickBestRfShopMatch(res.results, queryName, selectedItem.inciOrCas);
        setParfclubMatch(best);
      }
    );

    return () => controller.abort();
  }, [selectedItem, formMode]);

  const parfclubBuyUrl = useMemo(() => {
    if (!selectedItem) return 'https://parfclub.shop/shop/';
    return toSafeHttpUrl(parfclubMatch?.url) || getParfclubBuySearchUrl(selectedItem);
  }, [selectedItem, parfclubMatch]);

  const [formulasVisibleLimit, setFormulasVisibleLimit] = useState(8);

  useEffect(() => {
    setFormulasVisibleLimit(8);
  }, [selectedId]);

  const topStarterFormulaHits = useMemo(() => {
    if (!selectedItem) return [];
    return findTopFormulasForLibraryItem(
      selectedItem,
      selectedItem.synonyms || []
    );
  }, [selectedItem]);

  const topProjectFormulaHits = useMemo(() => {
    if (!selectedItem || projects.length === 0) return [];
    return findProjectFormulasForLibraryItem(
      selectedItem,
      projects,
      selectedItem.synonyms || []
    );
  }, [selectedItem, projects]);

  const stats = useMemo(() => {
    const count = library.length;
    const avgScent =
      count > 0 ? library.reduce((s, i) => s + i.scentRating, 0) / count : 0;
    const highIdeasCount = library.filter((i) => i.futureIdeasRating >= 8).length;
    const withNotesCount = library.filter((i) => i.notes.length > 0).length;
    return { count, avgScent, highIdeasCount, withNotesCount };
  }, [library]);

  const studioNamesLower = useMemo(
    () => new Set(studioIngredients.map((i) => i.name.trim().toLowerCase())),
    [studioIngredients]
  );

  const openCreateForm = () => {
    setFormMode('create');
    setFormName('');
    setFormCas('');
    setFormFamily('citrus');
    setFormTier('heart');
    setFormOrigin('natural');
    setFormBlotterLongevity('');
    setFormProperties('');
    setFormScentDesc('');
    setFormScentRating(8);
    setFormIdeasRating(8);
    setFormInitialNote('');
  };

  const openEditForm = (item: LibraryIngredient) => {
    setFormMode('edit');
    setFormName(item.name);
    setFormCas(item.inciOrCas || '');
    setFormFamily(item.family);
    setFormTier(item.tier);
    setFormOrigin(item.origin);
    setFormBlotterLongevity(item.blotterLongevity || '');
    setFormProperties(item.properties);
    setFormScentDesc(item.scentDescription);
    setFormScentRating(item.scentRating);
    setFormIdeasRating(item.futureIdeasRating);
    setFormInitialNote('');
  };

  const handlePrefillFromStudio = (ingId: string) => {
    const ing = studioIngredients.find((i) => i.id === ingId);
    if (!ing) return;
    setFormName(ing.name);
    setFormCas(ing.inciOrCas || '');
    setFormFamily(ing.family);
    setFormTier(ing.tier);
    setFormOrigin(ing.origin);
    setFormBlotterLongevity(
      ing.longevityLabel && ing.longevityLabel !== '—' ? ing.longevityLabel : ''
    );
    const propsParts = [
      ing.ifraLimitPercent !== undefined ? `IFRA: ${ing.ifraLimitPercent}%` : '',
      ing.solventNote || '',
    ].filter(Boolean);
    setFormProperties(propsParts.join('. '));
    setFormScentDesc(ing.olfactoryNotes || '');
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    const today = todayIsoDate();

    if (formMode === 'edit' && selectedItem) {
      const updated: LibraryIngredient = {
        ...selectedItem,
        name: formName.trim(),
        inciOrCas: formCas.trim() || undefined,
        family: formFamily,
        tier: formTier,
        origin: formOrigin,
        blotterLongevity: formBlotterLongevity.trim() || undefined,
        odorImpact: undefined,
        substantivityHours: undefined,
        averageUsePercent: undefined,
        scentBreakdown: undefined,
        properties: formProperties.trim(),
        scentDescription: formScentDesc.trim(),
        scentRating: formScentRating,
        futureIdeasRating: formIdeasRating,
        updatedAt: today,
      };
      onUpdateLibraryItem(updated);
      setFormMode('closed');
      return;
    }

    const newId = generateId('customlib');
    const initialNotes: LibraryNote[] = formInitialNote.trim()
      ? [{ id: generateId('libn'), date: today, text: formInitialNote.trim() }]
      : [];

    const created: LibraryIngredient = {
      id: newId,
      name: formName.trim(),
      inciOrCas: formCas.trim() || undefined,
      family: formFamily,
      tier: formTier,
      origin: formOrigin,
      blotterLongevity: formBlotterLongevity.trim() || undefined,
      properties: formProperties.trim(),
      scentDescription: formScentDesc.trim(),
      scentRating: formScentRating,
      futureIdeasRating: formIdeasRating,
      notes: initialNotes,
      createdAt: today,
      updatedAt: today,
    };
    onAddLibraryItem(created);
    setSelectedId(newId);
    setFormMode('closed');
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !newNoteText.trim()) return;
    const note: LibraryNote = {
      id: generateId('libn'),
      date: newNoteDate || todayIsoDate(),
      text: newNoteText.trim(),
    };
    onUpdateLibraryItem({
      ...selectedItem,
      notes: [note, ...selectedItem.notes],
      updatedAt: todayIsoDate(),
    });
    setNewNoteText('');
  };

  const handleSaveEditedNote = (noteId: string) => {
    if (!selectedItem || !editingNoteText.trim()) return;
    onUpdateLibraryItem({
      ...selectedItem,
      notes: selectedItem.notes.map((n) =>
        n.id === noteId ? { ...n, text: editingNoteText.trim() } : n
      ),
      updatedAt: todayIsoDate(),
    });
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  const handleDeleteNote = (noteId: string) => {
    if (!selectedItem) return;
    onUpdateLibraryItem({
      ...selectedItem,
      notes: selectedItem.notes.filter((n) => n.id !== noteId),
      updatedAt: todayIsoDate(),
    });
  };

  const gUnit = language === 'ru' ? 'г' : 'g';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#E1DFDD] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">
            {tr(language, {
              ru: 'Библиотека ингредиентов · ParfClub.shop',
              en: 'Ingredient Library · ParfClub.shop',
              it: 'Libreria Ingredienti · ParfClub.shop',
              es: 'Biblioteca de Ingredientes · ParfClub.shop',
              de: 'Rohstoff-Bibliothek · ParfClub.shop',
            })}
          </h1>
          <p className="mt-1 text-sm text-[#605E5C] max-w-3xl">
            {tr(language, {
              ru: 'Справочник парфюмерных веществ по каталогу ParfClub.shop: описания аромата, свойства, стойкость на блоттере, рекомендуемый ввод, нормы IFRA и ваши личные заметки.',
              en: 'Perfumery material catalog based on ParfClub.shop: scent descriptions, properties, blotter longevity, recommended dosage, IFRA limits, ratings, and personal notes.',
              it: 'Catalogo delle materie prime basato su ParfClub.shop: descrizioni olfattive, proprietà, tenuta su mouillette, dosaggio consigliato, limiti IFRA e note personali.',
              es: 'Catálogo de materias primas basado en ParfClub.shop: descripciones olfativas, propiedades, duración en secante, dosis recomendada, límites IFRA y notas personales.',
              de: 'Rohstoffkatalog basierend auf ParfClub.shop: Duftbeschreibungen, Eigenschaften, Haltbarkeit auf dem Riechstreifen, empfohlene Dosierung, IFRA-Limits und Notizen.',
            })}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>
            {tr(language, {
              ru: 'Добавить вещество',
              en: 'Add Material',
              it: 'Aggiungi Ingrediente',
              es: 'Añadir Ingrediente',
              de: 'Rohstoff hinzufügen',
            })}
          </span>
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
          <div className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: 'Материалов ParfClub.shop',
              en: 'ParfClub.shop Materials',
              it: 'Materie ParfClub.shop',
              es: 'Materias ParfClub.shop',
              de: 'ParfClub.shop-Rohstoffe',
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
            {stats.count}
          </div>
        </div>
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
          <div className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: 'С личными заметками',
              en: 'With Personal Notes',
              it: 'Con note personali',
              es: 'Con notas personales',
              de: 'Mit eigenen Notizen',
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
            {stats.withNotesCount}
          </div>
        </div>
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
          <div className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: 'Средняя оценка аромата',
              en: 'Avg. Scent Rating',
              it: 'Valutazione media odore',
              es: 'Valoración media aroma',
              de: 'Ø Duftbewertung',
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#B45309]">
            {stats.avgScent.toFixed(1)}
            <span className="text-sm font-normal text-[#797775]">/10</span>
          </div>
        </div>
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
          <div className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: 'Для будущих идей (8+)',
              en: 'Top for Future Ideas (8+)',
              it: 'Top per idee future (8+)',
              es: 'Top para ideas futuras (8+)',
              de: 'Top für künftige Ideen (8+)',
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--theme-accent)]">
            {stats.highIdeasCount}
          </div>
        </div>
      </div>

      {/* Create / Edit Form Panel */}
      {formMode !== 'closed' && (
        <form
          onSubmit={handleSubmitForm}
          className="rounded-xl border border-[var(--theme-accent)] bg-white p-5 space-y-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDEBE9] pb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[var(--theme-accent)]" />
              <h2 className="text-base font-semibold text-[#181917]">
                {formMode === 'edit'
                  ? tr(language, {
                      ru: 'Редактирование карточки ингредиента',
                      en: 'Edit Material Card',
                      it: 'Modifica Scheda Ingrediente',
                      es: 'Editar Ficha del Material',
                      de: 'Rohstoffkarte bearbeiten',
                    })
                  : tr(language, {
                      ru: 'Новое вещество в библиотеке',
                      en: 'New Library Material',
                      it: 'Nuovo Ingrediente in Libreria',
                      es: 'Nuevo Material en Biblioteca',
                      de: 'Neuer Bibliotheks-Rohstoff',
                    })}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {formMode === 'create' && studioIngredients.length > 0 && (
                <UnifiedSelect
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) handlePrefillFromStudio(e.target.value);
                  }}
                  className="max-w-[220px] rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  <option value="">
                    {tr(language, {
                      ru: 'Подставить со склада...',
                      en: 'Pre-fill from studio stock...',
                      it: 'Precompila dallo studio...',
                      es: 'Rellenar desde el taller...',
                      de: 'Aus Bestand vorbefüllen...',
                    })}
                  </option>
                  {studioIngredients.map((ing) => (
                    <option key={ing.id} value={ing.id}>
                      {ing.name}
                    </option>
                  ))}
                </UnifiedSelect>
              )}
              <button
                type="button"
                onClick={() => setFormMode('closed')}
                className="rounded-lg p-1.5 text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Название вещества *',
                  en: 'Material Name *',
                  it: 'Nome Ingrediente *',
                  es: 'Nombre del Material *',
                  de: 'Rohstoffname *',
                })}
              </label>
              <input
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Hedione HC, Javanol, Iso E Super..."
                className="w-full rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-sm text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#605E5C] mb-1">
                CAS / INCI
              </label>
              <input
                type="text"
                value={formCas}
                onChange={(e) => setFormCas(e.target.value)}
                placeholder="24851-98-7"
                className="w-full rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 font-mono text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Ярус ноты',
                  en: 'Note Tier',
                  it: 'Livello Nota',
                  es: 'Nivel de Nota',
                  de: 'Duftebene',
                })}
              </label>
              <UnifiedSelect
                value={formTier}
                onChange={(e) => setFormTier(e.target.value as NoteTier)}
                className="w-full rounded-lg border border-[#D2D0CE] bg-white px-2.5 py-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              >
                {(Object.keys(NOTE_TIER_LABELS) as NoteTier[]).map((t) => (
                  <option key={t} value={t}>
                    {getNoteTierShort(t, language)}
                  </option>
                ))}
              </UnifiedSelect>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Семейство',
                  en: 'Family',
                  it: 'Famiglia',
                  es: 'Familia',
                  de: 'Duftfamilie',
                })}
              </label>
              <UnifiedSelect
                value={formFamily}
                onChange={(e) => setFormFamily(e.target.value as OlfactoryFamilyKey)}
                className="w-full rounded-lg border border-[#D2D0CE] bg-white px-2.5 py-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              >
                {OLFACTORY_FAMILIES.map((f) => (
                  <option key={f.key} value={f.key}>
                    {getOlfactoryFamilyLabel(f.key, language)}
                  </option>
                ))}
              </UnifiedSelect>
            </div>
          </div>

          {/* Origin & Blotter Longevity */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-lg border border-[#EDEBE9] bg-[#FAF9F8] p-3">
            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Происхождение',
                  en: 'Origin',
                  it: 'Origine',
                  es: 'Origen',
                  de: 'Herkunft',
                })}
              </label>
              <UnifiedSelect
                value={formOrigin}
                onChange={(e) => setFormOrigin(e.target.value as IngredientOrigin)}
                className="w-full rounded-lg border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              >
                {(Object.keys(INGREDIENT_ORIGIN_LABELS) as IngredientOrigin[]).map((o) => (
                  <option key={o} value={o}>
                    {getIngredientOriginLabel(o, language)}
                  </option>
                ))}
              </UnifiedSelect>
            </div>

            <div className="sm:col-span-8">
              <label className="block text-xs font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Стойкость на блоттере',
                  en: 'Blotter Longevity',
                  it: 'Tenuta su mouillette',
                  es: 'Duración en secante',
                  de: 'Haltbarkeit auf dem Riechstreifen',
                })}
              </label>
              <input
                type="text"
                value={formBlotterLongevity}
                onChange={(e) => setFormBlotterLongevity(e.target.value)}
                placeholder={tr(language, {
                  ru: 'Например: 48 часов, более 400 часов...',
                  en: 'e.g. 48 hours, over 400 hours...',
                  it: 'es. 48 ore, oltre 400 ore...',
                  es: 'ej. 48 horas, más de 400 horas...',
                  de: 'z. B. 48 Std., über 400 Std....',
                })}
                className="w-full rounded-lg border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {BLOTTER_PRESETS[language].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setFormBlotterLongevity(preset)}
                    className="rounded border border-[#D2D0CE] bg-white px-2 py-0.5 text-[11px] text-[#605E5C] hover:border-[var(--theme-accent)] hover:text-[#181917]"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Чем пахнет (описание аромата)',
                  en: 'What it smells like (scent description)',
                  it: 'Che odore ha (descrizione olfattiva)',
                  es: 'A qué huele (descripción olfativa)',
                  de: 'Wonach es riecht (Duftbeschreibung)',
                })}
              </label>
              <textarea
                rows={4}
                value={formScentDesc}
                onChange={(e) => setFormScentDesc(e.target.value)}
                className="w-full rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs leading-relaxed text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Свойства (производитель, дозировка, IFRA, стойкость)',
                  en: 'Properties (manufacturer, dosage, IFRA, longevity)',
                  it: 'Proprietà (produttore, dosaggio, IFRA, tenuta)',
                  es: 'Propiedades (fabricante, dosificación, IFRA, duración)',
                  de: 'Eigenschaften (Hersteller, Dosierung, IFRA, Haltbarkeit)',
                })}
              </label>
              <textarea
                rows={4}
                value={formProperties}
                onChange={(e) => setFormProperties(e.target.value)}
                className="w-full rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs leading-relaxed text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>
          </div>

          {formMode === 'create' && (
            <div>
              <label className="block text-xs font-medium text-[#605E5C] mb-1">
                {tr(language, {
                  ru: 'Первая личная заметка (необязательно)',
                  en: 'Initial personal note (optional)',
                  it: 'Prima nota personale (opzionale)',
                  es: 'Primera nota personal (opcional)',
                  de: 'Erste persönliche Notiz (optional)',
                })}
              </label>
              <input
                type="text"
                value={formInitialNote}
                onChange={(e) => setFormInitialNote(e.target.value)}
                placeholder={tr(language, {
                  ru: 'Например: хорошо работает в 10% DPG...',
                  en: 'e.g. works nicely at 10% in DPG...',
                  it: 'es. funziona bene al 10% in DPG...',
                  es: 'ej. funciona bien al 10% en DPG...',
                  de: 'z. B. wirkt sehr gut bei 10 % in DPG...',
                })}
                className="w-full rounded-lg border border-[#D2D0CE] bg-white px-3 py-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-lg border border-[#EDEBE9] bg-[#FAF9F8] p-3.5">
            <RatingScaleInput
              label={tr(language, {
                ru: 'Оценка: как пахнет',
                en: 'Rating: How it smells',
                it: 'Valutazione: odore',
                es: 'Valoración: cómo huele',
                de: 'Bewertung: Dufteindruck',
              })}
              value={formScentRating}
              onChange={setFormScentRating}
              accentClass="bg-[#D97706]"
              icon={<Sparkles className="h-3.5 w-3.5 text-[#D97706]" />}
            />
            <RatingScaleInput
              label={tr(language, {
                ru: 'Оценка: для будущих идей',
                en: 'Rating: Potential for future ideas',
                it: 'Valutazione: per idee future',
                es: 'Valoración: para ideas futuras',
                de: 'Bewertung: für künftige Ideen',
              })}
              value={formIdeasRating}
              onChange={setFormIdeasRating}
              accentClass="bg-[var(--theme-accent)]"
              icon={<Lightbulb className="h-3.5 w-3.5 text-[var(--theme-accent)]" />}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setFormMode('closed')}
              className="rounded-lg border border-[#D2D0CE] bg-white px-4 py-2 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1]"
            >
              {tr(language, {
                ru: 'Отмена',
                en: 'Cancel',
                it: 'Annulla',
                es: 'Cancelar',
                de: 'Abbrechen',
              })}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
            >
              <span>
                {formMode === 'edit'
                  ? tr(language, {
                      ru: 'Сохранить изменения',
                      en: 'Save Changes',
                      it: 'Salva Modifiche',
                      es: 'Guardar Cambios',
                      de: 'Änderungen speichern',
                    })
                  : tr(language, {
                      ru: 'Добавить в библиотеку',
                      en: 'Add to Library',
                      it: 'Aggiungi alla Libreria',
                      es: 'Añadir a la Biblioteca',
                      de: 'Zur Bibliothek hinzufügen',
                    })}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters Bar */}
      <div className="rounded-xl border border-[#E1DFDD] bg-white p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#797775]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(language, {
              ru: 'Поиск по названию, CAS, описанию ParfClub, свойствам или заметкам...',
              en: 'Search name, CAS, ParfClub description, properties, or notes...',
              it: 'Cerca per nome, CAS, descrizione ParfClub, proprietà o note...',
              es: 'Buscar por nombre, CAS, descripción ParfClub, propiedades o notas...',
              de: 'Suche nach Name, CAS, ParfClub-Beschreibung, Eigenschaften oder Notizen...',
            })}
            className="w-full rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] pl-8 pr-8 py-1.5 text-xs text-[#181917] placeholder:text-[#797775] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#797775] hover:bg-[#EDEBE9] hover:text-[#181917] transition-colors"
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

        <UnifiedSelect
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value as 'all' | NoteTier)}
          className="rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
        >
          <option value="all">
            {tr(language, {
              ru: 'Все ноты',
              en: 'All tiers',
              it: 'Tutti i livelli',
              es: 'Todas las notas',
              de: 'Alle Ebenen',
            })}
          </option>
          {(Object.keys(NOTE_TIER_LABELS) as NoteTier[]).map((t) => (
            <option key={t} value={t}>
              {getNoteTierShort(t, language)}
            </option>
          ))}
        </UnifiedSelect>

        <UnifiedSelect
          value={familyFilter}
          onChange={(e) => setFamilyFilter(e.target.value as 'all' | OlfactoryFamilyKey)}
          className="rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
        >
          <option value="all">
            {tr(language, {
              ru: 'Все семейства',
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

        <UnifiedSelect
          value={originFilter}
          onChange={(e) => setOriginFilter(e.target.value as 'all' | IngredientOrigin)}
          className="rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
        >
          <option value="all">
            {tr(language, {
              ru: 'Любое происхождение',
              en: 'All origins',
              it: 'Tutte le origini',
              es: 'Todos los orígenes',
              de: 'Alle Herkünfte',
            })}
          </option>
          {(Object.keys(INGREDIENT_ORIGIN_LABELS) as IngredientOrigin[]).map((o) => (
            <option key={o} value={o}>
              {getIngredientOriginLabel(o, language)}
            </option>
          ))}
        </UnifiedSelect>

        <UnifiedSelect
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value as LibraryRatingFilter)}
          className="rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
        >
          <option value="all">
            {tr(language, {
              ru: 'Любая оценка',
              en: 'Any rating',
              it: 'Qualsiasi voto',
              es: 'Cualquier nota',
              de: 'Alle Bewertungen',
            })}
          </option>
          <option value="scent_8">
            {tr(language, {
              ru: 'Как пахнет ≥ 8',
              en: 'How it smells ≥ 8',
              it: 'Odore ≥ 8',
              es: 'Cómo huele ≥ 8',
              de: 'Dufteindruck ≥ 8',
            })}
          </option>
          <option value="ideas_8">
            {tr(language, {
              ru: 'Для будущих идей ≥ 8',
              en: 'Future ideas ≥ 8',
              it: 'Idee future ≥ 8',
              es: 'Ideas futuras ≥ 8',
              de: 'Für Ideen ≥ 8',
            })}
          </option>
        </UnifiedSelect>

        <UnifiedSelect
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as LibrarySortBy)}
          className="rounded-lg border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
        >
          <option value="updated">
            {tr(language, {
              ru: 'Сначала обновлённые',
              en: 'Recently updated',
              it: 'Aggiornati di recente',
              es: 'Actualizados recientemente',
              de: 'Zuletzt aktualisiert',
            })}
          </option>
          <option value="name_asc">
            {tr(language, {
              ru: 'По алфавиту',
              en: 'Name A–Z',
              it: 'Nome A–Z',
              es: 'Nombre A–Z',
              de: 'Name A–Z',
            })}
          </option>
          <option value="scent_desc">
            {tr(language, {
              ru: 'Выше оценка аромата',
              en: 'Best aroma rating',
              it: 'Miglior voto odore',
              es: 'Mejor puntuación de aroma',
              de: 'Beste Duftbewertung',
            })}
          </option>
          <option value="ideas_desc">
            {tr(language, {
              ru: 'Выше для будущих идей',
              en: 'Best for future ideas',
              it: 'Migliore per idee future',
              es: 'Mejor para ideas futuras',
              de: 'Bestes Ideenpotenzial',
            })}
          </option>
        </UnifiedSelect>
      </div>

      {/* Full-Width Ingredients Directory */}
      <div className="space-y-3">
        {filteredLibrary.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D2D0CE] bg-white p-10 text-center space-y-2">
            <BookOpen className="h-7 w-7 mx-auto text-[#8A8886]" />
            <p className="text-sm font-medium text-[#181917]">
              {tr(language, {
                ru: 'Ничего не найдено по фильтрам',
                en: 'No matching materials',
                it: 'Nessun ingrediente trovato',
                es: 'Sin materiales coincidentes',
                de: 'Keine passenden Rohstoffe',
              })}
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#605E5C]">
              <span>
                {tr(language, {
                  ru: `Найдено: ${filteredLibrary.length} (показано ${visibleLibrary.length}) · Нажмите на ингредиент для просмотра карточки`,
                  en: `Found: ${filteredLibrary.length} (showing ${visibleLibrary.length}) · Click any material to open card`,
                  it: `Trovati: ${filteredLibrary.length} (mostrati ${visibleLibrary.length}) · Clicca per aprire la scheda`,
                  es: `Encontrados: ${filteredLibrary.length} (mostrando ${visibleLibrary.length}) · Pulsa para abrir la ficha`,
                  de: `Gefunden: ${filteredLibrary.length} (angezeigt ${visibleLibrary.length}) · Zum Öffnen anklicken`,
                })}
              </span>
              <span className="font-mono text-[11px] text-[#797775]">
                ParfClub.shop
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {visibleLibrary.map((item) => {
                const buyUrl = getParfclubBuySearchUrl(item);
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedId(item.id);
                      if (formMode === 'edit') setFormMode('closed');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(item.id);
                        if (formMode === 'edit') setFormMode('closed');
                      }
                    }}
                    className="group w-full cursor-pointer rounded-xl border border-[#E1DFDD] bg-white p-4 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8]/60 flex flex-col justify-between"
                  >
                    <div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#181917] group-hover:text-[var(--theme-accent)] transition-colors line-clamp-1">
                          {item.name}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#605E5C]">
                          <NoteTierBadge tier={item.tier} language={language} size="xs" />
                          <span aria-hidden="true">·</span>
                          <span>{getOlfactoryFamilyLabel(item.family, language)}</span>
                          {item.inciOrCas && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{item.inciOrCas}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {item.scentDescription && (
                        <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-[#575955]">
                          {item.scentDescription}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[#EDEBE9] pt-2.5 text-xs">
                      <div className="flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                        <span className="font-mono font-semibold tabular-nums text-[#181917]">
                          {item.scentRating}/10
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Lightbulb className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                        <span className="font-mono font-semibold tabular-nums text-[#181917]">
                          {item.futureIdeasRating}/10
                        </span>
                      </div>
                      {item.blotterLongevity && (
                        <div className="flex items-center gap-1 text-[#575955] max-w-[130px]">
                          <Clock className="h-3 w-3 text-[#797775] shrink-0" />
                          <span className="truncate text-[11px]">
                            {item.blotterLongevity}
                          </span>
                        </div>
                      )}
                      <a
                        href={buyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title={tr(language, {
                          ru: 'Купить на ParfClub.shop',
                          en: 'Buy on ParfClub.shop',
                          it: 'Acquista su ParfClub.shop',
                          es: 'Comprar en ParfClub.shop',
                          de: 'Auf ParfClub.shop kaufen',
                        })}
                        className="ml-auto inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-[#FAF9F8] px-2 py-0.5 text-[11px] font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors shrink-0"
                      >
                        <span>
                          {tr(language, {
                            ru: 'Купить',
                            en: 'Buy',
                            it: 'Acquista',
                            es: 'Comprar',
                            de: 'Kaufen',
                          })}
                        </span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            {visibleLibrary.length < filteredLibrary.length && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 60)}
                  className="rounded-lg border border-[#D2D0CE] bg-white px-4 py-2 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
                >
                  {tr(language, {
                    ru: `Показать ещё 60 (осталось ${filteredLibrary.length - visibleLibrary.length})`,
                    en: `Show 60 more (${filteredLibrary.length - visibleLibrary.length} left)`,
                    it: `Mostra altri 60 (${filteredLibrary.length - visibleLibrary.length} rimanenti)`,
                    es: `Mostrar 60 más (${filteredLibrary.length - visibleLibrary.length} restantes)`,
                    de: `60 weitere anzeigen (${filteredLibrary.length - visibleLibrary.length} übrig)`,
                  })}
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredLibrary.length)}
                  className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3.5 py-2 text-xs text-[#605E5C] hover:bg-white hover:text-[#181917]"
                >
                  {tr(language, {
                    ru: 'Показать все',
                    en: 'Show all',
                    it: 'Mostra tutti',
                    es: 'Mostrar todos',
                    de: 'Alle anzeigen',
                  })}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Full-Screen Ingredient Card Overlay (opens only on click) */}
      {selectedItem && formMode !== 'edit' && (
        <div
          className="fixed inset-0 z-[60] flex flex-col bg-[#FAF9F8]"
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.name}
        >
          {/* Sticky Top Navigation Bar */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#E1DFDD] bg-white px-4 sm:px-8 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-3 py-1.5 text-xs font-medium text-[#181917] hover:bg-white whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>
                  {tr(language, {
                    ru: 'Назад к библиотеке',
                    en: 'Back to Library',
                    it: 'Torna alla Libreria',
                    es: 'Volver a la Biblioteca',
                    de: 'Zurück zur Bibliothek',
                  })}
                </span>
              </button>
              <div className="min-w-0 hidden sm:block">
                <div className="truncate text-sm font-semibold text-[#181917]">
                  {selectedItem.name}
                </div>
                <div className="truncate text-[11px] text-[#605E5C] flex items-center gap-1.5 mt-0.5">
                  <NoteTierBadge tier={selectedItem.tier} language={language} size="xs" />
                  <span>{getOlfactoryFamilyLabel(selectedItem.family, language)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <a
                href={parfclubBuyUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={tr(language, {
                  ru: 'Открыть товар на ParfClub.shop',
                  en: 'Open product on ParfClub.shop',
                  it: 'Apri prodotto su ParfClub.shop',
                  es: 'Abrir producto en ParfClub.shop',
                  de: 'Produkt auf ParfClub.shop öffnen',
                })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap shrink-0"
              >
                <span>
                  {tr(language, {
                    ru: 'Купить',
                    en: 'Buy',
                    it: 'Acquista',
                    es: 'Comprar',
                    de: 'Kaufen',
                  })}
                </span>
                {parfclubMatch && parfclubMatch.minPrice > 0 && (
                  <span className="font-mono text-[11px] opacity-90">
                    · {tr(language, { ru: 'от', en: 'from', it: 'da', es: 'desde', de: 'ab' })} {parfclubMatch.minPrice} ₽
                  </span>
                )}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              {!studioNamesLower.has(selectedItem.name.trim().toLowerCase()) && (
                <button
                  type="button"
                  onClick={() => onAddToStudioWishlist(selectedItem)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-2.5 py-1.5 text-xs font-medium text-[#181917] hover:bg-white whitespace-nowrap shrink-0"
                >
                  <ShoppingBag className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                  <span>
                    {tr(language, {
                      ru: 'В список покупок',
                      en: 'To Wishlist',
                      it: 'Da acquistare',
                      es: 'A la lista',
                      de: 'Wunschliste',
                    })}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openEditForm(selectedItem)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] whitespace-nowrap shrink-0"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>
                  {tr(language, {
                    ru: 'Изменить',
                    en: 'Edit',
                    it: 'Modifica',
                    es: 'Editar',
                    de: 'Bearbeiten',
                  })}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteLibraryItem(selectedItem.id);
                  setSelectedId(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2] shrink-0"
                title={tr(language, {
                  ru: 'Удалить из библиотеки',
                  en: 'Delete from library',
                  it: 'Elimina',
                  es: 'Eliminar',
                  de: 'Löschen',
                })}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E1DFDD] bg-white text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917] shrink-0"
                aria-label={tr(language, {
                  ru: 'Закрыть',
                  en: 'Close',
                  it: 'Chiudi',
                  es: 'Cerrar',
                  de: 'Schließen',
                })}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Full-Screen Passport Body */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
            <div className="mx-auto max-w-5xl rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-6">
              {/* Item Header */}
              <div className="border-b border-[#EDEBE9] pb-4">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#605E5C]">
                  <NoteTierBadge tier={selectedItem.tier} language={language} size="sm" />
                  <span aria-hidden="true">·</span>
                  <span>{getOlfactoryFamilyLabel(selectedItem.family, language)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{getIngredientOriginLabel(selectedItem.origin, language)}</span>
                  {selectedItem.inciOrCas && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">
                        {(() => {
                          const rawCas = selectedItem.inciOrCas.trim();
                          return /^cas\b/i.test(rawCas) ? rawCas : `CAS ${rawCas}`;
                        })()}
                      </span>
                    </>
                  )}
                  {selectedItem.blotterLongevity && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#797775]" />
                        <span>{selectedItem.blotterLongevity}</span>
                      </span>
                    </>
                  )}
                  {selectedItem.id.startsWith('src3-pc-') && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[11px] font-medium text-[#323130]">
                        ParfClub.shop
                      </span>
                    </>
                  )}
                </div>
                <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#181917]">
                  {selectedItem.name}
                </h2>
                {selectedItem.synonyms && selectedItem.synonyms.length > 0 && (
                  <p className="mt-1 text-xs text-[#797775]">
                    {selectedItem.synonyms.join(' · ')}
                  </p>
                )}
              </div>

              {/* Quick Add to Project Formula directly from Library */}
              {projects.length > 0 && onAddToProjectFormula && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E1DFDD] bg-[#FAF9F8] p-3.5">
                  <span className="text-xs font-medium text-[#323130]">
                    {tr(language, {
                      ru: 'В формулу проекта:',
                      en: 'Add to formula:',
                      it: 'Alla formula:',
                      es: 'A la fórmula:',
                      de: 'Zur Formel:',
                    })}
                  </span>
                  <UnifiedSelect
                    value={targetProjectId}
                    onChange={(e) => setTargetProjectId(e.target.value)}
                    className="min-w-[160px] flex-1 rounded-lg border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} · {p.title}
                      </option>
                    ))}
                  </UnifiedSelect>
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    value={addWeight}
                    onChange={(e) => setAddWeight(e.target.value)}
                    className="w-20 rounded-lg border border-[#D2D0CE] bg-white px-2 py-1.5 text-right font-mono text-xs tabular-nums text-[#181917]"
                  />
                  <span className="text-xs text-[#605E5C]">{gUnit}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const pid = targetProjectId || projects[0]?.id;
                      if (!pid) return;
                      onAddToProjectFormula(
                        selectedItem,
                        pid,
                        Math.max(0.01, Number(addWeight) || 0.5)
                      );
                      setAddedFeedback(true);
                      window.setTimeout(() => setAddedFeedback(false), 1600);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                  >
                    {addedFeedback ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {addedFeedback
                        ? tr(language, {
                            ru: 'Добавлено!',
                            en: 'Added!',
                            it: 'Aggiunto!',
                            es: '¡Añadido!',
                            de: 'Hinzugefügt!',
                          })
                        : tr(language, {
                            ru: 'Добавить в формулу',
                            en: 'Add to Formula',
                            it: 'Aggiungi',
                            es: 'Añadir',
                            de: 'Hinzufügen',
                          })}
                    </span>
                  </button>
                </div>
              )}

              {/* Scent Description & Properties (ParfClub.shop, stacked vertically one under another) */}
              <div className="space-y-4">
                {/* 1. Scent Description Block */}
                <div className="rounded-lg border border-[#EDEBE9] bg-[#FAF9F8] p-4 space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#605E5C]">
                    {tr(language, {
                      ru: 'Чем пахнет',
                      en: 'What It Smells Like',
                      it: 'Che Odore Ha',
                      es: 'A Qué Huele',
                      de: 'Duftbeschreibung',
                    })}
                  </div>
                  {(() => {
                    const scentRows = parseStructuredRows(
                      selectedItem.scentDescription || '',
                      SCENT_ROW_LABELS,
                      false
                    );
                    if (scentRows.length === 0) {
                      return (
                        <p className="text-sm text-[#8A8886]">
                          {tr(language, {
                            ru: 'Описание запаха не заполнено. Нажмите «Изменить».',
                            en: 'No scent description yet. Click Edit to add.',
                            it: 'Descrizione olfattiva mancante. Premi Modifica per aggiungerla.',
                            es: 'Sin descripción olfativa aún. Pulsa Editar para añadirla.',
                            de: 'Noch keine Duftbeschreibung. Zum Ergänzen auf Bearbeiten klicken.',
                          })}
                        </p>
                      );
                    }
                    return (
                      <div className="divide-y divide-[#EDEBE9]">
                        {scentRows.map((row, idx) => (
                          <div key={idx} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                            <div className="text-[11px] font-medium uppercase tracking-wider text-[#605E5C]">
                              {row.label ||
                                tr(language, {
                                  ru: 'Профиль аромата',
                                  en: 'Olfactory profile',
                                  it: 'Profilo olfattivo',
                                  es: 'Perfil olfativo',
                                  de: 'Duftprofil',
                                })}
                            </div>
                            <p className="text-sm leading-relaxed text-[#181917]">
                              {row.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {/* 2. Properties, Dosage & IFRA Block (each property on its own row) */}
                <div className="rounded-lg border border-[#EDEBE9] bg-[#FAF9F8] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#605E5C]">
                      {tr(language, {
                        ru: 'Свойства, дозировка и IFRA',
                        en: 'Properties, Dosage & IFRA',
                        it: 'Proprietà, Dosaggio e IFRA',
                        es: 'Propiedades, Dosificación e IFRA',
                        de: 'Eigenschaften, Dosierung & IFRA',
                      })}
                    </span>
                    <a
                      href={parfclubBuyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors"
                    >
                      <span>
                        {tr(language, {
                          ru: 'Купить в магазине ParfClub',
                          en: 'Buy on ParfClub.shop',
                          it: 'Acquista su ParfClub.shop',
                          es: 'Comprar en ParfClub.shop',
                          de: 'Auf ParfClub.shop kaufen',
                        })}
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  {(() => {
                    const propRows = parseStructuredRows(
                      selectedItem.properties || '',
                      PROPERTY_ROW_LABELS,
                      true
                    );
                    if (propRows.length === 0) {
                      return (
                        <p className="text-sm text-[#8A8886]">
                          {tr(language, {
                            ru: 'Свойства не заполнены. Нажмите «Изменить».',
                            en: 'No properties recorded yet. Click Edit to add.',
                            it: 'Nessuna proprietà registrata. Premi Modifica.',
                            es: 'Sin propiedades registradas. Pulsa Editar.',
                            de: 'Noch keine Eigenschaften hinterlegt. Auf Bearbeiten klicken.',
                          })}
                        </p>
                      );
                    }
                    return (
                      <div className="divide-y divide-[#EDEBE9]">
                        {propRows.map((row, idx) => (
                          <div
                            key={idx}
                            className="grid grid-cols-1 sm:grid-cols-[210px_1fr] gap-0.5 sm:gap-3 py-2 first:pt-0 last:pb-0 items-baseline"
                          >
                            {row.label ? (
                              <span className="text-xs font-medium text-[#605E5C]">
                                {row.label}
                              </span>
                            ) : (
                              <span className="text-xs font-medium text-[#605E5C]">
                                {tr(language, {
                                  ru: 'Примечание',
                                  en: 'Note',
                                  it: 'Nota',
                                  es: 'Nota',
                                  de: 'Hinweis',
                                })}
                              </span>
                            )}
                            <span className="text-sm leading-relaxed text-[#181917]">
                              {row.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  {(() => {
                    const ifraStd = resolveIfraStandard({
                      name: selectedItem.name,
                      inciOrCas: selectedItem.inciOrCas,
                    });
                    const limitVal = ifraStd
                      ? ifraStd.category4LimitPercent
                      : selectedItem.ifraLimitPercent;
                    if (!ifraStd && limitVal === undefined) return null;
                    const isBanned =
                      ifraStd?.status === 'prohibited' ||
                      ifraStd?.status === 'eu_banned' ||
                      limitVal === 0;
                    const isExempt =
                      ifraStd?.status === 'exempt_fcf' || ifraStd?.status === 'unrestricted';
                    return (
                      <div
                        className={`mt-2.5 rounded-md border px-3 py-2 text-xs leading-relaxed ${
                          isBanned
                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                            : isExempt
                              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                              : 'border-[#E1DFDD] bg-white text-[#323130]'
                        }`}
                      >
                        <div className="font-semibold flex items-center justify-between gap-2">
                          <span>IFRA 51 (Cat. 4)</span>
                          <span className="font-mono tabular-nums">
                            {isBanned
                              ? tr(language, {
                                  ru: 'Запрещён (0%)',
                                  en: 'Prohibited (0%)',
                                  it: 'Vietato (0%)',
                                  es: 'Prohibido (0%)',
                                  de: 'Verboten (0%)',
                                })
                              : ifraStd?.status === 'exempt_fcf'
                                ? tr(language, {
                                    ru: 'FCF — без лимита 0.4%',
                                    en: 'FCF — exempt',
                                    it: 'FCF — esente',
                                    es: 'FCF — exento',
                                    de: 'FCF — befreit',
                                  })
                                : ifraStd?.status === 'unrestricted'
                                  ? tr(language, {
                                      ru: 'Не ограничен',
                                      en: 'Unrestricted',
                                      it: 'Non limitato',
                                      es: 'Sin límite',
                                      de: 'Nicht beschränkt',
                                    })
                                  : limitVal !== undefined
                                    ? `≤ ${limitVal}%`
                                    : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Dual Personal Ratings (Live Editable) */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#EDEBE9] bg-[#FAF9F8] p-4">
                <RatingScaleInput
                  label={tr(language, {
                    ru: 'Моя оценка: как пахнет',
                    en: 'My rating: How it smells',
                    it: 'La mia valutazione: odore',
                    es: 'Mi valoración: cómo huele',
                    de: 'Meine Bewertung: Dufteindruck',
                  })}
                  value={selectedItem.scentRating}
                  onChange={(val) =>
                    onUpdateLibraryItem({
                      ...selectedItem,
                      scentRating: val,
                      updatedAt: todayIsoDate(),
                    })
                  }
                  accentClass="bg-[#D97706]"
                  icon={<Sparkles className="h-3.5 w-3.5 text-[#D97706]" />}
                />
                <RatingScaleInput
                  label={tr(language, {
                    ru: 'Моя оценка: для будущих идей',
                    en: 'My rating: For future ideas & formulas',
                    it: 'La mia valutazione: per idee future',
                    es: 'Mi valoración: para ideas futuras',
                    de: 'Meine Bewertung: für künftige Ideen',
                  })}
                  value={selectedItem.futureIdeasRating}
                  onChange={(val) =>
                    onUpdateLibraryItem({
                      ...selectedItem,
                      futureIdeasRating: val,
                      updatedAt: todayIsoDate(),
                    })
                  }
                  accentClass="bg-[var(--theme-accent)]"
                  icon={<Lightbulb className="h-3.5 w-3.5 text-[var(--theme-accent)]" />}
                />
              </div>

              {/* Personal Notes Section */}
              <div className="border-t border-[#EDEBE9] pt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <NotebookPen className="h-4 w-4 text-[var(--theme-accent)]" />
                    <h3 className="text-base font-semibold text-[#181917]">
                      {tr(language, {
                        ru: 'Мои заметки по ингредиенту',
                        en: 'My Notes & Observations',
                        it: 'Le Mie Note sull’Ingrediente',
                        es: 'Mis Notas y Observaciones',
                        de: 'Meine Notizen zum Rohstoff',
                      })}
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-[#605E5C]">
                      ({selectedItem.notes.length})
                    </span>
                  </div>
                </div>

                {/* Add Note Form */}
                <form
                  onSubmit={handleAddNote}
                  className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="date"
                      value={newNoteDate}
                      onChange={(e) => setNewNoteDate(e.target.value)}
                      className="rounded-lg border border-[#D2D0CE] bg-white px-2.5 py-1.5 font-mono text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none sm:w-36 shrink-0"
                    />
                    <input
                      type="text"
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      placeholder={tr(language, {
                        ru: 'Запишите заметку, идею сочетания, результат теста разведения...',
                        en: 'Write a personal note, pairing idea, dilution test...',
                        it: 'Scrivi una nota personale, un’idea di accordo, un test di diluizione...',
                        es: 'Escribe una nota personal, idea de acorde, prueba de dilución...',
                        de: 'Persönliche Notiz, Akkord-Idee oder Verdünnungstest festhalten...',
                      })}
                      className="flex-1 rounded-lg border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs text-[#181917] placeholder:text-[#797775] focus:border-[var(--theme-accent)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!newNoteText.trim()}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--theme-accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-40 shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>
                        {tr(language, {
                          ru: 'Добавить',
                          en: 'Add Note',
                          it: 'Aggiungi',
                          es: 'Añadir',
                          de: 'Hinzufügen',
                        })}
                      </span>
                    </button>
                  </div>
                </form>

                {/* Notes List */}
                {selectedItem.notes.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#797775]">
                    {tr(language, {
                      ru: 'Заметок пока нет. Добавьте первую запись выше.',
                      en: 'No personal notes yet. Add your first observation above.',
                      it: 'Nessuna nota ancora. Aggiungi la prima osservazione sopra.',
                      es: 'Aún no hay notas personales. Añade tu primera observación arriba.',
                      de: 'Noch keine Notizen vorhanden. Fügen Sie oben die erste hinzu.',
                    })}
                  </p>
                ) : (
                  <div className="divide-y divide-[#EDEBE9]">
                    {selectedItem.notes.map((note) => {
                      const isEditing = editingNoteId === note.id;
                      return (
                        <div key={note.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] tabular-nums text-[#605E5C]">
                              {note.date}
                            </span>
                            <div className="flex items-center gap-1">
                              {!isEditing && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingNoteId(note.id);
                                    setEditingNoteText(note.text);
                                  }}
                                  className="rounded p-1 text-[#797775] hover:bg-[#F3F2F1] hover:text-[#181917]"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteNote(note.id)}
                                className="rounded p-1 text-[#797775] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={editingNoteText}
                                onChange={(e) => setEditingNoteText(e.target.value)}
                                className="flex-1 rounded-lg border border-[var(--theme-accent)] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveEditedNote(note.id)}
                                className="rounded-lg bg-[var(--theme-accent)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                              >
                                {tr(language, {
                                  ru: 'Сохранить',
                                  en: 'Save',
                                  it: 'Salva',
                                  es: 'Guardar',
                                  de: 'Speichern',
                                })}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingNoteId(null)}
                                className="rounded-lg border border-[#D2D0CE] px-2.5 py-1.5 text-xs text-[#605E5C] hover:bg-[#F3F2F1]"
                              >
                                {tr(language, {
                                  ru: 'Отмена',
                                  en: 'Cancel',
                                  it: 'Annulla',
                                  es: 'Cancelar',
                                  de: 'Abbrechen',
                                })}
                              </button>
                            </div>
                          ) : (
                            <p className="whitespace-pre-line text-sm leading-relaxed text-[#323130]">
                              {note.text}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Formulas With Highest Share of This Material */}
              <div className="border-t border-[#EDEBE9] pt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FlaskConical className="h-4 w-4 text-[var(--theme-accent)]" />
                    <h3 className="text-base font-semibold text-[#181917]">
                      {tr(language, {
                        ru: 'Формулы, где используется больше всего',
                        en: 'Formulas With Highest Dosage',
                        it: 'Formule con dosaggio più alto',
                        es: 'Fórmulas con mayor proporción',
                        de: 'Formeln mit höchster Dosierung',
                      })}
                    </h3>
                    {(topStarterFormulaHits.length > 0 || topProjectFormulaHits.length > 0) && (
                      <span className="font-mono text-xs tabular-nums text-[#605E5C]">
                        ({topProjectFormulaHits.length + topStarterFormulaHits.length})
                      </span>
                    )}
                  </div>
                  {topStarterFormulaHits.length > 0 && (
                    <span className="text-[11px] text-[#605E5C]">
                      {tr(language, {
                        ru: 'Отсортировано по % в концентрате',
                        en: 'Sorted by % in concentrate',
                        it: 'Ordinate per % nel concentrato',
                        es: 'Ordenadas por % en concentrado',
                        de: 'Sortiert nach % im Konzentrat',
                      })}
                    </span>
                  )}
                </div>

                {topProjectFormulaHits.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#605E5C]">
                      {tr(language, {
                        ru: 'Ваши проекты',
                        en: 'Your Projects',
                        it: 'I tuoi progetti',
                        es: 'Tus proyectos',
                        de: 'Eigene Projekte',
                      })}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {topProjectFormulaHits.map((hit) => (
                        <button
                          key={hit.project.id}
                          type="button"
                          onClick={() => onOpenProjectFormula?.(hit.project.id)}
                          disabled={!onOpenProjectFormula}
                          className="group flex items-center justify-between gap-3 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-2 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-white disabled:cursor-default"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded border border-[#D2D0CE] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#323130]">
                                {hit.project.code}
                              </span>
                              <span className="truncate text-xs font-semibold text-[#181917] group-hover:text-[var(--theme-accent)]">
                                {hit.project.title}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#605E5C] truncate">
                              {hit.matchedComponentName} · {hit.weightGrams} {gUnit}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${
                                hit.rankInFormula === 1
                                  ? 'bg-[#FEF3C7] text-[#92400E]'
                                  : 'bg-[#EDEBE9] text-[#4B4E49]'
                              }`}
                            >
                              №{hit.rankInFormula}/{hit.totalComponents}
                            </span>
                            <span className="font-mono text-xs font-bold tabular-nums text-[var(--theme-accent)]">
                              {formatPercent(hit.sharePercent)}
                            </span>
                            {onOpenProjectFormula && (
                              <ArrowUpRight className="h-3.5 w-3.5 text-[#797775] group-hover:text-[var(--theme-accent)]" />
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {topStarterFormulaHits.length === 0 && topProjectFormulaHits.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#E1DFDD] bg-[#FAF9F8] px-3.5 py-3 text-xs text-[#605E5C]">
                    {tr(language, {
                      ru: 'Этот материал пока не встречается в готовых формулах и скетчах каталога.',
                      en: 'This material has not been matched in starter formulas or sketches yet.',
                      it: 'Questo materiale non compare ancora nelle formule pronte.',
                      es: 'Este material aún no aparece en las fórmulas listas.',
                      de: 'Dieser Rohstoff kommt in den hinterlegten Formeln noch nicht vor.',
                    })}
                  </p>
                ) : (
                  topStarterFormulaHits.length > 0 && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 gap-1.5">
                        {topStarterFormulaHits.slice(0, formulasVisibleLimit).map((hit) => {
                          const { formula } = hit;
                          const isTopLead = hit.rankInFormula === 1;
                          return (
                            <button
                              key={formula.id}
                              type="button"
                              onClick={() => onOpenStarterFormula?.(formula.id)}
                              disabled={!onOpenStarterFormula}
                              className="group flex items-center justify-between gap-3 rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3 py-2 text-left transition-colors hover:border-[var(--theme-accent)] hover:bg-white disabled:cursor-default"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="truncate text-xs font-semibold text-[#181917] group-hover:text-[var(--theme-accent)]">
                                    {formula.title[language]}
                                  </span>
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#605E5C]">
                                  <span className="font-medium text-[#323130]">
                                    {getFormulaSourceLabel(formula.source, language)}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {formula.kind === 'accord'
                                      ? tr(language, {
                                          ru: formula.source === 'ParfClub' ? 'Скетч' : 'Аккорд',
                                          en: formula.source === 'ParfClub' ? 'Sketch' : 'Accord',
                                          it: 'Accordo',
                                          es: 'Acorde',
                                          de: 'Akkord',
                                        })
                                      : tr(language, {
                                          ru: 'Композиция',
                                          en: 'Perfume',
                                          it: 'Profumo',
                                          es: 'Perfume',
                                          de: 'Parfüm',
                                        })}
                                  </span>
                                  {hit.matchedComponentName.toLowerCase() !==
                                    selectedItem.name.toLowerCase() && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="truncate max-w-[220px]">
                                        {hit.matchedComponentName}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span
                                  className={`rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${
                                    isTopLead
                                      ? 'bg-[#FEF3C7] text-[#92400E]'
                                      : 'bg-[#EDEBE9] text-[#4B4E49]'
                                  }`}
                                  title={tr(language, {
                                    ru: `Позиция по доле в формуле (${hit.rankInFormula} из ${hit.totalComponents})`,
                                    en: `Dosage rank in formula (${hit.rankInFormula} of ${hit.totalComponents})`,
                                    it: `Posizione per dosaggio (${hit.rankInFormula}/${hit.totalComponents})`,
                                    es: `Posición por dosis (${hit.rankInFormula}/${hit.totalComponents})`,
                                    de: `Dosierungsrang (${hit.rankInFormula}/${hit.totalComponents})`,
                                  })}
                                >
                                  №{hit.rankInFormula}/{hit.totalComponents}
                                </span>
                                <span className="min-w-[50px] text-right font-mono text-xs font-bold tabular-nums text-[var(--theme-accent)]">
                                  {formatPercent(hit.sharePercent)}
                                </span>
                                {onOpenStarterFormula && (
                                  <ArrowUpRight className="h-3.5 w-3.5 text-[#797775] group-hover:text-[var(--theme-accent)]" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {topStarterFormulaHits.length > formulasVisibleLimit && (
                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => setFormulasVisibleLimit((prev) => prev + 12)}
                            className="rounded-lg border border-[#D2D0CE] bg-white px-3 py-1 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
                          >
                            {tr(language, {
                              ru: `Показать ещё (${Math.min(12, topStarterFormulaHits.length - formulasVisibleLimit)})`,
                              en: `Show ${Math.min(12, topStarterFormulaHits.length - formulasVisibleLimit)} more`,
                              it: `Mostra altri ${Math.min(12, topStarterFormulaHits.length - formulasVisibleLimit)}`,
                              es: `Mostrar ${Math.min(12, topStarterFormulaHits.length - formulasVisibleLimit)} más`,
                              de: `${Math.min(12, topStarterFormulaHits.length - formulasVisibleLimit)} weitere zeigen`,
                            })}
                          </button>
                          {formulasVisibleLimit < Math.min(30, topStarterFormulaHits.length) && (
                            <span className="text-[11px] text-[#797775]">
                              {tr(language, {
                                ru: `Всего найдено: ${topStarterFormulaHits.length}`,
                                en: `Total matches: ${topStarterFormulaHits.length}`,
                                it: `Totale: ${topStarterFormulaHits.length}`,
                                es: `Total: ${topStarterFormulaHits.length}`,
                                de: `Gesamt: ${topStarterFormulaHits.length}`,
                              })}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
