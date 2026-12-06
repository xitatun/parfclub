import { Columns3, GripVertical, Plus, StickyNote, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import type { DiaryStore } from '../hooks/useDiaryStore';
import type { DiaryBoardCard, DiaryBoardColumn } from '../types';
import { createDiaryId } from '../utils/diaryStorage';

const COLUMNS: Array<{ id: DiaryBoardColumn; label: string }> = [
  { id: 'todo', label: 'Сделать' },
  { id: 'doing', label: 'В работе' },
  { id: 'done', label: 'Готово' },
];

const STICKY_COLORS = ['#FEF3C7', '#DBEAFE', '#DCFCE7', '#FCE7F3', '#EDE9FE'];

export function DiaryBoard({ store }: { store: DiaryStore }) {
  const [mode, setMode] = useState<'kanban' | 'stickers'>('kanban');
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [dragPos, setDragPos] = useState<{ id: string; x: number; y: number } | null>(null);
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const kanbanCards = store.workspace.boardCards.filter((card) => card.kind === 'task');
  const stickerCards = store.workspace.boardCards.filter((card) => card.kind === 'note');

  const addKanbanCard = () => {
    if (!draft.trim()) return;
    store.addBoardCard({
      id: createDiaryId('card'),
      kind: 'task',
      title: draft.trim(),
      column: 'todo',
      x: 0,
      y: 0,
      createdAt: Date.now(),
    });
    setDraft('');
  };

  const addSticker = () => {
    const index = stickerCards.length;
    store.addBoardCard({
      id: createDiaryId('card'),
      kind: 'note',
      title: 'Заметка',
      column: 'todo',
      x: 16 + (index % 4) * 240,
      y: 16 + Math.floor(index / 4) * 200,
      color: STICKY_COLORS[index % STICKY_COLORS.length],
      createdAt: Date.now(),
    });
  };

  const startDrag = (e: React.PointerEvent<HTMLDivElement>, card: DiaryBoardCard) => {
    if ((e.target as HTMLElement).closest('button, input, textarea')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: card.id,
      startX: e.clientX,
      startY: e.clientY,
      originX: card.x,
      originY: card.y,
    };
    setDragPos({ id: card.id, x: card.x, y: card.y });
  };

  const moveDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setDragPos({
      id: drag.id,
      x: Math.max(0, drag.originX + e.clientX - drag.startX),
      y: Math.max(0, drag.originY + e.clientY - drag.startY),
    });
  };

  const endDrag = () => {
    const drag = dragRef.current;
    const pos = dragPos;
    dragRef.current = null;
    if (drag && pos && pos.id === drag.id && (pos.x !== drag.originX || pos.y !== drag.originY)) {
      store.updateBoardCard(drag.id, { x: pos.x, y: pos.y });
    }
    setDragPos(null);
  };

  const commitStickerTitle = (card: DiaryBoardCard) => {
    if (editingId === card.id) {
      store.updateBoardCard(card.id, { title: editDraft.trim() || card.title });
      setEditingId(null);
    }
  };

  const boardHeight = stickerCards.reduce((max, card) => Math.max(max, card.y + 220), 480);

  const modeBtn = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
      active
        ? 'bg-[var(--theme-accent)] text-white'
        : 'text-[#323130] hover:bg-[#F3F2F1]'
    }`;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E1DFDD] bg-white px-4 py-2">
        <div className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-[#EDEBE9] p-0.5">
          <button type="button" onClick={() => setMode('kanban')} className={modeBtn(mode === 'kanban')}>
            <Columns3 className="h-3.5 w-3.5" />
            Канбан
          </button>
          <button
            type="button"
            onClick={() => setMode('stickers')}
            className={modeBtn(mode === 'stickers')}
          >
            <StickyNote className="h-3.5 w-3.5" />
            Стикеры
          </button>
        </div>
        <span className="text-[11px] text-[#787A74] tabular-nums">
          Карточек: {store.workspace.boardCards.length}
        </span>
      </div>

      {mode === 'kanban' ? (
        <div className="flex-1 overflow-auto p-4">
          <div className="mb-3 flex max-w-xl items-center gap-1.5">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addKanbanCard();
                }
              }}
              placeholder="Новая карточка..."
              className="h-8 min-w-0 flex-1 rounded border border-[#D2D0CE] px-2 text-xs focus:border-[var(--theme-accent)] focus:outline-none"
            />
            <button
              type="button"
              onClick={addKanbanCard}
              className="inline-flex h-8 items-center gap-1 rounded bg-[var(--theme-accent)] px-2.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
            >
              <Plus className="h-3 w-3" />
              Добавить
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {COLUMNS.map((column) => {
              const cards = kanbanCards.filter((card) => card.column === column.id);
              return (
                <div
                  key={column.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData('text/plain');
                    if (id) store.updateBoardCard(id, { column: column.id });
                  }}
                  className="flex min-h-[220px] flex-col rounded-xl border border-[#E1DFDD] bg-[#FAF9F8] p-2"
                >
                  <div className="flex items-center justify-between px-1 pb-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6D68]">
                      {column.label}
                    </span>
                    <span className="text-[10px] tabular-nums text-[#787A74]">{cards.length}</span>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    {cards.map((card) => (
                      <div
                        key={card.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', card.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        className="group flex items-start gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-2 py-1.5 shadow-sm"
                      >
                        <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B0B2AC]" />
                        <span className="min-w-0 flex-1 break-words text-xs text-[#252423]">
                          {card.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => store.deleteBoardCard(card.id)}
                          className="rounded p-0.5 text-[#B0B2AC] opacity-0 hover:text-[#B91C1C] group-hover:opacity-100"
                          aria-label="Удалить карточку"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto p-4">
          <button
            type="button"
            onClick={addSticker}
            className="mb-3 inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Добавить стикер
          </button>

          <div
            className="relative rounded-xl border border-[#E1DFDD] bg-[#FAF9F8]"
            style={{ minHeight: boardHeight }}
          >
            {stickerCards.map((card) => {
              const position = dragPos?.id === card.id ? dragPos : { x: card.x, y: card.y };
              return (
                <div
                  key={card.id}
                  style={{
                    left: position.x,
                    top: position.y,
                    width: 220,
                    backgroundColor: card.color || STICKY_COLORS[0],
                    zIndex: dragPos?.id === card.id ? 20 : 1,
                  }}
                  className="absolute rounded-lg border border-black/10 shadow-sm"
                >
                  <div
                    onPointerDown={(e) => startDrag(e, card)}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    className="flex cursor-grab items-center justify-between gap-1 px-2 pt-1.5 active:cursor-grabbing"
                  >
                    <GripVertical className="h-3 w-3 text-black/30" />
                    <div className="flex items-center gap-0.5">
                      {STICKY_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => store.updateBoardCard(card.id, { color })}
                          className="h-2.5 w-2.5 rounded-full border border-black/10"
                          style={{ backgroundColor: color }}
                          aria-label="Цвет стикера"
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => store.deleteBoardCard(card.id)}
                        className="ml-1 rounded p-0.5 text-black/35 hover:text-[#B91C1C]"
                        aria-label="Удалить стикер"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  {editingId === card.id ? (
                    <textarea
                      autoFocus
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      onBlur={() => commitStickerTitle(card)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="h-24 w-full resize-none bg-transparent px-2.5 py-1.5 text-xs text-[#252423] focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onDoubleClick={() => {
                        setEditingId(card.id);
                        setEditDraft(card.title);
                      }}
                      onClick={() => {
                        setEditingId(card.id);
                        setEditDraft(card.title);
                      }}
                      className="block min-h-[72px] w-full whitespace-pre-wrap px-2.5 py-1.5 text-left text-xs text-[#252423]"
                    >
                      {card.title}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
