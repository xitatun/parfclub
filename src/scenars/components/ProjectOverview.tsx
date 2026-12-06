import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  ImagePlus,
  Link2,
  Maximize2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { countProjectWords, createEmptyProjectBible } from '../data/sampleProject';
import {
  Project,
  ProjectBible,
  ProjectNoteSection,
  ProjectReference,
} from '../types/scenario';
import { importImageFile } from '../utils/imageImport';
import { ScenarsRibbonPortal } from './ScenarsRibbonPortal';

interface ProjectOverviewProps {
  project: Project;
  onUpdateProjectMeta: (patch: Partial<Pick<Project, 'title' | 'genre' | 'logline'>>) => void;
  onUpdateProjectBible: (patch: Partial<Omit<ProjectBible, 'sections' | 'references'>>) => void;
  onAddNoteSection: (
    initial?: Partial<Pick<ProjectNoteSection, 'title' | 'category' | 'content'>>
  ) => ProjectNoteSection;
  onUpdateNoteSection: (
    sectionId: string,
    patch: Partial<Omit<ProjectNoteSection, 'id'>>
  ) => void;
  onDeleteNoteSection: (sectionId: string) => void;
  onMoveNoteSection: (sectionId: string, direction: 'up' | 'down') => void;
  onAddReference: (ref: Omit<ProjectReference, 'id' | 'createdAt'>) => ProjectReference;
  onUpdateReference: (
    refId: string,
    patch: Partial<Omit<ProjectReference, 'id' | 'createdAt'>>
  ) => void;
  onDeleteReference: (refId: string) => void;
  onOpenScript: () => void;
  onOpenExport: () => void;
  onDeleteProject: () => void;
}

const NOTE_CATEGORY_OPTIONS = [
  'Лор',
  'Сюжет',
  'Таймлайн',
  'Механики',
  'Персонажи и связи',
  'Арт и звук',
  'Задачи',
  'Заметка',
];

const REFERENCE_CATEGORIES = [
  'Атмосфера',
  'Локация',
  'Персонаж',
  'UI и стиль',
  'Звук и музыка',
  'Сюжет',
  'Другое',
];

type CoreFieldKey = keyof Omit<ProjectBible, 'sections' | 'references'>;

const CORE_FIELDS: Array<{
  key: CoreFieldKey;
  anchorId: string;
  title: string;
  hint: string;
  placeholder: string;
  rows: number;
  defaultRefCategory: string;
}> = [
  {
    key: 'premise',
    anchorId: 'sec_premise',
    title: 'Концепция и главная идея',
    hint: 'О чём эта история, какой центральный конфликт и в чём главная изюминка проекта.',
    placeholder:
      'Опишите задумку простыми словами: кто протагонист, с какой проблемой он сталкивается и что делает эту историю особенной...',
    rows: 4,
    defaultRefCategory: 'Сюжет',
  },
  {
    key: 'worldLore',
    anchorId: 'sec_world',
    title: 'Мир, сеттинг и лор',
    hint: 'Место действия, эпоха, правила мира, география, важные локации и атмосфера.',
    placeholder:
      'Расскажите о мире игры: где и когда происходят события, какие законы, технологии или традиции в нём действуют...',
    rows: 5,
    defaultRefCategory: 'Локация',
  },
  {
    key: 'plotOutline',
    anchorId: 'sec_plot',
    title: 'Сюжетная структура, акты и концовки',
    hint: 'Общая дуга истории от завязки до финала: акты, поворотные точки и возможные концовки.',
    placeholder:
      'Акт I — завязка...\nАкт II — развитие конфликта...\nАкт III — кульминация и варианты финалов...',
    rows: 6,
    defaultRefCategory: 'Сюжет',
  },
  {
    key: 'gameplayNotes',
    anchorId: 'sec_gameplay',
    title: 'Механики, выборы и система переменных',
    hint: 'Как работают ветвления, какие параметры отслеживаются и как решения игрока меняют события.',
    placeholder:
      'Опишите роль ключевых выборов, проверок условий, скрытых счётчиков и способов прохождения...',
    rows: 4,
    defaultRefCategory: 'UI и стиль',
  },
  {
    key: 'visualAudio',
    anchorId: 'sec_visual',
    title: 'Визуальный стиль, звук и референсы',
    hint: 'Цветовая палитра, визуальные ориентиры, музыка, звуковой дизайн и подача текста.',
    placeholder:
      'Какие фильмы, книги или игры служат ориентиром? Какие цвета, звуки и музыка задают настроение...',
    rows: 4,
    defaultRefCategory: 'Атмосфера',
  },
  {
    key: 'targetAudience',
    anchorId: 'sec_format',
    title: 'Формат, аудитория и тон повествования',
    hint: 'Платформа, хронометраж, возрастной рейтинг, язык и интонация диалогов.',
    placeholder:
      'Например: интерактивная новелла на 30–40 минут, сдержанный кинематографичный тон без лишнего пафоса...',
    rows: 3,
    defaultRefCategory: 'Другое',
  },
];

const GENERAL_TARGET = '__general__';

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function ProjectOverview({
  project,
  onUpdateProjectMeta,
  onUpdateProjectBible,
  onAddNoteSection,
  onUpdateNoteSection,
  onDeleteNoteSection,
  onMoveNoteSection,
  onAddReference,
  onUpdateReference,
  onDeleteReference,
  onOpenScript,
  onOpenExport,
  onDeleteProject,
}: ProjectOverviewProps) {
  const bible = useMemo(
    () => ({
      ...createEmptyProjectBible(),
      ...(project.bible ?? {}),
      sections: project.bible?.sections ?? [],
      references: project.bible?.references ?? [],
    }),
    [project.bible]
  );

  const [activeAnchor, setActiveAnchor] = useState<string>('sec_passport');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteProjectArmed, setDeleteProjectArmed] = useState(false);
  const [confirmDeleteRefId, setConfirmDeleteRefId] = useState<string | null>(null);

  // References state
  const [galleryScope, setGalleryScope] = useState<'all' | 'general'>('all');
  const [refFilterCategory, setRefFilterCategory] = useState<string>('Все');
  const [refError, setRefError] = useState<{ target: string; message: string } | null>(null);
  const [draggingTarget, setDraggingTarget] = useState<string | null>(null);
  const [linkFormTarget, setLinkFormTarget] = useState<string | null>(null);
  const [linkTitleDraft, setLinkTitleDraft] = useState('');
  const [linkUrlDraft, setLinkUrlDraft] = useState('');
  const [linkCategoryDraft, setLinkCategoryDraft] = useState(REFERENCE_CATEGORIES[0]);
  const [linkNoteDraft, setLinkNoteDraft] = useState('');
  const [previewImageRef, setPreviewImageRef] = useState<ProjectReference | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const refFileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetSectionRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!previewImageRef) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewImageRef(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewImageRef]);

  const sectionLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of CORE_FIELDS) {
      map.set(f.key, f.title);
    }
    for (const sec of bible.sections) {
      map.set(sec.id, sec.title.trim() || 'Свой раздел');
    }
    return map;
  }, [bible.sections]);

  const sectionOptions = useMemo(
    () => [
      { value: '', label: 'Общие референсы проекта' },
      ...CORE_FIELDS.map((f, idx) => ({ value: f.key, label: `0${idx + 1}. ${f.title}` })),
      ...bible.sections.map((s) => ({
        value: s.id,
        label: `Раздел: ${s.title.trim() || 'Без названия'}`,
      })),
    ],
    [bible.sections]
  );

  const refsBySection = useMemo(() => {
    const map = new Map<string, ProjectReference[]>();
    const general: ProjectReference[] = [];
    for (const r of bible.references) {
      if (r.sectionId && sectionLabelMap.has(r.sectionId)) {
        const list = map.get(r.sectionId) ?? [];
        list.push(r);
        map.set(r.sectionId, list);
      } else {
        general.push(r);
      }
    }
    return { bySection: map, general };
  }, [bible.references, sectionLabelMap]);

  const stats = useMemo(() => {
    const scriptWords = countProjectWords(project);
    let dossierWords =
      countWords(project.title) + countWords(project.genre) + countWords(project.logline);
    let filledCoreCount = 0;

    for (const f of CORE_FIELDS) {
      const val = bible[f.key] ?? '';
      if (val.trim()) filledCoreCount += 1;
      dossierWords += countWords(val);
    }

    for (const sec of bible.sections) {
      dossierWords += countWords(sec.title) + countWords(sec.content);
    }

    for (const r of bible.references) {
      dossierWords += countWords(r.title) + countWords(r.note);
    }

    return {
      scriptWords,
      dossierWords,
      filledCoreCount,
      customSectionsCount: bible.sections.length,
      referencesCount: bible.references.length,
    };
  }, [project, bible]);

  const scrollToAnchor = (anchorId: string) => {
    setActiveAnchor(anchorId);
    const container = scrollContainerRef.current;
    if (!container) return;
    const el = container.querySelector<HTMLElement>(`[data-anchor="${anchorId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleAddCustomSection = (presetTitle?: string, presetCategory?: string) => {
    const created = onAddNoteSection({
      title: presetTitle || 'Новый раздел проекта',
      category: presetCategory || 'Заметка',
      content: '',
    });
    const anchor = `custom_${created.id}`;
    setActiveAnchor(anchor);
    setTimeout(() => {
      const container = scrollContainerRef.current;
      const el = container?.querySelector<HTMLElement>(`[data-anchor="${anchor}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const input = el.querySelector<HTMLInputElement>('input[data-role="section-title"]');
        input?.focus();
      }
    }, 40);
  };

  const getDefaultCategoryForSection = (sectionId?: string): string => {
    const core = CORE_FIELDS.find((f) => f.key === sectionId);
    if (core) return core.defaultRefCategory;
    return REFERENCE_CATEGORIES[0];
  };

  const triggerImageUpload = (sectionId?: string) => {
    uploadTargetSectionRef.current = sectionId;
    refFileInputRef.current?.click();
  };

  const openLinkForm = (targetKey: string, sectionId?: string) => {
    if (linkFormTarget === targetKey) {
      setLinkFormTarget(null);
      return;
    }
    setLinkFormTarget(targetKey);
    setLinkTitleDraft('');
    setLinkUrlDraft('');
    setLinkNoteDraft('');
    setLinkCategoryDraft(getDefaultCategoryForSection(sectionId));
    setRefError(null);
  };

  const handleImportReferenceFiles = async (files: FileList | File[], sectionId?: string) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    const targetKey = sectionId ?? GENERAL_TARGET;
    setRefError(null);

    const defaultCategory = getDefaultCategoryForSection(sectionId);

    for (const file of list) {
      try {
        const imported = await importImageFile(file, {
          maxWidth: 1200,
          maxHeight: 900,
          quality: 0.84,
        });
        const cleanName = file.name.replace(/\.[^.]+$/, '').trim() || 'Изображение-референс';
        onAddReference({
          sectionId,
          kind: 'image',
          title: cleanName,
          category: defaultCategory,
          note: '',
          imageDataUrl: imported.dataUrl,
        });
      } catch (err) {
        setRefError({
          target: targetKey,
          message: err instanceof Error ? err.message : 'Не удалось загрузить файл изображения.',
        });
      }
    }
  };

  const handlePasteInSection = async (
    e: React.ClipboardEvent<HTMLElement>,
    sectionId?: string
  ) => {
    const items = Array.from(e.clipboardData?.items ?? []);
    const imageFiles: File[] = [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) imageFiles.push(file);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      e.stopPropagation();
      await handleImportReferenceFiles(imageFiles, sectionId);
    }
  };

  const handleSaveLinkReference = (e: React.FormEvent, sectionId?: string) => {
    e.preventDefault();
    const targetKey = sectionId ?? GENERAL_TARGET;
    const normalizedUrl = normalizeUrl(linkUrlDraft);
    if (!normalizedUrl) {
      setRefError({
        target: targetKey,
        message: 'Укажите ссылку на референс (например, Pinterest, ArtStation или YouTube).',
      });
      return;
    }
    let fallbackTitle = normalizedUrl;
    try {
      const u = new URL(normalizedUrl);
      fallbackTitle = u.hostname.replace(/^www\./, '');
    } catch {
      // keep raw
    }

    onAddReference({
      sectionId,
      kind: 'link',
      title: linkTitleDraft.trim() || fallbackTitle,
      category: linkCategoryDraft,
      note: linkNoteDraft.trim(),
      url: normalizedUrl,
    });
    setLinkTitleDraft('');
    setLinkUrlDraft('');
    setLinkNoteDraft('');
    setLinkFormTarget(null);
    setRefError(null);
  };

  const galleryBaseRefs = useMemo(
    () => (galleryScope === 'general' ? refsBySection.general : bible.references),
    [galleryScope, refsBySection.general, bible.references]
  );

  const availableRefCategories = useMemo(() => {
    const used = new Set<string>();
    for (const r of galleryBaseRefs) {
      if (r.category) used.add(r.category);
    }
    return ['Все', ...REFERENCE_CATEGORIES.filter((c) => used.has(c))];
  }, [galleryBaseRefs]);

  const filteredGalleryRefs = useMemo(() => {
    if (refFilterCategory === 'Все') return galleryBaseRefs;
    return galleryBaseRefs.filter((r) => r.category === refFilterCategory);
  }, [galleryBaseRefs, refFilterCategory]);

  const renderLinkForm = (targetKey: string, sectionId?: string) => (
    <form
      onSubmit={(e) => handleSaveLinkReference(e, sectionId)}
      className="rounded-lg border border-[#D2D0CE] bg-white p-3.5 space-y-2.5"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#181917]">
          {sectionId
            ? `Ссылка для раздела «${sectionLabelMap.get(sectionId) ?? 'Раздел'}»`
            : 'Новая ссылка-референс'}
        </span>
        <button
          type="button"
          onClick={() => setLinkFormTarget(null)}
          aria-label="Закрыть форму ссылки"
          className="p-1 rounded text-[#605E5C] hover:text-[#181917]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          type="text"
          value={linkTitleDraft}
          onChange={(e) => setLinkTitleDraft(e.target.value)}
          placeholder="Название (напр. Мудборд маяка)"
          className="sm:col-span-2 rounded-md border border-[#D2D0CE] bg-[#FAF9F8] px-3 py-1.5 text-xs text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
        />
        <select
          aria-label="Категория референса"
          value={linkCategoryDraft}
          onChange={(e) => setLinkCategoryDraft(e.target.value)}
          className="rounded-md border border-[#D2D0CE] bg-[#FAF9F8] px-2.5 py-1.5 text-xs text-[#323130] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
        >
          {REFERENCE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <input
        type="text"
        value={linkUrlDraft}
        onChange={(e) => setLinkUrlDraft(e.target.value)}
        placeholder="https://..."
        className="w-full rounded-md border border-[#D2D0CE] bg-[#FAF9F8] px-3 py-1.5 text-xs font-mono text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
      />
      <input
        type="text"
        value={linkNoteDraft}
        onChange={(e) => setLinkNoteDraft(e.target.value)}
        placeholder="Комментарий: что именно нравится или хочется взять в игру"
        className="w-full rounded-md border border-[#D2D0CE] bg-[#FAF9F8] px-3 py-1.5 text-xs text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
      />
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setLinkFormTarget(null)}
          className="px-3 py-1.5 text-xs text-[#605E5C] hover:text-[#181917]"
        >
          Отмена
        </button>
        <button
          type="submit"
          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md transition-colors"
        >
          Сохранить ссылку
        </button>
      </div>
    </form>
  );

  const renderReferenceCard = (
    item: ProjectReference,
    options?: { showSectionSelector?: boolean; surface?: 'white' | 'tinted' }
  ) => {
    const showSectionSelector = options?.showSectionSelector ?? false;
    const cardBg = options?.surface === 'white' ? 'bg-white' : 'bg-[#FAF9F8]';
    const currentSectionValue =
      item.sectionId && sectionLabelMap.has(item.sectionId) ? item.sectionId : '';

    return (
      <div
        key={item.id}
        className={`rounded-lg border border-[#E1DFDD] ${cardBg} overflow-hidden flex flex-col`}
      >
        {item.kind === 'image' && item.imageDataUrl && (
          <div className="relative group bg-[#EAE9E7] aspect-[16/10] overflow-hidden border-b border-[#E1DFDD]">
            <img
              src={item.imageDataUrl}
              alt={item.title || 'Референс'}
              referrerPolicy="no-referrer"
              onClick={() => setPreviewImageRef(item)}
              className="w-full h-full object-cover cursor-pointer transition-transform duration-200 group-hover:scale-[1.02]"
            />
            <button
              type="button"
              onClick={() => setPreviewImageRef(item)}
              aria-label="Открыть картинку крупно"
              title="Открыть крупно"
              className="absolute right-2 bottom-2 rounded-md bg-[#181917]/70 p-1.5 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#181917]"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="p-3 space-y-2 flex-1 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <select
              aria-label="Категория референса"
              value={REFERENCE_CATEGORIES.includes(item.category) ? item.category : 'Другое'}
              onChange={(e) => onUpdateReference(item.id, { category: e.target.value })}
              className="rounded border border-[#D2D0CE] bg-white px-2 py-1 text-[11px] font-medium text-[#323130] focus:outline-none focus:border-[var(--theme-accent)]"
            >
              {REFERENCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {confirmDeleteRefId === item.id ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteReference(item.id);
                    setConfirmDeleteRefId(null);
                  }}
                  className="text-[11px] font-medium text-[#B91C1C] hover:underline"
                >
                  Удалить
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteRefId(null)}
                  className="text-[11px] text-[#605E5C] hover:text-[#181917]"
                >
                  Отмена
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteRefId(item.id)}
                aria-label="Удалить референс"
                title="Удалить референс"
                className="p-1 rounded text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {showSectionSelector && (
            <div className="flex items-center gap-1.5 text-[11px] text-[#605E5C]">
              <span className="shrink-0">Раздел:</span>
              <select
                aria-label="Привязка к разделу"
                value={currentSectionValue}
                onChange={(e) =>
                  onUpdateReference(item.id, {
                    sectionId: e.target.value || undefined,
                  })
                }
                className="min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white px-2 py-0.5 text-[11px] text-[#323130] focus:outline-none focus:border-[var(--theme-accent)] truncate"
              >
                {sectionOptions.map((opt) => (
                  <option key={opt.value || GENERAL_TARGET} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <input
            type="text"
            value={item.title}
            onChange={(e) => onUpdateReference(item.id, { title: e.target.value })}
            placeholder="Название референса"
            className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
          />

          {item.kind === 'link' && item.url && (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={item.url}
                onChange={(e) => onUpdateReference(item.id, { url: e.target.value })}
                aria-label="URL ссылки"
                className="flex-1 min-w-0 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-[11px] font-mono text-[#4B4E49] focus:outline-none focus:border-[var(--theme-accent)]"
              />
              <a
                href={normalizeUrl(item.url)}
                target="_blank"
                rel="noreferrer"
                title="Открыть ссылку в новой вкладке"
                className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-[11px] font-medium text-[var(--theme-accent)] hover:bg-[#F3F2F1] shrink-0"
              >
                <span>Открыть</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          <textarea
            rows={2}
            value={item.note}
            onChange={(e) => onUpdateReference(item.id, { note: e.target.value })}
            placeholder="Заметка: свет, палитра, настроение, деталь..."
            className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs leading-relaxed text-[#323130] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)] resize-y"
          />
        </div>
      </div>
    );
  };

  const renderSectionAttachments = (
    sectionId: string,
    cardSurface: 'white' | 'tinted' = 'tinted'
  ) => {
    const sectionRefs = refsBySection.bySection.get(sectionId) ?? [];
    const isLinkOpen = linkFormTarget === sectionId;
    const isDragging = draggingTarget === sectionId;
    const localError = refError?.target === sectionId ? refError.message : null;

    return (
      <div className="pt-1.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#605E5C]">
            <span className="font-medium text-[#323130]">Референсы раздела</span>
            {sectionRefs.length > 0 ? (
              <span className="font-mono tabular-nums text-[#787A74]">
                · {sectionRefs.length} шт.
              </span>
            ) : (
              <span className="text-[#8B8D87]">· перетащите картинку или вставьте Ctrl+V</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => triggerImageUpload(sectionId)}
              className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#252423] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors whitespace-nowrap"
            >
              <ImagePlus className="w-3 h-3" />
              Картинка
            </button>
            <button
              type="button"
              onClick={() => openLinkForm(sectionId, sectionId)}
              className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                isLinkOpen
                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : 'border-[#D2D0CE] bg-white text-[#252423] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]'
              }`}
            >
              <Link2 className="w-3 h-3" />
              Ссылка
            </button>
          </div>
        </div>

        {isDragging && (
          <div className="rounded-lg border border-dashed border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]/50 px-3 py-2 text-xs text-[var(--theme-accent)] font-medium">
            Отпустите файл, чтобы прикрепить референс к этому разделу
          </div>
        )}

        {localError && (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs text-[#B91C1C]">
            {localError}
          </div>
        )}

        {isLinkOpen && renderLinkForm(sectionId, sectionId)}

        {sectionRefs.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {sectionRefs.map((item) =>
              renderReferenceCard(item, { surface: cardSurface })
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 flex min-w-0 h-full overflow-hidden bg-[#EAE9E7]">
      <ScenarsRibbonPortal>
        <div className="flex items-center justify-between gap-4 w-full min-w-max py-0.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleAddCustomSection()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Добавить свой раздел
            </button>

            <button
              type="button"
              onClick={() => {
                scrollToAnchor('sec_references');
                triggerImageUpload(undefined);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] rounded transition-colors whitespace-nowrap"
            >
              <ImagePlus className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
              Прикрепить референс
            </button>

            <button
              type="button"
              onClick={onOpenScript}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] rounded transition-colors whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
              Перейти к сценарию
            </button>

            <button
              type="button"
              onClick={onOpenExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] rounded transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#605E5C]" />
              Экспорт документа
            </button>

            <button
              type="button"
              onClick={() => {
                if (!deleteProjectArmed) {
                  setDeleteProjectArmed(true);
                  return;
                }
                setDeleteProjectArmed(false);
                onDeleteProject();
              }}
              onBlur={() => setDeleteProjectArmed(false)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                deleteProjectArmed
                  ? 'text-white bg-[#B91C1C] border-[#B91C1C] hover:bg-[#991B1B]'
                  : 'text-[#B91C1C] bg-white border-[#D2D0CE] hover:bg-[#FEF2F2] hover:border-[#B91C1C]'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              {deleteProjectArmed ? 'Точно удалить?' : 'Удалить проект'}
            </button>
          </div>

          <span className="text-xs text-[#605E5C] font-mono tabular-nums">
            Референсов: {stats.referencesCount} · Слов в описании: {stats.dossierWords}
          </span>
        </div>
      </ScenarsRibbonPortal>

      {/* Hidden multi-image file input shared across general & section upload buttons */}
      <input
        ref={refFileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files) {
            void handleImportReferenceFiles(e.target.files, uploadTargetSectionRef.current);
          }
          uploadTargetSectionRef.current = undefined;
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Left Outline Navigation Sidebar */}
      <aside className="w-72 sm:w-80 shrink-0 border-r border-[#E1DFDD] bg-[#FAF9F8] flex flex-col">
        <div className="p-4 border-b border-[#E1DFDD] bg-[#F3F2F1] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#181917]">О проекте</h2>
            <p className="text-xs text-[#605E5C] tabular-nums mt-0.5">
              Разделов: {stats.filledCoreCount}/{CORE_FIELDS.length}
              {stats.referencesCount > 0 ? ` · Реф.: ${stats.referencesCount}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleAddCustomSection()}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Раздел
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          <div className="space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold text-[#605E5C]">
              Основные разделы
            </div>

            <button
              type="button"
              onClick={() => scrollToAnchor('sec_passport')}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                activeAnchor === 'sec_passport'
                  ? 'bg-[var(--theme-accent-soft)] text-[#181917] font-semibold'
                  : 'text-[#323130] hover:bg-white'
              }`}
            >
              <span className="truncate">Название, жанр и логлайн</span>
              <span className="font-mono text-[10.5px] text-[#605E5C] shrink-0">00</span>
            </button>

            {CORE_FIELDS.map((field, idx) => {
              const filled = Boolean((bible[field.key] ?? '').trim());
              const refCount = refsBySection.bySection.get(field.key)?.length ?? 0;
              const isSelected = activeAnchor === field.anchorId;
              return (
                <button
                  key={field.key}
                  type="button"
                  onClick={() => scrollToAnchor(field.anchorId)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-[var(--theme-accent-soft)] text-[#181917] font-semibold'
                      : 'text-[#323130] hover:bg-white'
                  }`}
                >
                  <span className="truncate">{field.title}</span>
                  <span className="font-mono text-[10.5px] tabular-nums shrink-0 flex items-center gap-1.5">
                    {refCount > 0 && (
                      <span className="text-[#605E5C]">{refCount} реф. ·</span>
                    )}
                    <span
                      className={
                        filled || refCount > 0
                          ? 'text-[var(--theme-accent)] font-semibold'
                          : 'text-[#A19F9D]'
                      }
                    >
                      0{idx + 1}
                    </span>
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => scrollToAnchor('sec_references')}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                activeAnchor === 'sec_references'
                  ? 'bg-[var(--theme-accent-soft)] text-[#181917] font-semibold'
                  : 'text-[#323130] hover:bg-white'
              }`}
            >
              <span className="truncate">Референсы и мудборд</span>
              <span
                className={`font-mono text-[10.5px] tabular-nums shrink-0 ${
                  stats.referencesCount > 0
                    ? 'text-[var(--theme-accent)] font-semibold'
                    : 'text-[#A19F9D]'
                }`}
              >
                {stats.referencesCount}
              </span>
            </button>
          </div>

          <div className="space-y-1.5 border-t border-[#E1DFDD] pt-3">
            <div className="px-2 flex items-center justify-between text-[11px] font-semibold text-[#605E5C]">
              <span>Свои разделы ({bible.sections.length})</span>
              <button
                type="button"
                onClick={() => handleAddCustomSection()}
                className="text-[var(--theme-accent)] hover:underline font-medium"
              >
                + Добавить
              </button>
            </div>

            {bible.sections.length === 0 ? (
              <p className="px-2 text-[11.5px] leading-relaxed text-[#787A74]">
                Создайте свои заметки: таймлайн, фракции, правила мира, ссылки или чеклист задач.
              </p>
            ) : (
              <div className="space-y-1">
                {bible.sections.map((sec) => {
                  const anchor = `custom_${sec.id}`;
                  const isSelected = activeAnchor === anchor;
                  const refCount = refsBySection.bySection.get(sec.id)?.length ?? 0;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollToAnchor(anchor)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors ${
                        isSelected
                          ? 'bg-[var(--theme-accent-soft)] text-[#181917] font-semibold'
                          : 'text-[#323130] hover:bg-white'
                      }`}
                    >
                      <div className="truncate">{sec.title || 'Без названия'}</div>
                      <div className="text-[11px] text-[#605E5C] truncate mt-0.5 tabular-nums">
                        {sec.category || 'Заметка'}
                        {refCount > 0 ? ` · ${refCount} реф.` : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Summary Metrics Footer */}
        <div className="p-3.5 border-t border-[#E1DFDD] bg-[#F3F2F1] grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-md bg-white border border-[#E1DFDD] px-2.5 py-2">
            <div className="text-[10.5px] text-[#605E5C]">В сценарии</div>
            <div className="font-mono font-semibold tabular-nums text-[#181917] mt-0.5">
              {project.scenes.length} сцен · {stats.scriptWords} сл.
            </div>
          </div>
          <div className="rounded-md bg-white border border-[#E1DFDD] px-2.5 py-2">
            <div className="text-[10.5px] text-[#605E5C]">Референсы</div>
            <div className="font-mono font-semibold tabular-nums text-[#181917] mt-0.5">
              {stats.referencesCount} шт.
            </div>
          </div>
        </div>
      </aside>

      {/* Main Document Sheet */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-5 md:px-10 py-6">
        <div className="max-w-3xl mx-auto rounded-xl bg-white border border-[#E1DFDD] p-6 md:p-8 space-y-8">
          {/* Section 00: Project Passport (Title, Genre, Logline) */}
          <section data-anchor="sec_passport" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#605E5C]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--theme-accent)]">
                <BookOpen className="w-3.5 h-3.5" />
                Паспорт и концепт-документ проекта
              </span>
              <span className="font-mono tabular-nums">
                {project.scenes.length} сцен · {project.characters.length} перс. ·{' '}
                {project.variables.length} перем.
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#605E5C] mb-1">
                  Название проекта
                </label>
                <input
                  type="text"
                  value={project.title}
                  onChange={(e) => onUpdateProjectMeta({ title: e.target.value })}
                  placeholder="Введите название игры или сценария"
                  className="w-full text-2xl sm:text-3xl font-semibold tracking-tight text-[#181917] bg-transparent border-b border-transparent focus:border-[#D2D0CE] pb-1 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#605E5C] mb-1.5">
                  Жанр и поджанр
                </label>
                <input
                  type="text"
                  value={project.genre}
                  onChange={(e) => onUpdateProjectMeta({ genre: e.target.value })}
                  placeholder="Например: детективный квест, визуальная новелла, интерактивный триллер"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#605E5C] mb-1.5">
                  Короткий логлайн (описание в 1–3 предложениях)
                </label>
                <textarea
                  rows={2}
                  value={project.logline}
                  onChange={(e) => onUpdateProjectMeta({ logline: e.target.value })}
                  placeholder="Краткая суть истории, которая сразу объясняет, о чём игра..."
                  className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white resize-y"
                />
              </div>
            </div>
          </section>

          {/* Core Structured Project Sections (each with its own reference attachments) */}
          {CORE_FIELDS.map((field, idx) => (
            <section
              key={field.key}
              data-anchor={field.anchorId}
              onPaste={(e) => void handlePasteInSection(e, field.key)}
              onDragOver={(e) => {
                e.preventDefault();
                if (draggingTarget !== field.key) setDraggingTarget(field.key);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDraggingTarget((prev) => (prev === field.key ? null : prev));
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDraggingTarget(null);
                if (e.dataTransfer?.files?.length) {
                  void handleImportReferenceFiles(e.dataTransfer.files, field.key);
                }
              }}
              className={`pt-7 border-t border-[#EDEBE9] space-y-2.5 rounded-lg transition-colors ${
                draggingTarget === field.key
                  ? 'ring-2 ring-[var(--theme-accent)]/60 ring-offset-4 bg-[var(--theme-accent-soft)]/10'
                  : ''
              }`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <label
                  htmlFor={`bible_${field.key}`}
                  className="text-base font-semibold text-[#181917]"
                >
                  <span className="font-mono text-xs text-[var(--theme-accent)] mr-2 tabular-nums">
                    0{idx + 1}.
                  </span>
                  {field.title}
                </label>
                <span className="font-mono text-[11px] text-[#787A74] tabular-nums shrink-0">
                  {countWords(bible[field.key] ?? '')} сл.
                </span>
              </div>
              <p className="text-xs text-[#605E5C]">{field.hint}</p>
              <textarea
                id={`bible_${field.key}`}
                rows={field.rows}
                value={bible[field.key] ?? ''}
                onChange={(e) => onUpdateProjectBible({ [field.key]: e.target.value })}
                placeholder={field.placeholder}
                className="w-full px-3.5 py-3 text-sm leading-relaxed rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white resize-y"
              />

              {renderSectionAttachments(field.key, 'tinted')}
            </section>
          ))}

          {/* Custom Freeform Project Sections (each with its own reference attachments) */}
          <section className="pt-7 border-t border-[#E1DFDD] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#181917]">
                  Свободные разделы и заметки о проекте
                </h3>
                <p className="text-xs text-[#605E5C] mt-0.5">
                  Добавляйте любые дополнительные разделы: таймлайн, фракции, словарь мира, идеи сцен или список задач. К каждому разделу тоже можно прикреплять картинки и ссылки.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleAddCustomSection()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Добавить раздел
              </button>
            </div>

            {bible.sections.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#D2D0CE] bg-[#FAF9F8] p-6 text-center space-y-3">
                <p className="text-xs text-[#605E5C]">
                  Здесь можно завести отдельные разделы под любые детали, которые не поместились в стандартные поля выше.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {[
                    { title: 'Хронология и таймлайн', category: 'Таймлайн' },
                    { title: 'Фракции и локации', category: 'Лор' },
                    { title: 'Список задач и правок', category: 'Задачи' },
                  ].map((preset) => (
                    <button
                      key={preset.title}
                      type="button"
                      onClick={() => handleAddCustomSection(preset.title, preset.category)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      {preset.title}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {bible.sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    data-anchor={`custom_${sec.id}`}
                    onPaste={(e) => void handlePasteInSection(e, sec.id)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (draggingTarget !== sec.id) setDraggingTarget(sec.id);
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setDraggingTarget((prev) => (prev === sec.id ? null : prev));
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDraggingTarget(null);
                      if (e.dataTransfer?.files?.length) {
                        void handleImportReferenceFiles(e.dataTransfer.files, sec.id);
                      }
                    }}
                    className={`rounded-lg border p-4 sm:p-5 space-y-3 transition-colors ${
                      draggingTarget === sec.id
                        ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]/30'
                        : 'border-[#E1DFDD] bg-[#FAF9F8]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                        <select
                          aria-label="Категория раздела"
                          value={
                            NOTE_CATEGORY_OPTIONS.includes(sec.category) ? sec.category : 'Заметка'
                          }
                          onChange={(e) =>
                            onUpdateNoteSection(sec.id, { category: e.target.value })
                          }
                          className="rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] focus:outline-none focus:border-[var(--theme-accent)]"
                        >
                          {NOTE_CATEGORY_OPTIONS.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>

                        <input
                          type="text"
                          data-role="section-title"
                          value={sec.title}
                          onChange={(e) =>
                            onUpdateNoteSection(sec.id, { title: e.target.value })
                          }
                          placeholder="Название раздела"
                          className="flex-1 min-w-[180px] rounded-md border border-[#D2D0CE] bg-white px-3 py-1.5 text-sm font-semibold text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
                        />
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveNoteSection(sec.id, 'up')}
                          aria-label="Поднять раздел выше"
                          title="Поднять выше"
                          className="p-1.5 rounded text-[#605E5C] hover:bg-white hover:text-[#181917] disabled:opacity-35 transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === bible.sections.length - 1}
                          onClick={() => onMoveNoteSection(sec.id, 'down')}
                          aria-label="Опустить раздел ниже"
                          title="Опустить ниже"
                          className="p-1.5 rounded text-[#605E5C] hover:bg-white hover:text-[#181917] disabled:opacity-35 transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>

                        {confirmDeleteId === sec.id ? (
                          <div className="flex items-center gap-2 pl-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteNoteSection(sec.id);
                                setConfirmDeleteId(null);
                              }}
                              className="text-xs font-medium text-[#B91C1C] hover:underline"
                            >
                              Удалить
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-xs text-[#605E5C] hover:text-[#181917]"
                            >
                              Отмена
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(sec.id)}
                            aria-label="Удалить раздел"
                            title="Удалить раздел"
                            className="p-1.5 rounded text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <textarea
                      rows={5}
                      value={sec.content}
                      onChange={(e) =>
                        onUpdateNoteSection(sec.id, { content: e.target.value })
                      }
                      placeholder="Распишите здесь всё, что важно для этого раздела..."
                      className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-lg border border-[#D2D0CE] bg-white text-[#181917] placeholder:text-[#8B8D87] focus:outline-none focus:border-[var(--theme-accent)] resize-y"
                    />

                    {renderSectionAttachments(sec.id, 'white')}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Project-Wide Moodboard & General References Gallery */}
          <section
            data-anchor="sec_references"
            onPaste={(e) => void handlePasteInSection(e, undefined)}
            onDragOver={(e) => {
              e.preventDefault();
              if (draggingTarget !== GENERAL_TARGET) setDraggingTarget(GENERAL_TARGET);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDraggingTarget((prev) => (prev === GENERAL_TARGET ? null : prev));
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDraggingTarget(null);
              if (e.dataTransfer?.files?.length) {
                void handleImportReferenceFiles(e.dataTransfer.files, undefined);
              }
            }}
            className="pt-7 border-t border-[#E1DFDD] space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#181917]">
                  Референсы и мудборд проекта
                </h3>
                <p className="text-xs text-[#605E5C] mt-0.5">
                  Общая галерея проекта: добавляйте общие материалы сюда или просматривайте все референсы, прикреплённые к отдельным разделам выше.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => triggerImageUpload(undefined)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-lg transition-colors whitespace-nowrap"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Загрузить картинки
                </button>
                <button
                  type="button"
                  onClick={() => openLinkForm(GENERAL_TARGET, undefined)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Link2 className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
                  Добавить ссылку
                </button>
              </div>
            </div>

            {linkFormTarget === GENERAL_TARGET && renderLinkForm(GENERAL_TARGET, undefined)}

            {refError?.target === GENERAL_TARGET && (
              <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs text-[#B91C1C]">
                {refError.message}
              </div>
            )}

            {/* Scope + Category Filter Bar */}
            {bible.references.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F3F2F1]">
                  <button
                    type="button"
                    onClick={() => {
                      setGalleryScope('all');
                      setRefFilterCategory('Все');
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors tabular-nums ${
                      galleryScope === 'all'
                        ? 'bg-white text-[#181917] shadow-2xs font-semibold'
                        : 'text-[#605E5C] hover:text-[#181917]'
                    }`}
                  >
                    Все по проекту ({bible.references.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGalleryScope('general');
                      setRefFilterCategory('Все');
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors tabular-nums ${
                      galleryScope === 'general'
                        ? 'bg-white text-[#181917] shadow-2xs font-semibold'
                        : 'text-[#605E5C] hover:text-[#181917]'
                    }`}
                  >
                    Только общие ({refsBySection.general.length})
                  </button>
                </div>

                {availableRefCategories.length > 2 && (
                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F3F2F1]">
                    {availableRefCategories.map((cat) => {
                      const active = refFilterCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setRefFilterCategory(cat)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                            active
                              ? 'bg-white text-[#181917] shadow-2xs font-semibold'
                              : 'text-[#605E5C] hover:text-[#181917]'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Empty / Filtered Empty / Grid */}
            {filteredGalleryRefs.length === 0 ? (
              <div
                className={`rounded-lg border border-dashed p-6 text-center transition-colors space-y-2 ${
                  draggingTarget === GENERAL_TARGET
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]/50'
                    : 'border-[#D2D0CE] bg-[#FAF9F8]'
                }`}
              >
                <p className="text-xs text-[#4B4E49]">
                  {bible.references.length === 0
                    ? 'Перетащите сюда изображения (PNG, JPG, WebP), вставьте скриншот через Ctrl+V или выберите файлы с диска.'
                    : 'В этом фильтре пока нет референсов. Перетащите файл сюда или переключитесь на «Все по проекту».'}
                </p>
                <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerImageUpload(undefined)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Выбрать картинки
                  </button>
                  <button
                    type="button"
                    onClick={() => openLinkForm(GENERAL_TARGET, undefined)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Прикрепить ссылку
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`space-y-4 rounded-lg transition-colors ${
                  draggingTarget === GENERAL_TARGET
                    ? 'ring-2 ring-[var(--theme-accent)] ring-offset-4 bg-[var(--theme-accent-soft)]/20'
                    : ''
                }`}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredGalleryRefs.map((item) =>
                    renderReferenceCard(item, {
                      showSectionSelector: true,
                      surface: 'tinted',
                    })
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Bottom Quick Bridge to Script */}
          <div className="pt-6 border-t border-[#E1DFDD] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#605E5C]">
              Все изменения сохраняются автоматически и включаются при экспорте проекта.
            </span>
            <button
              type="button"
              onClick={onOpenScript}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-lg transition-colors"
            >
              <span>Перейти к сценам сценария</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Image Reference Lightbox Preview */}
      {previewImageRef && previewImageRef.imageDataUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewImageRef.title || 'Просмотр референса'}
          onClick={() => setPreviewImageRef(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#181917]/75 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full rounded-xl bg-white border border-[#D2D0CE] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-4 py-3 border-b border-[#E1DFDD] bg-[#FAF9F8] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#181917] truncate">
                  {previewImageRef.title || 'Референс'}
                </div>
                <div className="text-xs text-[#605E5C]">
                  {previewImageRef.category}
                  {previewImageRef.sectionId && sectionLabelMap.has(previewImageRef.sectionId)
                    ? ` · ${sectionLabelMap.get(previewImageRef.sectionId)}`
                    : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewImageRef(null)}
                aria-label="Закрыть просмотр"
                className="p-1.5 rounded-md text-[#605E5C] hover:text-[#181917] hover:bg-[#EDEBE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-[#181917] flex items-center justify-center p-4">
              <img
                src={previewImageRef.imageDataUrl}
                alt={previewImageRef.title || 'Референс'}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[70vh] object-contain rounded"
              />
            </div>
            {previewImageRef.note && (
              <div className="px-4 py-3 border-t border-[#E1DFDD] bg-white text-xs text-[#323130]">
                {previewImageRef.note}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
