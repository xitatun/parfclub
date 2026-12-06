import { Eraser, Paintbrush, Trash2, Undo2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const CANVAS_WIDTH = 900;
const CANVAS_HEIGHT = 520;
const COLORS = ['#181917', '#185ABD', '#B91C1C', '#107C41', '#B45309', '#6B21A8', '#0F766E'];
const SIZES = [2, 4, 8, 14];

interface DrawingModalProps {
  onClose: () => void;
  onSave: (dataUrl: string) => void;
}

export function DrawingModal({ onClose, onSave }: DrawingModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(4);
  const [eraser, setEraser] = useState(false);

  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, []);

  const getPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  };

  const pushUndoSnapshot = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    undoStackRef.current.push(ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT));
    if (undoStackRef.current.length > 25) undoStackRef.current.shift();
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    pushUndoSnapshot();
    drawingRef.current = true;
    lastPointRef.current = getPoint(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    // точка на клике
    const ctx = canvasRef.current?.getContext('2d');
    const point = lastPointRef.current;
    if (ctx && point) {
      ctx.fillStyle = eraser ? '#FFFFFF' : color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, (eraser ? size * 3 : size) / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    const last = lastPointRef.current;
    if (!ctx || !last) return;
    const point = getPoint(event);
    ctx.strokeStyle = eraser ? '#FFFFFF' : color;
    ctx.lineWidth = eraser ? size * 3 : size;
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    lastPointRef.current = point;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleUndo = () => {
    const ctx = canvasRef.current?.getContext('2d');
    const snapshot = undoStackRef.current.pop();
    if (ctx && snapshot) ctx.putImageData(snapshot, 0, 0);
  };

  const handleClear = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    pushUndoSnapshot();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSave(canvas.toDataURL('image/png'));
    onClose();
  };

  const swatchBtn = (active: boolean) =>
    `inline-flex h-6 w-6 items-center justify-center rounded-full border transition-transform ${
      active ? 'ring-2 ring-offset-1 ring-[var(--theme-accent)] scale-105' : ''
    }`;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-[#E1DFDD] bg-[#F3F2F1] px-3 py-2">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#181917]">
            <Paintbrush className="h-4 w-4 text-[var(--theme-accent)]" />
            Рисунок
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]"
            aria-label="Закрыть"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-[#E1DFDD] px-3 py-1.5">
          <div className="flex items-center gap-1">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Цвет ${c}`}
                onClick={() => {
                  setColor(c);
                  setEraser(false);
                }}
                className={swatchBtn(!eraser && color === c)}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <span className="h-4 w-px bg-[#E1DFDD]" aria-hidden="true" />

          <div className="flex items-center gap-1">
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`inline-flex h-6 min-w-6 items-center justify-center rounded border px-1 text-[10px] font-semibold ${
                  size === s
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                    : 'border-[#D2D0CE] bg-white text-[#323130] hover:bg-[#F3F2F1]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <span className="h-4 w-px bg-[#E1DFDD]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setEraser((v) => !v)}
            className={`inline-flex h-6 items-center gap-1 rounded border px-2 text-[11px] font-medium ${
              eraser
                ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                : 'border-[#D2D0CE] bg-white text-[#323130] hover:bg-[#F3F2F1]'
            }`}
          >
            <Eraser className="h-3 w-3" />
            Ластик
          </button>
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex h-6 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 text-[11px] font-medium text-[#323130] hover:bg-[#F3F2F1]"
          >
            <Undo2 className="h-3 w-3" />
            Отменить
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex h-6 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 text-[11px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
          >
            <Trash2 className="h-3 w-3" />
            Очистить
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto bg-[#FAF9F8] p-3">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="mx-auto block w-full max-w-[900px] cursor-crosshair touch-none rounded border border-[#D2D0CE] bg-white shadow-sm"
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E1DFDD] bg-[#F3F2F1] px-3 py-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1]"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
          >
            Сохранить рисунок
          </button>
        </div>
      </div>
    </div>
  );
}
