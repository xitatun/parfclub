import { useMemo, useRef, useState } from 'react';
import {
  LayoutGrid,
  Maximize2,
  Pencil,
  Play,
  Plus,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DiagnosticIssue, Project, Scene } from '../types/scenario';
import { ScenarsRibbonPortal } from './ScenarsRibbonPortal';

interface StoryGraphProps {
  project: Project;
  selectedSceneId: string | null;
  issues: DiagnosticIssue[];
  onSelectScene: (sceneId: string) => void;
  onEditScene: (sceneId: string) => void;
  onPlaytestFromScene: (sceneId: string) => void;
  onUpdateScenePosition: (sceneId: string, pos: { x: number; y: number }) => void;
  onAddScene: (options?: { position?: { x: number; y: number } }) => Scene;
  onAutoLayout: () => void;
}

const NODE_WIDTH = 248;
const NODE_HEIGHT = 128;

export function StoryGraph({
  project,
  selectedSceneId,
  issues,
  onSelectScene,
  onEditScene,
  onPlaytestFromScene,
  onUpdateScenePosition,
  onAddScene,
  onAutoLayout,
}: StoryGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 40, y: 40 });
  const [zoom, setZoom] = useState(0.95);
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const [draggingNode, setDraggingNode] = useState<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const issueByScene = useMemo(() => {
    const map = new Map<string, DiagnosticIssue[]>();
    for (const issue of issues) {
      if (!issue.sceneId) continue;
      const arr = map.get(issue.sceneId) ?? [];
      arr.push(issue);
      map.set(issue.sceneId, arr);
    }
    return map;
  }, [issues]);

  const edges = useMemo(() => {
    const list: Array<{
      id: string;
      from: Scene;
      to: Scene;
      label: string;
      hasCondition: boolean;
      index: number;
      total: number;
    }> = [];

    for (const scene of project.scenes) {
      const validChoices = scene.choices.filter(
        (c) => c.targetSceneId && project.scenes.some((s) => s.id === c.targetSceneId)
      );
      validChoices.forEach((choice, idx) => {
        const target = project.scenes.find((s) => s.id === choice.targetSceneId);
        if (!target) return;
        list.push({
          id: `${scene.id}_${choice.id}`,
          from: scene,
          to: target,
          label: choice.text,
          hasCondition: choice.conditions.length > 0,
          index: idx,
          total: validChoices.length,
        });
      });
    }
    return list;
  }, [project.scenes]);

  const handleFitView = () => {
    if (!containerRef.current || project.scenes.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const sc of project.scenes) {
      minX = Math.min(minX, sc.position.x);
      minY = Math.min(minY, sc.position.y);
      maxX = Math.max(maxX, sc.position.x + NODE_WIDTH);
      maxY = Math.max(maxY, sc.position.y + NODE_HEIGHT);
    }

    const contentW = Math.max(maxX - minX, 300);
    const contentH = Math.max(maxY - minY, 200);
    const nextZoom = Math.min(
      1.1,
      Math.max(0.45, Math.min((rect.width - 120) / contentW, (rect.height - 120) / contentH))
    );
    setZoom(nextZoom);
    setPan({
      x: Math.round((rect.width - contentW * nextZoom) / 2 - minX * nextZoom),
      y: Math.round((rect.height - contentH * nextZoom) / 2 - minY * nextZoom),
    });
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-node-card="true"]')) return;
    setIsPanning(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingNode) {
      const dx = (e.clientX - draggingNode.startX) / zoom;
      const dy = (e.clientY - draggingNode.startY) / zoom;
      onUpdateScenePosition(draggingNode.id, {
        x: Math.round(draggingNode.origX + dx),
        y: Math.round(draggingNode.origY + dy),
      });
      return;
    }

    if (isPanning) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setPan({
        x: panStartRef.current.panX + dx,
        y: panStartRef.current.panY + dy,
      });
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsPanning(false);
    setDraggingNode(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      setZoom((z) => Math.min(1.5, Math.max(0.4, Number((z + delta).toFixed(2)))));
    } else {
      setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    }
  };

  const selectedScene = project.scenes.find((s) => s.id === selectedSceneId) ?? null;

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#EAE9E7]">
      <ScenarsRibbonPortal>
        <div className="flex flex-wrap items-center justify-between gap-4 w-full min-w-max py-0.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const created = onAddScene({
                  position: {
                    x: Math.round((-pan.x + 260) / zoom),
                    y: Math.round((-pan.y + 180) / zoom),
                  },
                });
                onSelectScene(created.id);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Новая сцена
            </button>

            <button
              type="button"
              onClick={onAutoLayout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-white border border-[#D2D0CE] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] rounded transition-colors whitespace-nowrap"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
              Выровнять
            </button>

            <span className="h-4 w-px bg-[#E1DFDD] mx-1" aria-hidden="true" />

            <div className="flex items-center border border-[#D2D0CE] rounded overflow-hidden bg-white">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))}
                aria-label="Уменьшить масштаб"
                className="p-1.5 text-[#575955] hover:bg-[#F3F2F1] hover:text-[#181917]"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs font-mono tabular-nums text-[#252423]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
                aria-label="Увеличить масштаб"
                className="p-1.5 text-[#575955] hover:bg-[#F3F2F1] hover:text-[#181917]"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleFitView}
                aria-label="Показать всю схему"
                title="Показать всю схему"
                className="p-1.5 border-l border-[#E1DFDD] text-[#575955] hover:bg-[#F3F2F1] hover:text-[#181917]"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-[#605E5C]">
            <span className="tabular-nums font-mono">
              {project.scenes.length} сцен · {edges.length} переходов
            </span>
            <span className="hidden lg:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden lg:inline">
              Перетаскивайте узлы мышью, двойной клик открывает редактор
            </span>
          </div>
        </div>
      </ScenarsRibbonPortal>

      {/* Interactive Canvas */}
      <div
        ref={containerRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onWheel={handleWheel}
        className={`relative flex-1 overflow-hidden graph-canvas-dots select-none ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="absolute inset-0"
        >
          {/* SVG Connections Layer */}
          <svg
            width="4000"
            height="3000"
            className="absolute top-0 left-0 pointer-events-none overflow-visible"
          >
            <defs>
              <marker
                id="arrow-default"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M 0 1 L 7 4 L 0 7 z" fill="#8A8886" />
              </marker>
              <marker
                id="arrow-active"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M 0 1 L 7 4 L 0 7 z" style={{ fill: 'var(--theme-accent-ink)' }} />
              </marker>
            </defs>

            {edges.map((edge) => {
              const offsetY =
                edge.total > 1 ? (edge.index - (edge.total - 1) / 2) * 18 : 0;
              const startX = edge.from.position.x + NODE_WIDTH;
              const startY = edge.from.position.y + NODE_HEIGHT / 2 + offsetY;
              const endX = edge.to.position.x;
              const endY = edge.to.position.y + NODE_HEIGHT / 2;
              const ctrlOffset = Math.max(60, Math.abs(endX - startX) * 0.45);
              const d = `M ${startX} ${startY} C ${startX + ctrlOffset} ${startY}, ${endX - ctrlOffset} ${endY}, ${endX} ${endY}`;
              const isHighlighted =
                selectedSceneId === edge.from.id || selectedSceneId === edge.to.id;

              return (
                <path
                  key={edge.id}
                  d={d}
                  fill="none"
                  style={{ stroke: isHighlighted ? 'var(--theme-accent-ink)' : '#8A8886' }}
                  strokeWidth={isHighlighted ? 2.2 : 1.5}
                  strokeDasharray={edge.hasCondition ? '6 4' : undefined}
                  markerEnd={isHighlighted ? 'url(#arrow-active)' : 'url(#arrow-default)'}
                  opacity={isHighlighted ? 0.95 : 0.65}
                />
              );
            })}
          </svg>

          {/* Scene Nodes */}
          {project.scenes.map((scene) => {
            const isSelected = scene.id === selectedSceneId;
            const nodeIssues = issueByScene.get(scene.id) ?? [];
            const roleLabel =
              scene.role === 'start'
                ? 'Старт'
                : scene.role === 'ending'
                  ? 'Финал'
                  : 'Сцена';

            return (
              <div
                key={scene.id}
                data-node-card="true"
                style={{
                  transform: `translate(${scene.position.x}px, ${scene.position.y}px)`,
                  width: NODE_WIDTH,
                  minHeight: NODE_HEIGHT,
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSelectScene(scene.id);
                  setDraggingNode({
                    id: scene.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: scene.position.x,
                    origY: scene.position.y,
                  });
                  containerRef.current?.setPointerCapture(e.pointerId);
                }}
                onDoubleClick={() => onEditScene(scene.id)}
                className={`absolute top-0 left-0 rounded-xl p-4 bg-white border transition-shadow cursor-move ${
                  isSelected
                    ? 'border-[var(--theme-accent)] shadow-md ring-1 ring-[var(--theme-accent)]/25'
                    : 'border-[#D2D0CE] hover:border-[#8A8886] shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#605E5C]">
                  <span className="truncate">{scene.act}</span>
                  <span
                    className={`font-semibold shrink-0 ${
                      scene.role === 'start'
                        ? 'text-[var(--theme-accent-ink)]'
                        : scene.role === 'ending'
                          ? 'text-[#15803D]'
                          : 'text-[#787A74]'
                    }`}
                  >
                    {roleLabel}
                  </span>
                </div>

                <h4 className="mt-1.5 text-sm font-semibold text-[#181917] leading-snug line-clamp-2">
                  {scene.title}
                </h4>

                <p className="mt-1 text-xs text-[#605E5C] line-clamp-2">
                  {scene.summary || scene.location || 'Нет описания сцены'}
                </p>

                <div className="mt-3 pt-2.5 border-t border-[#E1DFDD] flex items-center justify-between text-[11px] text-[#787A74] tabular-nums">
                  <span>
                    {scene.blocks.length} бл. · {scene.choices.length} выб.
                  </span>
                  {nodeIssues.length > 0 && (
                    <span className="text-[#B45309] font-medium">проверить</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Scene Action Bar */}
        {selectedScene && (
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-4 px-4 py-2.5 rounded-xl bg-white border border-[#D2D0CE] shadow-md">
            <div className="min-w-0 max-w-[220px]">
              <div className="text-xs font-semibold text-[#181917] truncate">
                {selectedScene.title}
              </div>
              <div className="text-[11px] text-[#605E5C] truncate">
                {selectedScene.location || selectedScene.act}
              </div>
            </div>
            <div className="h-6 w-px bg-[#E1DFDD]" />
            <button
              type="button"
              onClick={() => onEditScene(selectedScene.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              Редактировать
            </button>
            <button
              type="button"
              onClick={() => onPlaytestFromScene(selectedScene.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252423] bg-[#F3F2F1] hover:bg-[#EDEBE9] border border-[#D2D0CE] rounded-md whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              Плейтест
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
