import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowUpZA,
  Bold,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns,
  Copy,
  Download,
  Eraser,
  FilePlus2,
  Grid2x2,
  Italic,
  MoveHorizontal,
  PaintBucket,
  Palette,
  PanelTop,
  Pin,
  Plus,
  Printer,
  Rows,
  Search,
  Sigma,
  SlidersHorizontal,
  Snowflake,
  Table2,
  Trash2,
  Underline,
  WrapText,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { DoskaStore } from '../hooks/useDoskaStore';
import type {
  DoskaCell,
  DoskaCellBorder,
  DoskaCellNumFormat,
  DoskaSheetPageSettings,
} from '../types';
import { exportSheetDocToXlsx, exportWorksheetToCsv } from '../utils/doskaExport';
import {
  colIndexToLabel,
  evaluateSheetCell,
  formatCellDisplay,
  makeCellKey,
  parseCellKey,
} from '../utils/doskaFormula';
import { DoskaRibbonPopover } from './DoskaRibbonPopover';
import { DoskaRibbonPortal } from './DoskaRibbonPortal';

interface DoskaSheetEditorProps {
  store: DoskaStore;
  showDocsPane: boolean;
  onNotice?: (message: string) => void;
}

const CELL_FILL_PRESETS = [
  { id: 'none', label: 'Без заливки', color: '' },
  { id: 'gray', label: 'Серый', color: '#F3F2F1' },
  { id: 'blue', label: 'Голубой', color: '#EFF6FF' },
  { id: 'green', label: 'Мятный', color: '#ECFDF5' },
  { id: 'amber', label: 'Кремовый', color: '#FEF9C3' },
  { id: 'rose', label: 'Розовый', color: '#FEF2F2' },
  { id: 'violet', label: 'Сиреневый', color: '#EDE9FE' },
];

const CELL_TEXT_COLORS = [
  { id: 'default', label: 'Чёрный', color: '' },
  { id: 'blue', label: 'Синий', color: '#185ABD' },
  { id: 'green', label: 'Зелёный', color: '#107C41' },
  { id: 'amber', label: 'Янтарный', color: '#B45309' },
  { id: 'red', label: 'Красный', color: '#B91C1C' },
  { id: 'muted', label: 'Серый', color: '#605E5C' },
];

const NUM_FORMAT_OPTIONS: Array<{ id: DoskaCellNumFormat; label: string }> = [
  { id: 'general', label: 'Общий' },
  { id: 'number', label: 'Число (0,00)' },
  { id: 'currency', label: 'Валюта (₽)' },
  { id: 'percent', label: 'Процент (%)' },
];

const BORDER_OPTIONS: Array<{ id: DoskaCellBorder; label: string }> = [
  { id: 'none', label: 'Без рамки' },
  { id: 'all', label: 'Все границы' },
  { id: 'bottom', label: 'Нижняя (итог)' },
];

const QUICK_FUNCTIONS: Array<{ id: string; label: string; desc: string }> = [
  { id: 'SUM', label: 'SUM — Сумма', desc: 'Сумма чисел диапазона' },
  { id: 'AVERAGE', label: 'AVERAGE — Среднее', desc: 'Среднее арифметическое' },
  { id: 'MIN', label: 'MIN — Минимум', desc: 'Минимальное значение' },
  { id: 'MAX', label: 'MAX — Максимум', desc: 'Максимальное значение' },
  { id: 'COUNT', label: 'COUNT — Количество', desc: 'Количество чисел' },
  { id: 'ROUND', label: 'ROUND — Округление', desc: '=ROUND(ячейка; 2)' },
  { id: 'IF', label: 'IF — Условие', desc: '=IF(A1>0; "Да"; "Нет")' },
];

export function DoskaSheetEditor({ store, showDocsPane, onNotice }: DoskaSheetEditorProps) {
  const activeDoc = store.activeSheetDoc;
  const activeSheet = useMemo(() => {
    if (!activeDoc) return null;
    return (
      activeDoc.sheets.find((s) => s.id === activeDoc.activeSheetId) ??
      activeDoc.sheets[0] ??
      null
    );
  }, [activeDoc]);

  const [search, setSearch] = useState('');
  const [selectedKey, setSelectedKey] = useState<string>('A1');
  const [rangeEndKey, setRangeEndKey] = useState<string>('A1');
  const [isDraggingRange, setIsDraggingRange] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [renamingBookId, setRenamingBookId] = useState<string | null>(null);
  const [bookRenameDraft, setBookRenameDraft] = useState('');
  const [renamingSheetId, setRenamingSheetId] = useState<string | null>(null);
  const [sheetRenameDraft, setSheetRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [fillMenuOpen, setFillMenuOpen] = useState(false);
  const [textColorOpen, setTextColorOpen] = useState(false);
  const [borderMenuOpen, setBorderMenuOpen] = useState(false);
  const [fnMenuOpen, setFnMenuOpen] = useState(false);
  const [pageSetupOpen, setPageSetupOpen] = useState(false);
  const [headerFooterOpen, setHeaderFooterOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [findMatchIdx, setFindMatchIdx] = useState(0);

  const [clipboardBlock, setClipboardBlock] = useState<Array<Array<DoskaCell | null>> | null>(null);

  const fillMenuRef = useRef<HTMLDivElement>(null);
  const textColorRef = useRef<HTMLDivElement>(null);
  const borderMenuRef = useRef<HTMLDivElement>(null);
  const fnMenuRef = useRef<HTMLDivElement>(null);
  const pageSetupRef = useRef<HTMLDivElement>(null);
  const headerFooterRef = useRef<HTMLDivElement>(null);
  const findInputRef = useRef<HTMLInputElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedKey('A1');
    setRangeEndKey('A1');
    setEditingKey(null);
  }, [activeDoc?.id, activeSheet?.id]);

  useEffect(() => {
    const onUp = () => setIsDraggingRange(false);
    window.addEventListener('mouseup', onUp);
    return () => window.removeEventListener('mouseup', onUp);
  }, []);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...store.workspace.sheetDocs].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter((d) => d.title.toLowerCase().includes(q));
  }, [store.workspace.sheetDocs, search]);

  const selectionBounds = useMemo(() => {
    const a = parseCellKey(selectedKey) ?? { row: 0, col: 0 };
    const b = parseCellKey(rangeEndKey) ?? a;
    return {
      r0: Math.min(a.row, b.row),
      r1: Math.max(a.row, b.row),
      c0: Math.min(a.col, b.col),
      c1: Math.max(a.col, b.col),
    };
  }, [selectedKey, rangeEndKey]);

  const selectedKeysList = useMemo(() => {
    const keys: string[] = [];
    for (let r = selectionBounds.r0; r <= selectionBounds.r1; r += 1) {
      for (let c = selectionBounds.c0; c <= selectionBounds.c1; c += 1) {
        keys.push(makeCellKey(r, c));
      }
    }
    return keys;
  }, [selectionBounds]);

  const rangeLabel = useMemo(() => {
    const start = makeCellKey(selectionBounds.r0, selectionBounds.c0);
    const end = makeCellKey(selectionBounds.r1, selectionBounds.c1);
    return start === end ? start : `${start}:${end}`;
  }, [selectionBounds]);

  const selectionStats = useMemo(() => {
    if (!activeSheet) return null;
    const nums: number[] = [];
    for (const k of selectedKeysList) {
      const cell = activeSheet.cells[k];
      if (!cell || !cell.raw.trim()) continue;
      const val = evaluateSheetCell(k, activeSheet.cells);
      if (typeof val === 'number' && Number.isFinite(val)) {
        nums.push(val);
      }
    }
    if (nums.length === 0) return null;
    const sum = nums.reduce((acc, n) => acc + n, 0);
    return {
      count: nums.length,
      sum,
      avg: sum / nums.length,
      min: Math.min(...nums),
      max: Math.max(...nums),
    };
  }, [activeSheet, selectedKeysList]);

  const selectedCell = activeSheet?.cells[selectedKey];
  const formulaBarValue = editingKey === selectedKey ? editValue : selectedCell?.raw ?? '';

  const applyRangePatch = (patch: Partial<DoskaCell>) => {
    if (!activeDoc || !activeSheet) return;
    store.updateSheetCellsBatch(
      activeDoc.id,
      activeSheet.id,
      selectedKeysList.map((key) => ({ key, patch }))
    );
  };

  const updatePageSettings = (patch: Partial<DoskaSheetPageSettings>) => {
    if (!activeDoc || !activeSheet) return;
    const current: DoskaSheetPageSettings = activeSheet.pageSettings ?? {
      orientation: 'portrait',
      paperSize: 'a4',
      margins: 'normal',
      showGridlines: true,
      showHeaders: true,
    };
    const next = { ...current, ...patch };
    store.updateSheetDoc(activeDoc.id, (doc) => ({
      ...doc,
      sheets: doc.sheets.map((s) => (s.id === activeSheet.id ? { ...s, pageSettings: next } : s)),
    }));
  };

  const toggleFreezeCol = () => {
    if (!activeDoc || !activeSheet) return;
    store.updateSheetDoc(activeDoc.id, (doc) => ({
      ...doc,
      sheets: doc.sheets.map((s) =>
        s.id === activeSheet.id ? { ...s, frozenCol: !s.frozenCol } : s
      ),
    }));
  };

  const toggleWrapText = () => {
    const nextWrap = !selectedCell?.wrap;
    applyRangePatch({ wrap: nextWrap });
    onNotice?.(nextWrap ? 'Перенос текста включён' : 'Перенос текста выключен');
  };

  const findMatches = useMemo(() => {
    if (!activeSheet || !findQuery.trim()) return [];
    const q = findQuery.trim().toLowerCase();
    const matches: string[] = [];
    for (let r = 0; r < activeSheet.rows; r += 1) {
      for (let c = 0; c < activeSheet.cols; c += 1) {
        const k = makeCellKey(r, c);
        const cell = activeSheet.cells[k];
        if (!cell || !cell.raw.trim()) continue;
        const rawMatch = cell.raw.toLowerCase().includes(q);
        const evalVal = evaluateSheetCell(k, activeSheet.cells);
        const evalMatch =
          typeof evalVal === 'string'
            ? evalVal.toLowerCase().includes(q)
            : typeof evalVal === 'number'
              ? String(evalVal).includes(q)
              : false;
        if (rawMatch || evalMatch) {
          matches.push(k);
        }
      }
    }
    return matches;
  }, [activeSheet, findQuery]);

  const jumpToMatch = (idx: number) => {
    if (findMatches.length === 0) return;
    const targetIdx = (idx + findMatches.length) % findMatches.length;
    setFindMatchIdx(targetIdx);
    const targetKey = findMatches[targetIdx];
    if (targetKey) {
      setSelectedKey(targetKey);
      setRangeEndKey(targetKey);
    }
  };

  useEffect(() => {
    if (findMatches.length > 0) {
      setFindMatchIdx(0);
      const first = findMatches[0];
      setSelectedKey(first);
      setRangeEndKey(first);
    }
  }, [findMatches]);

  const startCellEdit = (key: string, initialText?: string) => {
    if (!activeSheet) return;
    setSelectedKey(key);
    setRangeEndKey(key);
    setEditingKey(key);
    setEditValue(initialText !== undefined ? initialText : activeSheet.cells[key]?.raw ?? '');
    window.setTimeout(() => inlineInputRef.current?.focus(), 0);
  };

  const commitCellEdit = (key: string, value: string, moveRowDelta = 0, moveColDelta = 0) => {
    if (!activeDoc || !activeSheet) return;
    store.updateSheetCell(activeDoc.id, activeSheet.id, key, { raw: value });
    setEditingKey(null);
    if (moveRowDelta !== 0 || moveColDelta !== 0) {
      const parsed = parseCellKey(key);
      if (parsed) {
        const nextRow = Math.max(0, Math.min(activeSheet.rows - 1, parsed.row + moveRowDelta));
        const nextCol = Math.max(0, Math.min(activeSheet.cols - 1, parsed.col + moveColDelta));
        const nextKey = makeCellKey(nextRow, nextCol);
        setSelectedKey(nextKey);
        setRangeEndKey(nextKey);
      }
    }
  };

  const detectRangeAboveOrLeft = (): string | null => {
    if (!activeSheet) return null;
    if (selectedKeysList.length > 1) {
      return rangeLabel;
    }
    const pos = parseCellKey(selectedKey);
    if (!pos) return null;

    let startRow = pos.row - 1;
    while (startRow >= 0) {
      const k = makeCellKey(startRow, pos.col);
      const val = evaluateSheetCell(k, activeSheet.cells);
      if (typeof val === 'number' && activeSheet.cells[k]?.raw) startRow -= 1;
      else break;
    }
    if (startRow + 1 < pos.row) {
      return `${makeCellKey(startRow + 1, pos.col)}:${makeCellKey(pos.row - 1, pos.col)}`;
    }

    let startCol = pos.col - 1;
    while (startCol >= 0) {
      const k = makeCellKey(pos.row, startCol);
      const val = evaluateSheetCell(k, activeSheet.cells);
      if (typeof val === 'number' && activeSheet.cells[k]?.raw) startCol -= 1;
      else break;
    }
    if (startCol + 1 < pos.col) {
      return `${makeCellKey(pos.row, startCol + 1)}:${makeCellKey(pos.row, pos.col - 1)}`;
    }
    return null;
  };

  const insertFunctionFormula = (fnName: string) => {
    if (!activeDoc || !activeSheet) return;
    setFnMenuOpen(false);
    if (fnName === 'ROUND') {
      startCellEdit(selectedKey, `=ROUND(${selectedKey}; 2)`);
      return;
    }
    if (fnName === 'IF') {
      startCellEdit(selectedKey, `=IF(${selectedKey}>0; "Да"; "Нет")`);
      return;
    }
    const autoRange = detectRangeAboveOrLeft();
    if (autoRange && selectedKeysList.length === 1) {
      store.updateSheetCell(activeDoc.id, activeSheet.id, selectedKey, {
        raw: `=${fnName}(${autoRange})`,
        bold: fnName === 'SUM',
      });
      return;
    }
    if (selectedKeysList.length > 1) {
      const targetKey = makeCellKey(
        Math.min(activeSheet.rows - 1, selectionBounds.r1 + 1),
        selectionBounds.c0
      );
      store.updateSheetCell(activeDoc.id, activeSheet.id, targetKey, {
        raw: `=${fnName}(${rangeLabel})`,
        bold: fnName === 'SUM',
      });
      setSelectedKey(targetKey);
      setRangeEndKey(targetKey);
      return;
    }
    startCellEdit(selectedKey, `=${fnName}(`);
  };

  const handleSortByColumn = (direction: 'asc' | 'desc') => {
    if (!activeDoc || !activeSheet) return;
    const sortCol = selectionBounds.c0;
    const startRow = activeSheet.frozenHeader || activeSheet.cells[makeCellKey(0, sortCol)]?.bold ? 1 : 0;

    const rowEntries: Array<{ rowIdx: number; rowMap: Record<number, DoskaCell>; sortVal: number | string }> = [];
    for (let r = startRow; r < activeSheet.rows; r += 1) {
      const rowMap: Record<number, DoskaCell> = {};
      let hasAny = false;
      for (let c = 0; c < activeSheet.cols; c += 1) {
        const cell = activeSheet.cells[makeCellKey(r, c)];
        if (cell) {
          rowMap[c] = cell;
          if (cell.raw.trim()) hasAny = true;
        }
      }
      if (!hasAny) continue;
      const evalVal = evaluateSheetCell(makeCellKey(r, sortCol), activeSheet.cells);
      rowEntries.push({ rowIdx: r, rowMap, sortVal: evalVal });
    }

    if (rowEntries.length <= 1) return;

    rowEntries.sort((a, b) => {
      const aEmpty = a.sortVal === '';
      const bEmpty = b.sortVal === '';
      if (aEmpty && bEmpty) return 0;
      if (aEmpty) return 1;
      if (bEmpty) return -1;
      if (typeof a.sortVal === 'number' && typeof b.sortVal === 'number') {
        return direction === 'asc' ? a.sortVal - b.sortVal : b.sortVal - a.sortVal;
      }
      const cmp = String(a.sortVal).localeCompare(String(b.sortVal), 'ru', { numeric: true });
      return direction === 'asc' ? cmp : -cmp;
    });

    const nextCells: Record<string, DoskaCell> = {};
    // Preserve rows before startRow and empty rows untouched
    for (const [k, cell] of Object.entries(activeSheet.cells)) {
      const parsed = parseCellKey(k);
      if (parsed && parsed.row < startRow) {
        nextCells[k] = cell;
      }
    }
    rowEntries.forEach((entry, idx) => {
      const targetRow = startRow + idx;
      for (const [colStr, cell] of Object.entries(entry.rowMap)) {
        nextCells[makeCellKey(targetRow, Number(colStr))] = cell;
      }
    });

    store.updateSheetDoc(activeDoc.id, (doc) => ({
      ...doc,
      sheets: doc.sheets.map((s) => (s.id === activeSheet.id ? { ...s, cells: nextCells } : s)),
    }));
    onNotice?.(
      `Столбец ${colIndexToLabel(sortCol)} отсортирован (${direction === 'asc' ? 'А→Я' : 'Я→А'})`
    );
  };

  const handleInsertRowAtCursor = () => {
    if (!activeDoc || !activeSheet) return;
    const atRow = selectionBounds.r0;
    const nextCells: Record<string, DoskaCell> = {};
    for (const [k, cell] of Object.entries(activeSheet.cells)) {
      const p = parseCellKey(k);
      if (!p) continue;
      if (p.row >= atRow) {
        if (p.row + 1 < Math.min(200, activeSheet.rows + 1)) {
          nextCells[makeCellKey(p.row + 1, p.col)] = cell;
        }
      } else {
        nextCells[k] = cell;
      }
    }
    store.updateSheetDoc(activeDoc.id, (doc) => ({
      ...doc,
      sheets: doc.sheets.map((s) =>
        s.id === activeSheet.id
          ? { ...s, rows: Math.min(200, s.rows + 1), cells: nextCells }
          : s
      ),
    }));
  };

  const handleDeleteRowAtCursor = () => {
    if (!activeDoc || !activeSheet || activeSheet.rows <= 5) return;
    const delRow = selectionBounds.r0;
    const nextCells: Record<string, DoskaCell> = {};
    for (const [k, cell] of Object.entries(activeSheet.cells)) {
      const p = parseCellKey(k);
      if (!p || p.row === delRow) continue;
      if (p.row > delRow) {
        nextCells[makeCellKey(p.row - 1, p.col)] = cell;
      } else {
        nextCells[k] = cell;
      }
    }
    store.updateSheetDoc(activeDoc.id, (doc) => ({
      ...doc,
      sheets: doc.sheets.map((s) =>
        s.id === activeSheet.id ? { ...s, rows: Math.max(5, s.rows - 1), cells: nextCells } : s
      ),
    }));
  };

  const handleInsertColAtCursor = () => {
    if (!activeDoc || !activeSheet || activeSheet.cols >= 26) return;
    const atCol = selectionBounds.c0;
    const nextCells: Record<string, DoskaCell> = {};
    for (const [k, cell] of Object.entries(activeSheet.cells)) {
      const p = parseCellKey(k);
      if (!p) continue;
      if (p.col >= atCol) {
        if (p.col + 1 < 26) {
          nextCells[makeCellKey(p.row, p.col + 1)] = cell;
        }
      } else {
        nextCells[k] = cell;
      }
    }
    store.updateSheetDoc(activeDoc.id, (doc) => ({
      ...doc,
      sheets: doc.sheets.map((s) =>
        s.id === activeSheet.id
          ? { ...s, cols: Math.min(26, s.cols + 1), cells: nextCells }
          : s
      ),
    }));
  };

  const handleCopyRange = async () => {
    if (!activeSheet) return;
    const block: Array<Array<DoskaCell | null>> = [];
    const lines: string[] = [];
    for (let r = selectionBounds.r0; r <= selectionBounds.r1; r += 1) {
      const rowCells: Array<DoskaCell | null> = [];
      const rowText: string[] = [];
      for (let c = selectionBounds.c0; c <= selectionBounds.c1; c += 1) {
        const cell = activeSheet.cells[makeCellKey(r, c)] ?? null;
        rowCells.push(cell ? structuredClone(cell) : null);
        rowText.push(cell ? formatCellDisplay(evaluateSheetCell(makeCellKey(r, c), activeSheet.cells), cell.numFormat) : '');
      }
      block.push(rowCells);
      lines.push(rowText.join('\t'));
    }
    setClipboardBlock(block);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
    } catch {
      // ignore clipboard errors
    }
    onNotice?.(`Скопировано ячеек: ${selectedKeysList.length}`);
  };

  const handlePasteRange = () => {
    if (!activeDoc || !activeSheet || !clipboardBlock) return;
    const anchor = parseCellKey(selectedKey) ?? { row: 0, col: 0 };
    const updates: Array<{ key: string; patch: Partial<DoskaCell> }> = [];
    clipboardBlock.forEach((rowArr, dr) => {
      rowArr.forEach((cell, dc) => {
        const tr = anchor.row + dr;
        const tc = anchor.col + dc;
        if (tr >= activeSheet.rows || tc >= activeSheet.cols) return;
        const k = makeCellKey(tr, tc);
        updates.push({
          key: k,
          patch: cell ?? {
            raw: '',
            bold: undefined,
            italic: undefined,
            underline: undefined,
            align: undefined,
            bg: undefined,
            color: undefined,
            numFormat: undefined,
            border: undefined,
          },
        });
      });
    });
    store.updateSheetCellsBatch(activeDoc.id, activeSheet.id, updates);
    onNotice?.('Вставлено в таблицу');
  };

  const handleAdjustColumnWidth = (delta: number) => {
    if (!activeDoc || !activeSheet) return;
    const targetCol = selectionBounds.c0;
    const curr = activeSheet.colWidths?.[targetCol] ?? 112;
    const nextWidth = Math.max(72, Math.min(280, curr + delta));
    store.updateSheetDoc(activeDoc.id, (doc) => ({
      ...doc,
      sheets: doc.sheets.map((s) =>
        s.id === activeSheet.id
          ? { ...s, colWidths: { ...(s.colWidths ?? {}), [targetCol]: nextWidth } }
          : s
      ),
    }));
  };

  const handleGridKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!activeDoc || !activeSheet || editingKey) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }

    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'f' || e.code === 'KeyF')) {
      e.preventDefault();
      setFindOpen(true);
      window.setTimeout(() => findInputRef.current?.focus(), 50);
      return;
    }

    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'c' || e.code === 'KeyC')) {
      e.preventDefault();
      void handleCopyRange();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'v' || e.code === 'KeyV')) {
      if (clipboardBlock) {
        e.preventDefault();
        handlePasteRange();
      }
      return;
    }

    const pos = parseCellKey(e.shiftKey ? rangeEndKey : selectedKey);
    if (!pos) return;

    const moveTo = (nextRow: number, nextCol: number) => {
      const clampedR = Math.max(0, Math.min(activeSheet.rows - 1, nextRow));
      const clampedC = Math.max(0, Math.min(activeSheet.cols - 1, nextCol));
      const nextKey = makeCellKey(clampedR, clampedC);
      if (e.shiftKey) {
        setRangeEndKey(nextKey);
      } else {
        setSelectedKey(nextKey);
        setRangeEndKey(nextKey);
      }
    };

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveTo(pos.row - 1, pos.col);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveTo(pos.row + 1, pos.col);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveTo(pos.row, pos.col - 1);
    } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
      e.preventDefault();
      moveTo(pos.row, pos.col + 1);
    } else if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      startCellEdit(selectedKey);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      applyRangePatch({ raw: '' });
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      startCellEdit(selectedKey, e.key);
    }
  };

  const handleAddRows = () => {
    if (!activeDoc || !activeSheet) return;
    store.updateSheetDoc(activeDoc.id, (doc) => ({
      ...doc,
      sheets: doc.sheets.map((s) =>
        s.id === activeSheet.id ? { ...s, rows: Math.min(200, s.rows + 5) } : s
      ),
    }));
  };

  const handleAddCols = () => {
    if (!activeDoc || !activeSheet) return;
    store.updateSheetDoc(activeDoc.id, (doc) => ({
      ...doc,
      sheets: doc.sheets.map((s) =>
        s.id === activeSheet.id ? { ...s, cols: Math.min(26, s.cols + 2) } : s
      ),
    }));
  };

  const handleExportXlsx = async () => {
    if (!activeDoc) return;
    const saved = await exportSheetDocToXlsx(activeDoc);
    onNotice?.(saved ? `Таблица «${activeDoc.title}» сохранена в .xlsx` : 'Экспорт отменён');
  };

  const handleExportCsv = async () => {
    if (!activeDoc || !activeSheet) return;
    const saved = await exportWorksheetToCsv(activeSheet, activeDoc.title);
    onNotice?.(saved ? `Лист «${activeSheet.name}» сохранён в .csv` : 'Экспорт отменён');
  };

  const ribbonBtn =
    'inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium text-[#323130] transition-colors hover:bg-[#EDEBE9] whitespace-nowrap shrink-0';
  const iconBtn =
    'inline-flex h-7 w-7 items-center justify-center rounded transition-colors shrink-0';

  return (
    <div className="flex h-full min-h-0 overflow-hidden bg-white">
      {activeDoc && activeSheet && (
        <DoskaRibbonPortal>
          <div className="flex flex-nowrap items-center gap-1">
            {/* Font & Cell Styles */}
            <button
              type="button"
              onClick={() => applyRangePatch({ bold: !selectedCell?.bold })}
              title="Жирный"
              className={`${iconBtn} ${
                selectedCell?.bold
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-bold'
                  : 'text-[#323130] hover:bg-[#EDEBE9]'
              }`}
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyRangePatch({ italic: !selectedCell?.italic })}
              title="Курсив"
              className={`${iconBtn} ${
                selectedCell?.italic
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : 'text-[#323130] hover:bg-[#EDEBE9]'
              }`}
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyRangePatch({ underline: !selectedCell?.underline })}
              title="Подчёркнутый"
              className={`${iconBtn} ${
                selectedCell?.underline
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : 'text-[#323130] hover:bg-[#EDEBE9]'
              }`}
            >
              <Underline className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => applyRangePatch({ align: 'left' })}
              title="По левому краю"
              className={`${iconBtn} ${
                selectedCell?.align === 'left'
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : 'text-[#323130] hover:bg-[#EDEBE9]'
              }`}
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyRangePatch({ align: 'center' })}
              title="По центру"
              className={`${iconBtn} ${
                selectedCell?.align === 'center'
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : 'text-[#323130] hover:bg-[#EDEBE9]'
              }`}
            >
              <AlignCenter className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyRangePatch({ align: 'right' })}
              title="По правому краю"
              className={`${iconBtn} ${
                selectedCell?.align === 'right'
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : 'text-[#323130] hover:bg-[#EDEBE9]'
              }`}
            >
              <AlignRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleWrapText}
              title="Перенос текста по словам"
              className={`${iconBtn} ${
                selectedCell?.wrap
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                  : 'text-[#323130] hover:bg-[#EDEBE9]'
              }`}
            >
              <WrapText className="h-3.5 w-3.5" />
            </button>

            {/* Text Color */}
            <div className="relative" ref={textColorRef}>
              <button
                type="button"
                onClick={() => setTextColorOpen((v) => !v)}
                title="Цвет текста ячейки"
                className={ribbonBtn}
              >
                <Palette className="h-3.5 w-3.5 text-[#605E5C]" />
                <span
                  className="h-3 w-3 rounded-xs border border-[#D2D0CE]"
                  style={{ backgroundColor: selectedCell?.color || '#181917' }}
                />
              </button>
              <DoskaRibbonPopover
                open={textColorOpen}
                anchorRef={textColorRef}
                onClose={() => setTextColorOpen(false)}
                className="w-36 p-1"
              >
                {CELL_TEXT_COLORS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      applyRangePatch({ color: preset.color || undefined });
                      setTextColorOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs text-[#323130] hover:bg-[#F3F2F1]"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-xs border border-[#D2D0CE]"
                      style={{ backgroundColor: preset.color || '#181917' }}
                    />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </DoskaRibbonPopover>
            </div>

            {/* Fill Color */}
            <div className="relative" ref={fillMenuRef}>
              <button
                type="button"
                onClick={() => setFillMenuOpen((v) => !v)}
                title="Цвет заливки ячеек"
                className={ribbonBtn}
              >
                <PaintBucket className="h-3.5 w-3.5 text-[#605E5C]" />
                <span
                  className="h-3 w-3 rounded-xs border border-[#D2D0CE]"
                  style={{ backgroundColor: selectedCell?.bg || '#FFFFFF' }}
                />
              </button>
              <DoskaRibbonPopover
                open={fillMenuOpen}
                anchorRef={fillMenuRef}
                onClose={() => setFillMenuOpen(false)}
                className="w-36 p-1"
              >
                {CELL_FILL_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      applyRangePatch({ bg: preset.color || undefined });
                      setFillMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs text-[#323130] hover:bg-[#F3F2F1]"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-xs border border-[#D2D0CE]"
                      style={{ backgroundColor: preset.color || '#FFFFFF' }}
                    />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </DoskaRibbonPopover>
            </div>

            {/* Borders */}
            <div className="relative" ref={borderMenuRef}>
              <button
                type="button"
                onClick={() => setBorderMenuOpen((v) => !v)}
                title="Границы ячеек"
                className={iconBtn + ' text-[#323130] hover:bg-[#EDEBE9]'}
              >
                <Grid2x2 className="h-3.5 w-3.5" />
              </button>
              <DoskaRibbonPopover
                open={borderMenuOpen}
                anchorRef={borderMenuRef}
                onClose={() => setBorderMenuOpen(false)}
                className="w-36 p-1"
              >
                {BORDER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      applyRangePatch({ border: opt.id });
                      setBorderMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs text-[#323130] hover:bg-[#F3F2F1]"
                  >
                    <span>{opt.label}</span>
                    {(selectedCell?.border ?? 'none') === opt.id && (
                      <Check className="h-3 w-3 text-[#107C41]" />
                    )}
                  </button>
                ))}
              </DoskaRibbonPopover>
            </div>

            {/* Number Format */}
            <select
              aria-label="Формат числа"
              value={selectedCell?.numFormat ?? 'general'}
              onChange={(e) => applyRangePatch({ numFormat: e.target.value as DoskaCellNumFormat })}
              title="Формат отображения чисел"
              className="h-7 rounded border border-[#D2D0CE] bg-white px-1.5 text-xs font-medium text-[#323130] focus:border-[#107C41] focus:outline-none shrink-0"
            >
              {NUM_FORMAT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                applyRangePatch({
                  bold: undefined,
                  italic: undefined,
                  underline: undefined,
                  align: undefined,
                  bg: undefined,
                  color: undefined,
                  numFormat: undefined,
                  border: undefined,
                })
              }
              title="Очистить оформление диапазона"
              className={`${iconBtn} text-[#605E5C] hover:bg-[#EDEBE9]`}
            >
              <Eraser className="h-3.5 w-3.5" />
            </button>

            <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Formulas & Functions */}
            <button
              type="button"
              onClick={() => insertFunctionFormula('SUM')}
              title="Автосумма столбца или строки"
              className={ribbonBtn}
            >
              <Sigma className="h-3.5 w-3.5 text-[#107C41]" />
              <span>Сумма</span>
            </button>

            <div className="relative" ref={fnMenuRef}>
              <button
                type="button"
                onClick={() => setFnMenuOpen((v) => !v)}
                title="Вставить формулу"
                className={ribbonBtn}
              >
                <span>fx</span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>
              <DoskaRibbonPopover
                open={fnMenuOpen}
                anchorRef={fnMenuRef}
                onClose={() => setFnMenuOpen(false)}
                className="w-56 p-1"
              >
                {QUICK_FUNCTIONS.map((fn) => (
                  <button
                    key={fn.id}
                    type="button"
                    onClick={() => insertFunctionFormula(fn.id)}
                    className="block w-full rounded px-2.5 py-1.5 text-left hover:bg-[#F3F2F1]"
                  >
                    <div className="text-xs font-semibold text-[#181917]">{fn.label}</div>
                    <div className="text-[10px] text-[#605E5C]">{fn.desc}</div>
                  </button>
                ))}
              </DoskaRibbonPopover>
            </div>

            <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Sort & Data Structure */}
            <button
              type="button"
              onClick={() => handleSortByColumn('asc')}
              title="Сортировать по выбранному столбцу (А→Я)"
              className={iconBtn + ' text-[#323130] hover:bg-[#EDEBE9]'}
            >
              <ArrowDownAZ className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleSortByColumn('desc')}
              title="Сортировать по выбранному столбцу (Я→А)"
              className={iconBtn + ' text-[#323130] hover:bg-[#EDEBE9]'}
            >
              <ArrowUpZA className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                store.updateSheetDoc(activeDoc.id, (doc) => ({
                  ...doc,
                  sheets: doc.sheets.map((s) =>
                    s.id === activeSheet.id ? { ...s, frozenHeader: !s.frozenHeader } : s
                  ),
                }))
              }
              title="Закрепить верхнюю строку при прокрутке"
              className={`${ribbonBtn} ${
                activeSheet.frozenHeader
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                  : ''
              }`}
            >
              <Pin className="h-3.5 w-3.5" />
              <span>Шапка</span>
            </button>

            <button
              type="button"
              onClick={toggleFreezeCol}
              title="Закрепить первый столбец (A) при горизонтальной прокрутке"
              className={`${ribbonBtn} ${
                activeSheet.frozenCol
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                  : ''
              }`}
            >
              <Snowflake className="h-3.5 w-3.5 text-[#185ABD]" />
              <span>Стлб A</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFindOpen((v) => !v);
                if (!findOpen) setTimeout(() => findInputRef.current?.focus(), 50);
              }}
              title="Поиск ячеек (Ctrl+F)"
              className={`${ribbonBtn} ${
                findOpen
                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-semibold'
                  : ''
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              <span>Найти</span>
            </button>

            <button
              type="button"
              onClick={handleInsertRowAtCursor}
              title="Вставить строку перед текущей"
              className={ribbonBtn}
            >
              <Rows className="h-3.5 w-3.5 text-[#107C41]" />
              <span>+ Стр</span>
            </button>
            <button
              type="button"
              onClick={handleDeleteRowAtCursor}
              title="Удалить текущую строку"
              className={ribbonBtn}
            >
              <span>− Стр</span>
            </button>
            <button
              type="button"
              onClick={handleInsertColAtCursor}
              title="Вставить столбец слева"
              className={ribbonBtn}
            >
              <Columns className="h-3.5 w-3.5 text-[#107C41]" />
              <span>+ Стлб</span>
            </button>

            <button
              type="button"
              onClick={() => handleAdjustColumnWidth(-24)}
              title="Уменьшить ширину выбранного столбца"
              className={ribbonBtn}
            >
              <MoveHorizontal className="h-3.5 w-3.5 text-[#605E5C]" />
              <span>−</span>
            </button>
            <button
              type="button"
              onClick={() => handleAdjustColumnWidth(24)}
              title="Увеличить ширину выбранного столбца"
              className={ribbonBtn}
            >
              <MoveHorizontal className="h-3.5 w-3.5 text-[#605E5C]" />
              <span>+</span>
            </button>

            <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            <button
              type="button"
              onClick={handleAddRows}
              title="Добавить 5 строк в конец листа"
              className={ribbonBtn}
            >
              <span>+5 стр</span>
            </button>
            <button
              type="button"
              onClick={handleAddCols}
              title="Добавить 2 столбца в конец листа"
              className={ribbonBtn}
            >
              <span>+2 стлб</span>
            </button>

            <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            {/* Page Setup */}
            <div className="relative" ref={pageSetupRef}>
              <button
                type="button"
                onClick={() => setPageSetupOpen((v) => !v)}
                title="Параметры листа и печати"
                className={`${ribbonBtn} ${pageSetupOpen ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]' : ''}`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#605E5C]" />
                <span>Параметры</span>
              </button>
              <DoskaRibbonPopover
                open={pageSetupOpen}
                anchorRef={pageSetupRef}
                onClose={() => setPageSetupOpen(false)}
                className="w-64 p-3 space-y-3"
              >
                <div className="text-xs font-semibold text-[#181917]">Параметры листа</div>
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-[#605E5C]">Ориентация</span>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => updatePageSettings({ orientation: 'portrait' })}
                      className={`rounded px-2 py-1 text-xs border ${
                        (activeSheet.pageSettings?.orientation ?? 'portrait') === 'portrait'
                          ? 'border-[#107C41] bg-[#ECFDF5] font-semibold text-[#107C41]'
                          : 'border-[#D2D0CE] text-[#323130] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      Книжная
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePageSettings({ orientation: 'landscape' })}
                      className={`rounded px-2 py-1 text-xs border ${
                        activeSheet.pageSettings?.orientation === 'landscape'
                          ? 'border-[#107C41] bg-[#ECFDF5] font-semibold text-[#107C41]'
                          : 'border-[#D2D0CE] text-[#323130] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      Альбомная
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-[#605E5C]">Формат бумаги</span>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => updatePageSettings({ paperSize: 'a4' })}
                      className={`rounded px-2 py-1 text-xs border ${
                        (activeSheet.pageSettings?.paperSize ?? 'a4') === 'a4'
                          ? 'border-[#107C41] bg-[#ECFDF5] font-semibold text-[#107C41]'
                          : 'border-[#D2D0CE] text-[#323130] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      A4 (210×297)
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePageSettings({ paperSize: 'letter' })}
                      className={`rounded px-2 py-1 text-xs border ${
                        activeSheet.pageSettings?.paperSize === 'letter'
                          ? 'border-[#107C41] bg-[#ECFDF5] font-semibold text-[#107C41]'
                          : 'border-[#D2D0CE] text-[#323130] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      Letter
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-[#605E5C]">Поля печати</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['normal', 'narrow', 'wide'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updatePageSettings({ margins: m })}
                        className={`rounded px-1.5 py-1 text-[11px] border capitalize ${
                          (activeSheet.pageSettings?.margins ?? 'normal') === m
                            ? 'border-[#107C41] bg-[#ECFDF5] font-semibold text-[#107C41]'
                            : 'border-[#D2D0CE] text-[#323130] hover:bg-[#F3F2F1]'
                        }`}
                      >
                        {m === 'normal' ? 'Обычные' : m === 'narrow' ? 'Узкие' : 'Широкие'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-[#E1DFDD] pt-2">
                  <label className="flex items-center gap-2 text-xs text-[#323130] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeSheet.pageSettings?.showGridlines ?? true}
                      onChange={(e) => updatePageSettings({ showGridlines: e.target.checked })}
                      className="rounded border-[#D2D0CE] text-[#107C41] focus:ring-[#107C41]"
                    />
                    <span>Печатать сетку ячеек</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-[#323130] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeSheet.pageSettings?.showHeaders ?? true}
                      onChange={(e) => updatePageSettings({ showHeaders: e.target.checked })}
                      className="rounded border-[#D2D0CE] text-[#107C41] focus:ring-[#107C41]"
                    />
                    <span>Печатать заголовки строк и столбцов</span>
                  </label>
                </div>
              </DoskaRibbonPopover>
            </div>

            {/* Headers & Footers */}
            <div className="relative" ref={headerFooterRef}>
              <button
                type="button"
                onClick={() => setHeaderFooterOpen((v) => !v)}
                title="Колонтитулы листа для вывода на печать"
                className={`${ribbonBtn} ${
                  activeSheet.pageSettings?.headerText || activeSheet.pageSettings?.footerText
                    ? 'text-[#107C41] font-semibold'
                    : ''
                }`}
              >
                <PanelTop className="h-3.5 w-3.5" />
                <span>Колонтитулы</span>
              </button>
              <DoskaRibbonPopover
                open={headerFooterOpen}
                anchorRef={headerFooterRef}
                onClose={() => setHeaderFooterOpen(false)}
                className="w-72 p-3 space-y-3"
              >
                <div className="text-xs font-semibold text-[#181917]">Колонтитулы листа</div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#605E5C]">Верхний колонтитул</label>
                  <input
                    value={activeSheet.pageSettings?.headerText ?? ''}
                    onChange={(e) => updatePageSettings({ headerText: e.target.value })}
                    placeholder="Пример: {книга} — {лист}"
                    className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs text-[#181917] focus:border-[#107C41] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {['{книга}', '{лист}', '{дата}', '{время}'].map((token) => (
                      <button
                        key={token}
                        type="button"
                        onClick={() => {
                          const prev = activeSheet.pageSettings?.headerText ?? '';
                          updatePageSettings({ headerText: prev ? `${prev} · ${token}` : token });
                        }}
                        className="rounded border border-[#D2D0CE] bg-[#FAF9F8] px-1.5 py-0.5 font-mono text-[10px] text-[#4B4D48] hover:bg-[#F3F2F1]"
                      >
                        {token}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#605E5C]">Нижний колонтитул</label>
                  <input
                    value={activeSheet.pageSettings?.footerText ?? ''}
                    onChange={(e) => updatePageSettings({ footerText: e.target.value })}
                    placeholder="Пример: Конфиденциально / Стр. {стр}"
                    className="w-full rounded border border-[#D2D0CE] bg-white px-2 py-1 text-xs text-[#181917] focus:border-[#107C41] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {['{стр}', '{книга}', '{дата}'].map((token) => (
                      <button
                        key={token}
                        type="button"
                        onClick={() => {
                          const prev = activeSheet.pageSettings?.footerText ?? '';
                          updatePageSettings({ footerText: prev ? `${prev} · ${token}` : token });
                        }}
                        className="rounded border border-[#D2D0CE] bg-[#FAF9F8] px-1.5 py-0.5 font-mono text-[10px] text-[#4B4D48] hover:bg-[#F3F2F1]"
                      >
                        {token}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#E1DFDD] pt-2">
                  <label className="flex items-center gap-2 text-xs text-[#323130] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeSheet.pageSettings?.showPageNumbers ?? true}
                      onChange={(e) => updatePageSettings({ showPageNumbers: e.target.checked })}
                      className="rounded border-[#D2D0CE] text-[#107C41] focus:ring-[#107C41]"
                    />
                    <span>Нумерация страниц</span>
                  </label>
                </div>
              </DoskaRibbonPopover>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              title="Печать листа таблицы"
              className={ribbonBtn}
            >
              <Printer className="h-3.5 w-3.5 text-[#605E5C]" />
              <span>Печать</span>
            </button>

            <span className="mx-0.5 h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />

            <button
              type="button"
              onClick={() => void handleExportXlsx()}
              title="Экспорт книги в Excel (.xlsx)"
              className="inline-flex h-7 items-center gap-1 rounded border border-[#D2D0CE] bg-white px-2.5 text-xs font-medium text-[#181917] hover:border-[#107C41] hover:text-[#107C41] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-[#107C41]" />
              <span>Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportCsv()}
              title="Экспорт текущего листа в CSV"
              className={ribbonBtn}
            >
              <span>CSV</span>
            </button>
          </div>
        </DoskaRibbonPortal>
      )}

      {/* Left Workbooks Rail */}
      {showDocsPane && (
        <aside className="flex w-[240px] shrink-0 flex-col border-r border-[#D2D0CE] bg-[#FAF9F8]">
          <div className="shrink-0 space-y-2 border-b border-[#E1DFDD] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#181917]">Таблицы Excel</span>
              <button
                type="button"
                onClick={() => store.addSheetDoc()}
                className="inline-flex items-center gap-1 rounded bg-[#107C41] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#0D6534] whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="h-3 w-3" />
                <span>Новая</span>
              </button>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск таблиц..."
                className="h-8 w-full rounded border border-[#D2D0CE] bg-white pl-7 pr-2 text-xs text-[#181917] focus:border-[#107C41] focus:outline-none"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-1.5">
            {filteredBooks.map((book) => {
              const active = book.id === activeDoc?.id;
              const isRenaming = renamingBookId === book.id;
              const isConfirmDelete = confirmDeleteId === book.id;
              return (
                <div
                  key={book.id}
                  onClick={() => {
                    store.selectSheetDoc(book.id);
                    setConfirmDeleteId(null);
                  }}
                  onDoubleClick={() => {
                    setRenamingBookId(book.id);
                    setBookRenameDraft(book.title);
                  }}
                  className={`group flex items-start justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#107C41] bg-white shadow-xs'
                      : 'border-transparent hover:border-[#E1DFDD] hover:bg-white/80'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {isRenaming ? (
                      <input
                        data-native-undo="true"
                        autoFocus
                        value={bookRenameDraft}
                        onChange={(e) => setBookRenameDraft(e.target.value)}
                        onBlur={() => {
                          if (bookRenameDraft.trim()) {
                            store.updateSheetDoc(book.id, (d) => ({
                              ...d,
                              title: bookRenameDraft.trim(),
                            }));
                          }
                          setRenamingBookId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            if (bookRenameDraft.trim()) {
                              store.updateSheetDoc(book.id, (d) => ({
                                ...d,
                                title: bookRenameDraft.trim(),
                              }));
                            }
                            setRenamingBookId(null);
                          }
                          if (e.key === 'Escape') setRenamingBookId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full rounded border border-[#107C41] bg-white px-1.5 py-0.5 text-xs font-medium text-[#181917] focus:outline-none"
                      />
                    ) : (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Table2 className="h-3.5 w-3.5 shrink-0 text-[#107C41]" />
                        <span className="truncate text-xs font-semibold text-[#181917]">
                          {book.title || 'Без названия'}
                        </span>
                      </div>
                    )}
                    <div className="mt-1 text-[10.5px] text-[#787A74] tabular-nums">
                      Листов: {book.sheets.length}
                    </div>
                  </div>

                  {store.workspace.sheetDocs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isConfirmDelete) {
                          store.deleteSheetDoc(book.id);
                          setConfirmDeleteId(null);
                        } else {
                          setConfirmDeleteId(book.id);
                        }
                      }}
                      onBlur={() => setConfirmDeleteId(null)}
                      title={isConfirmDelete ? 'Подтвердить удаление' : 'Удалить таблицу'}
                      className={`shrink-0 rounded p-1 transition-colors ${
                        isConfirmDelete
                          ? 'bg-[#B91C1C] text-white'
                          : 'text-[#9A9C96] opacity-0 group-hover:opacity-100 hover:bg-[#FEE2E2] hover:text-[#B91C1C]'
                      }`}
                    >
                      {isConfirmDelete ? <Check className="h-3 w-3" /> : <Trash2 className="h-3 w-3" />}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      )}

      {/* Main Spreadsheet Workspace */}
      {activeDoc && activeSheet ? (
        <div
          ref={gridContainerRef}
          tabIndex={0}
          onKeyDown={handleGridKeyDown}
          className="flex min-w-0 flex-1 flex-col overflow-hidden focus:outline-none"
        >
          {/* Workbook Title + Formula Bar + Range Metrics */}
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[#D2D0CE] bg-[#FAF9F8] px-3 py-1.5">
            <input
              value={activeDoc.title}
              onChange={(e) =>
                store.updateSheetDoc(activeDoc.id, (d) => ({ ...d, title: e.target.value }))
              }
              className="w-40 shrink-0 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs font-semibold text-[#181917] hover:border-[#D2D0CE] focus:border-[#107C41] focus:bg-white focus:outline-none"
              aria-label="Название таблицы"
            />
            <span className="h-4 w-px bg-[#D2D0CE]" aria-hidden="true" />
            <span className="inline-flex h-7 min-w-[54px] items-center justify-center rounded border border-[#D2D0CE] bg-white px-2 font-mono text-xs font-semibold tabular-nums text-[#323130]">
              {rangeLabel}
            </span>
            <span className="font-serif text-xs italic font-semibold text-[#107C41]">fx</span>
            <input
              value={formulaBarValue}
              onChange={(e) => {
                const nextVal = e.target.value;
                setEditingKey(selectedKey);
                setEditValue(nextVal);
                store.updateSheetCell(activeDoc.id, activeSheet.id, selectedKey, {
                  raw: nextVal,
                });
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitCellEdit(selectedKey, formulaBarValue, 1, 0);
                  gridContainerRef.current?.focus();
                } else if (e.key === 'Escape') {
                  setEditingKey(null);
                  gridContainerRef.current?.focus();
                }
              }}
              placeholder="Значение или формула (=SUM(A1:A5), =AVERAGE(...), =IF(A1>0;1;0))"
              className="h-7 min-w-[200px] flex-1 rounded border border-[#D2D0CE] bg-white px-2.5 font-mono text-xs text-[#181917] focus:border-[#107C41] focus:outline-none"
            />
            {selectionStats && (
              <div className="hidden xl:flex shrink-0 items-center gap-2 text-[11px] text-[#605E5C] tabular-nums">
                <span>
                  Сумма:{' '}
                  <strong className="font-mono text-[#181917]">
                    {Number.isInteger(selectionStats.sum)
                      ? selectionStats.sum
                      : selectionStats.sum.toFixed(2)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Ср:{' '}
                  <strong className="font-mono text-[#181917]">
                    {Number.isInteger(selectionStats.avg)
                      ? selectionStats.avg
                      : selectionStats.avg.toFixed(2)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Чис: <strong className="font-mono text-[#181917]">{selectionStats.count}</strong>
                </span>
              </div>
            )}
          </div>

          {/* Inline Find Bar */}
          {findOpen && (
            <div className="flex shrink-0 items-center gap-2 border-b border-[#D2D0CE] bg-[#F7F7F6] px-3 py-1.5 text-xs">
              <Search className="h-3.5 w-3.5 text-[#107C41]" />
              <span className="font-semibold text-[#181917]">Поиск в таблице:</span>
              <input
                ref={findInputRef}
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    jumpToMatch(e.shiftKey ? findMatchIdx - 1 : findMatchIdx + 1);
                  } else if (e.key === 'Escape') {
                    setFindOpen(false);
                    gridContainerRef.current?.focus();
                  }
                }}
                placeholder="Текст, число или часть формулы..."
                className="h-6 w-60 rounded border border-[#D2D0CE] bg-white px-2 text-xs text-[#181917] focus:border-[#107C41] focus:outline-none"
              />
              <div className="flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#605E5C]">
                {findQuery.trim() ? (
                  findMatches.length > 0 ? (
                    <span className="font-medium text-[#107C41]">
                      {findMatchIdx + 1} из {findMatches.length}
                    </span>
                  ) : (
                    <span className="text-[#B91C1C]">Совпадений нет</span>
                  )
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => jumpToMatch(findMatchIdx - 1)}
                disabled={findMatches.length === 0}
                title="Предыдущее (Shift+Enter)"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[#323130] hover:bg-[#EDEBE9] disabled:opacity-30"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => jumpToMatch(findMatchIdx + 1)}
                disabled={findMatches.length === 0}
                title="Следующее (Enter)"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[#323130] hover:bg-[#EDEBE9] disabled:opacity-30"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFindOpen(false);
                  setFindQuery('');
                  gridContainerRef.current?.focus();
                }}
                title="Закрыть поиск (Esc)"
                className="ml-auto inline-flex h-6 w-6 items-center justify-center rounded text-[#787A74] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Printable Sheet Header */}
          <div className="hidden print:flex items-center justify-between border-b border-black pb-2 mb-2 px-2 text-xs">
            <div>
              <strong>{activeDoc.title}</strong> — {activeSheet.name}
              {activeSheet.pageSettings?.headerText && (
                <span className="ml-3 text-neutral-600">
                  {activeSheet.pageSettings.headerText
                    .replace('{книга}', activeDoc.title)
                    .replace('{лист}', activeSheet.name)
                    .replace('{дата}', new Date().toLocaleDateString('ru-RU'))
                    .replace('{время}', new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }))}
                </span>
              )}
            </div>
            <div className="text-right text-neutral-600">
              {activeSheet.pageSettings?.footerText ? (
                <span className="mr-3">
                  {activeSheet.pageSettings.footerText
                    .replace('{книга}', activeDoc.title)
                    .replace('{лист}', activeSheet.name)
                    .replace('{стр}', '1')}
                </span>
              ) : null}
              {activeSheet.pageSettings?.showPageNumbers !== false && (
                <span className="font-mono">Стр. 1</span>
              )}
            </div>
          </div>

          {/* Grid */}
          <div className="min-h-0 flex-1 overflow-auto bg-[#FAF9F8]">
            <table className="border-collapse table-fixed select-none text-xs">
              <thead>
                <tr>
                  <th className="sticky left-0 top-0 z-30 h-7 w-11 border-b border-r border-[#D2D0CE] bg-[#F3F2F1] text-center font-mono text-[11px] text-[#605E5C]" />
                  {Array.from({ length: activeSheet.cols }, (_, c) => {
                    const selectedCol =
                      c >= selectionBounds.c0 && c <= selectionBounds.c1;
                    const width = activeSheet.colWidths?.[c] ?? 112;
                    const isFrozenCol = Boolean(activeSheet.frozenCol && c === 0);
                    return (
                      <th
                        key={c}
                        style={{ width, minWidth: width }}
                        className={`sticky top-0 h-7 border-b border-r border-[#D2D0CE] px-2 text-center font-mono text-[11px] font-semibold ${
                          isFrozenCol ? 'left-11 z-[25]' : 'z-20'
                        } ${
                          selectedCol
                            ? 'bg-[#E6F4EA] text-[#107C41]'
                            : 'bg-[#F3F2F1] text-[#4B4D48]'
                        }`}
                      >
                        {colIndexToLabel(c)}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: activeSheet.rows }, (_, r) => {
                  const selectedRow =
                    r >= selectionBounds.r0 && r <= selectionBounds.r1;
                  const isFrozenRow = Boolean(activeSheet.frozenHeader && r === 0);
                  return (
                    <tr key={r}>
                      <td
                        className={`sticky left-0 h-7 w-11 border-b border-r border-[#D2D0CE] px-1 text-center font-mono text-[11px] tabular-nums ${
                          isFrozenRow ? 'top-7 z-20' : 'z-10'
                        } ${
                          selectedRow
                            ? 'bg-[#E6F4EA] font-semibold text-[#107C41]'
                            : 'bg-[#F3F2F1] text-[#605E5C]'
                        }`}
                      >
                        {r + 1}
                      </td>
                      {Array.from({ length: activeSheet.cols }, (_, c) => {
                        const key = makeCellKey(r, c);
                        const cell = activeSheet.cells[key];
                        const isAnchor = selectedKey === key;
                        const inRange =
                          r >= selectionBounds.r0 &&
                          r <= selectionBounds.r1 &&
                          c >= selectionBounds.c0 &&
                          c <= selectionBounds.c1;
                        const isEditing = editingKey === key;
                        const evaluated = evaluateSheetCell(key, activeSheet.cells);
                        const display = formatCellDisplay(evaluated, cell?.numFormat);
                        const isFormulaError =
                          typeof evaluated === 'string' && evaluated.startsWith('#');
                        const align =
                          cell?.align ??
                          (typeof evaluated === 'number' ? 'right' : 'left');
                        const width = activeSheet.colWidths?.[c] ?? 112;
                        const isFrozenCol = Boolean(activeSheet.frozenCol && c === 0);

                        const borderClass =
                          cell?.border === 'all'
                            ? 'border border-[#4B4D48]'
                            : cell?.border === 'bottom'
                              ? 'border-b-2 border-b-[#181917] border-r border-[#E1DFDD]'
                              : 'border-b border-r border-[#E1DFDD]';

                        return (
                          <td
                            key={key}
                            onMouseDown={(e) => {
                              if (editingKey && editingKey !== key) {
                                commitCellEdit(editingKey, editValue);
                              }
                              if (e.shiftKey) {
                                setRangeEndKey(key);
                              } else {
                                setSelectedKey(key);
                                setRangeEndKey(key);
                                setIsDraggingRange(true);
                              }
                            }}
                            onMouseEnter={() => {
                              if (isDraggingRange) setRangeEndKey(key);
                            }}
                            onDoubleClick={() => startCellEdit(key)}
                            style={{
                              width,
                              minWidth: width,
                              backgroundColor:
                                cell?.bg || (inRange && !isAnchor ? '#EEF7F1' : '#FFFFFF'),
                              color: isFormulaError ? '#B91C1C' : cell?.color || '#181917',
                            }}
                            className={`relative h-7 px-1.5 py-0.5 transition-none ${borderClass} ${
                              isFrozenRow && isFrozenCol
                                ? 'sticky top-7 left-11 z-[22] shadow-2xs'
                                : isFrozenRow
                                  ? 'sticky top-7 z-[15] shadow-2xs'
                                  : isFrozenCol
                                    ? 'sticky left-11 z-[14] shadow-2xs'
                                    : ''
                            } ${
                              isAnchor
                                ? 'outline-2 -outline-offset-2 outline-[#107C41] z-[16]'
                                : inRange
                                  ? 'outline-1 -outline-offset-1 outline-[#107C41]/45'
                                  : ''
                            }`}
                          >
                            {isEditing ? (
                              <input
                                ref={inlineInputRef}
                                data-native-undo="true"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={() => commitCellEdit(key, editValue)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    commitCellEdit(key, editValue, 1, 0);
                                    gridContainerRef.current?.focus();
                                  } else if (e.key === 'Tab') {
                                    e.preventDefault();
                                    commitCellEdit(key, editValue, 0, e.shiftKey ? -1 : 1);
                                    gridContainerRef.current?.focus();
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    setEditingKey(null);
                                    gridContainerRef.current?.focus();
                                  }
                                }}
                                className="h-full w-full bg-white text-xs text-[#181917] focus:outline-none"
                              />
                            ) : (
                              <div
                                className={`${
                                  cell?.wrap
                                    ? 'whitespace-normal break-words py-0.5 leading-tight'
                                    : 'truncate leading-6'
                                } ${
                                  cell?.bold ? 'font-semibold' : ''
                                } ${cell?.italic ? 'italic' : ''} ${
                                  cell?.underline ? 'underline' : ''
                                } ${
                                  align === 'right'
                                    ? 'text-right tabular-nums'
                                    : align === 'center'
                                      ? 'text-center'
                                      : 'text-left'
                                } ${isFormulaError ? 'font-medium' : ''}`}
                              >
                                {display}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Bottom Worksheet Tabs + Selection Summary */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#D2D0CE] bg-[#F3F2F1] px-2.5 py-1">
            <div className="flex min-w-0 items-center gap-1 overflow-x-auto no-scrollbar">
              {activeDoc.sheets.map((sheet) => {
                const active = sheet.id === activeSheet.id;
                const isRenaming = renamingSheetId === sheet.id;
                return (
                  <div
                    key={sheet.id}
                    onClick={() =>
                      store.updateSheetDoc(activeDoc.id, (d) => ({ ...d, activeSheetId: sheet.id }))
                    }
                    onDoubleClick={() => {
                      setRenamingSheetId(sheet.id);
                      setSheetRenameDraft(sheet.name);
                    }}
                    className={`group inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-[#D2D0CE] border-b-2 border-b-[#107C41] bg-white font-semibold text-[#107C41]'
                        : 'border-transparent text-[#4B4D48] hover:bg-white/75'
                    }`}
                  >
                    {isRenaming ? (
                      <input
                        data-native-undo="true"
                        autoFocus
                        value={sheetRenameDraft}
                        onChange={(e) => setSheetRenameDraft(e.target.value)}
                        onBlur={() => {
                          store.renameWorksheet(activeDoc.id, sheet.id, sheetRenameDraft);
                          setRenamingSheetId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            store.renameWorksheet(activeDoc.id, sheet.id, sheetRenameDraft);
                            setRenamingSheetId(null);
                          }
                          if (e.key === 'Escape') setRenamingSheetId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-24 rounded border border-[#107C41] bg-white px-1 text-xs text-[#181917] focus:outline-none"
                      />
                    ) : (
                      <span>{sheet.name}</span>
                    )}

                    {activeDoc.sheets.length > 1 && !isRenaming && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          store.deleteWorksheet(activeDoc.id, sheet.id);
                        }}
                        title="Удалить лист"
                        className="rounded p-0.5 text-[#787A74] opacity-0 group-hover:opacity-100 hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => store.addWorksheet(activeDoc.id)}
                title="Добавить новый лист"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[#4B4D48] hover:bg-white hover:text-[#107C41] shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => store.duplicateWorksheet(activeDoc.id, activeSheet.id)}
                title="Дублировать текущий лист"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[#4B4D48] hover:bg-white hover:text-[#107C41] shrink-0"
              >
                <Copy className="h-3 w-3" />
              </button>
            </div>

            <div className="hidden sm:flex shrink-0 items-center gap-2 text-[11px] text-[#605E5C] tabular-nums">
              <span>
                Размер: {activeSheet.rows}×{activeSheet.cols}
              </span>
              {selectionStats && selectedKeysList.length > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Мин: {selectionStats.min} / Макс: {selectionStats.max}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center p-8">
          <button
            type="button"
            onClick={() => store.addSheetDoc()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#107C41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D6534]"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Создать таблицу</span>
          </button>
        </div>
      )}
    </div>
  );
}
