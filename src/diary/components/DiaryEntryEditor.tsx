import {
  AlignLeft,
  ArrowUpDown,
  Bookmark,
  Check,
  CheckSquare,
  ChevronDown,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  File as FileIcon,
  FilePlus2,
  FileText,
  FolderPlus,
  Grid2x2,
  Image as ImageIcon,
  Music,
  Paintbrush,
  PanelLeft,
  Paperclip,
  PenLine,
  Pin,
  Plus,
  Square,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { UnifiedSelect } from '../../components/UnifiedSelect';
import { saveBlobFile } from '../../utils/fileExport';
import {
  createMediaId,
  deleteMediaBlob,
  loadMediaBlob,
  saveMediaBlob,
} from '../../utils/mediaVault';
import type {
  DiaryAnnotationStroke,
  DiaryAttachment,
  DiaryDrawing,
  DiaryEntry,
  DiarySection,
} from '../types';
import type { DiaryViewSettings } from './DiaryApp';
import { DiaryRibbonPortal } from './DiaryRibbonPortal';
import { DrawingModal } from './DrawingModal';
import { RichTextEditor } from './RichTextEditor';

interface DiaryEntryEditorProps {
  entry: DiaryEntry;
  sections: DiarySection[];
  viewSettings: DiaryViewSettings;
  onUpdateViewSettings: (patch: Partial<DiaryViewSettings>) => void;
  onSelectSection: (sectionId: string) => void;
  onCreateEntry: () => void;
  onCreateSection: () => void;
  onDuplicateEntry: (entryId: string) => void;
  onDeleteEntry: (entryId: string) => void;
  onUpdateEntry: (entryId: string, updater: (entry: DiaryEntry) => DiaryEntry) => void;
  onAddTask: (entryId: string, text: string) => void;
  onToggleTask: (entryId: string, taskId: string) => void;
  onDeleteTask: (entryId: string, taskId: string) => void;
  onAddAttachment: (entryId: string, attachment: DiaryAttachment) => void;
  onDeleteAttachment: (entryId: string, attachmentId: string) => void;
  onAddDrawing: (entryId: string, drawing: DiaryDrawing) => void;
  onDeleteDrawing: (entryId: string, drawingId: string) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

const ANNOTATION_COLORS = ['#E11D48', '#185ABD', '#B45309', '#107C41', '#181917'];

const NOTE_TEMPLATES: Array<{ id: string; label: string; html: string; text: string }> = [
  {
    id: 'daily',
    label: 'Ежедневная заметка',
    html: '<h2>Главное за день</h2><ul><li>Событие или наблюдение</li></ul><h2>Мысли и выводы</h2><p><br></p>',
    text: 'Главное за день\n• Событие или наблюдение\n\nМысли и выводы\n',
  },
  {
    id: 'idea',
    label: 'Идея / Замысел',
    html: '<h2>Суть идеи</h2><p><br></p><h2>Детали и референсы</h2><ul><li>Деталь 1</li><li>Следующий шаг</li></ul>',
    text: 'Суть идеи\n\nДетали и референсы\n• Деталь 1\n• Следующий шаг\n',
  },
  {
    id: 'plan',
    label: 'План и приоритеты',
    html: '<h2>Цель</h2><p><br></p><h2>Шаги</h2><ol><li>Первый шаг</li><li>Второй шаг</li></ol>',
    text: 'Цель\n\nШаги\n1. Первый шаг\n2. Второй шаг\n',
  },
  {
    id: 'review',
    label: 'Итоги и рефлексия',
    html: '<h2>Что получилось</h2><p><br></p><h2>Что улучшить</h2><p><br></p>',
    text: 'Что получилось\n\nЧто улучшить\n',
  },
];

function attachmentKind(mime: string): DiaryAttachment['kind'] {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  return 'file';
}

function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function formatEntryDate(timestamp: number): string {
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function DiaryEntryEditor({
  entry,
  sections,
  viewSettings,
  onUpdateViewSettings,
  onSelectSection,
  onCreateEntry,
  onCreateSection,
  onDuplicateEntry,
  onDeleteEntry,
  onUpdateEntry,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddAttachment,
  onDeleteAttachment,
  onAddDrawing,
  onDeleteDrawing,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: DiaryEntryEditorProps) {
  const [taskDraft, setTaskDraft] = useState('');
  const [tagDraft, setTagDraft] = useState('');
  const [drawingOpen, setDrawingOpen] = useState(false);
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  const [annotating, setAnnotating] = useState(false);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [annotationColor, setAnnotationColor] = useState(ANNOTATION_COLORS[0]);
  const [annotationEraser, setAnnotationEraser] = useState(false);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const annotationCanvasRef = useRef<HTMLCanvasElement>(null);
  const currentStrokeRef = useRef<DiaryAnnotationStroke | null>(null);
  const templateMenuRef = useRef<HTMLDivElement>(null);

  const activeSection = useMemo(
    () => sections.find((s) => s.id === entry.sectionId) ?? sections[0] ?? null,
    [sections, entry.sectionId]
  );

  const attachmentKey = useMemo(
    () => entry.attachments.map((a) => a.id).join('|'),
    [entry.attachments]
  );

  useEffect(() => {
    setConfirmDelete(false);
  }, [entry.id]);

  useEffect(() => {
    if (!templateMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (templateMenuRef.current && !templateMenuRef.current.contains(e.target as Node)) {
        setTemplateMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [templateMenuOpen]);

  useEffect(() => {
    let active = true;
    const created: string[] = [];
    (async () => {
      const next: Record<string, string> = {};
      for (const attachment of entry.attachments) {
        const blob = await loadMediaBlob(attachment.id);
        if (!blob) continue;
        const url = URL.createObjectURL(blob);
        next[attachment.id] = url;
        created.push(url);
      }
      if (active) setAttachmentUrls(next);
    })();
    return () => {
      active = false;
      created.forEach((url) => URL.revokeObjectURL(url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachmentKey]);

  // Отрисовка рукописных пометок поверх содержимого страницы.
  useEffect(() => {
    const canvas = annotationCanvasRef.current;
    const content = contentRef.current;
    if (!canvas || !content) return;

    const draw = () => {
      canvas.width = Math.max(1, content.clientWidth);
      canvas.height = Math.max(1, content.scrollHeight);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!showAnnotations) return;
      for (const stroke of entry.annotations) {
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.width * 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        stroke.points.forEach((point, index) => {
          const px = point.x * canvas.width;
          const py = point.y * canvas.height;
          if (index === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(content);
    return () => observer.disconnect();
  }, [entry.annotations, showAnnotations]);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      for (const file of Array.from(files)) {
        const id = createMediaId();
        await saveMediaBlob(id, file);
        onAddAttachment(entry.id, {
          id,
          name: file.name || 'Файл',
          kind: attachmentKind(file.type),
          mimeType: file.type,
          size: file.size,
          createdAt: Date.now(),
        });
      }
    },
    [entry.id, onAddAttachment]
  );

  const handleDownloadAttachment = useCallback(async (attachment: DiaryAttachment) => {
    const blob = await loadMediaBlob(attachment.id);
    if (blob) await saveBlobFile(blob, attachment.name);
  }, []);

  const handleDeleteAttachment = (attachment: DiaryAttachment) => {
    onDeleteAttachment(entry.id, attachment.id);
    void deleteMediaBlob(attachment.id);
  };

  const handleAddTask = () => {
    if (!taskDraft.trim()) return;
    onAddTask(entry.id, taskDraft);
    setTaskDraft('');
  };

  const handleAddTag = () => {
    const value = tagDraft.trim().replace(/^#/, '');
    if (!value) return;
    onUpdateEntry(entry.id, (prev) =>
      prev.tags.includes(value) ? prev : { ...prev, tags: [...prev.tags, value] }
    );
    setTagDraft('');
  };

  const handleInsertTemplate = (tpl: (typeof NOTE_TEMPLATES)[number]) => {
    setTemplateMenuOpen(false);
    onUpdateEntry(entry.id, (prev) => ({
      ...prev,
      contentHtml: prev.contentHtml ? `${prev.contentHtml}${tpl.html}` : tpl.html,
      content: prev.content ? `${prev.content}\n\n${tpl.text}` : tpl.text,
    }));
  };

  const handleCopyPageText = async () => {
    const text = `${entry.title || 'Без названия'}\n\n${entry.content}`.trim();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const pointerToNormalized = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const content = contentRef.current;
    if (!content) return { x: 0, y: 0 };
    const rect = content.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  };

  const removeStrokeAt = (nx: number, ny: number) => {
    const canvas = annotationCanvasRef.current;
    const width = canvas?.width ?? 1;
    const height = canvas?.height ?? 1;
    const hit = entry.annotations.find((stroke) =>
      stroke.points.some((point) => {
        const dx = (point.x - nx) * width;
        const dy = (point.y - ny) * height;
        return Math.hypot(dx, dy) < 14;
      })
    );
    if (hit) {
      onUpdateEntry(entry.id, (prev) => ({
        ...prev,
        annotations: prev.annotations.filter((stroke) => stroke.id !== hit.id),
      }));
    }
  };

  const handleAnnoPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!annotating) return;
    const point = pointerToNormalized(event);
    if (annotationEraser) {
      removeStrokeAt(point.x, point.y);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    currentStrokeRef.current = {
      id: createMediaId(),
      color: annotationColor,
      width: 1.5,
      points: [point],
    };
  };

  const handleAnnoPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const stroke = currentStrokeRef.current;
    const canvas = annotationCanvasRef.current;
    if (!stroke || !canvas) return;
    const point = pointerToNormalized(event);
    const last = stroke.points[stroke.points.length - 1];
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width * 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(last.x * canvas.width, last.y * canvas.height);
      ctx.lineTo(point.x * canvas.width, point.y * canvas.height);
      ctx.stroke();
    }
    stroke.points.push(point);
  };

  const handleAnnoPointerUp = () => {
    const stroke = currentStrokeRef.current;
    currentStrokeRef.current = null;
    if (stroke && stroke.points.length > 1) {
      onUpdateEntry(entry.id, (prev) => ({
        ...prev,
        annotations: [...prev.annotations, stroke],
      }));
    }
  };

  const doneTasks = entry.tasks.filter((t) => t.done).length;
  const wordCount = entry.content.trim() ? entry.content.trim().split(/\s+/).length : 0;

  const paperCanvasClass =
    viewSettings.paperStyle === 'ruled'
      ? 'onenote-paper-ruled'
      : viewSettings.paperStyle === 'grid'
        ? 'onenote-paper-grid'
        : '';

  const toolBtn =
    'inline-flex h-7 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0';

  return (
    <div className={`flex h-full min-h-0 flex-col bg-white ${paperCanvasClass}`}>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {drawingOpen && (
        <DrawingModal
          onClose={() => setDrawingOpen(false)}
          onSave={(dataUrl) =>
            onAddDrawing(entry.id, { id: createMediaId(), dataUrl, createdAt: Date.now() })
          }
        />
      )}

      {/* Contextual OneNote Ribbon Commands */}
      <DiaryRibbonPortal>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onCreateEntry} className={toolBtn} title="Новая страница">
            <FilePlus2 className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
            <span>Страница</span>
          </button>

          <button type="button" onClick={onCreateSection} className={toolBtn} title="Новый раздел">
            <FolderPlus className="h-3.5 w-3.5 text-[#7719AA]" />
            <span>Раздел</span>
          </button>

          <span className="mx-0.5 h-4 w-px bg-[#D2D0CE] shrink-0" aria-hidden="true" />

          <div className="relative shrink-0" ref={templateMenuRef}>
            <button
              type="button"
              onClick={() => setTemplateMenuOpen((v) => !v)}
              className={`${toolBtn} ${
                templateMenuOpen
                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : ''
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Шаблон</span>
              <ChevronDown className="h-3 w-3 opacity-70" />
            </button>

            {templateMenuOpen && (
              <div className="absolute left-0 top-full z-40 mt-1 w-48 rounded-md border border-[#E1DFDD] bg-white py-1 shadow-lg">
                {NOTE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleInsertTemplate(tpl)}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-[#252423] hover:bg-[#F3F2F1] transition-colors"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#605E5C] shrink-0" />
                    <span className="truncate">{tpl.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              const bothOpen = viewSettings.showSectionsPane && viewSettings.showPagesPane;
              onUpdateViewSettings({
                showSectionsPane: !bothOpen,
                showPagesPane: !bothOpen,
              });
            }}
            className={`${toolBtn} ${
              viewSettings.showSectionsPane || viewSettings.showPagesPane
                ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                : ''
            }`}
            title="Показать или скрыть панели разделов и страниц"
          >
            <PanelLeft className="h-3.5 w-3.5" />
            <span>Панели</span>
          </button>

          <div
            className="inline-flex items-center rounded border border-[#E1DFDD] bg-[#F7F7F5] p-0.5 shrink-0"
            role="group"
            aria-label="Стиль листа"
          >
            {(
              [
                { id: 'blank', label: 'Чистый', icon: Square },
                { id: 'ruled', label: 'Линейка', icon: AlignLeft },
                { id: 'grid', label: 'Клетка', icon: Grid2x2 },
              ] as const
            ).map((styleOpt) => {
              const Icon = styleOpt.icon;
              const active = viewSettings.paperStyle === styleOpt.id;
              return (
                <button
                  key={styleOpt.id}
                  type="button"
                  onClick={() => onUpdateViewSettings({ paperStyle: styleOpt.id })}
                  title={styleOpt.label}
                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-white text-[var(--theme-accent)] font-semibold shadow-2xs'
                      : 'text-[#575955] hover:text-[#181917]'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden xl:inline">{styleOpt.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateViewSettings({
                sortOrder: viewSettings.sortOrder === 'desc' ? 'asc' : 'desc',
              })
            }
            className={toolBtn}
            title="Порядок сортировки страниц"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
            <span>{viewSettings.sortOrder === 'desc' ? 'Новые' : 'Старые'}</span>
          </button>

          <span className="mx-0.5 h-4 w-px bg-[#D2D0CE] shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setAnnotating((v) => !v)}
            className={`${toolBtn} ${
              annotating
                ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                : ''
            }`}
          >
            <PenLine className="h-3.5 w-3.5" />
            <span>{annotating ? 'Готово' : 'Пометить'}</span>
          </button>

          {entry.annotations.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowAnnotations((v) => !v)}
                className={toolBtn}
                title="Показать или скрыть пометки"
              >
                {showAnnotations ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>({entry.annotations.length})</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateEntry(entry.id, (prev) => ({ ...prev, annotations: [] }))
                }
                className={`${toolBtn} text-[#B91C1C] hover:bg-[#FEF2F2]`}
                title="Очистить рукописные пометки"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {annotating && (
            <>
              {ANNOTATION_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => {
                    setAnnotationColor(color);
                    setAnnotationEraser(false);
                  }}
                  aria-label={`Цвет ${color}`}
                  className={`h-5 w-5 rounded-sm border shrink-0 ${
                    !annotationEraser && annotationColor === color
                      ? 'ring-2 ring-offset-1 ring-[var(--theme-accent)]'
                      : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
              <button
                type="button"
                onClick={() => setAnnotationEraser((v) => !v)}
                className={`${toolBtn} ${
                  annotationEraser
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                    : ''
                }`}
              >
                <Eraser className="h-3.5 w-3.5" />
                <span>Ластик</span>
              </button>
            </>
          )}

          <button type="button" onClick={() => setDrawingOpen(true)} className={toolBtn}>
            <Paintbrush className="h-3.5 w-3.5" />
            <span>Рисунок</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={toolBtn}
          >
            <Paperclip className="h-3.5 w-3.5" />
            <span>Прикрепить</span>
          </button>

          <span className="mx-0.5 h-4 w-px bg-[#D2D0CE] shrink-0" aria-hidden="true" />
        </div>
      </DiaryRibbonPortal>

      {/* Scrollable OneNote Sheet */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 sm:px-10 sm:py-7">
        {/* Quiet Page Utility Bar (Breadcrumb + Page Actions) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 text-xs text-[#6B6D68]">
          <div className="flex items-center gap-1.5 min-w-0 tabular-nums">
            {activeSection && (
              <Bookmark
                className="h-3.5 w-3.5 shrink-0"
                style={{
                  color: activeSection.color,
                  fill: activeSection.color,
                }}
              />
            )}
            <UnifiedSelect
              value={entry.sectionId}
              onChange={(e) => {
                const nextSecId = e.target.value;
                onUpdateEntry(entry.id, (prev) => ({ ...prev, sectionId: nextSecId }));
                onSelectSection(nextSecId);
              }}
              aria-label="Раздел страницы"
              className="bg-transparent text-xs font-medium text-[#575955] hover:text-[#181917] focus:outline-none cursor-pointer max-w-[180px]"
            >
              {sections.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.name}
                </option>
              ))}
            </UnifiedSelect>
            <span aria-hidden="true" className="text-[#C8C8C2]">
              /
            </span>
            <span className="text-[11px] text-[#787A74]">Страница</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                onUpdateEntry(entry.id, (prev) => ({ ...prev, pinned: !prev.pinned }))
              }
              title={entry.pinned ? 'Открепить страницу' : 'Закрепить страницу сверху'}
              className={`rounded p-1.5 transition-colors ${
                entry.pinned
                  ? 'text-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                  : 'text-[#787A74] hover:bg-[#F3F2F1] hover:text-[#181917]'
              }`}
            >
              <Pin className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onDuplicateEntry(entry.id)}
              title="Дублировать страницу"
              className="rounded p-1.5 text-[#787A74] hover:bg-[#F3F2F1] hover:text-[#181917] transition-colors"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => void handleCopyPageText()}
              title="Скопировать текст страницы"
              className="inline-flex items-center gap-1 rounded p-1.5 text-[#787A74] hover:bg-[#F3F2F1] hover:text-[#181917] transition-colors"
            >
              {copiedNotice ? (
                <Check className="h-3.5 w-3.5 text-[#15803D]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>

            {confirmDelete ? (
              <div className="inline-flex items-center gap-1 pl-1">
                <button
                  type="button"
                  onClick={() => onDeleteEntry(entry.id)}
                  className="rounded bg-[#B91C1C] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#991B1B] whitespace-nowrap"
                >
                  Удалить
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded border border-[#D2D0CE] bg-white px-1.5 py-1 text-[11px] text-[#575955] hover:bg-[#F3F2F1]"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                title="Удалить страницу"
                className="rounded p-1.5 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Iconic OneNote Page Title + Underlined Rule + Clean Unboxed Metadata */}
        <header className="max-w-[78ch] space-y-2 pb-5">
          <input
            value={entry.title}
            onChange={(e) =>
              onUpdateEntry(entry.id, (prev) => ({ ...prev, title: e.target.value }))
            }
            placeholder="Заголовок страницы..."
            className="w-full border-b border-[#E1DFDD] bg-transparent pb-2 text-2xl sm:text-[26px] font-semibold tracking-tight text-[#181917] placeholder:text-[#8B8D87] focus:border-[var(--theme-accent)] focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6B6D68] tabular-nums">
            <span className="capitalize">{formatEntryDate(entry.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span>Слов: {wordCount}</span>
            {entry.tasks.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Задачи: {doneTasks}/{entry.tasks.length}
                </span>
              </>
            )}
          </div>

          {/* Unboxed Inline Tags */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {entry.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded bg-[var(--theme-accent-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--theme-accent-ink)]"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEntry(entry.id, (prev) => ({
                      ...prev,
                      tags: prev.tags.filter((t) => t !== tag),
                    }))
                  }
                  aria-label={`Удалить тег ${tag}`}
                  className="rounded hover:bg-black/10 p-0.2"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            ))}
            <input
              data-native-undo="true"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              placeholder="+ тег"
              className="h-5 w-24 bg-transparent text-[11px] text-[#605E5C] placeholder:text-[#9A9C96] focus:outline-none"
            />
          </div>
        </header>

        {/* Writing Canvas + Tasks + Attachments + Drawings + Ink Annotations */}
        <div ref={contentRef} className="relative max-w-[78ch]">
          <RichTextEditor
            key={entry.id}
            seamless
            html={entry.contentHtml}
            onUndo={onUndo}
            onRedo={onRedo}
            canUndo={canUndo}
            canRedo={canRedo}
            onChange={(html, text) =>
              onUpdateEntry(entry.id, (prev) => ({
                ...prev,
                contentHtml: html,
                content: text,
              }))
            }
          />

          {/* Tasks */}
          <section className="mt-7 border-t border-[#EDEBE9] pt-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
                <CheckSquare className="h-3.5 w-3.5" />
                Задачи страницы
              </h3>
              <span className="text-[11px] text-[#787A74] tabular-nums">
                {doneTasks}/{entry.tasks.length}
              </span>
            </div>
            <div className="mt-2 space-y-1">
              {entry.tasks.map((task) => (
                <div
                  key={task.id}
                  className="group flex items-center gap-2 rounded px-1.5 py-1 hover:bg-[#FAF9F8]"
                >
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => onToggleTask(entry.id, task.id)}
                    className="h-3.5 w-3.5 accent-[var(--theme-accent)]"
                  />
                  <span
                    className={`min-w-0 flex-1 truncate text-sm ${
                      task.done ? 'text-[#9A9C96] line-through' : 'text-[#252423]'
                    }`}
                  >
                    {task.text}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(entry.id, task.id)}
                    className="rounded p-0.5 text-[#B0B2AC] opacity-0 transition-opacity hover:text-[#B91C1C] group-hover:opacity-100"
                    aria-label="Удалить задачу"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <input
                data-native-undo="true"
                value={taskDraft}
                onChange={(e) => setTaskDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTask();
                  }
                }}
                placeholder="Новая задача на странице..."
                className="h-7 min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white px-2.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddTask}
                className="inline-flex h-7 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1]"
              >
                <Plus className="h-3 w-3" />
                Добавить
              </button>
            </div>
          </section>

          {/* Attachments */}
          {(entry.attachments.length > 0 || entry.drawings.length > 0) && (
            <div className="mt-7 space-y-6 border-t border-[#EDEBE9] pt-5 pb-6">
              {entry.attachments.length > 0 && (
                <section>
                  <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
                    <Paperclip className="h-3.5 w-3.5" />
                    Файлы и музыка
                  </h3>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {entry.attachments.map((attachment) => {
                      const url = attachmentUrls[attachment.id];
                      return (
                        <div
                          key={attachment.id}
                          className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-2.5"
                        >
                          <div className="flex items-center gap-1.5">
                            {attachment.kind === 'audio' ? (
                              <Music className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
                            ) : attachment.kind === 'video' ? (
                              <Video className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
                            ) : attachment.kind === 'image' ? (
                              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
                            ) : (
                              <FileIcon className="h-3.5 w-3.5 shrink-0 text-[var(--theme-accent)]" />
                            )}
                            <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-[#323130]">
                              {attachment.name}
                            </span>
                            <span className="shrink-0 text-[10px] text-[#9A9C96] tabular-nums">
                              {formatSize(attachment.size)}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleDownloadAttachment(attachment)}
                              className="rounded p-0.5 text-[#787A74] hover:bg-[#EDEBE9] hover:text-[#181917]"
                              aria-label="Скачать"
                            >
                              <Download className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAttachment(attachment)}
                              className="rounded p-0.5 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                              aria-label="Удалить вложение"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                          {url && attachment.kind === 'audio' && (
                            <audio controls src={url} className="mt-2 w-full" />
                          )}
                          {url && attachment.kind === 'video' && (
                            <video
                              controls
                              src={url}
                              className="mt-2 h-[140px] w-full rounded bg-black"
                            />
                          )}
                          {url && attachment.kind === 'image' && (
                            <img
                              src={url}
                              alt={attachment.name}
                              className="mt-2 h-[120px] w-full rounded object-cover"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {entry.drawings.length > 0 && (
                <section>
                  <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
                    <Paintbrush className="h-3.5 w-3.5" />
                    Рисунки
                  </h3>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {entry.drawings.map((drawing) => (
                      <div
                        key={drawing.id}
                        className="group relative overflow-hidden rounded-lg border border-[#E1DFDD] bg-white"
                      >
                        <img src={drawing.dataUrl} alt="Рисунок" className="w-full" />
                        <button
                          type="button"
                          onClick={() => onDeleteDrawing(entry.id, drawing.id)}
                          className="absolute right-1.5 top-1.5 rounded bg-white/90 p-1 text-[#787A74] opacity-0 shadow-sm transition-opacity hover:text-[#B91C1C] group-hover:opacity-100"
                          aria-label="Удалить рисунок"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Ink annotation overlay */}
          <canvas
            ref={annotationCanvasRef}
            onPointerDown={handleAnnoPointerDown}
            onPointerMove={handleAnnoPointerMove}
            onPointerUp={handleAnnoPointerUp}
            onPointerCancel={handleAnnoPointerUp}
            className={`absolute inset-0 h-full w-full ${
              annotating ? 'z-30 cursor-crosshair touch-none' : 'pointer-events-none z-20'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
