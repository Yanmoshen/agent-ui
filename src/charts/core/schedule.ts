/*
 * Keeping work off the frame budget: long computations (a force layout, packing words) run in
 * slices of a few milliseconds with room for input and frames in between; loops stop while
 * their chart is off screen; wheel and drag updates are folded into one render per frame.
 */
import * as React from 'react';

/** Longest slice of a chunked computation, ms. */
export const SLICE_MS = 6;

/**
 * Calls `step` until it returns true, in slices of at most about `budget` ms, then `done`.
 * Returns a function that stops it.
 */
export function runChunked(step: () => boolean, done: () => void, budget = SLICE_MS): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const slice = () => {
    const t0 = performance.now();
    do {
      const finished = step();
      if (stopped) return;
      if (finished) {
        done();
        return;
      }
    } while (performance.now() - t0 < budget);
    timer = setTimeout(slice, 0);
  };
  timer = setTimeout(slice, 0);
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

/** Calls `onChange` when the element enters or leaves the viewport (true where unsupported). */
export function useOnScreen(
  ref: React.RefObject<Element | null>,
  onChange: (onScreen: boolean) => void,
) {
  const cb = React.useRef(onChange);
  React.useLayoutEffect(() => {
    cb.current = onChange;
  });
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      cb.current(true);
      return;
    }
    const io = new IntersectionObserver((es) => {
      const e = es[es.length - 1];
      if (e) cb.current(e.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}

/**
 * State for wheel and drag: `set` may be called many times per frame and renders once.
 * `latest()` is the newest value, rendered or not.
 */
export function useFrameState<T>(initial: T | (() => T)) {
  const [value, setValue] = React.useState(initial);
  const box = React.useRef({ value, raf: 0 });
  const set = React.useCallback((next: T) => {
    const b = box.current;
    b.value = next;
    if (b.raf) return;
    if (typeof requestAnimationFrame === 'undefined') {
      setValue(() => next);
      return;
    }
    b.raf = requestAnimationFrame(() => {
      b.raf = 0;
      setValue(() => b.value);
    });
  }, []);
  const latest = React.useCallback(() => box.current.value, []);
  React.useEffect(() => {
    const b = box.current;
    return () => {
      cancelAnimationFrame(b.raf);
      b.raf = 0;
    };
  }, []);
  return [value, set, latest] as const;
}

/**
 * A wheel listener that may stop the page from scrolling (React's own are passive). The
 * handler returns true when it used the event; otherwise the page scrolls as usual.
 */
export function useWheel(
  ref: React.RefObject<HTMLElement | null>,
  onWheel: ((e: WheelEvent, x: number, y: number) => boolean) | null,
) {
  const cb = React.useRef(onWheel);
  React.useLayoutEffect(() => {
    cb.current = onWheel;
  });
  const on = !!onWheel;
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const listen = (e: WheelEvent) => {
      // the hit area fills the plot, so the event's offsets are plot coordinates
      const hit = e.target as HTMLElement | null;
      if (!hit?.classList?.contains('aui-chart-hit')) return;
      if (cb.current?.(e, e.offsetX, e.offsetY)) e.preventDefault();
    };
    el.addEventListener('wheel', listen, { passive: false });
    return () => el.removeEventListener('wheel', listen);
  }, [ref, on]);
}

/** Wheel travel in px, whatever unit the device reports. */
export const wheelPx = (e: WheelEvent, d = e.deltaY) =>
  d * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
