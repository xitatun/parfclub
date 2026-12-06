import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Lock,
  MapPin,
  Minus,
  PackageX,
  Plus,
  RotateCcw,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { saveWorkbookFile } from '../utils/fileExport';
import { NumericDraftInput } from './NumericDraftInput';
import {
  OLFACTORY_FAMILIES,
  formatUnit,
  getCurrencySymbol,
  getIngredientStatusLabel,
  getNoteTierLabel,
  getNoteTierShort,
  getOlfactoryFamilyLabel,
  getProjectStatusLabel,
} from '../data/constants';
import { tr } from '../data/i18n';
import { resolveIfraStandard } from '../data/ifraStandards';
import type {
  AppCurrency,
  AppLanguage,
  FormulaComponent,
  Ingredient,
  IngredientStatus,
  LibraryIngredient,
  MeasurementUnit,
  NoteTier,
  OlfactoryFamilyKey,
  PerfumeProject,
  ProjectEstimateItem,
} from '../types/perfume';
import {
  calculateFormulaReadiness,
  calculateFormulaSummary,
  formatCurrencyDecimal,
  formatCurrencyRub,
  formatGrams,
  formatPercent,
  getIngredientCostPerGram,
  getIngredientProjectUsageSummary,
  getIngredientStockGrams,
  getIngredientTotalGrams,
  getIngredientUnitPriceForUnit,
  isIngredientOutOfStock,
} from '../utils/calculations';
import { findMatchingLibraryIngredient, toSafeHttpUrl } from '../utils/shopLinks';
import { generateId, todayIsoDate } from '../utils/storage';
import { ProjectUsagePicker } from './ProjectUsagePicker';

const COL_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'];
const NOTE_TIERS: NoteTier[] = ['top', 'heart', 'base', 'solvent'];
const ING_STATUSES: IngredientStatus[] = ['in_stock', 'ordered', 'wishlist'];
const UNITS: MeasurementUnit[] = ['г', 'мл', 'кг', 'шт'];

type SelectionAxis = 'cell' | 'row' | 'col';

const TABLE_SCALE_STORAGE_KEY = 'perfumer-studio-excel-scale';
const TABLE_SCALE_EVENT = 'perfumer-table-scale-change';
const BASE_TABLE_FONT_PX = 13.5;
const TABLE_SCALE_OPTIONS = [0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6];

function clampTableScale(val: number): number {
  if (!Number.isFinite(val)) return 1;
  return Math.min(1.6, Math.max(0.8, Math.round(val * 10) / 10));
}

function readStoredTableScale(): number {
  try {
    const raw = window.localStorage.getItem(TABLE_SCALE_STORAGE_KEY);
    if (!raw) return 1;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? clampTableScale(parsed) : 1;
  } catch {
    return 1;
  }
}

function useTableScale(): [number, (next: number) => void] {
  const [scale, setScaleState] = useState<number>(() => readStoredTableScale());

  useEffect(() => {
    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (typeof detail === 'number') {
        setScaleState(clampTableScale(detail));
      }
    };
    window.addEventListener(TABLE_SCALE_EVENT, handleSync);
    return () => window.removeEventListener(TABLE_SCALE_EVENT, handleSync);
  }, []);

  const setScale = (next: number) => {
    const clamped = clampTableScale(next);
    setScaleState(clamped);
    try {
      window.localStorage.setItem(TABLE_SCALE_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    window.dispatchEvent(new CustomEvent<number>(TABLE_SCALE_EVENT, { detail: clamped }));
  };

  return [scale, setScale];
}

function useViewportFitMaxHeight(
  scrollBoxRef: React.RefObject<HTMLDivElement | null>,
  minHeightPx = 240
): number | undefined {
  const [maxHeight, setMaxHeight] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    const box = scrollBoxRef.current;
    if (!box) return;

    const scroller = box.closest('[data-capture-scroll="true"]') as HTMLElement | null;

    const compute = () => {
      const currentBox = scrollBoxRef.current;
      if (!currentBox) return;

      const boxRect = currentBox.getBoundingClientRect();
      let innerBottomInset = 0;
      let zoomFactor = 1;
      let cursor: HTMLElement | null = currentBox.parentElement;

      while (cursor && cursor !== scroller && cursor !== document.body) {
        const cs = window.getComputedStyle(cursor);
        innerBottomInset +=
          (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
        const z = parseFloat(cs.zoom);
        if (Number.isFinite(z) && z > 0 && z !== 1) {
          zoomFactor *= z;
        }
        cursor = cursor.parentElement;
      }

      let visualAvailable: number;
      if (scroller) {
        const scrollerRect = scroller.getBoundingClientRect();
        const scrollerCs = window.getComputedStyle(scroller);
        const scrollerBottomPad =
          (parseFloat(scrollerCs.paddingBottom) || 0) +
          (parseFloat(scrollerCs.borderBottomWidth) || 0);
        const topWithinScrollerContent = boxRect.top - scrollerRect.top + scroller.scrollTop;
        visualAvailable =
          scroller.clientHeight -
          topWithinScrollerContent -
          innerBottomInset * zoomFactor -
          scrollerBottomPad -
          4;
      } else {
        const topInDoc = boxRect.top + window.scrollY;
        visualAvailable = window.innerHeight - topInDoc - innerBottomInset * zoomFactor - 12;
      }

      const next = Math.max(minHeightPx, Math.floor(visualAvailable / zoomFactor));
      setMaxHeight((prev) => (prev !== undefined && Math.abs(prev - next) < 2 ? prev : next));
    };

    compute();

    let rafId = 0;
    const scheduleCompute = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        compute();
      });
    };

    const ro = new ResizeObserver(scheduleCompute);
    if (scroller) {
      ro.observe(scroller);
      if (scroller.firstElementChild) {
        ro.observe(scroller.firstElementChild);
      }
    } else {
      ro.observe(document.documentElement);
    }

    const catalogRoot = box.closest('.\\@container') as HTMLElement | null;
    if (catalogRoot) {
      ro.observe(catalogRoot);
      let cur: HTMLElement | null = box;
      while (cur && cur !== catalogRoot) {
        const parent: HTMLElement | null = cur.parentElement;
        if (parent) {
          Array.from(parent.children).forEach((child) => {
            if (child !== cur && !child.contains(box)) {
              ro.observe(child);
            }
          });
        }
        cur = parent;
      }
    }

    window.addEventListener('resize', scheduleCompute);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', scheduleCompute);
    };
  }, [scrollBoxRef, minHeightPx]);

  return maxHeight;
}

function TableZoomControl({
  scale,
  onChangeScale,
  language,
}: {
  scale: number;
  onChangeScale: (next: number) => void;
  language: AppLanguage;
}) {
  const zoomOutTitle = tr(language, {
    ru: 'Уменьшить масштаб таблицы',
    en: 'Zoom out table',
    it: 'Riduci zoom tabella',
    es: 'Reducir escala',
    de: 'Tabelle verkleinern',
  });
  const zoomInTitle = tr(language, {
    ru: 'Увеличить масштаб таблицы',
    en: 'Zoom in table',
    it: 'Aumenta zoom tabella',
    es: 'Ampliar escala',
    de: 'Tabelle vergrößern',
  });
  const zoomLabelTitle = tr(language, {
    ru: 'Масштаб таблицы',
    en: 'Table scale',
    it: 'Scala tabella',
    es: 'Escala de tabla',
    de: 'Tabellenmaßstab',
  });

  return (
    <div
      className="inline-flex items-center rounded border border-[#D2D0CE] bg-white overflow-hidden shrink-0"
      title={zoomLabelTitle}
    >
      <button
        type="button"
        onClick={() => onChangeScale(scale - 0.1)}
        disabled={scale <= 0.8}
        title={zoomOutTitle}
        aria-label={zoomOutTitle}
        className="flex h-[26px] w-[24px] items-center justify-center border-r border-[#E1DFDD] text-[#575955] hover:bg-[#FAF9F8] hover:text-[#181917] disabled:opacity-35 transition-colors"
      >
        <Minus className="h-3 w-3" />
      </button>
      <select
        value={scale.toFixed(1)}
        onChange={(e) => onChangeScale(Number(e.target.value))}
        aria-label={zoomLabelTitle}
        title={zoomLabelTitle}
        className="h-[26px] bg-transparent px-1.5 text-center font-mono text-[11px] font-medium text-[#181917] tabular-nums focus:outline-none hover:bg-[#FAF9F8] cursor-pointer"
      >
        {TABLE_SCALE_OPTIONS.map((opt) => (
          <option key={opt} value={opt.toFixed(1)}>
            {Math.round(opt * 100)}%
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => onChangeScale(scale + 0.1)}
        disabled={scale >= 1.6}
        title={zoomInTitle}
        aria-label={zoomInTitle}
        className="flex h-[26px] w-[24px] items-center justify-center border-l border-[#E1DFDD] text-[#575955] hover:bg-[#FAF9F8] hover:text-[#181917] disabled:opacity-35 transition-colors"
      >
        <Plus className="h-3 w-3" />
      </button>
    </div>
  );
}

function getSpreadsheetCellSurface(options: {
  isActiveCell: boolean;
  isRowSelected: boolean;
  isColSelected: boolean;
  isRowHighlighted: boolean;
  isColHighlighted: boolean;
  isMuted?: boolean;
  isAltRow?: boolean;
}): string {
  const {
    isActiveCell,
    isRowSelected,
    isColSelected,
    isRowHighlighted,
    isColHighlighted,
    isMuted = false,
    isAltRow = false,
  } = options;
  if (isActiveCell) {
    return 'bg-[var(--theme-accent)]/[0.15] ring-2 ring-inset ring-[var(--theme-accent)]';
  }
  if (isRowSelected || isColSelected) {
    return 'bg-[var(--theme-accent)]/[0.13]';
  }
  if (isRowHighlighted || isColHighlighted) {
    return 'bg-[var(--theme-accent)]/[0.075]';
  }
  if (isMuted) {
    return 'bg-[#FAF9F8]/75';
  }
  return isAltRow ? 'bg-[#FAF9F8]/60' : 'bg-white';
}

function copyTsvToClipboard(rows: (string | number)[][]): Promise<boolean> {
  const tsv = rows
    .map((r) =>
      r
        .map((cell) => {
          const s = String(cell ?? '').replace(/\r?\n/g, ' ').replace(/\t/g, ' ');
          return s;
        })
        .join('\t')
    )
    .join('\n');
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(tsv)
      .then(() => true)
      .catch(() => false);
  }
  return Promise.resolve(false);
}

/* ============================================================================
 * 1. FORMULA EXCEL SPREADSHEET (ProjectDetail -> Ingredients tab)
 * ============================================================================ */

interface FormulaExcelSheetProps {
  projectCode: string;
  projectTitle: string;
  components: FormulaComponent[];
  allComponentsCount: number;
  ingredients: Ingredient[];
  language: AppLanguage;
  currency: AppCurrency;
  activeConcentrateGrams: number;
  onUpdateComponent: (id: string, patch: Partial<FormulaComponent>) => void;
  onDeleteComponent: (id: string) => void;
  onAddComponent: (comp: FormulaComponent) => void;
  showPrices?: boolean;
  onToast?: (message: string) => void;
  externalWeightSort?: 'none' | 'desc' | 'asc';
  onWeightSortChange?: (next: 'none' | 'desc' | 'asc') => void;
}

type FormulaSortKey =
  | 'default'
  | 'name'
  | 'tier'
  | 'family'
  | 'dilution'
  | 'weight'
  | 'pure'
  | 'pctFormula'
  | 'pctConc'
  | 'ppt'
  | 'costPerGram'
  | 'lineCost';

export function FormulaExcelSheet({
  projectCode,
  projectTitle,
  components,
  ingredients,
  language,
  currency,
  activeConcentrateGrams,
  onUpdateComponent,
  onDeleteComponent,
  onAddComponent,
  showPrices = false,
  onToast,
  externalWeightSort,
  onWeightSortChange,
}: FormulaExcelSheetProps) {
  const [activeCell, setActiveCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const [selectionAxis, setSelectionAxis] = useState<SelectionAxis>('cell');
  const [tableScale, setTableScale] = useTableScale();
  const [sortKey, setSortKey] = useState<FormulaSortKey>(
    externalWeightSort && externalWeightSort !== 'none' ? 'weight' : 'default'
  );
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(
    externalWeightSort === 'asc' ? 'asc' : 'desc'
  );
  const [copiedFlag, setCopiedFlag] = useState(false);

  useEffect(() => {
    if (externalWeightSort === undefined) return;
    if (externalWeightSort === 'none') {
      setSortKey((prev) => (prev === 'weight' ? 'default' : prev));
    } else {
      setSortKey('weight');
      setSortDir(externalWeightSort);
    }
  }, [externalWeightSort]);
  const gridRef = useRef<HTMLTableElement>(null);
  const totalDataCols = showPrices ? 12 : 10;
  const noteColIdx = showPrices ? 11 : 9;

  const selectFormulaCell = (row: number, col: number) => {
    setActiveCell({ row, col });
    setSelectionAxis('cell');
  };

  const summary = useMemo(() => calculateFormulaSummary(components), [components]);
  const currencySym = getCurrencySymbol(currency);
  const gUnit = formatUnit('г', language);

  const enrichedRows = useMemo(() => {
    const totalW = summary.totalWeightGrams;
    const concW = summary.aromaticMixtureGrams;

    const list = components.map((comp) => {
      const weight = Math.max(0, comp.weightGrams);
      const dilution = Math.min(100, Math.max(0, comp.dilutionPercent));
      const pure = comp.tier === 'solvent' ? 0 : weight * (dilution / 100);
      const pctFormula = totalW > 0 ? (weight / totalW) * 100 : 0;
      const pctConc = comp.tier !== 'solvent' && concW > 0 ? (weight / concW) * 100 : 0;
      const ppt = totalW > 0 ? (weight / totalW) * 1000 : 0;
      const costPerGram = Math.max(0, comp.costPerGram || 0);
      const lineCost = weight * costPerGram;
      return { comp, weight, dilution, pure, pctFormula, pctConc, ppt, costPerGram, lineCost };
    });

    if (sortKey === 'default') return list;

    const tierRank: Record<NoteTier, number> = { top: 1, heart: 2, base: 3, solvent: 4 };
    const mul = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return a.comp.name.localeCompare(b.comp.name) * mul;
        case 'tier':
          return (tierRank[a.comp.tier] - tierRank[b.comp.tier]) * mul;
        case 'family':
          return a.comp.family.localeCompare(b.comp.family) * mul;
        case 'dilution':
          return (a.dilution - b.dilution) * mul;
        case 'weight':
          return (a.weight - b.weight) * mul;
        case 'pure':
          return (a.pure - b.pure) * mul;
        case 'pctFormula':
          return (a.pctFormula - b.pctFormula) * mul;
        case 'pctConc':
          return (a.pctConc - b.pctConc) * mul;
        case 'ppt':
          return (a.ppt - b.ppt) * mul;
        case 'costPerGram':
          return (a.costPerGram - b.costPerGram) * mul;
        case 'lineCost':
          return (a.lineCost - b.lineCost) * mul;
        default:
          return 0;
      }
    });
  }, [components, summary, sortKey, sortDir]);

  const toggleSort = (key: FormulaSortKey) => {
    if (sortKey === key) {
      if (sortDir === 'desc') {
        setSortDir('asc');
        if (key === 'weight') onWeightSortChange?.('asc');
      } else {
        setSortKey('default');
        if (key === 'weight') onWeightSortChange?.('none');
      }
    } else {
      const nextDir = key === 'name' || key === 'tier' || key === 'family' ? 'asc' : 'desc';
      setSortKey(key);
      setSortDir(nextDir);
      if (key === 'weight') {
        onWeightSortChange?.(nextDir);
      } else {
        onWeightSortChange?.('none');
      }
    }
  };

  const focusCell = (rowIdx: number, colIdx: number) => {
    const clampedRow = Math.max(0, Math.min(enrichedRows.length - 1, rowIdx));
    const clampedCol = Math.max(0, Math.min(totalDataCols - 1, colIdx));
    setActiveCell({ row: clampedRow, col: clampedCol });
    setSelectionAxis('cell');
    const el = gridRef.current?.querySelector<HTMLElement>(
      `[data-cell="${clampedRow}-${clampedCol}"]`
    );
    if (el) {
      el.focus();
      if (el instanceof HTMLInputElement && el.type !== 'number') {
        el.select();
      }
    }
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLElement>,
    rowIdx: number,
    colIdx: number,
    isSelect = false,
    allowHorizontalArrows = false
  ) => {
    if (e.key === 'Escape') {
      setSelectionAxis('cell');
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      focusCell(e.shiftKey ? rowIdx - 1 : rowIdx + 1, colIdx);
    } else if (!isSelect && e.key === 'ArrowDown') {
      e.preventDefault();
      focusCell(rowIdx + 1, colIdx);
    } else if (!isSelect && e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(rowIdx - 1, colIdx);
    } else if (allowHorizontalArrows && e.key === 'ArrowRight') {
      e.preventDefault();
      focusCell(rowIdx, colIdx + 1);
    } else if (allowHorizontalArrows && e.key === 'ArrowLeft') {
      e.preventDefault();
      focusCell(rowIdx, colIdx - 1);
    }
  };

  const handleAddEmptyRow = () => {
    const nextRowIndex = enrichedRows.length;
    onAddComponent({
      id: generateId('fc'),
      name: '',
      tier: 'heart',
      family: 'woody',
      dilutionPercent: 100,
      weightGrams: 0.5,
      costPerGram: 0,
      note: '',
    });
    window.setTimeout(() => focusCell(nextRowIndex, 0), 40);
  };

  const handleCopyTsv = async () => {
    const headers = [
      tr(language, { ru: 'Компонент', en: 'Component', it: 'Componente', es: 'Componente', de: 'Komponente' }),
      tr(language, { ru: 'Нота', en: 'Tier', it: 'Nota', es: 'Nota', de: 'Note' }),
      tr(language, { ru: 'Семейство', en: 'Family', it: 'Famiglia', es: 'Familia', de: 'Familie' }),
      tr(language, { ru: 'Разведение %', en: 'Dilution %', it: 'Diluizione %', es: 'Dilución %', de: 'Verdünn. %' }),
      `${tr(language, { ru: 'Вес', en: 'Weight', it: 'Peso', es: 'Peso', de: 'Gewicht' })} (${gUnit})`,
      `${tr(language, { ru: 'Чистое', en: 'Pure', it: 'Puro', es: 'Puro', de: 'Rein' })} (${gUnit})`,
      tr(language, { ru: 'Доля %', en: 'Formula %', it: 'Formula %', es: 'Fórmula %', de: 'Formel %' }),
      tr(language, { ru: 'Конц. %', en: 'Conc. %', it: 'Conc. %', es: 'Conc. %', de: 'Konz. %' }),
      '‰ (PPT)',
      ...(showPrices
        ? [
            `${tr(language, { ru: 'Цена', en: 'Price', it: 'Prezzo', es: 'Precio', de: 'Preis' })}/${gUnit}`,
            tr(language, { ru: 'Сумма', en: 'Cost', it: 'Costo', es: 'Coste', de: 'Kosten' }),
          ]
        : []),
      tr(language, { ru: 'Примечание', en: 'Note', it: 'Note', es: 'Nota', de: 'Notiz' }),
    ];

    const body = enrichedRows.map((r) => [
      r.comp.name,
      getNoteTierLabel(r.comp.tier, language),
      getOlfactoryFamilyLabel(r.comp.family, language),
      r.dilution.toFixed(1),
      r.weight.toFixed(3),
      r.pure.toFixed(3),
      r.pctFormula.toFixed(2),
      r.comp.tier === 'solvent' ? '—' : r.pctConc.toFixed(2),
      r.ppt.toFixed(1),
      ...(showPrices ? [r.costPerGram.toFixed(2), r.lineCost.toFixed(2)] : []),
      r.comp.note || '',
    ]);

    const totals = [
      tr(language, { ru: 'ИТОГО', en: 'TOTAL', it: 'TOTALE', es: 'TOTAL', de: 'SUMME' }),
      '',
      '',
      '',
      summary.totalWeightGrams.toFixed(3),
      summary.pureAromaticGrams.toFixed(3),
      summary.totalWeightGrams > 0 ? '100.00' : '0.00',
      summary.aromaticMixtureGrams > 0 ? '100.00' : '0.00',
      summary.totalWeightGrams > 0 ? '1000.0' : '0.0',
      ...(showPrices ? ['', summary.totalFormulaCost.toFixed(2)] : []),
      '',
    ];

    const ok = await copyTsvToClipboard([headers, ...body, totals]);
    if (ok) {
      setCopiedFlag(true);
      window.setTimeout(() => setCopiedFlag(false), 1800);
      onToast?.(
        tr(language, {
          ru: 'Таблица скопирована — можно вставить напрямую в Excel (Ctrl+V)',
          en: 'Sheet copied — paste directly into Excel (Ctrl+V)',
          it: 'Tabella copiata — incolla in Excel (Ctrl+V)',
          es: 'Tabla copiada — pega en Excel (Ctrl+V)',
          de: 'Tabelle kopiert — direkt in Excel einfügen (Strg+V)',
        })
      );
    }
  };

  const handleExportXlsx = () => {
    const headerRow = [
      tr(language, { ru: 'Компонент', en: 'Component', it: 'Componente', es: 'Componente', de: 'Komponente' }),
      tr(language, { ru: 'Нота', en: 'Tier', it: 'Nota', es: 'Nota', de: 'Note' }),
      tr(language, { ru: 'Семейство', en: 'Family', it: 'Famiglia', es: 'Familia', de: 'Familie' }),
      tr(language, { ru: 'Разведение %', en: 'Dilution %', it: 'Diluizione %', es: 'Dilución %', de: 'Verdünn. %' }),
      `${tr(language, { ru: 'Вес', en: 'Weight', it: 'Peso', es: 'Peso', de: 'Gewicht' })} (${gUnit})`,
      `${tr(language, { ru: 'Чистое', en: 'Pure', it: 'Puro', es: 'Puro', de: 'Rein' })} (${gUnit})`,
      tr(language, { ru: 'Доля %', en: 'Formula %', it: 'Formula %', es: 'Fórmula %', de: 'Formel %' }),
      tr(language, { ru: 'Конц. %', en: 'Conc. %', it: 'Conc. %', es: 'Conc. %', de: 'Konz. %' }),
      '‰ (PPT)',
      ...(showPrices
        ? [
            `${tr(language, { ru: 'Цена', en: 'Price', it: 'Prezzo', es: 'Precio', de: 'Preis' })}/${gUnit}`,
            tr(language, { ru: 'Сумма', en: 'Cost', it: 'Costo', es: 'Coste', de: 'Kosten' }),
          ]
        : []),
      tr(language, { ru: 'Примечание', en: 'Note', it: 'Note', es: 'Nota', de: 'Notiz' }),
    ];

    const aoa: (string | number | { f: string; v?: number })[][] = [headerRow];
    const lastDataExcelRow = enrichedRows.length + 1;
    const sumExcelRow = lastDataExcelRow + 1;

    enrichedRows.forEach((r, idx) => {
      const er = idx + 2;
      aoa.push([
        r.comp.name,
        getNoteTierLabel(r.comp.tier, language),
        getOlfactoryFamilyLabel(r.comp.family, language),
        Number(r.dilution.toFixed(2)),
        Number(r.weight.toFixed(3)),
        r.comp.tier === 'solvent' ? 0 : { f: `E${er}*(D${er}/100)`, v: Number(r.pure.toFixed(4)) },
        { f: `IF($E$${sumExcelRow}>0,E${er}/$E$${sumExcelRow}*100,0)`, v: Number(r.pctFormula.toFixed(2)) },
        r.comp.tier === 'solvent' ? 0 : Number(r.pctConc.toFixed(2)),
        { f: `IF($E$${sumExcelRow}>0,E${er}/$E$${sumExcelRow}*1000,0)`, v: Number(r.ppt.toFixed(1)) },
        ...(showPrices
          ? [
              Number(r.costPerGram.toFixed(2)),
              { f: `E${er}*J${er}`, v: Number(r.lineCost.toFixed(2)) },
            ]
          : []),
        r.comp.note || '',
      ]);
    });

    if (enrichedRows.length > 0) {
      aoa.push([
        tr(language, { ru: 'ИТОГО', en: 'TOTAL', it: 'TOTALE', es: 'TOTAL', de: 'SUMME' }),
        '',
        '',
        '',
        { f: `SUM(E2:E${lastDataExcelRow})`, v: Number(summary.totalWeightGrams.toFixed(3)) },
        { f: `SUM(F2:F${lastDataExcelRow})`, v: Number(summary.pureAromaticGrams.toFixed(3)) },
        { f: `SUM(G2:G${lastDataExcelRow})`, v: 100 },
        Number((activeConcentrateGrams > 0 ? (summary.aromaticMixtureGrams / activeConcentrateGrams) * 100 : 0).toFixed(1)),
        { f: `SUM(I2:I${lastDataExcelRow})`, v: 1000 },
        ...(showPrices
          ? [
              '',
              { f: `SUM(K2:K${lastDataExcelRow})`, v: Number(summary.totalFormulaCost.toFixed(2)) },
            ]
          : []),
        '',
      ]);
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
      { wch: 28 },
      { wch: 14 },
      { wch: 14 },
      { wch: 12 },
      { wch: 11 },
      { wch: 11 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
      ...(showPrices ? [{ wch: 11 }, { wch: 12 }] : []),
      { wch: 24 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, (projectCode || 'Formula').slice(0, 31));
    const safeFile = `${projectCode || 'formula'}-${projectTitle || 'sheet'}`
      .replace(/[^\wа-яА-ЯёЁ-]+/g, '_')
      .slice(0, 48);
    void saveWorkbookFile(wb, `${safeFile}-${todayIsoDate()}.xlsx`);
  };

  // Build Formula Bar display text for active cell / row / column
  const safeActiveRow =
    enrichedRows.length > 0 ? Math.min(activeCell.row, enrichedRows.length - 1) : 0;
  const activeRow = enrichedRows[safeActiveRow];
  const safeActiveCol = Math.min(activeCell.col, totalDataCols - 1);
  const activeColLetter = COL_LETTERS[safeActiveCol] || 'A';
  const activeCoord =
    enrichedRows.length === 0
      ? 'A1'
      : selectionAxis === 'row'
        ? `${safeActiveRow + 2}:${safeActiveRow + 2}`
        : selectionAxis === 'col'
          ? `${activeColLetter}:${activeColLetter}`
          : `${activeColLetter}${safeActiveRow + 2}`;

  const formulaColumnTitles = useMemo(
    () => [
      tr(language, { ru: 'Компонент', en: 'Component', it: 'Componente', es: 'Componente', de: 'Komponente' }),
      tr(language, { ru: 'Нота', en: 'Tier', it: 'Nota', es: 'Nota', de: 'Note' }),
      tr(language, { ru: 'Семейство', en: 'Family', it: 'Famiglia', es: 'Familia', de: 'Familie' }),
      tr(language, { ru: 'Разведение %', en: 'Dilution %', it: 'Diluizione %', es: 'Dilución %', de: 'Verdünn. %' }),
      tr(language, { ru: `Вес (${gUnit})`, en: `Weight (${gUnit})`, it: `Peso (${gUnit})`, es: `Peso (${gUnit})`, de: `Gewicht (${gUnit})` }),
      tr(language, { ru: `Чистое (${gUnit})`, en: `Pure (${gUnit})`, it: `Puro (${gUnit})`, es: `Puro (${gUnit})`, de: `Rein (${gUnit})` }),
      '%',
      tr(language, { ru: 'Конц.%', en: 'Conc.%', it: 'Conc.%', es: 'Conc.%', de: 'Konz.%' }),
      '‰',
      ...(showPrices
        ? [
            `${currencySym}/${gUnit}`,
            tr(language, { ru: 'Сумма', en: 'Cost', it: 'Costo', es: 'Coste', de: 'Kosten' }),
          ]
        : []),
      tr(language, { ru: 'Примечание', en: 'Note', it: 'Note', es: 'Nota', de: 'Notiz' }),
    ],
    [language, gUnit, showPrices, currencySym]
  );

  const formulaBarDisplay = useMemo(() => {
    if (!activeRow) {
      return tr(language, {
        ru: 'Выберите ячейку или нажмите «+ Строка» для ввода формулы',
        en: 'Select a cell or click "+ Row" to enter formula components',
        it: 'Seleziona una cella o clicca "+ Riga"',
        es: 'Selecciona una celda o pulsa "+ Fila"',
        de: 'Zelle wählen oder "+ Zeile" klicken',
      });
    }
    if (selectionAxis === 'row') {
      return `${tr(language, { ru: 'Строка', en: 'Row', it: 'Riga', es: 'Fila', de: 'Zeile' })} ${safeActiveRow + 2}: ${activeRow.comp.name || '—'} · ${activeRow.weight.toFixed(3)} ${gUnit} · ${formatPercent(activeRow.pctFormula, 2)}`;
    }
    if (selectionAxis === 'col') {
      const colName = formulaColumnTitles[safeActiveCol] || activeColLetter;
      const colPrefix = `${tr(language, { ru: 'Столбец', en: 'Column', it: 'Colonna', es: 'Columna', de: 'Spalte' })} ${activeColLetter}: ${colName}`;
      if (safeActiveCol === 4) return `${colPrefix} · Σ ${summary.totalWeightGrams.toFixed(3)} ${gUnit}`;
      if (safeActiveCol === 5) return `${colPrefix} · Σ ${summary.pureAromaticGrams.toFixed(3)} ${gUnit}`;
      if (showPrices && safeActiveCol === 10) {
        return `${colPrefix} · Σ ${formatCurrencyDecimal(summary.totalFormulaCost, language, currency)}`;
      }
      return `${colPrefix} · ${enrichedRows.length}`;
    }
    const er = safeActiveRow + 2;
    const sumR = enrichedRows.length + 2;
    if (safeActiveCol === noteColIdx) {
      return activeRow.comp.note || '—';
    }
    switch (safeActiveCol) {
      case 0:
        return activeRow.comp.name || '—';
      case 1:
        return getNoteTierLabel(activeRow.comp.tier, language);
      case 2:
        return getOlfactoryFamilyLabel(activeRow.comp.family, language);
      case 3:
        return `${activeRow.dilution}%`;
      case 4:
        return `${activeRow.weight} ${gUnit}`;
      case 5:
        return activeRow.comp.tier === 'solvent'
          ? `0 (${getNoteTierLabel('solvent', language)})`
          : `=E${er}*(D${er}/100)  →  ${activeRow.pure.toFixed(3)} ${gUnit}`;
      case 6:
        return `=E${er}/$E$${sumR}*100  →  ${formatPercent(activeRow.pctFormula, 2)}`;
      case 7:
        return activeRow.comp.tier === 'solvent'
          ? '—'
          : `=E${er}/SUM_CONC*100  →  ${formatPercent(activeRow.pctConc, 2)}`;
      case 8:
        return `=E${er}/$E$${sumR}*1000  →  ${activeRow.ppt.toFixed(1)} ‰`;
      case 9:
        return `${activeRow.costPerGram} ${currencySym}/${gUnit}`;
      case 10:
        return `=E${er}*J${er}  →  ${formatCurrencyDecimal(activeRow.lineCost, language, currency)}`;
      default:
        return '';
    }
  }, [
    activeRow,
    selectionAxis,
    safeActiveRow,
    safeActiveCol,
    activeColLetter,
    formulaColumnTitles,
    summary,
    noteColIdx,
    enrichedRows.length,
    language,
    gUnit,
    showPrices,
    currencySym,
    currency,
  ]);

  const renderSortIcon = (key: FormulaSortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-[0.95em] w-[0.95em] opacity-35 shrink-0" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-[0.95em] w-[0.95em] text-[var(--theme-accent)] shrink-0" />
    ) : (
      <ArrowDown className="h-[0.95em] w-[0.95em] text-[var(--theme-accent)] shrink-0" />
    );
  };

  const cellHighlight = (r: number, c: number, isMuted = false) =>
    getSpreadsheetCellSurface({
      isActiveCell: selectionAxis === 'cell' && safeActiveRow === r && safeActiveCol === c,
      isRowSelected: selectionAxis === 'row' && safeActiveRow === r,
      isColSelected: selectionAxis === 'col' && safeActiveCol === c,
      isRowHighlighted: safeActiveRow === r,
      isColHighlighted: safeActiveCol === c,
      isMuted,
      isAltRow: r % 2 === 1,
    });

  const colHeaderSurface = (c: number, isMuted = false) => {
    if (enrichedRows.length === 0) return isMuted ? 'bg-[#F8F8F7]' : '';
    if (selectionAxis === 'col' && safeActiveCol === c) {
      return 'bg-[var(--theme-accent)]/[0.16] text-[#181917]';
    }
    if (safeActiveCol === c) {
      return 'bg-[var(--theme-accent)]/[0.08] text-[#181917]';
    }
    return isMuted ? 'bg-[#F8F8F7]' : '';
  };

  const tableFontPx = (BASE_TABLE_FONT_PX * tableScale).toFixed(1);
  const formulaColWidths = useMemo(
    () => [
      210, // name
      112, // tier
      122, // family
      80, // dilution
      94, // weight
      88, // pure
      76, // pctFormula
      84, // pctConc
      76, // ppt
      ...(showPrices ? [86, 94] : []),
      165, // note
    ],
    [showPrices]
  );
  const formulaMinWidthPx = useMemo(
    () =>
      Math.round(
        (36 + 40 + formulaColWidths.reduce((s, w) => s + w, 0)) * tableScale
      ),
    [formulaColWidths, tableScale]
  );

  const datalistId = `excel-ing-suggest-${projectCode}`;

  return (
    <div className="flex flex-col bg-white">
      {/* Excel Formula Bar & Quick Sheet Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D2D0CE] bg-[#F3F2F1] px-2.5 py-1.5">
        <div className="flex items-center min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white overflow-hidden">
          <div className="w-14 shrink-0 border-r border-[#E1DFDD] bg-[#FAF9F8] px-2 py-1 text-center font-mono text-[11px] font-semibold text-[#181917] tabular-nums select-none">
            {activeCoord}
          </div>
          <div className="px-2 py-1 border-r border-[#E1DFDD] font-mono italic text-[11px] font-semibold text-[#6B6D68] select-none">
            fx
          </div>
          <div className="min-w-0 flex-1 truncate px-2.5 py-1 font-mono text-[11.5px] text-[#181917] tabular-nums">
            {formulaBarDisplay}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <TableZoomControl
            scale={tableScale}
            onChangeScale={setTableScale}
            language={language}
          />
          <button
            type="button"
            onClick={handleAddEmptyRow}
            className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
            <span>
              {tr(language, {
                ru: 'Строка',
                en: 'Add Row',
                it: 'Riga',
                es: 'Fila',
                de: 'Zeile',
              })}
            </span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopyTsv()}
            disabled={enrichedRows.length === 0}
            className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:bg-[#FAF9F8] disabled:opacity-45 transition-colors whitespace-nowrap"
            title={tr(language, {
              ru: 'Скопировать в буфер обмена (TSV) для вставки в Excel / Google Sheets',
              en: 'Copy as TSV to paste directly into Excel / Google Sheets',
              it: 'Copia come TSV per Excel / Google Sheets',
              es: 'Copiar como TSV para Excel / Google Sheets',
              de: 'Als TSV für Excel / Google Sheets kopieren',
            })}
          >
            {copiedFlag ? (
              <Check className="h-3.5 w-3.5 text-[#15803D]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#575955]" />
            )}
            <span className="hidden sm:inline">
              {copiedFlag
                ? tr(language, { ru: 'Скопировано', en: 'Copied', it: 'Copiato', es: 'Copiado', de: 'Kopiert' })
                : tr(language, { ru: 'Копировать', en: 'Copy TSV', it: 'Copia', es: 'Copiar', de: 'Kopieren' })}
            </span>
          </button>
          <button
            type="button"
            onClick={handleExportXlsx}
            disabled={enrichedRows.length === 0}
            className="inline-flex items-center gap-1 rounded bg-[var(--theme-accent)] px-2.5 py-1 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>.xlsx</span>
          </button>
        </div>
      </div>

      {/* Autocomplete datalist from studio ingredients */}
      <datalist id={datalistId}>
        {ingredients.map((ing) => (
          <option key={ing.id} value={ing.name} />
        ))}
      </datalist>

      {/* Spreadsheet Grid */}
      <div className="overflow-x-auto max-h-[68vh]">
        <table
          ref={gridRef}
          style={{ fontSize: `${tableFontPx}px`, minWidth: `${formulaMinWidthPx}px` }}
          className="w-full table-fixed border-collapse select-none"
        >
          <colgroup>
            <col style={{ width: `${Math.round(36 * tableScale)}px` }} />
            {formulaColWidths.map((w, idx) => (
              <col
                key={`fcol-${idx}`}
                style={idx === 0 ? undefined : { width: `${Math.round(w * tableScale)}px` }}
              />
            ))}
            <col style={{ width: `${Math.round(40 * tableScale)}px` }} />
          </colgroup>
          <thead className="sticky top-0 z-20">
            {/* Row 0: Classic Excel Column Letters */}
            <tr className="bg-[#F3F2F1] text-[0.82em] font-mono text-[#787A74]">
              <th
                onClick={() => setSelectionAxis('cell')}
                className="border-b border-r border-[#D2D0CE] bg-[#EAEAE6] py-[0.3em] text-center font-normal cursor-pointer"
                title={tr(language, { ru: 'Сбросить выделение строки/столбца', en: 'Reset row/column selection', it: 'Ripristina selezione', es: 'Restablecer selección', de: 'Auswahl zurücksetzen' })}
              >
                #
              </th>
              {COL_LETTERS.slice(0, totalDataCols).map((letter, idx) => {
                const isColSel = selectionAxis === 'col' && safeActiveCol === idx && enrichedRows.length > 0;
                const isColActive = safeActiveCol === idx && enrichedRows.length > 0;
                return (
                  <th
                    key={letter}
                    onClick={() => {
                      if (enrichedRows.length === 0) return;
                      if (selectionAxis === 'col' && safeActiveCol === idx) {
                        setSelectionAxis('cell');
                      } else {
                        setActiveCell((prev) => ({ row: prev.row, col: idx }));
                        setSelectionAxis('col');
                      }
                    }}
                    title={tr(language, { ru: `Выделить столбец ${letter}`, en: `Select column ${letter}`, it: `Seleziona colonna ${letter}`, es: `Seleccionar columna ${letter}`, de: `Spalte ${letter} auswählen` })}
                    className={`border-b border-r border-[#D2D0CE] py-[0.25em] text-center font-medium cursor-pointer transition-colors ${
                      isColSel
                        ? 'bg-[var(--theme-accent)] text-white font-bold'
                        : isColActive
                          ? 'bg-[var(--theme-accent)]/[0.16] text-[var(--theme-accent)] font-bold'
                          : 'hover:bg-[#E4E4E0]'
                    }`}
                  >
                    {letter}
                  </th>
                );
              })}
              <th className="border-b border-[#D2D0CE] bg-[#EAEAE6]" />
            </tr>

            {/* Row 1: Column Titles with Sort Triggers */}
            <tr className="bg-[#FAF9F8] text-[0.92em] font-semibold text-[#323130]">
              <th className="border-b-2 border-r border-[#D2D0CE] bg-[#F3F2F1] py-[0.42em] text-center font-mono text-[0.86em] text-[#787A74]">
                1
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 text-left ${colHeaderSurface(0)}`}>
                <button
                  type="button"
                  onClick={() => toggleSort('name')}
                  className="flex w-full items-center justify-between gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]"
                >
                  <span className="truncate">{tr(language, { ru: 'Компонент', en: 'Component', it: 'Componente', es: 'Componente', de: 'Komponente' })}</span>
                  {renderSortIcon('name')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 text-left ${colHeaderSurface(1)}`}>
                <button
                  type="button"
                  onClick={() => toggleSort('tier')}
                  className="flex w-full items-center justify-between gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]"
                >
                  <span className="truncate">{tr(language, { ru: 'Нота', en: 'Tier', it: 'Nota', es: 'Nota', de: 'Note' })}</span>
                  {renderSortIcon('tier')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 text-left ${colHeaderSurface(2)}`}>
                <button
                  type="button"
                  onClick={() => toggleSort('family')}
                  className="flex w-full items-center justify-between gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]"
                >
                  <span className="truncate">{tr(language, { ru: 'Семейство', en: 'Family', it: 'Famiglia', es: 'Familia', de: 'Familie' })}</span>
                  {renderSortIcon('family')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 text-right ${colHeaderSurface(3)}`}>
                <button
                  type="button"
                  onClick={() => toggleSort('dilution')}
                  className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]"
                >
                  <span className="truncate">{tr(language, { ru: 'Разв.%', en: 'Dil.%', it: 'Dil.%', es: 'Dil.%', de: 'Verd.%' })}</span>
                  {renderSortIcon('dilution')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 text-right ${colHeaderSurface(4)}`}>
                <button
                  type="button"
                  onClick={() => toggleSort('weight')}
                  className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]"
                >
                  <span className="truncate">{tr(language, { ru: `Вес (${gUnit})`, en: `Wt (${gUnit})`, it: `Peso (${gUnit})`, es: `Peso (${gUnit})`, de: `Gew (${gUnit})` })}</span>
                  {renderSortIcon('weight')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 text-right ${colHeaderSurface(5, true)}`}>
                <button
                  type="button"
                  onClick={() => toggleSort('pure')}
                  className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]"
                >
                  <span className="truncate">{tr(language, { ru: `Чист.(${gUnit})`, en: `Pure(${gUnit})`, it: `Puro(${gUnit})`, es: `Puro(${gUnit})`, de: `Rein(${gUnit})` })}</span>
                  {renderSortIcon('pure')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 text-right ${colHeaderSurface(6, true)}`}>
                <button
                  type="button"
                  onClick={() => toggleSort('pctFormula')}
                  className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]"
                >
                  <span>%</span>
                  {renderSortIcon('pctFormula')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 text-right ${colHeaderSurface(7, true)}`}>
                <button
                  type="button"
                  onClick={() => toggleSort('pctConc')}
                  className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]"
                >
                  <span className="truncate">{tr(language, { ru: 'Конц.%', en: 'Conc.%', it: 'Conc.%', es: 'Conc.%', de: 'Konz.%' })}</span>
                  {renderSortIcon('pctConc')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 text-right ${colHeaderSurface(8, true)}`}>
                <button
                  type="button"
                  onClick={() => toggleSort('ppt')}
                  className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]"
                >
                  <span>‰</span>
                  {renderSortIcon('ppt')}
                </button>
              </th>
              {showPrices && (
                <>
                  <th className={`border-b-2 border-r border-[#D2D0CE] p-0 text-right ${colHeaderSurface(9)}`}>
                    <button
                      type="button"
                      onClick={() => toggleSort('costPerGram')}
                      className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]"
                    >
                      <span className="truncate">{currencySym}/{gUnit}</span>
                      {renderSortIcon('costPerGram')}
                    </button>
                  </th>
                  <th className={`border-b-2 border-r border-[#D2D0CE] p-0 text-right ${colHeaderSurface(10, true)}`}>
                    <button
                      type="button"
                      onClick={() => toggleSort('lineCost')}
                      className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]"
                    >
                      <span className="truncate">{tr(language, { ru: 'Сумма', en: 'Cost', it: 'Costo', es: 'Coste', de: 'Kosten' })}</span>
                      {renderSortIcon('lineCost')}
                    </button>
                  </th>
                </>
              )}
              <th className={`border-b-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.42em] text-left truncate ${colHeaderSurface(noteColIdx)}`}>
                {tr(language, { ru: 'Примечание', en: 'Note', it: 'Note', es: 'Nota', de: 'Notiz' })}
              </th>
              <th className="border-b-2 border-[#D2D0CE] bg-[#F3F2F1]" />
            </tr>
          </thead>

          <tbody>
            {enrichedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={showPrices ? 14 : 12}
                  className="border-b border-[#E1DFDD] py-10 text-center text-[1em] text-[#6B6D68]"
                >
                  {tr(language, {
                    ru: 'В таблице пока нет строк. Нажмите «+ Строка», чтобы начать ввод формулы.',
                    en: 'No rows yet. Click "+ Add Row" to start entering formula data.',
                    it: 'Nessuna riga. Clicca "+ Riga" per iniziare.',
                    es: 'Sin filas aún. Pulsa "+ Fila" para empezar.',
                    de: 'Noch keine Zeilen. Klicken Sie auf "+ Zeile".',
                  })}
                </td>
              </tr>
            ) : (
              enrichedRows.map((row, rowIdx) => {
                const isRowSel = selectionAxis === 'row' && safeActiveRow === rowIdx;
                const isRowAct = safeActiveRow === rowIdx;
                return (
                <tr key={row.comp.id} className="group">
                  {/* Row Number Gutter */}
                  <td
                    onClick={() => {
                      if (selectionAxis === 'row' && safeActiveRow === rowIdx) {
                        setSelectionAxis('cell');
                      } else {
                        setActiveCell((prev) => ({ row: rowIdx, col: prev.col }));
                        setSelectionAxis('row');
                      }
                    }}
                    title={tr(language, { ru: `Выделить строку ${rowIdx + 2}`, en: `Select row ${rowIdx + 2}`, it: `Seleziona riga ${rowIdx + 2}`, es: `Seleccionar fila ${rowIdx + 2}`, de: `Zeile ${rowIdx + 2} auswählen` })}
                    className={`border-b border-r border-[#E1DFDD] text-center font-mono text-[0.86em] tabular-nums select-none cursor-pointer transition-colors ${
                      isRowSel
                        ? 'bg-[var(--theme-accent)] text-white font-bold'
                        : isRowAct
                          ? 'bg-[var(--theme-accent)]/[0.16] text-[var(--theme-accent)] font-bold'
                          : 'bg-[#F3F2F1] text-[#787A74] hover:bg-[#E4E4E0]'
                    }`}
                  >
                    {rowIdx + 2}
                  </td>

                  {/* Col A: Name */}
                  <td
                    onClick={() => selectFormulaCell(rowIdx, 0)}
                    className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 0)}`}
                  >
                    <input
                      type="text"
                      size={1}
                      list={datalistId}
                      data-cell={`${rowIdx}-0`}
                      value={row.comp.name}
                      title={row.comp.name}
                      onFocus={() => selectFormulaCell(rowIdx, 0)}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 0)}
                      onChange={(e) => {
                        const val = e.target.value;
                        const matched = ingredients.find(
                          (i) => i.name.toLowerCase() === val.trim().toLowerCase()
                        );
                        if (matched) {
                          const costPerG = getIngredientCostPerGram(matched);
                          onUpdateComponent(row.comp.id, {
                            name: matched.name,
                            ingredientId: matched.id,
                            tier: matched.tier,
                            family: matched.family,
                            dilutionPercent: matched.dilutionPercent,
                            costPerGram: Number(costPerG.toFixed(2)),
                          });
                        } else {
                          onUpdateComponent(row.comp.id, { name: val });
                        }
                      }}
                      placeholder={tr(language, {
                        ru: 'Введите компонент...',
                        en: 'Component name...',
                        it: 'Nome componente...',
                        es: 'Componente...',
                        de: 'Komponente...',
                      })}
                      className="w-full min-w-0 bg-transparent px-[0.55em] py-[0.42em] text-[1em] font-medium text-[#181917] placeholder:text-[#8B8D87] focus:outline-none"
                    />
                  </td>

                  {/* Col B: Tier */}
                  <td
                    onClick={() => selectFormulaCell(rowIdx, 1)}
                    className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 1)}`}
                  >
                    <select
                      data-cell={`${rowIdx}-1`}
                      value={row.comp.tier}
                      onFocus={() => selectFormulaCell(rowIdx, 1)}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 1, true)}
                      onChange={(e) =>
                        onUpdateComponent(row.comp.id, { tier: e.target.value as NoteTier })
                      }
                      className="w-full min-w-0 bg-transparent px-[0.4em] py-[0.42em] text-[0.96em] text-[#323130] focus:outline-none"
                    >
                      {NOTE_TIERS.map((tier) => (
                        <option key={tier} value={tier}>
                          {getNoteTierShort(tier, language)}
                        </option>
                      ))}
                    </select>
                  </td>

                  {/* Col C: Family */}
                  <td
                    onClick={() => selectFormulaCell(rowIdx, 2)}
                    className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 2)}`}
                  >
                    <select
                      data-cell={`${rowIdx}-2`}
                      value={row.comp.family}
                      onFocus={() => selectFormulaCell(rowIdx, 2)}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 2, true)}
                      onChange={(e) =>
                        onUpdateComponent(row.comp.id, {
                          family: e.target.value as OlfactoryFamilyKey,
                        })
                      }
                      className="w-full min-w-0 bg-transparent px-[0.4em] py-[0.42em] text-[0.96em] text-[#323130] focus:outline-none"
                    >
                      {OLFACTORY_FAMILIES.map((fam) => (
                        <option key={fam.key} value={fam.key}>
                          {getOlfactoryFamilyLabel(fam.key, language)}
                        </option>
                      ))}
                    </select>
                  </td>

                  {/* Col D: Dilution % */}
                  <td
                    onClick={() => selectFormulaCell(rowIdx, 3)}
                    className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 3)}`}
                  >
                    <NumericDraftInput
                      showStepper
                      min={0}
                      max={100}
                      step={1}
                      shiftStep={10}
                      data-cell={`${rowIdx}-3`}
                      value={row.comp.dilutionPercent}
                      onFocus={() => selectFormulaCell(rowIdx, 3)}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 3)}
                      onChangeNumber={(nextVal) =>
                        onUpdateComponent(row.comp.id, {
                          dilutionPercent: Math.min(100, Math.max(0, nextVal)),
                        })
                      }
                      className="w-full bg-transparent pl-[0.45em] pr-[0.2em] py-[0.42em] text-right font-mono text-[0.96em] text-[#181917] tabular-nums focus:outline-none"
                    />
                  </td>

                  {/* Col E: Weight g */}
                  <td
                    onClick={() => selectFormulaCell(rowIdx, 4)}
                    className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 4)}`}
                  >
                    <NumericDraftInput
                      showStepper
                      min={0}
                      step={0.01}
                      shiftStep={0.1}
                      data-cell={`${rowIdx}-4`}
                      value={row.comp.weightGrams}
                      onFocus={() => selectFormulaCell(rowIdx, 4)}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 4)}
                      onChangeNumber={(nextVal) =>
                        onUpdateComponent(row.comp.id, {
                          weightGrams: Math.max(0, nextVal),
                        })
                      }
                      className="w-full bg-transparent pl-[0.45em] pr-[0.2em] py-[0.42em] text-right font-mono text-[0.96em] font-semibold text-[var(--theme-accent)] tabular-nums focus:outline-none"
                    />
                  </td>

                  {/* Col F: Pure Active (computed) */}
                  <td
                    tabIndex={0}
                    data-cell={`${rowIdx}-5`}
                    onFocus={() => selectFormulaCell(rowIdx, 5)}
                    onClick={() => selectFormulaCell(rowIdx, 5)}
                    onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 5, false, true)}
                    className={`overflow-hidden truncate border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.42em] text-right font-mono text-[0.95em] text-[#575955] tabular-nums focus:outline-none ${cellHighlight(rowIdx, 5, true)}`}
                  >
                    {row.comp.tier === 'solvent' ? '—' : row.pure.toFixed(3)}
                  </td>

                  {/* Col G: % of Formula (computed) */}
                  <td
                    tabIndex={0}
                    data-cell={`${rowIdx}-6`}
                    onFocus={() => selectFormulaCell(rowIdx, 6)}
                    onClick={() => selectFormulaCell(rowIdx, 6)}
                    onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 6, false, true)}
                    className={`overflow-hidden truncate border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.42em] text-right font-mono text-[0.95em] text-[#323130] tabular-nums focus:outline-none ${cellHighlight(rowIdx, 6, true)}`}
                  >
                    {row.pctFormula.toFixed(2)}%
                  </td>

                  {/* Col H: % of Concentrate (computed) */}
                  <td
                    tabIndex={0}
                    data-cell={`${rowIdx}-7`}
                    onFocus={() => selectFormulaCell(rowIdx, 7)}
                    onClick={() => selectFormulaCell(rowIdx, 7)}
                    onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 7, false, true)}
                    className={`overflow-hidden truncate border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.42em] text-right font-mono text-[0.95em] text-[#323130] tabular-nums focus:outline-none ${cellHighlight(rowIdx, 7, true)}`}
                  >
                    {row.comp.tier === 'solvent' ? '—' : `${row.pctConc.toFixed(2)}%`}
                  </td>

                  {/* Col I: PPT ‰ (computed) */}
                  <td
                    tabIndex={0}
                    data-cell={`${rowIdx}-8`}
                    onFocus={() => selectFormulaCell(rowIdx, 8)}
                    onClick={() => selectFormulaCell(rowIdx, 8)}
                    onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 8, false, true)}
                    className={`overflow-hidden truncate border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.42em] text-right font-mono text-[0.95em] text-[#575955] tabular-nums focus:outline-none ${cellHighlight(rowIdx, 8, true)}`}
                  >
                    {row.ppt.toFixed(1)}
                  </td>

                  {showPrices && (
                    <>
                      {/* Col J: Cost per gram */}
                      <td
                        onClick={() => selectFormulaCell(rowIdx, 9)}
                        className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 9)}`}
                      >
                        <NumericDraftInput
                          showStepper
                          emptyWhenZero
                          min={0}
                          step={0.1}
                          shiftStep={1}
                          data-cell={`${rowIdx}-9`}
                          value={row.comp.costPerGram ?? 0}
                          onFocus={() => selectFormulaCell(rowIdx, 9)}
                          onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 9)}
                          onChangeNumber={(nextVal) =>
                            onUpdateComponent(row.comp.id, {
                              costPerGram: Math.max(0, nextVal),
                            })
                          }
                          className="w-full bg-transparent pl-[0.45em] pr-[0.2em] py-[0.42em] text-right font-mono text-[0.96em] text-[#181917] tabular-nums focus:outline-none"
                        />
                      </td>

                      {/* Col K: Line Cost (computed) */}
                      <td
                        tabIndex={0}
                        data-cell={`${rowIdx}-10`}
                        onFocus={() => selectFormulaCell(rowIdx, 10)}
                        onClick={() => selectFormulaCell(rowIdx, 10)}
                        onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 10, false, true)}
                        className={`overflow-hidden truncate border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.42em] text-right font-mono text-[0.95em] font-medium text-[#181917] tabular-nums focus:outline-none ${cellHighlight(rowIdx, 10, true)}`}
                      >
                        {formatCurrencyDecimal(row.lineCost, language, currency)}
                      </td>
                    </>
                  )}

                  {/* Note Column */}
                  <td
                    onClick={() => selectFormulaCell(rowIdx, noteColIdx)}
                    className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, noteColIdx)}`}
                  >
                    <input
                      type="text"
                      size={1}
                      data-cell={`${rowIdx}-${noteColIdx}`}
                      value={row.comp.note || ''}
                      title={row.comp.note || ''}
                      onFocus={() => selectFormulaCell(rowIdx, noteColIdx)}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, noteColIdx)}
                      onChange={(e) => onUpdateComponent(row.comp.id, { note: e.target.value })}
                      className="w-full min-w-0 bg-transparent px-[0.55em] py-[0.42em] text-[0.96em] text-[#575955] focus:outline-none"
                    />
                  </td>

                  {/* Row Delete Action */}
                  <td
                    className={`border-b border-[#E1DFDD] text-center ${
                      isRowSel
                        ? 'bg-[var(--theme-accent)]/[0.13]'
                        : isRowAct
                          ? 'bg-[var(--theme-accent)]/[0.075]'
                          : rowIdx % 2 === 1
                            ? 'bg-[#FAF9F8]/60'
                            : 'bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onDeleteComponent(row.comp.id)}
                      className="inline-flex items-center justify-center rounded p-[0.25em] text-[#8A8886] opacity-55 group-hover:opacity-100 hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
                      title={tr(language, {
                        ru: 'Удалить строку',
                        en: 'Delete row',
                        it: 'Elimina riga',
                        es: 'Eliminar fila',
                        de: 'Zeile löschen',
                      })}
                      aria-label={tr(language, {
                        ru: 'Удалить строку',
                        en: 'Delete row',
                        it: 'Elimina riga',
                        es: 'Eliminar fila',
                        de: 'Zeile löschen',
                      })}
                    >
                      <Trash2 className="h-[1.05em] w-[1.05em]" />
                    </button>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>

          {/* Sticky Excel Totals Footer Row */}
          {enrichedRows.length > 0 && (
            <tfoot className="sticky bottom-0 z-20 bg-[#F3F2F1] font-semibold text-[#181917]">
              <tr>
                <td className="border-t-2 border-r border-[#D2D0CE] bg-[#EAEAE6] py-[0.5em] text-center font-mono text-[0.9em] font-bold text-[var(--theme-accent)]">
                  Σ
                </td>
                <td colSpan={4} className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-[0.95em] truncate">
                  {tr(language, {
                    ru: `Итого (${enrichedRows.length} поз.)`,
                    en: `Total (${enrichedRows.length} items)`,
                    it: `Totale (${enrichedRows.length} voci)`,
                    es: `Total (${enrichedRows.length} elem.)`,
                    de: `Summe (${enrichedRows.length} Pos.)`,
                  })}
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-right font-mono text-[0.95em] text-[var(--theme-accent)] tabular-nums truncate">
                  {summary.totalWeightGrams.toFixed(3)}
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-right font-mono text-[0.95em] tabular-nums truncate">
                  {summary.pureAromaticGrams.toFixed(3)}
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-right font-mono text-[0.95em] tabular-nums truncate">
                  {summary.totalWeightGrams > 0 ? '100.00%' : '0.00%'}
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-right font-mono text-[0.95em] tabular-nums truncate">
                  {summary.aromaticMixtureGrams > 0 ? '100.00%' : '—'}
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-right font-mono text-[0.95em] tabular-nums truncate">
                  {summary.totalWeightGrams > 0 ? '1000.0' : '0.0'}
                </td>
                {showPrices && (
                  <>
                    <td className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-right font-mono text-[0.9em] text-[#6B6D68] tabular-nums">
                      —
                    </td>
                    <td className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-right font-mono text-[0.95em] tabular-nums truncate">
                      {formatCurrencyDecimal(summary.totalFormulaCost, language, currency)}
                    </td>
                  </>
                )}
                <td colSpan={2} className="border-t-2 border-[#D2D0CE] px-[0.55em] py-[0.5em] text-[0.88em] font-normal text-[#6B6D68] truncate">
                  {tr(language, {
                    ru: 'Enter / ↑↓ — переход по ячейкам',
                    en: 'Enter / ↑↓ — navigate cells',
                    it: 'Invio / ↑↓ — sposta cella',
                    es: 'Enter / ↑↓ — navegar celdas',
                    de: 'Enter / ↑↓ — Zellen navigieren',
                  })}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. INGREDIENTS CATALOG EXCEL SPREADSHEET (IngredientsCatalog)
 * ============================================================================ */

export type IngredientColumnKey =
  | 'cas'
  | 'family'
  | 'tier'
  | 'dilution'
  | 'stock'
  | 'pack'
  | 'price'
  | 'supplier'
  | 'storage'
  | 'ifra'
  | 'status'
  | 'tags';

export type IngredientVisibleColumns = Record<IngredientColumnKey, boolean>;

export const DEFAULT_INGREDIENT_VISIBLE_COLUMNS: IngredientVisibleColumns = {
  cas: true,
  family: true,
  tier: true,
  dilution: true,
  stock: true,
  pack: true,
  price: true,
  supplier: true,
  storage: true,
  ifra: false,
  status: true,
  tags: true,
};

interface IngredientsExcelSheetProps {
  ingredients: Ingredient[];
  library?: LibraryIngredient[];
  visibleColumns?: IngredientVisibleColumns;
  language: AppLanguage;
  currency: AppCurrency;
  onUpdateIngredient: (
    ing: Ingredient,
    options?: { silent?: boolean; coalesceKey?: string }
  ) => void;
  onEditIngredientModal: (ing: Ingredient) => void;
  onDeleteIngredient: (id: string) => void;
  onMarkOutOfStock?: (ing: Ingredient) => void;
  onOpenReorder?: (ing: Ingredient) => void;
  onToast?: (message: string) => void;
  embedded?: boolean;
  projects?: PerfumeProject[];
  estimates?: ProjectEstimateItem[];
  showUsedProjectsColumn?: boolean;
}

type IngSortKey =
  | 'default'
  | 'name'
  | 'usedInProject'
  | 'cas'
  | 'status'
  | 'tier'
  | 'family'
  | 'dilution'
  | 'stock'
  | 'qty'
  | 'price'
  | 'unitPrice'
  | 'supplier';

type ExcelColId =
  | 'name'
  | 'usedInProject'
  | 'cas'
  | 'status'
  | 'tier'
  | 'family'
  | 'dilution'
  | 'stock'
  | 'qty'
  | 'price'
  | 'unitPrice'
  | 'ifra'
  | 'supplier'
  | 'storage'
  | 'tags';

export function IngredientsExcelSheet({
  ingredients,
  library = [],
  visibleColumns = DEFAULT_INGREDIENT_VISIBLE_COLUMNS,
  language,
  currency,
  onUpdateIngredient,
  onEditIngredientModal,
  onDeleteIngredient,
  onMarkOutOfStock,
  onOpenReorder,
  onToast,
  embedded = false,
  projects = [],
  estimates = [],
  showUsedProjectsColumn = false,
}: IngredientsExcelSheetProps) {
  const [activeCell, setActiveCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const [selectionAxis, setSelectionAxis] = useState<SelectionAxis>('cell');
  const [tableScale, setTableScale] = useTableScale();
  const [sortKey, setSortKey] = useState<IngSortKey>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [copiedFlag, setCopiedFlag] = useState(false);
  const gridRef = useRef<HTMLTableElement>(null);
  const scrollBoxRef = useRef<HTMLDivElement>(null);
  const scrollBoxMaxHeight = useViewportFitMaxHeight(scrollBoxRef, 240);

  const selectIngCell = (row: number, col: number) => {
    setActiveCell({ row, col });
    setSelectionAxis('cell');
  };

  const currencySym = getCurrencySymbol(currency);
  const gUnit = formatUnit('г', language);

  const activeCols = useMemo<ExcelColId[]>(() => {
    const cols: ExcelColId[] = ['name'];
    if (showUsedProjectsColumn) cols.push('usedInProject');
    if (visibleColumns.cas) cols.push('cas');
    if (visibleColumns.status) cols.push('status');
    if (visibleColumns.tier) cols.push('tier');
    if (visibleColumns.family) cols.push('family');
    if (visibleColumns.dilution) cols.push('dilution');
    if (visibleColumns.stock) cols.push('stock');
    if (visibleColumns.pack) cols.push('qty');
    if (visibleColumns.price) {
      cols.push('price');
      cols.push('unitPrice');
    }
    if (visibleColumns.ifra) cols.push('ifra');
    if (visibleColumns.supplier) cols.push('supplier');
    if (visibleColumns.storage) cols.push('storage');
    if (visibleColumns.tags) cols.push('tags');
    return cols;
  }, [visibleColumns, showUsedProjectsColumn]);

  const rows = useMemo(() => {
    const list = ingredients.map((ing) => {
      const rawStock = Math.max(0, Number(ing.remainingGrams ?? ing.quantityGrams) || 0);
      const stockGrams = getIngredientStockGrams(ing) ?? 0;
      const packGrams = getIngredientTotalGrams(ing) ?? 0;
      const unitPrice = getIngredientUnitPriceForUnit(ing, ing.unit);
      const libMatch = findMatchingLibraryIngredient(ing, library);
      const ifraStd = resolveIfraStandard(ing);
      const ifraDisplay =
        ifraStd?.status === 'prohibited' ||
        ifraStd?.status === 'eu_banned' ||
        (ifraStd?.category4LimitPercent ?? ing.ifraLimitPercent) === 0
          ? '0% (Ban)'
          : ifraStd?.status === 'exempt_fcf'
            ? 'FCF'
            : (ifraStd?.category4LimitPercent ?? ing.ifraLimitPercent) !== undefined
              ? `${ifraStd?.category4LimitPercent ?? ing.ifraLimitPercent}%`
              : ifraStd?.status === 'unrestricted'
                ? tr(language, {
                    ru: 'Свободно',
                    en: 'Free',
                    it: 'Libero',
                    es: 'Libre',
                    de: 'Frei',
                  })
                : '—';
      const usedProjectsText = showUsedProjectsColumn
        ? getIngredientProjectUsageSummary(ing, projects, estimates, 'used').displayText
        : '';
      return { ing, rawStock, stockGrams, packGrams, unitPrice, libMatch, ifraDisplay, usedProjectsText };
    });

    if (sortKey === 'default') return list;
    const mul = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return a.ing.name.localeCompare(b.ing.name) * mul;
        case 'usedInProject':
          return a.usedProjectsText.localeCompare(b.usedProjectsText) * mul;
        case 'cas':
          return (a.ing.inciOrCas || '').localeCompare(b.ing.inciOrCas || '') * mul;
        case 'status':
          return a.ing.status.localeCompare(b.ing.status) * mul;
        case 'tier':
          return (a.libMatch?.tier || a.ing.tier).localeCompare(b.libMatch?.tier || b.ing.tier) * mul;
        case 'family':
          return (
            (a.libMatch?.family || a.ing.family).localeCompare(
              b.libMatch?.family || b.ing.family
            ) * mul
          );
        case 'dilution':
          return (a.ing.dilutionPercent - b.ing.dilutionPercent) * mul;
        case 'stock':
          return (a.stockGrams - b.stockGrams) * mul;
        case 'qty':
          return (a.packGrams - b.packGrams) * mul;
        case 'price':
          return (a.ing.priceTotal - b.ing.priceTotal) * mul;
        case 'unitPrice':
          return (a.unitPrice - b.unitPrice) * mul;
        case 'supplier':
          return (a.ing.supplier || '').localeCompare(b.ing.supplier || '') * mul;
        default:
          return 0;
      }
    });
  }, [ingredients, library, language, sortKey, sortDir, showUsedProjectsColumn, projects, estimates]);

  const totals = useMemo(() => {
    let totalStockGrams = 0;
    let totalPackGrams = 0;
    let totalPrice = 0;
    for (const r of rows) {
      totalStockGrams += r.stockGrams;
      totalPackGrams += r.packGrams;
      totalPrice += r.ing.priceTotal;
    }
    return { totalStockGrams, totalPackGrams, totalPrice };
  }, [rows]);

  const toggleSort = (key: IngSortKey) => {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else setSortKey('default');
    } else {
      setSortKey(key);
      setSortDir(key === 'stock' || key === 'price' || key === 'unitPrice' ? 'desc' : 'asc');
    }
  };

  const focusCell = (rowIdx: number, colIdx: number) => {
    if (rows.length === 0) return;
    const clampedRow = Math.max(0, Math.min(rows.length - 1, rowIdx));
    const clampedCol = Math.max(0, Math.min(activeCols.length - 1, colIdx));
    setActiveCell({ row: clampedRow, col: clampedCol });
    setSelectionAxis('cell');
    const el = gridRef.current?.querySelector<HTMLElement>(
      `[data-cell="${clampedRow}-${clampedCol}"]`
    );
    if (el) {
      el.focus();
      if (el instanceof HTMLInputElement && el.type !== 'number') {
        el.select();
      }
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLElement>,
    rowIdx: number,
    colIdx: number,
    isSelect = false,
    allowHorizontalArrows = false
  ) => {
    if (e.key === 'Escape') {
      setSelectionAxis('cell');
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      focusCell(e.shiftKey ? rowIdx - 1 : rowIdx + 1, colIdx);
    } else if (!isSelect && e.key === 'ArrowDown') {
      e.preventDefault();
      focusCell(rowIdx + 1, colIdx);
    } else if (!isSelect && e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(rowIdx - 1, colIdx);
    } else if (allowHorizontalArrows && e.key === 'ArrowRight') {
      e.preventDefault();
      focusCell(rowIdx, colIdx + 1);
    } else if (allowHorizontalArrows && e.key === 'ArrowLeft') {
      e.preventDefault();
      focusCell(rowIdx, colIdx - 1);
    }
  };

  const getHeaderLabel = (col: ExcelColId): string => {
    switch (col) {
      case 'name':
        return tr(language, { ru: 'Название', en: 'Name', it: 'Nome', es: 'Nombre', de: 'Name' });
      case 'usedInProject':
        return tr(language, {
          ru: 'Использовался в проекте',
          en: 'Used in project',
          it: 'Usato nel progetto',
          es: 'Usado en proyecto',
          de: 'Verwendet in Projekt',
        });
      case 'cas':
        return 'CAS / INCI';
      case 'status':
        return tr(language, { ru: 'Статус', en: 'Status', it: 'Stato', es: 'Estado', de: 'Status' });
      case 'tier':
        return tr(language, { ru: 'Нота', en: 'Tier', it: 'Nota', es: 'Nota', de: 'Note' });
      case 'family':
        return tr(language, { ru: 'Семейство', en: 'Family', it: 'Famiglia', es: 'Familia', de: 'Familie' });
      case 'dilution':
        return '%';
      case 'stock':
        return tr(language, { ru: 'Остаток', en: 'Stock', it: 'Scorta', es: 'Stock', de: 'Bestand' });
      case 'qty':
        return tr(language, { ru: 'Фасовка', en: 'Pack', it: 'Conf.', es: 'Envase', de: 'Gebinde' });
      case 'price':
        return tr(language, { ru: 'Цена', en: 'Price', it: 'Prezzo', es: 'Precio', de: 'Preis' });
      case 'unitPrice':
        return tr(language, {
          ru: `${currencySym}/ед`,
          en: `${currencySym}/u`,
          it: `${currencySym}/u`,
          es: `${currencySym}/u`,
          de: `${currencySym}/E`,
        });
      case 'ifra':
        return 'IFRA %';
      case 'supplier':
        return tr(language, { ru: 'Магазин', en: 'Store', it: 'Negozio', es: 'Tienda', de: 'Shop' });
      case 'storage':
        return tr(language, { ru: 'Хранение', en: 'Storage', it: 'Posizione', es: 'Ubicación', de: 'Lagerort' });
      case 'tags':
        return tr(language, { ru: 'Теги', en: 'Tags', it: 'Tag', es: 'Etiquetas', de: 'Tags' });
    }
  };

  const handleCopyTsv = async () => {
    const headers = activeCols.map((col) => getHeaderLabel(col));
    const body = rows.map((r) =>
      activeCols.map((col) => {
        const effTier = r.libMatch?.tier || r.ing.tier;
        const effFamily = r.libMatch?.family || r.ing.family;
        switch (col) {
          case 'name':
            return r.ing.name;
          case 'usedInProject':
            return r.usedProjectsText;
          case 'cas':
            return r.ing.inciOrCas || '';
          case 'status':
            return getIngredientStatusLabel(r.ing.status, language);
          case 'tier':
            return getNoteTierLabel(effTier, language);
          case 'family':
            return getOlfactoryFamilyLabel(effFamily, language);
          case 'dilution':
            return r.ing.dilutionPercent;
          case 'stock':
            return r.rawStock;
          case 'qty':
            return r.ing.quantityGrams;
          case 'price':
            return r.ing.priceTotal;
          case 'unitPrice':
            return r.unitPrice.toFixed(2);
          case 'ifra':
            return r.ifraDisplay;
          case 'supplier':
            return r.ing.supplier || '';
          case 'storage':
            return r.ing.storageLocation || '';
          case 'tags':
            return (r.ing.tags || []).map((tg) => `#${tg}`).join(', ');
        }
      })
    );

    const ok = await copyTsvToClipboard([headers, ...body]);
    if (ok) {
      setCopiedFlag(true);
      window.setTimeout(() => setCopiedFlag(false), 1800);
      onToast?.(
        tr(language, {
          ru: 'Таблица ингредиентов скопирована для Excel (Ctrl+V)',
          en: 'Ingredients table copied for Excel (Ctrl+V)',
          it: 'Tabella ingredienti copiata per Excel (Ctrl+V)',
          es: 'Tabla de ingredientes copiada para Excel (Ctrl+V)',
          de: 'Rohstofftabelle für Excel kopiert (Strg+V)',
        })
      );
    }
  };

  const safeActiveRow = rows.length > 0 ? Math.min(activeCell.row, rows.length - 1) : 0;
  const clampedActiveCol = Math.min(activeCell.col, Math.max(0, activeCols.length - 1));
  const activeRow = rows[safeActiveRow];
  const activeColId = activeCols[clampedActiveCol] || 'name';
  const activeColLetter = COL_LETTERS[clampedActiveCol] || String(clampedActiveCol + 1);
  const activeCoord =
    rows.length === 0
      ? 'A1'
      : selectionAxis === 'row'
        ? `${safeActiveRow + 2}:${safeActiveRow + 2}`
        : selectionAxis === 'col'
          ? `${activeColLetter}:${activeColLetter}`
          : `${activeColLetter}${safeActiveRow + 2}`;

  const lockedLibraryHint = tr(language, {
    ru: 'Задано в библиотеке — изменение недоступно',
    en: 'Defined in library — locked',
    it: 'Definito nella libreria — bloccato',
    es: 'Definido en la biblioteca — bloqueado',
    de: 'In der Bibliothek festgelegt — gesperrt',
  });

  const formulaBarText = useMemo(() => {
    if (!activeRow) return '—';
    const u = formatUnit(activeRow.ing.unit, language);
    if (selectionAxis === 'row') {
      return `${tr(language, { ru: 'Строка', en: 'Row', it: 'Riga', es: 'Fila', de: 'Zeile' })} ${safeActiveRow + 2}: ${activeRow.ing.name} · ${getIngredientStatusLabel(activeRow.ing.status, language)} · ${activeRow.rawStock} ${u} · ${formatCurrencyRub(activeRow.ing.priceTotal, language, currency)}`;
    }
    if (selectionAxis === 'col') {
      const colLabel = getHeaderLabel(activeColId);
      const colPrefix = `${tr(language, { ru: 'Столбец', en: 'Column', it: 'Colonna', es: 'Columna', de: 'Spalte' })} ${activeColLetter}: ${colLabel}`;
      if (activeColId === 'stock') return `${colPrefix} · Σ ${totals.totalStockGrams.toFixed(1)} ${gUnit}`;
      if (activeColId === 'qty') return `${colPrefix} · Σ ${totals.totalPackGrams.toFixed(1)} ${gUnit}`;
      if (activeColId === 'price') return `${colPrefix} · Σ ${formatCurrencyRub(totals.totalPrice, language, currency)}`;
      return `${colPrefix} · ${rows.length}`;
    }
    const effTier = activeRow.libMatch?.tier || activeRow.ing.tier;
    const effFamily = activeRow.libMatch?.family || activeRow.ing.family;
    switch (activeColId) {
      case 'name':
        return activeRow.ing.name;
      case 'usedInProject':
        return activeRow.usedProjectsText || '—';
      case 'cas':
        return activeRow.ing.inciOrCas || '—';
      case 'status':
        return getIngredientStatusLabel(activeRow.ing.status, language);
      case 'tier':
        return `${getNoteTierLabel(effTier, language)}${activeRow.libMatch ? ` (${lockedLibraryHint})` : ''}`;
      case 'family':
        return `${getOlfactoryFamilyLabel(effFamily, language)}${activeRow.libMatch ? ` (${lockedLibraryHint})` : ''}`;
      case 'dilution':
        return `${activeRow.ing.dilutionPercent}%`;
      case 'stock':
        return `${activeRow.rawStock} ${u}`;
      case 'qty':
        return `${activeRow.ing.quantityGrams} ${u}`;
      case 'price':
        return formatCurrencyRub(activeRow.ing.priceTotal, language, currency);
      case 'unitPrice':
        return `${formatCurrencyDecimal(activeRow.unitPrice, language, currency)}/${u}`;
      case 'ifra':
        return activeRow.ifraDisplay;
      case 'supplier':
        return activeRow.ing.supplier || '—';
      case 'storage':
        return activeRow.ing.storageLocation || '—';
      case 'tags':
        return (activeRow.ing.tags || []).map((tg) => `#${tg}`).join(', ') || '—';
      default:
        return '';
    }
  }, [
    activeRow,
    selectionAxis,
    safeActiveRow,
    activeColId,
    activeColLetter,
    totals,
    gUnit,
    rows.length,
    language,
    currency,
    lockedLibraryHint,
  ]);

  const renderSortIcon = (key: IngSortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-[0.92em] w-[0.92em] opacity-35 shrink-0" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-[0.92em] w-[0.92em] text-[var(--theme-accent)] shrink-0" />
    ) : (
      <ArrowDown className="h-[0.92em] w-[0.92em] text-[var(--theme-accent)] shrink-0" />
    );
  };

  const cellHighlight = (r: number, c: number, isMuted = false) =>
    getSpreadsheetCellSurface({
      isActiveCell: selectionAxis === 'cell' && safeActiveRow === r && clampedActiveCol === c,
      isRowSelected: selectionAxis === 'row' && safeActiveRow === r,
      isColSelected: selectionAxis === 'col' && clampedActiveCol === c,
      isRowHighlighted: safeActiveRow === r,
      isColHighlighted: clampedActiveCol === c,
      isMuted,
      isAltRow: r % 2 === 1,
    });

  const colHeaderMeta: Record<
    ExcelColId,
    { widthPx: number; flexible?: boolean; sortKey?: IngSortKey; align?: 'left' | 'right'; tinted?: boolean }
  > = {
    name: { widthPx: 195, flexible: true, sortKey: 'name', align: 'left' },
    usedInProject: { widthPx: 190, sortKey: 'usedInProject', align: 'left' },
    cas: { widthPx: 106, sortKey: 'cas', align: 'left' },
    status: { widthPx: 100, sortKey: 'status', align: 'left' },
    tier: { widthPx: 76, sortKey: 'tier', align: 'left' },
    family: { widthPx: 116, sortKey: 'family', align: 'left' },
    dilution: { widthPx: 62, sortKey: 'dilution', align: 'right' },
    stock: { widthPx: 82, sortKey: 'stock', align: 'right' },
    qty: { widthPx: 80, sortKey: 'qty', align: 'right' },
    price: { widthPx: 84, sortKey: 'price', align: 'right' },
    unitPrice: { widthPx: 74, sortKey: 'unitPrice', align: 'right', tinted: true },
    ifra: { widthPx: 70, align: 'right' },
    supplier: { widthPx: 100, sortKey: 'supplier', align: 'left' },
    storage: { widthPx: 92, align: 'left' },
    tags: { widthPx: 94, align: 'left' },
  };

  const ROW_NUM_COL_PX = 34;
  const ACTIONS_COL_PX = 94;
  const tableFontPx = (BASE_TABLE_FONT_PX * tableScale).toFixed(1);
  const tableMinWidthPx = useMemo(
    () =>
      Math.round(
        (ROW_NUM_COL_PX +
          ACTIONS_COL_PX +
          activeCols.reduce((sum, col) => sum + colHeaderMeta[col].widthPx, 0)) *
          tableScale
      ),
    [activeCols, tableScale]
  );

  return (
    <div
      className={
        embedded
          ? 'bg-white rounded-b-lg overflow-hidden'
          : 'rounded-lg border border-[#D2D0CE] bg-white overflow-hidden'
      }
    >
      {/* Formula Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D2D0CE] bg-[#F3F2F1] px-2.5 py-1.5">
        <div className="flex items-center min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white overflow-hidden">
          <div className="w-14 shrink-0 border-r border-[#E1DFDD] bg-[#FAF9F8] px-2 py-1 text-center font-mono text-[11px] font-semibold text-[#181917] tabular-nums select-none">
            {activeCoord}
          </div>
          <div className="px-2 py-1 border-r border-[#E1DFDD] font-mono italic text-[11px] font-semibold text-[#6B6D68] select-none">
            fx
          </div>
          <div className="min-w-0 flex-1 truncate px-2.5 py-1 font-mono text-[11.5px] text-[#181917] tabular-nums">
            {formulaBarText}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <TableZoomControl
            scale={tableScale}
            onChangeScale={setTableScale}
            language={language}
          />
          {activeRow &&
            selectionAxis !== 'col' &&
            activeRow.ing.status === 'in_stock' &&
            !isIngredientOutOfStock(activeRow.ing) &&
            onMarkOutOfStock && (
              <button
                type="button"
                onClick={() => onMarkOutOfStock(activeRow.ing)}
                className="inline-flex items-center gap-1.5 rounded border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2] transition-colors whitespace-nowrap shrink-0"
                title={tr(language, {
                  ru: `Отметить «Закончился» (0) и открыть меню перезаказа: ${activeRow.ing.name}`,
                  en: `Mark out of stock (0) and open reorder menu: ${activeRow.ing.name}`,
                  it: `Segna esaurito (0) e apri riordino: ${activeRow.ing.name}`,
                  es: `Marcar agotado (0) y abrir reorden: ${activeRow.ing.name}`,
                  de: `Als aufgebraucht (0) markieren & nachbestellen: ${activeRow.ing.name}`,
                })}
              >
                <PackageX className="h-3.5 w-3.5" />
                <span>
                  {tr(language, {
                    ru: 'Закончился',
                    en: 'Out of stock',
                    it: 'Esaurito',
                    es: 'Agotado',
                    de: 'Leer',
                  })}
                </span>
              </button>
            )}
          {activeRow &&
            selectionAxis !== 'col' &&
            (isIngredientOutOfStock(activeRow.ing) ||
              activeRow.ing.status === 'wishlist' ||
              activeRow.ing.status === 'ordered') &&
            onOpenReorder && (
              <button
                type="button"
                onClick={() => onOpenReorder(activeRow.ing)}
                className="inline-flex items-center gap-1.5 rounded border border-[var(--theme-accent)]/40 bg-[var(--theme-accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--theme-accent)] hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
                title={tr(language, {
                  ru: `Перезаказать или добавить в вишлист: ${activeRow.ing.name}`,
                  en: `Reorder or move to wishlist: ${activeRow.ing.name}`,
                  it: `Riordina o sposta in wishlist: ${activeRow.ing.name}`,
                  es: `Reordenar o mover a deseos: ${activeRow.ing.name}`,
                  de: `Nachbestellen / Wunschliste: ${activeRow.ing.name}`,
                })}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>
                  {tr(language, {
                    ru: 'Перезаказать',
                    en: 'Reorder',
                    it: 'Riordina',
                    es: 'Reordenar',
                    de: 'Nachbestellen',
                  })}
                </span>
              </button>
            )}
          {activeRow && selectionAxis !== 'col' && (
            <button
              type="button"
              onClick={() => onDeleteIngredient(activeRow.ing.id)}
              className="inline-flex items-center gap-1.5 rounded border border-[#E4E4E0] bg-white px-2.5 py-1 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] hover:border-[#FCA5A5] transition-colors whitespace-nowrap shrink-0"
              title={tr(language, {
                ru: `Удалить выбранный ингредиент: ${activeRow.ing.name}`,
                en: `Delete selected ingredient: ${activeRow.ing.name}`,
                it: `Elimina ingrediente selezionato: ${activeRow.ing.name}`,
                es: `Eliminar ingrediente seleccionado: ${activeRow.ing.name}`,
                de: `Ausgewählten Rohstoff löschen: ${activeRow.ing.name}`,
              })}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>
                {tr(language, {
                  ru: 'Удалить',
                  en: 'Delete',
                  it: 'Elimina',
                  es: 'Eliminar',
                  de: 'Löschen',
                })}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleCopyTsv()}
            className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:bg-[#FAF9F8] transition-colors whitespace-nowrap shrink-0"
          >
            {copiedFlag ? (
              <Check className="h-3.5 w-3.5 text-[#15803D]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#575955]" />
            )}
            <span>
              {copiedFlag
                ? tr(language, { ru: 'Скопировано', en: 'Copied', it: 'Copiato', es: 'Copiado', de: 'Kopiert' })
                : tr(language, { ru: 'Копировать для Excel', en: 'Copy for Excel', it: 'Copia per Excel', es: 'Copiar para Excel', de: 'Für Excel kopieren' })}
            </span>
          </button>
        </div>
      </div>

      <div
        ref={scrollBoxRef}
        style={scrollBoxMaxHeight ? { maxHeight: `${scrollBoxMaxHeight}px` } : undefined}
        className="overflow-auto max-h-[65vh]"
      >
        <table
          ref={gridRef}
          style={{ fontSize: `${tableFontPx}px`, minWidth: `${tableMinWidthPx}px` }}
          className="w-full table-fixed border-collapse select-none"
        >
          <colgroup>
            <col style={{ width: `${Math.round(ROW_NUM_COL_PX * tableScale)}px` }} />
            {activeCols.map((col) => {
              const meta = colHeaderMeta[col];
              return (
                <col
                  key={`col-${col}`}
                  style={meta.flexible ? undefined : { width: `${Math.round(meta.widthPx * tableScale)}px` }}
                />
              );
            })}
            <col style={{ width: `${Math.round(ACTIONS_COL_PX * tableScale)}px` }} />
          </colgroup>
          <thead className="sticky top-0 z-20">
            <tr className="bg-[#F3F2F1] text-[0.82em] font-mono text-[#787A74]">
              <th
                onClick={() => setSelectionAxis('cell')}
                title={tr(language, { ru: 'Сбросить выделение строки/столбца', en: 'Reset row/column selection', it: 'Ripristina selezione', es: 'Restablecer selección', de: 'Auswahl zurücksetzen' })}
                className="border-b border-r border-[#D2D0CE] bg-[#EAEAE6] py-[0.25em] text-center font-normal cursor-pointer"
              >
                #
              </th>
              {activeCols.map((col, idx) => {
                const isColSel = selectionAxis === 'col' && clampedActiveCol === idx && rows.length > 0;
                const isColAct = clampedActiveCol === idx && rows.length > 0;
                const letter = COL_LETTERS[idx] || String(idx + 1);
                return (
                  <th
                    key={`letter-${col}`}
                    onClick={() => {
                      if (rows.length === 0) return;
                      if (selectionAxis === 'col' && clampedActiveCol === idx) {
                        setSelectionAxis('cell');
                      } else {
                        setActiveCell((prev) => ({ row: prev.row, col: idx }));
                        setSelectionAxis('col');
                      }
                    }}
                    title={tr(language, { ru: `Выделить столбец ${letter}`, en: `Select column ${letter}`, it: `Seleziona colonna ${letter}`, es: `Seleccionar columna ${letter}`, de: `Spalte ${letter} auswählen` })}
                    className={`border-b border-r border-[#D2D0CE] py-[0.25em] text-center font-medium cursor-pointer transition-colors ${
                      isColSel
                        ? 'bg-[var(--theme-accent)] text-white font-bold'
                        : isColAct
                          ? 'bg-[var(--theme-accent)]/[0.16] text-[var(--theme-accent)] font-bold'
                          : 'hover:bg-[#E4E4E0]'
                    }`}
                  >
                    {letter}
                  </th>
                );
              })}
              <th className="sticky right-0 z-30 border-b border-l border-[#D2D0CE] bg-[#EAEAE6] shadow-[-3px_0_6px_-3px_rgba(0,0,0,0.08)]" />
            </tr>
            <tr className="bg-[#FAF9F8] text-[0.92em] font-semibold text-[#323130]">
              <th className="border-b-2 border-r border-[#D2D0CE] bg-[#F3F2F1] py-[0.42em] text-center font-mono text-[0.86em] text-[#787A74]">
                1
              </th>
              {activeCols.map((col, idx) => {
                const meta = colHeaderMeta[col];
                const label = getHeaderLabel(col);
                const isColSel = selectionAxis === 'col' && clampedActiveCol === idx && rows.length > 0;
                const isColAct = clampedActiveCol === idx && rows.length > 0;
                const hdrBg = isColSel
                  ? 'bg-[var(--theme-accent)]/[0.16] text-[#181917]'
                  : isColAct
                    ? 'bg-[var(--theme-accent)]/[0.08] text-[#181917]'
                    : meta.tinted
                      ? 'bg-[#F8F8F7]'
                      : '';
                return (
                  <th
                    key={`hdr-${col}`}
                    className={`overflow-hidden border-b-2 border-r border-[#D2D0CE] ${hdrBg} ${
                      meta.sortKey
                        ? 'p-0'
                        : `px-[0.5em] py-[0.42em] ${meta.align === 'right' ? 'text-right' : 'text-left'}`
                    }`}
                  >
                    {meta.sortKey ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(meta.sortKey!)}
                        title={label}
                        className={`flex w-full min-w-0 items-center ${
                          meta.align === 'right' ? 'justify-end' : 'justify-between'
                        } gap-0.5 px-[0.5em] py-[0.42em] hover:bg-[#EDEBE9] whitespace-nowrap`}
                      >
                        <span className="truncate">{label}</span>
                        {renderSortIcon(meta.sortKey)}
                      </button>
                    ) : (
                      <span className="block truncate whitespace-nowrap" title={label}>
                        {label}
                      </span>
                    )}
                  </th>
                );
              })}
              <th
                className="sticky right-0 z-30 border-b-2 border-l border-[#D2D0CE] bg-[#F3F2F1] px-[0.35em] py-[0.42em] text-center text-[0.9em] font-semibold text-[#323130] whitespace-nowrap shadow-[-3px_0_6px_-3px_rgba(0,0,0,0.08)]"
                title={tr(language, {
                  ru: 'Действия',
                  en: 'Actions',
                  it: 'Azioni',
                  es: 'Acciones',
                  de: 'Aktionen',
                })}
              >
                {tr(language, {
                  ru: 'Действ.',
                  en: 'Act.',
                  it: 'Azioni',
                  es: 'Acc.',
                  de: 'Akt.',
                })}
              </th>
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={activeCols.length + 2}
                  className="border-b border-[#E1DFDD] py-8 text-center text-[1em] text-[#6B6D68]"
                >
                  {tr(language, {
                    ru: 'Нет ингредиентов для отображения.',
                    en: 'No ingredients to display.',
                    it: 'Nessun ingrediente da mostrare.',
                    es: 'No hay ingredientes para mostrar.',
                    de: 'Keine Rohstoffe vorhanden.',
                  })}
                </td>
              </tr>
            ) : (
              rows.map((r, rowIdx) => {
                const isLockedByLibrary = Boolean(r.libMatch);
                const effTier = r.libMatch?.tier || r.ing.tier;
                const effFamily = r.libMatch?.family || r.ing.family;
                const isRowSel = selectionAxis === 'row' && safeActiveRow === rowIdx;
                const isRowAct = safeActiveRow === rowIdx;

                return (
                  <tr key={r.ing.id} className="group">
                    <td
                      onClick={() => {
                        if (selectionAxis === 'row' && safeActiveRow === rowIdx) {
                          setSelectionAxis('cell');
                        } else {
                          setActiveCell((prev) => ({ row: rowIdx, col: prev.col }));
                          setSelectionAxis('row');
                        }
                      }}
                      title={tr(language, { ru: `Выделить строку ${rowIdx + 2}`, en: `Select row ${rowIdx + 2}`, it: `Seleziona riga ${rowIdx + 2}`, es: `Seleccionar fila ${rowIdx + 2}`, de: `Zeile ${rowIdx + 2} auswählen` })}
                      className={`border-b border-r border-[#E1DFDD] text-center font-mono text-[0.86em] tabular-nums select-none cursor-pointer transition-colors ${
                        isRowSel
                          ? 'bg-[var(--theme-accent)] text-white font-bold'
                          : isRowAct
                            ? 'bg-[var(--theme-accent)]/[0.16] text-[var(--theme-accent)] font-bold'
                            : 'bg-[#F3F2F1] text-[#787A74] hover:bg-[#E4E4E0]'
                      }`}
                    >
                      {rowIdx + 2}
                    </td>

                    {activeCols.map((col, colIdx) => {
                      switch (col) {
                        case 'name':
                          return (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <input
                                type="text"
                                size={1}
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.name}
                                title={r.ing.name}
                                onFocus={() => selectIngCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onChange={(e) =>
                                  onUpdateIngredient(
                                    { ...r.ing, name: e.target.value },
                                    { silent: true, coalesceKey: `ing-edit-${r.ing.id}` }
                                  )
                                }
                                className="w-full min-w-0 bg-transparent px-[0.5em] py-[0.42em] text-[1em] font-medium text-[#181917] focus:outline-none"
                              />
                            </td>
                          );

                        case 'usedInProject':
                          return (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <ProjectUsagePicker
                                mode="used"
                                variant="cell"
                                language={language}
                                projects={projects}
                                estimates={estimates}
                                ingredient={r.ing}
                                selectedProjectIds={r.ing.usedInProjectIds || []}
                                note={r.ing.usedInProjectNote || ''}
                                dataCell={`${rowIdx}-${colIdx}`}
                                onCellFocus={() => selectIngCell(rowIdx, colIdx)}
                                onCellKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, false, true)}
                                onChange={({ projectIds, note }) =>
                                  onUpdateIngredient(
                                    {
                                      ...r.ing,
                                      usedInProjectIds: projectIds,
                                      usedInProjectNote: note,
                                    },
                                    { silent: true, coalesceKey: `ing-edit-${r.ing.id}` }
                                  )
                                }
                              />
                            </td>
                          );

                        case 'cas':
                          return (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <input
                                type="text"
                                size={1}
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.inciOrCas || ''}
                                title={r.ing.inciOrCas || ''}
                                onFocus={() => selectIngCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onChange={(e) =>
                                  onUpdateIngredient(
                                    { ...r.ing, inciOrCas: e.target.value },
                                    { silent: true, coalesceKey: `ing-edit-${r.ing.id}` }
                                  )
                                }
                                className="w-full min-w-0 bg-transparent px-[0.5em] py-[0.42em] font-mono text-[0.92em] text-[#575955] focus:outline-none"
                              />
                            </td>
                          );

                        case 'status':
                          return (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <select
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.status}
                                title={getIngredientStatusLabel(r.ing.status, language)}
                                onFocus={() => selectIngCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, true)}
                                onChange={(e) => {
                                  const nextStatus = e.target.value as IngredientStatus;
                                  onUpdateIngredient(
                                    {
                                      ...r.ing,
                                      status: nextStatus,
                                      ...(nextStatus === 'in_stock'
                                        ? {
                                            purchaseDate: r.ing.purchaseDate || todayIsoDate(),
                                            remainingGrams:
                                              r.ing.remainingGrams && r.ing.remainingGrams > 0
                                                ? r.ing.remainingGrams
                                                : r.ing.quantityGrams,
                                          }
                                        : {}),
                                    },
                                    { silent: true }
                                  );
                                }}
                                className={`w-full min-w-0 bg-transparent px-[0.35em] py-[0.42em] text-[0.95em] font-medium focus:outline-none ${
                                  r.ing.status === 'in_stock'
                                    ? 'text-[#15803D]'
                                    : r.ing.status === 'ordered'
                                      ? 'text-[#B45309]'
                                      : 'text-[#575955]'
                                }`}
                              >
                                {ING_STATUSES.map((st) => (
                                  <option key={st} value={st} className="text-[#181917]">
                                    {getIngredientStatusLabel(st, language)}
                                  </option>
                                ))}
                              </select>
                            </td>
                          );

                        case 'tier':
                          return isLockedByLibrary ? (
                            <td
                              key={col}
                              tabIndex={0}
                              data-cell={`${rowIdx}-${colIdx}`}
                              onFocus={() => selectIngCell(rowIdx, colIdx)}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, false, true)}
                              title={`${getNoteTierLabel(effTier, language)} · ${lockedLibraryHint}`}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] px-[0.5em] py-[0.42em] text-[0.95em] text-[#575955] focus:outline-none ${cellHighlight(rowIdx, colIdx, true)}`}
                            >
                              <div className="flex items-center justify-between gap-0.5 min-w-0">
                                <span className="truncate">{getNoteTierShort(effTier, language)}</span>
                                <Lock className="h-[0.88em] w-[0.88em] shrink-0 text-[#8A8886]" />
                              </div>
                            </td>
                          ) : (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <select
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.tier}
                                title={getNoteTierLabel(r.ing.tier, language)}
                                onFocus={() => selectIngCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, true)}
                                onChange={(e) =>
                                  onUpdateIngredient(
                                    { ...r.ing, tier: e.target.value as NoteTier },
                                    { silent: true }
                                  )
                                }
                                className="w-full min-w-0 bg-transparent px-[0.35em] py-[0.42em] text-[0.95em] text-[#323130] focus:outline-none"
                              >
                                {NOTE_TIERS.map((tier) => (
                                  <option key={tier} value={tier}>
                                    {getNoteTierShort(tier, language)}
                                  </option>
                                ))}
                              </select>
                            </td>
                          );

                        case 'family':
                          return isLockedByLibrary ? (
                            <td
                              key={col}
                              tabIndex={0}
                              data-cell={`${rowIdx}-${colIdx}`}
                              onFocus={() => selectIngCell(rowIdx, colIdx)}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, false, true)}
                              title={`${getOlfactoryFamilyLabel(effFamily, language)} · ${lockedLibraryHint}`}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] px-[0.5em] py-[0.42em] text-[0.95em] text-[#575955] focus:outline-none ${cellHighlight(rowIdx, colIdx, true)}`}
                            >
                              <div className="flex items-center justify-between gap-0.5 min-w-0">
                                <span className="truncate">
                                  {getOlfactoryFamilyLabel(effFamily, language)}
                                </span>
                                <Lock className="h-[0.88em] w-[0.88em] shrink-0 text-[#8A8886]" />
                              </div>
                            </td>
                          ) : (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <select
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.family}
                                title={getOlfactoryFamilyLabel(r.ing.family, language)}
                                onFocus={() => selectIngCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, true)}
                                onChange={(e) =>
                                  onUpdateIngredient(
                                    {
                                      ...r.ing,
                                      family: e.target.value as OlfactoryFamilyKey,
                                    },
                                    { silent: true }
                                  )
                                }
                                className="w-full min-w-0 bg-transparent px-[0.35em] py-[0.42em] text-[0.95em] text-[#323130] focus:outline-none"
                              >
                                {OLFACTORY_FAMILIES.map((f) => (
                                  <option key={f.key} value={f.key}>
                                    {getOlfactoryFamilyLabel(f.key, language)}
                                  </option>
                                ))}
                              </select>
                            </td>
                          );

                        case 'dilution':
                          return (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <NumericDraftInput
                                showStepper
                                min={0}
                                max={100}
                                step={1}
                                shiftStep={10}
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.dilutionPercent}
                                onFocus={() => selectIngCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onChangeNumber={(nextVal) =>
                                  onUpdateIngredient(
                                    {
                                      ...r.ing,
                                      dilutionPercent: Math.min(100, Math.max(0, nextVal)),
                                    },
                                    { silent: true, coalesceKey: `ing-edit-${r.ing.id}` }
                                  )
                                }
                                className="w-full bg-transparent pl-[0.35em] pr-[0.15em] py-[0.42em] text-right font-mono text-[0.95em] text-[#181917] tabular-nums focus:outline-none"
                              />
                            </td>
                          );

                        case 'stock':
                          return (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <NumericDraftInput
                                showStepper
                                min={0}
                                step={1}
                                shiftStep={10}
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.remainingGrams ?? r.ing.quantityGrams}
                                title={`${r.rawStock} ${formatUnit(r.ing.unit, language)}`}
                                onFocus={() => selectIngCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onChangeNumber={(nextVal) =>
                                  onUpdateIngredient(
                                    {
                                      ...r.ing,
                                      remainingGrams: nextVal,
                                    },
                                    { silent: true, coalesceKey: `ing-edit-${r.ing.id}` }
                                  )
                                }
                                className={`w-full bg-transparent pl-[0.35em] pr-[0.15em] py-[0.42em] text-right font-mono text-[0.95em] font-semibold tabular-nums focus:outline-none ${
                                  isIngredientOutOfStock(r.ing)
                                    ? 'text-[#B91C1C]'
                                    : 'text-[var(--theme-accent)]'
                                }`}
                              />
                            </td>
                          );

                        case 'qty':
                          return (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <NumericDraftInput
                                showStepper
                                min={0}
                                step={1}
                                shiftStep={10}
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.quantityGrams}
                                title={`${r.ing.quantityGrams} ${formatUnit(r.ing.unit, language)}`}
                                onFocus={() => selectIngCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onChangeNumber={(nextVal) =>
                                  onUpdateIngredient(
                                    {
                                      ...r.ing,
                                      quantityGrams: nextVal,
                                    },
                                    { silent: true, coalesceKey: `ing-edit-${r.ing.id}` }
                                  )
                                }
                                className="w-full bg-transparent pl-[0.35em] pr-[0.15em] py-[0.42em] text-right font-mono text-[0.95em] text-[#181917] tabular-nums focus:outline-none"
                              />
                            </td>
                          );

                        case 'price':
                          return (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <NumericDraftInput
                                showStepper
                                min={0}
                                step={10}
                                shiftStep={100}
                                emptyWhenZero
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.priceTotal}
                                onFocus={() => selectIngCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onChangeNumber={(nextVal) =>
                                  onUpdateIngredient(
                                    {
                                      ...r.ing,
                                      priceTotal: nextVal,
                                    },
                                    { silent: true, coalesceKey: `ing-edit-${r.ing.id}` }
                                  )
                                }
                                className="w-full bg-transparent pl-[0.35em] pr-[0.15em] py-[0.42em] text-right font-mono text-[0.95em] text-[#181917] tabular-nums focus:outline-none"
                              />
                            </td>
                          );

                        case 'unitPrice':
                          return (
                            <td
                              key={col}
                              tabIndex={0}
                              data-cell={`${rowIdx}-${colIdx}`}
                              onFocus={() => selectIngCell(rowIdx, colIdx)}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, false, true)}
                              title={`${formatCurrencyDecimal(r.unitPrice, language, currency)}/${formatUnit(r.ing.unit, language)}`}
                              className={`overflow-hidden truncate border-b border-r border-[#E1DFDD] px-[0.5em] py-[0.42em] text-right font-mono text-[0.95em] text-[#323130] tabular-nums focus:outline-none ${cellHighlight(rowIdx, colIdx, true)}`}
                            >
                              {formatCurrencyDecimal(r.unitPrice, language, currency)}
                            </td>
                          );

                        case 'ifra':
                          return (
                            <td
                              key={col}
                              tabIndex={0}
                              data-cell={`${rowIdx}-${colIdx}`}
                              onFocus={() => selectIngCell(rowIdx, colIdx)}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, false, true)}
                              title={r.ifraDisplay}
                              className={`overflow-hidden truncate border-b border-r border-[#E1DFDD] px-[0.5em] py-[0.42em] text-right font-mono text-[0.92em] text-[#323130] tabular-nums focus:outline-none ${cellHighlight(rowIdx, colIdx, true)}`}
                            >
                              {r.ifraDisplay}
                            </td>
                          );

                        case 'supplier':
                          return (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <input
                                type="text"
                                size={1}
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.supplier || ''}
                                title={r.ing.supplier || ''}
                                onFocus={() => selectIngCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onChange={(e) =>
                                  onUpdateIngredient(
                                    { ...r.ing, supplier: e.target.value },
                                    { silent: true, coalesceKey: `ing-edit-${r.ing.id}` }
                                  )
                                }
                                className="w-full min-w-0 bg-transparent px-[0.5em] py-[0.42em] text-[0.95em] text-[#575955] focus:outline-none"
                              />
                            </td>
                          );

                        case 'storage':
                          return (
                            <td
                              key={col}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              <input
                                type="text"
                                size={1}
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.storageLocation || ''}
                                title={r.ing.storageLocation || ''}
                                onFocus={() => selectIngCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onChange={(e) =>
                                  onUpdateIngredient(
                                    { ...r.ing, storageLocation: e.target.value },
                                    { silent: true, coalesceKey: `ing-edit-${r.ing.id}` }
                                  )
                                }
                                className="w-full min-w-0 bg-transparent px-[0.5em] py-[0.42em] text-[0.95em] text-[#575955] focus:outline-none"
                              />
                            </td>
                          );

                        case 'tags': {
                          const tagText =
                            (r.ing.tags || []).length > 0
                              ? (r.ing.tags || []).map((tg) => `#${tg}`).join(' ')
                              : '—';
                          return (
                            <td
                              key={col}
                              tabIndex={0}
                              data-cell={`${rowIdx}-${colIdx}`}
                              onFocus={() => selectIngCell(rowIdx, colIdx)}
                              onClick={() => selectIngCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, false, true)}
                              title={tagText}
                              className={`overflow-hidden border-b border-r border-[#E1DFDD] px-[0.5em] py-[0.42em] text-[0.92em] text-[#605E5C] truncate focus:outline-none ${cellHighlight(rowIdx, colIdx)}`}
                            >
                              {tagText}
                            </td>
                          );
                        }
                      }
                    })}

                    {/* Actions (pinned right so Delete & Edit are always visible) */}
                    <td
                      style={
                        isRowSel || isRowAct
                          ? {
                              backgroundImage: `linear-gradient(color-mix(in srgb, var(--theme-accent) ${isRowSel ? '13%' : '8%'}, transparent), color-mix(in srgb, var(--theme-accent) ${isRowSel ? '13%' : '8%'}, transparent))`,
                            }
                          : undefined
                      }
                      className={`sticky right-0 z-10 border-b border-l border-[#E1DFDD] px-[0.3em] text-center shadow-[-3px_0_6px_-3px_rgba(0,0,0,0.06)] ${
                        rowIdx % 2 === 1 ? 'bg-[#FAF9F8]' : 'bg-white'
                      }`}
                    >
                      <div className="inline-flex items-center gap-0.5">
                        {r.ing.status === 'in_stock' &&
                        !isIngredientOutOfStock(r.ing) &&
                        onMarkOutOfStock ? (
                          <button
                            type="button"
                            onClick={() => onMarkOutOfStock(r.ing)}
                            className="rounded p-[0.25em] text-[#B91C1C] hover:bg-[#FEF2F2]"
                            title={tr(language, {
                              ru: 'Закончился (обнулить и перезаказать)',
                              en: 'Out of stock (set 0 & reorder)',
                              it: 'Esaurito (azzera e riordina)',
                              es: 'Agotado (poner a 0 y reordenar)',
                              de: 'Aufgebraucht (0 & nachbestellen)',
                            })}
                          >
                            <PackageX className="h-[1.05em] w-[1.05em]" />
                          </button>
                        ) : (isIngredientOutOfStock(r.ing) ||
                            r.ing.status === 'wishlist' ||
                            r.ing.status === 'ordered') &&
                          onOpenReorder ? (
                          <button
                            type="button"
                            onClick={() => onOpenReorder(r.ing)}
                            className="rounded p-[0.25em] text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)]"
                            title={tr(language, {
                              ru: 'Перезаказать',
                              en: 'Reorder',
                              it: 'Riordina',
                              es: 'Reordenar',
                              de: 'Nachbestellen',
                            })}
                          >
                            <RotateCcw className="h-[1.05em] w-[1.05em]" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => onEditIngredientModal(r.ing)}
                          className="rounded p-[0.25em] text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917]"
                          title={tr(language, { ru: 'Открыть карточку', en: 'Edit details', it: 'Modifica', es: 'Editar', de: 'Bearbeiten' })}
                        >
                          <Edit3 className="h-[1.05em] w-[1.05em]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteIngredient(r.ing.id)}
                          className="rounded p-[0.25em] text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                          title={tr(language, { ru: 'Удалить', en: 'Delete', it: 'Elimina', es: 'Eliminar', de: 'Löschen' })}
                        >
                          <Trash2 className="h-[1.05em] w-[1.05em]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>

          <tfoot className="sticky bottom-0 z-20 bg-[#F3F2F1] font-semibold text-[#181917]">
            <tr>
              <td className="border-t-2 border-r border-[#D2D0CE] bg-[#EAEAE6] py-[0.45em] text-center font-mono text-[0.9em] font-bold text-[var(--theme-accent)]">
                Σ
              </td>
              {activeCols.map((col, idx) => {
                if (idx === 0) {
                  return (
                    <td
                      key={`foot-${col}`}
                      className="overflow-hidden truncate border-t-2 border-r border-[#D2D0CE] px-[0.5em] py-[0.45em] text-[0.95em] whitespace-nowrap"
                    >
                      {tr(language, {
                        ru: `Позиций: ${rows.length}`,
                        en: `Items: ${rows.length}`,
                        it: `Voci: ${rows.length}`,
                        es: `Elementos: ${rows.length}`,
                        de: `Gesamt: ${rows.length}`,
                      })}
                    </td>
                  );
                }
                if (col === 'stock') {
                  return (
                    <td
                      key={`foot-${col}`}
                      title={`${totals.totalStockGrams.toFixed(1)} ${gUnit}`}
                      className="overflow-hidden truncate border-t-2 border-r border-[#D2D0CE] px-[0.5em] py-[0.45em] text-right font-mono text-[0.92em] text-[var(--theme-accent)] tabular-nums whitespace-nowrap"
                    >
                      {totals.totalStockGrams.toFixed(0)} {gUnit}
                    </td>
                  );
                }
                if (col === 'qty') {
                  return (
                    <td
                      key={`foot-${col}`}
                      title={`${totals.totalPackGrams.toFixed(1)} ${gUnit}`}
                      className="overflow-hidden truncate border-t-2 border-r border-[#D2D0CE] px-[0.5em] py-[0.45em] text-right font-mono text-[0.92em] tabular-nums whitespace-nowrap"
                    >
                      {totals.totalPackGrams.toFixed(0)} {gUnit}
                    </td>
                  );
                }
                if (col === 'price') {
                  return (
                    <td
                      key={`foot-${col}`}
                      title={formatCurrencyRub(totals.totalPrice, language, currency)}
                      className="overflow-hidden truncate border-t-2 border-r border-[#D2D0CE] px-[0.5em] py-[0.45em] text-right font-mono text-[0.92em] tabular-nums whitespace-nowrap"
                    >
                      {formatCurrencyRub(totals.totalPrice, language, currency)}
                    </td>
                  );
                }
                return (
                  <td
                    key={`foot-${col}`}
                    className="border-t-2 border-r border-[#D2D0CE] px-[0.5em] py-[0.45em] text-[0.92em] text-[#6B6D68]"
                  />
                );
              })}
              <td className="sticky right-0 z-30 border-t-2 border-l border-[#D2D0CE] bg-[#F3F2F1] shadow-[-3px_0_6px_-3px_rgba(0,0,0,0.06)]" />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2B. WISHLIST & REORDER EXCEL SPREADSHEET (WishlistTabView compact mode)
 * ============================================================================ */

export interface WishlistExcelSheetProps {
  ingredients: Ingredient[];
  projects: PerfumeProject[];
  estimates?: ProjectEstimateItem[];
  language: AppLanguage;
  currency: AppCurrency;
  onUpdateIngredient: (
    ing: Ingredient,
    options?: { silent?: boolean; coalesceKey?: string }
  ) => void;
  onDeleteIngredient: (id: string) => void;
  onOpenReorder: (ing: Ingredient) => void;
  onMarkPurchasedToStock: (ing: Ingredient) => void;
  onReceiveOrderedToStock: (ing: Ingredient) => void;
  onAddToEstimate?: (ing: Ingredient) => void;
  onToast?: (message: string) => void;
  embedded?: boolean;
}

type WishlistColId =
  | 'name'
  | 'cas'
  | 'status'
  | 'project'
  | 'tier'
  | 'family'
  | 'qty'
  | 'unit'
  | 'price'
  | 'unitPrice'
  | 'supplier'
  | 'url';

type WishlistSortKey =
  | 'default'
  | 'name'
  | 'cas'
  | 'status'
  | 'project'
  | 'tier'
  | 'family'
  | 'qty'
  | 'price'
  | 'unitPrice'
  | 'supplier';

const WISHLIST_COLS: WishlistColId[] = [
  'name',
  'cas',
  'status',
  'project',
  'tier',
  'family',
  'qty',
  'unit',
  'price',
  'unitPrice',
  'supplier',
  'url',
];

export function WishlistExcelSheet({
  ingredients,
  projects,
  estimates = [],
  language,
  currency,
  onUpdateIngredient,
  onDeleteIngredient,
  onOpenReorder,
  onMarkPurchasedToStock,
  onReceiveOrderedToStock,
  onAddToEstimate,
  onToast,
  embedded = false,
}: WishlistExcelSheetProps) {
  const [activeCell, setActiveCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const [selectionAxis, setSelectionAxis] = useState<SelectionAxis>('cell');
  const [tableScale, setTableScale] = useTableScale();
  const [sortKey, setSortKey] = useState<WishlistSortKey>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [copiedFlag, setCopiedFlag] = useState(false);
  const gridRef = useRef<HTMLTableElement>(null);
  const scrollBoxRef = useRef<HTMLDivElement>(null);
  const scrollBoxMaxHeight = useViewportFitMaxHeight(scrollBoxRef, 240);

  const selectCell = (row: number, col: number) => {
    setActiveCell({ row, col });
    setSelectionAxis('cell');
  };

  const currencySym = getCurrencySymbol(currency);

  const rows = useMemo(() => {
    const list = ingredients.map((ing) => {
      const isDepleted = isIngredientOutOfStock(ing);
      const unitPrice = getIngredientUnitPriceForUnit(ing, ing.unit);
      const projectMode: 'planned' | 'used' = isDepleted ? 'used' : 'planned';
      const projectSummary = getIngredientProjectUsageSummary(
        ing,
        projects,
        estimates,
        projectMode
      );
      const statusText = isDepleted
        ? tr(language, {
            ru: 'Закончилось (0)',
            en: 'Out (0)',
            it: 'Esaurito (0)',
            es: 'Agotado (0)',
            de: 'Leer (0)',
          })
        : getIngredientStatusLabel(ing.status, language);

      return {
        ing,
        isDepleted,
        unitPrice,
        projectMode,
        projectText: projectSummary.displayText,
        statusText,
      };
    });

    if (sortKey === 'default') return list;
    const mul = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return a.ing.name.localeCompare(b.ing.name) * mul;
        case 'cas':
          return (a.ing.inciOrCas || '').localeCompare(b.ing.inciOrCas || '') * mul;
        case 'status':
          return a.statusText.localeCompare(b.statusText) * mul;
        case 'project':
          return a.projectText.localeCompare(b.projectText) * mul;
        case 'tier':
          return a.ing.tier.localeCompare(b.ing.tier) * mul;
        case 'family':
          return a.ing.family.localeCompare(b.ing.family) * mul;
        case 'qty':
          return (a.ing.quantityGrams - b.ing.quantityGrams) * mul;
        case 'price':
          return (a.ing.priceTotal - b.ing.priceTotal) * mul;
        case 'unitPrice':
          return (a.unitPrice - b.unitPrice) * mul;
        case 'supplier':
          return (a.ing.supplier || '').localeCompare(b.ing.supplier || '') * mul;
        default:
          return 0;
      }
    });
  }, [ingredients, projects, estimates, language, sortKey, sortDir]);

  const totalPrice = useMemo(
    () => rows.reduce((sum, r) => sum + (r.ing.priceTotal || 0), 0),
    [rows]
  );

  const toggleSort = (key: WishlistSortKey) => {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else setSortKey('default');
    } else {
      setSortKey(key);
      setSortDir(key === 'price' || key === 'unitPrice' || key === 'qty' ? 'desc' : 'asc');
    }
  };

  const focusCell = (rowIdx: number, colIdx: number) => {
    if (rows.length === 0) return;
    const clampedRow = Math.max(0, Math.min(rows.length - 1, rowIdx));
    const clampedCol = Math.max(0, Math.min(WISHLIST_COLS.length - 1, colIdx));
    setActiveCell({ row: clampedRow, col: clampedCol });
    setSelectionAxis('cell');
    const el = gridRef.current?.querySelector<HTMLElement>(
      `[data-cell="${clampedRow}-${clampedCol}"]`
    );
    if (el) {
      el.focus();
      if (el instanceof HTMLInputElement && el.type !== 'number') {
        el.select();
      }
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLElement>,
    rowIdx: number,
    colIdx: number,
    isSelect = false,
    allowHorizontalArrows = false
  ) => {
    if (e.key === 'Escape') {
      setSelectionAxis('cell');
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      focusCell(e.shiftKey ? rowIdx - 1 : rowIdx + 1, colIdx);
    } else if (!isSelect && e.key === 'ArrowDown') {
      e.preventDefault();
      focusCell(rowIdx + 1, colIdx);
    } else if (!isSelect && e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(rowIdx - 1, colIdx);
    } else if (allowHorizontalArrows && e.key === 'ArrowRight') {
      e.preventDefault();
      focusCell(rowIdx, colIdx + 1);
    } else if (allowHorizontalArrows && e.key === 'ArrowLeft') {
      e.preventDefault();
      focusCell(rowIdx, colIdx - 1);
    }
  };

  const getHeaderLabel = (col: WishlistColId): string => {
    switch (col) {
      case 'name':
        return tr(language, { ru: 'Название', en: 'Name', it: 'Nome', es: 'Nombre', de: 'Name' });
      case 'cas':
        return 'CAS / INCI';
      case 'status':
        return tr(language, { ru: 'Статус', en: 'Status', it: 'Stato', es: 'Estado', de: 'Status' });
      case 'project':
        return tr(language, {
          ru: 'В проекте (план / факт)',
          en: 'For project (plan / used)',
          it: 'Per progetto',
          es: 'Para proyecto',
          de: 'Für Projekt',
        });
      case 'tier':
        return tr(language, { ru: 'Нота', en: 'Tier', it: 'Nota', es: 'Nota', de: 'Note' });
      case 'family':
        return tr(language, { ru: 'Семейство', en: 'Family', it: 'Famiglia', es: 'Familia', de: 'Familie' });
      case 'qty':
        return tr(language, { ru: 'Фасовка', en: 'Pack', it: 'Conf.', es: 'Envase', de: 'Gebinde' });
      case 'unit':
        return tr(language, { ru: 'Ед.', en: 'Unit', it: 'U.', es: 'Un.', de: 'Einh.' });
      case 'price':
        return tr(language, { ru: 'Цена', en: 'Price', it: 'Prezzo', es: 'Precio', de: 'Preis' });
      case 'unitPrice':
        return tr(language, {
          ru: `${currencySym}/ед`,
          en: `${currencySym}/u`,
          it: `${currencySym}/u`,
          es: `${currencySym}/u`,
          de: `${currencySym}/E`,
        });
      case 'supplier':
        return tr(language, { ru: 'Магазин', en: 'Store', it: 'Negozio', es: 'Tienda', de: 'Shop' });
      case 'url':
        return tr(language, { ru: 'Ссылка', en: 'Link', it: 'Link', es: 'Enlace', de: 'Link' });
    }
  };

  const handleCopyTsv = async () => {
    const headers = WISHLIST_COLS.map((col) => getHeaderLabel(col));
    const body = rows.map((r) =>
      WISHLIST_COLS.map((col) => {
        switch (col) {
          case 'name':
            return r.ing.name;
          case 'cas':
            return r.ing.inciOrCas || '';
          case 'status':
            return r.statusText;
          case 'project':
            return r.projectText;
          case 'tier':
            return getNoteTierLabel(r.ing.tier, language);
          case 'family':
            return getOlfactoryFamilyLabel(r.ing.family, language);
          case 'qty':
            return r.ing.quantityGrams;
          case 'unit':
            return formatUnit(r.ing.unit, language);
          case 'price':
            return r.ing.priceTotal;
          case 'unitPrice':
            return r.unitPrice.toFixed(2);
          case 'supplier':
            return r.ing.supplier || '';
          case 'url':
            return r.ing.purchaseUrl || '';
        }
      })
    );

    const ok = await copyTsvToClipboard([headers, ...body]);
    if (ok) {
      setCopiedFlag(true);
      window.setTimeout(() => setCopiedFlag(false), 1800);
      onToast?.(
        tr(language, {
          ru: 'Вишлист скопирован для Excel (Ctrl+V)',
          en: 'Wishlist copied for Excel (Ctrl+V)',
          it: 'Lista copiata per Excel (Ctrl+V)',
          es: 'Lista copiada para Excel (Ctrl+V)',
          de: 'Wunschliste für Excel kopiert (Strg+V)',
        })
      );
    }
  };

  const safeActiveRow = rows.length > 0 ? Math.min(activeCell.row, rows.length - 1) : 0;
  const clampedActiveCol = Math.min(activeCell.col, WISHLIST_COLS.length - 1);
  const activeRow = rows[safeActiveRow];
  const activeColId = WISHLIST_COLS[clampedActiveCol] || 'name';
  const activeColLetter = COL_LETTERS[clampedActiveCol] || String(clampedActiveCol + 1);
  const activeCoord =
    rows.length === 0
      ? 'A1'
      : selectionAxis === 'row'
        ? `${safeActiveRow + 2}:${safeActiveRow + 2}`
        : selectionAxis === 'col'
          ? `${activeColLetter}:${activeColLetter}`
          : `${activeColLetter}${safeActiveRow + 2}`;

  const formulaBarText = useMemo(() => {
    if (!activeRow) return '—';
    const u = formatUnit(activeRow.ing.unit, language);
    if (selectionAxis === 'row') {
      return `${tr(language, { ru: 'Строка', en: 'Row', it: 'Riga', es: 'Fila', de: 'Zeile' })} ${safeActiveRow + 2}: ${activeRow.ing.name} · ${activeRow.statusText} · ${activeRow.ing.quantityGrams} ${u} · ${formatCurrencyRub(activeRow.ing.priceTotal, language, currency)}${activeRow.projectText ? ` · ${activeRow.projectText}` : ''}`;
    }
    if (selectionAxis === 'col') {
      const colLabel = getHeaderLabel(activeColId);
      const colPrefix = `${tr(language, { ru: 'Столбец', en: 'Column', it: 'Colonna', es: 'Columna', de: 'Spalte' })} ${activeColLetter}: ${colLabel}`;
      if (activeColId === 'price') {
        return `${colPrefix} · Σ ${formatCurrencyRub(totalPrice, language, currency)}`;
      }
      return `${colPrefix} · ${rows.length}`;
    }
    switch (activeColId) {
      case 'name':
        return activeRow.ing.name;
      case 'cas':
        return activeRow.ing.inciOrCas || '—';
      case 'status':
        return activeRow.statusText;
      case 'project':
        return activeRow.projectText || '—';
      case 'tier':
        return getNoteTierLabel(activeRow.ing.tier, language);
      case 'family':
        return getOlfactoryFamilyLabel(activeRow.ing.family, language);
      case 'qty':
        return `${activeRow.ing.quantityGrams} ${u}`;
      case 'unit':
        return u;
      case 'price':
        return formatCurrencyRub(activeRow.ing.priceTotal, language, currency);
      case 'unitPrice':
        return `${formatCurrencyDecimal(activeRow.unitPrice, language, currency)}/${u}`;
      case 'supplier':
        return activeRow.ing.supplier || '—';
      case 'url':
        return activeRow.ing.purchaseUrl || '—';
    }
  }, [
    activeRow,
    selectionAxis,
    safeActiveRow,
    activeColId,
    activeColLetter,
    totalPrice,
    rows.length,
    language,
    currency,
  ]);

  const renderSortIcon = (key: WishlistSortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-[0.92em] w-[0.92em] opacity-35 shrink-0" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-[0.92em] w-[0.92em] text-[var(--theme-accent)] shrink-0" />
    ) : (
      <ArrowDown className="h-[0.92em] w-[0.92em] text-[var(--theme-accent)] shrink-0" />
    );
  };

  const cellHighlight = (r: number, c: number, isMuted = false) =>
    getSpreadsheetCellSurface({
      isActiveCell: selectionAxis === 'cell' && safeActiveRow === r && clampedActiveCol === c,
      isRowSelected: selectionAxis === 'row' && safeActiveRow === r,
      isColSelected: selectionAxis === 'col' && clampedActiveCol === c,
      isRowHighlighted: safeActiveRow === r,
      isColHighlighted: clampedActiveCol === c,
      isMuted,
      isAltRow: r % 2 === 1,
    });

  const colMeta: Record<
    WishlistColId,
    { widthPx: number; flexible?: boolean; sortKey?: WishlistSortKey; align?: 'left' | 'right'; tinted?: boolean }
  > = {
    name: { widthPx: 185, flexible: true, sortKey: 'name', align: 'left' },
    cas: { widthPx: 102, sortKey: 'cas', align: 'left' },
    status: { widthPx: 112, sortKey: 'status', align: 'left' },
    project: { widthPx: 190, sortKey: 'project', align: 'left' },
    tier: { widthPx: 76, sortKey: 'tier', align: 'left' },
    family: { widthPx: 112, sortKey: 'family', align: 'left' },
    qty: { widthPx: 74, sortKey: 'qty', align: 'right' },
    unit: { widthPx: 58, align: 'left' },
    price: { widthPx: 84, sortKey: 'price', align: 'right' },
    unitPrice: { widthPx: 74, sortKey: 'unitPrice', align: 'right', tinted: true },
    supplier: { widthPx: 108, sortKey: 'supplier', align: 'left' },
    url: { widthPx: 132, align: 'left' },
  };

  const ROW_NUM_COL_PX = 34;
  const ACTIONS_COL_PX = 104;
  const tableFontPx = (BASE_TABLE_FONT_PX * tableScale).toFixed(1);
  const tableMinWidthPx = useMemo(
    () =>
      Math.round(
        (ROW_NUM_COL_PX +
          ACTIONS_COL_PX +
          WISHLIST_COLS.reduce((sum, col) => sum + colMeta[col].widthPx, 0)) *
          tableScale
      ),
    [tableScale]
  );

  return (
    <div
      className={
        embedded
          ? 'bg-white rounded-b-lg overflow-hidden border-t border-[#D2D0CE]'
          : 'rounded-lg border border-[#D2D0CE] bg-white overflow-hidden'
      }
    >
      {/* Formula Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D2D0CE] bg-[#F3F2F1] px-2.5 py-1.5">
        <div className="flex items-center min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white overflow-hidden">
          <div className="w-14 shrink-0 border-r border-[#E1DFDD] bg-[#FAF9F8] px-2 py-1 text-center font-mono text-[11px] font-semibold text-[#181917] tabular-nums select-none">
            {activeCoord}
          </div>
          <div className="px-2 py-1 border-r border-[#E1DFDD] font-mono italic text-[11px] font-semibold text-[#6B6D68] select-none">
            fx
          </div>
          <div className="min-w-0 flex-1 truncate px-2.5 py-1 font-mono text-[11.5px] text-[#181917] tabular-nums">
            {formulaBarText}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <TableZoomControl
            scale={tableScale}
            onChangeScale={setTableScale}
            language={language}
          />
          {activeRow && selectionAxis !== 'col' && (activeRow.isDepleted || activeRow.ing.status === 'wishlist') && (
            <button
              type="button"
              onClick={() => onOpenReorder(activeRow.ing)}
              className="inline-flex items-center gap-1.5 rounded border border-[var(--theme-accent)]/40 bg-[var(--theme-accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--theme-accent)] hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>
                {activeRow.isDepleted
                  ? tr(language, { ru: 'Перезаказать', en: 'Reorder', it: 'Riordina', es: 'Reordenar', de: 'Nachbestellen' })
                  : tr(language, { ru: 'Заказать', en: 'Order', it: 'Ordina', es: 'Pedir', de: 'Bestellen' })}
              </span>
            </button>
          )}
          {activeRow && selectionAxis !== 'col' && activeRow.ing.status === 'wishlist' && (
            <button
              type="button"
              onClick={() => onMarkPurchasedToStock(activeRow.ing)}
              className="inline-flex items-center gap-1.5 rounded border border-emerald-300 bg-[#ECFDF5] px-2.5 py-1 text-xs font-medium text-[#15803D] hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{tr(language, { ru: 'Куплено', en: 'Bought', it: 'Preso', es: 'Comprado', de: 'Gekauft' })}</span>
            </button>
          )}
          {activeRow && selectionAxis !== 'col' && activeRow.ing.status === 'ordered' && (
            <button
              type="button"
              onClick={() => onReceiveOrderedToStock(activeRow.ing)}
              className="inline-flex items-center gap-1.5 rounded border border-emerald-300 bg-[#ECFDF5] px-2.5 py-1 text-xs font-medium text-[#15803D] hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>{tr(language, { ru: 'На склад', en: 'To stock', it: 'In magazzino', es: 'Al stock', de: 'Ins Lager' })}</span>
            </button>
          )}
          {activeRow && selectionAxis !== 'col' && (
            <button
              type="button"
              onClick={() => onDeleteIngredient(activeRow.ing.id)}
              className="inline-flex items-center gap-1.5 rounded border border-[#E4E4E0] bg-white px-2.5 py-1 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] hover:border-[#FCA5A5] transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{tr(language, { ru: 'Удалить', en: 'Delete', it: 'Elimina', es: 'Eliminar', de: 'Löschen' })}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleCopyTsv()}
            className="inline-flex items-center gap-1.5 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:bg-[#FAF9F8] transition-colors whitespace-nowrap shrink-0"
          >
            {copiedFlag ? (
              <Check className="h-3.5 w-3.5 text-[#15803D]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#575955]" />
            )}
            <span>
              {copiedFlag
                ? tr(language, { ru: 'Скопировано', en: 'Copied', it: 'Copiato', es: 'Copiado', de: 'Kopiert' })
                : tr(language, { ru: 'Копировать для Excel', en: 'Copy for Excel', it: 'Copia per Excel', es: 'Copiar para Excel', de: 'Für Excel kopieren' })}
            </span>
          </button>
        </div>
      </div>

      <div
        ref={scrollBoxRef}
        style={scrollBoxMaxHeight ? { maxHeight: `${scrollBoxMaxHeight}px` } : undefined}
        className="overflow-auto max-h-[65vh]"
      >
        <table
          ref={gridRef}
          style={{ fontSize: `${tableFontPx}px`, minWidth: `${tableMinWidthPx}px` }}
          className="w-full table-fixed border-collapse select-none"
        >
          <colgroup>
            <col style={{ width: `${Math.round(ROW_NUM_COL_PX * tableScale)}px` }} />
            {WISHLIST_COLS.map((col) => {
              const meta = colMeta[col];
              return (
                <col
                  key={`wl-col-${col}`}
                  style={meta.flexible ? undefined : { width: `${Math.round(meta.widthPx * tableScale)}px` }}
                />
              );
            })}
            <col style={{ width: `${Math.round(ACTIONS_COL_PX * tableScale)}px` }} />
          </colgroup>
          <thead className="sticky top-0 z-20">
            <tr className="bg-[#F3F2F1] text-[0.82em] font-mono text-[#787A74]">
              <th
                onClick={() => setSelectionAxis('cell')}
                className="border-b border-r border-[#D2D0CE] bg-[#EAEAE6] py-[0.25em] text-center font-normal cursor-pointer"
              >
                #
              </th>
              {WISHLIST_COLS.map((col, idx) => {
                const isColSel = selectionAxis === 'col' && clampedActiveCol === idx && rows.length > 0;
                const isColAct = clampedActiveCol === idx && rows.length > 0;
                const letter = COL_LETTERS[idx] || String(idx + 1);
                return (
                  <th
                    key={`wl-letter-${col}`}
                    onClick={() => {
                      if (rows.length === 0) return;
                      if (selectionAxis === 'col' && clampedActiveCol === idx) {
                        setSelectionAxis('cell');
                      } else {
                        setActiveCell((prev) => ({ row: prev.row, col: idx }));
                        setSelectionAxis('col');
                      }
                    }}
                    className={`border-b border-r border-[#D2D0CE] py-[0.25em] text-center font-medium cursor-pointer transition-colors ${
                      isColSel
                        ? 'bg-[var(--theme-accent)] text-white font-bold'
                        : isColAct
                          ? 'bg-[var(--theme-accent)]/[0.16] text-[var(--theme-accent)] font-bold'
                          : 'hover:bg-[#E4E4E0]'
                    }`}
                  >
                    {letter}
                  </th>
                );
              })}
              <th className="sticky right-0 z-30 border-b border-l border-[#D2D0CE] bg-[#EAEAE6] shadow-[-3px_0_6px_-3px_rgba(0,0,0,0.08)]" />
            </tr>
            <tr className="bg-[#FAF9F8] text-[0.92em] font-semibold text-[#323130]">
              <th className="border-b-2 border-r border-[#D2D0CE] bg-[#F3F2F1] py-[0.42em] text-center font-mono text-[0.86em] text-[#787A74]">
                1
              </th>
              {WISHLIST_COLS.map((col, idx) => {
                const meta = colMeta[col];
                const label = getHeaderLabel(col);
                const isColSel = selectionAxis === 'col' && clampedActiveCol === idx && rows.length > 0;
                const isColAct = clampedActiveCol === idx && rows.length > 0;
                const hdrBg = isColSel
                  ? 'bg-[var(--theme-accent)]/[0.16] text-[#181917]'
                  : isColAct
                    ? 'bg-[var(--theme-accent)]/[0.08] text-[#181917]'
                    : meta.tinted
                      ? 'bg-[#F8F8F7]'
                      : '';
                return (
                  <th
                    key={`wl-hdr-${col}`}
                    className={`overflow-hidden border-b-2 border-r border-[#D2D0CE] ${hdrBg} ${
                      meta.sortKey
                        ? 'p-0'
                        : `px-[0.5em] py-[0.42em] ${meta.align === 'right' ? 'text-right' : 'text-left'}`
                    }`}
                  >
                    {meta.sortKey ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(meta.sortKey!)}
                        title={label}
                        className={`flex w-full min-w-0 items-center ${
                          meta.align === 'right' ? 'justify-end' : 'justify-between'
                        } gap-0.5 px-[0.5em] py-[0.42em] hover:bg-[#EDEBE9] whitespace-nowrap`}
                      >
                        <span className="truncate">{label}</span>
                        {renderSortIcon(meta.sortKey)}
                      </button>
                    ) : (
                      <span className="block truncate whitespace-nowrap" title={label}>
                        {label}
                      </span>
                    )}
                  </th>
                );
              })}
              <th className="sticky right-0 z-30 border-b-2 border-l border-[#D2D0CE] bg-[#F3F2F1] px-[0.35em] py-[0.42em] text-center text-[0.9em] font-semibold text-[#323130] whitespace-nowrap shadow-[-3px_0_6px_-3px_rgba(0,0,0,0.08)]">
                {tr(language, { ru: 'Действ.', en: 'Act.', it: 'Azioni', es: 'Acc.', de: 'Akt.' })}
              </th>
            </tr>
          </thead>

          <tbody>
            {rows.map((r, rowIdx) => {
              const isRowSel = selectionAxis === 'row' && safeActiveRow === rowIdx;
              const isRowAct = safeActiveRow === rowIdx;
              const safeUrl = toSafeHttpUrl(r.ing.purchaseUrl);

              return (
                <tr key={r.ing.id} className="group">
                  <td
                    onClick={() => {
                      if (selectionAxis === 'row' && safeActiveRow === rowIdx) {
                        setSelectionAxis('cell');
                      } else {
                        setActiveCell((prev) => ({ row: rowIdx, col: prev.col }));
                        setSelectionAxis('row');
                      }
                    }}
                    className={`border-b border-r border-[#E1DFDD] text-center font-mono text-[0.86em] tabular-nums select-none cursor-pointer transition-colors ${
                      isRowSel
                        ? 'bg-[var(--theme-accent)] text-white font-bold'
                        : isRowAct
                          ? 'bg-[var(--theme-accent)]/[0.16] text-[var(--theme-accent)] font-bold'
                          : 'bg-[#F3F2F1] text-[#787A74] hover:bg-[#E4E4E0]'
                    }`}
                  >
                    {rowIdx + 2}
                  </td>

                  {WISHLIST_COLS.map((col, colIdx) => {
                    switch (col) {
                      case 'name':
                        return (
                          <td
                            key={col}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <input
                              type="text"
                              size={1}
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.name}
                              title={r.ing.name}
                              onFocus={() => selectCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChange={(e) =>
                                onUpdateIngredient(
                                  { ...r.ing, name: e.target.value },
                                  { silent: true, coalesceKey: `wl-edit-${r.ing.id}` }
                                )
                              }
                              className="w-full min-w-0 bg-transparent px-[0.5em] py-[0.42em] text-[1em] font-medium text-[#181917] focus:outline-none"
                            />
                          </td>
                        );

                      case 'cas':
                        return (
                          <td
                            key={col}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <input
                              type="text"
                              size={1}
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.inciOrCas || ''}
                              title={r.ing.inciOrCas || ''}
                              onFocus={() => selectCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChange={(e) =>
                                onUpdateIngredient(
                                  { ...r.ing, inciOrCas: e.target.value },
                                  { silent: true, coalesceKey: `wl-edit-${r.ing.id}` }
                                )
                              }
                              className="w-full min-w-0 bg-transparent px-[0.5em] py-[0.42em] font-mono text-[0.92em] text-[#575955] focus:outline-none"
                            />
                          </td>
                        );

                      case 'status':
                        return (
                          <td
                            key={col}
                            tabIndex={0}
                            data-cell={`${rowIdx}-${colIdx}`}
                            onFocus={() => selectCell(rowIdx, colIdx)}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, false, true)}
                            title={r.statusText}
                            className={`overflow-hidden truncate border-b border-r border-[#E1DFDD] px-[0.5em] py-[0.42em] text-[0.94em] font-semibold focus:outline-none ${cellHighlight(rowIdx, colIdx, true)} ${
                              r.isDepleted
                                ? 'text-[#B91C1C]'
                                : r.ing.status === 'ordered'
                                  ? 'text-[#B45309]'
                                  : 'text-[#185ABD]'
                            }`}
                          >
                            {r.statusText}
                          </td>
                        );

                      case 'project':
                        return (
                          <td
                            key={col}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <ProjectUsagePicker
                              mode={r.projectMode}
                              variant="cell"
                              language={language}
                              projects={projects}
                              estimates={estimates}
                              ingredient={r.ing}
                              selectedProjectIds={
                                r.projectMode === 'used'
                                  ? r.ing.usedInProjectIds || []
                                  : r.ing.plannedProjectIds || []
                              }
                              note={
                                r.projectMode === 'used'
                                  ? r.ing.usedInProjectNote || ''
                                  : r.ing.plannedProjectNote || ''
                              }
                              dataCell={`${rowIdx}-${colIdx}`}
                              onCellFocus={() => selectCell(rowIdx, colIdx)}
                              onCellKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, false, true)}
                              onChange={({ projectIds, note }) =>
                                onUpdateIngredient(
                                  r.projectMode === 'used'
                                    ? {
                                        ...r.ing,
                                        usedInProjectIds: projectIds,
                                        usedInProjectNote: note,
                                      }
                                    : {
                                        ...r.ing,
                                        plannedProjectIds: projectIds,
                                        plannedProjectNote: note,
                                      },
                                  { silent: true, coalesceKey: `wl-edit-${r.ing.id}` }
                                )
                              }
                            />
                          </td>
                        );

                      case 'tier':
                        return (
                          <td
                            key={col}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <select
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.tier}
                              onFocus={() => selectCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, true)}
                              onChange={(e) =>
                                onUpdateIngredient(
                                  { ...r.ing, tier: e.target.value as NoteTier },
                                  { silent: true }
                                )
                              }
                              className="w-full min-w-0 bg-transparent px-[0.35em] py-[0.42em] text-[0.95em] text-[#323130] focus:outline-none"
                            >
                              {NOTE_TIERS.map((tier) => (
                                <option key={tier} value={tier}>
                                  {getNoteTierShort(tier, language)}
                                </option>
                              ))}
                            </select>
                          </td>
                        );

                      case 'family':
                        return (
                          <td
                            key={col}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <select
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.family}
                              onFocus={() => selectCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, true)}
                              onChange={(e) =>
                                onUpdateIngredient(
                                  { ...r.ing, family: e.target.value as OlfactoryFamilyKey },
                                  { silent: true }
                                )
                              }
                              className="w-full min-w-0 bg-transparent px-[0.35em] py-[0.42em] text-[0.95em] text-[#323130] focus:outline-none"
                            >
                              {OLFACTORY_FAMILIES.map((f) => (
                                <option key={f.key} value={f.key}>
                                  {getOlfactoryFamilyLabel(f.key, language)}
                                </option>
                              ))}
                            </select>
                          </td>
                        );

                      case 'qty':
                        return (
                          <td
                            key={col}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <NumericDraftInput
                              showStepper
                              min={0.1}
                              step={1}
                              shiftStep={10}
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.quantityGrams}
                              onFocus={() => selectCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChangeNumber={(nextVal) =>
                                onUpdateIngredient(
                                  { ...r.ing, quantityGrams: nextVal },
                                  { silent: true, coalesceKey: `wl-edit-${r.ing.id}` }
                                )
                              }
                              className="w-full bg-transparent pl-[0.35em] pr-[0.15em] py-[0.42em] text-right font-mono text-[0.95em] text-[#181917] tabular-nums focus:outline-none"
                            />
                          </td>
                        );

                      case 'unit':
                        return (
                          <td
                            key={col}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <select
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.unit}
                              onFocus={() => selectCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, true)}
                              onChange={(e) =>
                                onUpdateIngredient(
                                  { ...r.ing, unit: e.target.value as MeasurementUnit },
                                  { silent: true }
                                )
                              }
                              className="w-full min-w-0 bg-transparent px-[0.35em] py-[0.42em] text-[0.95em] text-[#323130] focus:outline-none"
                            >
                              {UNITS.map((u) => (
                                <option key={u} value={u}>
                                  {formatUnit(u, language)}
                                </option>
                              ))}
                            </select>
                          </td>
                        );

                      case 'price':
                        return (
                          <td
                            key={col}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <NumericDraftInput
                              showStepper
                              min={0}
                              step={10}
                              shiftStep={100}
                              emptyWhenZero
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.priceTotal}
                              onFocus={() => selectCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChangeNumber={(nextVal) =>
                                onUpdateIngredient(
                                  { ...r.ing, priceTotal: nextVal },
                                  { silent: true, coalesceKey: `wl-edit-${r.ing.id}` }
                                )
                              }
                              className="w-full bg-transparent pl-[0.35em] pr-[0.15em] py-[0.42em] text-right font-mono text-[0.95em] text-[#181917] tabular-nums focus:outline-none"
                            />
                          </td>
                        );

                      case 'unitPrice':
                        return (
                          <td
                            key={col}
                            tabIndex={0}
                            data-cell={`${rowIdx}-${colIdx}`}
                            onFocus={() => selectCell(rowIdx, colIdx)}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, false, true)}
                            className={`overflow-hidden truncate border-b border-r border-[#E1DFDD] px-[0.5em] py-[0.42em] text-right font-mono text-[0.95em] text-[#323130] tabular-nums focus:outline-none ${cellHighlight(rowIdx, colIdx, true)}`}
                          >
                            {r.unitPrice > 0
                              ? formatCurrencyDecimal(r.unitPrice, language, currency)
                              : '—'}
                          </td>
                        );

                      case 'supplier':
                        return (
                          <td
                            key={col}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <input
                              type="text"
                              size={1}
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.supplier || ''}
                              title={r.ing.supplier || ''}
                              onFocus={() => selectCell(rowIdx, colIdx)}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChange={(e) =>
                                onUpdateIngredient(
                                  { ...r.ing, supplier: e.target.value },
                                  { silent: true, coalesceKey: `wl-edit-${r.ing.id}` }
                                )
                              }
                              className="w-full min-w-0 bg-transparent px-[0.5em] py-[0.42em] text-[0.95em] text-[#575955] focus:outline-none"
                            />
                          </td>
                        );

                      case 'url':
                        return (
                          <td
                            key={col}
                            onClick={() => selectCell(rowIdx, colIdx)}
                            className={`overflow-hidden border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <div className="flex items-center min-w-0">
                              <input
                                type="text"
                                size={1}
                                data-cell={`${rowIdx}-${colIdx}`}
                                value={r.ing.purchaseUrl || ''}
                                title={r.ing.purchaseUrl || ''}
                                placeholder="https://..."
                                onFocus={() => selectCell(rowIdx, colIdx)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                onChange={(e) =>
                                  onUpdateIngredient(
                                    { ...r.ing, purchaseUrl: e.target.value },
                                    { silent: true, coalesceKey: `wl-edit-${r.ing.id}` }
                                  )
                                }
                                className="min-w-0 flex-1 bg-transparent px-[0.45em] py-[0.42em] font-mono text-[0.88em] text-[var(--theme-accent)] placeholder:text-[#8B8D87] focus:outline-none"
                              />
                              {safeUrl && (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="px-1.5 text-[var(--theme-accent)] hover:opacity-75 shrink-0"
                                  title={safeUrl}
                                >
                                  <ExternalLink className="h-[0.95em] w-[0.95em]" />
                                </a>
                              )}
                            </div>
                          </td>
                        );
                    }
                  })}

                  <td
                    style={
                      isRowSel || isRowAct
                        ? {
                            backgroundImage: `linear-gradient(color-mix(in srgb, var(--theme-accent) ${isRowSel ? '13%' : '8%'}, transparent), color-mix(in srgb, var(--theme-accent) ${isRowSel ? '13%' : '8%'}, transparent))`,
                          }
                        : undefined
                    }
                    className={`sticky right-0 z-10 border-b border-l border-[#E1DFDD] px-[0.25em] text-center shadow-[-3px_0_6px_-3px_rgba(0,0,0,0.06)] ${
                      rowIdx % 2 === 1 ? 'bg-[#FAF9F8]' : 'bg-white'
                    }`}
                  >
                    <div className="inline-flex items-center gap-0.5">
                      {(r.isDepleted || r.ing.status === 'wishlist') && (
                        <button
                          type="button"
                          onClick={() => onOpenReorder(r.ing)}
                          className="rounded p-[0.25em] text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)]"
                          title={
                            r.isDepleted
                              ? tr(language, { ru: 'Перезаказать', en: 'Reorder', it: 'Riordina', es: 'Reordenar', de: 'Nachbestellen' })
                              : tr(language, { ru: 'Заказать', en: 'Order', it: 'Ordina', es: 'Pedir', de: 'Bestellen' })
                          }
                        >
                          <RotateCcw className="h-[1.02em] w-[1.02em]" />
                        </button>
                      )}
                      {r.ing.status === 'wishlist' && (
                        <button
                          type="button"
                          onClick={() => onMarkPurchasedToStock(r.ing)}
                          className="rounded p-[0.25em] text-[#15803D] hover:bg-[#ECFDF5]"
                          title={tr(language, { ru: 'Куплено (на склад)', en: 'Bought (to stock)', it: 'Acquistato', es: 'Comprado', de: 'Gekauft' })}
                        >
                          <Check className="h-[1.02em] w-[1.02em]" />
                        </button>
                      )}
                      {r.ing.status === 'ordered' && (
                        <button
                          type="button"
                          onClick={() => onReceiveOrderedToStock(r.ing)}
                          className="rounded p-[0.25em] text-[#15803D] hover:bg-[#ECFDF5]"
                          title={tr(language, { ru: 'Принять на склад', en: 'Receive to stock', it: 'In magazzino', es: 'Al stock', de: 'Ins Lager' })}
                        >
                          <MapPin className="h-[1.02em] w-[1.02em]" />
                        </button>
                      )}
                      {projects.length > 0 && onAddToEstimate && (
                        <button
                          type="button"
                          onClick={() => onAddToEstimate(r.ing)}
                          className="rounded p-[0.25em] text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917]"
                          title={tr(language, { ru: 'В смету проекта', en: 'Add to estimate', it: 'Al budget', es: 'Al presupuesto', de: 'Zum Budget' })}
                        >
                          <ShoppingCart className="h-[1.02em] w-[1.02em]" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteIngredient(r.ing.id)}
                        className="rounded p-[0.25em] text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        title={tr(language, { ru: 'Удалить', en: 'Delete', it: 'Elimina', es: 'Eliminar', de: 'Löschen' })}
                      >
                        <Trash2 className="h-[1.02em] w-[1.02em]" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>

          <tfoot className="sticky bottom-0 z-20 bg-[#F3F2F1] font-semibold text-[#181917]">
            <tr>
              <td className="border-t-2 border-r border-[#D2D0CE] bg-[#EAEAE6] py-[0.45em] text-center font-mono text-[0.9em] font-bold text-[var(--theme-accent)]">
                Σ
              </td>
              {WISHLIST_COLS.map((col, idx) => {
                if (idx === 0) {
                  return (
                    <td
                      key={`wl-foot-${col}`}
                      className="overflow-hidden truncate border-t-2 border-r border-[#D2D0CE] px-[0.5em] py-[0.45em] text-[0.95em] whitespace-nowrap"
                    >
                      {tr(language, {
                        ru: `Позиций: ${rows.length}`,
                        en: `Items: ${rows.length}`,
                        it: `Voci: ${rows.length}`,
                        es: `Elementos: ${rows.length}`,
                        de: `Gesamt: ${rows.length}`,
                      })}
                    </td>
                  );
                }
                if (col === 'price') {
                  return (
                    <td
                      key={`wl-foot-${col}`}
                      className="overflow-hidden truncate border-t-2 border-r border-[#D2D0CE] px-[0.5em] py-[0.45em] text-right font-mono text-[0.92em] tabular-nums whitespace-nowrap"
                    >
                      {formatCurrencyRub(totalPrice, language, currency)}
                    </td>
                  );
                }
                return (
                  <td
                    key={`wl-foot-${col}`}
                    className="border-t-2 border-r border-[#D2D0CE] px-[0.5em] py-[0.45em]"
                  />
                );
              })}
              <td className="sticky right-0 z-30 border-t-2 border-l border-[#D2D0CE] bg-[#F3F2F1] shadow-[-3px_0_6px_-3px_rgba(0,0,0,0.06)]" />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. PROJECTS OVERVIEW EXCEL SPREADSHEET (ProjectsOverview)
 * ============================================================================ */

interface ProjectsExcelSheetProps {
  projects: PerfumeProject[];
  language: AppLanguage;
  currency: AppCurrency;
  onSelectProject: (id: string) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
}

type ProjSortKey =
  | 'default'
  | 'code'
  | 'title'
  | 'status'
  | 'concentration'
  | 'actualPct'
  | 'readiness'
  | 'components'
  | 'bottle'
  | 'mass'
  | 'cost'
  | 'updated';

export function ProjectsExcelSheet({
  projects,
  language,
  currency,
  onSelectProject,
  onDuplicateProject,
  onDeleteProject,
}: ProjectsExcelSheetProps) {
  const [selectedRowIdx, setSelectedRowIdx] = useState(0);
  const [selectedColIdx, setSelectedColIdx] = useState(0);
  const [selectionAxis, setSelectionAxis] = useState<SelectionAxis>('cell');
  const [tableScale, setTableScale] = useTableScale();
  const [sortKey, setSortKey] = useState<ProjSortKey>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [copiedFlag, setCopiedFlag] = useState(false);

  const selectProjCell = (rowIdx: number, colIdx: number) => {
    setSelectedRowIdx(rowIdx);
    setSelectedColIdx(colIdx);
    setSelectionAxis('cell');
  };

  const rows = useMemo(() => {
    const list = projects.map((project) => {
      const summary = calculateFormulaSummary(project.components);
      const readiness = calculateFormulaReadiness(project.components, language);
      const top = project.components.filter((c) => c.tier === 'top').length;
      const heart = project.components.filter((c) => c.tier === 'heart').length;
      const base = project.components.filter((c) => c.tier === 'base').length;
      return { project, summary, readiness, top, heart, base };
    });

    if (sortKey === 'default') return list;
    const mul = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (sortKey) {
        case 'code':
          return a.project.code.localeCompare(b.project.code) * mul;
        case 'title':
          return a.project.title.localeCompare(b.project.title) * mul;
        case 'status':
          return a.project.status.localeCompare(b.project.status) * mul;
        case 'concentration':
          return a.project.targetConcentration.localeCompare(b.project.targetConcentration) * mul;
        case 'actualPct':
          return (a.summary.pureConcentrationPercent - b.summary.pureConcentrationPercent) * mul;
        case 'readiness':
          return (a.readiness.percent - b.readiness.percent) * mul;
        case 'components':
          return (a.project.components.length - b.project.components.length) * mul;
        case 'bottle':
          return (a.project.targetBottleMl - b.project.targetBottleMl) * mul;
        case 'mass':
          return (a.summary.totalWeightGrams - b.summary.totalWeightGrams) * mul;
        case 'cost':
          return (a.summary.totalFormulaCost - b.summary.totalFormulaCost) * mul;
        case 'updated':
          return a.project.updatedAt.localeCompare(b.project.updatedAt) * mul;
        default:
          return 0;
      }
    });
  }, [projects, language, sortKey, sortDir]);

  const toggleSort = (key: ProjSortKey) => {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else setSortKey('default');
    } else {
      setSortKey(key);
      setSortDir(key === 'cost' || key === 'readiness' || key === 'updated' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (key: ProjSortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-[0.92em] w-[0.92em] opacity-35 shrink-0" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-[0.92em] w-[0.92em] text-[var(--theme-accent)] shrink-0" />
    ) : (
      <ArrowDown className="h-[0.92em] w-[0.92em] text-[var(--theme-accent)] shrink-0" />
    );
  };

  const totals = useMemo(() => {
    const count = rows.length;
    const avgReadiness =
      count > 0 ? Math.round(rows.reduce((s, r) => s + r.readiness.percent, 0) / count) : 0;
    const totalComponents = rows.reduce((s, r) => s + r.project.components.length, 0);
    const totalCost = rows.reduce((s, r) => s + r.summary.totalFormulaCost, 0);
    return { count, avgReadiness, totalComponents, totalCost };
  }, [rows]);

  const handleCopyTsv = async () => {
    const headers = [
      tr(language, { ru: 'Код', en: 'Code', it: 'Codice', es: 'Código', de: 'Code' }),
      tr(language, { ru: 'Название', en: 'Project', it: 'Progetto', es: 'Proyecto', de: 'Projekt' }),
      tr(language, { ru: 'Статус', en: 'Status', it: 'Stato', es: 'Estado', de: 'Status' }),
      tr(language, { ru: 'Тип', en: 'Type', it: 'Tipo', es: 'Tipo', de: 'Typ' }),
      tr(language, { ru: 'Факт %', en: 'Actual %', it: 'Eff. %', es: 'Real %', de: 'Ist %' }),
      tr(language, { ru: 'Готовность %', en: 'Readiness %', it: 'Maturità %', es: 'Madurez %', de: 'Reife %' }),
      tr(language, { ru: 'Компонентов', en: 'Components', it: 'Componenti', es: 'Componentes', de: 'Komponenten' }),
      tr(language, { ru: 'Флакон (мл)', en: 'Bottle (ml)', it: 'Flacone (ml)', es: 'Frasco (ml)', de: 'Flasche (ml)' }),
      tr(language, { ru: 'Вес (г)', en: 'Mass (g)', it: 'Peso (g)', es: 'Masa (g)', de: 'Masse (g)' }),
      tr(language, { ru: 'Себестоимость', en: 'Cost', it: 'Costo', es: 'Coste', de: 'Kosten' }),
      tr(language, { ru: 'Обновлён', en: 'Updated', it: 'Aggiornato', es: 'Actualizado', de: 'Aktualisiert' }),
    ];
    const body = rows.map((r) => [
      r.project.code,
      r.project.title,
      getProjectStatusLabel(r.project.status, language),
      r.project.targetConcentration,
      r.summary.pureConcentrationPercent.toFixed(1),
      r.readiness.percent,
      r.project.components.length,
      r.project.targetBottleMl,
      r.summary.totalWeightGrams.toFixed(1),
      r.summary.totalFormulaCost.toFixed(2),
      r.project.updatedAt,
    ]);
    const ok = await copyTsvToClipboard([headers, ...body]);
    if (ok) {
      setCopiedFlag(true);
      window.setTimeout(() => setCopiedFlag(false), 1800);
    }
  };

  const handleExportXlsx = () => {
    const aoa: (string | number)[][] = [
      [
        tr(language, { ru: 'Код', en: 'Code', it: 'Codice', es: 'Código', de: 'Code' }),
        tr(language, { ru: 'Название', en: 'Project', it: 'Progetto', es: 'Proyecto', de: 'Projekt' }),
        tr(language, { ru: 'Статус', en: 'Status', it: 'Stato', es: 'Estado', de: 'Status' }),
        tr(language, { ru: 'Концентрация', en: 'Type', it: 'Tipo', es: 'Tipo', de: 'Typ' }),
        tr(language, { ru: 'Факт %', en: 'Actual %', it: 'Eff. %', es: 'Real %', de: 'Ist %' }),
        tr(language, { ru: 'Готовность %', en: 'Readiness %', it: 'Maturità %', es: 'Madurez %', de: 'Reife %' }),
        tr(language, { ru: 'Компоненты', en: 'Components', it: 'Componenti', es: 'Componentes', de: 'Komponenten' }),
        tr(language, { ru: 'Флакон мл', en: 'Bottle ml', it: 'Flacone ml', es: 'Frasco ml', de: 'Flasche ml' }),
        tr(language, { ru: 'Вес г', en: 'Mass g', it: 'Peso g', es: 'Masa g', de: 'Masse g' }),
        tr(language, { ru: 'Себестоимость', en: 'Unit Cost', it: 'Costo', es: 'Coste', de: 'Kosten' }),
        tr(language, { ru: 'Обновлён', en: 'Updated', it: 'Aggiornato', es: 'Actualizado', de: 'Aktualisiert' }),
      ],
      ...rows.map((r) => [
        r.project.code,
        r.project.title,
        getProjectStatusLabel(r.project.status, language),
        r.project.targetConcentration,
        Number(r.summary.pureConcentrationPercent.toFixed(1)),
        r.readiness.percent,
        r.project.components.length,
        r.project.targetBottleMl,
        Number(r.summary.totalWeightGrams.toFixed(1)),
        Number(r.summary.totalFormulaCost.toFixed(2)),
        r.project.updatedAt,
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
      { wch: 10 },
      { wch: 28 },
      { wch: 16 },
      { wch: 12 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 11 },
      { wch: 14 },
      { wch: 13 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Projects');
    void saveWorkbookFile(wb, `perfume-projects-${todayIsoDate()}.xlsx`);
  };

  const safeSelectedRowIdx = rows.length > 0 ? Math.min(selectedRowIdx, rows.length - 1) : 0;
  const safeSelectedColIdx = Math.min(selectedColIdx, 10);
  const activeRow = rows[safeSelectedRowIdx];
  const activeColLetter = COL_LETTERS[safeSelectedColIdx] || 'A';
  const activeCoord = !activeRow
    ? 'A1'
    : selectionAxis === 'row'
      ? `${safeSelectedRowIdx + 2}:${safeSelectedRowIdx + 2}`
      : selectionAxis === 'col'
        ? `${activeColLetter}:${activeColLetter}`
        : `${activeColLetter}${safeSelectedRowIdx + 2}`;

  const projColHeaders = [
    tr(language, { ru: 'Код', en: 'Code', it: 'Cod.', es: 'Cód.', de: 'Code' }),
    tr(language, { ru: 'Название проекта', en: 'Project Name', it: 'Progetto', es: 'Proyecto', de: 'Projektname' }),
    tr(language, { ru: 'Статус', en: 'Status', it: 'Stato', es: 'Estado', de: 'Status' }),
    tr(language, { ru: 'Тип', en: 'Type', it: 'Tipo', es: 'Tipo', de: 'Typ' }),
    tr(language, { ru: 'Факт %', en: 'Act. %', it: 'Eff. %', es: 'Real %', de: 'Ist %' }),
    tr(language, { ru: 'Готовность', en: 'Readiness', it: 'Maturità', es: 'Madurez', de: 'Reife' }),
    tr(language, { ru: 'Комп.', en: 'Comp.', it: 'Comp.', es: 'Comp.', de: 'Komp.' }),
    tr(language, { ru: 'Флакон', en: 'Bottle', it: 'Flac.', es: 'Frasco', de: 'Flasche' }),
    tr(language, { ru: 'Вес', en: 'Mass', it: 'Peso', es: 'Masa', de: 'Masse' }),
    tr(language, { ru: 'Себестоим.', en: 'Cost', it: 'Costo', es: 'Coste', de: 'Kosten' }),
    tr(language, { ru: 'Обновлён', en: 'Updated', it: 'Aggiorn.', es: 'Actual.', de: 'Datum' }),
  ];

  const projFormulaText = !activeRow
    ? '—'
    : selectionAxis === 'col'
      ? `${tr(language, { ru: 'Столбец', en: 'Column', it: 'Colonna', es: 'Columna', de: 'Spalte' })} ${activeColLetter}: ${projColHeaders[safeSelectedColIdx]}${safeSelectedColIdx === 9 ? ` · Σ ${formatCurrencyRub(totals.totalCost, language, currency)}` : ` · ${rows.length}`}`
      : `${activeRow.project.code} · ${activeRow.project.title || '—'}${activeRow.project.idea ? ` — ${activeRow.project.idea}` : ''}`;

  const cellHighlight = (r: number, c: number) =>
    getSpreadsheetCellSurface({
      isActiveCell: selectionAxis === 'cell' && safeSelectedRowIdx === r && safeSelectedColIdx === c,
      isRowSelected: selectionAxis === 'row' && safeSelectedRowIdx === r,
      isColSelected: selectionAxis === 'col' && safeSelectedColIdx === c,
      isRowHighlighted: safeSelectedRowIdx === r,
      isColHighlighted: safeSelectedColIdx === c,
      isAltRow: r % 2 === 1,
    });

  const colHdrSurface = (c: number) => {
    if (rows.length === 0) return '';
    if (selectionAxis === 'col' && safeSelectedColIdx === c) {
      return 'bg-[var(--theme-accent)]/[0.16] text-[#181917]';
    }
    if (safeSelectedColIdx === c) {
      return 'bg-[var(--theme-accent)]/[0.08] text-[#181917]';
    }
    return '';
  };

  const tableFontPx = (BASE_TABLE_FONT_PX * tableScale).toFixed(1);
  const projMinWidthPx = Math.round(1040 * tableScale);

  return (
    <div className="rounded-lg border border-[#D2D0CE] bg-white overflow-hidden">
      {/* Formula Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D2D0CE] bg-[#F3F2F1] px-2.5 py-1.5">
        <div className="flex items-center min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white overflow-hidden">
          <div className="w-14 shrink-0 border-r border-[#E1DFDD] bg-[#FAF9F8] px-2 py-1 text-center font-mono text-[11px] font-semibold text-[#181917] tabular-nums select-none">
            {activeCoord}
          </div>
          <div className="px-2 py-1 border-r border-[#E1DFDD] font-mono italic text-[11px] font-semibold text-[#6B6D68] select-none">
            fx
          </div>
          <div className="min-w-0 flex-1 truncate px-2.5 py-1 font-mono text-[11.5px] text-[#181917]">
            {projFormulaText}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <TableZoomControl
            scale={tableScale}
            onChangeScale={setTableScale}
            language={language}
          />
          <button
            type="button"
            onClick={() => void handleCopyTsv()}
            className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:bg-[#FAF9F8] transition-colors whitespace-nowrap"
          >
            {copiedFlag ? (
              <Check className="h-3.5 w-3.5 text-[#15803D]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#575955]" />
            )}
            <span>
              {copiedFlag
                ? tr(language, { ru: 'Скопировано', en: 'Copied', it: 'Copiato', es: 'Copiado', de: 'Kopiert' })
                : tr(language, { ru: 'Копировать', en: 'Copy TSV', it: 'Copia', es: 'Copiar', de: 'Kopieren' })}
            </span>
          </button>
          <button
            type="button"
            onClick={handleExportXlsx}
            className="inline-flex items-center gap-1 rounded bg-[var(--theme-accent)] px-2.5 py-1 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>.xlsx</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table
          style={{ fontSize: `${tableFontPx}px`, minWidth: `${projMinWidthPx}px` }}
          className="w-full border-collapse select-none"
        >
          <thead>
            <tr className="bg-[#F3F2F1] text-[0.82em] font-mono text-[#787A74]">
              <th
                onClick={() => setSelectionAxis('cell')}
                className="w-[2.6em] border-b border-r border-[#D2D0CE] bg-[#EAEAE6] py-[0.3em] text-center font-normal cursor-pointer"
                title={tr(language, { ru: 'Сбросить выделение строки/столбца', en: 'Reset row/column selection', it: 'Ripristina selezione', es: 'Restablecer selección', de: 'Auswahl zurücksetzen' })}
              >
                #
              </th>
              {COL_LETTERS.slice(0, 11).map((l, idx) => {
                const isColSel = selectionAxis === 'col' && safeSelectedColIdx === idx && rows.length > 0;
                const isColAct = safeSelectedColIdx === idx && rows.length > 0;
                return (
                  <th
                    key={l}
                    onClick={() => {
                      if (rows.length === 0) return;
                      if (selectionAxis === 'col' && safeSelectedColIdx === idx) {
                        setSelectionAxis('cell');
                      } else {
                        setSelectedColIdx(idx);
                        setSelectionAxis('col');
                      }
                    }}
                    title={tr(language, { ru: `Выделить столбец ${l}`, en: `Select column ${l}`, it: `Seleziona colonna ${l}`, es: `Seleccionar columna ${l}`, de: `Spalte ${l} auswählen` })}
                    className={`border-b border-r border-[#D2D0CE] py-[0.25em] text-center font-medium cursor-pointer transition-colors ${
                      isColSel
                        ? 'bg-[var(--theme-accent)] text-white font-bold'
                        : isColAct
                          ? 'bg-[var(--theme-accent)]/[0.16] text-[var(--theme-accent)] font-bold'
                          : 'hover:bg-[#E4E4E0]'
                    }`}
                  >
                    {l}
                  </th>
                );
              })}
              <th className="w-[6.5em] border-b border-[#D2D0CE] bg-[#EAEAE6]" />
            </tr>
            <tr className="bg-[#FAF9F8] text-[0.92em] font-semibold text-[#323130]">
              <th className="border-b-2 border-r border-[#D2D0CE] bg-[#F3F2F1] py-[0.42em] text-center font-mono text-[0.86em] text-[#787A74]">
                1
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 ${colHdrSurface(0)}`} style={{ width: `${Math.round(88 * tableScale)}px` }}>
                <button type="button" onClick={() => toggleSort('code')} className="flex w-full items-center justify-between gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]">
                  <span>{projColHeaders[0]}</span>
                  {renderSortIcon('code')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 ${colHdrSurface(1)}`} style={{ minWidth: `${Math.round(200 * tableScale)}px` }}>
                <button type="button" onClick={() => toggleSort('title')} className="flex w-full items-center justify-between gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]">
                  <span>{projColHeaders[1]}</span>
                  {renderSortIcon('title')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 ${colHdrSurface(2)}`} style={{ width: `${Math.round(122 * tableScale)}px` }}>
                <button type="button" onClick={() => toggleSort('status')} className="flex w-full items-center justify-between gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]">
                  <span>{projColHeaders[2]}</span>
                  {renderSortIcon('status')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 ${colHdrSurface(3)}`} style={{ width: `${Math.round(80 * tableScale)}px` }}>
                <button type="button" onClick={() => toggleSort('concentration')} className="flex w-full items-center justify-between gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]">
                  <span>{projColHeaders[3]}</span>
                  {renderSortIcon('concentration')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 ${colHdrSurface(4)}`} style={{ width: `${Math.round(82 * tableScale)}px` }}>
                <button type="button" onClick={() => toggleSort('actualPct')} className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]">
                  <span>{projColHeaders[4]}</span>
                  {renderSortIcon('actualPct')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 ${colHdrSurface(5)}`} style={{ width: `${Math.round(114 * tableScale)}px` }}>
                <button type="button" onClick={() => toggleSort('readiness')} className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]">
                  <span>{projColHeaders[5]}</span>
                  {renderSortIcon('readiness')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 ${colHdrSurface(6)}`} style={{ width: `${Math.round(108 * tableScale)}px` }}>
                <button type="button" onClick={() => toggleSort('components')} className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]">
                  <span>{projColHeaders[6]}</span>
                  {renderSortIcon('components')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 ${colHdrSurface(7)}`} style={{ width: `${Math.round(88 * tableScale)}px` }}>
                <button type="button" onClick={() => toggleSort('bottle')} className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]">
                  <span>{projColHeaders[7]}</span>
                  {renderSortIcon('bottle')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 ${colHdrSurface(8)}`} style={{ width: `${Math.round(90 * tableScale)}px` }}>
                <button type="button" onClick={() => toggleSort('mass')} className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]">
                  <span>{projColHeaders[8]}</span>
                  {renderSortIcon('mass')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 ${colHdrSurface(9)}`} style={{ width: `${Math.round(116 * tableScale)}px` }}>
                <button type="button" onClick={() => toggleSort('cost')} className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]">
                  <span>{projColHeaders[9]}</span>
                  {renderSortIcon('cost')}
                </button>
              </th>
              <th className={`border-b-2 border-r border-[#D2D0CE] p-0 ${colHdrSurface(10)}`} style={{ width: `${Math.round(104 * tableScale)}px` }}>
                <button type="button" onClick={() => toggleSort('updated')} className="flex w-full items-center justify-end gap-1 px-[0.55em] py-[0.42em] hover:bg-[#EDEBE9]">
                  <span>{projColHeaders[10]}</span>
                  {renderSortIcon('updated')}
                </button>
              </th>
              <th className="border-b-2 border-[#D2D0CE] bg-[#F3F2F1]" />
            </tr>
          </thead>

          <tbody>
            {rows.map((r, rowIdx) => {
              const isRowSel = selectionAxis === 'row' && safeSelectedRowIdx === rowIdx;
              const isRowAct = safeSelectedRowIdx === rowIdx;
              return (
              <tr
                key={r.project.id}
                onDoubleClick={() => onSelectProject(r.project.id)}
                className="cursor-pointer transition-colors"
              >
                <td
                  onClick={() => {
                    if (selectionAxis === 'row' && safeSelectedRowIdx === rowIdx) {
                      setSelectionAxis('cell');
                    } else {
                      setSelectedRowIdx(rowIdx);
                      setSelectionAxis('row');
                    }
                  }}
                  title={tr(language, { ru: `Выделить строку ${rowIdx + 2}`, en: `Select row ${rowIdx + 2}`, it: `Seleziona riga ${rowIdx + 2}`, es: `Seleccionar fila ${rowIdx + 2}`, de: `Zeile ${rowIdx + 2} auswählen` })}
                  className={`border-b border-r border-[#E1DFDD] py-[0.48em] text-center font-mono text-[0.86em] tabular-nums select-none cursor-pointer transition-colors ${
                    isRowSel
                      ? 'bg-[var(--theme-accent)] text-white font-bold'
                      : isRowAct
                        ? 'bg-[var(--theme-accent)]/[0.16] text-[var(--theme-accent)] font-bold'
                        : 'bg-[#F3F2F1] text-[#787A74] hover:bg-[#E4E4E0]'
                  }`}
                >
                  {rowIdx + 2}
                </td>
                <td
                  onClick={() => selectProjCell(rowIdx, 0)}
                  className={`border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.48em] font-mono font-semibold text-[var(--theme-accent)] whitespace-nowrap ${cellHighlight(rowIdx, 0)}`}
                >
                  {r.project.code}
                </td>
                <td
                  onClick={() => selectProjCell(rowIdx, 1)}
                  className={`border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.48em] font-medium text-[#181917] ${cellHighlight(rowIdx, 1)}`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectProject(r.project.id);
                    }}
                    className="text-left hover:text-[var(--theme-accent)] hover:underline"
                  >
                    {r.project.title ||
                      tr(language, { ru: 'Без названия', en: 'Untitled', it: 'Senza titolo', es: 'Sin título', de: 'Ohne Titel' })}
                  </button>
                </td>
                <td
                  onClick={() => selectProjCell(rowIdx, 2)}
                  className={`border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.48em] text-[#575955] whitespace-nowrap ${cellHighlight(rowIdx, 2)}`}
                >
                  {getProjectStatusLabel(r.project.status, language)}
                </td>
                <td
                  onClick={() => selectProjCell(rowIdx, 3)}
                  className={`border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.48em] font-mono text-[#181917] ${cellHighlight(rowIdx, 3)}`}
                >
                  {r.project.targetConcentration}
                </td>
                <td
                  onClick={() => selectProjCell(rowIdx, 4)}
                  className={`border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.48em] text-right font-mono text-[#575955] tabular-nums ${cellHighlight(rowIdx, 4)}`}
                >
                  {formatPercent(r.summary.pureConcentrationPercent, 1)}
                </td>
                <td
                  onClick={() => selectProjCell(rowIdx, 5)}
                  className={`border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.48em] ${cellHighlight(rowIdx, 5)}`}
                >
                  <div className="flex items-center gap-1.5">
                    <div className="h-[0.42em] flex-1 overflow-hidden rounded-full bg-[#E4E4E0]">
                      <div
                        className={`h-full rounded-full ${
                          r.readiness.isComplete ? 'bg-[#107C41]' : 'bg-[var(--theme-accent)]'
                        }`}
                        style={{ width: `${Math.max(r.readiness.percent > 0 ? 5 : 0, r.readiness.percent)}%` }}
                      />
                    </div>
                    <span className="font-mono text-[0.92em] font-semibold text-[#181917] tabular-nums w-[2.6em] text-right">
                      {r.readiness.percent}%
                    </span>
                  </div>
                </td>
                <td
                  onClick={() => selectProjCell(rowIdx, 6)}
                  className={`border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.48em] text-right font-mono tabular-nums text-[#181917] whitespace-nowrap ${cellHighlight(rowIdx, 6)}`}
                >
                  {r.project.components.length}{' '}
                  <span className="text-[0.88em] text-[#787A74]">
                    ({r.top}/{r.heart}/{r.base})
                  </span>
                </td>
                <td
                  onClick={() => selectProjCell(rowIdx, 7)}
                  className={`border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.48em] text-right font-mono tabular-nums text-[#181917] whitespace-nowrap ${cellHighlight(rowIdx, 7)}`}
                >
                  {r.project.targetBottleMl} {tr(language, { ru: 'мл', en: 'ml', it: 'ml', es: 'ml', de: 'ml' })}
                </td>
                <td
                  onClick={() => selectProjCell(rowIdx, 8)}
                  className={`border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.48em] text-right font-mono tabular-nums text-[#575955] whitespace-nowrap ${cellHighlight(rowIdx, 8)}`}
                >
                  {formatGrams(r.summary.totalWeightGrams, 1, language)}
                </td>
                <td
                  onClick={() => selectProjCell(rowIdx, 9)}
                  className={`border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.48em] text-right font-mono font-semibold tabular-nums text-[#181917] whitespace-nowrap ${cellHighlight(rowIdx, 9)}`}
                >
                  {formatCurrencyRub(r.summary.totalFormulaCost, language, currency)}
                </td>
                <td
                  onClick={() => selectProjCell(rowIdx, 10)}
                  className={`border-b border-r border-[#E1DFDD] px-[0.55em] py-[0.48em] text-right font-mono text-[0.92em] tabular-nums text-[#6B6D68] whitespace-nowrap ${cellHighlight(rowIdx, 10)}`}
                >
                  {r.project.updatedAt}
                </td>
                <td
                  className={`border-b border-[#E1DFDD] px-[0.35em] py-[0.3em] text-right ${
                    isRowSel
                      ? 'bg-[var(--theme-accent)]/[0.13]'
                      : isRowAct
                        ? 'bg-[var(--theme-accent)]/[0.075]'
                        : rowIdx % 2 === 1
                          ? 'bg-[#FAF9F8]/60'
                          : 'bg-white'
                  }`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onSelectProject(r.project.id)}
                      className="rounded p-[0.25em] text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)]"
                      title={tr(language, { ru: 'Открыть проект', en: 'Open project', it: 'Apri', es: 'Abrir', de: 'Öffnen' })}
                    >
                      <ExternalLink className="h-[1.05em] w-[1.05em]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateProject(r.project.id)}
                      className="rounded p-[0.25em] text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917]"
                      title={tr(language, { ru: 'Дублировать', en: 'Duplicate', it: 'Duplica', es: 'Duplicar', de: 'Duplizieren' })}
                    >
                      <Copy className="h-[1.05em] w-[1.05em]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(r.project.id)}
                      className="rounded p-[0.25em] text-[#8A8886] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                      title={tr(language, { ru: 'Удалить', en: 'Delete', it: 'Elimina', es: 'Eliminar', de: 'Löschen' })}
                    >
                      <Trash2 className="h-[1.05em] w-[1.05em]" />
                    </button>
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>

          <tfoot className="bg-[#F3F2F1] font-semibold text-[#181917]">
            <tr>
              <td className="border-t-2 border-r border-[#D2D0CE] bg-[#EAEAE6] py-[0.5em] text-center font-mono text-[0.9em] font-bold text-[var(--theme-accent)]">
                Σ
              </td>
              <td colSpan={5} className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-[0.95em]">
                {tr(language, {
                  ru: `Всего проектов: ${totals.count}`,
                  en: `Total projects: ${totals.count}`,
                  it: `Totale progetti: ${totals.count}`,
                  es: `Total proyectos: ${totals.count}`,
                  de: `Projekte gesamt: ${totals.count}`,
                })}
              </td>
              <td className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-right font-mono text-[0.95em] tabular-nums">
                ~{totals.avgReadiness}%
              </td>
              <td className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-right font-mono text-[0.95em] tabular-nums">
                {totals.totalComponents}
              </td>
              <td colSpan={2} className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-right font-mono text-[0.9em] text-[#6B6D68]">
                —
              </td>
              <td className="border-t-2 border-r border-[#D2D0CE] px-[0.55em] py-[0.5em] text-right font-mono text-[0.95em] tabular-nums">
                {formatCurrencyRub(totals.totalCost, language, currency)}
              </td>
              <td colSpan={2} className="border-t-2 border-[#D2D0CE] px-[0.55em] py-[0.5em] text-[0.88em] font-normal text-[#6B6D68]">
                {tr(language, {
                  ru: 'Двойной клик — открыть',
                  en: 'Double-click to open',
                  it: 'Doppio clic per aprire',
                  es: 'Doble clic para abrir',
                  de: 'Doppelklick zum Öffnen',
                })}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
