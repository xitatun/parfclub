import {
  CheckSquare,
  Download,
  Eraser,
  Eye,
  EyeOff,
  File as FileIcon,
  Image as ImageIcon,
  Music,
  Paintbrush,
  Paperclip,
  PenLine,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
} from '../types';
import { DrawingModal } from './DrawingModal';
import { RichTextEditor } from './RichTextEditor';
import { DiaryRibbonPortal } from './DiaryRibbonPortal';

interface DiaryEntryEditorProps {
  entry: DiaryEntry;
  onUpdateEntry: (entryId: string, updater: (entry: DiaryEntry) => DiaryEntry) => void;
  onAddTask: (entryId: string, text: string) => void;
  onToggleTask: (entryId: string, taskId: string) => void;
  onDeleteTask: (entryId: string, taskId: string) => void;
  onAddAttachment: (entryId: string, attachment: DiaryAttachment) => void;
  onDeleteAttachment: (entryId: string, attachmentId: string) => void;
  onAddDrawing: (entryId: string, drawing: DiaryDrawing) => void;
  onDeleteDrawing: (entryId: string, drawingId: string) => void;
}

const ANNOTATION_COLORS = ['#E11D48', '#185ABD', '#B45309', '#107C41', '#181917'];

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
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function DiaryEntryEditor({
  entry,
  onUpdateEntry,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddAttachment,
  onDeleteAttachment,
  onAddDrawing,
  onDeleteDrawing,
}: DiaryEntryEditorProps) {
  const [taskDraft, setTaskDraft] = useState('');
  const [tagDraft, setTagDraft] = useState('');
  const [drawingOpen, setDrawingOpen] = useState(false);
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  const [annotating, setAnnotating] = useState(false);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [annotationColor, setAnnotationColor] = useState(ANNOTATION_COLORS[0]);
  const [annotationEraser, setAnnotationEraser] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const annotationCanvasRef = useRef<HTMLCanvasElement>(null);
  const currentStrokeRef = useRef<DiaryAnnotationStroke | null>(null);

  const attachmentKey = useMemo(
    () => entry.attachments.map((a) => a.id).join('|'),
    [entry.attachments]
  );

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
  const toolBtn =
    'inline-flex h-7 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1] transition-colors';

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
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

      {/* Entry header */}
      <div className="border-b border-[#EDEBE9] px-6 pt-4 pb-2">
        <input
          value={entry.title}
          onChange={(e) => onUpdateEntry(entry.id, (prev) => ({ ...prev, title: e.target.value }))}
          placeholder="Заголовок записи..."
          className="w-full bg-transparent text-xl font-semibold text-[#181917] placeholder:text-[#8B8D87] focus:outline-none"
        />
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#787A74]">
          <span>{formatEntryDate(entry.createdAt)}</span>
          <span aria-hidden="true">·</span>
          <span>Слов: {entry.content.trim() ? entry.content.trim().split(/\s+/).length : 0}</span>
          {entry.tasks.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Задачи: {doneTasks}/{entry.tasks.length}
              </span>
            </>
          )}
        </div>

        {/* Tags */}
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {entry.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--theme-accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--theme-accent-ink)]"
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
                className="rounded-full hover:bg-black/10"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
          <input
            value={tagDraft}
            onChange={(e) => setTagDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ',') {
                e.preventDefault();
                handleAddTag();
              }
            }}
            placeholder="+ тег"
            className="h-5 w-20 bg-transparent text-[11px] text-[#605E5C] placeholder:text-[#9A9C96] focus:outline-none"
          />
        </div>
      </div>

      {/* Scrollable body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
        <div ref={contentRef} className="relative">
          {/* Contextual ribbon commands */}
          <DiaryRibbonPortal>
            <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAnnotating((v) => !v)}
              className={`${toolBtn} ${
                annotating
                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : ''
              }`}
            >
              <PenLine className="h-3 w-3" />
              {annotating ? 'Закончить пометки' : 'Пометить'}
            </button>
            {entry.annotations.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setShowAnnotations((v) => !v)}
                  className={toolBtn}
                >
                  {showAnnotations ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  Пометки ({entry.annotations.length})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEntry(entry.id, (prev) => ({ ...prev, annotations: [] }))
                  }
                  className={`${toolBtn} text-[#B91C1C] hover:bg-[#FEF2F2]`}
                >
                  <Trash2 className="h-3 w-3" />
                  Очистить пометки
                </button>
              </>
            )}
            {annotating && (
              <>
                <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />
                {ANNOTATION_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      setAnnotationColor(color);
                      setAnnotationEraser(false);
                    }}
                    aria-label={`Цвет ${color}`}
                    className={`h-5 w-5 rounded-full border ${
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
                  <Eraser className="h-3 w-3" />
                  Ластик
                </button>
              </>
            )}
              <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />
              <button type="button" onClick={() => setDrawingOpen(true)} className={toolBtn}>
                <Paintbrush className="h-3 w-3" />
                Рисунок
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={toolBtn}
              >
                <Paperclip className="h-3 w-3" />
                Прикрепить
              </button>
            </div>
          </DiaryRibbonPortal>

          <RichTextEditor
            key={entry.id}
            html={entry.contentHtml}
            onChange={(html, text) =>
              onUpdateEntry(entry.id, (prev) => ({
                ...prev,
                contentHtml: html,
                content: text,
              }))
            }
          />

          {/* Tasks */}
          <section className="mt-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
                <CheckSquare className="h-3.5 w-3.5" />
                Задачи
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
            <div className="mt-1.5 flex items-center gap-1.5">
              <input
                value={taskDraft}
                onChange={(e) => setTaskDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTask();
                  }
                }}
                placeholder="Новая задача..."
                className="h-7 min-w-0 flex-1 rounded border border-[#D2D0CE] px-2 text-xs focus:border-[var(--theme-accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddTask}
                className="inline-flex h-7 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1]"
              >
                <Plus className="h-3 w-3" />
                Добавить
              </button>
            </div>
          </section>

          {/* Attachments */}
          <section className="mt-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
                <Paperclip className="h-3.5 w-3.5" />
                Файлы и музыка
              </h3>
            </div>

            {entry.attachments.length === 0 ? (
              <p className="mt-2 text-[11px] text-[#8B8D87]">
                Можно прикрепить музыку, картинку или любой файл.
              </p>
            ) : (
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {entry.attachments.map((attachment) => {
                  const url = attachmentUrls[attachment.id];
                  return (
                    <div
                      key={attachment.id}
                      className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-2"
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
                        <span className="shrink-0 text-[10px] text-[#9A9C96]">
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
                        <audio controls src={url} className="mt-1.5 w-full" />
                      )}
                      {url && attachment.kind === 'video' && (
                        <video
                          controls
                          src={url}
                          className="mt-1.5 h-[120px] w-full rounded bg-black"
                        />
                      )}
                      {url && attachment.kind === 'image' && (
                        <img
                          src={url}
                          alt={attachment.name}
                          className="mt-1.5 h-[100px] w-full rounded object-cover"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Drawings */}
          <section className="mt-6 pb-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B6D68]">
                <Paintbrush className="h-3.5 w-3.5" />
                Рисунки
              </h3>
            </div>

            {entry.drawings.length === 0 ? (
              <p className="mt-2 text-[11px] text-[#8B8D87]">
                Нарисуйте схему, заметку или иллюстрацию к записи.
              </p>
            ) : (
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
            )}
          </section>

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
