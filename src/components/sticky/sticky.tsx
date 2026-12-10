import * as React from 'react';
import { cn } from '../../lib/cn';
import { ScrollAreaViewportContext } from '../scroll-area/scroll-area';

export type StickySide = 'top' | 'bottom';

export interface StickyProps extends React.HTMLAttributes<HTMLElement> {
  /** Stick to the top (default) or the bottom of the scroll area. */
  side?: StickySide;
  /** Distance from that edge while stuck, in px (e.g. below a 34px bar). Defaults to 0. */
  offset?: number;
  /** Called when it sticks or comes loose. Also mirrored as `data-stuck`. */
  onStuckChange?: (stuck: boolean) => void;
  /**
   * The built-in stuck look: frosted background, a gold hairline and slightly less padding.
   * `false` leaves the styling to you (use `data-stuck`). Defaults to true.
   */
  stuckStyle?: boolean;
  /**
   * The scrolling element. Defaults to the surrounding ScrollArea, else the nearest scrolling
   * ancestor, else the window.
   */
  scrollRoot?: Element | null;
  /** The element to render. Defaults to `div`. */
  as?: 'div' | 'header' | 'footer' | 'section' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
}

function scrollParent(el: Element | null): Element | null {
  for (let p = el?.parentElement; p && p !== document.body; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (/(auto|scroll|overlay)/.test(s.overflowY + s.overflowX)) return p;
  }
  return null;
}

/**
 * `position: sticky` that knows when it is stuck. Detection uses IntersectionObserver
 * sentinels (no scroll handlers): a 1px marker in front of it (behind it for `bottom`), and
 * its parent, so it comes loose once its section has scrolled past. Works in a ScrollArea and
 * in the page.
 */
export const Sticky = React.forwardRef<HTMLElement, StickyProps>(
  (
    {
      side = 'top',
      offset = 0,
      onStuckChange,
      stuckStyle = true,
      scrollRoot,
      as: Comp = 'div',
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const area = React.useContext(ScrollAreaViewportContext);
    const sentinel = React.useRef<HTMLSpanElement>(null);
    const [stuck, setStuck] = React.useState(false);
    const onChange = React.useRef(onStuckChange);
    React.useLayoutEffect(() => {
      onChange.current = onStuckChange;
    });
    const last = React.useRef(false);

    React.useEffect(() => {
      const s = sentinel.current;
      if (!s || typeof IntersectionObserver === 'undefined') return;
      const root = scrollRoot !== undefined ? scrollRoot : (area ?? scrollParent(s));
      const parent = s.parentElement;
      let past = false; // the sentinel has crossed the edge
      let inside = true; // the parent still reaches the edge
      const update = () => {
        const next = past && inside;
        if (next === last.current) return;
        last.current = next;
        setStuck(next);
        onChange.current?.(next);
      };
      const margin = side === 'top' ? `${-offset}px 0px 0px 0px` : `0px 0px ${-offset}px 0px`;
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            const rb = e.rootBounds;
            const top = rb ? rb.top : 0;
            const bottom = rb ? rb.bottom : window.innerHeight;
            const r = e.boundingClientRect;
            if (e.target === s) {
              past = !e.isIntersecting && (side === 'top' ? r.top < top : r.top >= bottom);
            } else {
              inside = e.isIntersecting || (side === 'top' ? r.bottom > top : r.top < bottom);
            }
          }
          update();
        },
        { root, rootMargin: margin, threshold: 0 },
      );
      io.observe(s);
      if (parent) io.observe(parent);
      return () => io.disconnect();
    }, [area, scrollRoot, side, offset]);

    const marker = (
      <span ref={sentinel} aria-hidden="true" className="aui-sticky-sentinel" data-side={side} />
    );
    return (
      <>
        {side === 'top' ? marker : null}
        <Comp
          ref={ref as React.Ref<HTMLDivElement>}
          data-side={side}
          data-stuck={stuck ? '' : undefined}
          data-appearance={stuckStyle ? 'frost' : undefined}
          className={cn('aui-sticky', className)}
          style={{ [side]: offset, ...style }}
          {...props}
        />
        {side === 'bottom' ? marker : null}
      </>
    );
  },
);
Sticky.displayName = 'Sticky';
