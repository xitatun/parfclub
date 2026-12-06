import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Compass,
  Copy,
  Database,
  DatabaseBackup,
  Download,
  Droplets,
  Eye,
  Feather,
  FileCode2,
  FileDown,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  FolderOpen,
  FolderSync,
  HardDrive,
  History,
  Home,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Maximize2,
  Moon,
  NotebookPen,
  Pencil,
  Plus,
  Printer,
  Redo2,
  RefreshCw,
  RotateCcw,
  Save,
  Scale,
  Scaling,
  Search,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CONCENTRATION_TARGET_PERCENT,
  CURRENCY_OPTIONS,
  DEFAULT_BOTTLE_VOLUMES_ML,
  PROJECT_STATUS_LABELS,
  formatUnit,
  getIngredientStatusLabel,
  getNoteTierLabel,
  getNoteTierShort,
  getOlfactoryFamilyShort,
  getProjectStatusLabel,
} from '../data/constants';
import {
  FRATERWORKS_REFERENCE_MATERIALS,
  getLocalizedFacetName,
} from '../data/fraterworksProfiles';
import { LANGUAGE_OPTIONS, THEME_COLOR_OPTIONS, UI_TEXT, tr } from '../data/i18n';
import type {
  AppCurrency,
  AppLanguage,
  AppSection,
  AppSettings,
  ConcentrationType,
  FormulaComponent,
  Ingredient,
  LibraryIngredient,
  MacerationBatch,
  MacerationStage,
  NoteTier,
  PerfumeProject,
  ProjectEstimateItem,
  ProjectFormulaVariant,
  ProjectStatus,
  ProjectTab,
  ThemeColorKey,
  ViewSettings,
} from '../types/perfume';
import {
  formatGrams,
  getEffectiveConcentrateGrams,
  getIngredientStockGrams,
  getMacerationStatus,
  scaleProjectByConcentrateWeight,
} from '../utils/calculations';
import {
  LOCAL_WORKSPACE_FILE_NAME,
  isLocalFolderApiSupported,
  loadStudioFromLocalFolder,
  pickWorkingFolder,
  saveStudioToLocalFolder,
  verifyFolderPermission,
  type DirectoryHandleLike,
} from '../utils/localFolderSync';
import { generateId, todayIsoDate, type StudioBackupPayload } from '../utils/storage';
import { RibbonOverflowBar } from './RibbonOverflowBar';
import { useRibbonPortalChildren } from './RibbonToolbarPortal';
import { CartAddPayload, SuggestedComponentsModal } from './SuggestedComponentsModal';
import { UnifiedSelect } from './UnifiedSelect';

interface WordRibbonProps {
  activeSection: AppSection;
  activeProjectTab: ProjectTab;
  selectedProject: PerfumeProject | null;
  hasProjects: boolean;
  appSettings: AppSettings;
  onToggleColorMode: () => void;
  onOpenFileBackstage: () => void;
  onSelectSection: (section: AppSection) => void;
  onSelectProjectTab: (tab: ProjectTab) => void;
  onOpenProjectSectionTab: (tab: ProjectTab) => void;
  onCreateProject: () => void;
  onDuplicateActiveProject: () => void;
  onDeleteActiveProject: () => void;
  onUpdateProject?: (project: PerfumeProject) => void;
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  redoCount: number;
  onUndo: () => void;
  onRedo: () => void;
  historyPaneOpen?: boolean;
  onToggleHistoryPane?: () => void;
  onOpenHistoryTab?: (tab: 'history' | 'variants') => void;
  viewSettings: ViewSettings;
  onChangeViewSettings: (patch: Partial<ViewSettings>) => void;
  onResetViewSettings: () => void;
  isFocusMode: boolean;
  onToggleFocusMode: () => void;
  zoomPercent: number;
  onChangeZoom: (zoom: number) => void;
  onSaveCurrentProjectFile: () => void;
  onExportProjectPdf: () => void;
  onExportFormulaJpg?: () => void;
  onExportCurrentViewPdf?: () => void;
  onPrintCurrentView?: () => void;
  isCapturingExport?: boolean;
  onExportProjectWordDoc: () => void;
  onExportIngredientsExcel: () => void;
  onExportSalesExcel: () => void;
  onExportStudioBackup: () => void;
  onOpenFile: (file: File) => void;
  onImportFile?: (file: File) => void;
  onOpenBackstageTab?: (tab: 'home' | 'manage' | 'backup' | 'settings') => void;
  onChangeLanguage?: (language: AppLanguage) => void;
  onChangeCurrency?: (currency: AppCurrency) => void;
  onChangeThemeColor?: (color: ThemeColorKey) => void;
  onChangeStudioName?: (name: string) => void;
  onRequestResetDemo?: () => void;
  workingFolderHandle?: DirectoryHandleLike | null;
  onChangeWorkingFolderHandle?: (handle: DirectoryHandleLike | null) => void;
  autoSaveFolderEnabled?: boolean;
  onToggleAutoSaveFolder?: (enabled: boolean) => void;
  lastFolderSyncAt?: string | null;
  cacheSaveStatus?: 'saving' | 'saved' | 'error';
  lastCacheSavedAt?: string | null;
  cacheStorageBackend?: 'indexeddb' | 'localstorage';
  pcFolderSaveStatus?: 'off' | 'saving' | 'saved' | 'error';
  onRetryCacheSave?: () => void;
  buildCurrentPayload?: () => StudioBackupPayload;
  onImportRawStudioData?: (raw: unknown, sourceLabel: string) => boolean;
  onMarkWorkspaceSynced?: () => void;
  toastMessage: string | null;
  macerationReadyCount?: number;
  readyMacerations?: {
    project: PerfumeProject;
    batch: MacerationBatch;
    status: ReturnType<typeof getMacerationStatus>;
  }[];
  criticalStockItems?: Ingredient[];
  criticalStockGrams?: number;
  onOpenCriticalStock?: (ing?: Ingredient) => void;
  onOpenProject?: (projectId: string, tab?: ProjectTab) => void;
  onAcknowledgeMaceration?: (projectId: string, batchId: string) => void;
  onOpenFileHome?: () => void;
  onOpenScenars?: () => void;
  onOpenBottleSettings?: () => void;
  onOpenQuickSearch: () => void;
  projectEstimatesCount?: number;
  ingredients?: Ingredient[];
  library?: LibraryIngredient[];
  estimates?: ProjectEstimateItem[];
  selectedVariantId?: string | null;
  onSelectVariantId?: (variantId: string | null) => void;
  onToast?: (msg: string) => void;
  onAddComponentToFormula?: (comp: FormulaComponent) => void;
  onRequestClearAllComponents?: () => void;
  onAddToCart?: (payload: CartAddPayload, projectId?: string) => void;
}

export function WordRibbon({
  activeSection,
  activeProjectTab,
  selectedProject,
  hasProjects,
  appSettings,
  onToggleColorMode,
  onOpenFileBackstage,
  onSelectSection,
  onSelectProjectTab,
  onOpenProjectSectionTab,
  onCreateProject,
  onDuplicateActiveProject,
  onDeleteActiveProject,
  onUpdateProject,
  canUndo,
  canRedo,
  undoCount,
  redoCount,
  onUndo,
  onRedo,
  historyPaneOpen = false,
  onToggleHistoryPane,
  onOpenHistoryTab,
  viewSettings,
  onChangeViewSettings,
  onResetViewSettings,
  isFocusMode,
  onToggleFocusMode,
  zoomPercent,
  onChangeZoom,
  onSaveCurrentProjectFile,
  onExportProjectPdf,
  onExportFormulaJpg,
  onExportCurrentViewPdf,
  onPrintCurrentView,
  isCapturingExport = false,
  onExportProjectWordDoc,
  onExportIngredientsExcel,
  onExportSalesExcel,
  onExportStudioBackup,
  onOpenFile,
  onImportFile,
  onOpenBackstageTab,
  onChangeLanguage,
  onChangeCurrency,
  onChangeThemeColor,
  onChangeStudioName,
  onRequestResetDemo,
  workingFolderHandle = null,
  onChangeWorkingFolderHandle,
  autoSaveFolderEnabled = false,
  onToggleAutoSaveFolder,
  lastFolderSyncAt = null,
  cacheSaveStatus = 'saved',
  lastCacheSavedAt = null,
  cacheStorageBackend = 'indexeddb',
  pcFolderSaveStatus = 'off',
  onRetryCacheSave,
  buildCurrentPayload,
  onImportRawStudioData,
  onMarkWorkspaceSynced,
  toastMessage,
  macerationReadyCount = 0,
  readyMacerations = [],
  criticalStockItems = [],
  onOpenCriticalStock,
  onOpenProject,
  onAcknowledgeMaceration,
  onOpenFileHome,
  onOpenScenars,
  onOpenBottleSettings,
  onOpenQuickSearch,
  projectEstimatesCount = 0,
  ingredients = [],
  library = [],
  estimates = [],
  selectedVariantId = null,
  onSelectVariantId,
  onToast,
  onAddComponentToFormula,
  onRequestClearAllComponents,
  onAddToCart,
}: WordRibbonProps) {
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [autoSaveMenuOpen, setAutoSaveMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [concMenuOpen, setConcMenuOpen] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [concTypeMenuOpen, setConcTypeMenuOpen] = useState(false);
  const [bottleMenuOpen, setBottleMenuOpen] = useState(false);
  const [scaleMenuOpen, setScaleMenuOpen] = useState(false);
  const [scaleTargetKey, setScaleTargetKey] = useState<string>('main');
  const [scaleSourceKey, setScaleSourceKey] = useState<string>('main');
  const [scaleNewVariantName, setScaleNewVariantName] = useState('');
  const [scaleCreateMaceration, setScaleCreateMaceration] = useState(false);
  const [scaleMacStage, setScaleMacStage] = useState<MacerationStage>('perfume');
  const [scaleMacBottleLabel, setScaleMacBottleLabel] = useState('');
  const [scaleMacDays, setScaleMacDays] = useState('14');
  const [scaleMacNotes, setScaleMacNotes] = useState('');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddQuery, setQuickAddQuery] = useState('');
  const [quickAddPct, setQuickAddPct] = useState('5');
  const [quickAddCustomTier, setQuickAddCustomTier] = useState<NoteTier>('heart');
  const [suggestionsModalOpen, setSuggestionsModalOpen] = useState(false);
  const [ribbonMode, setRibbonMode] = useState<'context' | 'view' | 'studio'>('context');
  const [folderBusy, setFolderBusy] = useState(false);
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renameTitle, setRenameTitle] = useState('');
  const [renameCode, setRenameCode] = useState('');
  const defaultConcGrams = appSettings.defaultConcentrateGrams ?? 10;
  const bottlePresetsMl =
    appSettings.bottleVolumesMl && appSettings.bottleVolumesMl.length > 0
      ? appSettings.bottleVolumesMl
      : DEFAULT_BOTTLE_VOLUMES_ML;
  const activeVariant =
    selectedProject && selectedVariantId
      ? (selectedProject.variants || []).find((v) => v.id === selectedVariantId) || null
      : null;
  const activeComponents = activeVariant ? activeVariant.components : selectedProject?.components || [];
  const activeTotalWeightGrams = useMemo(
    () => activeComponents.reduce((sum, c) => sum + (Number(c.weightGrams) || 0), 0),
    [activeComponents]
  );
  const hasScalableFormula = Boolean(
    selectedProject &&
      (selectedProject.components.some((c) => (Number(c.weightGrams) || 0) > 0) ||
        (selectedProject.variants || []).some((v) =>
          v.components.some((c) => (Number(c.weightGrams) || 0) > 0)
        ))
  );
  const effectiveConcGrams = selectedProject
    ? getEffectiveConcentrateGrams(
        {
          components: activeComponents,
          targetConcentrateGrams: selectedProject.targetConcentrateGrams,
        },
        defaultConcGrams
      )
    : defaultConcGrams;
  const [concDraft, setConcDraft] = useState(String(effectiveConcGrams));
  const [bottleDraft, setBottleDraft] = useState(String(selectedProject?.targetBottleMl ?? 30));
  const [scaleDraft, setScaleDraft] = useState(
    activeTotalWeightGrams > 0 ? String(Number(activeTotalWeightGrams.toFixed(1))) : '30'
  );
  const saveMenuRef = useRef<HTMLDivElement>(null);
  const autoSaveMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const concMenuRef = useRef<HTMLDivElement>(null);
  const statusMenuRef = useRef<HTMLDivElement>(null);
  const concTypeMenuRef = useRef<HTMLDivElement>(null);
  const bottleMenuRef = useRef<HTMLDivElement>(null);
  const scaleMenuRef = useRef<HTMLDivElement>(null);
  const quickAddRef = useRef<HTMLDivElement>(null);
  const quickAddInputRef = useRef<HTMLInputElement>(null);
  const openInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const fsFolderSupported = isLocalFolderApiSupported();

  useEffect(() => {
    if (selectedProject) {
      setRenameTitle(selectedProject.title);
      setRenameCode(selectedProject.code);
      setConcDraft(String(effectiveConcGrams));
      setBottleDraft(String(selectedProject.targetBottleMl));
      setScaleDraft(
        activeTotalWeightGrams > 0 ? String(Number(activeTotalWeightGrams.toFixed(1))) : '30'
      );
    }
  }, [selectedProject, effectiveConcGrams, activeTotalWeightGrams]);

  const portalChildren = useRibbonPortalChildren();

  const t = UI_TEXT[appSettings.language];
  const language = appSettings.language;

  const handleRibbonChooseFolder = async () => {
    if (!fsFolderSupported || !buildCurrentPayload) return;
    setFolderBusy(true);
    try {
      const handle = await pickWorkingFolder();
      onChangeWorkingFolderHandle?.(handle);
      if (!autoSaveFolderEnabled) {
        onToggleAutoSaveFolder?.(true);
      }
      const payload = buildCurrentPayload();
      await saveStudioToLocalFolder(handle, payload);
      onMarkWorkspaceSynced?.();
      onToast?.(
        tr(language, {
          ru: `Папка «${handle.name}» подключена и ${LOCAL_WORKSPACE_FILE_NAME} сохранён`,
          en: `Folder "${handle.name}" connected and ${LOCAL_WORKSPACE_FILE_NAME} saved`,
          it: `Cartella "${handle.name}" collegata e ${LOCAL_WORKSPACE_FILE_NAME} salvato`,
          es: `Carpeta "${handle.name}" conectada y ${LOCAL_WORKSPACE_FILE_NAME} guardado`,
          de: `Ordner „${handle.name}“ verbunden und ${LOCAL_WORKSPACE_FILE_NAME} gespeichert`,
        })
      );
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        onToast?.(
          tr(language, {
            ru: 'Не удалось выбрать папку — используйте экспорт JSON',
            en: 'Could not select folder — use JSON export instead',
            it: 'Impossibile selezionare la cartella — usa JSON',
            es: 'No se pudo abrir la carpeta — usa JSON',
            de: 'Ordner konnte nicht gewählt werden — nutze JSON-Export',
          })
        );
      }
    } finally {
      setFolderBusy(false);
    }
  };

  const handleRibbonSaveFolderNow = async () => {
    if (!workingFolderHandle || !buildCurrentPayload) return;
    setFolderBusy(true);
    try {
      const ok = await verifyFolderPermission(workingFolderHandle, true);
      if (!ok) {
        onToast?.(
          tr(language, {
            ru: 'Нет прав записи в папку',
            en: 'Write permission denied for folder',
            it: 'Permesso di scrittura negato',
            es: 'Permiso de escritura denegado',
            de: 'Schreibberechtigung verweigert',
          })
        );
        return;
      }
      await saveStudioToLocalFolder(workingFolderHandle, buildCurrentPayload());
      onMarkWorkspaceSynced?.();
      onToast?.(
        tr(language, {
          ru: `Сохранено в «${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}»`,
          en: `Saved to "${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}"`,
          it: `Salvato in "${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}"`,
          es: `Guardado en "${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}"`,
          de: `Gespeichert in „${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}“`,
        })
      );
    } catch {
      onToast?.(
        tr(language, {
          ru: 'Ошибка записи в рабочую папку',
          en: 'Failed to write to working folder',
          it: 'Errore di scrittura nella cartella',
          es: 'Error al escribir en la carpeta',
          de: 'Fehler beim Schreiben in den Ordner',
        })
      );
    } finally {
      setFolderBusy(false);
    }
  };

  const handleRibbonLoadFolderNow = async () => {
    if (!workingFolderHandle || !onImportRawStudioData) return;
    setFolderBusy(true);
    try {
      const okPerm = await verifyFolderPermission(workingFolderHandle, true);
      if (!okPerm) {
        onToast?.(
          tr(language, {
            ru: 'Нет прав чтения для выбранной папки',
            en: 'Read permission denied for folder',
            it: 'Permesso di lettura negato',
            es: 'Permiso de lectura denegado',
            de: 'Leseberechtigung verweigert',
          })
        );
        return;
      }
      const raw = await loadStudioFromLocalFolder(workingFolderHandle, LOCAL_WORKSPACE_FILE_NAME);
      if (onImportRawStudioData(raw, `${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}`)) {
        onMarkWorkspaceSynced?.();
      }
    } catch {
      onToast?.(
        tr(language, {
          ru: `Файл ${LOCAL_WORKSPACE_FILE_NAME} не найден в папке «${workingFolderHandle.name}»`,
          en: `${LOCAL_WORKSPACE_FILE_NAME} not found in "${workingFolderHandle.name}"`,
          it: `${LOCAL_WORKSPACE_FILE_NAME} non trovato in "${workingFolderHandle.name}"`,
          es: `${LOCAL_WORKSPACE_FILE_NAME} no encontrado en "${workingFolderHandle.name}"`,
          de: `${LOCAL_WORKSPACE_FILE_NAME} nicht in „${workingFolderHandle.name}“ gefunden`,
        })
      );
    } finally {
      setFolderBusy(false);
    }
  };

  const effectiveMacerationCount =
    readyMacerations.length > 0 ? readyMacerations.length : macerationReadyCount;
  const totalNotificationsCount = effectiveMacerationCount + criticalStockItems.length;

  useEffect(() => {
    if (
      !saveMenuOpen &&
      !notificationsOpen &&
      !concMenuOpen &&
      !statusMenuOpen &&
      !concTypeMenuOpen &&
      !bottleMenuOpen &&
      !scaleMenuOpen &&
      !quickAddOpen
    )
      return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (target instanceof Element && target.closest('[data-unified-select-menu="true"]')) {
        return;
      }
      if (saveMenuOpen && saveMenuRef.current && !saveMenuRef.current.contains(target)) {
        setSaveMenuOpen(false);
      }
      if (
        autoSaveMenuOpen &&
        autoSaveMenuRef.current &&
        !autoSaveMenuRef.current.contains(target)
      ) {
        setAutoSaveMenuOpen(false);
      }
      if (
        notificationsOpen &&
        notificationsRef.current &&
        !notificationsRef.current.contains(target)
      ) {
        setNotificationsOpen(false);
      }
      if (concMenuOpen && concMenuRef.current && !concMenuRef.current.contains(target)) {
        setConcMenuOpen(false);
      }
      if (statusMenuOpen && statusMenuRef.current && !statusMenuRef.current.contains(target)) {
        setStatusMenuOpen(false);
      }
      if (concTypeMenuOpen && concTypeMenuRef.current && !concTypeMenuRef.current.contains(target)) {
        setConcTypeMenuOpen(false);
      }
      if (bottleMenuOpen && bottleMenuRef.current && !bottleMenuRef.current.contains(target)) {
        setBottleMenuOpen(false);
      }
      if (scaleMenuOpen && scaleMenuRef.current && !scaleMenuRef.current.contains(target)) {
        setScaleMenuOpen(false);
      }
      if (quickAddOpen && quickAddRef.current && !quickAddRef.current.contains(target)) {
        setQuickAddOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSaveMenuOpen(false);
        setAutoSaveMenuOpen(false);
        setNotificationsOpen(false);
        setConcMenuOpen(false);
        setStatusMenuOpen(false);
        setConcTypeMenuOpen(false);
        setBottleMenuOpen(false);
        setScaleMenuOpen(false);
        setQuickAddOpen(false);
        quickAddInputRef.current?.blur();
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [
    saveMenuOpen,
    autoSaveMenuOpen,
    notificationsOpen,
    concMenuOpen,
    statusMenuOpen,
    concTypeMenuOpen,
    bottleMenuOpen,
    scaleMenuOpen,
    quickAddOpen,
  ]);

  const applyConcentrateWeight = (nextGrams: number) => {
    if (!selectedProject || !onUpdateProject) return;
    const clamped = Math.max(0.1, Math.min(5000, nextGrams));
    if (activeVariant) {
      const prevBase = effectiveConcGrams > 0 ? effectiveConcGrams : defaultConcGrams;
      const ratio = clamped / prevBase;
      const hasAromatic = activeVariant.components.some(
        (c) => c.tier !== 'solvent' && (Number(c.weightGrams) || 0) > 0
      );
      const scaledComponents = hasAromatic
        ? activeVariant.components.map((c) =>
            c.tier === 'solvent'
              ? c
              : { ...c, weightGrams: Number((Math.max(0, c.weightGrams) * ratio).toFixed(3)) }
          )
        : activeVariant.components;
      onUpdateProject({
        ...selectedProject,
        targetConcentrateGrams: Number(clamped.toFixed(2)),
        variants: (selectedProject.variants || []).map((v) =>
          v.id === activeVariant.id ? { ...v, components: scaledComponents } : v
        ),
        updatedAt: todayIsoDate(),
      });
      setConcDraft(String(Number(clamped.toFixed(2))));
      return;
    }
    const scaled = scaleProjectByConcentrateWeight(
      selectedProject,
      clamped,
      defaultConcGrams,
      todayIsoDate()
    );
    onUpdateProject(scaled);
    setConcDraft(String(scaled.targetConcentrateGrams ?? clamped));
  };

  const applyBottleVolume = (nextMl: number) => {
    if (!selectedProject || !onUpdateProject) return;
    const clamped = Math.max(1, Math.min(2000, Math.round(nextMl)));
    onUpdateProject({
      ...selectedProject,
      targetBottleMl: clamped,
      updatedAt: todayIsoDate(),
    });
    setBottleDraft(String(clamped));
  };

  const buildDefaultBottleLabel = (variantLabel: string, grams: number) => {
    const code = selectedProject?.code?.trim() || 'AE';
    const unit = formatUnit('г', language);
    const cleanGrams = Number(grams.toFixed(2));
    return `${code} · ${variantLabel} (${cleanGrams} ${unit})`;
  };

  const openScaleMenu = () => {
    if (!selectedProject || !hasScalableFormula) return;
    const parsed = Number(scaleDraft);
    const validTarget =
      Number.isFinite(parsed) && parsed > 0
        ? parsed
        : activeTotalWeightGrams > 0
          ? Number(activeTotalWeightGrams.toFixed(1))
          : 30;
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setScaleDraft(String(validTarget));
    }

    const initialKey = activeVariant ? activeVariant.id : 'main';
    const baseComps = activeVariant ? activeVariant.components : selectedProject.components;
    const hasSolvent = baseComps.some(
      (c) => c.tier === 'solvent' && (Number(c.weightGrams) || 0) > 0
    );
    const nextVarNum = (selectedProject.variants || []).length + 1;
    const unit = formatUnit('г', language);
    const varDefaultName = tr(language, {
      ru: `Вариант #${nextVarNum} (${Number(validTarget.toFixed(1))} ${unit})`,
      en: `Variant #${nextVarNum} (${Number(validTarget.toFixed(1))} ${unit})`,
      it: `Variante #${nextVarNum} (${Number(validTarget.toFixed(1))} ${unit})`,
      es: `Variante #${nextVarNum} (${Number(validTarget.toFixed(1))} ${unit})`,
      de: `Variante #${nextVarNum} (${Number(validTarget.toFixed(1))} ${unit})`,
    });

    setScaleTargetKey(initialKey);
    setScaleSourceKey(initialKey);
    setScaleNewVariantName(varDefaultName);
    setScaleCreateMaceration(false);
    setScaleMacStage(hasSolvent ? 'perfume' : 'concentrate');
    setScaleMacBottleLabel(
      buildDefaultBottleLabel(
        activeVariant
          ? activeVariant.name
          : tr(language, {
              ru: 'Основная',
              en: 'Main',
              it: 'Principale',
              es: 'Principal',
              de: 'Hauptformel',
            }),
        validTarget
      )
    );
    setScaleMacDays('14');
    setScaleMacNotes('');
    setConcMenuOpen(false);
    setSaveMenuOpen(false);
    setNotificationsOpen(false);
    setScaleMenuOpen(true);
  };

  const resolveScaleSource = () => {
    if (!selectedProject) {
      return { comps: [] as FormulaComponent[], label: '', targetWeight: 0 };
    }
    const key = scaleTargetKey === 'new_variant' ? scaleSourceKey : scaleTargetKey;
    const variantObj =
      key !== 'main' ? (selectedProject.variants || []).find((v) => v.id === key) : undefined;
    const comps = variantObj ? variantObj.components : selectedProject.components;
    const label =
      scaleTargetKey === 'new_variant'
        ? scaleNewVariantName.trim() ||
          tr(language, {
            ru: `Вариант #${(selectedProject.variants || []).length + 1}`,
            en: `Variant #${(selectedProject.variants || []).length + 1}`,
            it: `Variante #${(selectedProject.variants || []).length + 1}`,
            es: `Variante #${(selectedProject.variants || []).length + 1}`,
            de: `Variante #${(selectedProject.variants || []).length + 1}`,
          })
        : variantObj
          ? variantObj.name
          : tr(language, {
              ru: 'Основная формула',
              en: 'Main formula',
              it: 'Formula principale',
              es: 'Fórmula principal',
              de: 'Hauptformel',
            });
    const targetWeight = comps.reduce((sum, c) => sum + (Number(c.weightGrams) || 0), 0);
    return { comps, label, targetWeight };
  };

  const confirmScaleFormula = () => {
    if (!selectedProject || !onUpdateProject) return;
    const target = Number(scaleDraft);
    const { comps: baseComponents, label: targetLabel, targetWeight: sourceWeight } =
      resolveScaleSource();

    if (!Number.isFinite(target) || target <= 0 || sourceWeight <= 0) return;

    const ratio = target / sourceWeight;
    const scaledComponents: FormulaComponent[] = baseComponents.map((c) => ({
      ...c,
      weightGrams: Number((c.weightGrams * ratio).toFixed(3)),
    }));

    const unit = formatUnit('г', language);
    const days = Math.max(1, Math.min(365, Math.round(Number(scaleMacDays) || 14)));
    const resolvedBottleLabel =
      scaleMacBottleLabel.trim() || buildDefaultBottleLabel(targetLabel, target);

    const newBatch: MacerationBatch | null = scaleCreateMaceration
      ? {
          id: generateId('mac'),
          stage: scaleMacStage,
          label: resolvedBottleLabel,
          startDate: todayIsoDate(),
          durationDays: days,
          notes: scaleMacNotes.trim() || undefined,
          acknowledged: false,
        }
      : null;

    const nextMacerations = newBatch
      ? [newBatch, ...(selectedProject.macerations || [])]
      : selectedProject.macerations;

    if (scaleTargetKey === 'new_variant') {
      const nextVarId = generateId('var');
      const newVariant: ProjectFormulaVariant = {
        id: nextVarId,
        name: targetLabel,
        createdAt: todayIsoDate(),
        targetConcentration: selectedProject.targetConcentration,
        targetBottleMl: selectedProject.targetBottleMl,
        components: scaledComponents,
      };
      onUpdateProject({
        ...selectedProject,
        variants: [...(selectedProject.variants || []), newVariant],
        macerations: nextMacerations,
        updatedAt: todayIsoDate(),
      });
      onSelectVariantId?.(nextVarId);
    } else if (scaleTargetKey === 'main') {
      onUpdateProject({
        ...selectedProject,
        components: scaledComponents,
        macerations: nextMacerations,
        updatedAt: todayIsoDate(),
      });
      onSelectVariantId?.(null);
    } else {
      onUpdateProject({
        ...selectedProject,
        variants: (selectedProject.variants || []).map((v) =>
          v.id === scaleTargetKey ? { ...v, components: scaledComponents } : v
        ),
        macerations: nextMacerations,
        updatedAt: todayIsoDate(),
      });
      onSelectVariantId?.(scaleTargetKey);
    }

    setScaleMenuOpen(false);
    if (onToast) {
      const scaleSummary = tr(language, {
        ru: `${targetLabel} масштабирована к ${Number(target.toFixed(2))} ${unit}`,
        en: `${targetLabel} scaled to ${Number(target.toFixed(2))} ${unit}`,
        it: `${targetLabel} scalata a ${Number(target.toFixed(2))} ${unit}`,
        es: `${targetLabel} escalada a ${Number(target.toFixed(2))} ${unit}`,
        de: `${targetLabel} auf ${Number(target.toFixed(2))} ${unit} skaliert`,
      });
      if (newBatch) {
        const macSummary = tr(language, {
          ru: ` · Таймер мацерации: «${newBatch.label}» (${days} дн.)`,
          en: ` · Maceration timer: "${newBatch.label}" (${days}d)`,
          it: ` · Timer macerazione: «${newBatch.label}» (${days}g)`,
          es: ` · Temporizador: «${newBatch.label}» (${days}d)`,
          de: ` · Reife-Timer: „${newBatch.label}“ (${days}T)`,
        });
        onToast(`${scaleSummary}${macSummary}`);
      } else {
        onToast(scaleSummary);
      }
    }
  };

  const updateActiveFormulaComponents = (
    updater: (comps: FormulaComponent[]) => FormulaComponent[]
  ) => {
    if (!selectedProject || !onUpdateProject) return;
    if (activeVariant) {
      onUpdateProject({
        ...selectedProject,
        variants: (selectedProject.variants || []).map((v) =>
          v.id === activeVariant.id ? { ...v, components: updater(v.components) } : v
        ),
        updatedAt: todayIsoDate(),
      });
      return;
    }
    onUpdateProject({
      ...selectedProject,
      components: updater(selectedProject.components),
      updatedAt: todayIsoDate(),
    });
  };

  const quickAddMatches = useMemo(() => {
    if (!quickAddOpen) {
      return { ingMatches: [] as Ingredient[], libMatches: [] as LibraryIngredient[], fwMatches: [] as typeof FRATERWORKS_REFERENCE_MATERIALS };
    }
    const q = quickAddQuery.trim().toLowerCase();
    const studioNames = new Set(ingredients.map((i) => i.name.trim().toLowerCase()));
    const ingMatches = (
      q
        ? ingredients.filter(
            (ing) =>
              ing.name.toLowerCase().includes(q) ||
              (ing.bottleLabel || '').toLowerCase().includes(q) ||
              (ing.inciOrCas || '').toLowerCase().includes(q) ||
              (ing.olfactoryNotes || '').toLowerCase().includes(q)
          )
        : ingredients.filter((ing) => ing.status === 'in_stock')
    ).slice(0, q ? 12 : 8);

    const libMatches = q
      ? library
          .filter(
            (l) =>
              !studioNames.has(l.name.trim().toLowerCase()) &&
              (l.name.toLowerCase().includes(q) ||
                (l.inciOrCas || '').toLowerCase().includes(q) ||
                l.scentDescription.toLowerCase().includes(q))
          )
          .slice(0, 12)
      : library.filter((l) => !studioNames.has(l.name.trim().toLowerCase())).slice(0, 5);

    const fwMatches = q
      ? FRATERWORKS_REFERENCE_MATERIALS.filter(
          (fw) =>
            fw.name.toLowerCase().includes(q) ||
            (fw.inciOrCas || '').toLowerCase().includes(q) ||
            fw.synonyms.some((s) => s.toLowerCase().includes(q)) ||
            fw.scentBreakdown.some((b) => b.facet.toLowerCase().includes(q))
        ).slice(0, 8)
      : [];

    return { ingMatches, libMatches, fwMatches };
  }, [quickAddOpen, quickAddQuery, ingredients, library]);

  const parsedQuickAddPct = Math.max(0.01, Math.min(100, Number(quickAddPct) || 5));
  const quickAddComputedGrams = Number(((effectiveConcGrams * parsedQuickAddPct) / 100).toFixed(2));

  const submitQuickAddFromIngredient = (ing: Ingredient) => {
    if (!onAddComponentToFormula) return;
    const unitCost = ing.quantityGrams > 0 ? ing.priceTotal / ing.quantityGrams : 0;
    onAddComponentToFormula({
      id: generateId('fc'),
      ingredientId: ing.id,
      name: ing.name,
      tier: ing.tier,
      family: ing.family,
      dilutionPercent: Math.min(100, Math.max(0.01, ing.dilutionPercent || 100)),
      weightGrams: Math.max(0.01, quickAddComputedGrams),
      costPerGram: Number(unitCost.toFixed(2)),
      odorImpact: ing.odorImpact,
      substantivityHours: ing.substantivityHours,
      scentBreakdown: ing.scentBreakdown,
      note: ing.olfactoryNotes ? ing.olfactoryNotes.slice(0, 70) : undefined,
    });
    setQuickAddQuery('');
    setQuickAddOpen(false);
  };

  const submitQuickAddFromLibrary = (libItem: LibraryIngredient) => {
    if (!onAddComponentToFormula) return;
    onAddComponentToFormula({
      id: generateId('fc'),
      name: libItem.name,
      tier: libItem.tier,
      family: libItem.family,
      dilutionPercent: 100,
      weightGrams: Math.max(0.01, quickAddComputedGrams),
      costPerGram: 0,
      odorImpact: libItem.odorImpact,
      substantivityHours: libItem.substantivityHours,
      scentBreakdown: libItem.scentBreakdown,
      note: libItem.scentDescription ? libItem.scentDescription.slice(0, 70) : undefined,
    });
    setQuickAddQuery('');
    setQuickAddOpen(false);
  };

  const submitQuickAddFromFraterworks = (fw: (typeof FRATERWORKS_REFERENCE_MATERIALS)[number]) => {
    if (!onAddComponentToFormula) return;
    onAddComponentToFormula({
      id: generateId('fc'),
      name: fw.name,
      tier: fw.tier,
      family: fw.family,
      dilutionPercent: 100,
      weightGrams: Math.max(0.01, quickAddComputedGrams),
      costPerGram: 0,
      odorImpact: fw.odorImpact,
      substantivityHours: fw.substantivityHours,
      scentBreakdown: fw.scentBreakdown,
      note: fw.scentBreakdown.map((b) => `${b.facet} ${b.percent}%`).join(', '),
    });
    setQuickAddQuery('');
    setQuickAddOpen(false);
  };

  const submitQuickAddCustom = () => {
    const clean = quickAddQuery.trim();
    if (!clean || !onAddComponentToFormula) return;
    onAddComponentToFormula({
      id: generateId('fc'),
      name: clean,
      tier: quickAddCustomTier,
      family: quickAddCustomTier === 'solvent' ? 'aquatic' : 'woody',
      dilutionPercent: 100,
      weightGrams: Math.max(0.01, quickAddComputedGrams),
      costPerGram: 0,
    });
    setQuickAddQuery('');
    setQuickAddOpen(false);
  };

  const tabBtnClass = (isActive: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-t-md border-t-2 border-x transition-colors whitespace-nowrap shrink-0 ${
      isActive
        ? 'border-t-[var(--theme-accent)] border-x-[#D2D0CE] bg-white text-[var(--theme-accent)] font-semibold -mb-px pb-[7px] relative z-10'
        : 'border-transparent text-[#4B4D48] font-medium hover:bg-white/75 hover:text-[#181917]'
    }`;

  const level3BtnClass =
    'w-[96px] h-[48px] flex flex-col items-center justify-center rounded px-1.5 py-1 text-[11px] leading-tight transition-colors shrink-0';

  const iconOnlyBtnClass =
    'group relative w-[40px] h-[40px] flex items-center justify-center rounded border border-transparent transition-colors shrink-0';

  const studioTitle = appSettings.studioName?.trim() || t.brand;

  const docTitle =
    activeSection === 'projects' && selectedProject
      ? `${selectedProject.code} · ${selectedProject.title || t.untitled} — ${studioTitle}`
      : activeSection === 'ingredients'
        ? `${t.ingredientsTitle} — ${studioTitle}`
        : activeSection === 'budget'
          ? `${t.budgetTitle} — ${studioTitle}`
          : activeSection === 'statistics'
            ? `${t.statisticsTitle} — ${studioTitle}`
            : activeSection === 'sales'
              ? `${t.salesTitle} — ${studioTitle}`
              : activeSection === 'dilution'
                ? `${t.dilutionTitle} — ${studioTitle}`
                : `${t.homeProjectsTitle} — ${studioTitle}`;

  const activeRibbonTab =
    ribbonMode === 'view'
      ? 'view'
      : ribbonMode === 'studio'
        ? 'studio'
        : activeSection === 'budget'
        ? 'budget'
        : activeSection === 'statistics'
          ? 'statistics'
          : activeSection === 'sales'
            ? 'sales'
            : activeSection === 'dilution' ||
                (activeSection === 'projects' && selectedProject && activeProjectTab === 'dilution')
              ? 'dilution'
              : selectedProject && activeProjectTab === 'ingredients'
                ? 'ingredients'
                : selectedProject && activeProjectTab === 'compounding'
                  ? 'compounding'
                  : selectedProject && activeProjectTab === 'olfactory'
                  ? 'olfactory'
                  : selectedProject && activeProjectTab === 'journal'
                    ? 'journal'
                    : selectedProject && activeProjectTab === 'maceration'
                      ? 'maceration'
                      : selectedProject && activeProjectTab === 'cost'
                        ? 'cost'
                        : selectedProject && activeProjectTab === 'management'
                          ? 'management'
                          : 'home';

  return (
    <header className="print:hidden relative z-30 shrink-0 select-none bg-[#F3F2F1] border-b border-[#D2D0CE]">
      {/* Word Top Title Bar */}
      <div className="flex min-h-10 items-center justify-between gap-2 sm:gap-4 bg-[var(--theme-accent)] px-3 py-1.5 text-white transition-colors">
        {/* Top File & Quick Access Controls: File, Undo, Redo */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenFileHome || onOpenFileBackstage}
            className="inline-flex items-center gap-1.5 rounded bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/30 whitespace-nowrap"
          >
            <span>{t.fileTab}</span>
          </button>

          <span className="mx-0.5 hidden sm:inline-block h-4 w-px bg-white/25" aria-hidden="true" />

          <button
            type="button"
            onClick={onCreateProject}
            className="inline-flex items-center gap-1.5 rounded bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/30 whitespace-nowrap"
            title={t.newProject}
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.newProject}</span>
          </button>

          <span className="mx-0.5 hidden sm:inline-block h-4 w-px bg-white/25" aria-hidden="true" />

          {/* Undo */}
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="inline-flex items-center justify-center rounded p-1.5 text-white transition-colors hover:bg-white/15 disabled:opacity-40 disabled:hover:bg-transparent"
            title={`${t.undo} (Ctrl+Z)${undoCount > 0 ? ` · ${undoCount}` : ''}`}
            aria-label={t.undo}
          >
            <Undo2 className="h-4 w-4" />
          </button>

          {/* Redo */}
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="inline-flex items-center justify-center rounded p-1.5 text-white transition-colors hover:bg-white/15 disabled:opacity-40 disabled:hover:bg-transparent"
            title={`${t.redo} (Ctrl+Y)${redoCount > 0 ? ` · ${redoCount}` : ''}`}
            aria-label={t.redo}
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <span className="mx-0.5 hidden sm:inline-block h-4 w-px bg-white/25" aria-hidden="true" />

          {/* Live AutoSave Indicator (Browser Cache + PC Folder) */}
          {(() => {
            const formatClockTime = (iso: string | null): string | null => {
              if (!iso) return null;
              const d = new Date(iso);
              if (Number.isNaN(d.getTime())) return null;
              return d.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });
            };
            const cacheTime = formatClockTime(lastCacheSavedAt);
            const pcTime = formatClockTime(lastFolderSyncAt);
            const isPcActive = Boolean(workingFolderHandle && autoSaveFolderEnabled);
            const hasAnyError =
              cacheSaveStatus === 'error' || (isPcActive && pcFolderSaveStatus === 'error');
            const isSavingNow =
              cacheSaveStatus === 'saving' || (isPcActive && pcFolderSaveStatus === 'saving');

            return (
              <div className="relative" ref={autoSaveMenuRef}>
                <button
                  type="button"
                  onClick={() => setAutoSaveMenuOpen((v) => !v)}
                  aria-expanded={autoSaveMenuOpen}
                  title={tr(language, {
                    ru: 'Статус автосохранения: кеш браузера и папка на ПК',
                    en: 'AutoSave status: browser cache & PC folder',
                    it: 'Stato salvataggio automatico: cache browser e cartella PC',
                    es: 'Estado de autoguardado: caché del navegador y carpeta en PC',
                    de: 'Auto-Speichern: Browser-Cache & PC-Ordner',
                  })}
                  className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    hasAnyError
                      ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {/* Cache status segment */}
                  <span className="inline-flex items-center gap-1">
                    {cacheSaveStatus === 'saving' ? (
                      <RefreshCw className="h-3 w-3 animate-spin shrink-0" />
                    ) : cacheSaveStatus === 'error' ? (
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                    ) : (
                      <Database className="h-3 w-3 shrink-0 opacity-90" />
                    )}
                    <span className="hidden md:inline">
                      {cacheSaveStatus === 'saving'
                        ? tr(language, {
                            ru: 'Кеш…',
                            en: 'Cache…',
                            it: 'Cache…',
                            es: 'Caché…',
                            de: 'Cache…',
                          })
                        : cacheSaveStatus === 'error'
                          ? tr(language, {
                              ru: 'Кеш!',
                              en: 'Cache!',
                              it: 'Cache!',
                              es: 'Caché!',
                              de: 'Cache!',
                            })
                          : tr(language, {
                              ru: 'Кеш',
                              en: 'Cache',
                              it: 'Cache',
                              es: 'Caché',
                              de: 'Cache',
                            })}
                    </span>
                    {cacheSaveStatus === 'saved' && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[#86EFAC] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </span>

                  <span className="text-white/40 hidden sm:inline" aria-hidden="true">
                    ·
                  </span>

                  {/* PC folder status segment */}
                  <span
                    className={`hidden sm:inline-flex items-center gap-1 ${
                      isPcActive ? 'text-white' : 'text-white/65'
                    }`}
                  >
                    {isPcActive && pcFolderSaveStatus === 'saving' ? (
                      <RefreshCw className="h-3 w-3 animate-spin shrink-0" />
                    ) : isPcActive && pcFolderSaveStatus === 'error' ? (
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                    ) : (
                      <HardDrive className="h-3 w-3 shrink-0" />
                    )}
                    <span className="hidden md:inline">
                      {isPcActive
                        ? pcFolderSaveStatus === 'saving'
                          ? tr(language, {
                              ru: 'ПК…',
                              en: 'PC…',
                              it: 'PC…',
                              es: 'PC…',
                              de: 'PC…',
                            })
                          : tr(language, {
                              ru: 'ПК',
                              en: 'PC',
                              it: 'PC',
                              es: 'PC',
                              de: 'PC',
                            })
                        : tr(language, {
                            ru: 'ПК: выкл',
                            en: 'PC: off',
                            it: 'PC: off',
                            es: 'PC: off',
                            de: 'PC: aus',
                          })}
                    </span>
                    {isPcActive && pcFolderSaveStatus === 'saved' && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[#86EFAC] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </span>

                  {!isSavingNow && <ChevronDown className="h-3 w-3 opacity-75 shrink-0" />}
                </button>

                {autoSaveMenuOpen && (
                  <div
                    data-capture-ignore="true"
                    className="absolute left-0 top-full z-50 mt-1.5 w-80 sm:w-[344px] rounded-xl border border-[#D2D0CE] bg-white shadow-xl text-[#252423] overflow-hidden"
                  >
                    <div className="flex items-center justify-between border-b border-[#EDEBE9] bg-[#FAF9F8] px-3.5 py-2.5">
                      <span className="text-xs font-semibold text-[#181917]">
                        {tr(language, {
                          ru: 'Автосохранение проекта',
                          en: 'Project AutoSave',
                          it: 'Salvataggio Automatico',
                          es: 'Autoguardado del Proyecto',
                          de: 'Projekt Auto-Speichern',
                        })}
                      </span>
                      <span className="font-mono text-[10px] text-[#605E5C] tabular-nums">
                        {cacheStorageBackend === 'indexeddb' ? 'IndexedDB' : 'localStorage'}
                      </span>
                    </div>

                    <div className="divide-y divide-[#EDEBE9]">
                      {/* Section 1: Browser Cache (IndexedDB) */}
                      <div className="p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Database className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                            <span className="text-xs font-semibold text-[#181917] truncate">
                              {tr(language, {
                                ru: 'Кеш браузера',
                                en: 'Browser Cache',
                                it: 'Cache del Browser',
                                es: 'Caché del Navegador',
                                de: 'Browser-Cache',
                              })}
                            </span>
                          </div>
                          {cacheSaveStatus === 'saving' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--theme-accent)] shrink-0">
                              <RefreshCw className="h-3 w-3 animate-spin" />
                              <span>
                                {tr(language, {
                                  ru: 'Сохранение…',
                                  en: 'Saving…',
                                  it: 'Salvataggio…',
                                  es: 'Guardando…',
                                  de: 'Speichern…',
                                })}
                              </span>
                            </span>
                          ) : cacheSaveStatus === 'error' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B91C1C] shrink-0">
                              <AlertTriangle className="h-3 w-3" />
                              <span>
                                {tr(language, {
                                  ru: 'Ошибка',
                                  en: 'Error',
                                  it: 'Errore',
                                  es: 'Error',
                                  de: 'Fehler',
                                })}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#15803D] shrink-0 font-mono tabular-nums">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>
                                {cacheTime
                                  ? `${tr(language, {
                                      ru: 'В',
                                      en: 'At',
                                      it: 'Alle',
                                      es: 'A las',
                                      de: 'Um',
                                    })} ${cacheTime}`
                                  : tr(language, {
                                      ru: 'Сохранено',
                                      en: 'Saved',
                                      it: 'Salvato',
                                      es: 'Guardado',
                                      de: 'Gespeichert',
                                    })}
                              </span>
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#605E5C] leading-snug">
                          {tr(language, {
                            ru: 'Изменения формул, ингредиентов и записей сохраняются автоматически.',
                            en: 'Formulas, inventory, and notes save automatically on every edit.',
                            it: 'Formule, scorte e note vengono salvate automaticamente.',
                            es: 'Fórmulas, inventario y notas se guardan automáticamente.',
                            de: 'Formeln, Bestand und Notizen werden automatisch gespeichert.',
                          })}
                        </p>
                        {cacheSaveStatus === 'error' && onRetryCacheSave && (
                          <button
                            type="button"
                            onClick={() => onRetryCacheSave()}
                            className="mt-1 inline-flex items-center gap-1 rounded border border-[#DC2626]/40 bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>
                              {tr(language, {
                                ru: 'Повторить сохранение',
                                en: 'Retry save',
                                it: 'Riprova salvataggio',
                                es: 'Reintentar guardado',
                                de: 'Erneut speichern',
                              })}
                            </span>
                          </button>
                        )}
                      </div>

                      {/* Section 2: PC Local Folder AutoSave */}
                      <div className="p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <HardDrive className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                            <span className="text-xs font-semibold text-[#181917] truncate">
                              {tr(language, {
                                ru: 'Автосохранение на ПК',
                                en: 'PC Folder AutoSave',
                                it: 'Salvataggio su PC',
                                es: 'Autoguardado en PC',
                                de: 'PC-Ordner Auto-Speichern',
                              })}
                            </span>
                          </div>

                          {workingFolderHandle && onToggleAutoSaveFolder && (
                            <button
                              type="button"
                              role="switch"
                              aria-checked={autoSaveFolderEnabled}
                              onClick={() => onToggleAutoSaveFolder(!autoSaveFolderEnabled)}
                              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                                autoSaveFolderEnabled ? 'bg-[var(--theme-accent)]' : 'bg-[#D2D0CE]'
                              }`}
                              title={tr(language, {
                                ru: 'Включить или отключить автосохранение в папку на ПК',
                                en: 'Toggle PC folder auto-save',
                                it: 'Attiva/disattiva salvataggio su PC',
                                es: 'Activar/desactivar autoguardado en PC',
                                de: 'PC-Auto-Speichern umschalten',
                              })}
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                                  autoSaveFolderEnabled ? 'translate-x-4.5' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          )}
                        </div>

                        {workingFolderHandle ? (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 rounded-md border border-[#EAEAE6] bg-[#FAF9F8] px-2.5 py-1.5 text-[11px]">
                              <span className="font-mono font-medium text-[#181917] truncate">
                                {workingFolderHandle.name}/{LOCAL_WORKSPACE_FILE_NAME}
                              </span>
                              <span className="shrink-0 font-mono text-[10px] tabular-nums">
                                {!autoSaveFolderEnabled ? (
                                  <span className="text-[#605E5C]">
                                    {tr(language, {
                                      ru: 'Пауза',
                                      en: 'Paused',
                                      it: 'In pausa',
                                      es: 'Pausado',
                                      de: 'Pausiert',
                                    })}
                                  </span>
                                ) : pcFolderSaveStatus === 'saving' ? (
                                  <span className="text-[var(--theme-accent)]">
                                    {tr(language, {
                                      ru: 'Запись…',
                                      en: 'Writing…',
                                      it: 'Scrittura…',
                                      es: 'Escribiendo…',
                                      de: 'Schreiben…',
                                    })}
                                  </span>
                                ) : pcFolderSaveStatus === 'error' ? (
                                  <span className="font-semibold text-[#B91C1C]">
                                    {tr(language, {
                                      ru: 'Ошибка',
                                      en: 'Error',
                                      it: 'Errore',
                                      es: 'Error',
                                      de: 'Fehler',
                                    })}
                                  </span>
                                ) : (
                                  <span className="text-[#15803D]">
                                    {pcTime ||
                                      tr(language, {
                                        ru: 'Активно',
                                        en: 'Active',
                                        it: 'Attivo',
                                        es: 'Activo',
                                        de: 'Aktiv',
                                      })}
                                  </span>
                                )}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={folderBusy}
                                onClick={() => void handleRibbonSaveFolderNow()}
                                className="inline-flex items-center gap-1 rounded-md bg-[var(--theme-accent)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-50"
                              >
                                <FolderSync className="h-3 w-3" />
                                <span>
                                  {tr(language, {
                                    ru: 'Сохранить сейчас',
                                    en: 'Save now',
                                    it: 'Salva ora',
                                    es: 'Guardar ahora',
                                    de: 'Jetzt speichern',
                                  })}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={folderBusy}
                                onClick={() => void handleRibbonChooseFolder()}
                                className="inline-flex items-center gap-1 rounded-md border border-[#D2D0CE] bg-white px-2.5 py-1 text-[11px] font-medium text-[#181917] hover:bg-[#F3F2F1] disabled:opacity-50"
                              >
                                <FolderOpen className="h-3 w-3 text-[#605E5C]" />
                                <span>
                                  {tr(language, {
                                    ru: 'Сменить папку',
                                    en: 'Change folder',
                                    it: 'Cambia cartella',
                                    es: 'Cambiar carpeta',
                                    de: 'Ordner wechseln',
                                  })}
                                </span>
                              </button>
                            </div>
                          </div>
                        ) : fsFolderSupported ? (
                          <div className="space-y-2">
                            <p className="text-[11px] text-[#605E5C] leading-snug">
                              {tr(language, {
                                ru: 'Подключите папку на диске (или папку Яндекс.Диск / OneDrive / iCloud), чтобы проект автоматически сохранялся на ПК.',
                                en: 'Connect a local folder on your PC to automatically save every project change to disk.',
                                it: 'Collega una cartella sul PC per salvare automaticamente ogni modifica su disco.',
                                es: 'Conecta una carpeta local en tu PC para guardar automáticamente cada cambio en disco.',
                                de: 'Verbinden Sie einen lokalen PC-Ordner, um Änderungen automatisch auf der Festplatte zu speichern.',
                              })}
                            </p>
                            <button
                              type="button"
                              disabled={folderBusy}
                              onClick={() => void handleRibbonChooseFolder()}
                              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--theme-accent)] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-50"
                            >
                              <FolderOpen className="h-3.5 w-3.5" />
                              <span>
                                {tr(language, {
                                  ru: 'Выбрать папку на ПК',
                                  en: 'Select folder on PC',
                                  it: 'Seleziona cartella su PC',
                                  es: 'Elegir carpeta en PC',
                                  de: 'Ordner auf PC wählen',
                                })}
                              </span>
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <p className="text-[11px] text-[#605E5C] leading-snug">
                              {tr(language, {
                                ru: 'Прямая запись в папку ПК доступна в Chrome, Edge и Opera. В этом браузере используйте скачивание JSON-копии.',
                                en: 'Direct PC folder sync is supported in Chrome, Edge, and Opera. Download a JSON copy below.',
                                it: 'La sincronizzazione diretta su PC è supportata in Chrome, Edge e Opera.',
                                es: 'La sincronización directa en PC es compatible con Chrome, Edge y Opera.',
                                de: 'Direkte PC-Ordnersynchronisierung wird in Chrome, Edge und Opera unterstützt.',
                              })}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#EDEBE9] bg-[#FAF9F8] px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAutoSaveMenuOpen(false);
                          onExportStudioBackup();
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#323130] hover:text-[var(--theme-accent)]"
                      >
                        <Download className="h-3 w-3" />
                        <span>
                          {tr(language, {
                            ru: 'Скачать бэкап (.json)',
                            en: 'Download backup (.json)',
                            it: 'Scarica backup (.json)',
                            es: 'Descargar copia (.json)',
                            de: 'Backup laden (.json)',
                          })}
                        </span>
                      </button>
                      {onOpenBackstageTab && (
                        <button
                          type="button"
                          onClick={() => {
                            setAutoSaveMenuOpen(false);
                            onOpenBackstageTab('backup');
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--theme-accent)] hover:underline"
                        >
                          <span>
                            {tr(language, {
                              ru: 'Хранилище',
                              en: 'Storage',
                              it: 'Archivio',
                              es: 'Almacenamiento',
                              de: 'Speicher',
                            })}
                          </span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {onOpenScenars && (
            <>
              <span className="mx-0.5 hidden sm:inline-block h-4 w-px bg-white/25" aria-hidden="true" />
              <div
                className="inline-flex items-center rounded bg-white/15 p-0.5 shrink-0"
                role="group"
                aria-label={tr(language, {
                  ru: 'Переключение рабочей среды',
                  en: 'Switch workspace',
                  it: 'Cambia ambiente',
                  es: 'Cambiar espacio',
                  de: 'Arbeitsbereich wechseln',
                })}
              >
                <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[var(--theme-accent)] shadow-xs whitespace-nowrap shrink-0">
                  <FlaskConical className="h-3 w-3 shrink-0" />
                  <span className="hidden md:inline max-w-[130px] truncate">
                    {tr(language, {
                      ru: `Мастерская в ${studioTitle}`,
                      en: `Workshop at ${studioTitle}`,
                      it: `Laboratorio di ${studioTitle}`,
                      es: `Taller en ${studioTitle}`,
                      de: `Werkstatt in ${studioTitle}`,
                    })}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onOpenScenars}
                  title={tr(language, {
                    ru: 'Переключиться в Сценариум',
                    en: 'Switch to Scenarium',
                    it: 'Passa a Scenarium',
                    es: 'Cambiar a Scenarium',
                    de: 'Zu Scenarium wechseln',
                  })}
                  className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-white/90 hover:text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
                >
                  <Feather className="h-3 w-3 shrink-0" />
                  <span>Сценариум</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Centered Document Title */}
        <div className="min-w-0 flex-1 text-center">
          <span className="hidden lg:block truncate text-xs font-medium text-white/95">{docTitle}</span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {toastMessage && (
            <span className="hidden xl:inline rounded bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white whitespace-nowrap">
              {toastMessage}
            </span>
          )}
          <button
            type="button"
            onClick={onOpenQuickSearch}
            className="inline-flex items-center gap-1.5 rounded bg-white/15 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
            title={`${t.quickSearchIngredients} (Ctrl+K)`}
            aria-label={`${t.quickSearchIngredients} (Ctrl+K)`}
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">{t.quickSearchIngredients}</span>
            <kbd className="hidden sm:inline rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] text-white/95">
              Ctrl+K
            </kbd>
          </button>

          {/* Notifications Popover (Maceration) */}
          <div className="relative" ref={notificationsRef}>
            <button
              type="button"
              onClick={() => setNotificationsOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                totalNotificationsCount > 0
                  ? 'bg-white/25 text-white hover:bg-white/35'
                  : 'bg-white/10 text-white/90 hover:bg-white/20'
              }`}
              aria-expanded={notificationsOpen}
              aria-label={tr(appSettings.language, {
                ru: 'Уведомления',
                en: 'Notifications',
                it: 'Notifiche',
                es: 'Notificaciones',
                de: 'Benachrichtigungen',
              })}
              title={tr(appSettings.language, {
                ru: 'Уведомления: мацерация партий',
                en: 'Notifications: batch maceration',
                it: 'Notifiche: macerazione lotti',
                es: 'Notificaciones: maceración de lotes',
                de: 'Benachrichtigungen: Chargen-Reifung',
              })}
            >
              <BellRing className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden lg:inline">
                {tr(appSettings.language, {
                  ru: 'Уведомления',
                  en: 'Notifications',
                  it: 'Notifiche',
                  es: 'Notificaciones',
                  de: 'Hinweise',
                })}
              </span>
              {totalNotificationsCount > 0 && (
                <span className="rounded bg-white/25 px-1.5 py-0.2 font-mono text-[10px] font-semibold tabular-nums">
                  {totalNotificationsCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div
                data-capture-ignore="true"
                className="absolute right-0 top-full z-50 mt-1.5 w-80 sm:w-96 rounded-xl border border-[#D2D0CE] bg-white shadow-xl text-[#252423] overflow-hidden"
              >
                <div className="flex items-center justify-between border-b border-[#EDEBE9] bg-[#FAF9F8] px-4 py-2.5">
                  <span className="text-xs font-semibold text-[#181917]">
                    {tr(appSettings.language, {
                      ru: 'Уведомления мастерской',
                      en: 'Studio Notifications',
                      it: 'Notifiche dello Studio',
                      es: 'Notificaciones del Taller',
                      de: 'Atelier-Benachrichtigungen',
                    })}
                  </span>
                  {onOpenFileHome && (
                    <button
                      type="button"
                      onClick={() => {
                        setNotificationsOpen(false);
                        onOpenFileHome();
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--theme-accent)] hover:underline"
                    >
                      <span>
                        {tr(appSettings.language, {
                          ru: 'На Главную',
                          en: 'Open Home',
                          it: 'Apri Home',
                          es: 'Ir a Inicio',
                          de: 'Zur Startseite',
                        })}
                      </span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>

                <div className="max-h-[70vh] overflow-y-auto divide-y divide-[#EDEBE9]">
                  {totalNotificationsCount === 0 ? (
                    <div className="flex items-center gap-2.5 px-4 py-5 text-xs text-[#605E5C]">
                      <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" />
                      <span>
                        {tr(appSettings.language, {
                          ru: 'Новых уведомлений нет — все запасы в норме и мацерации под контролем.',
                          en: 'No active alerts — stock levels and macerations are on track.',
                          it: 'Nessun avviso attivo — scorte e macerazioni sono nella norma.',
                          es: 'Sin avisos activos — el stock y las maceraciones están al día.',
                          de: 'Keine Hinweise — Bestände und Reifungen sind im grünen Bereich.',
                        })}
                      </span>
                    </div>
                  ) : (
                    <>
                      {criticalStockItems.length > 0 && (
                        <div className="p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#B45309]">
                              <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                {tr(appSettings.language, {
                                  ru: `Заканчиваются ингредиенты (${criticalStockItems.length})`,
                                  en: `Ingredients running low (${criticalStockItems.length})`,
                                  it: `Ingredienti in esaurimento (${criticalStockItems.length})`,
                                  es: `Ingredientes agotándose (${criticalStockItems.length})`,
                                  de: `Rohstoffe werden knapp (${criticalStockItems.length})`,
                                })}
                              </span>
                            </span>
                            {onOpenCriticalStock && (
                              <button
                                type="button"
                                onClick={() => {
                                  setNotificationsOpen(false);
                                  onOpenCriticalStock();
                                }}
                                className="text-[11px] font-medium text-[var(--theme-accent)] hover:underline"
                              >
                                {tr(appSettings.language, {
                                  ru: 'Фильтр в базе →',
                                  en: 'Filter in catalog →',
                                  it: 'Filtra nel catalogo →',
                                  es: 'Filtrar en catálogo →',
                                  de: 'Im Katalog filtern →',
                                })}
                              </button>
                            )}
                          </div>

                          <div className="space-y-1">
                            {criticalStockItems.slice(0, 6).map((ing) => {
                              const stockVal = getIngredientStockGrams(ing) ?? 0;
                              return (
                                <button
                                  key={ing.id}
                                  type="button"
                                  onClick={() => {
                                    setNotificationsOpen(false);
                                    onOpenCriticalStock?.(ing);
                                  }}
                                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#FDE68A] dark:border-[#D97706]/40 bg-[#FFFBEB] px-2.5 py-1.5 text-left text-xs hover:bg-[#FEF3C7] transition-colors"
                                >
                                  <span className="truncate font-medium text-[#181917]">
                                    {ing.name}
                                  </span>
                                  <span className="font-mono text-[11px] font-semibold text-[#B45309] tabular-nums shrink-0">
                                    {stockVal} {formatUnit(ing.unit, appSettings.language)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {readyMacerations.length > 0 && (
                        <div className="p-3 space-y-2">
                          <div className="text-[11px] font-semibold text-[#15803D]">
                            {tr(appSettings.language, {
                              ru: `Мацерация завершена (${readyMacerations.length})`,
                              en: `Maceration ready (${readyMacerations.length})`,
                              it: `Macerazione pronta (${readyMacerations.length})`,
                              es: `Maceración lista (${readyMacerations.length})`,
                              de: `Reifung abgeschlossen (${readyMacerations.length})`,
                            })}
                          </div>
                          <div className="space-y-1.5">
                            {readyMacerations.map(({ project: proj, batch }) => (
                              <div
                                key={`${proj.id}-${batch.id}`}
                                className="rounded-lg border border-[#A7F3D0] dark:border-[#107C41]/50 bg-[#ECFDF5] p-2.5 space-y-1.5"
                              >
                                <div className="text-xs font-medium text-[#181917] truncate">
                                  <span className="font-mono font-semibold text-[var(--theme-accent)] mr-1">
                                    {proj.code}
                                  </span>
                                  <span>{proj.title}</span>
                                  <span className="text-[#605E5C]"> — {batch.label}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {onOpenProject && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setNotificationsOpen(false);
                                          onOpenProject(proj.id, 'maceration');
                                        }}
                                        className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-[11px] font-medium text-[#181917] hover:bg-[#F3F2F1]"
                                      >
                                        <Clock className="h-3 w-3 text-[var(--theme-accent)]" />
                                        <span>
                                          {tr(appSettings.language, {
                                            ru: 'Мацерация',
                                            en: 'Maceration',
                                            it: 'Macerazione',
                                            es: 'Maceración',
                                            de: 'Mazeration',
                                          })}
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setNotificationsOpen(false);
                                          onOpenProject(proj.id, 'journal');
                                        }}
                                        className="inline-flex items-center gap-1 rounded bg-[var(--theme-accent)] px-2 py-1 text-[11px] font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                                      >
                                        <NotebookPen className="h-3 w-3" />
                                        <span>
                                          {tr(appSettings.language, {
                                            ru: 'Проба',
                                            en: 'Trial',
                                            it: 'Prova',
                                            es: 'Prueba',
                                            de: 'Probe',
                                          })}
                                        </span>
                                      </button>
                                    </>
                                  )}
                                  {onAcknowledgeMaceration && (
                                    <button
                                      type="button"
                                      onClick={() => onAcknowledgeMaceration(proj.id, batch.id)}
                                      className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-[11px] font-medium text-[#181917] hover:bg-[#F3F2F1]"
                                    >
                                      <Check className="h-3 w-3 text-[#15803D]" />
                                      <span>
                                        {tr(appSettings.language, {
                                          ru: 'Проверено',
                                          en: 'Checked',
                                          it: 'Verificato',
                                          es: 'Revisado',
                                          de: 'Geprüft',
                                        })}
                                      </span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleColorMode}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-white/95 transition-colors hover:bg-white/15"
            title={t.toggleColorMode}
            aria-label={t.toggleColorMode}
          >
            {appSettings.colorMode === 'dark' ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
            <span className="hidden xl:inline">
              {appSettings.colorMode === 'dark' ? t.lightMode : t.darkMode}
            </span>
          </button>
        </div>
      </div>

      {/* Ribbon Tab Strip (Level 2 — Unified Word Ribbon Tabs) */}
      <div className="flex items-end gap-0.5 bg-[#F3F2F1] px-3 pt-1.5 border-b border-[#E1DFDD] overflow-x-auto overflow-y-hidden no-scrollbar">
        <button
          type="button"
          onClick={() => {
            setRibbonMode('context');
            onSelectSection('projects');
          }}
          className={tabBtnClass(ribbonMode === 'context' && activeSection === 'projects' && !selectedProject)}
        >
          <Home className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>{t.ribbonHome}</span>
        </button>

        {selectedProject && (
          <>
            <span className="mx-1 mb-1.5 h-4 w-px bg-[#D2D0CE] shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={() => {
                setRibbonMode('context');
                onSelectProjectTab('formula');
              }}
              className={tabBtnClass(ribbonMode === 'context' && activeProjectTab === 'formula')}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 opacity-80" />
              <span>
                {tr(appSettings.language, {
                  ru: 'Главное',
                  en: 'Home',
                  it: 'Principale',
                  es: 'Principal',
                  de: 'Start',
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRibbonMode('context');
                onSelectProjectTab('ingredients');
              }}
              className={tabBtnClass(ribbonMode === 'context' && activeProjectTab === 'ingredients')}
            >
              <FlaskConical className="h-3.5 w-3.5 shrink-0 opacity-80" />
              <span>
                {tr(appSettings.language, {
                  ru: 'Ингредиенты',
                  en: 'Ingredients',
                  it: 'Ingredienti',
                  es: 'Ingredientes',
                  de: 'Rohstoffe',
                })}
              </span>
              <span className="font-mono text-[10.5px] tabular-nums opacity-65">
                {selectedProject.components.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRibbonMode('context');
                onSelectProjectTab('compounding');
              }}
              className={tabBtnClass(ribbonMode === 'context' && activeProjectTab === 'compounding')}
            >
              <Scale className="h-3.5 w-3.5 shrink-0 opacity-80" />
              <span>
                {tr(appSettings.language, {
                  ru: 'Сборка',
                  en: 'Compounding',
                  it: 'Composizione',
                  es: 'Mezcla',
                  de: 'Mischen',
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRibbonMode('context');
                onSelectProjectTab('olfactory');
              }}
              className={tabBtnClass(ribbonMode === 'context' && activeProjectTab === 'olfactory')}
            >
              <Compass className="h-3.5 w-3.5 shrink-0 opacity-80" />
              <span>
                {tr(appSettings.language, {
                  ru: 'Ольфакторная карта',
                  en: 'Olfactory Map',
                  it: 'Mappa Olfattiva',
                  es: 'Mapa Olfativo',
                  de: 'Duftpyramide',
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRibbonMode('context');
                onSelectProjectTab('journal');
              }}
              className={tabBtnClass(ribbonMode === 'context' && activeProjectTab === 'journal')}
            >
              <NotebookPen className="h-3.5 w-3.5 shrink-0 opacity-80" />
              <span>
                {tr(appSettings.language, {
                  ru: 'Записи',
                  en: 'Notes',
                  it: 'Note',
                  es: 'Notas',
                  de: 'Notizen',
                })}
              </span>
              <span className="font-mono text-[10.5px] tabular-nums opacity-65">
                {selectedProject.journal.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRibbonMode('context');
                onSelectProjectTab('maceration');
              }}
              className={tabBtnClass(ribbonMode === 'context' && activeProjectTab === 'maceration')}
            >
              <Clock className="h-3.5 w-3.5 shrink-0 opacity-80" />
              <span>
                {tr(appSettings.language, {
                  ru: 'Мацерация',
                  en: 'Maceration',
                  it: 'Macerazione',
                  es: 'Maceración',
                  de: 'Mazeration',
                })}
              </span>
              {(selectedProject.macerations || []).length > 0 && (() => {
                const todayStr = todayIsoDate();
                const hasReady = (selectedProject.macerations || []).some(
                  (m) => getMacerationStatus(m, todayStr).isComplete && !m.acknowledged
                );
                return (
                  <span
                    className={`font-mono text-[10.5px] tabular-nums ${
                      hasReady
                        ? 'font-semibold text-[#15803D]'
                        : 'opacity-65'
                    }`}
                  >
                    {(selectedProject.macerations || []).length}
                  </span>
                );
              })()}
            </button>

            <button
              type="button"
              onClick={() => {
                setRibbonMode('context');
                onSelectProjectTab('cost');
              }}
              className={tabBtnClass(ribbonMode === 'context' && activeProjectTab === 'cost')}
            >
              <Coins className="h-3.5 w-3.5 shrink-0 opacity-80" />
              <span>
                {tr(appSettings.language, {
                  ru: 'Смета проекта',
                  en: 'Project Budget',
                  it: 'Budget Progetto',
                  es: 'Presupuesto',
                  de: 'Projektbudget',
                })}
              </span>
              <span className="font-mono text-[10.5px] tabular-nums opacity-65">
                {projectEstimatesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRibbonMode('context');
                onSelectProjectTab('dilution');
              }}
              className={tabBtnClass(ribbonMode === 'context' && activeProjectTab === 'dilution')}
            >
              <Droplets className="h-3.5 w-3.5 shrink-0 opacity-80" />
              <span>
                {tr(appSettings.language, {
                  ru: 'Разбавление',
                  en: 'Dilution',
                  it: 'Diluizione',
                  es: 'Dilución',
                  de: 'Verdünnung',
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRibbonMode('context');
                onSelectProjectTab('management');
              }}
              className={tabBtnClass(ribbonMode === 'context' && activeProjectTab === 'management')}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 opacity-80" />
              <span>
                {tr(appSettings.language, {
                  ru: 'Управление',
                  en: 'Management',
                  it: 'Gestione',
                  es: 'Gestión',
                  de: 'Verwaltung',
                })}
              </span>
            </button>
          </>
        )}

        <span className="mx-1 mb-1.5 h-4 w-px bg-[#D2D0CE] shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setRibbonMode('view')}
          className={tabBtnClass(activeRibbonTab === 'view')}
        >
          <Eye className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>{t.ribbonView}</span>
        </button>

        <button
          type="button"
          onClick={() => setRibbonMode('studio')}
          className={tabBtnClass(activeRibbonTab === 'studio')}
        >
          <DatabaseBackup className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span>
            {tr(appSettings.language, {
              ru: 'Студия',
              en: 'Studio',
              it: 'Studio',
              es: 'Estudio',
              de: 'Atelier',
            })}
          </span>
        </button>
      </div>

      {/* Ribbon Command Strip (White Toolbar with Command Groups) */}
      {ribbonMode === 'studio' ? (
        <RibbonOverflowBar
          resetKey={`studio-${language}-${Boolean(workingFolderHandle)}`}
          language={language}
        >
          {/* Studio Group 1: Data Import & Export (.json) */}
          <div className="flex flex-nowrap items-center gap-1 pr-2.5 border-r border-[#E1DFDD]">
            <button
              type="button"
              onClick={onExportStudioBackup}
              className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
              title={
                appSettings.lastBackupAt
                  ? `${tr(language, {
                      ru: 'Полная резервная копия студии (.json). Последняя:',
                      en: 'Full studio backup (.json). Last:',
                      it: 'Backup completo studio (.json). Ultimo:',
                      es: 'Copia completa del estudio (.json). Última:',
                      de: 'Vollständiges Atelier-Backup (.json). Zuletzt:',
                    })} ${appSettings.lastBackupAt}`
                  : tr(language, {
                      ru: 'Скачать полную резервную копию всех данных студии (.json)',
                      en: 'Export full studio backup (.json)',
                      it: 'Esporta backup completo studio (.json)',
                      es: 'Exportar copia completa del estudio (.json)',
                      de: 'Vollständiges Atelier-Backup exportieren (.json)',
                    })
              }
            >
              <Download className="h-4 w-4 text-[var(--theme-accent)]" />
              <span className="mt-0.5 whitespace-nowrap truncate max-w-full">
                {tr(language, {
                  ru: 'Бэкап (.json)',
                  en: 'Backup (.json)',
                  it: 'Backup (.json)',
                  es: 'Backup (.json)',
                  de: 'Backup (.json)',
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openInputRef.current?.click()}
              className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
              title={tr(language, {
                ru: 'Открыть файл проекта или восстановить полную копию студии (.json)',
                en: 'Open project file or restore full studio backup (.json)',
                it: 'Apri progetto o ripristina backup completo (.json)',
                es: 'Abrir proyecto o restaurar copia completa (.json)',
                de: 'Projekt öffnen oder vollständiges Backup wiederherstellen (.json)',
              })}
            >
              <FolderOpen className="h-4 w-4 text-[var(--theme-accent)]" />
              <span className="mt-0.5 whitespace-nowrap truncate max-w-full">
                {tr(language, {
                  ru: 'Восстановить',
                  en: 'Restore (.json)',
                  it: 'Ripristina',
                  es: 'Restaurar',
                  de: 'Öffnen',
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={() => (onImportFile ? importInputRef.current?.click() : openInputRef.current?.click())}
              className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
              title={tr(language, {
                ru: 'Импортировать проекты из JSON-файла в текущую студию без удаления данных',
                en: 'Merge projects from JSON file into current workspace without overwriting',
                it: 'Importa progetti da JSON nello studio attuale senza sovrascrivere',
                es: 'Importar proyectos desde JSON al estudio sin borrar datos',
                de: 'Projekte aus JSON-Datei ins bestehende Atelier importieren',
              })}
            >
              <Upload className="h-4 w-4 text-[var(--theme-accent)]" />
              <span className="mt-0.5 whitespace-nowrap truncate max-w-full">
                {tr(language, {
                  ru: 'Импорт (.json)',
                  en: 'Import (.json)',
                  it: 'Importa (.json)',
                  es: 'Importar (.json)',
                  de: 'Import (.json)',
                })}
              </span>
            </button>
          </div>

          {/* Studio Group 2: Excel Exports */}
          <div className="flex items-center gap-1 pr-2.5 border-r border-[#E1DFDD]">
            <button
              type="button"
              onClick={onExportIngredientsExcel}
              className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
              title={tr(language, {
                ru: 'Экспорт базы ингредиентов в Excel (.xlsx)',
                en: 'Export ingredients catalog to Excel (.xlsx)',
                it: 'Esporta catalogo ingredienti in Excel (.xlsx)',
                es: 'Exportar catálogo de ingredientes a Excel (.xlsx)',
                de: 'Rohstoffkatalog als Excel exportieren (.xlsx)',
              })}
            >
              <FileSpreadsheet className="h-4 w-4 text-[#107C41]" />
              <span className="mt-0.5 whitespace-nowrap truncate max-w-full">
                {tr(language, {
                  ru: 'Сырьё (.xlsx)',
                  en: 'Stock (.xlsx)',
                  it: 'Scorte (.xlsx)',
                  es: 'Stock (.xlsx)',
                  de: 'Lager (.xlsx)',
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={onExportSalesExcel}
              className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
              title={tr(language, {
                ru: 'Экспорт статистики продаж в Excel (.xlsx)',
                en: 'Export sales statistics to Excel (.xlsx)',
                it: 'Esporta statistiche vendite in Excel (.xlsx)',
                es: 'Exportar estadísticas de ventas a Excel (.xlsx)',
                de: 'Verkaufsstatistik als Excel exportieren (.xlsx)',
              })}
            >
              <FileSpreadsheet className="h-4 w-4 text-[#107C41]" />
              <span className="mt-0.5 whitespace-nowrap truncate max-w-full">
                {tr(language, {
                  ru: 'Продажи (.xlsx)',
                  en: 'Sales (.xlsx)',
                  it: 'Vendite (.xlsx)',
                  es: 'Ventas (.xlsx)',
                  de: 'Verkauf (.xlsx)',
                })}
              </span>
            </button>
          </div>

          {/* Studio Group 3: Local Working Folder Sync */}
          {fsFolderSupported && buildCurrentPayload && (
            <div className="flex flex-nowrap items-center gap-1.5 pr-2.5 border-r border-[#E1DFDD]">
              <button
                type="button"
                disabled={folderBusy}
                onClick={() => void handleRibbonChooseFolder()}
                className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                title={
                  workingFolderHandle
                    ? `${workingFolderHandle.name}/${LOCAL_WORKSPACE_FILE_NAME}`
                    : tr(language, {
                        ru: 'Подключить локальную папку для хранения резервных копий студии',
                        en: 'Connect local folder for studio workspace backups',
                        it: 'Collega cartella locale per i backup',
                        es: 'Conectar carpeta local para copias de seguridad',
                        de: 'Lokalen Arbeitsordner für Backups verbinden',
                      })
                }
              >
                <FolderSync className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                <span className="max-w-[120px] truncate">
                  {workingFolderHandle
                    ? workingFolderHandle.name
                    : tr(language, {
                        ru: 'Рабочая папка',
                        en: 'Local folder',
                        it: 'Cartella locale',
                        es: 'Carpeta local',
                        de: 'Arbeitsordner',
                      })}
                </span>
              </button>

              {workingFolderHandle && (
                <>
                  <button
                    type="button"
                    disabled={folderBusy}
                    onClick={() => void handleRibbonSaveFolderNow()}
                    className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                    title={
                      lastFolderSyncAt
                        ? `${tr(language, {
                            ru: 'Сохранить в папку сейчас · последняя синхр.:',
                            en: 'Save to folder now · last sync:',
                            it: 'Salva ora · ultimo:',
                            es: 'Guardar ahora · última:',
                            de: 'Jetzt speichern · zuletzt:',
                          })} ${lastFolderSyncAt}`
                        : tr(language, {
                            ru: 'Сохранить данные в рабочую папку сейчас',
                            en: 'Save studio data to working folder now',
                            it: 'Salva nella cartella ora',
                            es: 'Guardar en la carpeta ahora',
                            de: 'Jetzt im Ordner speichern',
                          })
                    }
                  >
                    <Save className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                    <span>
                      {tr(language, {
                        ru: 'Записать',
                        en: 'Save',
                        it: 'Salva',
                        es: 'Guardar',
                        de: 'Speichern',
                      })}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={folderBusy}
                    onClick={() => void handleRibbonLoadFolderNow()}
                    className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                    title={tr(language, {
                      ru: 'Загрузить данные студии из рабочей папки',
                      en: 'Load studio data from working folder',
                      it: 'Carica dati dalla cartella',
                      es: 'Cargar datos desde la carpeta',
                      de: 'Daten aus Arbeitsordner laden',
                    })}
                  >
                    <Download className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                    <span>
                      {tr(language, {
                        ru: 'Загрузить',
                        en: 'Load',
                        it: 'Carica',
                        es: 'Cargar',
                        de: 'Laden',
                      })}
                    </span>
                  </button>
                  {onToggleAutoSaveFolder && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#605E5C] cursor-pointer select-none whitespace-nowrap shrink-0">
                      <input
                        type="checkbox"
                        checked={autoSaveFolderEnabled}
                        onChange={(e) => onToggleAutoSaveFolder(e.target.checked)}
                        className="rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
                      />
                      <span>
                        {tr(language, {
                          ru: 'Авто',
                          en: 'Auto',
                          it: 'Auto',
                          es: 'Auto',
                          de: 'Auto',
                        })}
                      </span>
                    </label>
                  )}
                </>
              )}
            </div>
          )}

          {/* Studio Group 4: Studio Name, Language, Currency & Theme */}
          <>
            {onChangeStudioName && (
              <input
                type="text"
                value={appSettings.studioName ?? ''}
                onChange={(e) => onChangeStudioName(e.target.value)}
                placeholder={t.brand}
                aria-label={tr(language, {
                  ru: 'Название студии',
                  en: 'Studio name',
                  it: 'Nome studio',
                  es: 'Nombre del estudio',
                  de: 'Ateliername',
                })}
                className="w-32 sm:w-40 rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#181917] placeholder:text-[#797775] focus:border-[var(--theme-accent)] focus:outline-none"
              />
            )}

            {onChangeLanguage && (
              <UnifiedSelect
                value={appSettings.language}
                onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
                aria-label={tr(language, {
                  ru: 'Язык интерфейса',
                  en: 'Interface language',
                  it: 'Lingua interfaccia',
                  es: 'Idioma de interfaz',
                  de: 'Sprache',
                })}
                className="rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] focus:border-[var(--theme-accent)] focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.title}
                  </option>
                ))}
              </UnifiedSelect>
            )}

            {onChangeCurrency && (
              <UnifiedSelect
                value={appSettings.currency}
                onChange={(e) => onChangeCurrency(e.target.value as AppCurrency)}
                aria-label={tr(language, {
                  ru: 'Валюта расчётов',
                  en: 'Currency',
                  it: 'Valuta',
                  es: 'Moneda',
                  de: 'Währung',
                })}
                className="rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] focus:border-[var(--theme-accent)] focus:outline-none"
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.code} ({opt.symbol})
                  </option>
                ))}
              </UnifiedSelect>
            )}

            {onChangeThemeColor && (
              <div
                className="inline-flex items-center gap-1 rounded border border-[#E1DFDD] bg-[#FAF9F8] px-1.5 py-1 shrink-0"
                role="radiogroup"
                aria-label={tr(language, {
                  ru: 'Цвет темы',
                  en: 'Theme color',
                  it: 'Colore tema',
                  es: 'Color del tema',
                  de: 'Akzentfarbe',
                })}
              >
                {THEME_COLOR_OPTIONS.map((opt) => {
                  const active = appSettings.themeColor === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onChangeThemeColor(opt.key)}
                      title={opt.labels[language]}
                      className={`h-4 w-4 rounded-sm transition-transform ${
                        active ? 'ring-2 ring-[#181917] ring-offset-1 scale-105' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: opt.hex }}
                    />
                  );
                })}
              </div>
            )}
          </>

          {/* Advanced Settings & Reset Demo */}
          <div className="flex flex-nowrap items-center gap-1 pl-2 border-l border-[#E1DFDD]">
            {onOpenBackstageTab && (
              <button
                type="button"
                onClick={() => onOpenBackstageTab('backup')}
                className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
              >
                <DatabaseBackup className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                <span>
                  {tr(language, {
                    ru: 'Данные',
                    en: 'Data',
                    it: 'Dati',
                    es: 'Datos',
                    de: 'Daten',
                  })}
                </span>
              </button>
            )}

            {onOpenBackstageTab && (
              <button
                type="button"
                onClick={() => onOpenBackstageTab('settings')}
                className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
              >
                <Settings className="h-3.5 w-3.5 text-[#605E5C]" />
                <span>
                  {tr(language, {
                    ru: 'Все настройки',
                    en: 'All Settings',
                    it: 'Impostazioni',
                    es: 'Ajustes',
                    de: 'Einstellungen',
                  })}
                </span>
              </button>
            )}

            {onRequestResetDemo && (
              <button
                type="button"
                onClick={onRequestResetDemo}
                className={`${iconOnlyBtnClass} text-[#B91C1C] hover:bg-[#FEF2F2] hover:border-[#FECACA]`}
                title={tr(language, {
                  ru: 'Сбросить к демонстрационным данным',
                  en: 'Reset to demo data',
                  it: 'Ripristina dati demo',
                  es: 'Restablecer datos demo',
                  de: 'Auf Demodaten zurücksetzen',
                })}
                aria-label={tr(language, {
                  ru: 'Сбросить демо',
                  en: 'Reset demo',
                  it: 'Ripristina demo',
                  es: 'Restablecer demo',
                  de: 'Demo zurücksetzen',
                })}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </RibbonOverflowBar>
      ) : ribbonMode === 'view' ? (
        <RibbonOverflowBar
          resetKey={`view-${language}-${activeSection}-${Boolean(selectedProject)}`}
          language={language}
          className="py-2"
        >
          {/* View Group 1 */}
          <div className="flex flex-nowrap items-center gap-1 pr-3 border-r border-[#E1DFDD]">


            {activeSection === 'projects' && selectedProject && onToggleHistoryPane && (
              <button
                type="button"
                onClick={onToggleHistoryPane}
                className={`${level3BtnClass} hover:bg-[#F3F2F1] ${
                  historyPaneOpen
                    ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                    : 'text-[#323130]'
                }`}
              >
                <History className="h-4 w-4 text-[var(--theme-accent)]" />
                <span className="mt-0.5 whitespace-nowrap truncate max-w-full">{t.projectHistoryPane}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleFocusMode}
              className={`${level3BtnClass} hover:bg-[#F3F2F1] ${
                isFocusMode
                  ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                  : 'text-[#323130]'
              }`}
            >
              <Eye className="h-4 w-4 text-[var(--theme-accent)]" />
              <span className="mt-0.5 whitespace-nowrap truncate max-w-full">{t.viewCleanSheet}</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeViewSettings({ widePageLayout: !viewSettings.widePageLayout })}
              className={`${level3BtnClass} hover:bg-[#F3F2F1] ${
                viewSettings.widePageLayout
                  ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                  : 'text-[#323130]'
              }`}
            >
              <Maximize2 className="h-4 w-4 text-[#605E5C]" />
              <span className="mt-0.5 whitespace-nowrap truncate max-w-full">{t.viewFullWidth}</span>
            </button>

            <button
              type="button"
              onClick={onResetViewSettings}
              className={`${level3BtnClass} hover:bg-[#F3F2F1] text-[#323130]`}
            >
              <RotateCcw className="h-4 w-4 text-[#605E5C]" />
              <span className="mt-0.5 whitespace-nowrap truncate max-w-full">{t.viewReset}</span>
            </button>
          </div>

          {/* View Group 2 */}
          <div className="flex flex-col gap-1 pr-3 border-r border-[#E1DFDD] text-xs">

            <label className="inline-flex items-center gap-2 cursor-pointer select-none hover:text-[var(--theme-accent)]">
              <input
                type="checkbox"
                checked={viewSettings.showStatusBar}
                onChange={(e) => onChangeViewSettings({ showStatusBar: e.target.checked })}
                className="rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
              />
              <span>{t.viewShowStatus}</span>
            </label>
          </div>

          {/* View Group 3 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none hover:text-[var(--theme-accent)]">
              <input
                type="checkbox"
                checked={viewSettings.showPageDescriptions}
                onChange={(e) => onChangeViewSettings({ showPageDescriptions: e.target.checked })}
                className="rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
              />
              <span>{t.viewShowDescriptions}</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none hover:text-[var(--theme-accent)]">
              <input
                type="checkbox"
                checked={viewSettings.showProjectMetrics}
                onChange={(e) => onChangeViewSettings({ showProjectMetrics: e.target.checked })}
                className="rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
              />
              <span>{t.viewShowMetrics}</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none hover:text-[var(--theme-accent)]">
              <input
                type="checkbox"
                checked={viewSettings.showIngredientSpecsExtra}
                onChange={(e) =>
                  onChangeViewSettings({ showIngredientSpecsExtra: e.target.checked })
                }
                className="rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
              />
              <span>{t.viewShowExtraCols}</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none hover:text-[var(--theme-accent)]">
              <input
                type="checkbox"
                checked={viewSettings.showIngredientPurchaseBar}
                onChange={(e) =>
                  onChangeViewSettings({ showIngredientPurchaseBar: e.target.checked })
                }
                className="rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
              />
              <span>{t.viewShowUrlBar}</span>
            </label>
          </div>
        </RibbonOverflowBar>
      ) : selectedProject ? (
        <RibbonOverflowBar
          resetKey={`proj-${selectedProject.id}-${activeProjectTab}-${language}`}
          language={language}
          trailing={
            <>
              <button
                type="button"
                onClick={() => {
                  if (onOpenHistoryTab) onOpenHistoryTab('history');
                  else if (onToggleHistoryPane) onToggleHistoryPane();
                }}
                className={`inline-flex h-7 items-center gap-1.5 rounded px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 hover:bg-[#F3F2F1] ${
                  historyPaneOpen
                    ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                    : 'text-[#323130]'
                }`}
                title={tr(appSettings.language, {
                  ru: 'История правок',
                  en: 'Edit History',
                  it: 'Cronologia',
                  es: 'Historial',
                  de: 'Verlauf',
                })}
              >
                <History className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                <span className="hidden lg:inline">
                  {tr(appSettings.language, {
                    ru: 'История правок',
                    en: 'Edit History',
                    it: 'Cronologia',
                    es: 'Historial',
                    de: 'Verlauf',
                  })}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onOpenHistoryTab) onOpenHistoryTab('variants');
                  else if (onToggleHistoryPane) onToggleHistoryPane();
                }}
                className={`inline-flex h-7 items-center gap-1.5 rounded px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 hover:bg-[#F3F2F1] ${
                  historyPaneOpen
                    ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                    : 'text-[#323130]'
                }`}
                title={tr(appSettings.language, {
                  ru: 'Варианты',
                  en: 'Variants',
                  it: 'Varianti',
                  es: 'Variantes',
                  de: 'Varianten',
                })}
              >
                <Layers className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                <span className="hidden lg:inline">
                  {tr(appSettings.language, {
                    ru: 'Варианты',
                    en: 'Variants',
                    it: 'Varianti',
                    es: 'Variantes',
                    de: 'Varianten',
                  })}
                </span>
              </button>
            </>
          }
        >
            {/* Standard Document & Project Operations (compact square icon-only buttons with tooltips) */}
            <div className="flex flex-nowrap items-center gap-1 shrink-0">
              {/* Document & File Operations */}
              <div className="flex items-center gap-1">
                  {/* Сохранить (with Export Dropdown) */}
                  <div className="relative" ref={saveMenuRef}>
                    <button
                      type="button"
                      onClick={() => setSaveMenuOpen((v) => !v)}
                      className={`${iconOnlyBtnClass} hover:bg-[#F3F2F1] hover:border-[#E1DFDD] text-[#323130]`}
                      title={`${t.save}: ${selectedProject.title}`}
                      aria-label={t.save}
                      aria-expanded={saveMenuOpen}
                    >
                      <Save className="h-4 w-4 text-[var(--theme-accent)]" />
                      <ChevronDown className="h-2.5 w-2.5 text-[#605E5C] ml-0.5" />
                      {!saveMenuOpen && (
                        <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 -translate-x-1/2 rounded bg-[#181917] px-2 py-0.5 text-[10px] font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 whitespace-nowrap">
                          {t.save}
                        </span>
                      )}
                    </button>

                    {saveMenuOpen && (
                      <div
                        data-capture-ignore="true"
                        className="absolute left-0 top-full z-50 mt-1.5 w-76 rounded-lg border border-[#D2D0CE] bg-white py-1.5 shadow-lg text-[#252423]"
                      >
                        <button
                          type="button"
                          disabled={isCapturingExport}
                          onClick={() => {
                            if (onExportCurrentViewPdf) {
                              onExportCurrentViewPdf();
                            } else {
                              onExportProjectPdf();
                            }
                            setSaveMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs hover:bg-[#F3F2F1] disabled:opacity-50"
                        >
                          <FileDown className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                          <div>
                            <div className="font-medium">PDF (.pdf)</div>
                            <div className="text-[11px] text-[#605E5C]">
                              {tr(appSettings.language, {
                                ru: 'Чистый многолистовой документ без интерфейса',
                                en: 'Clean multi-sheet document without UI chrome',
                                it: 'Documento multipagina pulito senza interfaccia',
                                es: 'Documento multipágina limpio sin interfaz',
                                de: 'Sauberes mehrseitiges PDF-Dokument ohne UI',
                              })}
                            </div>
                          </div>
                        </button>

                        {selectedProject && onExportFormulaJpg && (
                          <button
                            type="button"
                            onClick={() => {
                              onExportFormulaJpg();
                              setSaveMenuOpen(false);
                            }}
                            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs hover:bg-[#F3F2F1]"
                          >
                            <ImageIcon className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                            <div>
                              <div className="font-medium">
                                {tr(appSettings.language, {
                                  ru: 'Формула (.jpg)',
                                  en: 'Formula (.jpg)',
                                  it: 'Formula (.jpg)',
                                  es: 'Fórmula (.jpg)',
                                  de: 'Formel (.jpg)',
                                })}
                              </div>
                              <div className="text-[11px] text-[#605E5C]">
                                {tr(appSettings.language, {
                                  ru: 'Состав, вес, % и ольфакторная карта',
                                  en: 'Composition, weight, % & olfactory map',
                                  it: 'Composizione, peso, % e mappa olfattiva',
                                  es: 'Composición, peso, % y mapa olfativo',
                                  de: 'Zusammensetzung, Gewicht, % & Duftkarte',
                                })}
                              </div>
                            </div>
                          </button>
                        )}

                        <div className="my-1 border-t border-[#EDEBE9]" />

                        <button
                          type="button"
                          onClick={() => {
                            onSaveCurrentProjectFile();
                            setSaveMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs hover:bg-[#F3F2F1]"
                        >
                          <Save className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                          <div>
                            <div className="font-medium">JSON (.json)</div>
                            <div className="text-[11px] text-[#605E5C]">
                              {tr(appSettings.language, {
                                ru: 'Файл проекта для повторного открытия',
                                en: 'Portable project file',
                                it: 'File progetto portatile',
                                es: 'Archivo de proyecto portable',
                                de: 'Portierbare Projektdatei',
                              })}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onExportProjectWordDoc();
                            setSaveMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs hover:bg-[#F3F2F1]"
                        >
                          <FileText className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                          <div>
                            <div className="font-medium">Word (.doc)</div>
                            <div className="text-[11px] text-[#605E5C]">Microsoft Word</div>
                          </div>
                        </button>

                        <div className="my-1 border-t border-[#EDEBE9]" />

                        <button
                          type="button"
                          onClick={() => {
                            onExportIngredientsExcel();
                            setSaveMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs hover:bg-[#F3F2F1]"
                        >
                          <FileSpreadsheet className="h-4 w-4 text-[#107C41] shrink-0" />
                          <div>
                            <div className="font-medium">Excel (.xlsx)</div>
                            <div className="text-[11px] text-[#605E5C]">{t.ingredientsTitle}</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onExportSalesExcel();
                            setSaveMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs hover:bg-[#F3F2F1]"
                        >
                          <FileSpreadsheet className="h-4 w-4 text-[#107C41] shrink-0" />
                          <div>
                            <div className="font-medium">Excel (.xlsx)</div>
                            <div className="text-[11px] text-[#605E5C]">{t.salesTitle}</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onExportStudioBackup();
                            setSaveMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs hover:bg-[#F3F2F1]"
                        >
                          <FileCode2 className="h-4 w-4 text-[#605E5C] shrink-0" />
                          <div>
                            <div className="font-medium">Backup (.json)</div>
                            <div className="text-[11px] text-[#605E5C]">{studioTitle}</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSaveMenuOpen(false);
                            openInputRef.current?.click();
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs hover:bg-[#F3F2F1]"
                        >
                          <FolderOpen className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                          <div>
                            <div className="font-medium">
                              {tr(appSettings.language, {
                                ru: 'Восстановить / Открыть (.json)',
                                en: 'Restore / Open (.json)',
                                it: 'Ripristina / Apri (.json)',
                                es: 'Restaurar / Abrir (.json)',
                                de: 'Öffnen / Wiederherstellen (.json)',
                              })}
                            </div>
                            <div className="text-[11px] text-[#605E5C]">
                              {tr(appSettings.language, {
                                ru: 'Загрузить бэкап студии или файл проекта',
                                en: 'Load studio backup or project file',
                                it: 'Carica backup studio o file progetto',
                                es: 'Cargar copia del estudio o proyecto',
                                de: 'Atelier-Backup oder Projektdatei laden',
                              })}
                            </div>
                          </div>
                        </button>

                        {onImportFile && (
                          <button
                            type="button"
                            onClick={() => {
                              setSaveMenuOpen(false);
                              importInputRef.current?.click();
                            }}
                            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs hover:bg-[#F3F2F1]"
                          >
                            <Upload className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                            <div>
                              <div className="font-medium">
                                {tr(appSettings.language, {
                                  ru: 'Импорт проектов (.json)',
                                  en: 'Import Projects (.json)',
                                  it: 'Importa Progetti (.json)',
                                  es: 'Importar Proyectos (.json)',
                                  de: 'Projekte importieren (.json)',
                                })}
                              </div>
                              <div className="text-[11px] text-[#605E5C]">
                                {tr(appSettings.language, {
                                  ru: 'Добавить в студию без удаления данных',
                                  en: 'Merge into studio without overwriting',
                                  it: 'Aggiungi allo studio senza sovrascrivere',
                                  es: 'Añadir al estudio sin borrar datos',
                                  de: 'Ins Atelier hinzufügen ohne Überschreiben',
                                })}
                              </div>
                            </div>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Печать */}
                  <button
                    type="button"
                    disabled={isCapturingExport}
                    onClick={() => (onPrintCurrentView ? onPrintCurrentView() : window.print())}
                    className={`${iconOnlyBtnClass} hover:bg-[#F3F2F1] hover:border-[#E1DFDD] text-[#323130] disabled:opacity-50`}
                    title={tr(appSettings.language, {
                      ru: 'Печать открытой вкладки (как скриншот)',
                      en: 'Print active tab screenshot',
                      it: 'Stampa schermata della scheda attiva',
                      es: 'Imprimir captura de la pestaña activa',
                      de: 'Screenshot des aktiven Tabs drucken',
                    })}
                    aria-label={t.print}
                  >
                    <Printer className="h-4 w-4 text-[#605E5C]" />
                    <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 -translate-x-1/2 rounded bg-[#181917] px-2 py-0.5 text-[10px] font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 whitespace-nowrap">
                      {t.print}
                    </span>
                  </button>
                </div>

                {/* Divider between document operations and project management */}
                <div className="h-7 w-px bg-[#E1DFDD] mx-0.5 shrink-0 self-center" aria-hidden="true" />

                {/* Project Management Operations */}
                <div className="flex items-center gap-1">
                  {/* Переименовать проект */}
                  <button
                    type="button"
                    onClick={() => {
                      setRenameTitle(selectedProject.title);
                      setRenameCode(selectedProject.code);
                      setRenameModalOpen(true);
                    }}
                    className={`${iconOnlyBtnClass} hover:bg-[#F3F2F1] hover:border-[#E1DFDD] text-[#323130]`}
                    title={tr(appSettings.language, {
                      ru: 'Переименовать проект',
                      en: 'Rename project',
                      it: 'Rinomina progetto',
                      es: 'Renombrar proyecto',
                      de: 'Projekt umbenennen',
                    })}
                    aria-label={tr(appSettings.language, {
                      ru: 'Переименовать',
                      en: 'Rename',
                      it: 'Rinomina',
                      es: 'Renombrar',
                      de: 'Umbenennen',
                    })}
                  >
                    <Pencil className="h-4 w-4 text-[#605E5C]" />
                    <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 -translate-x-1/2 rounded bg-[#181917] px-2 py-0.5 text-[10px] font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 whitespace-nowrap">
                      {tr(appSettings.language, {
                        ru: 'Переименовать',
                        en: 'Rename',
                        it: 'Rinomina',
                        es: 'Renombrar',
                        de: 'Umbenennen',
                      })}
                    </span>
                  </button>

                  {/* Копия */}
                  <button
                    type="button"
                    onClick={onDuplicateActiveProject}
                    className={`${iconOnlyBtnClass} hover:bg-[#F3F2F1] hover:border-[#E1DFDD] text-[#323130]`}
                    title={t.copyProject}
                    aria-label={t.copyProject}
                  >
                    <Copy className="h-4 w-4 text-[#605E5C]" />
                    <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 -translate-x-1/2 rounded bg-[#181917] px-2 py-0.5 text-[10px] font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 whitespace-nowrap">
                      {t.copyProject}
                    </span>
                  </button>

                  {/* Удалить */}
                  <button
                    type="button"
                    onClick={onDeleteActiveProject}
                    className={`${iconOnlyBtnClass} text-[#B91C1C] hover:bg-[#FEF2F2] hover:border-[#FECACA]`}
                    title={t.deleteProject}
                    aria-label={t.deleteProject}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 -translate-x-1/2 rounded bg-[#991B1B] px-2 py-0.5 text-[10px] font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 whitespace-nowrap">
                      {t.deleteProject}
                    </span>
                  </button>
                </div>
            </div>

            {/* Level 3 Project Parameters: Code, Status (e.g. Мацерация), Concentration & Target Bottle Volume (ONLY on «Главное» tab) */}
            {activeProjectTab === 'formula' && (
              <>
                <div className="h-7 w-px bg-[#E1DFDD] mx-1 shrink-0 self-center" aria-hidden="true" />
                <>
                  {/* Код проекта */}
                  <div className="flex flex-col items-center justify-center rounded px-1.5 py-0.5 hover:bg-[#F3F2F1]/70 transition-colors">
                    <div className="flex h-7 items-center rounded border border-[#D2D0CE] bg-white px-2 focus-within:border-[var(--theme-accent)] focus-within:ring-1 focus-within:ring-[var(--theme-accent)]">
                      <input
                        type="text"
                        value={selectedProject.code}
                        onChange={(e) =>
                          onUpdateProject?.({
                            ...selectedProject,
                            code: e.target.value,
                            updatedAt: todayIsoDate(),
                          })
                        }
                        aria-label={tr(appSettings.language, {
                          ru: 'Код проекта',
                          en: 'Project code',
                          it: 'Codice progetto',
                          es: 'Código del proyecto',
                          de: 'Projektcode',
                        })}
                        className="w-16 bg-transparent text-center font-mono text-xs font-semibold text-[#181917] focus:outline-none"
                      />
                    </div>
                    <span className="mt-0.5 text-[10.5px] leading-tight text-[#605E5C] whitespace-nowrap">
                      {tr(appSettings.language, {
                        ru: 'Код проекта',
                        en: 'Code',
                        it: 'Codice',
                        es: 'Código',
                        de: 'Code',
                      })}
                    </span>
                  </div>

                  {/* Статус (Мацерация / стадия проекта) — Word Font-Size style combobox */}
                  <div
                    ref={statusMenuRef}
                    className="relative flex flex-col items-center justify-center rounded px-1.5 py-0.5 hover:bg-[#F3F2F1]/70 transition-colors"
                  >
                    <div className="flex h-7 items-center rounded border border-[#D2D0CE] bg-white focus-within:border-[var(--theme-accent)]">
                      <Clock className="h-3.5 w-3.5 text-[var(--theme-accent)] ml-2 shrink-0" />
                      <button
                        type="button"
                        onClick={() => {
                          setStatusMenuOpen((v) => !v);
                          setConcTypeMenuOpen(false);
                          setBottleMenuOpen(false);
                        }}
                        className="px-2 text-xs font-semibold text-[#181917] whitespace-nowrap min-w-[96px] text-left"
                        aria-label={tr(appSettings.language, {
                          ru: 'Статус проекта',
                          en: 'Project status',
                          it: 'Stato progetto',
                          es: 'Estado del proyecto',
                          de: 'Projektstatus',
                        })}
                        aria-expanded={statusMenuOpen}
                      >
                        {getProjectStatusLabel(selectedProject.status, appSettings.language)}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusMenuOpen((v) => !v);
                          setConcTypeMenuOpen(false);
                          setBottleMenuOpen(false);
                        }}
                        className="flex h-full items-center border-l border-[#E1DFDD] px-1.5 text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
                        aria-expanded={statusMenuOpen}
                      >
                        <ChevronDown className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="mt-0.5 text-[10.5px] leading-tight text-[#605E5C] whitespace-nowrap">
                      {tr(appSettings.language, {
                        ru: 'Статус',
                        en: 'Status',
                        it: 'Stato',
                        es: 'Estado',
                        de: 'Status',
                      })}
                    </span>

                    {statusMenuOpen && (
                      <div
                        data-capture-ignore="true"
                        className="absolute left-0 top-full z-50 mt-1 w-44 rounded-lg border border-[#D2D0CE] bg-white py-1 shadow-lg text-[#252423]"
                      >
                        {(Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[]).map((st) => {
                          const isActive = selectedProject.status === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => {
                                onUpdateProject?.({
                                  ...selectedProject,
                                  status: st,
                                  updatedAt: todayIsoDate(),
                                });
                                setStatusMenuOpen(false);
                              }}
                              className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-[#F3F2F1] ${
                                isActive
                                  ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                                  : ''
                              }`}
                            >
                              <span>{getProjectStatusLabel(st, appSettings.language)}</span>
                              {isActive && <Check className="h-3 w-3 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Концентрация — Word Font-Size style combobox */}
                  <div
                    ref={concTypeMenuRef}
                    className="relative flex flex-col items-center justify-center rounded px-1.5 py-0.5 hover:bg-[#F3F2F1]/70 transition-colors"
                  >
                    <div className="flex h-7 items-center rounded border border-[#D2D0CE] bg-white focus-within:border-[var(--theme-accent)]">
                      <Droplets className="h-3.5 w-3.5 text-[var(--theme-accent)] ml-2 shrink-0" />
                      <button
                        type="button"
                        onClick={() => {
                          setConcTypeMenuOpen((v) => !v);
                          setStatusMenuOpen(false);
                          setBottleMenuOpen(false);
                        }}
                        className="px-2 text-xs font-semibold text-[#181917] whitespace-nowrap min-w-[104px] text-left tabular-nums"
                        aria-label={tr(appSettings.language, {
                          ru: 'Целевая концентрация',
                          en: 'Target concentration',
                          it: 'Concentrazione target',
                          es: 'Concentración objetivo',
                          de: 'Zielkonzentration',
                        })}
                        aria-expanded={concTypeMenuOpen}
                      >
                        {selectedProject.targetConcentration} (
                        {CONCENTRATION_TARGET_PERCENT[selectedProject.targetConcentration].range})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConcTypeMenuOpen((v) => !v);
                          setStatusMenuOpen(false);
                          setBottleMenuOpen(false);
                        }}
                        className="flex h-full items-center border-l border-[#E1DFDD] px-1.5 text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
                        aria-expanded={concTypeMenuOpen}
                      >
                        <ChevronDown className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="mt-0.5 text-[10.5px] leading-tight text-[#605E5C] whitespace-nowrap">
                      {tr(appSettings.language, {
                        ru: 'Концентрация',
                        en: 'Concentration',
                        it: 'Concentrazione',
                        es: 'Concentración',
                        de: 'Konzentration',
                      })}
                    </span>

                    {concTypeMenuOpen && (
                      <div
                        data-capture-ignore="true"
                        className="absolute left-0 top-full z-50 mt-1 w-48 rounded-lg border border-[#D2D0CE] bg-white py-1 shadow-lg text-[#252423]"
                      >
                        {(Object.keys(CONCENTRATION_TARGET_PERCENT) as ConcentrationType[]).map((c) => {
                          const isActive = selectedProject.targetConcentration === c;
                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={() => {
                                onUpdateProject?.({
                                  ...selectedProject,
                                  targetConcentration: c,
                                  updatedAt: todayIsoDate(),
                                });
                                setConcTypeMenuOpen(false);
                              }}
                              className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-[#F3F2F1] ${
                                isActive
                                  ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                                  : ''
                              }`}
                            >
                              <span className="font-medium">{c}</span>
                              <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#605E5C] tabular-nums">
                                <span>{CONCENTRATION_TARGET_PERCENT[c].range}</span>
                                {isActive && <Check className="h-3 w-3 text-[var(--theme-accent)]" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Расчётный объём флакона — Word Font-Size style combobox (из Настроек флаконов) */}
                  <div
                    ref={bottleMenuRef}
                    className="relative flex flex-col items-center justify-center rounded px-1.5 py-0.5 hover:bg-[#F3F2F1]/70 transition-colors"
                  >
                    <div className="flex h-7 items-center rounded border border-[#D2D0CE] bg-white focus-within:border-[var(--theme-accent)] focus-within:ring-1 focus-within:ring-[var(--theme-accent)]">
                      <FlaskConical className="h-3.5 w-3.5 text-[var(--theme-accent)] ml-2 shrink-0" />
                      <input
                        type="number"
                        min={1}
                        max={2000}
                        step="1"
                        value={bottleDraft}
                        onChange={(e) => setBottleDraft(e.target.value)}
                        onBlur={() => {
                          const val = Number(bottleDraft);
                          if (
                            Number.isFinite(val) &&
                            val > 0 &&
                            Math.round(val) !== selectedProject.targetBottleMl
                          ) {
                            applyBottleVolume(val);
                          } else {
                            setBottleDraft(String(selectedProject.targetBottleMl));
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const val = Number(bottleDraft);
                            if (Number.isFinite(val) && val > 0) {
                              applyBottleVolume(val);
                            } else {
                              setBottleDraft(String(selectedProject.targetBottleMl));
                            }
                            (e.target as HTMLInputElement).blur();
                          }
                        }}
                        aria-label={tr(appSettings.language, {
                          ru: 'Расчётный объём флакона',
                          en: 'Target bottle volume',
                          it: 'Volume flacone',
                          es: 'Volumen del frasco',
                          de: 'Flakonvolumen',
                        })}
                        className="w-12 bg-transparent px-1 text-center font-mono text-xs font-semibold tabular-nums text-[#181917] focus:outline-none"
                      />
                      <span className="pr-1.5 text-[11px] font-medium text-[#605E5C] select-none">
                        {formatUnit('мл', appSettings.language)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setBottleMenuOpen((v) => !v);
                          setStatusMenuOpen(false);
                          setConcTypeMenuOpen(false);
                        }}
                        className="flex h-full items-center border-l border-[#E1DFDD] px-1.5 text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
                        title={tr(appSettings.language, {
                          ru: 'Выбрать объём флакона',
                          en: 'Choose bottle volume',
                          it: 'Seleziona volume flacone',
                          es: 'Elegir volumen del frasco',
                          de: 'Flakonvolumen wählen',
                        })}
                        aria-expanded={bottleMenuOpen}
                      >
                        <ChevronDown className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="mt-0.5 text-[10.5px] leading-tight text-[#605E5C] whitespace-nowrap">
                      {tr(appSettings.language, {
                        ru: 'Объём флакона',
                        en: 'Bottle Vol.',
                        it: 'Volume Flacone',
                        es: 'Vol. Frasco',
                        de: 'Flakonvol.',
                      })}
                    </span>

                    {bottleMenuOpen && (
                      <div
                        data-capture-ignore="true"
                        className="absolute left-0 top-full z-50 mt-1 w-48 rounded-lg border border-[#D2D0CE] bg-white py-1 shadow-lg text-[#252423]"
                      >
                        {bottlePresetsMl.map((vol) => {
                          const isActive = selectedProject.targetBottleMl === vol;
                          return (
                            <button
                              key={vol}
                              type="button"
                              onClick={() => {
                                applyBottleVolume(vol);
                                setBottleMenuOpen(false);
                              }}
                              className={`flex w-full items-center justify-between px-3 py-1.5 text-left font-mono text-xs hover:bg-[#F3F2F1] ${
                                isActive
                                  ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                                  : ''
                              }`}
                            >
                              <span>
                                {vol} {formatUnit('мл', appSettings.language)}
                              </span>
                              {isActive && <Check className="h-3 w-3" />}
                            </button>
                          );
                        })}
                        {onOpenBottleSettings && (
                          <button
                            type="button"
                            onClick={() => {
                              setBottleMenuOpen(false);
                              onOpenBottleSettings();
                            }}
                            className="mt-1 flex w-full items-center gap-1.5 border-t border-[#EDEBE9] px-3 py-1.5 text-left text-[11px] font-medium text-[var(--theme-accent)] hover:bg-[#F3F2F1]"
                          >
                            <SlidersHorizontal className="h-3 w-3 shrink-0" />
                            <span>
                              {tr(appSettings.language, {
                                ru: 'Настроить флаконы...',
                                en: 'Configure bottles...',
                                it: 'Configura flaconi...',
                                es: 'Configurar frascos...',
                                de: 'Flakons verwalten...',
                              })}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </>
              </>
            )}

            {/* Redesigned Perfume Concentrate Weight Control (ONLY on «Ингредиенты» tab, icon outside input with hover tooltip) */}
            {activeProjectTab === 'ingredients' && (
              <>
                <div className="h-7 w-px bg-[#E1DFDD] mx-1 shrink-0 self-center" aria-hidden="true" />
                <div
                  ref={concMenuRef}
                  className="relative flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-colors"
                >
                  <div
                    className="group relative flex h-7 w-7 items-center justify-center rounded border border-[#E1DFDD] bg-[#FAF9F8] text-[var(--theme-accent)] hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] transition-colors cursor-help shrink-0"
                    aria-label={tr(appSettings.language, {
                      ru: 'Вес парфюмерного концентрата',
                      en: 'Perfume Concentrate Weight',
                      it: 'Peso del Concentrato',
                      es: 'Peso del Concentrado',
                      de: 'Parfüm-Konzentratgewicht',
                    })}
                  >
                    <Scale className="h-3.5 w-3.5 shrink-0" />
                    <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1.5 -translate-x-1/2 rounded border border-white/15 bg-[#181917] px-2 py-1 text-[10.5px] font-medium text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 whitespace-nowrap">
                      {tr(appSettings.language, {
                        ru: 'Вес парфюмерного концентрата',
                        en: 'Perfume Concentrate Weight',
                        it: 'Peso del Concentrato',
                        es: 'Peso del Concentrado',
                        de: 'Konzentratgewicht',
                      })}
                    </span>
                  </div>

                  <div className="flex h-7.5 items-center rounded border border-[#D2D0CE] bg-white focus-within:border-[var(--theme-accent)] focus-within:ring-1 focus-within:ring-[var(--theme-accent)]">
                    <input
                      type="number"
                      min={0.01}
                      max={5000}
                      step="any"
                      value={concDraft}
                      onChange={(e) => setConcDraft(e.target.value)}
                      onBlur={() => {
                        const val = Number(concDraft);
                        if (Number.isFinite(val) && val > 0 && Math.abs(val - effectiveConcGrams) > 0.001) {
                          applyConcentrateWeight(val);
                        } else {
                          setConcDraft(String(effectiveConcGrams));
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const val = Number(concDraft);
                          if (Number.isFinite(val) && val > 0) {
                            applyConcentrateWeight(val);
                          } else {
                            setConcDraft(String(effectiveConcGrams));
                          }
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                      className="w-14 bg-transparent px-1.5 text-center font-mono text-xs font-semibold text-[#181917] focus:outline-none tabular-nums"
                      aria-label={tr(appSettings.language, {
                        ru: 'Вес парфюмерного концентрата',
                        en: 'Perfume Concentrate Weight',
                        it: 'Peso del Concentrato',
                        es: 'Peso del Concentrado',
                        de: 'Parfüm-Konzentratgewicht',
                      })}
                    />
                    <span className="pr-1.5 text-[11px] font-medium text-[#605E5C] select-none">
                      {formatUnit('г', appSettings.language)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setConcMenuOpen((v) => !v)}
                      className="flex h-full items-center border-l border-[#E1DFDD] px-1.5 text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]"
                      title={tr(appSettings.language, {
                        ru: 'Выбрать вес концентрата',
                        en: 'Choose concentrate weight',
                        it: 'Seleziona peso concentrato',
                        es: 'Elegir peso del concentrado',
                        de: 'Konzentratgewicht wählen',
                      })}
                      aria-expanded={concMenuOpen}
                    >
                      <ChevronDown className="h-3 w-3" />
                    </button>
                  </div>

                  {concMenuOpen && (
                    <div
                      data-capture-ignore="true"
                      className="absolute left-0 top-full z-50 mt-1 w-48 rounded-lg border border-[#D2D0CE] bg-white py-1 shadow-lg text-[#252423]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          applyConcentrateWeight(defaultConcGrams);
                          setConcMenuOpen(false);
                        }}
                        className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-[#F3F2F1] border-b border-[#EDEBE9]"
                      >
                        <span className="font-medium text-[var(--theme-accent)]">
                          {tr(appSettings.language, {
                            ru: 'Базовый (настройки)',
                            en: 'Default (Settings)',
                            it: 'Base (Impostazioni)',
                            es: 'Base (Ajustes)',
                            de: 'Standard (Einst.)',
                          })}
                        </span>
                        <span className="font-mono font-semibold tabular-nums">
                          {defaultConcGrams} {formatUnit('г', appSettings.language)}
                        </span>
                      </button>
                      {[5, 10, 15, 20, 30, 50, 100].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            applyConcentrateWeight(preset);
                            setConcMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between px-3 py-1.5 text-left font-mono text-xs hover:bg-[#F3F2F1] ${
                            Math.abs(effectiveConcGrams - preset) < 0.01
                              ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                              : ''
                          }`}
                        >
                          <span>
                            {preset} {formatUnit('г', appSettings.language)}
                          </span>
                          {Math.abs(effectiveConcGrams - preset) < 0.01 && (
                            <Check className="h-3 w-3" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="h-7 w-px bg-[#E1DFDD] mx-1 shrink-0 self-center" aria-hidden="true" />

                {/* Quick Add Ingredient (+ button + inline library/stock search combobox) */}
                <div ref={quickAddRef} className="relative flex flex-col justify-center">
                  <div
                    className={`flex h-8 items-center rounded border transition-colors ${
                      quickAddOpen || quickAddQuery.trim().length > 0
                        ? 'border-[var(--theme-accent)] bg-white ring-1 ring-[var(--theme-accent)]'
                        : 'border-[#E1DFDD] bg-[#FAF9F8] hover:border-[#D2D0CE] hover:bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setQuickAddOpen(true);
                        setTimeout(() => quickAddInputRef.current?.focus(), 0);
                      }}
                      className="flex h-full items-center justify-center gap-1 border-r border-[#E1DFDD] px-2.5 text-xs font-semibold text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] transition-colors rounded-l"
                      title={tr(appSettings.language, {
                        ru: 'Добавить ингредиент из библиотеки или склада',
                        en: 'Add ingredient from library or stock',
                        it: 'Aggiungi ingrediente dalla libreria o magazzino',
                        es: 'Añadir ingrediente desde librería o stock',
                        de: 'Rohstoff aus Bibliothek oder Lager hinzufügen',
                      })}
                      aria-label={tr(appSettings.language, {
                        ru: 'Добавить ингредиент',
                        en: 'Add ingredient',
                        it: 'Aggiungi ingrediente',
                        es: 'Añadir ingrediente',
                        de: 'Rohstoff hinzufügen',
                      })}
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                    </button>
                    <div className="relative flex items-center">
                      <input
                        id="ribbon-quick-add-input"
                        ref={quickAddInputRef}
                        type="text"
                        value={quickAddQuery}
                        onFocus={() => setQuickAddOpen(true)}
                        onChange={(e) => {
                          setQuickAddQuery(e.target.value);
                          if (!quickAddOpen) setQuickAddOpen(true);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && quickAddQuery.trim()) {
                            e.preventDefault();
                            if (quickAddMatches.ingMatches.length > 0) {
                              submitQuickAddFromIngredient(quickAddMatches.ingMatches[0]);
                            } else if (quickAddMatches.libMatches.length > 0) {
                              submitQuickAddFromLibrary(quickAddMatches.libMatches[0]);
                            } else if (quickAddMatches.fwMatches.length > 0) {
                              submitQuickAddFromFraterworks(quickAddMatches.fwMatches[0]);
                            } else {
                              submitQuickAddCustom();
                            }
                          }
                        }}
                        placeholder={tr(appSettings.language, {
                          ru: 'Добавить ингредиент (поиск)...',
                          en: 'Add ingredient (search)...',
                          it: 'Aggiungi ingrediente (cerca)...',
                          es: 'Añadir ingrediente (buscar)...',
                          de: 'Rohstoff hinzufügen (Suche)...',
                        })}
                        aria-label={tr(appSettings.language, {
                          ru: 'Поиск и добавление ингредиента',
                          en: 'Search and add ingredient',
                          it: 'Cerca e aggiungi ingrediente',
                          es: 'Buscar y añadir ingrediente',
                          de: 'Rohstoff suchen und hinzufügen',
                        })}
                        className="w-52 sm:w-60 bg-transparent px-2.5 py-1 text-xs text-[#181917] placeholder:text-[#797775] focus:outline-none"
                      />
                      {quickAddQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuickAddQuery('');
                            quickAddInputRef.current?.focus();
                          }}
                          className="pr-2 text-[#8A8886] hover:text-[#181917]"
                          aria-label="Clear search"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {quickAddOpen && (
                    <div
                      data-capture-ignore="true"
                      className="absolute left-0 top-full z-50 mt-1.5 w-[440px] max-w-[92vw] rounded-lg border border-[#D2D0CE] bg-white shadow-xl text-[#252423] overflow-hidden"
                    >
                      {/* Dosage preset bar */}
                      <div className="flex items-center justify-between gap-2 border-b border-[#EDEBE9] bg-[#FAF9F8] px-3 py-2 text-[11px]">
                        <span className="font-medium text-[#605E5C]">
                          {tr(appSettings.language, {
                            ru: 'Дозировка при добавлении:',
                            en: 'Default dosage:',
                            it: 'Dosaggio:',
                            es: 'Dosis al añadir:',
                            de: 'Startdosierung:',
                          })}
                        </span>
                        <div className="flex items-center gap-1.5 tabular-nums">
                          <input
                            type="number"
                            min={0.01}
                            max={100}
                            step="any"
                            value={quickAddPct}
                            onChange={(e) => setQuickAddPct(e.target.value)}
                            className="w-14 rounded border border-[#D2D0CE] bg-white px-1.5 py-0.5 text-right font-mono text-xs font-semibold text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                            aria-label="% concentrate"
                          />
                          <span className="text-[#605E5C]">%</span>
                          <span className="font-mono font-semibold text-[var(--theme-accent)]">
                            = {formatGrams(quickAddComputedGrams, 2, appSettings.language)}
                          </span>
                        </div>
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-[#EDEBE9]">
                        {/* Studio Stock / Catalog Results */}
                        {quickAddMatches.ingMatches.length > 0 && (
                          <div>
                            <div className="bg-[#FAF9F8]/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#605E5C]">
                              {tr(appSettings.language, {
                                ru: 'Склад и каталог мастерской',
                                en: 'Workshop Stock & Catalog',
                                it: 'Magazzino e Catalogo',
                                es: 'Stock y Catálogo',
                                de: 'Atelier-Lager & Katalog',
                              })}
                            </div>
                            {quickAddMatches.ingMatches.map((ing) => {
                              const stockVal = getIngredientStockGrams(ing);
                              return (
                                <button
                                  key={`qa-ing-${ing.id}`}
                                  type="button"
                                  onClick={() => submitQuickAddFromIngredient(ing)}
                                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-[#F3F2F1] transition-colors"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="font-medium text-[#181917] truncate">
                                      {ing.name}
                                      {ing.bottleLabel ? (
                                        <span className="ml-1.5 font-mono text-[11px] text-[var(--theme-accent)]">
                                          [{ing.bottleLabel}]
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="text-[10.5px] text-[#605E5C] truncate">
                                      {getNoteTierShort(ing.tier, appSettings.language)} ·{' '}
                                      {getOlfactoryFamilyShort(ing.family, appSettings.language)} ·{' '}
                                      {ing.dilutionPercent}%
                                    </div>
                                  </div>
                                  <div className="shrink-0 text-right font-mono text-[11px] tabular-nums">
                                    {ing.status === 'in_stock' && stockVal !== null ? (
                                      <span
                                        className={
                                          stockVal <= 15
                                            ? 'font-semibold text-[#B45309]'
                                            : 'font-semibold text-[#15803D]'
                                        }
                                      >
                                        {stockVal} {formatUnit(ing.unit, appSettings.language)}
                                      </span>
                                    ) : (
                                      <span className="text-[#797775]">
                                        {getIngredientStatusLabel(ing.status, appSettings.language)}
                                      </span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Library Essences */}
                        {quickAddMatches.libMatches.length > 0 && (
                          <div>
                            <div className="bg-[#FAF9F8]/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#605E5C]">
                              {tr(appSettings.language, {
                                ru: 'Библиотека эссенций',
                                en: 'Essence Library',
                                it: 'Libreria Essenze',
                                es: 'Librería de Esencias',
                                de: 'Duftbibliothek',
                              })}
                            </div>
                            {quickAddMatches.libMatches.map((libItem) => (
                              <div
                                key={`qa-lib-${libItem.id}`}
                                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-[#F3F2F1] transition-colors"
                              >
                                <button
                                  type="button"
                                  onClick={() => submitQuickAddFromLibrary(libItem)}
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <div className="font-medium text-[#181917] truncate">
                                    {libItem.name}
                                    {libItem.inciOrCas ? (
                                      <span className="ml-1.5 font-mono text-[10.5px] text-[#605E5C]">
                                        ({libItem.inciOrCas})
                                      </span>
                                    ) : null}
                                  </div>
                                  {libItem.scentDescription && (
                                    <div className="text-[10.5px] text-[#605E5C] truncate">
                                      {libItem.scentDescription}
                                    </div>
                                  )}
                                </button>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="text-[10.5px] font-medium text-[var(--theme-accent)]">
                                    {getNoteTierShort(libItem.tier, appSettings.language)} ·{' '}
                                    {getOlfactoryFamilyShort(libItem.family, appSettings.language)}
                                  </span>
                                  {onAddToCart && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onAddToCart(
                                          {
                                            name: libItem.name,
                                            inciOrCas: libItem.inciOrCas,
                                            family: libItem.family,
                                            tier: libItem.tier,
                                            origin: libItem.origin,
                                            dilutionPercent: 100,
                                            requiredGrams: Math.max(1, quickAddComputedGrams),
                                            olfactoryNotes: libItem.scentDescription || libItem.properties,
                                            odorImpact: libItem.odorImpact,
                                            substantivityHours: libItem.substantivityHours,
                                            scentBreakdown: libItem.scentBreakdown,
                                          },
                                          selectedProject?.id
                                        )
                                      }
                                      className="rounded p-1 text-[#B45309] hover:bg-[#FFFBEB]"
                                      title={tr(appSettings.language, {
                                        ru: 'Добавить в корзину',
                                        en: 'Add to cart',
                                        it: 'Aggiungi al carrello',
                                        es: 'Añadir al carrito',
                                        de: 'In den Warenkorb',
                                      })}
                                      aria-label={libItem.name}
                                    >
                                      <ShoppingCart className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Fraterworks Reference Matches */}
                        {quickAddMatches.fwMatches.length > 0 && (
                          <div>
                            <div className="bg-[#FAF9F8]/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#B45309]">
                              Fraterworks
                            </div>
                            {quickAddMatches.fwMatches.map((fw) => (
                              <div
                                key={`qa-fw-${fw.id}`}
                                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-[#F3F2F1] transition-colors"
                              >
                                <button
                                  type="button"
                                  onClick={() => submitQuickAddFromFraterworks(fw)}
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <div className="font-medium text-[#181917] truncate">{fw.name}</div>
                                  <div className="text-[10.5px] text-[#605E5C] truncate">
                                    {fw.scentBreakdown.map((b) => `${getLocalizedFacetName(b.facet, language)} ${b.percent}%`).join(' · ')}
                                  </div>
                                </button>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-mono text-[10.5px] font-medium text-[#B45309] tabular-nums">
                                    {tr(language, { ru: 'Импакт', en: 'Impact', it: 'Impatto', es: 'Impacto', de: 'Impact' })} {fw.odorImpact} · {fw.substantivityHours}{tr(language, { ru: 'ч', en: 'h', it: 'h', es: 'h', de: 'Std.' })}
                                  </span>
                                  {onAddToCart && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onAddToCart(
                                          {
                                            name: fw.name,
                                            inciOrCas: fw.inciOrCas,
                                            family: fw.family,
                                            tier: fw.tier,
                                            origin: fw.origin,
                                            dilutionPercent: 100,
                                            requiredGrams: Math.max(1, quickAddComputedGrams),
                                            olfactoryNotes: fw.scentDescription,
                                            odorImpact: fw.odorImpact,
                                            substantivityHours: fw.substantivityHours,
                                            scentBreakdown: fw.scentBreakdown,
                                          },
                                          selectedProject?.id
                                        )
                                      }
                                      className="rounded p-1 text-[#B45309] hover:bg-[#FFFBEB]"
                                      title={tr(appSettings.language, {
                                        ru: 'Добавить в корзину',
                                        en: 'Add to cart',
                                        it: 'Aggiungi al carrello',
                                        es: 'Añadir al carrito',
                                        de: 'In den Warenkorb',
                                      })}
                                      aria-label={fw.name}
                                    >
                                      <ShoppingCart className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Manual Create Option */}
                        {quickAddQuery.trim().length > 0 && (
                          <div className="flex items-center justify-between gap-2 bg-[#FAF9F8] px-3 py-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <UnifiedSelect
                                value={quickAddCustomTier}
                                onChange={(e) => setQuickAddCustomTier(e.target.value as NoteTier)}
                                className="py-0.5 text-[11px]"
                              >
                                {(['top', 'heart', 'base', 'solvent'] as NoteTier[]).map((tk) => (
                                  <option key={tk} value={tk}>
                                    {getNoteTierLabel(tk, appSettings.language)}
                                  </option>
                                ))}
                              </UnifiedSelect>
                              <span className="text-xs text-[#323130] truncate">
                                «{quickAddQuery.trim()}»
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={submitQuickAddCustom}
                              className="inline-flex items-center gap-1 rounded bg-[var(--theme-accent)] px-2.5 py-1 text-[11px] font-medium text-white hover:opacity-95 shrink-0"
                            >
                              <Plus className="h-3 w-3" />
                              <span>
                                {tr(appSettings.language, {
                                  ru: 'Создать',
                                  en: 'Create',
                                  it: 'Crea',
                                  es: 'Crear',
                                  de: 'Erstellen',
                                })}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Level 3 Scale Formula Control (ONLY on «Ингредиенты» tab, Scaling icon outside input + OK menu) */}
                <div className="h-7 w-px bg-[#E1DFDD] mx-1 shrink-0 self-center" aria-hidden="true" />
                <div
                  ref={scaleMenuRef}
                  className="relative flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-colors"
                >
                  <div
                    className="group relative flex h-7 w-7 items-center justify-center rounded border border-[#E1DFDD] bg-[#FAF9F8] text-[var(--theme-accent)] hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)] transition-colors cursor-help shrink-0"
                    aria-label={tr(appSettings.language, {
                      ru: 'Масштабировать всю формулу к целевому весу',
                      en: 'Scale entire formula to target weight',
                      it: 'Scala l’intera formula al peso target',
                      es: 'Escalar toda la fórmula al peso objetivo',
                      de: 'Gesamte Formel auf Zielgewicht skalieren',
                    })}
                  >
                    <Scaling className="h-3.5 w-3.5 shrink-0" />
                    <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1.5 -translate-x-1/2 rounded border border-white/15 bg-[#181917] px-2 py-1 text-[10.5px] font-medium text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 whitespace-nowrap">
                      {tr(appSettings.language, {
                        ru: 'Масштабировать формулу',
                        en: 'Scale formula',
                        it: 'Scala formula',
                        es: 'Escalar fórmula',
                        de: 'Formel skalieren',
                      })}
                    </span>
                  </div>

                  <div className="flex h-7.5 items-center rounded border border-[#D2D0CE] bg-white focus-within:border-[var(--theme-accent)] focus-within:ring-1 focus-within:ring-[var(--theme-accent)]">
                    <input
                      type="number"
                      min={0.5}
                      step="0.5"
                      value={scaleDraft}
                      onChange={(e) => setScaleDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          openScaleMenu();
                        }
                      }}
                      disabled={!hasScalableFormula}
                      className="w-14 bg-transparent px-1.5 text-right font-mono text-xs font-semibold text-[#181917] focus:outline-none tabular-nums disabled:opacity-40"
                      aria-label={tr(appSettings.language, {
                        ru: 'Целевой вес формулы в граммах',
                        en: 'Target formula weight in grams',
                        it: 'Peso target formula in grammi',
                        es: 'Peso objetivo de fórmula en gramos',
                        de: 'Zielgewicht der Formel in Gramm',
                      })}
                    />
                    <span className="pr-1.5 text-[11px] font-medium text-[#605E5C] select-none">
                      {formatUnit('г', appSettings.language)}
                    </span>
                    <button
                      type="button"
                      disabled={!hasScalableFormula}
                      onClick={() => {
                        if (scaleMenuOpen) setScaleMenuOpen(false);
                        else openScaleMenu();
                      }}
                      className={`flex h-full items-center gap-0.5 border-l border-[#E1DFDD] px-2 text-[11px] font-semibold transition-colors rounded-r disabled:opacity-40 ${
                        scaleMenuOpen
                          ? 'bg-[var(--theme-accent)] text-white'
                          : 'bg-[#FAF9F8] text-[#181917] hover:bg-[var(--theme-accent-soft)] hover:text-[var(--theme-accent)]'
                      }`}
                      title={tr(appSettings.language, {
                        ru: 'Открыть параметры масштабирования: выбор варианта, таймер мацерации и подпись на флакон',
                        en: 'Open scaling options: parallel variant, maceration timer & bottle label',
                        it: 'Apri opzioni di scala: variante, timer macerazione ed etichetta flacone',
                        es: 'Abrir opciones de escalado: variante, temporizador y etiqueta del frasco',
                        de: 'Skalierungsmenü öffnen: Variante, Reife-Timer & Flakon-Etikett',
                      })}
                      aria-expanded={scaleMenuOpen}
                    >
                      <span>OK</span>
                      <ChevronDown className="h-2.5 w-2.5" />
                    </button>
                  </div>

                  {scaleMenuOpen && selectedProject && (() => {
                    const { targetWeight: sourceWeight, label: targetLabel } = resolveScaleSource();
                    const parsedTarget = Number(scaleDraft);
                    const isValidTarget =
                      Number.isFinite(parsedTarget) && parsedTarget > 0 && sourceWeight > 0;
                    const ratio = isValidTarget ? parsedTarget / sourceWeight : 0;
                    const gUnit = formatUnit('г', appSettings.language);
                    const mainWeight = selectedProject.components.reduce(
                      (s, c) => s + (Number(c.weightGrams) || 0),
                      0
                    );
                    const projectVariants = selectedProject.variants || [];

                    return (
                      <div
                        data-capture-ignore="true"
                        className="absolute right-0 xl:left-0 xl:right-auto top-full z-50 mt-1.5 w-[355px] sm:w-[395px] max-w-[92vw] rounded-xl border border-[#D2D0CE] bg-white p-3.5 shadow-xl text-[#252423] space-y-3"
                      >
                        {/* Header */}
                        <div className="flex items-center justify-between gap-2 border-b border-[#EDEBE9] pb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] shrink-0">
                              <Scaling className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#181917] truncate">
                                {tr(appSettings.language, {
                                  ru: `Масштабирование к ${Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : '—'} ${gUnit}`,
                                  en: `Scale formula to ${Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : '—'} ${gUnit}`,
                                  it: `Scala formula a ${Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : '—'} ${gUnit}`,
                                  es: `Escalar fórmula a ${Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : '—'} ${gUnit}`,
                                  de: `Auf ${Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : '—'} ${gUnit} skalieren`,
                                })}
                              </div>
                              <div className="text-[10.5px] text-[#605E5C] font-mono tabular-nums">
                                {sourceWeight > 0
                                  ? `${Number(sourceWeight.toFixed(2))} ${gUnit} → ${Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : '—'} ${gUnit}`
                                  : tr(appSettings.language, {
                                      ru: 'Исходная формула пуста',
                                      en: 'Source formula is empty',
                                      it: 'Formula di origine vuota',
                                      es: 'Fórmula de origen vacía',
                                      de: 'Quellformel ist leer',
                                    })}
                              </div>
                            </div>
                          </div>
                          {isValidTarget && (
                            <span className="rounded-md border border-[#E1DFDD] bg-[#FAF9F8] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--theme-accent)] tabular-nums shrink-0">
                              ×{ratio.toFixed(2)}
                            </span>
                          )}
                        </div>

                        {/* 1. Target Formula / Parallel Variant Selector */}
                        <div className="space-y-2">
                          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#323130]">
                            <Layers className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                            <span>
                              {tr(appSettings.language, {
                                ru: 'Вариант состава для масштабирования',
                                en: 'Formula variant to scale',
                                it: 'Variante formula da scalare',
                                es: 'Variante de fórmula a escalar',
                                de: 'Zu skalierende Formelvariante',
                              })}
                            </span>
                          </label>

                          <UnifiedSelect
                            value={scaleTargetKey}
                            onChange={(e) => {
                              const nextKey = e.target.value;
                              setScaleTargetKey(nextKey);
                              if (nextKey !== 'new_variant') {
                                const v = projectVariants.find((item) => item.id === nextKey);
                                const lbl = v
                                  ? v.name
                                  : tr(appSettings.language, {
                                      ru: 'Основная',
                                      en: 'Main',
                                      it: 'Principale',
                                      es: 'Principal',
                                      de: 'Hauptformel',
                                    });
                                const tgt = Number(scaleDraft) || 30;
                                setScaleMacBottleLabel(buildDefaultBottleLabel(lbl, tgt));
                                const comps = v ? v.components : selectedProject.components;
                                const hasSolv = comps.some(
                                  (c) => c.tier === 'solvent' && (Number(c.weightGrams) || 0) > 0
                                );
                                setScaleMacStage(hasSolv ? 'perfume' : 'concentrate');
                              } else {
                                const tgt = Number(scaleDraft) || 30;
                                setScaleMacBottleLabel(
                                  buildDefaultBottleLabel(
                                    scaleNewVariantName.trim() ||
                                      `Вариант #${projectVariants.length + 1}`,
                                    tgt
                                  )
                                );
                              }
                            }}
                            className="w-full text-xs"
                          >
                            <option value="main">
                              {tr(appSettings.language, {
                                ru: `Основная формула (${Number(mainWeight.toFixed(2))} ${gUnit})`,
                                en: `Main Formula (${Number(mainWeight.toFixed(2))} ${gUnit})`,
                                it: `Formula Principale (${Number(mainWeight.toFixed(2))} ${gUnit})`,
                                es: `Fórmula Principal (${Number(mainWeight.toFixed(2))} ${gUnit})`,
                                de: `Hauptformel (${Number(mainWeight.toFixed(2))} ${gUnit})`,
                              })}
                            </option>
                            {projectVariants.map((v, idx) => {
                              const vw = v.components.reduce(
                                (s, c) => s + (Number(c.weightGrams) || 0),
                                0
                              );
                              return (
                                <option key={v.id} value={v.id}>
                                  {`#${idx + 1} ${v.name} (${Number(vw.toFixed(2))} ${gUnit})`}
                                </option>
                              );
                            })}
                            <option value="new_variant">
                              {tr(appSettings.language, {
                                ru: '+ Создать новый параллельный вариант',
                                en: '+ Create new parallel variant',
                                it: '+ Crea nuova variante parallela',
                                es: '+ Crear nueva variante paralela',
                                de: '+ Neue parallele Variante erstellen',
                              })}
                            </option>
                          </UnifiedSelect>

                          {scaleTargetKey === 'new_variant' && (
                            <div className="rounded-lg border border-[#EDEBE9] bg-[#FAF9F8] p-2.5 space-y-2">
                              <div>
                                <label className="block text-[10.5px] font-medium text-[#605E5C] mb-1">
                                  {tr(appSettings.language, {
                                    ru: 'Название нового параллельного варианта',
                                    en: 'New parallel variant name',
                                    it: 'Nome nuova variante parallela',
                                    es: 'Nombre de la nueva variante paralela',
                                    de: 'Name der neuen Variante',
                                  })}
                                </label>
                                <input
                                  type="text"
                                  value={scaleNewVariantName}
                                  onChange={(e) => {
                                    setScaleNewVariantName(e.target.value);
                                    const tgt = Number(scaleDraft) || 30;
                                    setScaleMacBottleLabel(
                                      buildDefaultBottleLabel(
                                        e.target.value.trim() ||
                                          `Вариант #${projectVariants.length + 1}`,
                                        tgt
                                      )
                                    );
                                  }}
                                  placeholder={tr(appSettings.language, {
                                    ru: 'Например: Тест 30 г (мацерация)',
                                    en: 'e.g. Trial 30 g (maceration)',
                                    it: 'es. Prova 30 g (macerazione)',
                                    es: 'ej. Prueba 30 g (maceración)',
                                    de: 'z.B. Test 30 g (Reifung)',
                                  })}
                                  className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                                />
                              </div>
                              {projectVariants.length > 0 && (
                                <div>
                                  <label className="block text-[10.5px] font-medium text-[#605E5C] mb-1">
                                    {tr(appSettings.language, {
                                      ru: 'Взять пропорции из',
                                      en: 'Base proportions from',
                                      it: 'Proporzioni da',
                                      es: 'Proporciones base de',
                                      de: 'Basis-Proportionen aus',
                                    })}
                                  </label>
                                  <UnifiedSelect
                                    value={scaleSourceKey}
                                    onChange={(e) => setScaleSourceKey(e.target.value)}
                                    className="w-full py-0.5 text-[11px]"
                                  >
                                    <option value="main">
                                      {tr(appSettings.language, {
                                        ru: `Основная формула (${Number(mainWeight.toFixed(2))} ${gUnit})`,
                                        en: `Main Formula (${Number(mainWeight.toFixed(2))} ${gUnit})`,
                                        it: `Formula Principale (${Number(mainWeight.toFixed(2))} ${gUnit})`,
                                        es: `Fórmula Principal (${Number(mainWeight.toFixed(2))} ${gUnit})`,
                                        de: `Hauptformel (${Number(mainWeight.toFixed(2))} ${gUnit})`,
                                      })}
                                    </option>
                                    {projectVariants.map((v, idx) => {
                                      const vw = v.components.reduce(
                                        (s, c) => s + (Number(c.weightGrams) || 0),
                                        0
                                      );
                                      return (
                                        <option key={v.id} value={v.id}>
                                          {`#${idx + 1} ${v.name} (${Number(vw.toFixed(2))} ${gUnit})`}
                                        </option>
                                      );
                                    })}
                                  </UnifiedSelect>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* 2. Maceration Timer & Bottle Label */}
                        <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-2.5 space-y-2.5">
                          <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#181917]">
                              <Clock className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                              <span>
                                {tr(appSettings.language, {
                                  ru: 'Создать таймер мацерации',
                                  en: 'Create maceration timer',
                                  it: 'Crea timer di macerazione',
                                  es: 'Crear temporizador de maceración',
                                  de: 'Reife-Timer erstellen',
                                })}
                              </span>
                            </span>
                            <input
                              type="checkbox"
                              checked={scaleCreateMaceration}
                              onChange={(e) => setScaleCreateMaceration(e.target.checked)}
                              className="h-4 w-4 rounded border-[#D2D0CE] accent-[var(--theme-accent)]"
                            />
                          </label>

                          <div
                            className={`space-y-2 transition-opacity ${
                              scaleCreateMaceration ? 'opacity-100' : 'opacity-70'
                            }`}
                          >
                            <div>
                              <label className="block text-[10.5px] font-medium text-[#605E5C] mb-1">
                                {tr(appSettings.language, {
                                  ru: 'Подпись на флаконе на мацерацию',
                                  en: 'Maceration bottle label',
                                  it: 'Etichetta flacone per macerazione',
                                  es: 'Etiqueta del frasco para maceración',
                                  de: 'Flakon-Beschriftung zur Reifung',
                                })}
                              </label>
                              <input
                                type="text"
                                value={scaleMacBottleLabel}
                                onFocus={() => setScaleCreateMaceration(true)}
                                onChange={(e) => {
                                  setScaleCreateMaceration(true);
                                  setScaleMacBottleLabel(e.target.value);
                                }}
                                placeholder={buildDefaultBottleLabel(
                                  targetLabel,
                                  isValidTarget ? parsedTarget : 30
                                )}
                                className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                              />
                            </div>

                            <div className="grid grid-cols-12 gap-2 items-end">
                              <div className="col-span-7">
                                <label className="block text-[10.5px] font-medium text-[#605E5C] mb-1">
                                  {tr(appSettings.language, {
                                    ru: 'Этап',
                                    en: 'Stage',
                                    it: 'Fase',
                                    es: 'Etapa',
                                    de: 'Phase',
                                  })}
                                </label>
                                <UnifiedSelect
                                  value={scaleMacStage}
                                  onChange={(e) => {
                                    setScaleCreateMaceration(true);
                                    setScaleMacStage(e.target.value as MacerationStage);
                                  }}
                                  className="w-full py-0.5 text-[11px]"
                                >
                                  <option value="perfume">
                                    {tr(appSettings.language, {
                                      ru: 'Готовые духи',
                                      en: 'Finished perfume',
                                      it: 'Profumo finito',
                                      es: 'Perfume acabado',
                                      de: 'Fertiges Parfüm',
                                    })}
                                  </option>
                                  <option value="concentrate">
                                    {tr(appSettings.language, {
                                      ru: 'Концентрат',
                                      en: 'Concentrate',
                                      it: 'Concentrato',
                                      es: 'Concentrado',
                                      de: 'Konzentrat',
                                    })}
                                  </option>
                                </UnifiedSelect>
                              </div>

                              <div className="col-span-5">
                                <label className="block text-[10.5px] font-medium text-[#605E5C] mb-1">
                                  {tr(appSettings.language, {
                                    ru: 'Срок (дн.)',
                                    en: 'Days',
                                    it: 'Giorni',
                                    es: 'Días',
                                    de: 'Tage',
                                  })}
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  max={365}
                                  value={scaleMacDays}
                                  onFocus={() => setScaleCreateMaceration(true)}
                                  onChange={(e) => {
                                    setScaleCreateMaceration(true);
                                    setScaleMacDays(e.target.value);
                                  }}
                                  className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1 text-right font-mono text-xs text-[#181917] tabular-nums focus:border-[var(--theme-accent)] focus:outline-none"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1">
                              {[7, 14, 21, 30, 45].map((daysOpt) => (
                                <button
                                  key={daysOpt}
                                  type="button"
                                  onClick={() => {
                                    setScaleCreateMaceration(true);
                                    setScaleMacDays(String(daysOpt));
                                  }}
                                  className={`rounded border px-2 py-0.5 font-mono text-[10.5px] transition-colors ${
                                    Number(scaleMacDays) === daysOpt && scaleCreateMaceration
                                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                                      : 'border-[#E1DFDD] bg-white text-[#605E5C] hover:border-[#C8C6C4] hover:text-[#181917]'
                                  }`}
                                >
                                  {daysOpt} {tr(appSettings.language, { ru: 'дн.', en: 'd', it: 'g', es: 'd', de: 'T' })}
                                </button>
                              ))}
                            </div>

                            <input
                              type="text"
                              value={scaleMacNotes}
                              onFocus={() => setScaleCreateMaceration(true)}
                              onChange={(e) => {
                                setScaleCreateMaceration(true);
                                setScaleMacNotes(e.target.value);
                              }}
                              placeholder={tr(appSettings.language, {
                                ru: 'Заметка хранения (полка, шкаф, партия)...',
                                en: 'Storage note (shelf, cabinet, batch)...',
                                it: 'Nota conservazione (scaffale, armadio)...',
                                es: 'Nota de almacenamiento (estante, lote)...',
                                de: 'Lagerhinweis (Regal, Schrank, Charge)...',
                              })}
                              className="w-full rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-[11px] text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none"
                            />
                          </div>
                        </div>

                        {/* Footer Actions */}
                        <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#EDEBE9]">
                          <button
                            type="button"
                            onClick={() => setScaleMenuOpen(false)}
                            className="rounded border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] transition-colors"
                          >
                            {tr(appSettings.language, {
                              ru: 'Отмена',
                              en: 'Cancel',
                              it: 'Annulla',
                              es: 'Cancelar',
                              de: 'Abbrechen',
                            })}
                          </button>
                          <button
                            type="button"
                            disabled={!isValidTarget}
                            onClick={confirmScaleFormula}
                            className="inline-flex items-center gap-1.5 rounded bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-95 disabled:opacity-45 transition-opacity"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>
                              {scaleCreateMaceration
                                ? tr(appSettings.language, {
                                    ru: 'Масштабировать и таймер',
                                    en: 'Scale & Start Timer',
                                    it: 'Scala e Avvia Timer',
                                    es: 'Escalar y Temporizador',
                                    de: 'Skalieren & Timer',
                                  })
                                : tr(appSettings.language, {
                                    ru: 'Масштабировать',
                                    en: 'Scale Formula',
                                    it: 'Scala Formula',
                                    es: 'Escalar Fórmula',
                                    de: 'Skalieren',
                                  })}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="h-7 w-px bg-[#E1DFDD] mx-1 shrink-0 self-center" aria-hidden="true" />

                {/* Toggle Formula Prices Visibility (default OFF) */}
                <button
                  type="button"
                  onClick={() =>
                    onChangeViewSettings({
                      showFormulaPrices: !viewSettings.showFormulaPrices,
                    })
                  }
                  aria-pressed={Boolean(viewSettings.showFormulaPrices)}
                  className={`group relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded border px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    viewSettings.showFormulaPrices
                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                      : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#605E5C] hover:border-[#D2D0CE] hover:bg-white hover:text-[#181917]'
                  }`}
                  aria-label={tr(appSettings.language, {
                    ru: viewSettings.showFormulaPrices
                      ? 'Скрыть цены в таблице ингредиентов'
                      : 'Показать цены в таблице ингредиентов',
                    en: viewSettings.showFormulaPrices
                      ? 'Hide prices in ingredients table'
                      : 'Show prices in ingredients table',
                    it: viewSettings.showFormulaPrices
                      ? 'Nascondi prezzi nella tabella ingredienti'
                      : 'Mostra prezzi nella tabella ingredienti',
                    es: viewSettings.showFormulaPrices
                      ? 'Ocultar precios en la tabla de ingredientes'
                      : 'Mostrar precios en la tabla de ingredientes',
                    de: viewSettings.showFormulaPrices
                      ? 'Preise in der Rohstofftabelle ausblenden'
                      : 'Preise in der Rohstofftabelle anzeigen',
                  })}
                >
                  <Coins className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {tr(appSettings.language, {
                      ru: 'Цены',
                      en: 'Prices',
                      it: 'Prezzi',
                      es: 'Precios',
                      de: 'Preise',
                    })}
                  </span>
                  <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 -translate-x-1/2 rounded border border-white/15 bg-[#181917] px-2 py-0.5 text-[10px] font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 whitespace-nowrap">
                    {tr(appSettings.language, {
                      ru: viewSettings.showFormulaPrices
                        ? 'Отображение цен: вкл. (нажмите, чтобы скрыть)'
                        : 'Отображение цен: выкл. (нажмите, чтобы показать)',
                      en: viewSettings.showFormulaPrices
                        ? 'Show prices: ON (click to hide)'
                        : 'Show prices: OFF (click to show)',
                      it: viewSettings.showFormulaPrices
                        ? 'Mostra prezzi: ON (clicca per nascondere)'
                        : 'Mostra prezzi: OFF (clicca per mostrare)',
                      es: viewSettings.showFormulaPrices
                        ? 'Mostrar precios: SÍ (clic para ocultar)'
                        : 'Mostrar precios: NO (clic para mostrar)',
                      de: viewSettings.showFormulaPrices
                        ? 'Preise anzeigen: EIN (klicken zum Ausblenden)'
                        : 'Preise anzeigen: AUS (klicken zum Anzeigen)',
                    })}
                  </span>
                </button>

                {/* Suggested Components Button (icon-only Lightbulb with hover tooltip) */}
                <button
                  type="button"
                  onClick={() => setSuggestionsModalOpen(true)}
                  className={`${iconOnlyBtnClass} hover:bg-[#F3F2F1] hover:border-[#E1DFDD] text-[#323130]`}
                  aria-label={tr(appSettings.language, {
                    ru: 'Нужные предлагаемые ингредиенты по нотам проекта и наличие на складе',
                    en: 'Needed suggested ingredients by project notes & stock availability',
                    it: 'Ingredienti suggeriti dalle note del progetto e disponibilità',
                    es: 'Ingredientes sugeridos según notas del proyecto y stock',
                    de: 'Benötigte vorgeschlagene Rohstoffe nach Projektnoten & Lagerbestand',
                  })}
                >
                  <Lightbulb className="h-4 w-4 text-[var(--theme-accent)] shrink-0" />
                  <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 -translate-x-1/2 rounded border border-white/15 bg-[#181917] px-2 py-0.5 text-[10px] font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 whitespace-nowrap">
                    {tr(appSettings.language, {
                      ru: 'Нужные предлагаемые ингредиенты',
                      en: 'Suggested ingredients',
                      it: 'Ingredienti suggeriti',
                      es: 'Ingredientes sugeridos',
                      de: 'Empfohlene Rohstoffe',
                    })}
                  </span>
                </button>

                {/* Clear All Ingredients (ONLY on «Ингредиенты» tab) */}
                {onRequestClearAllComponents && (
                  <button
                    type="button"
                    disabled={activeComponents.length === 0}
                    onClick={onRequestClearAllComponents}
                    className={`${iconOnlyBtnClass} text-[#B91C1C] hover:bg-[#FEF2F2] hover:border-[#FECACA] disabled:opacity-40 disabled:hover:bg-transparent`}
                    aria-label={tr(appSettings.language, {
                      ru: 'Удалить все ингредиенты из формулы',
                      en: 'Delete all ingredients from formula',
                      it: 'Elimina tutti gli ingredienti dalla formula',
                      es: 'Eliminar todos los ingredientes de la fórmula',
                      de: 'Alle Rohstoffe aus der Formel löschen',
                    })}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 -translate-x-1/2 rounded border border-white/15 bg-[#991B1B] px-2 py-0.5 text-[10px] font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 whitespace-nowrap">
                      {tr(appSettings.language, {
                        ru: 'Удалить все',
                        en: 'Delete all',
                        it: 'Elimina tutto',
                        es: 'Borrar todo',
                        de: 'Alle löschen',
                      })}
                    </span>
                  </button>
                )}
              </>
            )}

            {/* Dynamic Contextual Toolbar Slot for Olfactory, Journal, Maceration, Cost, Dilution & Management Tabs */}
            {activeProjectTab !== 'formula' && activeProjectTab !== 'ingredients' && portalChildren && (
              <>
                <div className="h-6 w-px bg-[#E1DFDD] mx-0.5 shrink-0" aria-hidden="true" />
                {portalChildren}
              </>
            )}
        </RibbonOverflowBar>
      ) : (
        <RibbonOverflowBar
          resetKey={`home-${language}-${appSettings.currency}`}
          language={language}
          trailing={
            <>
              {onChangeLanguage && (
                <UnifiedSelect
                  value={appSettings.language}
                  onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
                  aria-label={tr(language, {
                    ru: 'Язык интерфейса',
                    en: 'Interface language',
                    it: 'Lingua interfaccia',
                    es: 'Idioma de interfaz',
                    de: 'Sprache',
                  })}
                  className="rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.title}
                    </option>
                  ))}
                </UnifiedSelect>
              )}

              {onChangeCurrency && (
                <UnifiedSelect
                  value={appSettings.currency}
                  onChange={(e) => onChangeCurrency(e.target.value as AppCurrency)}
                  aria-label={tr(language, {
                    ru: 'Валюта расчётов',
                    en: 'Currency',
                    it: 'Valuta',
                    es: 'Moneda',
                    de: 'Währung',
                  })}
                  className="rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs font-medium text-[#323130] focus:border-[var(--theme-accent)] focus:outline-none"
                >
                  {CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.code} ({opt.symbol})
                    </option>
                  ))}
                </UnifiedSelect>
              )}

              <button
                type="button"
                onClick={() => setRibbonMode('studio')}
                className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
              >
                <Settings className="h-3.5 w-3.5 text-[#605E5C]" />
                <span>
                  {tr(language, {
                    ru: 'Студия',
                    en: 'Studio',
                    it: 'Studio',
                    es: 'Estudio',
                    de: 'Atelier',
                  })}
                </span>
              </button>
            </>
          }
        >
            <button
              type="button"
              onClick={onCreateProject}
              className="inline-flex items-center gap-1.5 rounded bg-[var(--theme-accent)] px-2.5 py-1 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>{t.newProject}</span>
            </button>

            <span className="h-5 w-px bg-[#E1DFDD] mx-0.5 shrink-0" aria-hidden="true" />

            {/* Studio Data Quick Import / Export */}
            <button
              type="button"
              onClick={onExportStudioBackup}
              className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
              <span>
                {tr(language, {
                  ru: 'Экспорт бэкапа (.json)',
                  en: 'Export Backup (.json)',
                  it: 'Esporta Backup (.json)',
                  es: 'Exportar Copia (.json)',
                  de: 'Backup exportieren (.json)',
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
              <span>
                {tr(language, {
                  ru: 'Восстановить (.json)',
                  en: 'Restore (.json)',
                  it: 'Ripristina (.json)',
                  es: 'Restaurar (.json)',
                  de: 'Öffnen (.json)',
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={() => (onImportFile ? importInputRef.current?.click() : openInputRef.current?.click())}
              className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)] transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
              <span>
                {tr(language, {
                  ru: 'Импорт проектов (.json)',
                  en: 'Import Projects (.json)',
                  it: 'Importa Progetti (.json)',
                  es: 'Importar Proyectos (.json)',
                  de: 'Projekte importieren (.json)',
                })}
              </span>
            </button>

            <span className="h-5 w-px bg-[#E1DFDD] mx-0.5 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={onExportIngredientsExcel}
              className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[#107C41] transition-colors whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#107C41]" />
              <span>
                {tr(language, {
                  ru: 'Сырьё (.xlsx)',
                  en: 'Stock (.xlsx)',
                  it: 'Scorte (.xlsx)',
                  es: 'Stock (.xlsx)',
                  de: 'Lager (.xlsx)',
                })}
              </span>
            </button>

            <button
              type="button"
              onClick={onExportSalesExcel}
              className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] hover:border-[#107C41] transition-colors whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#107C41]" />
              <span>
                {tr(language, {
                  ru: 'Продажи (.xlsx)',
                  en: 'Sales (.xlsx)',
                  it: 'Vendite (.xlsx)',
                  es: 'Ventas (.xlsx)',
                  de: 'Verkauf (.xlsx)',
                })}
              </span>
            </button>
        </RibbonOverflowBar>
      )}

      {/* Rename Project Modal */}
      {renameModalOpen && selectedProject && (
        <div
          data-capture-ignore="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setRenameModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#D2D0CE] bg-white p-5 shadow-2xl text-[#252423]"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setRenameModalOpen(false);
            }}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EDEBE9]">
              <div className="flex items-center gap-2">
                <Pencil className="h-4 w-4 text-[var(--theme-accent)]" />
                <h3 className="text-sm font-semibold text-[#181917]">
                  {tr(appSettings.language, {
                    ru: 'Переименовать проект',
                    en: 'Rename Project',
                    it: 'Rinomina Progetto',
                    es: 'Renombrar Proyecto',
                    de: 'Projekt umbenennen',
                  })}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRenameModalOpen(false)}
                className="rounded p-1 text-[#797775] hover:bg-[#F3F2F1] hover:text-[#181917] transition-colors"
                aria-label="Закрыть"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmedTitle = renameTitle.trim();
                if (!trimmedTitle) return;
                if (onUpdateProject) {
                  onUpdateProject({
                    ...selectedProject,
                    title: trimmedTitle,
                    code: renameCode.trim() || selectedProject.code,
                    updatedAt: todayIsoDate(),
                  });
                }
                setRenameModalOpen(false);
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-[#605E5C] mb-1">
                  {tr(appSettings.language, {
                    ru: 'Название проекта / аромата',
                    en: 'Project / Fragrance title',
                    it: 'Nome del progetto / fragranza',
                    es: 'Nombre del proyecto / fragancia',
                    de: 'Projekt- / Duftname',
                  })}
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={renameTitle}
                  onChange={(e) => setRenameTitle(e.target.value)}
                  className="w-full rounded border border-[#D2D0CE] px-3 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--theme-accent)]"
                  placeholder={tr(appSettings.language, {
                    ru: 'Например, Розовый вечер, Santal 33...',
                    en: 'e.g., Rose Evening, Santal 33...',
                    it: 'es. Rose Evening, Santal 33...',
                    es: 'ej. Noche de Rosas, Santal 33...',
                    de: 'z.B. Rosenabend, Santal 33...',
                  })}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#605E5C] mb-1">
                  {tr(appSettings.language, {
                    ru: 'Код / Артикул',
                    en: 'Code / Article',
                    it: 'Codice / Articolo',
                    es: 'Código / Artículo',
                    de: 'Code / Artikel',
                  })}
                </label>
                <input
                  type="text"
                  value={renameCode}
                  onChange={(e) => setRenameCode(e.target.value)}
                  className="w-full rounded border border-[#D2D0CE] px-3 py-1.5 text-xs font-mono text-[#181917] focus:border-[var(--theme-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--theme-accent)]"
                  placeholder="AE-01"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EDEBE9]">
                <button
                  type="button"
                  onClick={() => setRenameModalOpen(false)}
                  className="rounded border border-[#D2D0CE] bg-white px-3 py-1.5 text-xs font-medium text-[#323130] hover:bg-[#F3F2F1] transition-colors"
                >
                  {tr(appSettings.language, {
                    ru: 'Отмена',
                    en: 'Cancel',
                    it: 'Annulla',
                    es: 'Cancelar',
                    de: 'Abbrechen',
                  })}
                </button>
                <button
                  type="submit"
                  disabled={!renameTitle.trim()}
                  className="rounded bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-95 disabled:opacity-50 transition-opacity"
                >
                  {tr(appSettings.language, {
                    ru: 'Сохранить',
                    en: 'Save',
                    it: 'Salva',
                    es: 'Guardar',
                    de: 'Speichern',
                  })}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedProject && onAddComponentToFormula && suggestionsModalOpen && (
        <SuggestedComponentsModal
          open={suggestionsModalOpen}
          onClose={() => setSuggestionsModalOpen(false)}
          language={appSettings.language}
          project={selectedProject}
          activeComponents={activeComponents}
          effectiveConcGrams={effectiveConcGrams}
          ingredients={ingredients}
          library={library}
          estimates={estimates}
          onAddComponentToFormula={onAddComponentToFormula}
          onApplyComponentDosage={(componentId, weightGrams) =>
            updateActiveFormulaComponents((comps) =>
              comps.map((c) => (c.id === componentId ? { ...c, weightGrams } : c))
            )
          }
          onApplyAllDosages={(updates) => {
            const byId = new Map(updates.map((u) => [u.id, u.weightGrams]));
            updateActiveFormulaComponents((comps) =>
              comps.map((c) => (byId.has(c.id) ? { ...c, weightGrams: byId.get(c.id)! } : c))
            );
          }}
          onAddToCart={(payload) => onAddToCart?.(payload, selectedProject.id)}
          onOpenProjectTab={(tab) => onSelectProjectTab(tab)}
        />
      )}

      <input
        ref={openInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onOpenFile(file);
            e.target.value = '';
          }
        }}
      />

      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            (onImportFile || onOpenFile)(file);
            e.target.value = '';
          }
        }}
      />
    </header>
  );
}
