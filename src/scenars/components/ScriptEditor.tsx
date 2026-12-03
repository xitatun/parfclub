import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AlignJustify,
  AlignLeft,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  FileText,
  Files,
  FolderSync,
  GitBranch,
  ImagePlus,
  Minus,
  Play,
  Plus,
  Ruler,
  SlidersHorizontal,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { countProjectWords, createId } from '../data/sampleProject';
import {
  BlockType,
  Choice,
  ComparisonOperator,
  DiagnosticIssue,
  DocumentSettings,
  EffectOperator,
  Project,
  Scene,
  SceneRole,
  ScriptBlock,
} from '../types/scenario';
import { AutoSaveStatus } from '../hooks/useScenarioStore';
import { formatConditionReadable, formatEffectReadable } from '../utils/exporters';
import { importImageFile } from '../utils/imageImport';

type RightDrawerTab = 'properties' | 'links' | 'cast' | 'check';

interface ScriptEditorProps {
  project: Project;
  scene: Scene | null;
  issues: DiagnosticIssue[];
  docSettings: DocumentSettings;
  saveStatus: AutoSaveStatus;
  lastSavedAt: number | null;
  saveError: string | null;
  folderName: string | null;
  folderConnected: boolean;
  onSaveNow: () => void;
  onOpenFolderHub: () => void;
  onOpenExport: () => void;
  onUpdateDocSettings: (patch: Partial<DocumentSettings>) => void;
  onSelectScene: (sceneId: string) => void;
  onAddScene: (options?: { title?: string; act?: string }) => Scene;
  onUpdateScene: (sceneId: string, patch: Partial<Scene>) => void;
  onDeleteScene: (sceneId: string) => void;
  onAddBlock: (
    sceneId: string,
    type: BlockType,
    afterBlockId?: string,
    initialPatch?: Partial<ScriptBlock>
  ) => void;
  onUpdateBlock: (sceneId: string, blockId: string, patch: Partial<ScriptBlock>) => void;
  onDeleteBlock: (sceneId: string, blockId: string) => void;
  onMoveBlock: (sceneId: string, blockId: string, direction: 'up' | 'down') => void;
  onAddChoice: (sceneId: string, initial?: Partial<Choice>) => void;
  onUpdateChoice: (sceneId: string, choiceId: string, patch: Partial<Choice>) => void;
  onDeleteChoice: (sceneId: string, choiceId: string) => void;
  onPlaytestFromScene: (sceneId: string) => void;
}

const ROLE_OPTIONS: Array<{ value: SceneRole; label: string }> = [
  { value: 'start', label: 'Начальная сцена' },
  { value: 'scene', label: 'Сцена' },
  { value: 'ending', label: 'Финальная концовка' },
];

const BLOCK_TYPE_LABELS: Record<BlockType, string> = {
  narration: 'Обычный',
  dialogue: 'Реплика',
  effect: 'Событие',
  note: 'Примечание',
  image: 'Картинка',
};

const COMP_OPS: ComparisonOperator[] = ['==', '!=', '>=', '>', '<=', '<'];

function AutoResizeTextarea({
  value,
  onChange,
  onFocus,
  placeholder,
  className,
  style,
}: {
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 26)}px`;
  }, [value, style?.fontSize, style?.lineHeight, style?.fontFamily]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onFocus={onFocus}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      style={style}
      className={className}
    />
  );
}

function HorizontalRuler({ pageWidthPx }: { pageWidthPx: number }) {
  const ticks = Array.from({ length: 18 }, (_, i) => i);
  return (
    <div className="shrink-0 bg-[#EAE9E7] pt-2 pb-1 px-4 flex justify-center overflow-hidden select-none">
      <div
        style={{ width: pageWidthPx }}
        className="max-w-full h-[18px] bg-white border border-[#D2D0CE] flex items-end justify-between px-12 relative"
      >
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-12 bg-[#EDEBE9] border-r border-[#D2D0CE]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-12 bg-[#EDEBE9] border-l border-[#D2D0CE]"
        />
        {ticks.map((cm) => (
          <div key={cm} className="relative z-10 flex flex-col items-center">
            <span className="text-[9px] font-mono tabular-nums text-[#787A74] leading-none mb-[2px]">
              {cm > 0 && cm < 17 ? cm : ''}
            </span>
            <span className="w-px h-1 bg-[#8A8886]/60" />
          </div>
        ))}
      </div>
    </div>
  );
}

function VerticalRuler() {
  const ticks = Array.from({ length: 19 }, (_, i) => i + 1);
  return (
    <div className="hidden md:flex w-5 shrink-0 bg-[#EAE9E7] pt-9 pb-6 pl-1.5 flex-col items-center select-none overflow-hidden">
      <div className="w-[14px] flex-1 bg-white border border-[#D2D0CE] flex flex-col justify-between py-8 items-end relative">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-8 bg-[#EDEBE9] border-b border-[#D2D0CE]"
        />
        {ticks.map((cm) => (
          <div key={cm} className="relative z-10 flex items-center gap-[1px]">
            <span className="text-[8px] font-mono tabular-nums text-[#8A8886] leading-none -rotate-90">
              {cm}
            </span>
            <span className="h-px w-1 bg-[#8A8886]/60" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ScriptEditor({
  project,
  scene,
  issues,
  docSettings,
  saveStatus,
  lastSavedAt,
  saveError,
  folderName,
  folderConnected,
  onSaveNow,
  onOpenFolderHub,
  onOpenExport,
  onUpdateDocSettings,
  onSelectScene,
  onAddScene,
  onUpdateScene,
  onDeleteScene,
  onAddBlock,
  onUpdateBlock,
  onDeleteBlock,
  onMoveBlock,
  onAddChoice,
  onUpdateChoice,
  onDeleteChoice,
  onPlaytestFromScene,
}: ScriptEditorProps) {
  const [expandedChoiceId, setExpandedChoiceId] = useState<string | null>(null);
  const [confirmDeleteSceneId, setConfirmDeleteSceneId] = useState<string | null>(null);
  const [focusedBlock, setFocusedBlock] = useState<{
    sceneId: string;
    blockId: string;
    type: BlockType;
  } | null>(null);
  const [rightTab, setRightTab] = useState<RightDrawerTab>('properties');
  const [imageError, setImageError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pendingImageActionRef = useRef<
    | { mode: 'insert'; sceneId: string; afterBlockId?: string }
    | { mode: 'replace'; sceneId: string; blockId: string }
    | null
  >(null);

  const openImagePicker = (
    action:
      | { mode: 'insert'; sceneId: string; afterBlockId?: string }
      | { mode: 'replace'; sceneId: string; blockId: string }
  ) => {
    setImageError(null);
    pendingImageActionRef.current = action;
    imageInputRef.current?.click();
  };

  const handleImageFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const action = pendingImageActionRef.current;
    pendingImageActionRef.current = null;
    if (!file || !action) return;

    try {
      const imported = await importImageFile(file, {
        maxWidth: 1000,
        maxHeight: 800,
        quality: 0.84,
      });
      setImageError(null);
      const defaultCaption = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      if (action.mode === 'insert') {
        onAddBlock(action.sceneId, 'image', action.afterBlockId, {
          imageDataUrl: imported.dataUrl,
          imageWidth: 85,
          text: defaultCaption,
        });
      } else {
        onUpdateBlock(action.sceneId, action.blockId, {
          type: 'image',
          imageDataUrl: imported.dataUrl,
        });
      }
    } catch (err) {
      setImageError(
        err instanceof Error ? err.message : 'Не удалось загрузить изображение.'
      );
    }
  };

  const totalWords = useMemo(() => countProjectWords(project), [project]);

  const currentSceneWords = useMemo(() => {
    if (!scene) return 0;
    let count = 0;
    for (const b of scene.blocks) {
      if (b.type === 'effect' || b.type === 'image') continue;
      count += b.text.trim().split(/\s+/).filter(Boolean).length;
    }
    for (const c of scene.choices) {
      count += c.text.trim().split(/\s+/).filter(Boolean).length;
    }
    return count;
  }, [scene]);

  const activeSceneIndex = useMemo(() => {
    if (!scene) return 0;
    return Math.max(0, project.scenes.findIndex((s) => s.id === scene.id));
  }, [project.scenes, scene]);

  const incomingScenes = useMemo(() => {
    if (!scene) return [];
    return project.scenes.filter((s) =>
      s.choices.some((c) => c.targetSceneId === scene.id)
    );
  }, [project.scenes, scene]);

  const sceneIssues = useMemo(() => {
    if (!scene) return [];
    return issues.filter((i) => !i.sceneId || i.sceneId === scene.id);
  }, [issues, scene]);

  const fontStack =
    docSettings.fontFamily === 'serif'
      ? 'Georgia, "Times New Roman", serif'
      : docSettings.fontFamily === 'mono'
        ? 'var(--font-mono)'
        : 'var(--font-sans)';

  const pageWidthPx = Math.round(794 * (docSettings.zoom / 100));

  const scenesToRender = useMemo(() => {
    if (docSettings.viewMode === 'all') return project.scenes;
    return scene ? [scene] : [];
  }, [docSettings.viewMode, project.scenes, scene]);

  const handleStyleGalleryClick = (type: BlockType) => {
    if (!scene) return;
    if (focusedBlock && focusedBlock.sceneId === scene.id) {
      const targetBlock = scene.blocks.find((b) => b.id === focusedBlock.blockId);
      if (
        targetBlock &&
        targetBlock.text.trim() === '' &&
        !targetBlock.imageDataUrl &&
        targetBlock.type !== type
      ) {
        onUpdateBlock(scene.id, targetBlock.id, {
          type,
          ...(type === 'dialogue' && !targetBlock.characterId
            ? { characterId: project.characters[0]?.id }
            : {}),
          ...(type === 'effect' && !targetBlock.effect && project.variables[0]
            ? {
                effect: {
                  id: createId('eff'),
                  variableId: project.variables[0].id,
                  operator: 'set',
                  value: String(project.variables[0].initialValue),
                },
              }
            : {}),
        });
        setFocusedBlock({ sceneId: scene.id, blockId: targetBlock.id, type });
        return;
      }
      onAddBlock(scene.id, type, focusedBlock.blockId);
      return;
    }
    onAddBlock(scene.id, type);
  };

  const handleRightRailClick = (tab: RightDrawerTab) => {
    if (docSettings.showInspector && rightTab === tab) {
      onUpdateDocSettings({ showInspector: false });
    } else {
      setRightTab(tab);
      onUpdateDocSettings({ showInspector: true });
    }
  };

  const handleCreateLinkedScene = (targetParent: Scene, choice: Choice) => {
    const cleanTitle =
      choice.text.trim().length > 3
        ? choice.text.trim().slice(0, 42)
        : `Продолжение: ${targetParent.title}`;
    const created = onAddScene({ title: cleanTitle, act: targetParent.act });
    onUpdateChoice(targetParent.id, choice.id, { targetSceneId: created.id });
    onSelectScene(created.id);
  };

  const handleAddCondition = (sceneId: string, choice: Choice) => {
    const firstVar = project.variables[0];
    if (!firstVar) return;
    onUpdateChoice(sceneId, choice.id, {
      conditions: [
        ...choice.conditions,
        {
          id: createId('cond'),
          variableId: firstVar.id,
          operator: '==',
          value: String(firstVar.initialValue),
        },
      ],
    });
  };

  const handleAddChoiceEffect = (sceneId: string, choice: Choice) => {
    const firstVar = project.variables[0];
    if (!firstVar) return;
    onUpdateChoice(sceneId, choice.id, {
      effects: [
        ...choice.effects,
        {
          id: createId('eff'),
          variableId: firstVar.id,
          operator: firstVar.type === 'number' ? 'add' : 'set',
          value: firstVar.type === 'number' ? '1' : firstVar.type === 'boolean' ? 'true' : '',
        },
      ],
    });
  };

  const activeStyleType: BlockType = focusedBlock?.type ?? 'narration';

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#F3F2F1]">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFileSelected}
        className="hidden"
      />
      {/* Office-Style Ribbon Card */}
      <div className="shrink-0 px-2 pt-1.5 pb-1.5 bg-[#F3F2F1] border-b border-[#E1DFDD]">
        <div className="bg-white border border-[#E1DFDD] rounded-lg px-3 py-1.5 overflow-x-auto shadow-[0_1px_2px_rgba(24,25,23,0.03)]">
          <div className="flex items-center gap-3 min-w-max">
            {/* 2-Row Font & Paragraph Group */}
            <div className="flex flex-col gap-1 pr-3 border-r border-[#E1DFDD]">
              <div className="flex items-center gap-1">
                <select
                  aria-label="Шрифт документа"
                  value={docSettings.fontFamily}
                  onChange={(e) =>
                    onUpdateDocSettings({
                      fontFamily: e.target.value as DocumentSettings['fontFamily'],
                    })
                  }
                  className="h-6 px-2 text-xs rounded border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
                >
                  <option value="serif">Georgia</option>
                  <option value="sans">Plus Jakarta Sans</option>
                  <option value="mono">JetBrains Mono</option>
                </select>

                <select
                  aria-label="Размер шрифта"
                  value={docSettings.fontSize}
                  onChange={(e) =>
                    onUpdateDocSettings({ fontSize: Number(e.target.value) })
                  }
                  className="h-6 w-14 px-1.5 text-xs font-mono tabular-nums rounded border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)]"
                >
                  {[13, 14, 15, 16, 17, 18].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  title="Увеличить шрифт"
                  onClick={() =>
                    onUpdateDocSettings({
                      fontSize: Math.min(18, docSettings.fontSize + 1),
                    })
                  }
                  className="h-6 px-1.5 text-[11px] font-semibold text-[#252423] hover:bg-[#EDEBE9] rounded transition-colors"
                >
                  A+
                </button>
                <button
                  type="button"
                  title="Уменьшить шрифт"
                  onClick={() =>
                    onUpdateDocSettings({
                      fontSize: Math.max(13, docSettings.fontSize - 1),
                    })
                  }
                  className="h-6 px-1.5 text-[11px] font-semibold text-[#252423] hover:bg-[#EDEBE9] rounded transition-colors"
                >
                  A−
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Выравнивание по левому краю"
                  aria-label="По левому краю"
                  onClick={() => onUpdateDocSettings({ textAlign: 'left' })}
                  className={`h-6 w-7 flex items-center justify-center rounded transition-colors ${
                    docSettings.textAlign === 'left'
                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                      : 'text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]'
                  }`}
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Выравнивание по ширине"
                  aria-label="По ширине"
                  onClick={() => onUpdateDocSettings({ textAlign: 'justify' })}
                  className={`h-6 w-7 flex items-center justify-center rounded transition-colors ${
                    docSettings.textAlign === 'justify'
                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                      : 'text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]'
                  }`}
                >
                  <AlignJustify className="w-3.5 h-3.5" />
                </button>

                <span className="h-4 w-px bg-[#E1DFDD] mx-0.5" />

                <select
                  aria-label="Межстрочный интервал"
                  value={docSettings.lineHeight}
                  onChange={(e) =>
                    onUpdateDocSettings({ lineHeight: Number(e.target.value) })
                  }
                  title="Межстрочный интервал"
                  className="h-6 px-1.5 text-[11px] font-mono tabular-nums rounded border border-transparent hover:border-[#D2D0CE] bg-transparent text-[#252423] focus:outline-none"
                >
                  <option value={1.45} className="bg-white text-[#181917]">
                    1.45×
                  </option>
                  <option value={1.65} className="bg-white text-[#181917]">
                    1.65×
                  </option>
                  <option value={1.85} className="bg-white text-[#181917]">
                    1.85×
                  </option>
                </select>

                <button
                  type="button"
                  title="Показать или скрыть линейки"
                  onClick={() =>
                    onUpdateDocSettings({ showRuler: !docSettings.showRuler })
                  }
                  className={`h-6 px-2 inline-flex items-center gap-1 text-[11px] font-medium rounded transition-colors ${
                    docSettings.showRuler
                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                      : 'text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]'
                  }`}
                >
                  <Ruler className="w-3 h-3" />
                  Линейка
                </button>
              </div>
            </div>

            {/* Horizontal Style Gallery */}
            <div className="flex items-stretch gap-1.5 pr-3 border-r border-[#E1DFDD]">
              <button
                type="button"
                disabled={!scene}
                onClick={() => handleStyleGalleryClick('narration')}
                className={`h-[52px] min-w-[92px] px-3 rounded border text-left flex flex-col justify-center transition-colors disabled:opacity-40 ${
                  activeStyleType === 'narration'
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                    : 'border-[#E1DFDD] bg-white hover:border-[#D2D0CE] hover:bg-[#FAF9F8]'
                }`}
              >
                <span className="text-[13px] font-normal text-[#181917] leading-tight whitespace-nowrap">
                  Обычный
                </span>
                <span className="text-[10px] text-[#787A74] leading-tight mt-0.5 whitespace-nowrap">
                  Нарратив
                </span>
              </button>

              <button
                type="button"
                disabled={!scene}
                onClick={() => handleStyleGalleryClick('dialogue')}
                className={`h-[52px] min-w-[96px] px-3 rounded border text-left flex flex-col justify-center transition-colors disabled:opacity-40 ${
                  activeStyleType === 'dialogue'
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                    : 'border-[#E1DFDD] bg-white hover:border-[#D2D0CE] hover:bg-[#FAF9F8]'
                }`}
              >
                <span className="text-[13px] font-semibold text-[var(--theme-accent-ink)] leading-tight whitespace-nowrap">
                  Реплика
                </span>
                <span className="text-[10px] text-[#787A74] leading-tight mt-0.5 whitespace-nowrap">
                  Диалог героя
                </span>
              </button>

              <button
                type="button"
                disabled={!scene}
                onClick={() => handleStyleGalleryClick('effect')}
                className={`h-[52px] min-w-[94px] px-3 rounded border text-left flex flex-col justify-center transition-colors disabled:opacity-40 ${
                  activeStyleType === 'effect'
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                    : 'border-[#E1DFDD] bg-white hover:border-[#D2D0CE] hover:bg-[#FAF9F8]'
                }`}
              >
                <span className="text-[12px] font-mono font-medium text-[var(--theme-accent-ink)] leading-tight whitespace-nowrap">
                  Событие
                </span>
                <span className="text-[10px] text-[#787A74] leading-tight mt-0.5 whitespace-nowrap">
                  Переменная
                </span>
              </button>

              <button
                type="button"
                disabled={!scene}
                onClick={() => handleStyleGalleryClick('note')}
                className={`h-[52px] min-w-[98px] px-3 rounded border text-left flex flex-col justify-center transition-colors disabled:opacity-40 ${
                  activeStyleType === 'note'
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                    : 'border-[#E1DFDD] bg-white hover:border-[#D2D0CE] hover:bg-[#FAF9F8]'
                }`}
              >
                <span className="text-[13px] italic text-[#575955] leading-tight whitespace-nowrap">
                  Примечание
                </span>
                <span className="text-[10px] text-[#787A74] leading-tight mt-0.5 whitespace-nowrap">
                  Для автора
                </span>
              </button>

              <button
                type="button"
                disabled={!scene}
                onClick={() =>
                  scene &&
                  openImagePicker({
                    mode: 'insert',
                    sceneId: scene.id,
                    afterBlockId:
                      focusedBlock && focusedBlock.sceneId === scene.id
                        ? focusedBlock.blockId
                        : undefined,
                  })
                }
                className={`h-[52px] min-w-[98px] px-3 rounded border text-left flex flex-col justify-center transition-colors disabled:opacity-40 ${
                  activeStyleType === 'image'
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                    : 'border-[#E1DFDD] bg-white hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8]'
                }`}
              >
                <span className="text-[13px] font-medium text-[#181917] leading-tight whitespace-nowrap inline-flex items-center gap-1">
                  <ImagePlus className="w-3.5 h-3.5 text-[var(--theme-accent-ink)]" />
                  Картинка
                </span>
                <span className="text-[10px] text-[#787A74] leading-tight mt-0.5 whitespace-nowrap">
                  Импорт фото
                </span>
              </button>

              <button
                type="button"
                disabled={!scene}
                onClick={() => scene && onAddChoice(scene.id)}
                className="h-[52px] min-w-[94px] px-3 rounded border border-[#E1DFDD] bg-white hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8] text-left flex flex-col justify-center transition-colors disabled:opacity-40"
              >
                <span className="text-[13px] font-medium text-[#181917] leading-tight whitespace-nowrap">
                  + Выбор
                </span>
                <span className="text-[10px] text-[#787A74] leading-tight mt-0.5 whitespace-nowrap">
                  Ветвление
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const created = onAddScene({ act: scene?.act || 'Акт I' });
                  onSelectScene(created.id);
                }}
                className="h-[52px] min-w-[96px] px-3 rounded border border-[#E1DFDD] bg-white hover:border-[var(--theme-accent)] hover:bg-[#FAF9F8] text-left flex flex-col justify-center transition-colors"
              >
                <span className="text-[13px] font-semibold text-[var(--theme-accent-ink)] leading-tight whitespace-nowrap">
                  + Сцена
                </span>
                <span className="text-[10px] text-[#787A74] leading-tight mt-0.5 whitespace-nowrap">
                  Новый лист
                </span>
              </button>
            </div>

            {/* Quick Playtest Accent Action */}
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                disabled={!scene}
                onClick={() => scene && onPlaytestFromScene(scene.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[var(--theme-accent-ink)] bg-[var(--theme-accent-soft)] hover:opacity-90 border border-[var(--theme-accent)]/25 rounded-md transition-opacity whitespace-nowrap disabled:opacity-40"
              >
                <Play className="w-3.5 h-3.5" />
                Плейтест сцены
              </button>
            </div>
          </div>
        </div>
        {imageError && (
          <div className="mt-1.5 px-3 py-1.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex items-center justify-between gap-2">
            <span>{imageError}</span>
            <button
              type="button"
              onClick={() => setImageError(null)}
              aria-label="Скрыть ошибку"
              className="text-[#B91C1C] hover:opacity-75"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Document Desk + Vertical Ruler + Right Drawer & Slim Rail */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Vertical Ruler + Horizontal Ruler + A4 Desk */}
        <div className="flex-1 flex min-w-0 overflow-hidden bg-[#EAE9E7]">
          {docSettings.showRuler && scenesToRender.length > 0 && <VerticalRuler />}

          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {docSettings.showRuler && scenesToRender.length > 0 && (
              <HorizontalRuler pageWidthPx={pageWidthPx} />
            )}

            <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4">
              {scenesToRender.length === 0 ? (
                <div className="max-w-xl mx-auto mt-16 rounded-xl bg-white border border-[#D2D0CE] p-12 text-center">
                  <h2 className="text-2xl font-semibold text-[#181917]">Документ пуст</h2>
                  <p className="mt-2 text-sm text-[#605E5C]">
                    Создайте первую сцену, чтобы начать писать сценарий вашей игры.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const created = onAddScene({ title: 'Начало истории', act: 'Акт I' });
                      onSelectScene(created.id);
                    }}
                    className="mt-6 px-4 py-2 text-sm font-semibold text-white bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] rounded-md"
                  >
                    Создать первую страницу
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-6 pb-12">
                  {scenesToRender.map((pageScene) => {
                    const pageNumber =
                      project.scenes.findIndex((s) => s.id === pageScene.id) + 1;
                    const isFocusedPage = scene?.id === pageScene.id;

                    return (
                      <article
                        key={pageScene.id}
                        onMouseDown={() => {
                          if (scene?.id !== pageScene.id) {
                            onSelectScene(pageScene.id);
                          }
                        }}
                        style={{ width: pageWidthPx }}
                        className={`max-w-full min-h-[920px] bg-white text-[#181917] border shadow-[0_2px_10px_rgba(24,25,23,0.06)] transition-colors px-8 sm:px-14 md:px-16 py-10 sm:py-12 flex flex-col justify-between ${
                          docSettings.viewMode === 'all' && isFocusedPage
                            ? 'border-[var(--theme-accent)]'
                            : 'border-[#D2D0CE]'
                        }`}
                      >
                        <div>
                          {/* Quiet Page Running Header */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-6 border-b border-[#E1DFDD] text-[11px] text-[#787A74]">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={pageScene.act}
                                onChange={(e) =>
                                  onUpdateScene(pageScene.id, { act: e.target.value })
                                }
                                placeholder="Акт I"
                                aria-label="Акт"
                                className="bg-transparent font-medium text-[#605E5C] focus:outline-none focus:text-[var(--theme-accent-ink)] w-44"
                              />
                              <span aria-hidden="true">·</span>
                              <select
                                value={pageScene.role}
                                onChange={(e) =>
                                  onUpdateScene(pageScene.id, {
                                    role: e.target.value as SceneRole,
                                  })
                                }
                                aria-label="Тип сцены"
                                className="bg-transparent font-semibold text-[var(--theme-accent-ink)] focus:outline-none cursor-pointer"
                              >
                                {ROLE_OPTIONS.map((opt) => (
                                  <option
                                    key={opt.value}
                                    value={opt.value}
                                    className="bg-white text-[#181917]"
                                  >
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="font-mono tabular-nums">Стр. {pageNumber}</span>
                              {project.scenes.length > 1 &&
                                (confirmDeleteSceneId === pageScene.id ? (
                                  <span className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteScene(pageScene.id);
                                        setConfirmDeleteSceneId(null);
                                      }}
                                      className="text-[#B91C1C] font-medium hover:underline"
                                    >
                                      Удалить
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteSceneId(null)}
                                      className="text-[#605E5C] hover:text-[#181917]"
                                    >
                                      Отмена
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSceneId(pageScene.id)}
                                    aria-label="Удалить страницу сцены"
                                    className="text-[#8A8886] hover:text-[#B91C1C] transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                ))}
                            </div>
                          </div>

                          {/* Heading 1: Scene Title */}
                          <input
                            type="text"
                            value={pageScene.title}
                            onChange={(e) =>
                              onUpdateScene(pageScene.id, { title: e.target.value })
                            }
                            placeholder="Заголовок сцены..."
                            style={{ fontFamily: fontStack }}
                            className="w-full text-[25px] font-bold tracking-tight text-[#181917] bg-transparent focus:outline-none placeholder:text-[#8B8D87]"
                          />

                          {/* Location & Time slugline */}
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#605E5C]">
                            <input
                              type="text"
                              value={pageScene.location}
                              onChange={(e) =>
                                onUpdateScene(pageScene.id, { location: e.target.value })
                              }
                              placeholder="Место действия..."
                              className="bg-transparent font-medium text-[#252423] focus:outline-none focus:text-[var(--theme-accent-ink)] min-w-[140px]"
                            />
                            <span aria-hidden="true">—</span>
                            <input
                              type="text"
                              value={pageScene.timeOfDay}
                              onChange={(e) =>
                                onUpdateScene(pageScene.id, { timeOfDay: e.target.value })
                              }
                              placeholder="Время суток..."
                              className="bg-transparent text-[#605E5C] focus:outline-none focus:text-[var(--theme-accent-ink)] min-w-[120px]"
                            />
                          </div>

                          <input
                            type="text"
                            value={pageScene.summary}
                            onChange={(e) =>
                              onUpdateScene(pageScene.id, { summary: e.target.value })
                            }
                            placeholder="Краткое описание сцены..."
                            className="mt-1.5 w-full text-xs italic text-[#787A74] bg-transparent focus:outline-none placeholder:text-[#8B8D87]"
                          />

                          {/* Manuscript Paragraphs */}
                          <div className="mt-7 space-y-3.5">
                            {pageScene.blocks.length === 0 ? (
                              <p className="py-6 text-sm italic text-[#787A74]">
                                Нажмите «Обычный» или «Реплика» на панели стилей сверху, чтобы начать писать.
                              </p>
                            ) : (
                              pageScene.blocks.map((block, idx) => {
                                const speaker = project.characters.find(
                                  (c) => c.id === block.characterId
                                );

                                return (
                                  <div
                                    key={block.id}
                                    className={`group relative rounded transition-colors -mx-3 px-3 py-1.5 ${
                                      block.type === 'note'
                                        ? 'bg-[#FFFBEB]'
                                        : block.type === 'effect'
                                          ? 'bg-[var(--theme-accent-soft)]'
                                          : 'hover:bg-[#FAF9F8] focus-within:bg-[#FAF9F8]'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2 mb-0.5">
                                      <div className="flex flex-wrap items-center gap-2">
                                        {block.type === 'dialogue' ? (
                                          <>
                                            <select
                                              value={block.characterId ?? ''}
                                              onChange={(e) =>
                                                onUpdateBlock(pageScene.id, block.id, {
                                                  characterId: e.target.value || undefined,
                                                })
                                              }
                                              aria-label="Персонаж"
                                              style={
                                                speaker ? { color: speaker.color } : undefined
                                              }
                                              className="text-sm font-bold bg-transparent focus:outline-none cursor-pointer"
                                            >
                                              <option value="" className="bg-white text-[#605E5C]">
                                                Персонаж
                                              </option>
                                              {project.characters.map((c) => (
                                                <option
                                                  key={c.id}
                                                  value={c.id}
                                                  className="bg-white text-[#181917]"
                                                >
                                                  {c.name}
                                                </option>
                                              ))}
                                            </select>
                                            <input
                                              type="text"
                                              value={block.tone ?? ''}
                                              onChange={(e) =>
                                                onUpdateBlock(pageScene.id, block.id, {
                                                  tone: e.target.value,
                                                })
                                              }
                                              placeholder="(интонация)"
                                              className="text-xs italic text-[#605E5C] bg-transparent focus:outline-none w-40 placeholder:text-[#8B8D87]"
                                            />
                                          </>
                                        ) : block.type === 'note' ? (
                                          <span className="text-[11px] font-semibold text-[#B45309]">
                                            Примечание
                                          </span>
                                        ) : block.type === 'effect' ? (
                                          <span className="text-[11px] font-semibold text-[var(--theme-accent-ink)]">
                                            Событие мира
                                          </span>
                                        ) : block.type === 'image' ? (
                                          <div className="flex items-center gap-2">
                                            <span className="text-[11px] font-medium text-[#605E5C]">
                                              Иллюстрация
                                            </span>
                                            {block.imageDataUrl && (
                                              <>
                                                <div className="flex items-center gap-0.5 text-[10px] font-mono tabular-nums">
                                                  {[50, 75, 100].map((pct) => {
                                                    const currentPct = block.imageWidth ?? 85;
                                                    const active =
                                                      (pct === 75 && currentPct === 85) ||
                                                      currentPct === pct;
                                                    return (
                                                      <button
                                                        key={pct}
                                                        type="button"
                                                        onClick={() =>
                                                          onUpdateBlock(pageScene.id, block.id, {
                                                            imageWidth: pct,
                                                          })
                                                        }
                                                        className={`px-1.5 py-0.5 rounded transition-colors ${
                                                          active
                                                            ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)] font-semibold'
                                                            : 'text-[#787A74] hover:text-[#181917]'
                                                        }`}
                                                      >
                                                        {pct}%
                                                      </button>
                                                    );
                                                  })}
                                                </div>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    openImagePicker({
                                                      mode: 'replace',
                                                      sceneId: pageScene.id,
                                                      blockId: block.id,
                                                    })
                                                  }
                                                  className="text-[11px] text-[var(--theme-accent-ink)] hover:underline"
                                                >
                                                  Заменить
                                                </button>
                                              </>
                                            )}
                                          </div>
                                        ) : null}
                                      </div>

                                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                                        <select
                                          value={block.type}
                                          onChange={(e) => {
                                            const nextType = e.target.value as BlockType;
                                            onUpdateBlock(pageScene.id, block.id, {
                                              type: nextType,
                                              ...(nextType === 'dialogue' && !block.characterId
                                                ? { characterId: project.characters[0]?.id }
                                                : {}),
                                              ...(nextType === 'effect' &&
                                              !block.effect &&
                                              project.variables[0]
                                                ? {
                                                    effect: {
                                                      id: createId('eff'),
                                                      variableId: project.variables[0].id,
                                                      operator: 'set',
                                                      value: String(
                                                        project.variables[0].initialValue
                                                      ),
                                                    },
                                                  }
                                                : {}),
                                            });
                                            setFocusedBlock({
                                              sceneId: pageScene.id,
                                              blockId: block.id,
                                              type: nextType,
                                            });
                                          }}
                                          aria-label="Стиль абзаца"
                                          className="text-[11px] text-[#605E5C] bg-transparent hover:text-[#181917] focus:outline-none cursor-pointer mr-1"
                                        >
                                          {(Object.keys(BLOCK_TYPE_LABELS) as BlockType[]).map(
                                            (t) => (
                                              <option
                                                key={t}
                                                value={t}
                                                className="bg-white text-[#181917]"
                                              >
                                                {BLOCK_TYPE_LABELS[t]}
                                              </option>
                                            )
                                          )}
                                        </select>

                                        <button
                                          type="button"
                                          title="Вставить абзац ниже"
                                          onClick={() =>
                                            onAddBlock(pageScene.id, block.type, block.id)
                                          }
                                          className="p-0.5 text-[#787A74] hover:text-[var(--theme-accent-ink)]"
                                        >
                                          <Plus className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={idx === 0}
                                          onClick={() =>
                                            onMoveBlock(pageScene.id, block.id, 'up')
                                          }
                                          aria-label="Вверх"
                                          className="p-0.5 text-[#787A74] hover:text-[#181917] disabled:opacity-25"
                                        >
                                          <ArrowUp className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={idx === pageScene.blocks.length - 1}
                                          onClick={() =>
                                            onMoveBlock(pageScene.id, block.id, 'down')
                                          }
                                          aria-label="Вниз"
                                          className="p-0.5 text-[#787A74] hover:text-[#181917] disabled:opacity-25"
                                        >
                                          <ArrowDown className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onDeleteBlock(pageScene.id, block.id)
                                          }
                                          aria-label="Удалить абзац"
                                          className="p-0.5 text-[#787A74] hover:text-[#B91C1C]"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>

                                    {block.type === 'effect' && (
                                      <div className="my-1.5 flex flex-wrap items-center gap-2 text-xs">
                                        {project.variables.length === 0 ? (
                                          <span className="text-[#605E5C]">
                                            Создайте переменные в разделе «Переменные».
                                          </span>
                                        ) : (
                                          (() => {
                                            const currentVar =
                                              project.variables.find(
                                                (v) => v.id === block.effect?.variableId
                                              ) ?? project.variables[0];
                                            const currentEffect = block.effect ?? {
                                              id: createId('eff'),
                                              variableId: currentVar.id,
                                              operator: 'set' as EffectOperator,
                                              value: String(currentVar.initialValue),
                                            };

                                            return (
                                              <>
                                                <select
                                                  value={currentEffect.variableId}
                                                  onChange={(e) => {
                                                    const v = project.variables.find(
                                                      (item) => item.id === e.target.value
                                                    );
                                                    onUpdateBlock(pageScene.id, block.id, {
                                                      effect: {
                                                        ...currentEffect,
                                                        variableId: e.target.value,
                                                        operator: 'set',
                                                        value: v
                                                          ? String(v.initialValue)
                                                          : '',
                                                      },
                                                    });
                                                  }}
                                                  className="px-2 py-0.5 rounded border border-[#D2D0CE] bg-white font-mono text-[#181917]"
                                                >
                                                  {project.variables.map((v) => (
                                                    <option key={v.id} value={v.id}>
                                                      {v.label} ({v.key})
                                                    </option>
                                                  ))}
                                                </select>
                                                <select
                                                  value={currentEffect.operator}
                                                  onChange={(e) =>
                                                    onUpdateBlock(pageScene.id, block.id, {
                                                      effect: {
                                                        ...currentEffect,
                                                        operator: e.target
                                                          .value as EffectOperator,
                                                      },
                                                    })
                                                  }
                                                  className="px-2 py-0.5 rounded border border-[#D2D0CE] bg-white font-mono text-[#181917]"
                                                >
                                                  <option value="set">=</option>
                                                  {currentVar.type === 'number' && (
                                                    <>
                                                      <option value="add">+</option>
                                                      <option value="subtract">−</option>
                                                    </>
                                                  )}
                                                </select>
                                                {currentVar.type === 'boolean' ? (
                                                  <select
                                                    value={currentEffect.value}
                                                    onChange={(e) =>
                                                      onUpdateBlock(pageScene.id, block.id, {
                                                        effect: {
                                                          ...currentEffect,
                                                          value: e.target.value,
                                                        },
                                                      })
                                                    }
                                                    className="px-2 py-0.5 rounded border border-[#D2D0CE] bg-white text-[#181917]"
                                                  >
                                                    <option value="true">Да</option>
                                                    <option value="false">Нет</option>
                                                  </select>
                                                ) : (
                                                  <input
                                                    type={
                                                      currentVar.type === 'number'
                                                        ? 'number'
                                                        : 'text'
                                                    }
                                                    value={currentEffect.value}
                                                    onChange={(e) =>
                                                      onUpdateBlock(pageScene.id, block.id, {
                                                        effect: {
                                                          ...currentEffect,
                                                          value: e.target.value,
                                                        },
                                                      })
                                                    }
                                                    className="w-24 px-2 py-0.5 rounded border border-[#D2D0CE] bg-white font-mono text-[#181917]"
                                                  />
                                                )}
                                              </>
                                            );
                                          })()
                                        )}
                                      </div>
                                    )}

                                    {block.type === 'image' ? (
                                      <div
                                        onClick={() =>
                                          setFocusedBlock({
                                            sceneId: pageScene.id,
                                            blockId: block.id,
                                            type: 'image',
                                          })
                                        }
                                        className="my-2 flex flex-col items-center gap-2"
                                      >
                                        {block.imageDataUrl ? (
                                          <figure
                                            style={{ width: `${block.imageWidth ?? 85}%` }}
                                            className="max-w-full flex flex-col items-center gap-2"
                                          >
                                            <img
                                              src={block.imageDataUrl}
                                              alt={block.text || 'Иллюстрация к сцене'}
                                              referrerPolicy="no-referrer"
                                              className="w-full h-auto max-h-[460px] object-contain rounded border border-[#E1DFDD] bg-[#FAF9F8]"
                                            />
                                            <input
                                              type="text"
                                              value={block.text}
                                              onFocus={() =>
                                                setFocusedBlock({
                                                  sceneId: pageScene.id,
                                                  blockId: block.id,
                                                  type: 'image',
                                                })
                                              }
                                              onChange={(e) =>
                                                onUpdateBlock(pageScene.id, block.id, {
                                                  text: e.target.value,
                                                })
                                              }
                                              placeholder="Подпись к иллюстрации (необязательно)..."
                                              className="w-full text-center text-xs italic text-[#605E5C] bg-transparent focus:outline-none focus:text-[#181917] placeholder:text-[#8B8D87]"
                                            />
                                          </figure>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openImagePicker({
                                                mode: 'replace',
                                                sceneId: pageScene.id,
                                                blockId: block.id,
                                              })
                                            }
                                            className="w-full py-8 px-4 rounded-lg border border-dashed border-[#D2D0CE] bg-[#FAF9F8] hover:border-[var(--theme-accent)] flex flex-col items-center justify-center gap-2 text-[#605E5C] transition-colors"
                                          >
                                            <Upload className="w-5 h-5 text-[var(--theme-accent-ink)]" />
                                            <span className="text-xs font-medium text-[#181917]">
                                              Загрузить изображение с компьютера
                                            </span>
                                            <span className="text-[11px] text-[#787A74]">
                                              PNG, JPG, WebP — автоматически сохраняется и попадёт в Word и PDF
                                            </span>
                                          </button>
                                        )}
                                      </div>
                                    ) : (
                                      <AutoResizeTextarea
                                        value={block.text}
                                        onFocus={() =>
                                          setFocusedBlock({
                                            sceneId: pageScene.id,
                                            blockId: block.id,
                                            type: block.type,
                                          })
                                        }
                                        onChange={(val) =>
                                          onUpdateBlock(pageScene.id, block.id, { text: val })
                                        }
                                        placeholder={
                                          block.type === 'dialogue'
                                            ? 'Введите реплику персонажа...'
                                            : block.type === 'note'
                                              ? 'Примечание по звуку, свету или режиссуре...'
                                              : block.type === 'effect'
                                                ? 'Описание события для игрока (необязательно)...'
                                                : 'Введите текст повествования...'
                                        }
                                        style={{
                                          fontFamily: fontStack,
                                          fontSize: `${docSettings.fontSize}px`,
                                          lineHeight: docSettings.lineHeight,
                                          textAlign:
                                            block.type === 'narration'
                                              ? docSettings.textAlign
                                              : 'left',
                                        }}
                                        className={`w-full bg-transparent focus:outline-none resize-none overflow-hidden ${
                                          block.type === 'dialogue'
                                            ? 'pl-5 text-[#181917]'
                                            : block.type === 'note'
                                              ? 'italic text-[#B45309]'
                                              : 'text-[#181917]'
                                        } placeholder:text-[#8B8D87]`}
                                      />
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>

                        {/* End-of-Page Choices */}
                        <div className="mt-10 pt-5 border-t border-[#E1DFDD] space-y-2.5">
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs font-semibold text-[#605E5C]">
                              {pageScene.role === 'ending'
                                ? 'Конец сюжетной ветки'
                                : 'Выборы игрока и переходы'}
                            </span>
                            <button
                              type="button"
                              onClick={() => onAddChoice(pageScene.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-accent-ink)] hover:underline whitespace-nowrap"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Добавить выбор
                            </button>
                          </div>

                          {pageScene.choices.length > 0 && (
                            <div className="space-y-2">
                              {pageScene.choices.map((choice, idx) => {
                                const isExpanded = expandedChoiceId === choice.id;
                                const targetScene = project.scenes.find(
                                  (s) => s.id === choice.targetSceneId
                                );

                                return (
                                  <div
                                    key={choice.id}
                                    className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-3.5 py-2.5 space-y-2"
                                  >
                                    <div className="flex items-start gap-2.5">
                                      <span className="mt-1 text-xs font-mono tabular-nums text-[#787A74]">
                                        {idx + 1}.
                                      </span>
                                      <div className="flex-1 min-w-0 space-y-1.5">
                                        <input
                                          type="text"
                                          value={choice.text}
                                          onChange={(e) =>
                                            onUpdateChoice(pageScene.id, choice.id, {
                                              text: e.target.value,
                                            })
                                          }
                                          placeholder="Текст выбора игрока..."
                                          className="w-full text-sm font-medium bg-transparent text-[#181917] focus:outline-none border-b border-transparent focus:border-[var(--theme-accent)] pb-0.5"
                                        />

                                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#605E5C]">
                                          <span>→</span>
                                          <select
                                            value={choice.targetSceneId ?? ''}
                                            onChange={(e) =>
                                              onUpdateChoice(pageScene.id, choice.id, {
                                                targetSceneId: e.target.value || null,
                                              })
                                            }
                                            className="px-2 py-0.5 rounded border border-[#D2D0CE] bg-white text-[#181917] max-w-[220px]"
                                          >
                                            <option value="">Выберите сцену...</option>
                                            {project.scenes
                                              .filter((s) => s.id !== pageScene.id)
                                              .map((s) => (
                                                <option key={s.id} value={s.id}>
                                                  {s.title}
                                                </option>
                                              ))}
                                          </select>

                                          {targetScene ? (
                                            <button
                                              type="button"
                                              onClick={() => onSelectScene(targetScene.id)}
                                              className="inline-flex items-center gap-1 text-[var(--theme-accent-ink)] hover:underline whitespace-nowrap"
                                            >
                                              Открыть
                                              <ArrowRight className="w-3 h-3" />
                                            </button>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleCreateLinkedScene(pageScene, choice)
                                              }
                                              className="inline-flex items-center gap-1 text-[var(--theme-accent-ink)] hover:underline whitespace-nowrap"
                                            >
                                              <Plus className="w-3 h-3" />
                                              Создать сцену
                                            </button>
                                          )}

                                          <span aria-hidden="true">·</span>

                                          <button
                                            type="button"
                                            onClick={() =>
                                              setExpandedChoiceId(
                                                isExpanded ? null : choice.id
                                              )
                                            }
                                            className="hover:text-[#181917] whitespace-nowrap"
                                          >
                                            {isExpanded
                                              ? 'Свернуть логику'
                                              : `Условия (${choice.conditions.length}) · Эффекты (${choice.effects.length})`}
                                          </button>
                                        </div>

                                        {!isExpanded &&
                                          (choice.conditions.length > 0 ||
                                            choice.effects.length > 0) && (
                                            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-mono text-[#605E5C]">
                                              {choice.conditions.map((c) => (
                                                <span key={c.id}>
                                                  Если:{' '}
                                                  {formatConditionReadable(
                                                    c,
                                                    project.variables
                                                  )}
                                                </span>
                                              ))}
                                              {choice.effects.map((e) => (
                                                <span
                                                  key={e.id}
                                                  className="text-[var(--theme-accent-ink)]"
                                                >
                                                  Эффект:{' '}
                                                  {formatEffectReadable(
                                                    e,
                                                    project.variables
                                                  )}
                                                </span>
                                              ))}
                                            </div>
                                          )}

                                        {isExpanded && (
                                          <div className="pt-2.5 mt-1.5 border-t border-[#E1DFDD] space-y-3 text-xs">
                                            <div className="space-y-1.5">
                                              <div className="flex items-center justify-between">
                                                <span className="font-semibold text-[#252423]">
                                                  Условия
                                                </span>
                                                <button
                                                  type="button"
                                                  disabled={project.variables.length === 0}
                                                  onClick={() =>
                                                    handleAddCondition(pageScene.id, choice)
                                                  }
                                                  className="text-[var(--theme-accent-ink)] hover:underline disabled:opacity-40"
                                                >
                                                  + Условие
                                                </button>
                                              </div>
                                              {choice.conditions.map((cond) => {
                                                const v = project.variables.find(
                                                  (item) => item.id === cond.variableId
                                                );
                                                return (
                                                  <div
                                                    key={cond.id}
                                                    className="flex flex-wrap items-center gap-1.5"
                                                  >
                                                    <select
                                                      value={cond.variableId}
                                                      onChange={(e) => {
                                                        const nextVar = project.variables.find(
                                                          (item) => item.id === e.target.value
                                                        );
                                                        onUpdateChoice(pageScene.id, choice.id, {
                                                          conditions: choice.conditions.map((c) =>
                                                            c.id === cond.id
                                                              ? {
                                                                  ...c,
                                                                  variableId: e.target.value,
                                                                  operator: '==',
                                                                  value: nextVar
                                                                    ? String(nextVar.initialValue)
                                                                    : '',
                                                                }
                                                              : c
                                                          ),
                                                        });
                                                      }}
                                                      className="px-2 py-0.5 rounded border border-[#D2D0CE] bg-white text-[#181917]"
                                                    >
                                                      {project.variables.map((item) => (
                                                        <option key={item.id} value={item.id}>
                                                          {item.label}
                                                        </option>
                                                      ))}
                                                    </select>
                                                    <select
                                                      value={cond.operator}
                                                      onChange={(e) =>
                                                        onUpdateChoice(pageScene.id, choice.id, {
                                                          conditions: choice.conditions.map((c) =>
                                                            c.id === cond.id
                                                              ? {
                                                                  ...c,
                                                                  operator: e.target
                                                                    .value as ComparisonOperator,
                                                                }
                                                              : c
                                                          ),
                                                        })
                                                      }
                                                      className="px-1.5 py-0.5 rounded border border-[#D2D0CE] bg-white font-mono text-[#181917]"
                                                    >
                                                      {(v?.type === 'number'
                                                        ? COMP_OPS
                                                        : (['==', '!='] as ComparisonOperator[])
                                                      ).map((op) => (
                                                        <option key={op} value={op}>
                                                          {op}
                                                        </option>
                                                      ))}
                                                    </select>
                                                    {v?.type === 'boolean' ? (
                                                      <select
                                                        value={cond.value}
                                                        onChange={(e) =>
                                                          onUpdateChoice(pageScene.id, choice.id, {
                                                            conditions: choice.conditions.map((c) =>
                                                              c.id === cond.id
                                                                ? { ...c, value: e.target.value }
                                                                : c
                                                            ),
                                                          })
                                                        }
                                                        className="px-2 py-0.5 rounded border border-[#D2D0CE] bg-white text-[#181917]"
                                                      >
                                                        <option value="true">Да</option>
                                                        <option value="false">Нет</option>
                                                      </select>
                                                    ) : (
                                                      <input
                                                        type={v?.type === 'number' ? 'number' : 'text'}
                                                        value={cond.value}
                                                        onChange={(e) =>
                                                          onUpdateChoice(pageScene.id, choice.id, {
                                                            conditions: choice.conditions.map((c) =>
                                                              c.id === cond.id
                                                                ? { ...c, value: e.target.value }
                                                                : c
                                                            ),
                                                          })
                                                        }
                                                        className="w-20 px-2 py-0.5 rounded border border-[#D2D0CE] bg-white font-mono text-[#181917]"
                                                      />
                                                    )}
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        onUpdateChoice(pageScene.id, choice.id, {
                                                          conditions: choice.conditions.filter(
                                                            (c) => c.id !== cond.id
                                                          ),
                                                        })
                                                      }
                                                      className="text-[#787A74] hover:text-[#B91C1C]"
                                                    >
                                                      Удалить
                                                    </button>
                                                  </div>
                                                );
                                              })}
                                              {choice.conditions.length > 0 && (
                                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                                  <select
                                                    value={choice.lockedBehavior}
                                                    onChange={(e) =>
                                                      onUpdateChoice(pageScene.id, choice.id, {
                                                        lockedBehavior: e.target.value as
                                                          | 'hide'
                                                          | 'disable',
                                                      })
                                                    }
                                                    className="px-2 py-0.5 rounded border border-[#D2D0CE] bg-white text-[#181917]"
                                                  >
                                                    <option value="hide">Скрыть, если не выполнено</option>
                                                    <option value="disable">Показать заблокированным</option>
                                                  </select>
                                                  {choice.lockedBehavior === 'disable' && (
                                                    <input
                                                      type="text"
                                                      value={choice.lockedHint ?? ''}
                                                      onChange={(e) =>
                                                        onUpdateChoice(pageScene.id, choice.id, {
                                                          lockedHint: e.target.value,
                                                        })
                                                      }
                                                      placeholder="Подсказка (напр. Нужен ключ)"
                                                      className="flex-1 min-w-[160px] px-2 py-0.5 rounded border border-[#D2D0CE] bg-white text-[#181917]"
                                                    />
                                                  )}
                                                </div>
                                              )}
                                            </div>

                                            <div className="space-y-1.5">
                                              <div className="flex items-center justify-between">
                                                <span className="font-semibold text-[#252423]">
                                                  Эффекты
                                                </span>
                                                <button
                                                  type="button"
                                                  disabled={project.variables.length === 0}
                                                  onClick={() =>
                                                    handleAddChoiceEffect(pageScene.id, choice)
                                                  }
                                                  className="text-[var(--theme-accent-ink)] hover:underline disabled:opacity-40"
                                                >
                                                  + Эффект
                                                </button>
                                              </div>
                                              {choice.effects.map((eff) => {
                                                const v = project.variables.find(
                                                  (item) => item.id === eff.variableId
                                                );
                                                return (
                                                  <div
                                                    key={eff.id}
                                                    className="flex flex-wrap items-center gap-1.5"
                                                  >
                                                    <select
                                                      value={eff.variableId}
                                                      onChange={(e) => {
                                                        const nextVar = project.variables.find(
                                                          (item) => item.id === e.target.value
                                                        );
                                                        onUpdateChoice(pageScene.id, choice.id, {
                                                          effects: choice.effects.map((item) =>
                                                            item.id === eff.id
                                                              ? {
                                                                  ...item,
                                                                  variableId: e.target.value,
                                                                  operator: 'set',
                                                                  value: nextVar
                                                                    ? String(nextVar.initialValue)
                                                                    : '',
                                                                }
                                                              : item
                                                          ),
                                                        });
                                                      }}
                                                      className="px-2 py-0.5 rounded border border-[#D2D0CE] bg-white text-[#181917]"
                                                    >
                                                      {project.variables.map((item) => (
                                                        <option key={item.id} value={item.id}>
                                                          {item.label}
                                                        </option>
                                                      ))}
                                                    </select>
                                                    <select
                                                      value={eff.operator}
                                                      onChange={(e) =>
                                                        onUpdateChoice(pageScene.id, choice.id, {
                                                          effects: choice.effects.map((item) =>
                                                            item.id === eff.id
                                                              ? {
                                                                  ...item,
                                                                  operator: e.target
                                                                    .value as EffectOperator,
                                                                }
                                                              : item
                                                          ),
                                                        })
                                                      }
                                                      className="px-1.5 py-0.5 rounded border border-[#D2D0CE] bg-white font-mono text-[#181917]"
                                                    >
                                                      <option value="set">=</option>
                                                      {v?.type === 'number' && (
                                                        <>
                                                          <option value="add">+</option>
                                                          <option value="subtract">−</option>
                                                        </>
                                                      )}
                                                    </select>
                                                    {v?.type === 'boolean' ? (
                                                      <select
                                                        value={eff.value}
                                                        onChange={(e) =>
                                                          onUpdateChoice(pageScene.id, choice.id, {
                                                            effects: choice.effects.map((item) =>
                                                              item.id === eff.id
                                                                ? { ...item, value: e.target.value }
                                                                : item
                                                            ),
                                                          })
                                                        }
                                                        className="px-2 py-0.5 rounded border border-[#D2D0CE] bg-white text-[#181917]"
                                                      >
                                                        <option value="true">Да</option>
                                                        <option value="false">Нет</option>
                                                      </select>
                                                    ) : (
                                                      <input
                                                        type={v?.type === 'number' ? 'number' : 'text'}
                                                        value={eff.value}
                                                        onChange={(e) =>
                                                          onUpdateChoice(pageScene.id, choice.id, {
                                                            effects: choice.effects.map((item) =>
                                                              item.id === eff.id
                                                                ? { ...item, value: e.target.value }
                                                                : item
                                                            ),
                                                          })
                                                        }
                                                        className="w-20 px-2 py-0.5 rounded border border-[#D2D0CE] bg-white font-mono text-[#181917]"
                                                      />
                                                    )}
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        onUpdateChoice(pageScene.id, choice.id, {
                                                          effects: choice.effects.filter(
                                                            (item) => item.id !== eff.id
                                                          ),
                                                        })
                                                      }
                                                      className="text-[#787A74] hover:text-[#B91C1C]"
                                                    >
                                                      Удалить
                                                    </button>
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        )}
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => onDeleteChoice(pageScene.id, choice.id)}
                                        aria-label="Удалить выбор"
                                        className="mt-1 p-0.5 text-[#787A74] hover:text-[#B91C1C]"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Collapsible Right Inspector Drawer */}
        {docSettings.showInspector && scene && (
          <aside className="hidden lg:flex w-64 shrink-0 flex-col border-l border-[#E1DFDD] bg-white overflow-hidden">
            <div className="h-10 shrink-0 px-3.5 border-b border-[#E1DFDD] bg-[#FAF9F8] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#181917] truncate">
                {rightTab === 'properties'
                  ? 'Параметры сцены'
                  : rightTab === 'links'
                    ? 'Переходы и связи'
                    : rightTab === 'cast'
                      ? 'Персонажи на странице'
                      : 'Проверка логики'}
              </span>
              <button
                type="button"
                aria-label="Закрыть правую панель"
                onClick={() => onUpdateDocSettings({ showInspector: false })}
                className="p-1 rounded text-[#787A74] hover:text-[#181917] hover:bg-[#EDEBE9]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
              {rightTab === 'properties' && (
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-[#605E5C] mb-1">Акт / Глава</label>
                    <input
                      type="text"
                      value={scene.act}
                      onChange={(e) => onUpdateScene(scene.id, { act: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#605E5C] mb-1">Роль сцены</label>
                    <select
                      value={scene.role}
                      onChange={(e) =>
                        onUpdateScene(scene.id, { role: e.target.value as SceneRole })
                      }
                      className="w-full px-2 py-1.5 rounded border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917]"
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#605E5C] mb-1">Локация</label>
                    <input
                      type="text"
                      value={scene.location}
                      onChange={(e) => onUpdateScene(scene.id, { location: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#605E5C] mb-1">
                      Время и атмосфера
                    </label>
                    <input
                      type="text"
                      value={scene.timeOfDay}
                      onChange={(e) =>
                        onUpdateScene(scene.id, { timeOfDay: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#605E5C] mb-1">Синопсис</label>
                    <textarea
                      rows={4}
                      value={scene.summary}
                      onChange={(e) => onUpdateScene(scene.id, { summary: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-[#D2D0CE] bg-[#FAF9F8] text-[#181917] focus:outline-none focus:border-[var(--theme-accent)] focus:bg-white resize-none"
                    />
                  </div>
                </div>
              )}

              {rightTab === 'links' && (
                <div className="space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <div className="font-semibold text-[#181917]">
                      Входящие ({incomingScenes.length})
                    </div>
                    {incomingScenes.length === 0 ? (
                      <p className="text-[#605E5C]">
                        {scene.role === 'start'
                          ? 'Это стартовая страница сценария.'
                          : 'Сюда пока не ведёт ни один переход.'}
                      </p>
                    ) : (
                      incomingScenes.map((src) => (
                        <button
                          key={src.id}
                          type="button"
                          onClick={() => onSelectScene(src.id)}
                          className="w-full text-left px-2.5 py-2 rounded border border-[#E1DFDD] bg-[#FAF9F8] hover:border-[var(--theme-accent)]"
                        >
                          <div className="font-medium text-[#181917] truncate">{src.title}</div>
                          <div className="text-[11px] text-[#605E5C] truncate">{src.act}</div>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#E1DFDD] space-y-1.5">
                    <div className="font-semibold text-[#181917]">
                      Исходящие ({scene.choices.length})
                    </div>
                    {scene.choices.length === 0 ? (
                      <p className="text-[#605E5C]">Нет переходов.</p>
                    ) : (
                      scene.choices.map((ch) => {
                        const target = project.scenes.find((s) => s.id === ch.targetSceneId);
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            disabled={!target}
                            onClick={() => target && onSelectScene(target.id)}
                            className="w-full text-left px-2.5 py-2 rounded border border-[#E1DFDD] bg-[#FAF9F8] hover:border-[var(--theme-accent)] disabled:opacity-50"
                          >
                            <div className="font-medium text-[#181917] truncate">
                              {target ? target.title : 'Цель не выбрана'}
                            </div>
                            <div className="text-[11px] text-[#605E5C] truncate">{ch.text}</div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {rightTab === 'cast' && (
                <div className="space-y-2.5 text-xs">
                  {(() => {
                    const ids = Array.from(
                      new Set(
                        scene.blocks
                          .filter((b) => b.type === 'dialogue' && b.characterId)
                          .map((b) => b.characterId!)
                      )
                    );
                    const present = ids
                      .map((id) => project.characters.find((c) => c.id === id))
                      .filter(Boolean);
                    if (present.length === 0) {
                      return (
                        <p className="text-[#605E5C]">
                          На этой странице пока нет реплик персонажей.
                        </p>
                      );
                    }
                    return present.map((char) => (
                      <div
                        key={char!.id}
                        className="p-2.5 rounded border border-[#E1DFDD] bg-[#FAF9F8]"
                      >
                        <div className="font-semibold" style={{ color: char!.color }}>
                          {char!.name}
                        </div>
                        <div className="text-[11px] text-[#605E5C] mt-0.5">{char!.role}</div>
                        {char!.speechStyle && (
                          <div className="text-[11px] text-[#575955] mt-1.5">
                            Речь: {char!.speechStyle}
                          </div>
                        )}
                      </div>
                    ));
                  })()}
                </div>
              )}

              {rightTab === 'check' && (
                <div className="space-y-3 text-xs">
                  {issues.length === 0 ? (
                    <p className="text-[#15803D]">Логических ошибок в сценарии не найдено.</p>
                  ) : (
                    <>
                      {sceneIssues.length > 0 && (
                        <div className="space-y-2">
                          <div className="font-semibold text-[#181917]">
                            На этой странице ({sceneIssues.length})
                          </div>
                          {sceneIssues.map((issue) => (
                            <div
                              key={issue.id}
                              className="p-2.5 rounded border border-[#B45309]/30 bg-[#FFFBEB] text-[#B45309] flex items-start gap-2"
                            >
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B45309]" />
                              <span className="leading-snug">{issue.message}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {(() => {
                        const otherIssues = issues.filter(
                          (i) => i.sceneId && i.sceneId !== scene.id
                        );
                        if (otherIssues.length === 0) return null;
                        return (
                          <div className="space-y-2 pt-2 border-t border-[#E1DFDD]">
                            <div className="font-semibold text-[#181917]">
                              Другие сцены ({otherIssues.length})
                            </div>
                            {otherIssues.map((issue) => (
                              <button
                                key={issue.id}
                                type="button"
                                onClick={() => issue.sceneId && onSelectScene(issue.sceneId)}
                                className="w-full text-left p-2.5 rounded border border-[#E1DFDD] bg-[#FAF9F8] hover:border-[var(--theme-accent)] text-[#252423] flex items-start gap-2"
                              >
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B45309]" />
                                <span className="leading-snug">{issue.message}</span>
                              </button>
                            ))}
                          </div>
                        );
                      })()}
                    </>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Slim Right Icon Rail */}
        <div className="hidden lg:flex w-10 shrink-0 bg-[#F3F2F1] border-l border-[#E1DFDD] flex-col items-center py-2.5 gap-1 select-none">
          <button
            type="button"
            title="Параметры сцены"
            aria-label="Параметры сцены"
            onClick={() => handleRightRailClick('properties')}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
              docSettings.showInspector && rightTab === 'properties'
                ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                : 'text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <button
            type="button"
            title="Связи и переходы"
            aria-label="Связи и переходы"
            onClick={() => handleRightRailClick('links')}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
              docSettings.showInspector && rightTab === 'links'
                ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                : 'text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]'
            }`}
          >
            <GitBranch className="w-4 h-4" />
          </button>

          <button
            type="button"
            title="Персонажи в сцене"
            aria-label="Персонажи в сцене"
            onClick={() => handleRightRailClick('cast')}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
              docSettings.showInspector && rightTab === 'cast'
                ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                : 'text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]'
            }`}
          >
            <Users className="w-4 h-4" />
          </button>

          <button
            type="button"
            title="Проверка логики сценария"
            aria-label="Проверка логики сценария"
            onClick={() => handleRightRailClick('check')}
            className={`relative w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
              docSettings.showInspector && rightTab === 'check'
                ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                : sceneIssues.length > 0
                  ? 'text-[#B45309] hover:bg-[#FFFBEB]'
                  : 'text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Status Bar (matching Office Word studio status bar) */}
      <div className="h-7 shrink-0 px-3 bg-[#F3F2F1] border-t border-[#E1DFDD] flex items-center justify-between gap-4 text-[11px] text-[#605E5C] select-none">
        <div className="flex items-center gap-3 tabular-nums truncate">
          <span>
            Страница {project.scenes.length > 0 ? activeSceneIndex + 1 : 0} из{' '}
            {project.scenes.length}
          </span>
          <span className="h-3 w-px bg-[#D2D0CE]" />
          <span>
            Количество слов: {totalWords} (на странице: {currentSceneWords})
          </span>
          <span className="hidden sm:inline h-3 w-px bg-[#D2D0CE]" />
          {saveStatus === 'error' ? (
            <button
              type="button"
              title={saveError ?? 'Ошибка локального сохранения'}
              onClick={onOpenExport}
              className="hidden sm:inline text-[#B91C1C] font-medium hover:underline"
            >
              Ошибка сохранения — скачать копию
            </button>
          ) : (
            <button
              type="button"
              title="Автосохранение включено (Ctrl+S — сохранить принудительно)"
              onClick={onSaveNow}
              className="hidden sm:inline text-[#605E5C] hover:text-[var(--theme-accent-ink)]"
            >
              {saveStatus === 'saving'
                ? 'Сохранение...'
                : lastSavedAt
                  ? `Сохранено в ${new Date(lastSavedAt).toLocaleTimeString('ru-RU', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}`
                  : 'Автосохранение активно'}
            </button>
          )}
          <span className="hidden lg:inline h-3 w-px bg-[#D2D0CE]" />
          <button
            type="button"
            onClick={onOpenFolderHub}
            title="Настроить локальную рабочую папку и точки восстановления"
            className={`hidden lg:inline-flex items-center gap-1 hover:underline truncate max-w-[180px] ${
              folderConnected
                ? 'text-[var(--theme-accent-ink)] font-medium'
                : 'text-[#605E5C] hover:text-[var(--theme-accent-ink)]'
            }`}
          >
            <FolderSync className="w-3 h-3 shrink-0" />
            <span className="truncate">
              {folderConnected && folderName ? `Папка: ${folderName}` : 'Рабочая папка'}
            </span>
          </button>
          {issues.length > 0 && (
            <>
              <span className="hidden md:inline h-3 w-px bg-[#D2D0CE]" />
              <button
                type="button"
                onClick={() => {
                  setRightTab('check');
                  onUpdateDocSettings({ showInspector: true });
                }}
                className="hidden md:inline text-[#B45309] hover:underline font-medium"
              >
                Замечаний: {issues.length}
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline text-[#605E5C]">Русский — Сценарий</span>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              title="Одна страница"
              aria-label="Одна страница"
              onClick={() => onUpdateDocSettings({ viewMode: 'single' })}
              className={`p-1 rounded transition-colors ${
                docSettings.viewMode === 'single'
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                  : 'text-[#605E5C] hover:text-[#181917]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Весь документ (все страницы подряд)"
              aria-label="Весь документ"
              onClick={() => onUpdateDocSettings({ viewMode: 'all' })}
              className={`p-1 rounded transition-colors ${
                docSettings.viewMode === 'all'
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-ink)]'
                  : 'text-[#605E5C] hover:text-[#181917]'
              }`}
            >
              <Files className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="h-3 w-px bg-[#D2D0CE]" />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Уменьшить масштаб"
              onClick={() =>
                onUpdateDocSettings({ zoom: Math.max(80, docSettings.zoom - 10) })
              }
              className="p-0.5 text-[#605E5C] hover:text-[#181917]"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              type="button"
              title="Сбросить масштаб на 100%"
              onClick={() => onUpdateDocSettings({ zoom: 100 })}
              className="font-mono tabular-nums text-[#252423] hover:text-[var(--theme-accent-ink)] whitespace-nowrap"
            >
              Масштаб {docSettings.zoom}%
            </button>
            <button
              type="button"
              aria-label="Увеличить масштаб"
              onClick={() =>
                onUpdateDocSettings({ zoom: Math.min(125, docSettings.zoom + 10) })
              }
              className="p-0.5 text-[#605E5C] hover:text-[#181917]"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
