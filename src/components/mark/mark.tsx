import * as React from 'react';
import { cn } from '../../lib/cn';

/* ------------------------------------------------------------------ */
/* one IntersectionObserver for every Mark / MarkGroup on the page       */
/* ------------------------------------------------------------------ */

const THRESHOLD = 0.6;
let observer: IntersectionObserver | null = null;
const pending = new Set<Element>();

function release(el: Element) {
  if (!pending.delete(el)) return;
  observer?.unobserve(el);
  // Nothing left to watch: drop the observer so nothing runs while idle.
  if (pending.size === 0) {
    observer?.disconnect();
    observer = null;
  }
}

/** Watches an element until it scrolls into view, then marks it drawn (once). */
function observe(el: Element): () => void {
  const IO = el.ownerDocument.defaultView?.IntersectionObserver;
  if (!IO) {
    el.setAttribute('data-drawn', '');
    return () => {};
  }
  observer ??= new IO(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.setAttribute('data-drawn', '');
        release(e.target);
      }
    },
    { threshold: THRESHOLD },
  );
  pending.add(el);
  observer.observe(el);
  return () => release(el);
}

/* ------------------------------------------------------------------ */

const MarkGroupContext = React.createContext(false);

export interface MarkProps extends React.HTMLAttributes<HTMLElement> {
  /** gold (default), orange, blue, or a gold underline. */
  tone?: 'gold' | 'orange' | 'blue' | 'underline';
  /** Swipe in when it scrolls into view. With false the highlight is simply there. */
  animate?: boolean;
  /** Extra delay before the swipe, in ms. */
  delay?: number;
}

/**
 * A highlighter swipe over inline text (<mark>). It draws once, when it scrolls into view;
 * all marks on the page share one IntersectionObserver. Inside a MarkGroup the group
 * decides when to draw and staggers its marks.
 */
export const Mark = React.forwardRef<HTMLElement, MarkProps>(
  ({ className, tone = 'gold', animate = true, delay, style, ...props }, forwardedRef) => {
    const inGroup = React.useContext(MarkGroupContext);
    const ref = React.useRef<HTMLElement | null>(null);
    const setRefs = React.useCallback(
      (node: HTMLElement | null) => {
        ref.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );
    React.useEffect(() => {
      const el = ref.current;
      if (!el || !animate || inGroup) return;
      return observe(el);
    }, [animate, inGroup]);

    return (
      <mark
        ref={setRefs}
        data-tone={tone}
        data-drawn={animate ? undefined : ''}
        data-static={animate ? undefined : ''}
        className={cn('aui-mark', className)}
        style={
          delay != null
            ? ({ '--aui-mark-delay': `${delay}ms`, ...style } as React.CSSProperties)
            : style
        }
        {...props}
      />
    );
  },
);
Mark.displayName = 'Mark';

export interface MarkGroupProps extends React.HTMLAttributes<HTMLElement> {
  /** Delay between one mark and the next, in ms. Defaults to 350. */
  stagger?: number;
  /** Element to render. Defaults to p. */
  as?: 'p' | 'div' | 'span';
  /** With false every mark is simply there. */
  animate?: boolean;
}

/** Draws the Marks inside it one after another when the group scrolls into view. */
export const MarkGroup = React.forwardRef<HTMLElement, MarkGroupProps>(
  ({ className, stagger = 350, as: Comp = 'p', animate = true, style, ...props }, forwardedRef) => {
    const ref = React.useRef<HTMLElement | null>(null);
    const setRefs = React.useCallback(
      (node: HTMLElement | null) => {
        ref.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );
    React.useEffect(() => {
      const el = ref.current;
      if (!el) return;
      // Index the marks once, in document order, for the stagger (no layout reads).
      el.querySelectorAll<HTMLElement>('.aui-mark').forEach((m, i) =>
        m.style.setProperty('--aui-mark-i', String(i)),
      );
      if (!animate) return;
      return observe(el);
    }, [animate]);

    return (
      <MarkGroupContext.Provider value>
        <Comp
          ref={setRefs as React.Ref<never>}
          data-drawn={animate ? undefined : ''}
          className={cn('aui-mark-group', className)}
          style={{ '--aui-mark-stagger': `${stagger}ms`, ...style } as React.CSSProperties}
          {...props}
        />
      </MarkGroupContext.Provider>
    );
  },
);
MarkGroup.displayName = 'MarkGroup';
