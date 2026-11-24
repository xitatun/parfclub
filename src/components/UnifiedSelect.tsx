import { Check, ChevronDown } from 'lucide-react';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface UnifiedSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  group?: string;
}

const FAMILY_AND_TIER_DOT_COLORS: Record<string, string> = {
  // Olfactory families
  citrus: '#EAB308',
  floral: '#EC4899',
  woody: '#854D0E',
  spicy: '#DC2626',
  amber: '#D97706',
  green: '#16A34A',
  musk: '#9333EA',
  gourmand: '#B45309',
  aquatic: '#0284C7',
  leathery: '#57534E',
  // Note tiers
  top: '#D97706',
  heart: '#107C41',
  base: '#78350F',
  solvent: '#64748B',
};

function extractTextFromNode(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractTextFromNode).join('');
  if (React.isValidElement(node)) {
    const props = node.props as { children?: React.ReactNode };
    return extractTextFromNode(props.children);
  }
  return '';
}

function parseOptionsFromChildren(
  children: React.ReactNode,
  groupLabel?: string
): UnifiedSelectOption[] {
  const result: UnifiedSelectOption[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const el = child as React.ReactElement<{
      value?: string | number;
      disabled?: boolean;
      label?: string;
      children?: React.ReactNode;
    }>;
    if (el.type === 'option') {
      const label = extractTextFromNode(el.props.children).trim();
      const val =
        el.props.value !== undefined ? String(el.props.value) : label;
      result.push({
        value: val,
        label: label || val,
        disabled: Boolean(el.props.disabled),
        group: groupLabel,
      });
    } else if (el.type === 'optgroup') {
      const nextGroup = el.props.label || groupLabel;
      result.push(...parseOptionsFromChildren(el.props.children, nextGroup));
    } else if (el.props && el.props.children) {
      result.push(...parseOptionsFromChildren(el.props.children, groupLabel));
    }
  });
  return result;
}

const WRAPPER_TOKEN_RE =
  /^(?:(?:sm|md|lg|xl|2xl):)?(?:w-|min-w-|max-w-|col-span-|flex-1$|shrink-0$|grow$|self-|justify-self-)/;

const SEMANTIC_SURFACE_TOKEN_RE =
  /^(?:hover:|dark:)?(?:bg|border|text)-(?:emerald|amber|sky|rose|red|green|blue|indigo|purple|violet|orange|yellow|teal|cyan|slate|zinc)-/;

function partitionClassName(className: string) {
  const tokens = className.split(/\s+/).filter(Boolean);
  const wrapperClasses: string[] = [];
  const semanticSurfaceClasses: string[] = [];
  let radiusClass = '';
  let hasFlex1 = false;
  let hasTransparentBg = false;

  for (const tok of tokens) {
    if (tok === 'flex-1') hasFlex1 = true;
    if (tok === 'bg-transparent') hasTransparentBg = true;
    if (WRAPPER_TOKEN_RE.test(tok)) {
      wrapperClasses.push(tok);
    } else if (SEMANTIC_SURFACE_TOKEN_RE.test(tok)) {
      semanticSurfaceClasses.push(tok);
    } else if (/^rounded(?:-[a-z0-9]+)?$/.test(tok)) {
      radiusClass = tok;
    }
  }

  return {
    wrapperClassStr: wrapperClasses.join(' '),
    semanticSurfaceClassStr: semanticSurfaceClasses.join(' '),
    hasSemanticSurface: semanticSurfaceClasses.length > 0,
    radiusClass: radiusClass || 'rounded',
    hasFlex1,
    hasTransparentBg,
  };
}

export interface UnifiedSelectProps {
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onValueChange?: (value: string) => void;
  options?: UnifiedSelectOption[];
  children?: React.ReactNode;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  title?: string;
  id?: string;
  name?: string;
  'aria-label'?: string;
  showColorDots?: boolean;
}

export function UnifiedSelect({
  value,
  defaultValue,
  onChange,
  onValueChange,
  options: propOptions,
  children,
  disabled = false,
  required = false,
  className = '',
  title,
  id,
  name,
  'aria-label': ariaLabel,
  showColorDots = true,
}: UnifiedSelectProps) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const [uncontrolledVal, setUncontrolledVal] = useState<string>(() =>
    defaultValue !== undefined && defaultValue !== null ? String(defaultValue) : ''
  );
  const [menuRect, setMenuRect] = useState<{
    top: number;
    left: number;
    width: number;
    openUpward: boolean;
    maxHeight: number;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const parsedOptions = useMemo(
    () => propOptions || parseOptionsFromChildren(children),
    [propOptions, children]
  );

  const stringValue =
    value !== undefined && value !== null ? String(value) : uncontrolledVal;
  const selectedIndex = parsedOptions.findIndex((o) => o.value === stringValue);
  const selectedOption =
    (selectedIndex >= 0 ? parsedOptions[selectedIndex] : undefined) || parsedOptions[0];

  const hasColorDots =
    showColorDots &&
    parsedOptions.some((o) => Boolean(FAMILY_AND_TIER_DOT_COLORS[o.value]));

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportH = window.innerHeight;
    const viewportW = window.innerWidth;
    const spaceBelow = viewportH - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const estimatedHeight = Math.min(300, parsedOptions.length * 32 + 12);
    const openUpward = spaceBelow < Math.min(200, estimatedHeight) && spaceAbove > spaceBelow;
    const maxHeight = Math.max(140, Math.min(300, openUpward ? spaceAbove : spaceBelow));
    const menuWidth = Math.max(rect.width, 168);
    const left = Math.max(8, Math.min(rect.left, viewportW - menuWidth - 8));

    setMenuRect({
      top: openUpward ? rect.top - 4 : rect.bottom + 4,
      left,
      width: menuWidth,
      openUpward,
      maxHeight,
    });
  };

  const handleSelectOption = (nextVal: string) => {
    setOpen(false);
    if (nextVal === stringValue) return;
    if (value === undefined) {
      setUncontrolledVal(nextVal);
    }
    onValueChange?.(nextVal);
    if (onChange) {
      const syntheticEvent = {
        target: { value: nextVal, name: name || '' },
        currentTarget: { value: nextVal, name: name || '' },
        preventDefault: () => {},
        stopPropagation: () => {},
      } as unknown as React.ChangeEvent<HTMLSelectElement>;
      onChange(syntheticEvent);
    }
  };

  const openMenuWithHighlight = () => {
    if (disabled) return;
    const firstEnabled = parsedOptions.findIndex((o) => !o.disabled);
    const initial =
      selectedIndex >= 0 && !parsedOptions[selectedIndex]?.disabled
        ? selectedIndex
        : firstEnabled;
    setHighlightedIdx(initial);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const scrollHighlightedIntoView = (idx: number) => {
      requestAnimationFrame(() => {
        const btns = menuRef.current?.querySelectorAll('[role="option"]');
        const target = btns?.[idx] as HTMLElement | undefined;
        target?.scrollIntoView({ block: 'nearest' });
      });
    };

    if (highlightedIdx >= 0) {
      scrollHighlightedIntoView(highlightedIdx);
    }

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };

    const findNextEnabled = (startIdx: number, step: 1 | -1) => {
      const len = parsedOptions.length;
      if (len === 0) return -1;
      for (let i = 1; i <= len; i++) {
        const candidate = (startIdx + step * i + len) % len;
        if (!parsedOptions[candidate].disabled) return candidate;
      }
      return -1;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        const base =
          highlightedIdx >= 0
            ? highlightedIdx
            : selectedIndex >= 0
              ? selectedIndex
              : step === 1
                ? -1
                : 0;
        const nextIdx = findNextEnabled(base, step);
        if (nextIdx >= 0) {
          setHighlightedIdx(nextIdx);
          scrollHighlightedIntoView(nextIdx);
        }
      } else if (e.key === 'Home') {
        e.preventDefault();
        const first = parsedOptions.findIndex((o) => !o.disabled);
        if (first >= 0) {
          setHighlightedIdx(first);
          scrollHighlightedIntoView(first);
        }
      } else if (e.key === 'End') {
        e.preventDefault();
        for (let i = parsedOptions.length - 1; i >= 0; i--) {
          if (!parsedOptions[i].disabled) {
            setHighlightedIdx(i);
            scrollHighlightedIntoView(i);
            break;
          }
        }
      } else if (e.key === 'Enter') {
        const targetIdx = highlightedIdx >= 0 ? highlightedIdx : selectedIndex;
        const opt = targetIdx >= 0 ? parsedOptions[targetIdx] : undefined;
        if (opt && !opt.disabled) {
          e.preventDefault();
          handleSelectOption(opt.value);
          triggerRef.current?.focus();
        }
      }
    };

    const handleScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, parsedOptions, highlightedIdx, selectedIndex]);

  const {
    wrapperClassStr,
    semanticSurfaceClassStr,
    hasSemanticSurface,
    radiusClass,
    hasFlex1,
    hasTransparentBg,
  } = useMemo(() => partitionClassName(className), [className]);

  const isCompact = /\bpy-0\.5\b|\btext-\[11px\]\b/.test(className);
  const isTall = /\bpy-2\b/.test(className);
  const heightTextClass = isCompact
    ? 'h-6.5 text-[11px]'
    : isTall
      ? 'h-8.5 text-xs'
      : 'h-7.5 text-xs';

  const selectedDotColor = selectedOption
    ? FAMILY_AND_TIER_DOT_COLORS[selectedOption.value]
    : undefined;

  const surfaceClasses = hasSemanticSurface
    ? `${semanticSurfaceClassStr} ${
        open ? 'ring-1 ring-[var(--theme-accent)]' : ''
      }`
    : hasTransparentBg
      ? `bg-transparent text-[#181917] ${
          open
            ? 'border-[var(--theme-accent)] ring-1 ring-[var(--theme-accent)]'
            : 'border-transparent hover:border-[#D2D0CE]'
        }`
      : `bg-white text-[#181917] ${
          open
            ? 'border-[var(--theme-accent)] ring-1 ring-[var(--theme-accent)]'
            : 'border-[#D2D0CE] hover:border-[#8A8886]'
        }`;

  return (
    <div
      className={`relative inline-flex ${wrapperClassStr} ${
        hasFlex1 ? 'min-w-0' : ''
      }`}
    >
      {required && (
        <input
          type="text"
          name={name}
          required
          value={stringValue}
          onChange={() => {}}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only pointer-events-none absolute bottom-0 left-1/2 h-0 w-0 opacity-0"
        />
      )}
      <button
        ref={triggerRef}
        id={selectId}
        type="button"
        disabled={disabled}
        title={title || selectedOption?.label}
        aria-label={ariaLabel || title || selectedOption?.label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (open) setOpen(false);
          else openMenuWithHighlight();
        }}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            openMenuWithHighlight();
          }
        }}
        className={`group inline-flex w-full items-center justify-between ${radiusClass} border text-left font-medium transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${surfaceClasses} ${heightTextClass}`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-1.5 px-2 truncate">
          {hasColorDots && selectedDotColor && (
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: selectedDotColor }}
              aria-hidden="true"
            />
          )}
          <span className="truncate">{selectedOption ? selectedOption.label : stringValue}</span>
        </span>
        <span
          className={`flex h-full items-center px-1.5 transition-colors shrink-0 rounded-r ${
            hasTransparentBg
              ? 'text-[#605E5C] group-hover:text-[#181917]'
              : hasSemanticSurface
                ? 'border-l border-current/15 opacity-75 group-hover:opacity-100'
                : 'border-l border-[#E1DFDD] text-[#605E5C] group-hover:bg-[#F3F2F1] group-hover:text-[#181917]'
          }`}
        >
          <ChevronDown
            className={`h-3 w-3 transition-transform duration-150 ${
              open ? 'rotate-180 text-[var(--theme-accent)]' : ''
            }`}
          />
        </span>
      </button>

      {open &&
        menuRect &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            data-unified-select-menu="true"
            data-capture-ignore="true"
            style={{
              position: 'fixed',
              top: menuRect.openUpward ? undefined : `${menuRect.top}px`,
              bottom: menuRect.openUpward
                ? `${window.innerHeight - menuRect.top}px`
                : undefined,
              left: `${menuRect.left}px`,
              minWidth: `${menuRect.width}px`,
              maxWidth: 'min(360px, 92vw)',
              maxHeight: `${menuRect.maxHeight}px`,
            }}
            className="z-[9999] overflow-y-auto rounded-lg border border-[#D2D0CE] bg-white py-1 shadow-xl text-[#252423]"
          >
            {parsedOptions.map((opt, idx) => {
              const isSelected = opt.value === stringValue;
              const isHighlighted = idx === highlightedIdx;
              const dotColor = hasColorDots ? FAMILY_AND_TIER_DOT_COLORS[opt.value] : undefined;
              const prevGroup = idx > 0 ? parsedOptions[idx - 1].group : undefined;
              const showGroupHeader = opt.group && opt.group !== prevGroup;

              return (
                <React.Fragment key={`${opt.value}-${idx}`}>
                  {showGroupHeader && (
                    <div className="px-2.5 pt-1.5 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#797775]">
                      {opt.group}
                    </div>
                  )}
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onMouseEnter={() => {
                      if (!opt.disabled) setHighlightedIdx(idx);
                    }}
                    onClick={() => handleSelectOption(opt.value)}
                    className={`flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      isSelected
                        ? 'bg-[var(--theme-accent-soft)] font-semibold text-[var(--theme-accent)]'
                        : isHighlighted
                          ? 'bg-[#F3F2F1] text-[#181917]'
                          : 'text-[#181917] hover:bg-[#F3F2F1]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      {dotColor && (
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: dotColor }}
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 text-[var(--theme-accent)] shrink-0" />
                    )}
                  </button>
                </React.Fragment>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
