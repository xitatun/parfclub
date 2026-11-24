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
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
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
  NoteTier,
  OlfactoryFamilyKey,
  PerfumeProject,
} from '../types/perfume';
import {
  calculateFormulaReadiness,
  calculateFormulaSummary,
  formatCurrencyDecimal,
  formatCurrencyRub,
  formatGrams,
  formatPercent,
  getIngredientStockGrams,
  getIngredientUnitPriceForUnit,
} from '../utils/calculations';
import { findMatchingLibraryIngredient } from '../utils/shopLinks';
import { generateId, todayIsoDate } from '../utils/storage';

const COL_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'];
const NOTE_TIERS: NoteTier[] = ['top', 'heart', 'base', 'solvent'];
const ING_STATUSES: IngredientStatus[] = ['in_stock', 'ordered', 'wishlist'];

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
  onToast?: (message: string) => void;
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
  onToast,
}: FormulaExcelSheetProps) {
  const [activeCell, setActiveCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const [sortKey, setSortKey] = useState<FormulaSortKey>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [copiedFlag, setCopiedFlag] = useState(false);
  const gridRef = useRef<HTMLTableElement>(null);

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
      } else {
        setSortKey('default');
      }
    } else {
      setSortKey(key);
      setSortDir(key === 'name' || key === 'tier' || key === 'family' ? 'asc' : 'desc');
    }
  };

  const focusCell = (rowIdx: number, colIdx: number) => {
    const clampedRow = Math.max(0, Math.min(enrichedRows.length - 1, rowIdx));
    const clampedCol = Math.max(0, Math.min(11, colIdx));
    setActiveCell({ row: clampedRow, col: clampedCol });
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
    isSelect = false
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      focusCell(e.shiftKey ? rowIdx - 1 : rowIdx + 1, colIdx);
    } else if (!isSelect && e.key === 'ArrowDown') {
      e.preventDefault();
      focusCell(rowIdx + 1, colIdx);
    } else if (!isSelect && e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(rowIdx - 1, colIdx);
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
      `${tr(language, { ru: 'Цена', en: 'Price', it: 'Prezzo', es: 'Precio', de: 'Preis' })}/${gUnit}`,
      tr(language, { ru: 'Сумма', en: 'Cost', it: 'Costo', es: 'Coste', de: 'Kosten' }),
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
      r.costPerGram.toFixed(2),
      r.lineCost.toFixed(2),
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
      '',
      summary.totalFormulaCost.toFixed(2),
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
      `${tr(language, { ru: 'Цена', en: 'Price', it: 'Prezzo', es: 'Precio', de: 'Preis' })}/${gUnit}`,
      tr(language, { ru: 'Сумма', en: 'Cost', it: 'Costo', es: 'Coste', de: 'Kosten' }),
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
        Number(r.costPerGram.toFixed(2)),
        { f: `E${er}*J${er}`, v: Number(r.lineCost.toFixed(2)) },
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
        '',
        { f: `SUM(K2:K${lastDataExcelRow})`, v: Number(summary.totalFormulaCost.toFixed(2)) },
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
      { wch: 11 },
      { wch: 12 },
      { wch: 24 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, (projectCode || 'Formula').slice(0, 31));
    const safeFile = `${projectCode || 'formula'}-${projectTitle || 'sheet'}`
      .replace(/[^\wа-яА-ЯёЁ-]+/g, '_')
      .slice(0, 48);
    XLSX.writeFile(wb, `${safeFile}-${todayIsoDate()}.xlsx`);
  };

  // Build Formula Bar display text for active cell
  const activeRow = enrichedRows[activeCell.row];
  const activeCoord = `${COL_LETTERS[activeCell.col] || 'A'}${activeCell.row + 2}`;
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
    const er = activeCell.row + 2;
    const sumR = enrichedRows.length + 2;
    switch (activeCell.col) {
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
      case 11:
        return activeRow.comp.note || '—';
      default:
        return '';
    }
  }, [activeRow, activeCell, enrichedRows.length, language, gUnit, currencySym, currency]);

  const renderSortIcon = (key: FormulaSortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-35 shrink-0" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-[var(--theme-accent)] shrink-0" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[var(--theme-accent)] shrink-0" />
    );
  };

  const cellHighlight = (r: number, c: number) =>
    activeCell.row === r && activeCell.col === c
      ? 'ring-2 ring-inset ring-[var(--theme-accent)] bg-[var(--theme-accent-soft)]/35'
      : '';

  const datalistId = `excel-ing-suggest-${projectCode}`;

  return (
    <div className="flex flex-col bg-white">
      {/* Excel Formula Bar & Quick Sheet Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D2D0CE] bg-[#F3F2F1] px-2.5 py-1.5">
        <div className="flex items-center min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white overflow-hidden">
          <div className="w-12 shrink-0 border-r border-[#E1DFDD] bg-[#FAF9F8] px-2 py-1 text-center font-mono text-[11px] font-semibold text-[#181917] tabular-nums select-none">
            {enrichedRows.length > 0 ? activeCoord : 'A1'}
          </div>
          <div className="px-2 py-1 border-r border-[#E1DFDD] font-mono italic text-[11px] font-semibold text-[#6B6D68] select-none">
            fx
          </div>
          <div className="min-w-0 flex-1 truncate px-2.5 py-1 font-mono text-[11.5px] text-[#181917] tabular-nums">
            {formulaBarDisplay}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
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
          className="w-full min-w-[1160px] border-collapse text-xs select-none"
        >
          <thead className="sticky top-0 z-20">
            {/* Row 0: Classic Excel Column Letters A–L */}
            <tr className="bg-[#F3F2F1] text-[10px] font-mono text-[#787A74]">
              <th className="w-9 border-b border-r border-[#D2D0CE] bg-[#EAEAE6] py-1 text-center font-normal">
                #
              </th>
              {COL_LETTERS.slice(0, 12).map((letter, idx) => (
                <th
                  key={letter}
                  className={`border-b border-r border-[#D2D0CE] py-0.5 text-center font-medium ${
                    activeCell.col === idx && enrichedRows.length > 0
                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                      : ''
                  }`}
                >
                  {letter}
                </th>
              ))}
              <th className="w-9 border-b border-[#D2D0CE] bg-[#EAEAE6]" />
            </tr>

            {/* Row 1: Column Titles with Sort Triggers */}
            <tr className="bg-[#FAF9F8] text-[11px] font-semibold text-[#323130]">
              <th className="border-b-2 border-r border-[#D2D0CE] bg-[#F3F2F1] py-1.5 text-center font-mono text-[10px] text-[#787A74]">
                1
              </th>
              <th className="min-w-[200px] border-b-2 border-r border-[#D2D0CE] p-0 text-left">
                <button
                  type="button"
                  onClick={() => toggleSort('name')}
                  className="flex w-full items-center justify-between gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]"
                >
                  <span>{tr(language, { ru: 'Компонент', en: 'Component', it: 'Componente', es: 'Componente', de: 'Komponente' })}</span>
                  {renderSortIcon('name')}
                </button>
              </th>
              <th className="w-[106px] border-b-2 border-r border-[#D2D0CE] p-0 text-left">
                <button
                  type="button"
                  onClick={() => toggleSort('tier')}
                  className="flex w-full items-center justify-between gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]"
                >
                  <span>{tr(language, { ru: 'Нота', en: 'Tier', it: 'Nota', es: 'Nota', de: 'Note' })}</span>
                  {renderSortIcon('tier')}
                </button>
              </th>
              <th className="w-[116px] border-b-2 border-r border-[#D2D0CE] p-0 text-left">
                <button
                  type="button"
                  onClick={() => toggleSort('family')}
                  className="flex w-full items-center justify-between gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]"
                >
                  <span>{tr(language, { ru: 'Семейство', en: 'Family', it: 'Famiglia', es: 'Familia', de: 'Familie' })}</span>
                  {renderSortIcon('family')}
                </button>
              </th>
              <th className="w-[74px] border-b-2 border-r border-[#D2D0CE] p-0 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('dilution')}
                  className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]"
                >
                  <span>{tr(language, { ru: 'Разв.%', en: 'Dil.%', it: 'Dil.%', es: 'Dil.%', de: 'Verd.%' })}</span>
                  {renderSortIcon('dilution')}
                </button>
              </th>
              <th className="w-[88px] border-b-2 border-r border-[#D2D0CE] p-0 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('weight')}
                  className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]"
                >
                  <span>{tr(language, { ru: `Вес (${gUnit})`, en: `Wt (${gUnit})`, it: `Peso (${gUnit})`, es: `Peso (${gUnit})`, de: `Gew (${gUnit})` })}</span>
                  {renderSortIcon('weight')}
                </button>
              </th>
              <th className="w-[82px] border-b-2 border-r border-[#D2D0CE] p-0 text-right bg-[#F8F8F7]">
                <button
                  type="button"
                  onClick={() => toggleSort('pure')}
                  className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]"
                >
                  <span>{tr(language, { ru: `Чист.(${gUnit})`, en: `Pure(${gUnit})`, it: `Puro(${gUnit})`, es: `Puro(${gUnit})`, de: `Rein(${gUnit})` })}</span>
                  {renderSortIcon('pure')}
                </button>
              </th>
              <th className="w-[74px] border-b-2 border-r border-[#D2D0CE] p-0 text-right bg-[#F8F8F7]">
                <button
                  type="button"
                  onClick={() => toggleSort('pctFormula')}
                  className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]"
                >
                  <span>%</span>
                  {renderSortIcon('pctFormula')}
                </button>
              </th>
              <th className="w-[80px] border-b-2 border-r border-[#D2D0CE] p-0 text-right bg-[#F8F8F7]">
                <button
                  type="button"
                  onClick={() => toggleSort('pctConc')}
                  className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]"
                >
                  <span>{tr(language, { ru: 'Конц.%', en: 'Conc.%', it: 'Conc.%', es: 'Conc.%', de: 'Konz.%' })}</span>
                  {renderSortIcon('pctConc')}
                </button>
              </th>
              <th className="w-[74px] border-b-2 border-r border-[#D2D0CE] p-0 text-right bg-[#F8F8F7]">
                <button
                  type="button"
                  onClick={() => toggleSort('ppt')}
                  className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]"
                >
                  <span>‰</span>
                  {renderSortIcon('ppt')}
                </button>
              </th>
              <th className="w-[82px] border-b-2 border-r border-[#D2D0CE] p-0 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('costPerGram')}
                  className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]"
                >
                  <span>{currencySym}/{gUnit}</span>
                  {renderSortIcon('costPerGram')}
                </button>
              </th>
              <th className="w-[88px] border-b-2 border-r border-[#D2D0CE] p-0 text-right bg-[#F8F8F7]">
                <button
                  type="button"
                  onClick={() => toggleSort('lineCost')}
                  className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]"
                >
                  <span>{tr(language, { ru: 'Сумма', en: 'Cost', it: 'Costo', es: 'Coste', de: 'Kosten' })}</span>
                  {renderSortIcon('lineCost')}
                </button>
              </th>
              <th className="min-w-[150px] border-b-2 border-r border-[#D2D0CE] px-2 py-1.5 text-left">
                {tr(language, { ru: 'Примечание', en: 'Note', it: 'Note', es: 'Nota', de: 'Notiz' })}
              </th>
              <th className="w-9 border-b-2 border-[#D2D0CE] bg-[#F3F2F1]" />
            </tr>
          </thead>

          <tbody>
            {enrichedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={14}
                  className="border-b border-[#E1DFDD] py-10 text-center text-xs text-[#6B6D68]"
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
              enrichedRows.map((row, rowIdx) => (
                <tr
                  key={row.comp.id}
                  className={`group ${
                    rowIdx % 2 === 1 ? 'bg-[#FAF9F8]/60' : 'bg-white'
                  } hover:bg-[var(--theme-accent-soft)]/20`}
                >
                  {/* Row Number Gutter */}
                  <td
                    className={`border-b border-r border-[#E1DFDD] text-center font-mono text-[10.5px] tabular-nums select-none ${
                      activeCell.row === rowIdx
                        ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                        : 'bg-[#F3F2F1] text-[#787A74]'
                    }`}
                  >
                    {rowIdx + 2}
                  </td>

                  {/* Col A: Name */}
                  <td className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 0)}`}>
                    <input
                      type="text"
                      list={datalistId}
                      data-cell={`${rowIdx}-0`}
                      value={row.comp.name}
                      onFocus={() => setActiveCell({ row: rowIdx, col: 0 })}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 0)}
                      onChange={(e) => {
                        const val = e.target.value;
                        const matched = ingredients.find(
                          (i) => i.name.toLowerCase() === val.trim().toLowerCase()
                        );
                        if (matched) {
                          const unitPrice =
                            matched.quantityGrams > 0 ? matched.priceTotal / matched.quantityGrams : 0;
                          onUpdateComponent(row.comp.id, {
                            name: matched.name,
                            ingredientId: matched.id,
                            tier: matched.tier,
                            family: matched.family,
                            dilutionPercent: matched.dilutionPercent,
                            costPerGram: Number(unitPrice.toFixed(2)),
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
                      className="w-full bg-transparent px-2 py-1.5 text-xs font-medium text-[#181917] placeholder:text-[#8B8D87] focus:outline-none"
                    />
                  </td>

                  {/* Col B: Tier */}
                  <td className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 1)}`}>
                    <select
                      data-cell={`${rowIdx}-1`}
                      value={row.comp.tier}
                      onFocus={() => setActiveCell({ row: rowIdx, col: 1 })}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 1, true)}
                      onChange={(e) =>
                        onUpdateComponent(row.comp.id, { tier: e.target.value as NoteTier })
                      }
                      className="w-full bg-transparent px-1.5 py-1.5 text-xs text-[#323130] focus:outline-none"
                    >
                      {NOTE_TIERS.map((tier) => (
                        <option key={tier} value={tier}>
                          {getNoteTierShort(tier, language)}
                        </option>
                      ))}
                    </select>
                  </td>

                  {/* Col C: Family */}
                  <td className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 2)}`}>
                    <select
                      data-cell={`${rowIdx}-2`}
                      value={row.comp.family}
                      onFocus={() => setActiveCell({ row: rowIdx, col: 2 })}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 2, true)}
                      onChange={(e) =>
                        onUpdateComponent(row.comp.id, {
                          family: e.target.value as OlfactoryFamilyKey,
                        })
                      }
                      className="w-full bg-transparent px-1.5 py-1.5 text-xs text-[#323130] focus:outline-none"
                    >
                      {OLFACTORY_FAMILIES.map((fam) => (
                        <option key={fam.key} value={fam.key}>
                          {getOlfactoryFamilyLabel(fam.key, language)}
                        </option>
                      ))}
                    </select>
                  </td>

                  {/* Col D: Dilution % */}
                  <td className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 3)}`}>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      data-cell={`${rowIdx}-3`}
                      value={row.comp.dilutionPercent}
                      onFocus={() => setActiveCell({ row: rowIdx, col: 3 })}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 3)}
                      onChange={(e) =>
                        onUpdateComponent(row.comp.id, {
                          dilutionPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-full bg-transparent px-2 py-1.5 text-right font-mono text-xs text-[#181917] tabular-nums focus:outline-none"
                    />
                  </td>

                  {/* Col E: Weight g */}
                  <td className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 4)}`}>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      data-cell={`${rowIdx}-4`}
                      value={row.comp.weightGrams}
                      onFocus={() => setActiveCell({ row: rowIdx, col: 4 })}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 4)}
                      onChange={(e) =>
                        onUpdateComponent(row.comp.id, {
                          weightGrams: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full bg-transparent px-2 py-1.5 text-right font-mono text-xs font-semibold text-[var(--theme-accent)] tabular-nums focus:outline-none"
                    />
                  </td>

                  {/* Col F: Pure Active (computed) */}
                  <td
                    tabIndex={0}
                    data-cell={`${rowIdx}-5`}
                    onFocus={() => setActiveCell({ row: rowIdx, col: 5 })}
                    onClick={() => setActiveCell({ row: rowIdx, col: 5 })}
                    onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 5)}
                    className={`border-b border-r border-[#E1DFDD] bg-[#FAF9F8]/70 px-2 py-1.5 text-right font-mono text-xs text-[#575955] tabular-nums focus:outline-none ${cellHighlight(rowIdx, 5)}`}
                  >
                    {row.comp.tier === 'solvent' ? '—' : row.pure.toFixed(3)}
                  </td>

                  {/* Col G: % of Formula (computed) */}
                  <td
                    tabIndex={0}
                    data-cell={`${rowIdx}-6`}
                    onFocus={() => setActiveCell({ row: rowIdx, col: 6 })}
                    onClick={() => setActiveCell({ row: rowIdx, col: 6 })}
                    onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 6)}
                    className={`border-b border-r border-[#E1DFDD] bg-[#FAF9F8]/70 px-2 py-1.5 text-right font-mono text-xs text-[#323130] tabular-nums focus:outline-none ${cellHighlight(rowIdx, 6)}`}
                  >
                    {row.pctFormula.toFixed(2)}%
                  </td>

                  {/* Col H: % of Concentrate (computed) */}
                  <td
                    tabIndex={0}
                    data-cell={`${rowIdx}-7`}
                    onFocus={() => setActiveCell({ row: rowIdx, col: 7 })}
                    onClick={() => setActiveCell({ row: rowIdx, col: 7 })}
                    onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 7)}
                    className={`border-b border-r border-[#E1DFDD] bg-[#FAF9F8]/70 px-2 py-1.5 text-right font-mono text-xs text-[#323130] tabular-nums focus:outline-none ${cellHighlight(rowIdx, 7)}`}
                  >
                    {row.comp.tier === 'solvent' ? '—' : `${row.pctConc.toFixed(2)}%`}
                  </td>

                  {/* Col I: PPT ‰ (computed) */}
                  <td
                    tabIndex={0}
                    data-cell={`${rowIdx}-8`}
                    onFocus={() => setActiveCell({ row: rowIdx, col: 8 })}
                    onClick={() => setActiveCell({ row: rowIdx, col: 8 })}
                    onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 8)}
                    className={`border-b border-r border-[#E1DFDD] bg-[#FAF9F8]/70 px-2 py-1.5 text-right font-mono text-xs text-[#575955] tabular-nums focus:outline-none ${cellHighlight(rowIdx, 8)}`}
                  >
                    {row.ppt.toFixed(1)}
                  </td>

                  {/* Col J: Cost per gram */}
                  <td className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 9)}`}>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      data-cell={`${rowIdx}-9`}
                      value={row.comp.costPerGram ?? 0}
                      onFocus={() => setActiveCell({ row: rowIdx, col: 9 })}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 9)}
                      onChange={(e) =>
                        onUpdateComponent(row.comp.id, {
                          costPerGram: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full bg-transparent px-2 py-1.5 text-right font-mono text-xs text-[#181917] tabular-nums focus:outline-none"
                    />
                  </td>

                  {/* Col K: Line Cost (computed) */}
                  <td
                    tabIndex={0}
                    data-cell={`${rowIdx}-10`}
                    onFocus={() => setActiveCell({ row: rowIdx, col: 10 })}
                    onClick={() => setActiveCell({ row: rowIdx, col: 10 })}
                    onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 10)}
                    className={`border-b border-r border-[#E1DFDD] bg-[#FAF9F8]/70 px-2 py-1.5 text-right font-mono text-xs font-medium text-[#181917] tabular-nums focus:outline-none ${cellHighlight(rowIdx, 10)}`}
                  >
                    {formatCurrencyDecimal(row.lineCost, language, currency)}
                  </td>

                  {/* Col L: Note */}
                  <td className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, 11)}`}>
                    <input
                      type="text"
                      data-cell={`${rowIdx}-11`}
                      value={row.comp.note || ''}
                      onFocus={() => setActiveCell({ row: rowIdx, col: 11 })}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 11)}
                      onChange={(e) => onUpdateComponent(row.comp.id, { note: e.target.value })}
                      className="w-full bg-transparent px-2 py-1.5 text-xs text-[#575955] focus:outline-none"
                    />
                  </td>

                  {/* Row Delete Action */}
                  <td className="border-b border-[#E1DFDD] text-center">
                    <button
                      type="button"
                      onClick={() => onDeleteComponent(row.comp.id)}
                      className="inline-flex items-center justify-center rounded p-1 text-[#8A8886] opacity-55 group-hover:opacity-100 hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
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
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>

          {/* Sticky Excel Totals Footer Row */}
          {enrichedRows.length > 0 && (
            <tfoot className="sticky bottom-0 z-10 bg-[#F3F2F1] font-semibold text-[#181917]">
              <tr>
                <td className="border-t-2 border-r border-[#D2D0CE] bg-[#EAEAE6] py-2 text-center font-mono text-[11px] font-bold text-[var(--theme-accent)]">
                  Σ
                </td>
                <td colSpan={4} className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-xs">
                  {tr(language, {
                    ru: `Итого (${enrichedRows.length} поз.)`,
                    en: `Total (${enrichedRows.length} items)`,
                    it: `Totale (${enrichedRows.length} voci)`,
                    es: `Total (${enrichedRows.length} elem.)`,
                    de: `Summe (${enrichedRows.length} Pos.)`,
                  })}
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs text-[var(--theme-accent)] tabular-nums">
                  {summary.totalWeightGrams.toFixed(3)}
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs tabular-nums">
                  {summary.pureAromaticGrams.toFixed(3)}
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs tabular-nums">
                  {summary.totalWeightGrams > 0 ? '100.00%' : '0.00%'}
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs tabular-nums">
                  {summary.aromaticMixtureGrams > 0 ? '100.00%' : '—'}
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs tabular-nums">
                  {summary.totalWeightGrams > 0 ? '1000.0' : '0.0'}
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-[11px] text-[#6B6D68] tabular-nums">
                  —
                </td>
                <td className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs tabular-nums">
                  {formatCurrencyDecimal(summary.totalFormulaCost, language, currency)}
                </td>
                <td colSpan={2} className="border-t-2 border-[#D2D0CE] px-2 py-2 text-[11px] font-normal text-[#6B6D68]">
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
  onUpdateIngredient: (ing: Ingredient) => void;
  onEditIngredientModal: (ing: Ingredient) => void;
  onDeleteIngredient: (id: string) => void;
  onToast?: (message: string) => void;
}

type IngSortKey =
  | 'default'
  | 'name'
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
  onToast,
}: IngredientsExcelSheetProps) {
  const [activeCell, setActiveCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const [sortKey, setSortKey] = useState<IngSortKey>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [copiedFlag, setCopiedFlag] = useState(false);
  const gridRef = useRef<HTMLTableElement>(null);

  const currencySym = getCurrencySymbol(currency);

  const activeCols = useMemo<ExcelColId[]>(() => {
    const cols: ExcelColId[] = ['name'];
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
  }, [visibleColumns]);

  const rows = useMemo(() => {
    const list = ingredients.map((ing) => {
      const stock = getIngredientStockGrams(ing) ?? 0;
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
      return { ing, stock, unitPrice, libMatch, ifraDisplay };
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
          return (a.stock - b.stock) * mul;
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
  }, [ingredients, library, language, sortKey, sortDir]);

  const totals = useMemo(() => {
    let totalStock = 0;
    let totalPackQty = 0;
    let totalPrice = 0;
    for (const r of rows) {
      totalStock += r.stock;
      totalPackQty += r.ing.quantityGrams;
      totalPrice += r.ing.priceTotal;
    }
    return { totalStock, totalPackQty, totalPrice };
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
    const clampedRow = Math.max(0, Math.min(rows.length - 1, rowIdx));
    const clampedCol = Math.max(0, Math.min(activeCols.length - 1, colIdx));
    setActiveCell({ row: clampedRow, col: clampedCol });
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
    isSelect = false
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      focusCell(e.shiftKey ? rowIdx - 1 : rowIdx + 1, colIdx);
    } else if (!isSelect && e.key === 'ArrowDown') {
      e.preventDefault();
      focusCell(rowIdx + 1, colIdx);
    } else if (!isSelect && e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(rowIdx - 1, colIdx);
    }
  };

  const getHeaderLabel = (col: ExcelColId): string => {
    switch (col) {
      case 'name':
        return tr(language, { ru: 'Название', en: 'Name', it: 'Nome', es: 'Nombre', de: 'Name' });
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
        return `${currencySym}/ед`;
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
            return r.stock;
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

  const clampedActiveCol = Math.min(activeCell.col, Math.max(0, activeCols.length - 1));
  const activeRow = rows[activeCell.row];
  const activeColId = activeCols[clampedActiveCol] || 'name';
  const activeCoord = `${COL_LETTERS[clampedActiveCol] || 'A'}${activeCell.row + 2}`;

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
    const effTier = activeRow.libMatch?.tier || activeRow.ing.tier;
    const effFamily = activeRow.libMatch?.family || activeRow.ing.family;
    switch (activeColId) {
      case 'name':
        return activeRow.ing.name;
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
        return `${activeRow.stock} ${u}`;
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
  }, [activeRow, activeColId, language, currency, lockedLibraryHint]);

  const renderSortIcon = (key: IngSortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-35 shrink-0" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-[var(--theme-accent)] shrink-0" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[var(--theme-accent)] shrink-0" />
    );
  };

  const cellHighlight = (r: number, c: number) =>
    activeCell.row === r && clampedActiveCol === c
      ? 'ring-2 ring-inset ring-[var(--theme-accent)] bg-[var(--theme-accent-soft)]/35'
      : '';

  const colHeaderMeta: Record<
    ExcelColId,
    { widthClass: string; sortKey?: IngSortKey; align?: 'left' | 'right'; tinted?: boolean }
  > = {
    name: { widthClass: 'min-w-[240px]', sortKey: 'name', align: 'left' },
    cas: { widthClass: 'min-w-[152px]', sortKey: 'cas', align: 'left' },
    status: { widthClass: 'min-w-[146px]', sortKey: 'status', align: 'left' },
    tier: { widthClass: 'min-w-[122px]', sortKey: 'tier', align: 'left' },
    family: { widthClass: 'min-w-[186px]', sortKey: 'family', align: 'left' },
    dilution: { widthClass: 'min-w-[92px]', sortKey: 'dilution', align: 'right' },
    stock: { widthClass: 'min-w-[96px]', sortKey: 'stock', align: 'right' },
    qty: { widthClass: 'min-w-[96px]', sortKey: 'qty', align: 'right' },
    price: { widthClass: 'min-w-[108px]', sortKey: 'price', align: 'right' },
    unitPrice: { widthClass: 'min-w-[108px]', sortKey: 'unitPrice', align: 'right', tinted: true },
    ifra: { widthClass: 'min-w-[98px]', align: 'right' },
    supplier: { widthClass: 'min-w-[178px]', sortKey: 'supplier', align: 'left' },
    storage: { widthClass: 'min-w-[170px]', align: 'left' },
    tags: { widthClass: 'min-w-[190px]', align: 'left' },
  };

  return (
    <div className="rounded-lg border border-[#D2D0CE] bg-white overflow-hidden">
      {/* Formula Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D2D0CE] bg-[#F3F2F1] px-2.5 py-1.5">
        <div className="flex items-center min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white overflow-hidden">
          <div className="w-12 shrink-0 border-r border-[#E1DFDD] bg-[#FAF9F8] px-2 py-1 text-center font-mono text-[11px] font-semibold text-[#181917] tabular-nums select-none">
            {rows.length > 0 ? activeCoord : 'A1'}
          </div>
          <div className="px-2 py-1 border-r border-[#E1DFDD] font-mono italic text-[11px] font-semibold text-[#6B6D68] select-none">
            fx
          </div>
          <div className="min-w-0 flex-1 truncate px-2.5 py-1 font-mono text-[11.5px] text-[#181917] tabular-nums">
            {formulaBarText}
          </div>
        </div>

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

      <div className="overflow-x-auto max-h-[70vh]">
        <table ref={gridRef} className="w-full min-w-max border-collapse text-xs select-none">
          <thead className="sticky top-0 z-20">
            <tr className="bg-[#F3F2F1] text-[10px] font-mono text-[#787A74]">
              <th className="w-9 border-b border-r border-[#D2D0CE] bg-[#EAEAE6] py-1 text-center font-normal">
                #
              </th>
              {activeCols.map((col, idx) => (
                <th
                  key={`letter-${col}`}
                  className={`border-b border-r border-[#D2D0CE] py-0.5 text-center font-medium ${
                    clampedActiveCol === idx && rows.length > 0
                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                      : ''
                  }`}
                >
                  {COL_LETTERS[idx] || idx + 1}
                </th>
              ))}
              <th className="w-16 border-b border-[#D2D0CE] bg-[#EAEAE6]" />
            </tr>
            <tr className="bg-[#FAF9F8] text-[11px] font-semibold text-[#323130]">
              <th className="border-b-2 border-r border-[#D2D0CE] bg-[#F3F2F1] py-1.5 text-center font-mono text-[10px] text-[#787A74]">
                1
              </th>
              {activeCols.map((col) => {
                const meta = colHeaderMeta[col];
                const label = getHeaderLabel(col);
                return (
                  <th
                    key={`hdr-${col}`}
                    className={`${meta.widthClass} border-b-2 border-r border-[#D2D0CE] ${
                      meta.tinted ? 'bg-[#F8F8F7]' : ''
                    } ${meta.sortKey ? 'p-0' : `px-2 py-1.5 ${meta.align === 'right' ? 'text-right' : 'text-left'}`}`}
                  >
                    {meta.sortKey ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(meta.sortKey!)}
                        className={`flex w-full items-center ${
                          meta.align === 'right' ? 'justify-end' : 'justify-between'
                        } gap-1 px-2 py-1.5 hover:bg-[#EDEBE9] whitespace-nowrap`}
                      >
                        <span>{label}</span>
                        {renderSortIcon(meta.sortKey)}
                      </button>
                    ) : (
                      <span className="whitespace-nowrap">{label}</span>
                    )}
                  </th>
                );
              })}
              <th className="w-16 border-b-2 border-[#D2D0CE] bg-[#F3F2F1]" />
            </tr>
          </thead>

          <tbody>
            {rows.map((r, rowIdx) => {
              const isLockedByLibrary = Boolean(r.libMatch);
              const effTier = r.libMatch?.tier || r.ing.tier;
              const effFamily = r.libMatch?.family || r.ing.family;

              return (
                <tr
                  key={r.ing.id}
                  className={`group ${
                    rowIdx % 2 === 1 ? 'bg-[#FAF9F8]/60' : 'bg-white'
                  } hover:bg-[var(--theme-accent-soft)]/20`}
                >
                  <td
                    className={`border-b border-r border-[#E1DFDD] text-center font-mono text-[10.5px] tabular-nums select-none ${
                      activeCell.row === rowIdx
                        ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                        : 'bg-[#F3F2F1] text-[#787A74]'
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
                            className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <input
                              type="text"
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.name}
                              onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChange={(e) => onUpdateIngredient({ ...r.ing, name: e.target.value })}
                              className="w-full bg-transparent px-2 py-1.5 text-xs font-medium text-[#181917] focus:outline-none"
                            />
                          </td>
                        );

                      case 'cas':
                        return (
                          <td
                            key={col}
                            className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <input
                              type="text"
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.inciOrCas || ''}
                              onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChange={(e) =>
                                onUpdateIngredient({ ...r.ing, inciOrCas: e.target.value })
                              }
                              className="w-full bg-transparent px-2 py-1.5 font-mono text-[11px] text-[#575955] focus:outline-none"
                            />
                          </td>
                        );

                      case 'status':
                        return (
                          <td
                            key={col}
                            className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <select
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.status}
                              onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, true)}
                              onChange={(e) =>
                                onUpdateIngredient({
                                  ...r.ing,
                                  status: e.target.value as IngredientStatus,
                                })
                              }
                              className={`w-full bg-transparent px-1.5 py-1.5 text-xs font-medium focus:outline-none ${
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
                            onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                            onClick={() => setActiveCell({ row: rowIdx, col: colIdx })}
                            onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                            title={lockedLibraryHint}
                            className={`border-b border-r border-[#E1DFDD] bg-[#FAF9F8]/80 px-2 py-1.5 text-xs text-[#575955] focus:outline-none ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate">{getNoteTierShort(effTier, language)}</span>
                              <Lock className="h-3 w-3 shrink-0 text-[#8A8886]" />
                            </div>
                          </td>
                        ) : (
                          <td
                            key={col}
                            className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <select
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.tier}
                              onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, true)}
                              onChange={(e) =>
                                onUpdateIngredient({ ...r.ing, tier: e.target.value as NoteTier })
                              }
                              className="w-full bg-transparent px-1.5 py-1.5 text-xs text-[#323130] focus:outline-none"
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
                            onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                            onClick={() => setActiveCell({ row: rowIdx, col: colIdx })}
                            onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                            title={lockedLibraryHint}
                            className={`border-b border-r border-[#E1DFDD] bg-[#FAF9F8]/80 px-2 py-1.5 text-xs text-[#575955] focus:outline-none ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate">
                                {getOlfactoryFamilyLabel(effFamily, language)}
                              </span>
                              <Lock className="h-3 w-3 shrink-0 text-[#8A8886]" />
                            </div>
                          </td>
                        ) : (
                          <td
                            key={col}
                            className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <select
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.family}
                              onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, true)}
                              onChange={(e) =>
                                onUpdateIngredient({
                                  ...r.ing,
                                  family: e.target.value as OlfactoryFamilyKey,
                                })
                              }
                              className="w-full bg-transparent px-1.5 py-1.5 text-xs text-[#323130] focus:outline-none"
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
                            className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="0.1"
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.dilutionPercent}
                              onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChange={(e) =>
                                onUpdateIngredient({
                                  ...r.ing,
                                  dilutionPercent: Math.min(
                                    100,
                                    Math.max(0, Number(e.target.value) || 0)
                                  ),
                                })
                              }
                              className="w-full bg-transparent px-2 py-1.5 text-right font-mono text-xs text-[#181917] tabular-nums focus:outline-none"
                            />
                          </td>
                        );

                      case 'stock':
                        return (
                          <td
                            key={col}
                            className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <input
                              type="number"
                              min={0}
                              step="0.1"
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.remainingGrams ?? r.ing.quantityGrams}
                              onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChange={(e) =>
                                onUpdateIngredient({
                                  ...r.ing,
                                  remainingGrams: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full bg-transparent px-2 py-1.5 text-right font-mono text-xs font-semibold text-[var(--theme-accent)] tabular-nums focus:outline-none"
                            />
                          </td>
                        );

                      case 'qty':
                        return (
                          <td
                            key={col}
                            className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <input
                              type="number"
                              min={0}
                              step="0.1"
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.quantityGrams}
                              onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChange={(e) =>
                                onUpdateIngredient({
                                  ...r.ing,
                                  quantityGrams: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full bg-transparent px-2 py-1.5 text-right font-mono text-xs text-[#181917] tabular-nums focus:outline-none"
                            />
                          </td>
                        );

                      case 'price':
                        return (
                          <td
                            key={col}
                            className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <input
                              type="number"
                              min={0}
                              step="1"
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.priceTotal}
                              onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChange={(e) =>
                                onUpdateIngredient({
                                  ...r.ing,
                                  priceTotal: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full bg-transparent px-2 py-1.5 text-right font-mono text-xs text-[#181917] tabular-nums focus:outline-none"
                            />
                          </td>
                        );

                      case 'unitPrice':
                        return (
                          <td
                            key={col}
                            tabIndex={0}
                            data-cell={`${rowIdx}-${colIdx}`}
                            onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                            onClick={() => setActiveCell({ row: rowIdx, col: colIdx })}
                            onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                            className={`border-b border-r border-[#E1DFDD] bg-[#FAF9F8]/70 px-2 py-1.5 text-right font-mono text-xs text-[#323130] tabular-nums focus:outline-none ${cellHighlight(rowIdx, colIdx)}`}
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
                            onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                            onClick={() => setActiveCell({ row: rowIdx, col: colIdx })}
                            onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                            className={`border-b border-r border-[#E1DFDD] bg-[#FAF9F8]/70 px-2 py-1.5 text-right font-mono text-xs text-[#323130] tabular-nums focus:outline-none ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            {r.ifraDisplay}
                          </td>
                        );

                      case 'supplier':
                        return (
                          <td
                            key={col}
                            className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <input
                              type="text"
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.supplier || ''}
                              onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChange={(e) =>
                                onUpdateIngredient({ ...r.ing, supplier: e.target.value })
                              }
                              className="w-full bg-transparent px-2 py-1.5 text-xs text-[#575955] focus:outline-none"
                            />
                          </td>
                        );

                      case 'storage':
                        return (
                          <td
                            key={col}
                            className={`border-b border-r border-[#E1DFDD] p-0 ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            <input
                              type="text"
                              data-cell={`${rowIdx}-${colIdx}`}
                              value={r.ing.storageLocation || ''}
                              onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                              onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                              onChange={(e) =>
                                onUpdateIngredient({ ...r.ing, storageLocation: e.target.value })
                              }
                              className="w-full bg-transparent px-2 py-1.5 text-xs text-[#575955] focus:outline-none"
                            />
                          </td>
                        );

                      case 'tags':
                        return (
                          <td
                            key={col}
                            tabIndex={0}
                            data-cell={`${rowIdx}-${colIdx}`}
                            onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                            onClick={() => setActiveCell({ row: rowIdx, col: colIdx })}
                            onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                            className={`border-b border-r border-[#E1DFDD] px-2 py-1.5 text-[11px] text-[#605E5C] truncate max-w-[140px] focus:outline-none ${cellHighlight(rowIdx, colIdx)}`}
                          >
                            {(r.ing.tags || []).length > 0
                              ? (r.ing.tags || []).map((tg) => `#${tg}`).join(' ')
                              : '—'}
                          </td>
                        );
                    }
                  })}

                  {/* Actions */}
                  <td className="border-b border-[#E1DFDD] px-1 text-center">
                    <div className="inline-flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onEditIngredientModal(r.ing)}
                        className="rounded p-1 text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917]"
                        title={tr(language, { ru: 'Открыть карточку', en: 'Edit details', it: 'Modifica', es: 'Editar', de: 'Bearbeiten' })}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteIngredient(r.ing.id)}
                        className="rounded p-1 text-[#8A8886] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        title={tr(language, { ru: 'Удалить', en: 'Delete', it: 'Elimina', es: 'Eliminar', de: 'Löschen' })}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>

          <tfoot className="sticky bottom-0 z-10 bg-[#F3F2F1] font-semibold text-[#181917]">
            <tr>
              <td className="border-t-2 border-r border-[#D2D0CE] bg-[#EAEAE6] py-2 text-center font-mono text-[11px] font-bold text-[var(--theme-accent)]">
                Σ
              </td>
              {activeCols.map((col, idx) => {
                if (idx === 0) {
                  return (
                    <td
                      key={`foot-${col}`}
                      className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-xs whitespace-nowrap"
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
                      className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs text-[var(--theme-accent)] tabular-nums"
                    >
                      {totals.totalStock.toFixed(1)}
                    </td>
                  );
                }
                if (col === 'qty') {
                  return (
                    <td
                      key={`foot-${col}`}
                      className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs tabular-nums"
                    >
                      {totals.totalPackQty.toFixed(1)}
                    </td>
                  );
                }
                if (col === 'price') {
                  return (
                    <td
                      key={`foot-${col}`}
                      className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs tabular-nums"
                    >
                      {formatCurrencyRub(totals.totalPrice, language, currency)}
                    </td>
                  );
                }
                return (
                  <td
                    key={`foot-${col}`}
                    className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-xs text-[#6B6D68]"
                  />
                );
              })}
              <td className="border-t-2 border-[#D2D0CE] bg-[#F3F2F1]" />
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
  const [sortKey, setSortKey] = useState<ProjSortKey>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [copiedFlag, setCopiedFlag] = useState(false);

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
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-35 shrink-0" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-[var(--theme-accent)] shrink-0" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[var(--theme-accent)] shrink-0" />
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
    XLSX.writeFile(wb, `perfume-projects-${todayIsoDate()}.xlsx`);
  };

  const activeRow = rows[selectedRowIdx];

  return (
    <div className="rounded-lg border border-[#D2D0CE] bg-white overflow-hidden">
      {/* Formula Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D2D0CE] bg-[#F3F2F1] px-2.5 py-1.5">
        <div className="flex items-center min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white overflow-hidden">
          <div className="w-12 shrink-0 border-r border-[#E1DFDD] bg-[#FAF9F8] px-2 py-1 text-center font-mono text-[11px] font-semibold text-[#181917] tabular-nums select-none">
            {activeRow ? `A${selectedRowIdx + 2}` : 'A1'}
          </div>
          <div className="px-2 py-1 border-r border-[#E1DFDD] font-mono italic text-[11px] font-semibold text-[#6B6D68] select-none">
            fx
          </div>
          <div className="min-w-0 flex-1 truncate px-2.5 py-1 font-mono text-[11.5px] text-[#181917]">
            {activeRow
              ? `${activeRow.project.code} · ${activeRow.project.title || '—'}${activeRow.project.idea ? ` — ${activeRow.project.idea}` : ''}`
              : '—'}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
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
        <table className="w-full min-w-[1040px] border-collapse text-xs">
          <thead>
            <tr className="bg-[#F3F2F1] text-[10px] font-mono text-[#787A74]">
              <th className="w-9 border-b border-r border-[#D2D0CE] bg-[#EAEAE6] py-1 text-center font-normal">
                #
              </th>
              {COL_LETTERS.slice(0, 11).map((l) => (
                <th key={l} className="border-b border-r border-[#D2D0CE] py-0.5 text-center font-medium">
                  {l}
                </th>
              ))}
              <th className="w-24 border-b border-[#D2D0CE] bg-[#EAEAE6]" />
            </tr>
            <tr className="bg-[#FAF9F8] text-[11px] font-semibold text-[#323130]">
              <th className="border-b-2 border-r border-[#D2D0CE] bg-[#F3F2F1] py-1.5 text-center font-mono text-[10px] text-[#787A74]">
                1
              </th>
              <th className="w-[82px] border-b-2 border-r border-[#D2D0CE] p-0">
                <button type="button" onClick={() => toggleSort('code')} className="flex w-full items-center justify-between gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]">
                  <span>{tr(language, { ru: 'Код', en: 'Code', it: 'Cod.', es: 'Cód.', de: 'Code' })}</span>
                  {renderSortIcon('code')}
                </button>
              </th>
              <th className="min-w-[200px] border-b-2 border-r border-[#D2D0CE] p-0">
                <button type="button" onClick={() => toggleSort('title')} className="flex w-full items-center justify-between gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]">
                  <span>{tr(language, { ru: 'Название проекта', en: 'Project Name', it: 'Progetto', es: 'Proyecto', de: 'Projektname' })}</span>
                  {renderSortIcon('title')}
                </button>
              </th>
              <th className="w-[116px] border-b-2 border-r border-[#D2D0CE] p-0">
                <button type="button" onClick={() => toggleSort('status')} className="flex w-full items-center justify-between gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]">
                  <span>{tr(language, { ru: 'Статус', en: 'Status', it: 'Stato', es: 'Estado', de: 'Status' })}</span>
                  {renderSortIcon('status')}
                </button>
              </th>
              <th className="w-[74px] border-b-2 border-r border-[#D2D0CE] p-0">
                <button type="button" onClick={() => toggleSort('concentration')} className="flex w-full items-center justify-between gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]">
                  <span>{tr(language, { ru: 'Тип', en: 'Type', it: 'Tipo', es: 'Tipo', de: 'Typ' })}</span>
                  {renderSortIcon('concentration')}
                </button>
              </th>
              <th className="w-[74px] border-b-2 border-r border-[#D2D0CE] p-0">
                <button type="button" onClick={() => toggleSort('actualPct')} className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]">
                  <span>{tr(language, { ru: 'Факт %', en: 'Act. %', it: 'Eff. %', es: 'Real %', de: 'Ist %' })}</span>
                  {renderSortIcon('actualPct')}
                </button>
              </th>
              <th className="w-[106px] border-b-2 border-r border-[#D2D0CE] p-0">
                <button type="button" onClick={() => toggleSort('readiness')} className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]">
                  <span>{tr(language, { ru: 'Готовность', en: 'Readiness', it: 'Maturità', es: 'Madurez', de: 'Reife' })}</span>
                  {renderSortIcon('readiness')}
                </button>
              </th>
              <th className="w-[100px] border-b-2 border-r border-[#D2D0CE] p-0">
                <button type="button" onClick={() => toggleSort('components')} className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]">
                  <span>{tr(language, { ru: 'Комп.', en: 'Comp.', it: 'Comp.', es: 'Comp.', de: 'Komp.' })}</span>
                  {renderSortIcon('components')}
                </button>
              </th>
              <th className="w-[80px] border-b-2 border-r border-[#D2D0CE] p-0">
                <button type="button" onClick={() => toggleSort('bottle')} className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]">
                  <span>{tr(language, { ru: 'Флакон', en: 'Bottle', it: 'Flac.', es: 'Frasco', de: 'Flasche' })}</span>
                  {renderSortIcon('bottle')}
                </button>
              </th>
              <th className="w-[82px] border-b-2 border-r border-[#D2D0CE] p-0">
                <button type="button" onClick={() => toggleSort('mass')} className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]">
                  <span>{tr(language, { ru: 'Вес', en: 'Mass', it: 'Peso', es: 'Masa', de: 'Masse' })}</span>
                  {renderSortIcon('mass')}
                </button>
              </th>
              <th className="w-[108px] border-b-2 border-r border-[#D2D0CE] p-0">
                <button type="button" onClick={() => toggleSort('cost')} className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]">
                  <span>{tr(language, { ru: 'Себестоим.', en: 'Cost', it: 'Costo', es: 'Coste', de: 'Kosten' })}</span>
                  {renderSortIcon('cost')}
                </button>
              </th>
              <th className="w-[96px] border-b-2 border-r border-[#D2D0CE] p-0">
                <button type="button" onClick={() => toggleSort('updated')} className="flex w-full items-center justify-end gap-1 px-2 py-1.5 hover:bg-[#EDEBE9]">
                  <span>{tr(language, { ru: 'Обновлён', en: 'Updated', it: 'Aggiorn.', es: 'Actual.', de: 'Datum' })}</span>
                  {renderSortIcon('updated')}
                </button>
              </th>
              <th className="w-24 border-b-2 border-[#D2D0CE] bg-[#F3F2F1]" />
            </tr>
          </thead>

          <tbody>
            {rows.map((r, rowIdx) => (
              <tr
                key={r.project.id}
                onClick={() => setSelectedRowIdx(rowIdx)}
                onDoubleClick={() => onSelectProject(r.project.id)}
                className={`cursor-pointer transition-colors ${
                  selectedRowIdx === rowIdx
                    ? 'bg-[var(--theme-accent-soft)]/40'
                    : rowIdx % 2 === 1
                      ? 'bg-[#FAF9F8]/60 hover:bg-[var(--theme-accent-soft)]/20'
                      : 'bg-white hover:bg-[var(--theme-accent-soft)]/20'
                }`}
              >
                <td
                  className={`border-b border-r border-[#E1DFDD] py-2 text-center font-mono text-[10.5px] tabular-nums select-none ${
                    selectedRowIdx === rowIdx
                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                      : 'bg-[#F3F2F1] text-[#787A74]'
                  }`}
                >
                  {rowIdx + 2}
                </td>
                <td className="border-b border-r border-[#E1DFDD] px-2 py-2 font-mono font-semibold text-[var(--theme-accent)] whitespace-nowrap">
                  {r.project.code}
                </td>
                <td className="border-b border-r border-[#E1DFDD] px-2 py-2 font-medium text-[#181917]">
                  <button
                    type="button"
                    onClick={() => onSelectProject(r.project.id)}
                    className="text-left hover:text-[var(--theme-accent)] hover:underline"
                  >
                    {r.project.title ||
                      tr(language, { ru: 'Без названия', en: 'Untitled', it: 'Senza titolo', es: 'Sin título', de: 'Ohne Titel' })}
                  </button>
                </td>
                <td className="border-b border-r border-[#E1DFDD] px-2 py-2 text-[#575955] whitespace-nowrap">
                  {getProjectStatusLabel(r.project.status, language)}
                </td>
                <td className="border-b border-r border-[#E1DFDD] px-2 py-2 font-mono text-[#181917]">
                  {r.project.targetConcentration}
                </td>
                <td className="border-b border-r border-[#E1DFDD] px-2 py-2 text-right font-mono text-[#575955] tabular-nums">
                  {formatPercent(r.summary.pureConcentrationPercent, 1)}
                </td>
                <td className="border-b border-r border-[#E1DFDD] px-2 py-2">
                  <div className="flex items-center gap-1.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E4E4E0]">
                      <div
                        className={`h-full rounded-full ${
                          r.readiness.isComplete ? 'bg-[#107C41]' : 'bg-[var(--theme-accent)]'
                        }`}
                        style={{ width: `${Math.max(r.readiness.percent > 0 ? 5 : 0, r.readiness.percent)}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#181917] tabular-nums w-8 text-right">
                      {r.readiness.percent}%
                    </span>
                  </div>
                </td>
                <td className="border-b border-r border-[#E1DFDD] px-2 py-2 text-right font-mono tabular-nums text-[#181917] whitespace-nowrap">
                  {r.project.components.length}{' '}
                  <span className="text-[10.5px] text-[#787A74]">
                    ({r.top}/{r.heart}/{r.base})
                  </span>
                </td>
                <td className="border-b border-r border-[#E1DFDD] px-2 py-2 text-right font-mono tabular-nums text-[#181917] whitespace-nowrap">
                  {r.project.targetBottleMl} {tr(language, { ru: 'мл', en: 'ml', it: 'ml', es: 'ml', de: 'ml' })}
                </td>
                <td className="border-b border-r border-[#E1DFDD] px-2 py-2 text-right font-mono tabular-nums text-[#575955] whitespace-nowrap">
                  {formatGrams(r.summary.totalWeightGrams, 1, language)}
                </td>
                <td className="border-b border-r border-[#E1DFDD] px-2 py-2 text-right font-mono font-semibold tabular-nums text-[#181917] whitespace-nowrap">
                  {formatCurrencyRub(r.summary.totalFormulaCost, language, currency)}
                </td>
                <td className="border-b border-r border-[#E1DFDD] px-2 py-2 text-right font-mono text-[11px] tabular-nums text-[#6B6D68] whitespace-nowrap">
                  {r.project.updatedAt}
                </td>
                <td
                  className="border-b border-[#E1DFDD] px-1.5 py-1 text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onSelectProject(r.project.id)}
                      className="rounded p-1 text-[var(--theme-accent)] hover:bg-[var(--theme-accent-soft)]"
                      title={tr(language, { ru: 'Открыть проект', en: 'Open project', it: 'Apri', es: 'Abrir', de: 'Öffnen' })}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateProject(r.project.id)}
                      className="rounded p-1 text-[#6B6D68] hover:bg-[#EDEBE9] hover:text-[#181917]"
                      title={tr(language, { ru: 'Дублировать', en: 'Duplicate', it: 'Duplica', es: 'Duplicar', de: 'Duplizieren' })}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(r.project.id)}
                      className="rounded p-1 text-[#8A8886] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                      title={tr(language, { ru: 'Удалить', en: 'Delete', it: 'Elimina', es: 'Eliminar', de: 'Löschen' })}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>

          <tfoot className="bg-[#F3F2F1] font-semibold text-[#181917]">
            <tr>
              <td className="border-t-2 border-r border-[#D2D0CE] bg-[#EAEAE6] py-2 text-center font-mono text-[11px] font-bold text-[var(--theme-accent)]">
                Σ
              </td>
              <td colSpan={5} className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-xs">
                {tr(language, {
                  ru: `Всего проектов: ${totals.count}`,
                  en: `Total projects: ${totals.count}`,
                  it: `Totale progetti: ${totals.count}`,
                  es: `Total proyectos: ${totals.count}`,
                  de: `Projekte gesamt: ${totals.count}`,
                })}
              </td>
              <td className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs tabular-nums">
                ~{totals.avgReadiness}%
              </td>
              <td className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs tabular-nums">
                {totals.totalComponents}
              </td>
              <td colSpan={2} className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-[11px] text-[#6B6D68]">
                —
              </td>
              <td className="border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-right font-mono text-xs tabular-nums">
                {formatCurrencyRub(totals.totalCost, language, currency)}
              </td>
              <td colSpan={2} className="border-t-2 border-[#D2D0CE] px-2 py-2 text-[11px] font-normal text-[#6B6D68]">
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
