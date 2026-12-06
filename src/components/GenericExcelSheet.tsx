import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  Download,
  LayoutGrid,
  Table2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { saveWorkbookFile } from '../utils/fileExport';
import { tr } from '../data/i18n';
import type { AppLanguage } from '../types/perfume';
import { todayIsoDate } from '../utils/storage';

const COL_LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
];

function copyTsv(rows: (string | number)[][]): Promise<boolean> {
  const tsv = rows
    .map((r) =>
      r
        .map((cell) => String(cell ?? '').replace(/\r?\n/g, ' ').replace(/\t/g, ' '))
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

export function usePersistedExcelMode(storageKey: string): ['standard' | 'excel', (next: 'standard' | 'excel') => void] {
  const [mode, setMode] = useState<'standard' | 'excel'>(() => {
    try {
      return window.localStorage.getItem(storageKey) === 'excel' ? 'excel' : 'standard';
    } catch {
      return 'standard';
    }
  });

  const selectMode = (next: 'standard' | 'excel') => {
    setMode(next);
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // ignore storage errors
    }
  };

  return [mode, selectMode];
}

interface ExcelViewModeToggleProps {
  mode: 'standard' | 'excel';
  onChange: (mode: 'standard' | 'excel') => void;
  language: AppLanguage;
  standardLabel?: string;
}

export function ExcelViewModeToggle({
  mode,
  onChange,
  language,
  standardLabel,
}: ExcelViewModeToggleProps) {
  const fallbackStandard = tr(language, {
    ru: 'Обычный',
    en: 'Standard',
    it: 'Standard',
    es: 'Normal',
    de: 'Standard',
  });
  return (
    <div
      className="inline-flex items-center rounded-md border border-[#D2D0CE] bg-[#EDEBE9] p-0.5 shrink-0"
      role="tablist"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'standard'}
        onClick={() => onChange('standard')}
        className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs transition-colors whitespace-nowrap ${
          mode === 'standard'
            ? 'bg-white font-semibold text-[#181917] shadow-xs'
            : 'font-medium text-[#605E5C] hover:text-[#181917]'
        }`}
      >
        <LayoutGrid className="h-3.5 w-3.5" />
        <span>{standardLabel || fallbackStandard}</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'excel'}
        onClick={() => onChange('excel')}
        className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs transition-colors whitespace-nowrap ${
          mode === 'excel'
            ? 'bg-white font-semibold text-[#181917] shadow-xs'
            : 'font-medium text-[#605E5C] hover:text-[#181917]'
        }`}
      >
        <Table2 className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
        <span>
          {tr(language, {
            ru: 'Таблица (Excel)',
            en: 'Spreadsheet',
            it: 'Foglio Excel',
            es: 'Hoja Excel',
            de: 'Tabelle (Excel)',
          })}
        </span>
      </button>
    </div>
  );
}

export interface GenericExcelColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  minWidth?: string;
  mono?: boolean;
  computed?: boolean;
  exportWidth?: number;
  getValue: (row: T, index: number) => string | number;
  getSortValue?: (row: T, index: number) => string | number;
  getFormulaHint?: (row: T, excelRowNumber: number) => string;
  render?: (row: T, index: number) => ReactNode;
  footerValue?: string | number;
}

interface GenericExcelSheetProps<T> {
  rows: T[];
  getRowId: (row: T, index: number) => string;
  columns: GenericExcelColumn<T>[];
  language: AppLanguage;
  sheetName: string;
  filePrefix: string;
  emptyText?: string;
  minTableWidthClass?: string;
  onRowClick?: (row: T) => void;
  onRowDoubleClick?: (row: T) => void;
  renderActions?: (row: T) => ReactNode;
  toolbarExtra?: ReactNode;
  onToast?: (message: string) => void;
}

export function GenericExcelSheet<T>({
  rows,
  getRowId,
  columns,
  language,
  sheetName,
  filePrefix,
  emptyText,
  minTableWidthClass = 'min-w-[920px]',
  onRowClick,
  onRowDoubleClick,
  renderActions,
  toolbarExtra,
  onToast,
}: GenericExcelSheetProps<T>) {
  const [activeCell, setActiveCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [copied, setCopied] = useState(false);
  const tableRef = useRef<HTMLTableElement>(null);

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return rows;
    const mul = sortDir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const av = col.getSortValue ? col.getSortValue(a, 0) : col.getValue(a, 0);
      const bv = col.getSortValue ? col.getSortValue(b, 0) : col.getValue(b, 0);
      if (typeof av === 'number' && typeof bv === 'number') {
        return (av - bv) * mul;
      }
      return String(av ?? '').localeCompare(String(bv ?? '')) * mul;
    });
  }, [rows, columns, sortKey, sortDir]);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else setSortKey(null);
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const focusCell = (r: number, c: number) => {
    if (sortedRows.length === 0) return;
    const rr = Math.max(0, Math.min(sortedRows.length - 1, r));
    const cc = Math.max(0, Math.min(columns.length - 1, c));
    setActiveCell({ row: rr, col: cc });
    const el = tableRef.current?.querySelector<HTMLElement>(`[data-gcell="${rr}-${cc}"]`);
    el?.focus();
  };

  const handleCellKeyDown = (e: React.KeyboardEvent<HTMLElement>, r: number, c: number) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      focusCell(e.shiftKey ? r - 1 : r + 1, c);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(r - 1, c);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusCell(r, c + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusCell(r, c - 1);
    }
  };

  const hasFooter = columns.some((c) => c.footerValue !== undefined);

  const handleCopyTsv = async () => {
    const header = columns.map((c) => c.label);
    const body = sortedRows.map((row, idx) => columns.map((c) => c.getValue(row, idx)));
    const all = hasFooter
      ? [header, ...body, columns.map((c, idx) => (idx === 0 ? c.footerValue ?? 'Σ' : c.footerValue ?? ''))]
      : [header, ...body];
    const ok = await copyTsv(all);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      onToast?.(
        tr(language, {
          ru: 'Таблица скопирована — вставьте в Excel через Ctrl+V',
          en: 'Sheet copied — paste into Excel with Ctrl+V',
          it: 'Tabella copiata — incolla in Excel (Ctrl+V)',
          es: 'Tabla copiada — pega en Excel (Ctrl+V)',
          de: 'Tabelle kopiert — in Excel einfügen (Strg+V)',
        })
      );
    }
  };

  const handleExportXlsx = () => {
    const aoa: (string | number)[][] = [
      columns.map((c) => c.label),
      ...sortedRows.map((row, idx) => columns.map((c) => c.getValue(row, idx))),
    ];
    if (hasFooter) {
      aoa.push(
        columns.map((c, idx) =>
          idx === 0
            ? c.footerValue ?? tr(language, { ru: 'ИТОГО', en: 'TOTAL', it: 'TOTALE', es: 'TOTAL', de: 'SUMME' })
            : c.footerValue ?? ''
        )
      );
    }
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = columns.map((c) => ({ wch: c.exportWidth ?? 16 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
    void saveWorkbookFile(wb, `${filePrefix}-${todayIsoDate()}.xlsx`);
  };

  const activeRow = sortedRows[activeCell.row];
  const activeCol = columns[activeCell.col];
  const coord = `${COL_LETTERS[activeCell.col] || 'A'}${activeCell.row + 2}`;
  const fxValue = useMemo(() => {
    if (!activeRow || !activeCol) return '—';
    const excelRow = activeCell.row + 2;
    if (activeCol.getFormulaHint) {
      return activeCol.getFormulaHint(activeRow, excelRow);
    }
    const raw = activeCol.getValue(activeRow, activeCell.row);
    return raw === '' || raw === undefined || raw === null ? '—' : String(raw);
  }, [activeRow, activeCol, activeCell.row]);

  return (
    <div className="rounded-lg border border-[#D2D0CE] bg-white overflow-hidden">
      {/* Formula Bar & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D2D0CE] bg-[#F3F2F1] px-2.5 py-1.5">
        <div className="flex items-center min-w-0 flex-1 rounded border border-[#D2D0CE] bg-white overflow-hidden">
          <div className="w-12 shrink-0 border-r border-[#E1DFDD] bg-[#FAF9F8] px-2 py-1 text-center font-mono text-[11px] font-semibold text-[#181917] tabular-nums select-none">
            {sortedRows.length > 0 ? coord : 'A1'}
          </div>
          <div className="px-2 py-1 border-r border-[#E1DFDD] font-mono italic text-[11px] font-semibold text-[#6B6D68] select-none">
            fx
          </div>
          <div className="min-w-0 flex-1 truncate px-2.5 py-1 font-mono text-[11.5px] text-[#181917] tabular-nums">
            {fxValue}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {toolbarExtra}
          <button
            type="button"
            onClick={() => void handleCopyTsv()}
            disabled={sortedRows.length === 0}
            className="inline-flex items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 py-1 text-xs font-medium text-[#181917] hover:bg-[#FAF9F8] disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#15803D]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#575955]" />
            )}
            <span className="hidden sm:inline">
              {copied
                ? tr(language, { ru: 'Скопировано', en: 'Copied', it: 'Copiato', es: 'Copiado', de: 'Kopiert' })
                : tr(language, { ru: 'Копировать', en: 'Copy TSV', it: 'Copia', es: 'Copiar', de: 'Kopieren' })}
            </span>
          </button>
          <button
            type="button"
            onClick={handleExportXlsx}
            disabled={sortedRows.length === 0}
            className="inline-flex items-center gap-1 rounded bg-[var(--theme-accent)] px-2.5 py-1 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>.xlsx</span>
          </button>
        </div>
      </div>

      {/* Spreadsheet Grid */}
      <div className="overflow-x-auto max-h-[70vh]">
        <table ref={tableRef} className={`w-full ${minTableWidthClass} border-collapse text-xs`}>
          <thead className="sticky top-0 z-20 select-none">
            <tr className="bg-[#F3F2F1] text-[10px] font-mono text-[#787A74]">
              <th className="w-9 border-b border-r border-[#D2D0CE] bg-[#EAEAE6] py-1 text-center font-normal">
                #
              </th>
              {columns.map((col, idx) => (
                <th
                  key={col.key}
                  className={`border-b border-r border-[#D2D0CE] py-0.5 text-center font-medium ${
                    activeCell.col === idx && sortedRows.length > 0
                      ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                      : ''
                  }`}
                >
                  {COL_LETTERS[idx] || idx + 1}
                </th>
              ))}
              {renderActions && <th className="w-20 border-b border-[#D2D0CE] bg-[#EAEAE6]" />}
            </tr>
            <tr className="bg-[#FAF9F8] text-[11px] font-semibold text-[#323130]">
              <th className="border-b-2 border-r border-[#D2D0CE] bg-[#F3F2F1] py-1.5 text-center font-mono text-[10px] text-[#787A74]">
                1
              </th>
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                const justify =
                  col.align === 'right'
                    ? 'justify-end'
                    : col.align === 'center'
                      ? 'justify-center'
                      : 'justify-between';
                return (
                  <th
                    key={col.key}
                    className={`${col.minWidth || ''} border-b-2 border-r border-[#D2D0CE] p-0 ${
                      col.computed ? 'bg-[#F8F8F7]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`flex w-full items-center gap-1 px-2 py-1.5 hover:bg-[#EDEBE9] ${justify}`}
                    >
                      <span className="truncate">{col.label}</span>
                      {!isSorted ? (
                        <ArrowUpDown className="h-3 w-3 opacity-35 shrink-0" />
                      ) : sortDir === 'asc' ? (
                        <ArrowUp className="h-3 w-3 text-[var(--theme-accent)] shrink-0" />
                      ) : (
                        <ArrowDown className="h-3 w-3 text-[var(--theme-accent)] shrink-0" />
                      )}
                    </button>
                  </th>
                );
              })}
              {renderActions && <th className="border-b-2 border-[#D2D0CE] bg-[#F3F2F1]" />}
            </tr>
          </thead>

          <tbody>
            {sortedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (renderActions ? 2 : 1)}
                  className="border-b border-[#E1DFDD] py-10 text-center text-xs text-[#6B6D68]"
                >
                  {emptyText ||
                    tr(language, {
                      ru: 'Нет данных для отображения в таблице.',
                      en: 'No records to display.',
                      it: 'Nessun dato da visualizzare.',
                      es: 'No hay datos para mostrar.',
                      de: 'Keine Einträge vorhanden.',
                    })}
                </td>
              </tr>
            ) : (
              sortedRows.map((row, rowIdx) => (
                <tr
                  key={getRowId(row, rowIdx)}
                  onClick={() => onRowClick?.(row)}
                  onDoubleClick={() => onRowDoubleClick?.(row)}
                  className={`${
                    rowIdx % 2 === 1 ? 'bg-[#FAF9F8]/60' : 'bg-white'
                  } hover:bg-[var(--theme-accent-soft)]/20 ${
                    onRowClick || onRowDoubleClick ? 'cursor-pointer' : ''
                  }`}
                >
                  <td
                    className={`border-b border-r border-[#E1DFDD] py-1.5 text-center font-mono text-[10.5px] tabular-nums select-none ${
                      activeCell.row === rowIdx
                        ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                        : 'bg-[#F3F2F1] text-[#787A74]'
                    }`}
                  >
                    {rowIdx + 2}
                  </td>
                  {columns.map((col, colIdx) => {
                    const isActive = activeCell.row === rowIdx && activeCell.col === colIdx;
                    const alignClass =
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left';
                    return (
                      <td
                        key={col.key}
                        tabIndex={0}
                        data-gcell={`${rowIdx}-${colIdx}`}
                        onFocus={() => setActiveCell({ row: rowIdx, col: colIdx })}
                        onClick={() => setActiveCell({ row: rowIdx, col: colIdx })}
                        onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx)}
                        className={`border-b border-r border-[#E1DFDD] px-2 py-1.5 ${alignClass} ${
                          col.mono ? 'font-mono tabular-nums' : ''
                        } ${col.computed ? 'bg-[#FAF9F8]/70' : ''} ${
                          isActive
                            ? 'ring-2 ring-inset ring-[var(--theme-accent)] bg-[var(--theme-accent-soft)]/35'
                            : ''
                        } focus:outline-none`}
                      >
                        {col.render ? col.render(row, rowIdx) : col.getValue(row, rowIdx)}
                      </td>
                    );
                  })}
                  {renderActions && (
                    <td
                      className="border-b border-[#E1DFDD] px-1.5 py-1 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {renderActions(row)}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>

          {hasFooter && sortedRows.length > 0 && (
            <tfoot className="sticky bottom-0 z-10 bg-[#F3F2F1] font-semibold text-[#181917]">
              <tr>
                <td className="border-t-2 border-r border-[#D2D0CE] bg-[#EAEAE6] py-2 text-center font-mono text-[11px] font-bold text-[var(--theme-accent)]">
                  Σ
                </td>
                {columns.map((col, idx) => (
                  <td
                    key={col.key}
                    className={`border-t-2 border-r border-[#D2D0CE] px-2 py-2 text-xs ${
                      col.align === 'right'
                        ? 'text-right font-mono tabular-nums'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                    }`}
                  >
                    {col.footerValue !== undefined
                      ? col.footerValue
                      : idx === 0
                        ? tr(language, {
                            ru: `Итого: ${sortedRows.length}`,
                            en: `Total: ${sortedRows.length}`,
                            it: `Totale: ${sortedRows.length}`,
                            es: `Total: ${sortedRows.length}`,
                            de: `Gesamt: ${sortedRows.length}`,
                          })
                        : ''}
                  </td>
                ))}
                {renderActions && <td className="border-t-2 border-[#D2D0CE]" />}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
