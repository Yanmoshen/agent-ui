import * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';

export type ScrollAreaType = 'hover' | 'always' | 'scroll' | 'auto';
export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';

/** The scrolling element of the nearest ScrollArea (null outside one). Sticky uses it. */
export const ScrollAreaViewportContext = React.createContext<HTMLDivElement | null>(null);

export interface ScrollAreaProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'dir'> {
  /**
   * When the bars show. `hover`: while the pointer is over the area or it scrolls. `scroll`:
   * only while scrolling. `always`: whenever there is something to scroll. `auto`: like
   * `always`. Defaults to `hover`.
   */
  type?: ScrollAreaType;
  /**
   * How long a bar stays after scrolling stops (and, for `hover`, after the pointer leaves),
   * in ms; then it fades out in 0.2s. Defaults to 400.
   */
  scrollHideDelay?: number;
  /** Which way the content scrolls. Defaults to `vertical`. */
  orientation?: ScrollAreaOrientation;
  /** A hairline on each edge that has content beyond it. Defaults to true. */
  edges?: boolean;
  /** Ref to the scrolling element (pass it to TableOfContents, BackToTop, AppHeader…). */
  viewportRef?: React.Ref<HTMLDivElement>;
  /** Class for the scrolling element (padding goes here). */
  viewportClassName?: string;
  /** Extra props for the scrolling element (aria-label, onScroll…). It is focusable by default. */
  viewportProps?: React.HTMLAttributes<HTMLDivElement> & { [key: `data-${string}`]: string };
  /** Rendered over the viewport, inside the clipped area (e.g. a BackToTop button). */
  overlay?: React.ReactNode;
  dir?: 'ltr' | 'rtl';
}

type Edge = 'top' | 'bottom' | 'left' | 'right';

/**
 * A scroll box with the thin gold bars instead of the browser's (Radix ScrollArea). The bar
 * is 4px and grows to 6px under the pointer; drag the thumb or click the track to jump.
 * Keyboard and wheel scrolling stay native. With `orientation="horizontal"`, a vertical
 * wheel scrolls sideways.
 */
export const ScrollArea = React.forwardRef<HTMLDivElement, ScrollAreaProps>(
  (
    {
      type = 'hover',
      scrollHideDelay = 400,
      orientation = 'vertical',
      edges = true,
      viewportRef,
      viewportClassName,
      viewportProps,
      overlay,
      dir,
      className,
      children,
      onPointerEnter,
      onPointerLeave,
      ...props
    },
    ref,
  ) => {
    const root = React.useRef<HTMLDivElement>(null);
    const composedRoot = useComposedRefs(ref, root);
    const [viewport, setViewport] = React.useState<HTMLDivElement | null>(null);
    const setVp = React.useCallback((n: HTMLDivElement | null) => setViewport(n), []);
    const composedViewport = useComposedRefs<HTMLDivElement | null>(viewportRef, setVp);
    const sentinels = React.useRef<Partial<Record<Edge, HTMLSpanElement | null>>>({});
    const scrollT = React.useRef<number | undefined>(undefined);
    const hoverT = React.useRef<number | undefined>(undefined);
    const atEdge = React.useRef<Record<Edge, boolean>>({
      top: true,
      bottom: true,
      left: true,
      right: true,
    });
    const delay = React.useRef(scrollHideDelay);
    React.useLayoutEffect(() => {
      delay.current = scrollHideDelay;
    });

    const vertical = orientation !== 'horizontal';
    const horizontal = orientation !== 'vertical';

    // Show while scrolling; hide `scrollHideDelay` after the last scroll event. No reads.
    React.useEffect(() => {
      const vp = viewport;
      const el = root.current;
      if (!vp || !el) return;
      const onScroll = () => {
        el.setAttribute('data-scrolling', '');
        window.clearTimeout(scrollT.current);
        scrollT.current = window.setTimeout(
          () => el.removeAttribute('data-scrolling'),
          delay.current,
        );
      };
      vp.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        vp.removeEventListener('scroll', onScroll);
        window.clearTimeout(scrollT.current);
      };
    }, [viewport]);

    // Edge hairlines and the wheel's "is there more" checks come from sentinels at the
    // content's edges, watched by an IntersectionObserver (no scroll handler reads).
    React.useEffect(() => {
      const vp = viewport;
      const el = root.current;
      if (!vp || !el || typeof IntersectionObserver === 'undefined') return;
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            const edge = (e.target as HTMLElement).dataset.edge as Edge;
            atEdge.current[edge] = e.isIntersecting;
            if (e.isIntersecting) el.removeAttribute(`data-more-${edge}`);
            else el.setAttribute(`data-more-${edge}`, '');
          }
        },
        { root: vp, threshold: 0 },
      );
      Object.values(sentinels.current).forEach((s) => s && io.observe(s));
      return () => io.disconnect();
    }, [viewport, vertical, horizontal]);

    // A horizontal-only area turns a vertical wheel into sideways scrolling, until an end.
    React.useEffect(() => {
      const vp = viewport;
      if (!vp || orientation !== 'horizontal') return;
      const onWheel = (e: WheelEvent) => {
        if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        const a = atEdge.current;
        if (a.left && a.right) return;
        if ((e.deltaY < 0 && a.left) || (e.deltaY > 0 && a.right)) return;
        e.preventDefault();
        vp.scrollLeft += e.deltaY;
      };
      vp.addEventListener('wheel', onWheel, { passive: false });
      return () => vp.removeEventListener('wheel', onWheel);
    }, [viewport, orientation]);

    React.useEffect(
      () => () => {
        window.clearTimeout(hoverT.current);
      },
      [],
    );

    const setDragging = (on: boolean) => {
      const el = root.current;
      if (!el) return;
      if (on) el.setAttribute('data-dragging', '');
      else el.removeAttribute('data-dragging');
    };
    const barProps = {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button === 0) setDragging(true);
      },
      onPointerUp: () => setDragging(false),
      onLostPointerCapture: () => setDragging(false),
    };

    const sentinel = (edge: Edge) => (
      <span
        key={edge}
        aria-hidden="true"
        data-edge={edge}
        className="aui-sa-sentinel"
        ref={(n) => {
          sentinels.current[edge] = n;
        }}
      />
    );

    return (
      <ScrollAreaPrimitive.Root
        ref={composedRoot}
        type={type === 'auto' ? 'auto' : 'always'}
        dir={dir}
        data-type={type}
        data-orientation={orientation}
        data-edges={edges ? '' : undefined}
        className={cn('aui-sa', className)}
        onPointerEnter={(e) => {
          onPointerEnter?.(e);
          window.clearTimeout(hoverT.current);
          root.current?.setAttribute('data-hovering', '');
        }}
        onPointerLeave={(e) => {
          onPointerLeave?.(e);
          window.clearTimeout(hoverT.current);
          hoverT.current = window.setTimeout(
            () => root.current?.removeAttribute('data-hovering'),
            delay.current,
          );
        }}
        {...props}
      >
        <ScrollAreaPrimitive.Viewport
          ref={composedViewport}
          tabIndex={0}
          {...viewportProps}
          className={cn('aui-sa-viewport', viewportClassName, viewportProps?.className)}
        >
          <div className="aui-sa-content" data-orientation={orientation}>
            {vertical ? [sentinel('top'), sentinel('bottom')] : null}
            {horizontal ? [sentinel('left'), sentinel('right')] : null}
            <ScrollAreaViewportContext.Provider value={viewport}>
              {children}
            </ScrollAreaViewportContext.Provider>
          </div>
        </ScrollAreaPrimitive.Viewport>
        {edges ? (
          <>
            {vertical ? <span className="aui-sa-edge" data-edge="top" aria-hidden="true" /> : null}
            {vertical ? (
              <span className="aui-sa-edge" data-edge="bottom" aria-hidden="true" />
            ) : null}
            {horizontal ? (
              <span className="aui-sa-edge" data-edge="left" aria-hidden="true" />
            ) : null}
            {horizontal ? (
              <span className="aui-sa-edge" data-edge="right" aria-hidden="true" />
            ) : null}
          </>
        ) : null}
        {vertical ? (
          <ScrollAreaPrimitive.Scrollbar
            orientation="vertical"
            className="aui-sa-bar"
            {...barProps}
          >
            <ScrollAreaPrimitive.Thumb className="aui-sa-thumb" />
          </ScrollAreaPrimitive.Scrollbar>
        ) : null}
        {horizontal ? (
          <ScrollAreaPrimitive.Scrollbar
            orientation="horizontal"
            className="aui-sa-bar"
            {...barProps}
          >
            <ScrollAreaPrimitive.Thumb className="aui-sa-thumb" />
          </ScrollAreaPrimitive.Scrollbar>
        ) : null}
        {overlay}
      </ScrollAreaPrimitive.Root>
    );
  },
);
ScrollArea.displayName = 'ScrollArea';
