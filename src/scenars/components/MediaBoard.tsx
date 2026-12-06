import {
  Download,
  FolderSearch,
  Image as ImageIcon,
  Music,
  Pencil,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { saveBlobFile } from '../../utils/fileExport';
import type { MediaKind, Project, ProjectMediaItem } from '../types/scenario';
import {
  createMediaId,
  loadMediaBlob,
  readBlobAsDataUrl,
  saveMediaBlob,
} from '../../utils/mediaVault';
import { ScenarsRibbonPortal } from './ScenarsRibbonPortal';

interface MediaBoardProps {
  project: Project;
  selectedSceneId: string | null;
  onAddMediaItems: (items: ProjectMediaItem[]) => void;
  onUpdateMediaItem: (id: string, patch: Partial<ProjectMediaItem>) => void;
  onDeleteMediaItem: (id: string) => void;
  onInsertImageToScene: (sceneId: string, dataUrl: string, name: string) => void;
}

const CARD_WIDTH = 240;
const GRID_X = 264;
const GRID_Y = 300;

function kindFromMime(mime: string): MediaKind | null {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  return null;
}

function KindIcon({ kind, className }: { kind: MediaKind; className?: string }) {
  if (kind === 'audio') return <Music className={className} />;
  if (kind === 'video') return <Video className={className} />;
  return <ImageIcon className={className} />;
}

function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

export function MediaBoard({
  project,
  selectedSceneId,
  onAddMediaItems,
  onUpdateMediaItem,
  onDeleteMediaItem,
  onInsertImageToScene,
}: MediaBoardProps) {
  const items = useMemo(() => project.media ?? [], [project.media]);
  const mediaKey = useMemo(() => items.map((m) => m.id).join('|'), [items]);

  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  const [dragPos, setDragPos] = useState<{ id: string; x: number; y: number } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 4000);
  }, []);

  useEffect(
    () => () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    },
    []
  );

  // Загружаем файлы из IndexedDB и создаём временные URL для отображения.
  useEffect(() => {
    let active = true;
    const createdUrls: string[] = [];

    (async () => {
      const next: Record<string, string> = {};
      for (const item of items) {
        const blob = await loadMediaBlob(item.id);
        if (!blob) continue;
        const url = URL.createObjectURL(blob);
        next[item.id] = url;
        createdUrls.push(url);
      }
      if (active) setMediaUrls(next);
    })();

    return () => {
      active = false;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
    // Перезагружаем только при изменении набора файлов, а не при переименовании/переносе карточек.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaKey]);

  const addFiles = useCallback(
    async (
      files: FileList | File[] | null,
      origin: NonNullable<ProjectMediaItem['origin']>
    ) => {
      const list = Array.from(files ?? []).filter((file) => kindFromMime(file.type));
      if (list.length === 0) {
        showNotice('Поддерживаются изображения, GIF, музыка и видео');
        return;
      }

      const startIndex = items.length;
      const created: ProjectMediaItem[] = [];
      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        const kind = kindFromMime(file.type);
        if (!kind) continue;
        const id = createMediaId();
        await saveMediaBlob(id, file);
        const index = startIndex + i;
        created.push({
          id,
          name: file.name || `Медиа ${index + 1}`,
          kind,
          mimeType: file.type,
          size: file.size,
          createdAt: Date.now(),
          x: 16 + (index % 4) * GRID_X,
          y: 16 + Math.floor(index / 4) * GRID_Y,
          origin,
        });
      }
      if (created.length > 0) onAddMediaItems(created);
    },
    [items.length, onAddMediaItems, showNotice]
  );

  // Вставка из буфера обмена.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const files = event.clipboardData?.files;
      if (files && files.length > 0) {
        event.preventDefault();
        void addFiles(files, 'paste');
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [addFiles]);

  const collectFromProject = useCallback(async () => {
    const existingRefs = new Set(items.map((m) => m.originRef).filter(Boolean));
    const found: Array<{ ref: string; name: string; dataUrl: string }> = [];

    for (const scene of project.scenes) {
      for (const block of scene.blocks) {
        if (block.type === 'image' && block.imageDataUrl) {
          found.push({
            ref: `scene:${scene.id}:${block.id}`,
            name: block.text?.trim() || `Иллюстрация · ${scene.title}`,
            dataUrl: block.imageDataUrl,
          });
        }
      }
    }
    for (const character of project.characters) {
      if (character.avatarDataUrl) {
        found.push({
          ref: `character:${character.id}`,
          name: `Портрет · ${character.name}`,
          dataUrl: character.avatarDataUrl,
        });
      }
    }
    for (const reference of project.bible?.references ?? []) {
      if (reference.imageDataUrl) {
        found.push({
          ref: `reference:${reference.id}`,
          name: reference.title || 'Референс',
          dataUrl: reference.imageDataUrl,
        });
      }
    }

    const startIndex = items.length;
    const created: ProjectMediaItem[] = [];
    for (const entry of found) {
      if (existingRefs.has(entry.ref)) continue;
      try {
        const blob = await (await fetch(entry.dataUrl)).blob();
        const id = createMediaId();
        await saveMediaBlob(id, blob);
        const index = startIndex + created.length;
        created.push({
          id,
          name: entry.name,
          kind: 'image',
          mimeType: blob.type || 'image/png',
          size: blob.size,
          createdAt: Date.now(),
          x: 16 + (index % 4) * GRID_X,
          y: 16 + Math.floor(index / 4) * GRID_Y,
          origin: 'project',
          originRef: entry.ref,
        });
      } catch {
        // пропускаем битые данные
      }
    }

    if (created.length > 0) {
      onAddMediaItems(created);
      showNotice(`Добавлено из проекта: ${created.length}`);
    } else {
      showNotice('Новых медиа в проекте не найдено');
    }
  }, [items, project, onAddMediaItems, showNotice]);

  const handleDownload = useCallback(async (item: ProjectMediaItem) => {
    const blob = await loadMediaBlob(item.id);
    if (!blob) return;
    await saveBlobFile(blob, item.name);
  }, []);

  const handleInsert = useCallback(
    async (item: ProjectMediaItem) => {
      if (item.kind !== 'image') return;
      const sceneId = selectedSceneId || project.scenes[0]?.id;
      if (!sceneId) {
        showNotice('В проекте нет сцен');
        return;
      }
      const blob = await loadMediaBlob(item.id);
      if (!blob) {
        showNotice('Файл недоступен');
        return;
      }
      const dataUrl = await readBlobAsDataUrl(blob);
      onInsertImageToScene(sceneId, dataUrl, item.name);
      const scene = project.scenes.find((s) => s.id === sceneId);
      showNotice(`Добавлено в сцену «${scene?.title || 'без названия'}»`);
    },
    [selectedSceneId, project.scenes, onInsertImageToScene, showNotice]
  );

  const commitRename = () => {
    if (renamingId) {
      const trimmed = renameDraft.trim();
      if (trimmed) onUpdateMediaItem(renamingId, { name: trimmed });
    }
    setRenamingId(null);
  };

  const startDrag = (e: React.PointerEvent<HTMLDivElement>, item: ProjectMediaItem) => {
    if ((e.target as HTMLElement).closest('button, input, audio, video')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      originX: item.x,
      originY: item.y,
    };
    setDragPos({ id: item.id, x: item.x, y: item.y });
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setDragPos({
      id: drag.id,
      x: Math.max(0, drag.originX + e.clientX - drag.startX),
      y: Math.max(0, drag.originY + e.clientY - drag.startY),
    });
  };

  const handleDragEnd = () => {
    const drag = dragRef.current;
    const pos = dragPos;
    dragRef.current = null;
    if (drag && pos && pos.id === drag.id && (pos.x !== drag.originX || pos.y !== drag.originY)) {
      onUpdateMediaItem(drag.id, { x: pos.x, y: pos.y });
    }
    setDragPos(null);
  };

  const previewItem = previewId ? items.find((m) => m.id === previewId) : null;
  const previewUrl = previewId ? mediaUrls[previewId] : undefined;
  const boardHeight = items.reduce((max, item) => Math.max(max, item.y + 280), 520);

  const renderPreviewContent = (item: ProjectMediaItem, url: string, large = false) => {
    if (item.kind === 'audio') {
      return <audio controls src={url} className={large ? 'w-full' : 'w-full'} />;
    }
    if (item.kind === 'video') {
      return (
        <video
          controls
          src={url}
          className={large ? 'max-h-[70vh] w-full rounded' : 'h-[140px] w-full rounded bg-black'}
        />
      );
    }
    if (large) {
      return <img src={url} alt={item.name} className="max-h-[70vh] max-w-full object-contain" />;
    }
    return (
      <button
        type="button"
        onClick={() => setPreviewId(item.id)}
        className="block w-full"
        title="Открыть"
      >
        <img
          src={url}
          alt={item.name}
          draggable={false}
          className="h-[140px] w-full rounded object-cover"
        />
      </button>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#EAE9E7]">
      <ScenarsRibbonPortal>
        <div className="flex items-center justify-between gap-4 w-full min-w-max py-0.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Добавить медиа
            </button>
            <button
              type="button"
              onClick={() => void collectFromProject()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] rounded transition-colors whitespace-nowrap"
            >
              <FolderSearch className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
              Собрать из проекта
            </button>
          </div>
          <span className="text-xs text-[#605E5C] tabular-nums">
            {notice ?? `Карточек: ${items.length} · файлы хранятся локально`}
          </span>
        </div>
      </ScenarsRibbonPortal>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,audio/*,video/*"
        className="hidden"
        onChange={(e) => {
          void addFiles(e.target.files, 'upload');
          e.target.value = '';
        }}
      />

      <div className="flex-1 min-h-0 overflow-auto p-4 sm:p-6">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void addFiles(e.dataTransfer.files, 'drop');
          }}
          className="relative rounded-xl border border-[#E1DFDD] bg-[#FAF9F8]"
          style={{ minHeight: boardHeight }}
        >
          {items.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]">
                <ImageIcon className="h-7 w-7" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#181917]">Медиа-доска пуста</p>
                <p className="mt-1 max-w-md text-xs text-[#6B6D68]">
                  Добавьте картинки, GIF, музыку или видео кнопкой «Добавить медиа»,
                  перетащите файлы сюда или вставьте из буфера (Ctrl+V).
                </p>
              </div>
            </div>
          ) : (
            items.map((item) => {
              const url = mediaUrls[item.id];
              const position = dragPos?.id === item.id ? dragPos : { x: item.x, y: item.y };
              return (
                <div
                  key={item.id}
                  style={{
                    left: position.x,
                    top: position.y,
                    width: CARD_WIDTH,
                    zIndex: dragPos?.id === item.id ? 20 : 1,
                  }}
                  className="absolute select-none rounded-lg border border-[#E1DFDD] bg-white shadow-sm"
                >
                  <div
                    onPointerDown={(e) => startDrag(e, item)}
                    onPointerMove={handleDragMove}
                    onPointerUp={handleDragEnd}
                    onPointerCancel={handleDragEnd}
                    className="flex cursor-grab items-center gap-1 rounded-t-lg border-b border-[#EDEBE9] bg-[#F3F2F1] px-2 py-1.5 active:cursor-grabbing"
                  >
                    <KindIcon kind={item.kind} className="h-3.5 w-3.5 shrink-0 text-[#605E5C]" />
                    {renamingId === item.id ? (
                      <input
                        autoFocus
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename();
                          if (e.key === 'Escape') setRenamingId(null);
                        }}
                        onBlur={commitRename}
                        className="min-w-0 flex-1 rounded border border-[#D2D0CE] px-1 py-0.5 text-[11px] focus:border-[var(--theme-accent)] focus:outline-none"
                      />
                    ) : (
                      <span
                        className="min-w-0 flex-1 truncate text-[11px] font-medium text-[#323130]"
                        title={item.name}
                        onDoubleClick={() => {
                          setRenamingId(item.id);
                          setRenameDraft(item.name);
                        }}
                      >
                        {item.name}
                      </span>
                    )}
                    <button
                      type="button"
                      title="Переименовать"
                      onClick={() => {
                        setRenamingId(item.id);
                        setRenameDraft(item.name);
                      }}
                      className="rounded p-0.5 text-[#787A74] hover:bg-[#EDEBE9] hover:text-[#181917]"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Скачать"
                      onClick={() => void handleDownload(item)}
                      className="rounded p-0.5 text-[#787A74] hover:bg-[#EDEBE9] hover:text-[#181917]"
                    >
                      <Download className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title={confirmDeleteId === item.id ? 'Нажмите ещё раз, чтобы удалить' : 'Удалить'}
                      onClick={() => {
                        if (confirmDeleteId !== item.id) {
                          setConfirmDeleteId(item.id);
                          return;
                        }
                        onDeleteMediaItem(item.id);
                        setConfirmDeleteId(null);
                      }}
                      onBlur={() => setConfirmDeleteId(null)}
                      className={`rounded p-0.5 ${
                        confirmDeleteId === item.id
                          ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                          : 'text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]'
                      }`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="space-y-1.5 p-2">
                    {url ? (
                      renderPreviewContent(item, url)
                    ) : (
                      <div className="flex h-[140px] w-full items-center justify-center rounded bg-[#FAF9F8] text-[11px] text-[#787A74]">
                        Файл недоступен
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-1 text-[10px] text-[#787A74]">
                      <span className="truncate">{formatSize(item.size)}</span>
                      {item.kind === 'image' && (
                        <button
                          type="button"
                          onClick={() => void handleInsert(item)}
                          className="rounded border border-[#D2D0CE] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[var(--theme-accent)] hover:bg-[#FAF9F8]"
                        >
                          В сцену
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {previewItem && previewUrl && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewId(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#E1DFDD] px-3 py-2">
              <span className="min-w-0 truncate text-sm font-medium text-[#181917]">
                {previewItem.name}
              </span>
              <button
                type="button"
                onClick={() => setPreviewId(null)}
                className="rounded p-1 text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
                aria-label="Закрыть"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[#FAF9F8] p-4">
              {renderPreviewContent(previewItem, previewUrl, true)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
