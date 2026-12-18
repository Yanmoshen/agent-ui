import * as React from 'react';
import { cn } from '../../lib/cn';
import { EmptyState } from '../empty-state/empty-state';
import {
  computeFixedRange,
  VirtualOffsetIndex,
  type VirtualRange,
  type VirtualScrollAlign,
} from './virtual-math';

export interface VirtualListScrollToOptions {
  align?: VirtualScrollAlign;
  behavior?: ScrollBehavior;
}

export interface VirtualListHandle {
  scrollToIndex: (index: number, options?: VirtualListScrollToOptions) => void;
  scrollToOffset: (offset: number, behavior?: ScrollBehavior) => void;
  getScrollElement: () => HTMLDivElement | null;
  remeasure: () => void;
}

export type VirtualListScrollbarMode = 'hover' | 'scroll' | 'always';

export interface VirtualListProps<T> extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'children' | 'onScroll'
> {
  /** Source array (handles 10,000+ rows with constant small DOM count). */
  items: readonly T[];
  /** Row renderer invoked only for the currently visible window + overscan. */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Optional stable key extractor. Defaults to row index. */
  getItemKey?: (item: T, index: number) => React.Key;
  /** Viewport height in px or CSS length. Defaults to 400. */
  height?: number | string;
  /** Fixed row height in px. When omitted and `estimatedItemHeight` is set, dynamic measurement is used. Defaults to 52. */
  itemHeight?: number;
  /** Estimated height in px for dynamically sized rows (measured via ResizeObserver). */
  estimatedItemHeight?: number;
  /** Force dynamic ResizeObserver measurement even when `itemHeight` is supplied. */
  dynamic?: boolean;
  /** Extra rows rendered above and below the viewport. Defaults to 6. */
  overscan?: number;
  /** Vertical gap between rows in px. Defaults to 0. */
  gap?: number;
  /** Top and bottom inner padding in px. Defaults to 4. */
  paddingY?: number;
  /** Auto-fading gold scrollbar mode consistent with `ScrollArea`. Defaults to `hover`. */
  scrollbar?: VirtualListScrollbarMode;
  /** Delay in ms before the scrollbar fades out after scrolling/hover ends. Defaults to 400. */
  scrollHideDelay?: number;
  /** Wrap in a tactile kraft-paper card with 8px radius & layered shadow. Defaults to true. */
  bordered?: boolean;
  /** Corner radius in px when `bordered`. Defaults to 8. */
  radius?: number;
  /** Empty state content when `items` is empty. */
  emptyContent?: React.ReactNode;
  /** Accessible label for the scrollable list region. */
  label?: string;
  /** Called when the scroll offset changes. */
  onScroll?: (scrollTop: number, event: React.UIEvent<HTMLDivElement>) => void;
  /** Called whenever the rendered index window changes. */
  onRangeChange?: (range: { startIndex: number; endIndex: number }) => void;
}

interface RenderWindow extends VirtualRange {
  rowOffsets: number[];
}

const MIN_THUMB_PX = 28;

function buildFixedWindow(
  scrollTop: number,
  viewportHeight: number,
  itemCount: number,
  itemHeight: number,
  overscan: number,
  gap: number,
): RenderWindow {
  const base = computeFixedRange(scrollTop, viewportHeight, itemCount, itemHeight, overscan, gap);
  const stride = itemHeight + gap;
  const rowOffsets: number[] = [];
  for (let i = base.startIndex; i <= base.endIndex; i++) {
    rowOffsets.push(i * stride);
  }
  return { ...base, rowOffsets };
}

function buildDynamicWindow(
  idx: VirtualOffsetIndex,
  scrollTop: number,
  viewportHeight: number,
  overscan: number,
): RenderWindow {
  const base = idx.getVisibleRange(scrollTop, viewportHeight, overscan);
  const rowOffsets: number[] = [];
  for (let i = base.startIndex; i <= base.endIndex; i++) {
    rowOffsets.push(idx.getOffset(i));
  }
  return { ...base, rowOffsets };
}

function sameWindow(a: RenderWindow, b: RenderWindow): boolean {
  if (
    a.startIndex !== b.startIndex ||
    a.endIndex !== b.endIndex ||
    a.totalHeight !== b.totalHeight ||
    a.offsetTop !== b.offsetTop ||
    a.rowOffsets.length !== b.rowOffsets.length
  ) {
    return false;
  }
  for (let i = 0; i < a.rowOffsets.length; i++) {
    if (a.rowOffsets[i] !== b.rowOffsets[i]) return false;
  }
  return true;
}

function VirtualListInner<T>(
  {
    items,
    renderItem,
    getItemKey,
    height = 400,
    itemHeight,
    estimatedItemHeight,
    dynamic,
    overscan = 4,
    gap = 0,
    paddingY = 4,
    scrollbar = 'hover',
    scrollHideDelay = 400,
    bordered = true,
    radius = 8,
    emptyContent,
    label,
    onScroll,
    onRangeChange,
    className,
    style,
    onPointerEnter,
    onPointerLeave,
    ...props
  }: VirtualListProps<T>,
  ref: React.ForwardedRef<VirtualListHandle>,
) {
  const isDynamic = dynamic ?? (estimatedItemHeight != null && itemHeight == null);
  const fixedHeight = itemHeight ?? estimatedItemHeight ?? 52;
  const estHeight = estimatedItemHeight ?? itemHeight ?? 56;
  const numericHeight = typeof height === 'number' ? height : 400;

  const rootRef = React.useRef<HTMLDivElement>(null);
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const barRef = React.useRef<HTMLDivElement>(null);
  const thumbRef = React.useRef<HTMLDivElement>(null);
  const scrollingFlagRef = React.useRef(false);
  const scrollTimerRef = React.useRef<number | undefined>(undefined);
  const hoverTimerRef = React.useRef<number | undefined>(undefined);
  const hideDelayRef = React.useRef(scrollHideDelay);
  React.useLayoutEffect(() => {
    hideDelayRef.current = scrollHideDelay;
  });

  const [viewportHeight, setViewportHeight] = React.useState(numericHeight);
  const [measureVersion, setMeasureVersion] = React.useState(0);
  const scrollTopRef = React.useRef(0);

  // Dynamic offset index kept in a ref and only read inside effects/callbacks (never in render)
  const indexRef = React.useRef<VirtualOffsetIndex | null>(null);
  const ensureIndex = React.useCallback(() => {
    if (!indexRef.current) {
      indexRef.current = new VirtualOffsetIndex(items.length, estHeight, gap);
    }
    return indexRef.current;
  }, [items.length, estHeight, gap]);

  const computeWindow = React.useCallback(
    (top: number, vpH: number): RenderWindow => {
      if (isDynamic) {
        const idx = ensureIndex();
        idx.resize(items.length, estHeight, gap);
        return buildDynamicWindow(idx, top, vpH, overscan);
      }
      return buildFixedWindow(top, vpH, items.length, fixedHeight, overscan, gap);
    },
    [isDynamic, ensureIndex, items.length, estHeight, fixedHeight, overscan, gap],
  );

  const [win, setWin] = React.useState<RenderWindow>(() =>
    buildFixedWindow(
      0,
      numericHeight,
      items.length,
      isDynamic ? estHeight : fixedHeight,
      overscan,
      gap,
    ),
  );

  React.useLayoutEffect(() => {
    const next = computeWindow(scrollTopRef.current, viewportHeight);
    setWin((prev) => (sameWindow(prev, next) ? prev : next));
  }, [computeWindow, viewportHeight, measureVersion]);

  const onRangeChangeRef = React.useRef(onRangeChange);
  React.useLayoutEffect(() => {
    onRangeChangeRef.current = onRangeChange;
  });
  React.useEffect(() => {
    if (win.endIndex >= win.startIndex) {
      onRangeChangeRef.current?.({ startIndex: win.startIndex, endIndex: win.endIndex });
    }
  }, [win.startIndex, win.endIndex]);

  const updateThumb = React.useCallback(
    (scrollTop: number, totalH: number, vpH: number) => {
      const bar = barRef.current;
      const thumb = thumbRef.current;
      if (!bar || !thumb) return;
      const fullH = totalH + paddingY * 2;
      if (fullH <= vpH + 1) {
        bar.style.display = 'none';
        return;
      }
      bar.style.display = '';
      const trackH = Math.max(0, vpH - 12);
      const thumbH = Math.max(MIN_THUMB_PX, Math.min(trackH, (vpH / fullH) * trackH));
      const maxScroll = Math.max(1, fullH - vpH);
      const ratio = Math.max(0, Math.min(1, scrollTop / maxScroll));
      const y = ratio * (trackH - thumbH);
      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translate3d(0, ${y}px, 0)`;
    },
    [paddingY],
  );

  React.useLayoutEffect(() => {
    updateThumb(scrollTopRef.current, win.totalHeight, viewportHeight);
  }, [win.totalHeight, viewportHeight, updateThumb]);

  React.useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const syncSize = () => {
      const h = vp.clientHeight;
      if (h > 0) setViewportHeight(h);
    };
    syncSize();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(syncSize);
    ro.observe(vp);
    return () => ro.disconnect();
  }, [height]);

  const rowObserverRef = React.useRef<ResizeObserver | null>(null);
  const rowNodesRef = React.useRef(new Map<Element, number>());
  const pendingMeasureRef = React.useRef(false);

  React.useEffect(() => {
    if (!isDynamic || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const idx = ensureIndex();
      let changed = false;
      for (const entry of entries) {
        const rowIndex = rowNodesRef.current.get(entry.target);
        if (rowIndex == null) continue;
        const h = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
        if (h > 0 && idx.setSize(rowIndex, h)) changed = true;
      }
      if (changed && !pendingMeasureRef.current) {
        pendingMeasureRef.current = true;
        queueMicrotask(() => {
          pendingMeasureRef.current = false;
          setMeasureVersion((v) => v + 1);
        });
      }
    });
    rowObserverRef.current = ro;
    for (const el of rowNodesRef.current.keys()) ro.observe(el);
    return () => {
      ro.disconnect();
      rowObserverRef.current = null;
    };
  }, [isDynamic, ensureIndex]);

  const measureRowRef = React.useCallback(
    (index: number) => (node: HTMLDivElement | null) => {
      if (!isDynamic) return;
      const map = rowNodesRef.current;
      const ro = rowObserverRef.current;
      if (node) {
        map.set(node, index);
        ro?.observe(node);
      } else {
        for (const [el, idx] of map.entries()) {
          if (idx === index) {
            ro?.unobserve(el);
            map.delete(el);
            break;
          }
        }
      }
    },
    [isDynamic],
  );

  const handleScroll: React.UIEventHandler<HTMLDivElement> = (e) => {
    const vp = e.currentTarget;
    const top = vp.scrollTop;
    scrollTopRef.current = top;

    const bar = barRef.current;
    if (bar) {
      if (!scrollingFlagRef.current) {
        scrollingFlagRef.current = true;
        bar.setAttribute('data-scrolling', '');
      }
      window.clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = window.setTimeout(() => {
        scrollingFlagRef.current = false;
        bar.removeAttribute('data-scrolling');
      }, hideDelayRef.current);
    }

    if (!isDynamic) {
      const base = computeFixedRange(top, viewportHeight, items.length, fixedHeight, overscan, gap);
      updateThumb(top, base.totalHeight, viewportHeight);
      setWin((prev) =>
        prev.startIndex === base.startIndex &&
        prev.endIndex === base.endIndex &&
        prev.totalHeight === base.totalHeight &&
        prev.offsetTop === base.offsetTop
          ? prev
          : buildFixedWindow(top, viewportHeight, items.length, fixedHeight, overscan, gap),
      );
    } else {
      const next = computeWindow(top, viewportHeight);
      updateThumb(top, next.totalHeight, viewportHeight);
      setWin((prev) => (sameWindow(prev, next) ? prev : next));
    }
    onScroll?.(top, e);
  };

  const handleBarPointerDown: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (e.button !== 0) return;
    const vp = viewportRef.current;
    const bar = barRef.current;
    const root = rootRef.current;
    if (!vp || !bar || !root) return;
    e.preventDefault();

    const fullH = win.totalHeight + paddingY * 2;
    const maxScroll = Math.max(0, fullH - viewportHeight);
    if (maxScroll <= 0) return;

    const rect = bar.getBoundingClientRect();
    const trackH = Math.max(1, rect.height - 4);
    const thumbH = Math.max(MIN_THUMB_PX, Math.min(trackH, (viewportHeight / fullH) * trackH));
    const usable = Math.max(1, trackH - thumbH);

    const isThumb = e.target === thumbRef.current;
    const startY = e.clientY;
    const startScroll = vp.scrollTop;

    if (!isThumb) {
      const clickOffset = e.clientY - rect.top - 2 - thumbH / 2;
      vp.scrollTop = Math.max(0, Math.min(maxScroll, (clickOffset / usable) * maxScroll));
    }

    bar.setAttribute('data-dragging', '');
    bar.setPointerCapture(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const dy = ev.clientY - startY;
      if (isThumb) {
        vp.scrollTop = Math.max(0, Math.min(maxScroll, startScroll + (dy / usable) * maxScroll));
      } else {
        const y = ev.clientY - rect.top - 2 - thumbH / 2;
        vp.scrollTop = Math.max(0, Math.min(maxScroll, (y / usable) * maxScroll));
      }
    };
    const onUp = () => {
      bar.removeAttribute('data-dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  React.useEffect(
    () => () => {
      window.clearTimeout(scrollTimerRef.current);
      window.clearTimeout(hoverTimerRef.current);
    },
    [],
  );

  React.useImperativeHandle(
    ref,
    () => ({
      scrollToIndex: (index: number, options?: VirtualListScrollToOptions) => {
        const vp = viewportRef.current;
        if (!vp || items.length === 0) return;
        const align = options?.align ?? 'auto';
        const behavior = options?.behavior ?? 'auto';
        const clamped = Math.max(0, Math.min(items.length - 1, index));
        let target: number;
        if (isDynamic) {
          const idx = ensureIndex();
          idx.resize(items.length, estHeight, gap);
          target = idx.getScrollOffsetForIndex(clamped, align, vp.scrollTop, viewportHeight);
        } else {
          const stride = fixedHeight + gap;
          const itemStart = clamped * stride;
          const itemEnd = itemStart + fixedHeight;
          const totalH = Math.max(0, items.length * stride - gap);
          const maxScroll = Math.max(0, totalH + paddingY * 2 - viewportHeight);
          if (align === 'end') target = itemEnd - viewportHeight;
          else if (align === 'center') target = itemStart - (viewportHeight - fixedHeight) / 2;
          else if (align === 'auto') {
            if (itemStart >= vp.scrollTop && itemEnd <= vp.scrollTop + viewportHeight) {
              return;
            }
            target = itemStart < vp.scrollTop ? itemStart : itemEnd - viewportHeight;
          } else {
            target = itemStart;
          }
          target = Math.max(0, Math.min(maxScroll, target));
        }
        vp.scrollTo({ top: target + paddingY, behavior });
      },
      scrollToOffset: (offset: number, behavior: ScrollBehavior = 'auto') => {
        viewportRef.current?.scrollTo({ top: Math.max(0, offset), behavior });
      },
      getScrollElement: () => viewportRef.current,
      remeasure: () => {
        if (isDynamic) {
          ensureIndex().clearMeasurements();
          setMeasureVersion((v) => v + 1);
        }
      },
    }),
    [items.length, isDynamic, ensureIndex, estHeight, fixedHeight, gap, paddingY, viewportHeight],
  );

  const visibleRows: React.ReactNode[] = [];
  if (items.length > 0 && win.endIndex >= win.startIndex) {
    const stride = Math.max(1, fixedHeight + gap);
    const ringSize = Math.max(
      win.endIndex - win.startIndex + 2,
      Math.ceil(viewportHeight / stride) + overscan * 2 + 2,
    );
    for (let i = win.startIndex; i <= win.endIndex; i++) {
      const item = items[i]!;
      const top = paddingY + (win.rowOffsets[i - win.startIndex] ?? 0);
      const key = getItemKey ? getItemKey(item, i) : !isDynamic ? `slot-${i % ringSize}` : i;
      visibleRows.push(
        <div
          key={key}
          ref={isDynamic ? measureRowRef(i) : undefined}
          role="listitem"
          data-index={i}
          data-fixed={!isDynamic ? '' : undefined}
          className="aui-vlist-row"
          style={{
            transform: `translate3d(0, ${top}px, 0)`,
            height: isDynamic ? undefined : `${fixedHeight}px`,
          }}
        >
          {renderItem(item, i)}
        </div>,
      );
    }
  }

  const rootStyle = {
    height: typeof height === 'number' ? `${height}px` : height,
    '--aui-vl-radius': `${radius}px`,
    ...style,
  } as React.CSSProperties;

  return (
    <div
      ref={rootRef}
      data-slot="virtual-list"
      data-bordered={bordered ? '' : undefined}
      data-scrollbar={scrollbar}
      className={cn('aui-dd aui-vlist', className)}
      style={rootStyle}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        window.clearTimeout(hoverTimerRef.current);
        barRef.current?.setAttribute('data-hovering', '');
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = window.setTimeout(
          () => barRef.current?.removeAttribute('data-hovering'),
          hideDelayRef.current,
        );
      }}
      {...props}
    >
      <div
        ref={viewportRef}
        tabIndex={0}
        role="list"
        aria-label={label}
        className="aui-vlist-viewport"
        onScroll={handleScroll}
      >
        {items.length === 0 ? (
          <div className="aui-list-empty">
            {emptyContent ?? <EmptyState illustration="empty" sparkle={false} title="暂无数据" />}
          </div>
        ) : (
          <div
            className="aui-vlist-canvas"
            style={{ height: `${win.totalHeight + paddingY * 2}px` }}
          >
            {visibleRows}
          </div>
        )}
      </div>
      <div
        ref={barRef}
        aria-hidden="true"
        className="aui-vlist-bar"
        onPointerDown={handleBarPointerDown}
      >
        <div ref={thumbRef} className="aui-vlist-thumb" />
      </div>
    </div>
  );
}

/**
 * High-performance windowed virtual list supporting fixed and dynamic row heights (via
 * ResizeObserver cache), `overscan`, imperative `scrollToIndex`, and an auto-fading gold
 * scrollbar consistent with `ScrollArea`.
 */
export const VirtualList = React.forwardRef(VirtualListInner) as <T>(
  props: VirtualListProps<T> & { ref?: React.Ref<VirtualListHandle> },
) => React.ReactElement | null;
(VirtualList as unknown as { displayName?: string }).displayName = 'VirtualList';
