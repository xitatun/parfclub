import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  ChevronDown,
  Columns2,
  Copy,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  Image as ImageIcon,
  ImagePlus,
  LayoutGrid,
  LayoutTemplate,
  List,
  ListOrdered,
  MonitorPlay,
  Palette,
  Pause,
  Play,
  Plus,
  Presentation,
  Printer,
  Quote,
  Ratio,
  RotateCcw,
  Search,
  SlidersHorizontal,
  PanelTop,
  StickyNote,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { DoskaStore } from '../hooks/useDoskaStore';
import type {
  DoskaSlide,
  DoskaSlideKpi,
  DoskaSlideLayout,
  DoskaSlideTheme,
  DoskaSlidesPageSettings,
} from '../types';
import { exportSlidesDocToMarkdown } from '../utils/doskaExport';
import { DoskaRibbonPopover } from './DoskaRibbonPopover';
import { DoskaRibbonPortal } from './DoskaRibbonPortal';

interface DoskaSlidesEditorProps {
  store: DoskaStore;
  showDocsPane: boolean;
  onNotice?: (message: string) => void;
}

const SLIDE_THEME_STYLES: Record<
  DoskaSlideTheme,
  {
    label: string;
    swatch: string;
    canvasClass: string;
    titleClass: string;
    bodyClass: string;
    cardClass: string;
    dividerClass: string;
    accentBarClass: string;
  }
> = {
  clean: {
    label: 'Светлый',
    swatch: '#FFFFFF',
    canvasClass: 'bg-white border border-[#D2D0CE] text-[#181917]',
    titleClass: 'text-[#181917] placeholder:text-[#9A9C96]',
    bodyClass: 'text-[#323130] placeholder:text-[#9A9C96]',
    cardClass: 'border border-[#E1DFDD] bg-[#FAF9F8]',
    dividerClass: 'bg-[#E1DFDD]',
    accentBarClass: 'bg-[var(--theme-accent)]',
  },
  accent: {
    label: 'Акцент',
    swatch: '#D24726',
    canvasClass: 'bg-[var(--theme-accent)] border border-transparent text-white',
    titleClass: 'text-white placeholder:text-white/60',
    bodyClass: 'text-white/90 placeholder:text-white/55',
    cardClass: 'border border-white/25 bg-white/10',
    dividerClass: 'bg-white/25',
    accentBarClass: 'bg-white',
  },
  dark: {
    label: 'Графит',
    swatch: '#1F201E',
    canvasClass: 'bg-[#1F201E] border border-[#323330] text-[#F5F5F4]',
    titleClass: 'text-white placeholder:text-[#8E908A]',
    bodyClass: 'text-[#D6D5D0] placeholder:text-[#8E908A]',
    cardClass: 'border border-white/15 bg-white/5',
    dividerClass: 'bg-white/15',
    accentBarClass: 'bg-[#F59E0B]',
  },
  sand: {
    label: 'Тёплый',
    swatch: '#FAF6EE',
    canvasClass: 'bg-[#FAF6EE] border border-[#E5DEC9] text-[#292524]',
    titleClass: 'text-[#1C1917] placeholder:text-[#A8A29E]',
    bodyClass: 'text-[#44403C] placeholder:text-[#A8A29E]',
    cardClass: 'border border-[#E5DEC9] bg-white/75',
    dividerClass: 'bg-[#E5DEC9]',
    accentBarClass: 'bg-[#B45309]',
  },
  navy: {
    label: 'Индиго',
    swatch: '#1E293B',
    canvasClass: 'bg-[#0F172A] border border-[#1E293B] text-[#F8FAFC]',
    titleClass: 'text-white placeholder:text-[#94A3B8]',
    bodyClass: 'text-[#CBD5E1] placeholder:text-[#94A3B8]',
    cardClass: 'border border-white/15 bg-white/5',
    dividerClass: 'bg-white/15',
    accentBarClass: 'bg-[#38BDF8]',
  },
  forest: {
    label: 'Изумруд',
    swatch: '#14532D',
    canvasClass: 'bg-[#0F2F21] border border-[#1E4D38] text-[#F0FDF4]',
    titleClass: 'text-white placeholder:text-[#86EFAC]/60',
    bodyClass: 'text-[#DCFCE7] placeholder:text-[#86EFAC]/55',
    cardClass: 'border border-white/15 bg-white/5',
    dividerClass: 'bg-white/15',
    accentBarClass: 'bg-[#34D399]',
  },
};

const LAYOUT_OPTIONS: Array<{ id: DoskaSlideLayout; label: string; icon: typeof Type }> = [
  { id: 'title', label: 'Титул', icon: Type },
  { id: 'title-body', label: 'Текст', icon: LayoutTemplate },
  { id: 'two-column', label: '2 колонки', icon: Columns2 },
  { id: 'metrics', label: 'Метрики', icon: BarChart3 },
  { id: 'quote', label: 'Цитата', icon: Quote },
  { id: 'image-text', label: 'Медиа', icon: ImageIcon },
];

const SLIDE_ACCENT_SWATCHES = ['', '#D24726', '#185ABD', '#107C41', '#B45309', '#7C3AED', '#F59E0B'];

const SLIDE_TEMPLATES: Array<{
  id: string;
  label: string;
  layout: DoskaSlideLayout;
  preset: Partial<DoskaSlide>;
}> = [
  {
    id: 'agenda',
    label: 'План и повестка',
    layout: 'title-body',
    preset: {
      title: 'Повестка презентации',
      body: '• Цель и контекст проекта\n• Основные цифры и бюджет\n• План запуска и сроки\n• Следующие шаги',
    },
  },
  {
    id: 'compare',
    label: 'Сравнение 2 колонки',
    layout: 'two-column',
    preset: {
      title: 'Сравнение подходов',
      body: 'Вариант А:\n• Быстрый старт\n• Минимальные вложения\n• Короткий цикл проверки',
      rightBody: 'Вариант Б:\n• Полная масштабируемость\n• Запас по ресурсам\n• Долгосрочная экономия',
    },
  },
  {
    id: 'kpi',
    label: 'Ключевые цифры (KPI)',
    layout: 'metrics',
    preset: {
      title: 'Ключевые показатели',
      kpis: [
        { value: '+38%', label: 'Рост конверсии' },
        { value: '14 дней', label: 'Срок внедрения' },
        { value: '99.4%', label: 'Точность расчётов' },
      ],
      body: 'Краткий вывод по результатам периода и точкам роста.',
    },
  },
  {
    id: 'quote',
    label: 'Цитата / Акцент',
    layout: 'quote',
    preset: {
      title: 'Ключевая мысль',
      body: 'Ясность структуры экономит команде часы обсуждений каждый день.',
      quoteAuthor: 'Из резюме проекта',
    },
  },
  {
    id: 'media',
    label: 'Иллюстрация + тезисы',
    layout: 'image-text',
    preset: {
      title: 'Визуальный обзор',
      body: '• Загрузите изображение через панель выше\n• Добавьте поясняющие тезисы\n• Настройте тему оформления',
    },
  },
];

async function compressSlideImage(file: File, maxWidth = 1200, quality = 0.84): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return dataUrl;
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
  const scale = Math.min(1, maxWidth / image.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

function toggleTextLinesPrefix(text: string, mode: 'bullet' | 'number'): string {
  const lines = (text || '').split('\n');
  if (lines.length === 0) return '';
  if (mode === 'bullet') {
    const allBulleted = lines.every((l) => !l.trim() || /^\s*[•-]\s+/.test(l));
    return lines
      .map((l) => {
        if (!l.trim()) return l;
        return allBulleted ? l.replace(/^\s*[•-]\s+/, '') : `• ${l.replace(/^\s*(\d+\.|[•-])\s+/, '')}`;
      })
      .join('\n');
  }
  const allNumbered = lines.every((l) => !l.trim() || /^\s*\d+\.\s+/.test(l));
  let counter = 0;
  return lines
    .map((l) => {
      if (!l.trim()) return l;
      counter += 1;
      return allNumbered
        ? l.replace(/^\s*\d+\.\s+/, '')
        : `${counter}. ${l.replace(/^\s*(\d+\.|[•-])\s+/, '')}`;
    })
    .join('\n');
}

function formatTimerClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function SlidePreviewCard({
  slide,
  theme,
  aspectRatio = '16:9',
}: {
  slide: DoskaSlide;
  theme: DoskaSlideTheme;
  aspectRatio?: '16:9' | '4:3';
}) {
  const styles = SLIDE_THEME_STYLES[theme];
  const barStyle = slide.accentColor ? { backgroundColor: slide.accentColor } : undefined;
  const ratioClass = aspectRatio === '4:3' ? 'aspect-[4/3]' : 'aspect-video';

  return (
    <div
      className={`${ratioClass} w-full overflow-hidden rounded-sm p-2 text-[9px] leading-tight ${
        styles.canvasClass
      } ${slide.hidden ? 'opacity-45' : ''}`}
    >
      <div className={`mb-1 h-0.5 w-5 ${styles.accentBarClass}`} style={barStyle} />
      <div
        className={`truncate font-semibold ${
          slide.layout === 'title' ? 'mt-2 text-center text-[10px]' : ''
        }`}
      >
        {slide.title || 'Без заголовка'}
      </div>
      {slide.layout === 'title' ? (
        <div className="mt-1 truncate text-center text-[8px] opacity-75">
          {slide.subtitle || slide.body}
        </div>
      ) : slide.layout === 'two-column' ? (
        <div className="mt-1.5 grid grid-cols-2 gap-1.5 opacity-80">
          <div className="line-clamp-3 whitespace-pre-wrap">{slide.body || '…'}</div>
          <div className="line-clamp-3 whitespace-pre-wrap">{slide.rightBody || '…'}</div>
        </div>
      ) : slide.layout === 'metrics' ? (
        <div className="mt-1.5 grid grid-cols-3 gap-1">
          {(slide.kpis ?? []).slice(0, 3).map((k, idx) => (
            <div key={idx} className={`rounded-xs p-1 text-center ${styles.cardClass}`}>
              <div className="truncate font-bold text-[8px] tabular-nums">{k.value || '—'}</div>
              <div className="truncate text-[6.5px] opacity-70">{k.label || 'Метрика'}</div>
            </div>
          ))}
        </div>
      ) : slide.layout === 'quote' ? (
        <div className="mt-2 text-center italic opacity-85 line-clamp-2">
          «{slide.body || 'Цитата'}»
        </div>
      ) : slide.layout === 'image-text' ? (
        <div className="mt-1.5 grid grid-cols-2 gap-1.5 items-center">
          <div className={`h-8 rounded-xs flex items-center justify-center overflow-hidden ${styles.cardClass}`}>
            {slide.imageUrl ? (
              <img src={slide.imageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImageIcon className="h-3 w-3 opacity-50" />
            )}
          </div>
          <div className="line-clamp-3 whitespace-pre-wrap opacity-80">{slide.body || '…'}</div>
        </div>
      ) : (
        <div className="mt-1 line-clamp-3 whitespace-pre-wrap opacity-80">{slide.body || '…'}</div>
      )}
    </div>
  );
}

export function DoskaSlidesEditor({ store, showDocsPane, onNotice }: DoskaSlidesEditorProps) {
  const activeDoc = store.activeSlidesDoc;
  const activeSlide = useMemo(() => {
    if (!activeDoc) return null;
    return (
      activeDoc.slides.find((s) => s.id === activeDoc.activeSlideId) ??
      activeDoc.slides[0] ??
      null
    );
  }, [activeDoc]);

  const [search, setSearch] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [accentMenuOpen, setAccentMenuOpen] = useState(false);
  const [slideSetupOpen, setSlideSetupOpen] = useState(false);
  const [slideFooterOpen, setSlideFooterOpen] = useState(false);
  const templatesRef = useRef<HTMLDivElement>(null);
  const accentMenuRef = useRef<HTMLDivElement>(null);
  const slideSetupRef = useRef<HTMLDivElement>(null);
  const slideFooterRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const updatePageSettings = (patch: Partial<DoskaSlidesPageSettings>) => {
    if (!activeDoc) return;
    const current: DoskaSlidesPageSettings = activeDoc.pageSettings ?? {
      aspectRatio: '16:9',
      fontScale: 'md',
      headerText: '',
      footerText: '',
      showSlideNumbers: true,
      showDate: false,
      skipTitleSlide: true,
    };
    const next = { ...current, ...patch };
    store.updateSlidesDoc(activeDoc.id, (doc) => ({
      ...doc,
      pageSettings: next,
    }));
  };

  // Presenter mode state
  const [presentingIndex, setPresentingIndex] = useState<number | null>(null);
  const [showPresenterNotes, setShowPresenterNotes] = useState(false);
  const [showPresenterGrid, setShowPresenterGrid] = useState(false);
  const [laserEnabled, setLaserEnabled] = useState(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);

  const filteredDecks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...store.workspace.slidesDocs].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.slides.some((s) => s.title.toLowerCase().includes(q) || s.body.toLowerCase().includes(q))
    );
  }, [store.workspace.slidesDocs, search]);

  const visibleSlidesForShow = useMemo(() => {
    if (!activeDoc) return [];
    const vis = activeDoc.slides.filter((s) => !s.hidden);
    return vis.length > 0 ? vis : activeDoc.slides;
  }, [activeDoc]);

  useEffect(() => {
    if (presentingIndex === null || !timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [presentingIndex, timerRunning]);

  useEffect(() => {
    if (presentingIndex === null || !activeDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showPresenterGrid) setShowPresenterGrid(false);
        else setPresentingIndex(null);
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
        if (showPresenterGrid) return;
        e.preventDefault();
        setPresentingIndex((idx) =>
          idx === null ? null : Math.min(visibleSlidesForShow.length - 1, idx + 1)
        );
      } else if (e.key === 'ArrowLeft') {
        if (showPresenterGrid) return;
        e.preventDefault();
        setPresentingIndex((idx) => (idx === null ? null : Math.max(0, idx - 1)));
      } else if (e.key.toLowerCase() === 'n' || e.code === 'KeyN') {
        setShowPresenterNotes((v) => !v);
      } else if (e.key.toLowerCase() === 'g' || e.code === 'KeyG') {
        setShowPresenterGrid((v) => !v);
      } else if (e.key.toLowerCase() === 'l' || e.code === 'KeyL') {
        setLaserEnabled((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [presentingIndex, activeDoc, visibleSlidesForShow.length, showPresenterGrid]);

  const startPresentation = () => {
    if (!activeDoc || visibleSlidesForShow.length === 0) return;
    const idx = visibleSlidesForShow.findIndex((s) => s.id === activeSlide?.id);
    setElapsedSec(0);
    setTimerRunning(true);
    setShowPresenterGrid(false);
    setPresentingIndex(idx >= 0 ? idx : 0);
  };

  const handleUploadSlideImage = async (file: File) => {
    if (!activeDoc || !activeSlide) return;
    try {
      const imageUrl = await compressSlideImage(file);
      store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
        imageUrl,
        layout: 'image-text',
      });
      onNotice?.('Изображение добавлено на слайд');
    } catch {
      onNotice?.('Не удалось загрузить изображение');
    }
  };

  const handleUpdateKpi = (idx: number, patch: Partial<DoskaSlideKpi>) => {
    if (!activeDoc || !activeSlide) return;
    const base: DoskaSlideKpi[] =
      activeSlide.kpis && activeSlide.kpis.length > 0
        ? [...activeSlide.kpis]
        : [
            { value: '120%', label: 'Показатель 1' },
            { value: '30 шт.', label: 'Показатель 2' },
            { value: '4 нед.', label: 'Показатель 3' },
          ];
    base[idx] = { ...base[idx], ...patch };
    store.updateSlideInDoc(activeDoc.id, activeSlide.id, { kpis: base });
  };

  const handleExportMd = async () => {
    if (!activeDoc) return;
    const saved = await exportSlidesDocToMarkdown(activeDoc);
    onNotice?.(saved ? `Конспект «${activeDoc.title}» сохранён в .md` : 'Экспорт отменён');
  };

  const themeMeta = activeDoc ? SLIDE_THEME_STYLES[activeDoc.theme] : SLIDE_THEME_STYLES.clean;
  const presentingSlide =
    presentingIndex !== null ? visibleSlidesForShow[presentingIndex] ?? null : null;

  const alignClass =
    activeSlide?.align === 'center'
      ? 'text-center'
      : activeSlide?.align === 'right'
        ? 'text-right'
        : 'text-left';

  const ribbonBtn =
    'inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium text-[#323130] hover:bg-[#EDEBE9] whitespace-nowrap shrink-0';
  const iconBtn =
    'inline-flex h-7 w-7 items-center justify-center rounded transition-colors shrink-0';

  return (
    <div className="flex h-full min-h-0 overflow-hidden bg-[#EAE9E7]">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleUploadSlideImage(file);
          e.target.value = '';
        }}
      />

      {activeDoc && activeSlide && (
        <DoskaRibbonPortal>
          <div className="flex flex-nowrap items-center gap-1">
            <button
              type="button"
              onClick={() => store.addSlideToDoc(activeDoc.id, 'title-body')}
              className={ribbonBtn}
            >
              <Plus className="h-3.5 w-3.5 text-[#D24726]" />
              <span>+ Слайд</span>
            </button>

            {/* Templates Menu */}
            <div className="relative" ref={templatesRef}>
              <button
                type="button"
                onClick={() => setTemplatesOpen((v) => !v)}
                className={ribbonBtn}
                title="Добавить готовый макет слайда"
              >
                <span>Макеты</span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>
              <DoskaRibbonPopover
                open={templatesOpen}
                anchorRef={templatesRef}
                onClose={() => setTemplatesOpen(false)}
                className="w-52 py-1"
              >
                {SLIDE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      store.addSlideToDoc(activeDoc.id, tpl.layout, tpl.preset);
                      setTemplatesOpen(false);
                    }}
                    className="block w-full px-3 py-1.5 text-left text-xs text-[#252423] hover:bg-[#F3F2F1]"
                  >
                    {tpl.label}
                  </button>
                ))}
              </DoskaRibbonPopover>
            </div>

            <button
              type="button"
              onClick={() => store.duplicateSlideInDoc(activeDoc.id, activeSlide.id)}
              title="Дублировать текущий слайд"
              className={ribbonBtn}
            >
              <Copy className="h-3.5 w-3.5 text-[#605E5C]" />
              <span className="hidden xl:inline">Дубль</span>
            </button>

            <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* 6 Slide Layouts */}
            {LAYOUT_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = activeSlide.layout === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const patch: Partial<DoskaSlide> = { layout: opt.id };
                    if (opt.id === 'metrics' && (!activeSlide.kpis || activeSlide.kpis.length === 0)) {
                      patch.kpis = [
                        { value: '120%', label: 'Рост выпуска' },
                        { value: '30 шт.', label: 'Первая партия' },
                        { value: '4 недели', label: 'Цикл сборки' },
                      ];
                    }
                    store.updateSlideInDoc(activeDoc.id, activeSlide.id, patch);
                  }}
                  title={opt.label}
                  className={`inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                      : 'text-[#323130] hover:bg-[#EDEBE9]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">{opt.label}</span>
                </button>
              );
            })}

            <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Alignment + List Helpers + Media */}
            <button
              type="button"
              onClick={() => store.updateSlideInDoc(activeDoc.id, activeSlide.id, { align: 'left' })}
              title="Выровнять текст по левому краю"
              className={`${iconBtn} ${
                (activeSlide.align ?? 'left') === 'left'
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : 'text-[#323130] hover:bg-[#EDEBE9]'
              }`}
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => store.updateSlideInDoc(activeDoc.id, activeSlide.id, { align: 'center' })}
              title="Выровнять текст по центру"
              className={`${iconBtn} ${
                activeSlide.align === 'center'
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : 'text-[#323130] hover:bg-[#EDEBE9]'
              }`}
            >
              <AlignCenter className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => store.updateSlideInDoc(activeDoc.id, activeSlide.id, { align: 'right' })}
              title="Выровнять текст по правому краю"
              className={`${iconBtn} ${
                activeSlide.align === 'right'
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : 'text-[#323130] hover:bg-[#EDEBE9]'
              }`}
            >
              <AlignRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                  body: toggleTextLinesPrefix(activeSlide.body, 'bullet'),
                })
              }
              title="Оформить строки маркированным списком"
              className={`${iconBtn} text-[#323130] hover:bg-[#EDEBE9]`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                  body: toggleTextLinesPrefix(activeSlide.body, 'number'),
                })
              }
              title="Оформить строки нумерованным списком"
              className={`${iconBtn} text-[#323130] hover:bg-[#EDEBE9]`}
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              title="Добавить изображение на слайд"
              className={ribbonBtn}
            >
              <ImagePlus className="h-3.5 w-3.5 text-[#D24726]" />
              <span className="hidden lg:inline">Фото</span>
            </button>

            {/* Accent Color Override */}
            <div className="relative" ref={accentMenuRef}>
              <button
                type="button"
                onClick={() => setAccentMenuOpen((v) => !v)}
                title="Цвет акцента слайда"
                className={iconBtn + ' text-[#323130] hover:bg-[#EDEBE9]'}
              >
                <Palette className="h-3.5 w-3.5" />
              </button>
              <DoskaRibbonPopover
                open={accentMenuOpen}
                anchorRef={accentMenuRef}
                onClose={() => setAccentMenuOpen(false)}
                className="flex items-center gap-1.5 p-2"
              >
                {SLIDE_ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex || 'default'}
                    type="button"
                    onClick={() => {
                      store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                        accentColor: hex || undefined,
                      });
                      setAccentMenuOpen(false);
                    }}
                    title={hex ? hex : 'По умолчанию из темы'}
                    className={`h-4 w-4 rounded-xs border ${
                      (activeSlide.accentColor ?? '') === hex
                        ? 'ring-2 ring-[#181917] ring-offset-1'
                        : 'border-[#D2D0CE]'
                    }`}
                    style={{ backgroundColor: hex || '#FFFFFF' }}
                  />
                ))}
              </DoskaRibbonPopover>
            </div>

            <button
              type="button"
              onClick={() =>
                store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                  hidden: !activeSlide.hidden,
                })
              }
              title={activeSlide.hidden ? 'Показывать слайд в показе' : 'Скрыть слайд при показе'}
              className={`${iconBtn} ${
                activeSlide.hidden
                  ? 'bg-[#FEF3C7] text-[#B45309]'
                  : 'text-[#323130] hover:bg-[#EDEBE9]'
              }`}
            >
              {activeSlide.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>

            <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* 6 Presentation Themes */}
            <div className="inline-flex items-center gap-1 rounded border border-[#E1DFDD] bg-[#FAF9F8] px-1.5 py-0.5 shrink-0">
              {(Object.keys(SLIDE_THEME_STYLES) as DoskaSlideTheme[]).map((themeKey) => {
                const item = SLIDE_THEME_STYLES[themeKey];
                const active = activeDoc.theme === themeKey;
                return (
                  <button
                    key={themeKey}
                    type="button"
                    onClick={() =>
                      store.updateSlidesDoc(activeDoc.id, (d) => ({ ...d, theme: themeKey }))
                    }
                    title={`Тема: ${item.label}`}
                    className={`h-4 w-4 rounded-sm border transition-transform ${
                      active
                        ? 'border-[#181917] ring-1 ring-[#181917] scale-110'
                        : 'border-[#D2D0CE] opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: item.swatch }}
                  />
                );
              })}
            </div>

            <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Slide Setup (Aspect Ratio & Font Scale) */}
            <div className="relative" ref={slideSetupRef}>
              <button
                type="button"
                onClick={() => setSlideSetupOpen((v) => !v)}
                title="Параметры слайдов (формат 16:9 / 4:3, масштаб шрифта)"
                className={`${ribbonBtn} ${slideSetupOpen ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]' : ''}`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#605E5C]" />
                <span>Параметры</span>
              </button>
              <DoskaRibbonPopover
                open={slideSetupOpen}
                anchorRef={slideSetupRef}
                onClose={() => setSlideSetupOpen(false)}
                className="w-64 p-3 space-y-3"
              >
                <div className="text-xs font-semibold text-[#181917]">Параметры слайдов</div>
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-[#605E5C]">Формат слайда</span>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => updatePageSettings({ aspectRatio: '16:9' })}
                      className={`rounded px-2 py-1 text-xs border ${
                        (activeDoc.pageSettings?.aspectRatio ?? '16:9') === '16:9'
                          ? 'border-[#D24726] bg-[#FEF2F2] font-semibold text-[#D24726]'
                          : 'border-[#D2D0CE] text-[#323130] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      16:9 (Широкий)
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePageSettings({ aspectRatio: '4:3' })}
                      className={`rounded px-2 py-1 text-xs border ${
                        activeDoc.pageSettings?.aspectRatio === '4:3'
                          ? 'border-[#D24726] bg-[#FEF2F2] font-semibold text-[#D24726]'
                          : 'border-[#D2D0CE] text-[#323130] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      4:3 (Стандартный)
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-[#605E5C]">Масштаб текста</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['sm', 'md', 'lg'] as const).map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => {
                          updatePageSettings({ fontScale: scale });
                          store.updateSlideInDoc(activeDoc.id, activeSlide.id, { fontScale: scale });
                        }}
                        className={`rounded px-1.5 py-1 text-[11px] border ${
                          (activeSlide.fontScale ?? activeDoc.pageSettings?.fontScale ?? 'md') === scale
                            ? 'border-[#D24726] bg-[#FEF2F2] font-semibold text-[#D24726]'
                            : 'border-[#D2D0CE] text-[#323130] hover:bg-[#F3F2F1]'
                        }`}
                      >
                        {scale === 'sm' ? 'Мелкий' : scale === 'md' ? 'Обычный' : 'Крупный'}
                      </button>
                    ))}
                  </div>
                </div>
              </DoskaRibbonPopover>
            </div>

            {/* Slide Headers & Footers */}
            <div className="relative" ref={slideFooterRef}>
              <button
                type="button"
                onClick={() => setSlideFooterOpen((v) => !v)}
                title="Колонтитулы слайдов (номера, дата, колонтитул)"
                className={`${ribbonBtn} ${
                  activeDoc.pageSettings?.headerText || activeDoc.pageSettings?.footerText
                    ? 'text-[#D24726] font-semibold'
                    : ''
                }`}
              >
                <PanelTop className="h-3.5 w-3.5" />
                <span>Колонтитулы</span>
              </button>
              <DoskaRibbonPopover
                open={slideFooterOpen}
                anchorRef={slideFooterRef}
                onClose={() => setSlideFooterOpen(false)}
                className="w-72 p-3 space-y-3"
              >
                <div className="text-xs font-semibold text-[#181917]">Колонтитулы слайдов</div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#605E5C]">Верхний колонтитул</label>
                  <input
                    value={activeDoc.pageSettings?.headerText ?? ''}
                    onChange={(e) => updatePageSettings({ headerText: e.target.value })}
                    placeholder="Пример: {презентация}"
                    className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs text-[#181917] focus:border-[#D24726] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {['{презентация}', '{слайд}'].map((token) => (
                      <button
                        key={token}
                        type="button"
                        onClick={() => {
                          const prev = activeDoc.pageSettings?.headerText ?? '';
                          updatePageSettings({ headerText: prev ? `${prev} · ${token}` : token });
                        }}
                        className="rounded border border-[#D2D0CE] bg-[#FAF9F8] px-1.5 py-0.5 font-mono text-[10px] text-[#4B4D48] hover:bg-[#F3F2F1]"
                      >
                        {token}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#605E5C]">Нижний колонтитул</label>
                  <input
                    value={activeDoc.pageSettings?.footerText ?? ''}
                    onChange={(e) => updatePageSettings({ footerText: e.target.value })}
                    placeholder="Пример: Конфиденциально / Все права защищены"
                    className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs text-[#181917] focus:border-[#D24726] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {['{презентация}', '{автор}'].map((token) => (
                      <button
                        key={token}
                        type="button"
                        onClick={() => {
                          const prev = activeDoc.pageSettings?.footerText ?? '';
                          updatePageSettings({ footerText: prev ? `${prev} · ${token}` : token });
                        }}
                        className="rounded border border-[#D2D0CE] bg-[#FAF9F8] px-1.5 py-0.5 font-mono text-[10px] text-[#4B4D48] hover:bg-[#F3F2F1]"
                      >
                        {token}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-[#E1DFDD] pt-2">
                  <label className="flex items-center gap-2 text-xs text-[#323130] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeDoc.pageSettings?.showSlideNumbers ?? true}
                      onChange={(e) => updatePageSettings({ showSlideNumbers: e.target.checked })}
                      className="rounded border-[#D2D0CE] text-[#D24726] focus:ring-[#D24726]"
                    />
                    <span>Показывать номер слайда</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-[#323130] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeDoc.pageSettings?.showDate ?? false}
                      onChange={(e) => updatePageSettings({ showDate: e.target.checked })}
                      className="rounded border-[#D2D0CE] text-[#D24726] focus:ring-[#D24726]"
                    />
                    <span>Показывать текущую дату</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-[#323130] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeDoc.pageSettings?.skipTitleSlide ?? true}
                      onChange={(e) => updatePageSettings({ skipTitleSlide: e.target.checked })}
                      className="rounded border-[#D2D0CE] text-[#D24726] focus:ring-[#D24726]"
                    />
                    <span>Не показывать на титульном слайде</span>
                  </label>
                </div>
              </DoskaRibbonPopover>
            </div>

            <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            <button
              type="button"
              onClick={startPresentation}
              className="inline-flex h-7 items-center gap-1 rounded bg-[#D24726] px-2.5 text-xs font-semibold text-white hover:bg-[#B83B1E] whitespace-nowrap shrink-0"
            >
              <MonitorPlay className="h-3.5 w-3.5" />
              <span>Слайд-шоу</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportMd()}
              title="Экспортировать текст презентации (.md)"
              className="inline-flex h-7 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 text-xs font-medium text-[#323130] hover:border-[var(--theme-accent)] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-[#605E5C]" />
              <span className="hidden xl:inline">Конспект</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              title="Печать или сохранение в PDF"
              className={iconBtn + ' text-[#323130] hover:bg-[#EDEBE9]'}
            >
              <Printer className="h-3.5 w-3.5" />
            </button>
          </div>
        </DoskaRibbonPortal>
      )}

      {/* Left Decks Rail */}
      {showDocsPane && (
        <aside className="print:hidden flex w-[225px] shrink-0 flex-col border-r border-[#D2D0CE] bg-[#FAF9F8]">
          <div className="shrink-0 space-y-2 border-b border-[#E1DFDD] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#181917]">Презентации</span>
              <button
                type="button"
                onClick={() => store.addSlidesDoc()}
                className="inline-flex items-center gap-1 rounded bg-[#D24726] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#B83B1E] whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="h-3 w-3" />
                <span>Новая</span>
              </button>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск..."
                className="h-8 w-full rounded border border-[#D2D0CE] bg-white pl-7 pr-2 text-xs text-[#181917] focus:border-[#D24726] focus:outline-none"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-1.5">
            {filteredDecks.map((deck) => {
              const active = deck.id === activeDoc?.id;
              const isRenaming = renamingId === deck.id;
              const isConfirmDelete = confirmDeleteId === deck.id;
              return (
                <div
                  key={deck.id}
                  onClick={() => {
                    store.selectSlidesDoc(deck.id);
                    setConfirmDeleteId(null);
                  }}
                  onDoubleClick={() => {
                    setRenamingId(deck.id);
                    setRenameDraft(deck.title);
                  }}
                  className={`group flex items-start justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#D24726] bg-white shadow-xs'
                      : 'border-transparent hover:border-[#E1DFDD] hover:bg-white/80'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {isRenaming ? (
                      <input
                        data-native-undo="true"
                        autoFocus
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onBlur={() => {
                          if (renameDraft.trim()) {
                            store.updateSlidesDoc(deck.id, (d) => ({
                              ...d,
                              title: renameDraft.trim(),
                            }));
                          }
                          setRenamingId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            if (renameDraft.trim()) {
                              store.updateSlidesDoc(deck.id, (d) => ({
                                ...d,
                                title: renameDraft.trim(),
                              }));
                            }
                            setRenamingId(null);
                          }
                          if (e.key === 'Escape') setRenamingId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full rounded border border-[#D24726] bg-white px-1.5 py-0.5 text-xs font-medium text-[#181917] focus:outline-none"
                      />
                    ) : (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Presentation className="h-3.5 w-3.5 shrink-0 text-[#D24726]" />
                        <span className="truncate text-xs font-semibold text-[#181917]">
                          {deck.title || 'Без названия'}
                        </span>
                      </div>
                    )}
                    <div className="mt-1 text-[10.5px] text-[#787A74] tabular-nums">
                      Слайдов: {deck.slides.length}
                    </div>
                  </div>

                  {store.workspace.slidesDocs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isConfirmDelete) {
                          store.deleteSlidesDoc(deck.id);
                          setConfirmDeleteId(null);
                        } else {
                          setConfirmDeleteId(deck.id);
                        }
                      }}
                      onBlur={() => setConfirmDeleteId(null)}
                      title={isConfirmDelete ? 'Подтвердить удаление' : 'Удалить презентацию'}
                      className={`shrink-0 rounded p-1 transition-colors ${
                        isConfirmDelete
                          ? 'bg-[#B91C1C] text-white'
                          : 'text-[#9A9C96] opacity-0 group-hover:opacity-100 hover:bg-[#FEE2E2] hover:text-[#B91C1C]'
                      }`}
                    >
                      {isConfirmDelete ? <Check className="h-3 w-3" /> : <Trash2 className="h-3 w-3" />}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      )}

      {activeDoc && activeSlide ? (
        <>
          {/* Slide Thumbnails Rail */}
          <aside className="print:hidden flex w-[196px] shrink-0 flex-col border-r border-[#D2D0CE] bg-[#F3F2F1]">
            <div className="flex items-center justify-between gap-1 border-b border-[#E1DFDD] px-2.5 py-2">
              <input
                value={activeDoc.title}
                onChange={(e) =>
                  store.updateSlidesDoc(activeDoc.id, (d) => ({ ...d, title: e.target.value }))
                }
                aria-label="Название презентации"
                className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-xs font-semibold text-[#181917] hover:border-[#D2D0CE] focus:border-[#D24726] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => store.addSlideToDoc(activeDoc.id)}
                title="Новый слайд"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[#4B4D48] hover:bg-white hover:text-[#D24726] shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2">
              {activeDoc.slides.map((slide, idx) => {
                const isActive = slide.id === activeSlide.id;
                return (
                  <div
                    key={slide.id}
                    onClick={() =>
                      store.updateSlidesDoc(activeDoc.id, (d) => ({ ...d, activeSlideId: slide.id }))
                    }
                    className={`group rounded-md border p-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#D24726] bg-white ring-1 ring-[#D24726]/30'
                        : 'border-transparent hover:border-[#D2D0CE] hover:bg-white/70'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-1 text-[10px] text-[#605E5C] tabular-nums">
                      <span className="inline-flex items-center gap-1 font-mono font-semibold">
                        <span>{idx + 1}</span>
                        {slide.hidden && <EyeOff className="h-2.5 w-2.5 text-[#B45309]" />}
                      </span>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            store.moveSlideInDoc(activeDoc.id, slide.id, -1);
                          }}
                          className="rounded p-0.5 hover:bg-[#EDEBE9] disabled:opacity-30"
                          title="Выше"
                        >
                          <ArrowUp className="h-2.5 w-2.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === activeDoc.slides.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            store.moveSlideInDoc(activeDoc.id, slide.id, 1);
                          }}
                          className="rounded p-0.5 hover:bg-[#EDEBE9] disabled:opacity-30"
                          title="Ниже"
                        >
                          <ArrowDown className="h-2.5 w-2.5" />
                        </button>
                        {activeDoc.slides.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              store.deleteSlideInDoc(activeDoc.id, slide.id);
                            }}
                            className="rounded p-0.5 text-[#B91C1C] hover:bg-[#FEE2E2]"
                            title="Удалить слайд"
                          >
                            <Trash2 className="h-2.5 w-2.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <SlidePreviewCard
                      slide={slide}
                      theme={activeDoc.theme}
                      aspectRatio={activeDoc.pageSettings?.aspectRatio}
                    />
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Slide Stage + Speaker Notes (hidden during print) */}
          <div className="print:hidden flex min-w-0 flex-1 flex-col overflow-hidden">
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-5 sm:p-8">
              {(() => {
                const isRatio43 = activeDoc.pageSettings?.aspectRatio === '4:3';
                const stageRatioClass = isRatio43
                  ? 'aspect-[4/3] max-w-[840px]'
                  : 'aspect-video max-w-[940px]';
                const currentSlideIndex = activeDoc.slides.findIndex((s) => s.id === activeSlide.id);
                const isTitleSlide = activeSlide.layout === 'title';
                const skipHeaderFooter =
                  isTitleSlide && (activeDoc.pageSettings?.skipTitleSlide ?? true);
                const showHeaderFooter =
                  !skipHeaderFooter &&
                  Boolean(
                    activeDoc.pageSettings?.headerText ||
                      activeDoc.pageSettings?.footerText ||
                      activeDoc.pageSettings?.showSlideNumbers ||
                      activeDoc.pageSettings?.showDate
                  );
                const scale = activeSlide.fontScale ?? activeDoc.pageSettings?.fontScale ?? 'md';
                const titleSizeClass =
                  scale === 'sm'
                    ? 'text-xl sm:text-2xl'
                    : scale === 'lg'
                      ? 'text-3xl sm:text-4xl'
                      : 'text-2xl sm:text-3xl';
                const bodySizeClass =
                  scale === 'sm'
                    ? 'text-xs sm:text-sm'
                    : scale === 'lg'
                      ? 'text-base sm:text-lg'
                      : 'text-sm sm:text-base';

                return (
                  <div
                    className={`${stageRatioClass} w-full rounded-md p-8 sm:p-12 shadow-md flex flex-col relative ${themeMeta.canvasClass}`}
                  >
                    {/* Header Strip */}
                    {showHeaderFooter && activeDoc.pageSettings?.headerText && (
                      <div className="absolute top-3 left-6 right-6 flex items-center justify-between text-[11px] opacity-60 font-medium">
                        <span>
                          {activeDoc.pageSettings.headerText
                            .replace('{презентация}', activeDoc.title)
                            .replace('{слайд}', String(currentSlideIndex + 1))}
                        </span>
                      </div>
                    )}

                    {activeSlide.hidden && (
                      <div className="mb-2 inline-flex items-center gap-1 self-start rounded border border-[#F59E0B]/40 bg-[#FEF3C7] px-2 py-0.5 text-[10.5px] font-medium text-[#92400E]">
                        <EyeOff className="h-3 w-3" />
                        <span>Слайд скрыт в режиме показа</span>
                      </div>
                    )}

                    {activeSlide.layout === 'title' ? (
                      <div className="flex flex-1 flex-col items-center justify-center text-center">
                        <div
                          className={`mb-5 h-1 w-16 rounded-sm ${themeMeta.accentBarClass}`}
                          style={
                            activeSlide.accentColor
                              ? { backgroundColor: activeSlide.accentColor }
                              : undefined
                          }
                        />
                        <input
                          value={activeSlide.title}
                          onChange={(e) =>
                            store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                              title: e.target.value,
                            })
                          }
                          placeholder="Заголовок презентации..."
                          className={`w-full bg-transparent text-center ${
                            scale === 'sm'
                              ? 'text-2xl sm:text-3xl'
                              : scale === 'lg'
                                ? 'text-4xl sm:text-5xl'
                                : 'text-3xl sm:text-4xl'
                          } font-bold tracking-tight focus:outline-none ${themeMeta.titleClass}`}
                        />
                        <textarea
                          value={activeSlide.subtitle ?? activeSlide.body}
                          onChange={(e) =>
                            store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                              subtitle: e.target.value,
                              body: e.target.value,
                            })
                          }
                          placeholder="Подзаголовок или краткое описание..."
                          rows={2}
                          className={`mt-4 w-full max-w-xl resize-none bg-transparent text-center ${
                            scale === 'sm'
                              ? 'text-sm sm:text-base'
                              : scale === 'lg'
                                ? 'text-lg sm:text-xl'
                                : 'text-base sm:text-lg'
                          } focus:outline-none ${themeMeta.bodyClass}`}
                        />
                      </div>
                    ) : activeSlide.layout === 'quote' ? (
                  <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                    <div
                      className={`mb-4 h-1 w-12 rounded-sm ${themeMeta.accentBarClass}`}
                      style={
                        activeSlide.accentColor
                          ? { backgroundColor: activeSlide.accentColor }
                          : undefined
                      }
                    />
                    <input
                      value={activeSlide.title}
                      onChange={(e) =>
                        store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                          title: e.target.value,
                        })
                      }
                      placeholder="Тема цитаты..."
                      className={`mb-3 w-full bg-transparent text-center text-sm font-semibold uppercase tracking-wider opacity-75 focus:outline-none ${themeMeta.titleClass}`}
                    />
                    <textarea
                      value={activeSlide.body}
                      onChange={(e) =>
                        store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                          body: e.target.value,
                        })
                      }
                      placeholder="Введите главную цитату или ключевой вывод..."
                      rows={3}
                      className={`w-full max-w-2xl resize-none bg-transparent text-center text-2xl sm:text-3xl font-semibold italic leading-snug focus:outline-none ${themeMeta.titleClass}`}
                    />
                    <input
                      value={activeSlide.quoteAuthor ?? ''}
                      onChange={(e) =>
                        store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                          quoteAuthor: e.target.value,
                        })
                      }
                      placeholder="— Автор или источник"
                      className={`mt-4 w-full max-w-md bg-transparent text-center text-sm focus:outline-none ${themeMeta.bodyClass}`}
                    />
                  </div>
                ) : activeSlide.layout === 'metrics' ? (
                  <>
                    <div
                      className={`mb-3 h-1 w-12 rounded-sm ${themeMeta.accentBarClass}`}
                      style={
                        activeSlide.accentColor
                          ? { backgroundColor: activeSlide.accentColor }
                          : undefined
                      }
                    />
                    <input
                      value={activeSlide.title}
                      onChange={(e) =>
                        store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                          title: e.target.value,
                        })
                      }
                      placeholder="Заголовок показателей..."
                      className={`w-full bg-transparent text-2xl sm:text-3xl font-bold tracking-tight focus:outline-none ${alignClass} ${themeMeta.titleClass}`}
                    />
                    <div className={`my-3 h-px w-full ${themeMeta.dividerClass}`} />
                    <div className="grid grid-cols-3 gap-4 my-2">
                      {(activeSlide.kpis && activeSlide.kpis.length > 0
                        ? activeSlide.kpis
                        : [
                            { value: '120%', label: 'Показатель 1' },
                            { value: '30 шт.', label: 'Показатель 2' },
                            { value: '4 нед.', label: 'Показатель 3' },
                          ]
                      )
                        .slice(0, 3)
                        .map((kpi, idx) => (
                          <div
                            key={idx}
                            className={`rounded-md p-4 flex flex-col justify-center ${themeMeta.cardClass}`}
                          >
                            <input
                              value={kpi.value}
                              onChange={(e) => handleUpdateKpi(idx, { value: e.target.value })}
                              placeholder="0"
                              className={`w-full bg-transparent text-2xl sm:text-3xl font-bold tabular-nums focus:outline-none ${themeMeta.titleClass}`}
                            />
                            <input
                              value={kpi.label}
                              onChange={(e) => handleUpdateKpi(idx, { label: e.target.value })}
                              placeholder="Подпись"
                              className={`mt-1 w-full bg-transparent text-xs opacity-80 focus:outline-none ${themeMeta.bodyClass}`}
                            />
                          </div>
                        ))}
                    </div>
                    <textarea
                      value={activeSlide.body}
                      onChange={(e) =>
                        store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                          body: e.target.value,
                        })
                      }
                      placeholder="Пояснение к цифрам или комментарий..."
                      className={`mt-3 min-h-0 w-full flex-1 resize-none bg-transparent text-sm sm:text-base leading-relaxed focus:outline-none ${alignClass} ${themeMeta.bodyClass}`}
                    />
                  </>
                ) : activeSlide.layout === 'image-text' ? (
                  <>
                    <div
                      className={`mb-3 h-1 w-12 rounded-sm ${themeMeta.accentBarClass}`}
                      style={
                        activeSlide.accentColor
                          ? { backgroundColor: activeSlide.accentColor }
                          : undefined
                      }
                    />
                    <input
                      value={activeSlide.title}
                      onChange={(e) =>
                        store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                          title: e.target.value,
                        })
                      }
                      placeholder="Заголовок слайда..."
                      className={`w-full bg-transparent text-2xl sm:text-3xl font-bold tracking-tight focus:outline-none ${alignClass} ${themeMeta.titleClass}`}
                    />
                    <div className={`my-3 h-px w-full ${themeMeta.dividerClass}`} />
                    <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 items-stretch">
                      <div
                        className={`col-span-5 relative flex flex-col items-center justify-center overflow-hidden rounded-md ${themeMeta.cardClass}`}
                      >
                        {activeSlide.imageUrl ? (
                          <>
                            <img
                              src={activeSlide.imageUrl}
                              alt={activeSlide.title || 'Слайд'}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                                  imageUrl: undefined,
                                })
                              }
                              title="Удалить изображение"
                              className="absolute right-2 top-2 rounded bg-black/60 p-1 text-white hover:bg-black/80"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => imageInputRef.current?.click()}
                            className="flex flex-col items-center gap-2 p-4 text-center opacity-75 hover:opacity-100"
                          >
                            <ImagePlus className="h-7 w-7" />
                            <span className="text-xs font-medium">Загрузить изображение</span>
                          </button>
                        )}
                      </div>
                      <textarea
                        value={activeSlide.body}
                        onChange={(e) =>
                          store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                            body: e.target.value,
                          })
                        }
                        placeholder="Текст или тезисы справа от изображения..."
                        className={`col-span-7 h-full w-full resize-none bg-transparent text-sm sm:text-base leading-relaxed focus:outline-none ${alignClass} ${themeMeta.bodyClass}`}
                      />
                    </div>
                  </>
                ) : activeSlide.layout === 'two-column' ? (
                  <>
                    <div
                      className={`mb-3 h-1 w-12 rounded-sm ${themeMeta.accentBarClass}`}
                      style={
                        activeSlide.accentColor
                          ? { backgroundColor: activeSlide.accentColor }
                          : undefined
                      }
                    />
                    <input
                      value={activeSlide.title}
                      onChange={(e) =>
                        store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                          title: e.target.value,
                        })
                      }
                      placeholder="Заголовок слайда..."
                      className={`w-full bg-transparent text-2xl sm:text-3xl font-bold tracking-tight focus:outline-none ${alignClass} ${themeMeta.titleClass}`}
                    />
                    <div className={`my-3 h-px w-full ${themeMeta.dividerClass}`} />
                    <div className="grid min-h-0 flex-1 grid-cols-2 gap-6">
                      <textarea
                        value={activeSlide.body}
                        onChange={(e) =>
                          store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                            body: e.target.value,
                          })
                        }
                        placeholder="Левая колонка..."
                        className={`h-full w-full resize-none bg-transparent text-sm sm:text-base leading-relaxed focus:outline-none ${alignClass} ${themeMeta.bodyClass}`}
                      />
                      <textarea
                        value={activeSlide.rightBody ?? ''}
                        onChange={(e) =>
                          store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                            rightBody: e.target.value,
                          })
                        }
                        placeholder="Правая колонка..."
                        className={`h-full w-full resize-none bg-transparent text-sm sm:text-base leading-relaxed focus:outline-none ${alignClass} ${themeMeta.bodyClass}`}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div
                      className={`mb-3 h-1 w-12 rounded-sm ${themeMeta.accentBarClass}`}
                      style={
                        activeSlide.accentColor
                          ? { backgroundColor: activeSlide.accentColor }
                          : undefined
                      }
                    />
                    <input
                      value={activeSlide.title}
                      onChange={(e) =>
                        store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                          title: e.target.value,
                        })
                      }
                      placeholder="Заголовок слайда..."
                      className={`w-full bg-transparent text-2xl sm:text-3xl font-bold tracking-tight focus:outline-none ${alignClass} ${themeMeta.titleClass}`}
                    />
                    <div className={`my-3 h-px w-full ${themeMeta.dividerClass}`} />
                    <textarea
                      value={activeSlide.body}
                      onChange={(e) =>
                        store.updateSlideInDoc(activeDoc.id, activeSlide.id, {
                          body: e.target.value,
                        })
                      }
                      placeholder="Основной текст или тезисы слайда..."
                      className={`min-h-0 w-full flex-1 resize-none bg-transparent ${bodySizeClass} leading-relaxed focus:outline-none ${alignClass} ${themeMeta.bodyClass}`}
                    />
                  </>
                )}

                {/* Slide Footer Strip */}
                {showHeaderFooter && (
                  <div className="absolute bottom-3 left-6 right-6 flex items-center justify-between text-[11px] opacity-65 font-medium tabular-nums">
                    <div className="flex items-center gap-3">
                      {activeDoc.pageSettings?.showDate && (
                        <span>{new Date().toLocaleDateString('ru-RU')}</span>
                      )}
                      {activeDoc.pageSettings?.footerText && (
                        <span>
                          {activeDoc.pageSettings.footerText
                            .replace('{презентация}', activeDoc.title)
                            .replace('{автор}', 'Доска')}
                        </span>
                      )}
                    </div>
                    {activeDoc.pageSettings?.showSlideNumbers !== false && (
                      <span className="font-mono">
                        {currentSlideIndex + 1} / {activeDoc.slides.length}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

            {/* Speaker Notes */}
            <div className="shrink-0 border-t border-[#D2D0CE] bg-[#FAF9F8] px-4 py-2">
              <div className="mb-1 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-wide text-[#787A74]">
                <span>Заметки докладчика</span>
                <span className="font-mono tabular-nums font-normal normal-case">
                  Слайд {activeDoc.slides.findIndex((s) => s.id === activeSlide.id) + 1} из{' '}
                  {activeDoc.slides.length}
                </span>
              </div>
              <textarea
                value={activeSlide.notes ?? ''}
                onChange={(e) =>
                  store.updateSlideInDoc(activeDoc.id, activeSlide.id, { notes: e.target.value })
                }
                rows={2}
                placeholder="Подсказки к выступлению на этом слайде..."
                className="w-full resize-none rounded border border-[#E1DFDD] bg-white px-2.5 py-1.5 text-xs text-[#252423] focus:border-[#D24726] focus:outline-none"
              />
            </div>
          </div>

          {/* Print-only deck pages */}
          <div className="hidden print:block w-full space-y-6 p-4">
            {visibleSlidesForShow.map((slide, i) => {
              const isRatio43 = activeDoc.pageSettings?.aspectRatio === '4:3';
              const isTitle = slide.layout === 'title';
              const skipPrintHF = isTitle && (activeDoc.pageSettings?.skipTitleSlide ?? true);
              const showPrintHF =
                !skipPrintHF &&
                Boolean(
                  activeDoc.pageSettings?.headerText ||
                    activeDoc.pageSettings?.footerText ||
                    activeDoc.pageSettings?.showSlideNumbers ||
                    activeDoc.pageSettings?.showDate
                );

              return (
                <div
                  key={slide.id}
                  className={`${
                    isRatio43 ? 'aspect-[4/3]' : 'aspect-video'
                  } w-full break-after-page rounded-md p-10 flex flex-col justify-between ${
                    themeMeta.canvasClass
                  }`}
                >
                  <div>
                    {showPrintHF && activeDoc.pageSettings?.headerText ? (
                      <div className="mb-2 text-[10px] opacity-60">
                        {activeDoc.pageSettings.headerText
                          .replace('{презентация}', activeDoc.title)
                          .replace('{слайд}', String(i + 1))}
                      </div>
                    ) : (
                      <div className="mb-2 text-[10px] opacity-60 tabular-nums">
                        {activeDoc.title} · {i + 1}/{visibleSlidesForShow.length}
                      </div>
                    )}
                    <h2 className="text-2xl font-bold">{slide.title || 'Без заголовка'}</h2>
                    <div className={`my-3 h-px w-full ${themeMeta.dividerClass}`} />
                    {slide.layout === 'metrics' && slide.kpis && slide.kpis.length > 0 && (
                      <div className="mb-4 grid grid-cols-3 gap-4">
                        {slide.kpis.slice(0, 3).map((kpi, idx) => (
                          <div key={idx} className={`rounded p-3 ${themeMeta.cardClass}`}>
                            <div className="text-xl font-bold tabular-nums">{kpi.value}</div>
                            <div className="text-xs opacity-75">{kpi.label}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    {slide.layout === 'image-text' && slide.imageUrl ? (
                      <div className="grid grid-cols-12 gap-6 items-start">
                        <img
                          src={slide.imageUrl}
                          alt={slide.title || ''}
                          className="col-span-5 max-h-60 w-full rounded object-cover"
                        />
                        <div className="col-span-7 whitespace-pre-wrap text-sm leading-relaxed">
                          {slide.body}
                        </div>
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap text-sm leading-relaxed">
                        {slide.layout === 'quote' ? `«${slide.body}»` : slide.body}
                      </div>
                    )}
                    {slide.layout === 'quote' && slide.quoteAuthor && (
                      <div className="mt-3 text-xs opacity-75">{slide.quoteAuthor}</div>
                    )}
                    {slide.layout === 'two-column' && slide.rightBody && (
                      <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">
                        {slide.rightBody}
                      </div>
                    )}
                  </div>

                  {showPrintHF && (
                    <div className="mt-6 pt-3 border-t border-current/15 flex items-center justify-between text-[10px] opacity-65 tabular-nums">
                      <div className="flex items-center gap-3">
                        {activeDoc.pageSettings?.showDate && (
                          <span>{new Date().toLocaleDateString('ru-RU')}</span>
                        )}
                        {activeDoc.pageSettings?.footerText && (
                          <span>
                            {activeDoc.pageSettings.footerText
                              .replace('{презентация}', activeDoc.title)
                              .replace('{автор}', 'Доска')}
                          </span>
                        )}
                      </div>
                      {activeDoc.pageSettings?.showSlideNumbers !== false && (
                        <span className="font-mono">{i + 1} / {visibleSlidesForShow.length}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center p-8">
          <button
            type="button"
            onClick={() => store.addSlidesDoc()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D24726] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B83B1E]"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Создать презентацию</span>
          </button>
        </div>
      )}

      {/* Fullscreen Slideshow Overlay with Timer, Notes, Overview Grid & Laser Pointer */}
      {presentingSlide && activeDoc && presentingIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#111211] p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Режим показа слайдов"
          onMouseMove={(e) => {
            if (!laserEnabled) return;
            setLaserPos({ x: e.clientX, y: e.clientY });
          }}
          onMouseLeave={() => setLaserPos(null)}
        >
          {laserEnabled && laserPos && (
            <div
              className="pointer-events-none fixed z-[60] h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EF4444] shadow-[0_0_12px_3px_rgba(239,68,68,0.8)]"
              style={{ left: laserPos.x, top: laserPos.y }}
            />
          )}

          {showPresenterGrid ? (
            <div className="w-full max-w-[1160px] flex-1 overflow-y-auto py-4">
              <div className="mb-4 flex items-center justify-between text-white">
                <span className="text-sm font-semibold">Обзор слайдов</span>
                <button
                  type="button"
                  onClick={() => setShowPresenterGrid(false)}
                  className="rounded px-2.5 py-1 text-xs bg-white/10 hover:bg-white/20"
                >
                  Вернуться к показу (G)
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {visibleSlidesForShow.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => {
                      setPresentingIndex(idx);
                      setShowPresenterGrid(false);
                    }}
                    className={`rounded-md p-1.5 text-left transition-colors ${
                      idx === presentingIndex
                        ? 'ring-2 ring-[#D24726] bg-white/15'
                        : 'bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="mb-1 text-[10px] text-white/75 font-mono tabular-nums">
                      Слайд {idx + 1}
                    </div>
                    <SlidePreviewCard
                      slide={slide}
                      theme={activeDoc.theme}
                      aspectRatio={activeDoc.pageSettings?.aspectRatio}
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex w-full max-w-[1200px] flex-1 min-h-0 flex-col items-center justify-center gap-4">
              {(() => {
                const isRatio43 = activeDoc.pageSettings?.aspectRatio === '4:3';
                const presRatioClass = isRatio43
                  ? 'aspect-[4/3] max-w-[960px]'
                  : 'aspect-video max-w-[1200px]';
                const isTitle = presentingSlide.layout === 'title';
                const skipPresHF = isTitle && (activeDoc.pageSettings?.skipTitleSlide ?? true);
                const showPresHF =
                  !skipPresHF &&
                  Boolean(
                    activeDoc.pageSettings?.headerText ||
                      activeDoc.pageSettings?.footerText ||
                      activeDoc.pageSettings?.showSlideNumbers ||
                      activeDoc.pageSettings?.showDate
                  );

                return (
                  <div
                    className={`${presRatioClass} w-full max-h-[76vh] rounded-md p-10 sm:p-14 shadow-2xl flex flex-col relative ${themeMeta.canvasClass}`}
                  >
                    {/* Presenter Top Header */}
                    {showPresHF && activeDoc.pageSettings?.headerText && (
                      <div className="absolute top-4 left-10 right-10 flex items-center justify-between text-xs opacity-65 font-medium">
                        <span>
                          {activeDoc.pageSettings.headerText
                            .replace('{презентация}', activeDoc.title)
                            .replace('{слайд}', String(presentingIndex + 1))}
                        </span>
                      </div>
                    )}

                    {presentingSlide.layout === 'title' ? (
                  <div className="flex flex-1 flex-col items-center justify-center text-center">
                    <div
                      className={`mb-6 h-1.5 w-20 rounded-sm ${themeMeta.accentBarClass}`}
                      style={
                        presentingSlide.accentColor
                          ? { backgroundColor: presentingSlide.accentColor }
                          : undefined
                      }
                    />
                    <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
                      {presentingSlide.title || 'Без заголовка'}
                    </h1>
                    {(presentingSlide.subtitle || presentingSlide.body) && (
                      <p className="mt-5 max-w-2xl whitespace-pre-wrap text-xl opacity-85">
                        {presentingSlide.subtitle || presentingSlide.body}
                      </p>
                    )}
                  </div>
                ) : presentingSlide.layout === 'quote' ? (
                  <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                    <div
                      className={`mb-6 h-1.5 w-16 rounded-sm ${themeMeta.accentBarClass}`}
                      style={
                        presentingSlide.accentColor
                          ? { backgroundColor: presentingSlide.accentColor }
                          : undefined
                      }
                    />
                    {presentingSlide.title && (
                      <div className="mb-3 text-sm font-semibold uppercase tracking-widest opacity-70">
                        {presentingSlide.title}
                      </div>
                    )}
                    <blockquote className="max-w-3xl text-3xl sm:text-4xl font-semibold italic leading-snug">
                      «{presentingSlide.body}»
                    </blockquote>
                    {presentingSlide.quoteAuthor && (
                      <div className="mt-5 text-base opacity-80">{presentingSlide.quoteAuthor}</div>
                    )}
                  </div>
                ) : presentingSlide.layout === 'metrics' ? (
                  <>
                    <div
                      className={`mb-4 h-1.5 w-14 rounded-sm ${themeMeta.accentBarClass}`}
                      style={
                        presentingSlide.accentColor
                          ? { backgroundColor: presentingSlide.accentColor }
                          : undefined
                      }
                    />
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                      {presentingSlide.title || 'Без заголовка'}
                    </h2>
                    <div className={`my-4 h-px w-full ${themeMeta.dividerClass}`} />
                    <div className="grid grid-cols-3 gap-6 my-3">
                      {(presentingSlide.kpis ?? []).slice(0, 3).map((kpi, idx) => (
                        <div key={idx} className={`rounded-lg p-6 ${themeMeta.cardClass}`}>
                          <div className="text-4xl font-bold tabular-nums">{kpi.value || '—'}</div>
                          <div className="mt-2 text-sm opacity-80">{kpi.label}</div>
                        </div>
                      ))}
                    </div>
                    {presentingSlide.body && (
                      <div className="mt-4 whitespace-pre-wrap text-lg leading-relaxed opacity-90">
                        {presentingSlide.body}
                      </div>
                    )}
                  </>
                ) : presentingSlide.layout === 'image-text' ? (
                  <>
                    <div
                      className={`mb-4 h-1.5 w-14 rounded-sm ${themeMeta.accentBarClass}`}
                      style={
                        presentingSlide.accentColor
                          ? { backgroundColor: presentingSlide.accentColor }
                          : undefined
                      }
                    />
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                      {presentingSlide.title || 'Без заголовка'}
                    </h2>
                    <div className={`my-4 h-px w-full ${themeMeta.dividerClass}`} />
                    <div className="grid flex-1 grid-cols-12 gap-8 items-center min-h-0">
                      <div className={`col-span-5 h-full max-h-[420px] overflow-hidden rounded-lg flex items-center justify-center ${themeMeta.cardClass}`}>
                        {presentingSlide.imageUrl ? (
                          <img
                            src={presentingSlide.imageUrl}
                            alt={presentingSlide.title || ''}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="h-12 w-12 opacity-40" />
                        )}
                      </div>
                      <div className="col-span-7 whitespace-pre-wrap text-xl leading-relaxed">
                        {presentingSlide.body}
                      </div>
                    </div>
                  </>
                ) : presentingSlide.layout === 'two-column' ? (
                  <>
                    <div
                      className={`mb-4 h-1.5 w-14 rounded-sm ${themeMeta.accentBarClass}`}
                      style={
                        presentingSlide.accentColor
                          ? { backgroundColor: presentingSlide.accentColor }
                          : undefined
                      }
                    />
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                      {presentingSlide.title || 'Без заголовка'}
                    </h2>
                    <div className={`my-4 h-px w-full ${themeMeta.dividerClass}`} />
                    <div className="grid flex-1 grid-cols-2 gap-8 whitespace-pre-wrap text-lg leading-relaxed">
                      <div>{presentingSlide.body}</div>
                      <div>{presentingSlide.rightBody}</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div
                      className={`mb-4 h-1.5 w-14 rounded-sm ${themeMeta.accentBarClass}`}
                      style={
                        presentingSlide.accentColor
                          ? { backgroundColor: presentingSlide.accentColor }
                          : undefined
                      }
                    />
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                      {presentingSlide.title || 'Без заголовка'}
                    </h2>
                    <div className={`my-4 h-px w-full ${themeMeta.dividerClass}`} />
                    <div className="flex-1 whitespace-pre-wrap text-xl leading-relaxed">
                      {presentingSlide.body}
                    </div>
                  </>
                )}

                {/* Presenter Footer Strip */}
                {showPresHF && (
                  <div className="absolute bottom-4 left-10 right-10 flex items-center justify-between text-xs opacity-70 font-medium tabular-nums">
                    <div className="flex items-center gap-4">
                      {activeDoc.pageSettings?.showDate && (
                        <span>{new Date().toLocaleDateString('ru-RU')}</span>
                      )}
                      {activeDoc.pageSettings?.footerText && (
                        <span>
                          {activeDoc.pageSettings.footerText
                            .replace('{презентация}', activeDoc.title)
                            .replace('{автор}', 'Доска')}
                        </span>
                      )}
                    </div>
                    {activeDoc.pageSettings?.showSlideNumbers !== false && (
                      <span className="font-mono">
                        {presentingIndex + 1} / {visibleSlidesForShow.length}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

              {showPresenterNotes && (
                <div className="w-full max-w-[920px] rounded-lg border border-white/15 bg-black/60 px-4 py-2.5 text-xs text-white/90">
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-white/60">
                    Заметки к слайду {presentingIndex + 1}
                  </div>
                  <div className="whitespace-pre-wrap">
                    {presentingSlide.notes?.trim() || 'Нет заметок для этого слайда.'}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Presenter Dock Bar */}
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-white/10 px-3.5 py-1.5 text-xs text-white">
            <button
              type="button"
              disabled={presentingIndex === 0}
              onClick={() => setPresentingIndex((i) => (i !== null ? Math.max(0, i - 1) : 0))}
              className="rounded px-2 py-1 hover:bg-white/15 disabled:opacity-40"
            >
              Назад
            </button>
            <span className="font-mono tabular-nums">
              {presentingIndex + 1} / {visibleSlidesForShow.length}
            </span>
            <button
              type="button"
              disabled={presentingIndex === visibleSlidesForShow.length - 1}
              onClick={() =>
                setPresentingIndex((i) =>
                  i !== null ? Math.min(visibleSlidesForShow.length - 1, i + 1) : 0
                )
              }
              className="rounded px-2 py-1 hover:bg-white/15 disabled:opacity-40"
            >
              Далее
            </button>

            <span className="h-3 w-px bg-white/25" aria-hidden="true" />

            <span className="font-mono tabular-nums text-white/90">{formatTimerClock(elapsedSec)}</span>
            <button
              type="button"
              onClick={() => setTimerRunning((v) => !v)}
              title={timerRunning ? 'Пауза таймера' : 'Продолжить таймер'}
              className="rounded p-1 hover:bg-white/15"
            >
              {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setElapsedSec(0)}
              title="Сбросить таймер"
              className="rounded p-1 hover:bg-white/15"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <span className="h-3 w-px bg-white/25" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setShowPresenterNotes((v) => !v)}
              title="Показать/скрыть заметки докладчика (N)"
              className={`inline-flex items-center gap-1 rounded px-2 py-1 ${
                showPresenterNotes ? 'bg-white/25' : 'hover:bg-white/15'
              }`}
            >
              <StickyNote className="h-3.5 w-3.5" />
              <span>Заметки</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPresenterGrid((v) => !v)}
              title="Обзор всех слайдов (G)"
              className={`inline-flex items-center gap-1 rounded px-2 py-1 ${
                showPresenterGrid ? 'bg-white/25' : 'hover:bg-white/15'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Обзор</span>
            </button>
            <button
              type="button"
              onClick={() => setLaserEnabled((v) => !v)}
              title="Лазерная указка (L)"
              className={`inline-flex items-center gap-1 rounded px-2 py-1 ${
                laserEnabled ? 'bg-[#EF4444]/80' : 'hover:bg-white/15'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Указка</span>
            </button>

            <span className="h-3 w-px bg-white/25" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setPresentingIndex(null)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-white/15"
            >
              <X className="h-3.5 w-3.5" />
              <span>Выход (Esc)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
