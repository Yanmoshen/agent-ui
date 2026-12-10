import * as React from 'react';

/**
 * Where a scroll-aware component listens: a scroll container (by ref) or the window.
 * `undefined` means the window.
 */
export type ScrollTarget = React.RefObject<HTMLElement | null> | 'window' | undefined;

export type Scroller = HTMLElement | Window;

export function resolveScroller(target: ScrollTarget): Scroller | null {
  if (target === undefined || target === 'window') {
    return typeof window === 'undefined' ? null : window;
  }
  return target.current;
}

const isWindow = (s: Scroller): s is Window => (s as Window).window === s;

export function scrollTopOf(s: Scroller): number {
  return isWindow(s) ? s.scrollY : s.scrollTop;
}

/** How far the scroller can scroll (0 when it cannot). */
export function scrollMaxOf(s: Scroller): number {
  if (isWindow(s)) {
    const root = s.document.documentElement;
    return Math.max(0, root.scrollHeight - root.clientHeight);
  }
  return Math.max(0, s.scrollHeight - s.clientHeight);
}

export function setScrollTop(s: Scroller, y: number) {
  if (isWindow(s)) s.scrollTo(0, y);
  else s.scrollTop = y;
}

/**
 * Calls `onScroll` on every scroll of the target (passive) and on resize, and once on mount.
 * The handler is read from a ref, so it may change every render.
 */
export function useScrollListener(target: ScrollTarget, onScroll: (s: Scroller) => void) {
  const handler = React.useRef(onScroll);
  React.useLayoutEffect(() => {
    handler.current = onScroll;
  });
  React.useEffect(() => {
    const s = resolveScroller(target);
    if (!s) return;
    const run = () => handler.current(s);
    run();
    s.addEventListener('scroll', run, { passive: true });
    window.addEventListener('resize', run);
    return () => {
      s.removeEventListener('scroll', run);
      window.removeEventListener('resize', run);
    };
  }, [target]);
}

/** 0…1: how far through its scrollable range the target is. */
export function scrollProgressOf(s: Scroller): number {
  const max = scrollMaxOf(s);
  return max > 0 ? Math.min(1, Math.max(0, scrollTopOf(s) / max)) : 0;
}
