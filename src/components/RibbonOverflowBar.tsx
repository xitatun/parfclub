import { ChevronDown } from 'lucide-react';
import {
  Children,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { tr } from '../data/i18n';
import type { AppLanguage } from '../types/perfume';

interface RibbonOverflowBarProps {
  children: ReactNode;
  trailing?: ReactNode;
  resetKey?: string;
  language: AppLanguage;
  className?: string;
}

const ITEM_GAP_PX = 6; // Tailwind gap-1.5
const OVERFLOW_BTN_RESERVE_PX = 38; // Downward arrow button width + gap

function flattenRibbonItems(nodes: ReactNode): ReactNode[] {
  const result: ReactNode[] = [];
  Children.forEach(nodes, (child) => {
    if (child === null || child === undefined || typeof child === 'boolean') {
      return;
    }
    if (Array.isArray(child)) {
      result.push(...flattenRibbonItems(child));
      return;
    }
    if (isValidElement(child) && child.type === Fragment) {
      const fragProps = child.props as { children?: ReactNode };
      result.push(...flattenRibbonItems(fragProps.children));
      return;
    }
    result.push(child);
  });
  return result;
}

function isDividerNode(node: ReactNode): boolean {
  if (!isValidElement(node)) return false;
  const props = node.props as { 'aria-hidden'?: boolean | string; className?: string };
  const hidden = props['aria-hidden'] === true || props['aria-hidden'] === 'true';
  const cls = typeof props.className === 'string' ? props.className : '';
  return hidden && /\bw-px\b/.test(cls);
}

function trimEdgeDividers(list: ReactNode[]): ReactNode[] {
  let start = 0;
  let end = list.length;
  while (start < end && isDividerNode(list[start])) start++;
  while (end > start && isDividerNode(list[end - 1])) end--;
  return list.slice(start, end);
}

function computeVisibleCount(containerWidth: number, widths: number[]): number {
  const totalCount = widths.length;
  if (totalCount === 0 || containerWidth <= 0) return totalCount;

  // Check if all items fit without an overflow button
  let fullWidth = 0;
  for (let i = 0; i < totalCount; i++) {
    fullWidth += widths[i] + (i > 0 ? ITEM_GAP_PX : 0);
  }
  if (fullWidth <= containerWidth) {
    return totalCount;
  }

  // Otherwise reserve room for the downward arrow overflow button
  const budget = Math.max(0, containerWidth - OVERFLOW_BTN_RESERVE_PX);
  let used = 0;
  let count = 0;
  for (let i = 0; i < totalCount; i++) {
    const nextUsed = used + widths[i] + (i > 0 ? ITEM_GAP_PX : 0);
    if (nextUsed > budget) {
      break;
    }
    used = nextUsed;
    count = i + 1;
  }

  return count;
}

export function RibbonOverflowBar({
  children,
  trailing,
  resetKey = '',
  language,
  className = '',
}: RibbonOverflowBarProps) {
  const items = useMemo(() => trimEdgeDividers(flattenRibbonItems(children)), [children]);

  const measureZoneRef = useRef<HTMLDivElement>(null);
  const overflowMenuRef = useRef<HTMLDivElement>(null);
  const widthsRef = useRef<number[]>([]);

  // null = synchronous pre-paint measuring pass where all items are mounted in the bar
  const [visibleCount, setVisibleCount] = useState<number | null>(null);
  const [overflowOpen, setOverflowOpen] = useState(false);

  // Trigger a clean pre-paint re-measurement whenever tab/mode or item count changes
  useLayoutEffect(() => {
    widthsRef.current = [];
    setVisibleCount(null);
    setOverflowOpen(false);
  }, [resetKey, items.length]);

  const recalculateFromCache = useCallback(() => {
    const container = measureZoneRef.current;
    if (!container) return;
    if (widthsRef.current.length !== items.length) return;
    const next = computeVisibleCount(container.clientWidth, widthsRef.current);
    setVisibleCount((prev) => (prev === next ? prev : next));
  }, [items.length]);

  // Synchronous pre-paint measurement pass when visibleCount === null
  useLayoutEffect(() => {
    if (visibleCount !== null) return;
    const container = measureZoneRef.current;
    if (!container) return;

    const itemEls = container.querySelectorAll<HTMLElement>('[data-ribbon-item-idx]');
    const measured: number[] = [];
    itemEls.forEach((el) => {
      measured.push(Math.ceil(el.getBoundingClientRect().width));
    });

    if (measured.length === items.length) {
      widthsRef.current = measured;
      const next = computeVisibleCount(container.clientWidth, measured);
      setVisibleCount(next);
    } else {
      setVisibleCount(items.length);
    }
  }, [visibleCount, items.length]);

  // Observe container width changes (window resize, sidebar toggle, etc.)
  useEffect(() => {
    const container = measureZoneRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      recalculateFromCache();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [recalculateFromCache]);

  // Close overflow menu automatically if all items now fit
  const effectiveVisibleCount = visibleCount === null ? items.length : visibleCount;
  const hasOverflow = visibleCount !== null && effectiveVisibleCount < items.length;

  useEffect(() => {
    if (!hasOverflow && overflowOpen) {
      setOverflowOpen(false);
    }
  }, [hasOverflow, overflowOpen]);

  // Close overflow menu on outside click or Escape key
  useEffect(() => {
    if (!overflowOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (overflowMenuRef.current && !overflowMenuRef.current.contains(e.target as Node)) {
        setOverflowOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOverflowOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [overflowOpen]);

  // Strip trailing divider before overflow arrow & leading divider inside overflow dropdown
  let visibleSliceEnd = effectiveVisibleCount;
  if (hasOverflow) {
    while (visibleSliceEnd > 0 && isDividerNode(items[visibleSliceEnd - 1])) {
      visibleSliceEnd--;
    }
  }
  const visibleItems = items.slice(0, visibleSliceEnd);

  let overflowSliceStart = effectiveVisibleCount;
  if (hasOverflow) {
    while (overflowSliceStart < items.length && isDividerNode(items[overflowSliceStart])) {
      overflowSliceStart++;
    }
  }
  const overflowItems = hasOverflow ? trimEdgeDividers(items.slice(overflowSliceStart)) : [];
  const showOverflowTrigger = hasOverflow && overflowItems.length > 0;

  const moreToolsLabel = tr(language, {
    ru: 'Дополнительные инструменты',
    en: 'More tools',
    it: 'Altri strumenti',
    es: 'Más herramientas',
    de: 'Weitere Werkzeuge',
  });

  const renderWrappedItem = (node: ReactNode, idx: number, prefix: string) => {
    const elemKey =
      isValidElement(node) && (node as ReactElement).key != null
        ? `${prefix}-${String((node as ReactElement).key)}`
        : `${prefix}-${idx}`;
    return (
      <div
        key={elemKey}
        data-ribbon-item-idx={prefix === 'vis' ? idx : undefined}
        className="shrink-0 flex items-center"
      >
        {node}
      </div>
    );
  };

  return (
    <div
      className={`flex flex-nowrap items-center gap-2 bg-white px-4 py-1.5 text-[#323130] min-h-[42px] ${className}`}
    >
      {/* Left/Center single-row primary toolbar */}
      <div
        ref={measureZoneRef}
        style={visibleCount === null ? { visibility: 'hidden' } : undefined}
        className="flex flex-nowrap items-center gap-1.5 min-w-0 flex-1"
      >
        {visibleItems.map((node, idx) => renderWrappedItem(node, idx, 'vis'))}

        {showOverflowTrigger && (
          <div className="relative ml-auto shrink-0" ref={overflowMenuRef}>
            <button
              type="button"
              onClick={() => setOverflowOpen((v) => !v)}
              aria-expanded={overflowOpen}
              aria-label={moreToolsLabel}
              title={moreToolsLabel}
              className={`inline-flex h-7 w-7 items-center justify-center rounded border transition-colors shrink-0 ${
                overflowOpen
                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : 'border-[#D2D0CE] bg-[#FAF9F8] text-[#323130] hover:bg-[#F3F2F1] hover:border-[var(--theme-accent)]'
              }`}
            >
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  overflowOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {overflowOpen && (
              <div
                data-capture-ignore="true"
                className="absolute right-0 top-full z-50 mt-1.5 min-w-[260px] max-w-[min(580px,92vw)] rounded-lg border border-[#D2D0CE] bg-white p-2.5 shadow-xl text-[#323130]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {overflowItems.map((node, idx) => renderWrappedItem(node, idx, 'ovf'))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right-pinned trailing group (e.g. Revision History & Variants, or Language/Currency) */}
      {trailing && (
        <div className="shrink-0 flex flex-nowrap items-center gap-1 pl-2.5 border-l border-[#E1DFDD]">
          {trailing}
        </div>
      )}
    </div>
  );
}
