import { ChevronDown, ChevronUp } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

interface NumericDraftInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'onChange' | 'min' | 'max' | 'step'
  > {
  value: number;
  onChangeNumber: (next: number) => void;
  /** When true and value is 0, displays an empty string (with placeholder) so typing never leaves a leading 0. */
  emptyWhenZero?: boolean;
  min?: number;
  max?: number;
  fallbackOnEmpty?: number;
  /** Show refined custom up/down micro-stepper arrows instead of clunky native browser spin buttons. */
  showStepper?: boolean;
  /** Step increment for custom stepper arrows. Defaults to 1. */
  step?: number;
  /** Step increment when holding Shift while clicking arrows. Defaults to step * 10. */
  shiftStep?: number;
  /** Visual framing when showStepper is enabled: 'cell' for spreadsheet cells, 'box' for bordered inputs. */
  stepperVariant?: 'cell' | 'box';
  /** Optional className for the outer wrapper when showStepper is enabled. */
  wrapperClassName?: string;
}

function stepNumber(current: number, delta: number, min: number, max?: number): number {
  const stepDecimals = (String(Math.abs(delta)).split('.')[1] || '').length;
  const curDecimals = (String(Math.abs(current)).split('.')[1] || '').length;
  const precision = Math.min(4, Math.max(stepDecimals, curDecimals));
  const raw = Number((current + delta).toFixed(precision));
  let out = Math.max(min, raw);
  if (max !== undefined) out = Math.min(max, out);
  return out;
}

export function NumericDraftInput({
  value,
  onChangeNumber,
  emptyWhenZero = false,
  min = 0,
  max,
  fallbackOnEmpty = 0,
  placeholder = '0',
  showStepper = false,
  step = 1,
  shiftStep,
  stepperVariant = 'cell',
  wrapperClassName,
  className,
  onFocus,
  onBlur,
  disabled,
  ...rest
}: NumericDraftInputProps) {
  const formatVal = (n: number) => (emptyWhenZero && n === 0 ? '' : String(n));
  const [draft, setDraft] = useState<string>(() => formatVal(value));
  const [isFocused, setIsFocused] = useState(false);
  const lastCommittedRef = useRef<number>(value);

  useEffect(() => {
    const externalChange = lastCommittedRef.current !== value;
    if (!isFocused || externalChange) {
      lastCommittedRef.current = value;
      setDraft(emptyWhenZero && value === 0 ? '' : String(value));
    }
  }, [value, isFocused, emptyWhenZero]);

  const clamp = (n: number) => {
    let out = Math.max(min, n);
    if (max !== undefined) out = Math.min(max, out);
    return out;
  };

  const commitNumber = (next: number) => {
    lastCommittedRef.current = next;
    onChangeNumber(next);
  };

  const applyStep = (direction: 1 | -1, useShift: boolean) => {
    if (disabled) return;
    const normalized = draft.replace(',', '.').trim();
    const parsedDraft = normalized === '' ? value : Number(normalized);
    const baseVal = Number.isFinite(parsedDraft) ? parsedDraft : value;
    const baseStep = useShift ? (shiftStep ?? step * 10) : step;
    const next = stepNumber(baseVal, direction * baseStep, min, max);
    commitNumber(next);
    setDraft(emptyWhenZero && next === 0 ? '' : String(next));
  };

  const inputElement = (
    <input
      {...rest}
      type="text"
      size={1}
      inputMode="decimal"
      data-studio-undo="true"
      disabled={disabled}
      value={draft}
      placeholder={placeholder}
      className={
        showStepper
          ? stepperVariant === 'box'
            ? `min-w-0 flex-1 bg-transparent px-1.5 py-1 text-right font-mono text-xs tabular-nums text-[#181917] focus:outline-none ${className || ''}`
            : `min-w-0 flex-1 ${className || ''}`
          : className
      }
      onFocus={(e) => {
        setIsFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setIsFocused(false);
        const normalized = draft.replace(',', '.').trim();
        const next =
          normalized === ''
            ? clamp(fallbackOnEmpty)
            : Number.isFinite(Number(normalized))
              ? clamp(Number(normalized))
              : clamp(fallbackOnEmpty);
        if (next !== value || lastCommittedRef.current !== next) {
          commitNumber(next);
        }
        setDraft(emptyWhenZero && next === 0 ? '' : String(next));
        onBlur?.(e);
      }}
      onChange={(e) => {
        const raw = e.target.value;
        if (!/^\d*[.,]?\d*$/.test(raw)) return;
        setDraft(raw);
        if (raw.trim() === '') {
          const next = clamp(fallbackOnEmpty);
          if (next !== value || lastCommittedRef.current !== next) {
            commitNumber(next);
          }
          return;
        }
        const normalized = raw.replace(',', '.');
        if (normalized === '.' || normalized.endsWith('.')) {
          const parsedInt = Number(normalized.slice(0, -1));
          if (Number.isFinite(parsedInt)) {
            const next = clamp(parsedInt);
            if (next !== value || lastCommittedRef.current !== next) {
              commitNumber(next);
            }
          }
          return;
        }
        const parsed = Number(normalized);
        if (Number.isFinite(parsed)) {
          const next = clamp(parsed);
          if (next !== value || lastCommittedRef.current !== next) {
            commitNumber(next);
          }
        }
      }}
    />
  );

  if (!showStepper) {
    return inputElement;
  }

  const atMax = max !== undefined && value >= max;
  const atMin = value <= min;

  const containerClass =
    stepperVariant === 'box'
      ? `group/stepper inline-flex min-w-0 items-stretch overflow-hidden rounded border border-[#E4E4E0] bg-white focus-within:border-[var(--theme-accent)] transition-colors ${wrapperClassName || ''}`
      : `group/stepper flex w-full min-w-0 items-stretch ${wrapperClassName || ''}`;

  const railClass =
    stepperVariant === 'box'
      ? 'flex w-[16px] shrink-0 flex-col border-l border-[#EDEBE9]'
      : 'flex w-[1.25em] min-w-[14px] shrink-0 flex-col border-l border-transparent group-hover/stepper:border-[#E4E4E0] group-focus-within/stepper:border-[#E4E4E0] transition-colors duration-150';

  const chevronClass =
    stepperVariant === 'box'
      ? 'h-2.5 w-2.5 shrink-0'
      : 'h-[0.75em] w-[0.75em] min-h-[10px] min-w-[10px] shrink-0';

  const btnBase =
    'flex flex-1 items-center justify-center text-[#8A8886] opacity-40 group-hover/stepper:opacity-100 group-focus-within/stepper:opacity-100 hover:bg-[var(--theme-accent-soft)] hover:text-[var(--theme-accent)] active:scale-90 disabled:opacity-15 disabled:hover:bg-transparent disabled:hover:text-[#8A8886] disabled:cursor-default transition-all duration-150';

  return (
    <div className={containerClass}>
      {inputElement}
      <div className={railClass} aria-hidden="true">
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled || atMax}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => applyStep(1, e.shiftKey)}
          className={`${btnBase} border-b border-transparent group-hover/stepper:border-[#EDEBE9] group-focus-within/stepper:border-[#EDEBE9]`}
        >
          <ChevronUp className={chevronClass} strokeWidth={2.25} />
        </button>
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled || atMin}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => applyStep(-1, e.shiftKey)}
          className={btnBase}
        >
          <ChevronDown className={chevronClass} strokeWidth={2.25} />
        </button>
      </div>
    </div>
  );
}
