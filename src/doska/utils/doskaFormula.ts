import type { DoskaCell, DoskaCellNumFormat } from '../types';

export function colIndexToLabel(index: number): string {
  let n = index;
  let label = '';
  while (n >= 0) {
    label = String.fromCharCode((n % 26) + 65) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

export function labelToColIndex(label: string): number {
  let result = 0;
  const upper = label.toUpperCase();
  for (let i = 0; i < upper.length; i += 1) {
    result = result * 26 + (upper.charCodeAt(i) - 64);
  }
  return result - 1;
}

export function makeCellKey(row: number, col: number): string {
  return `${colIndexToLabel(col)}${row + 1}`;
}

export function parseCellKey(key: string): { row: number; col: number } | null {
  const match = /^([A-Za-z]+)(\d+)$/.exec(key.trim());
  if (!match) return null;
  const col = labelToColIndex(match[1]);
  const row = Number(match[2]) - 1;
  if (col < 0 || row < 0 || !Number.isFinite(row)) return null;
  return { row, col };
}

function expandRangeKeys(startKey: string, endKey: string): string[] {
  const a = parseCellKey(startKey);
  const b = parseCellKey(endKey);
  if (!a || !b) return [];
  const r0 = Math.min(a.row, b.row);
  const r1 = Math.max(a.row, b.row);
  const c0 = Math.min(a.col, b.col);
  const c1 = Math.max(a.col, b.col);
  const keys: string[] = [];
  for (let r = r0; r <= r1; r += 1) {
    for (let c = c0; c <= c1; c += 1) {
      keys.push(makeCellKey(r, c));
    }
  }
  return keys;
}

export type EvalValue = number | string;

function toNumeric(value: EvalValue): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const trimmed = value.trim().replace(/\s+/g, '').replace(',', '.');
  if (!trimmed) return 0;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : 0;
}

function isNumericString(raw: string): boolean {
  const trimmed = raw.trim().replace(/\s+/g, '').replace(',', '.');
  return trimmed !== '' && Number.isFinite(Number(trimmed));
}

function collectRangeNumbers(
  argsStr: string,
  cells: Record<string, DoskaCell>,
  visited: Set<string>
): number[] {
  const parts = argsStr
    .split(/[;,]/)
    .map((p) => p.trim())
    .filter(Boolean);
  const nums: number[] = [];

  for (const part of parts) {
    const rangeMatch = /^([A-Za-z]+\d+)\s*:\s*([A-Za-z]+\d+)$/.exec(part);
    if (rangeMatch) {
      const keys = expandRangeKeys(rangeMatch[1], rangeMatch[2]);
      for (const k of keys) {
        const val = evaluateSheetCell(k, cells, visited);
        if (typeof val === 'number') {
          nums.push(val);
        } else if (isNumericString(val)) {
          nums.push(toNumeric(val));
        }
      }
      continue;
    }

    const ref = parseCellKey(part);
    if (ref) {
      const val = evaluateSheetCell(part.toUpperCase(), cells, visited);
      if (typeof val === 'number') nums.push(val);
      else if (isNumericString(val)) nums.push(toNumeric(val));
      continue;
    }

    if (isNumericString(part)) {
      nums.push(toNumeric(part));
    }
  }

  return nums;
}

function splitArgsRespectingQuotes(argsStr: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  let depth = 0;
  for (let i = 0; i < argsStr.length; i += 1) {
    const ch = argsStr[i];
    if (ch === '"' || ch === "'") {
      inQuotes = !inQuotes;
      current += ch;
    } else if (!inQuotes && ch === '(') {
      depth += 1;
      current += ch;
    } else if (!inQuotes && ch === ')') {
      depth = Math.max(0, depth - 1);
      current += ch;
    } else if (!inQuotes && depth === 0 && (ch === ';' || ch === ',')) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim() || result.length > 0) {
    result.push(current.trim());
  }
  return result;
}

// Безопасный разбор арифметических выражений без eval().
function parseMathExpression(expr: string): number {
  let pos = 0;

  const skipSpaces = () => {
    while (pos < expr.length && expr[pos] === ' ') pos += 1;
  };

  const parseExpr = (): number => {
    let left = parseTerm();
    skipSpaces();
    while (pos < expr.length && (expr[pos] === '+' || expr[pos] === '-')) {
      const op = expr[pos];
      pos += 1;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
      skipSpaces();
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parseFactor();
    skipSpaces();
    while (pos < expr.length && (expr[pos] === '*' || expr[pos] === '/')) {
      const op = expr[pos];
      pos += 1;
      const right = parseFactor();
      if (op === '*') {
        left *= right;
      } else {
        if (right === 0) throw new Error('#ДЕЛ/0');
        left /= right;
      }
      skipSpaces();
    }
    return left;
  };

  const parseFactor = (): number => {
    skipSpaces();
    if (expr[pos] === '+') {
      pos += 1;
      return parseFactor();
    }
    if (expr[pos] === '-') {
      pos += 1;
      return -parseFactor();
    }
    if (expr[pos] === '(') {
      pos += 1;
      const val = parseExpr();
      skipSpaces();
      if (expr[pos] === ')') pos += 1;
      return val;
    }
    const start = pos;
    while (pos < expr.length && /[0-9.,]/.test(expr[pos])) {
      pos += 1;
    }
    if (start === pos) throw new Error('#ОШИБКА');
    const num = Number(expr.slice(start, pos).replace(',', '.'));
    if (!Number.isFinite(num)) throw new Error('#ОШИБКА');
    return num;
  };

  const result = parseExpr();
  skipSpaces();
  if (pos < expr.length) throw new Error('#ОШИБКА');
  return result;
}

function resolveSimpleValue(
  token: string,
  cells: Record<string, DoskaCell>,
  visited: Set<string>
): EvalValue {
  const trimmed = token.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  const ref = parseCellKey(trimmed);
  if (ref) {
    return evaluateSheetCell(trimmed.toUpperCase(), cells, visited);
  }
  if (isNumericString(trimmed)) return toNumeric(trimmed);
  try {
    const withRefs = trimmed.replace(/\b([A-Za-z]+\d+)\b/g, (rk) => {
      if (!parseCellKey(rk)) return rk;
      const val = evaluateSheetCell(rk, cells, visited);
      return String(toNumeric(val));
    });
    return parseMathExpression(withRefs);
  } catch {
    return trimmed;
  }
}

function evaluateCondition(
  cond: string,
  cells: Record<string, DoskaCell>,
  visited: Set<string>
): boolean {
  const match = /^(.+?)(>=|<=|<>|!=|=|>|<)(.+)$/.exec(cond);
  if (!match) {
    const val = resolveSimpleValue(cond, cells, visited);
    return typeof val === 'number' ? val !== 0 : Boolean(val);
  }
  const left = resolveSimpleValue(match[1], cells, visited);
  const op = match[2];
  const right = resolveSimpleValue(match[3], cells, visited);
  const bothNum =
    (typeof left === 'number' || isNumericString(String(left))) &&
    (typeof right === 'number' || isNumericString(String(right)));

  if (bothNum) {
    const l = toNumeric(left);
    const r = toNumeric(right);
    if (op === '>') return l > r;
    if (op === '<') return l < r;
    if (op === '>=') return l >= r;
    if (op === '<=') return l <= r;
    if (op === '=' ) return l === r;
    return l !== r;
  }
  const lStr = String(left);
  const rStr = String(right);
  if (op === '=') return lStr === rStr;
  if (op === '<>' || op === '!=') return lStr !== rStr;
  return op === '>' ? lStr > rStr : op === '<' ? lStr < rStr : lStr >= rStr;
}

export function evaluateSheetCell(
  key: string,
  cells: Record<string, DoskaCell>,
  visited: Set<string> = new Set()
): EvalValue {
  const upperKey = key.toUpperCase();
  const cell = cells[upperKey];
  if (!cell) return '';
  const raw = cell.raw ?? '';
  if (!raw.startsWith('=')) {
    return isNumericString(raw) ? toNumeric(raw) : raw;
  }

  if (visited.has(upperKey)) return '#ЦИКЛ';
  const nextVisited = new Set(visited);
  nextVisited.add(upperKey);

  try {
    let body = raw.slice(1).trim();
    if (!body) return '';

    // Поддержка прямого IF / ЕСЛИ или CONCAT / СЦЕПИТЬ на верхнем уровне формулы
    const topIfMatch = /^(IF|ЕСЛИ)\s*\((.*)\)$/i.exec(body);
    if (topIfMatch) {
      const args = splitArgsRespectingQuotes(topIfMatch[2]);
      if (args.length >= 2) {
        const condOk = evaluateCondition(args[0], cells, nextVisited);
        const chosen = condOk ? args[1] : args[2] ?? '';
        return resolveSimpleValue(chosen, cells, nextVisited);
      }
    }

    const topConcatMatch = /^(CONCAT|СЦЕПИТЬ)\s*\((.*)\)$/i.exec(body);
    if (topConcatMatch) {
      const args = splitArgsRespectingQuotes(topConcatMatch[2]);
      return args.map((a) => String(resolveSimpleValue(a, cells, nextVisited))).join('');
    }

    // Подстановка числовых функций: SUM/СУММ, AVERAGE/СРЗНАЧ, MIN/МИН, MAX/МАКС, COUNT/СЧЁТ, ROUND/ОКРУГЛ, ABS/МОДУЛЬ
    const fnRegex =
      /\b(SUM|СУММ|AVERAGE|СРЗНАЧ|MIN|МИН|MAX|МАКС|COUNT|СЧЁТ|ROUND|ОКРУГЛ|ABS|МОДУЛЬ)\s*\(([^()]*)\)/gi;
    let safety = 0;
    while (fnRegex.test(body) && safety < 16) {
      safety += 1;
      body = body.replace(fnRegex, (_match, fnName: string, args: string) => {
        const upperFn = fnName.toUpperCase();
        if (upperFn === 'ROUND' || upperFn === 'ОКРУГЛ') {
          const parts = splitArgsRespectingQuotes(args);
          const numVal = toNumeric(resolveSimpleValue(parts[0] ?? '0', cells, nextVisited));
          const digits = Math.max(0, Math.min(6, Math.round(toNumeric(parts[1] ?? '0'))));
          return String(Number(numVal.toFixed(digits)));
        }
        if (upperFn === 'ABS' || upperFn === 'МОДУЛЬ') {
          const numVal = toNumeric(resolveSimpleValue(args, cells, nextVisited));
          return String(Math.abs(numVal));
        }
        const nums = collectRangeNumbers(args, cells, nextVisited);
        if (upperFn === 'SUM' || upperFn === 'СУММ') {
          return String(nums.reduce((acc, n) => acc + n, 0));
        }
        if (upperFn === 'AVERAGE' || upperFn === 'СРЗНАЧ') {
          return nums.length ? String(nums.reduce((acc, n) => acc + n, 0) / nums.length) : '0';
        }
        if (upperFn === 'MIN' || upperFn === 'МИН') {
          return nums.length ? String(Math.min(...nums)) : '0';
        }
        if (upperFn === 'MAX' || upperFn === 'МАКС') {
          return nums.length ? String(Math.max(...nums)) : '0';
        }
        if (upperFn === 'COUNT' || upperFn === 'СЧЁТ') {
          return String(nums.length);
        }
        return '0';
      });
    }

    // Подстановка одиночных ссылок на ячейки
    body = body.replace(/\b([A-Za-z]+\d+)\b/g, (refKey) => {
      if (!parseCellKey(refKey)) return refKey;
      const val = evaluateSheetCell(refKey, cells, nextVisited);
      if (typeof val === 'string' && val.startsWith('#')) throw new Error(val);
      return String(toNumeric(val));
    });

    const numeric = parseMathExpression(body);
    return Number.isFinite(numeric) ? Number(numeric.toFixed(6)) : '#ОШИБКА';
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('#')) return err.message;
    return '#ОШИБКА';
  }
}

export function formatCellDisplay(val: EvalValue, numFormat?: DoskaCellNumFormat): string {
  if (typeof val === 'number') {
    if (numFormat === 'currency') {
      return `${new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: Number.isInteger(val) ? 0 : 2,
        maximumFractionDigits: 2,
      }).format(val)} ₽`;
    }
    if (numFormat === 'percent') {
      const pct = val * 100;
      return `${Number.isInteger(pct) ? pct : Number(pct.toFixed(2))}%`;
    }
    if (numFormat === 'number') {
      return new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(val);
    }
    if (Number.isInteger(val)) return String(val);
    return String(Number(val.toFixed(4)));
  }
  return val;
}
