/*
 * Data updates ease from the values on screen to the new ones (never redrawn from zero).
 * The tweened state is a tree of numbers (arrays and plain objects); `lerpTree` walks it,
 * and where the old tree has no matching number (a point or series was added) the new
 * one starts from `from` (0 by default), so new bars rise and new points grow from the base.
 */
import * as React from 'react';

export type NumTree = number | readonly NumTree[] | { readonly [k: string]: NumTree };

export function lerpTree<T extends NumTree>(a: NumTree | undefined, b: T, t: number, from = 0): T {
  if (typeof b === 'number') {
    const start = typeof a === 'number' && Number.isFinite(a) ? a : Number.isFinite(b) ? from : b;
    if (!Number.isFinite(b)) return b;
    return (start + (b - start) * t) as T;
  }
  if (Array.isArray(b)) {
    const arr = Array.isArray(a) ? a : [];
    // fast path: a flat array of numbers (series values)
    if (typeof b[0] === 'number') {
      const out = new Array<number>(b.length);
      for (let i = 0; i < b.length; i++) {
        const v = b[i] as number;
        const s = arr[i];
        const start = typeof s === 'number' && Number.isFinite(s) ? s : from;
        out[i] = Number.isFinite(v) ? start + (v - start) * t : v;
      }
      return out as unknown as T;
    }
    return b.map((v, i) =>
      lerpTree(arr[i] as NumTree | undefined, v as NumTree, t, from),
    ) as unknown as T;
  }
  const obj = a && typeof a === 'object' && !Array.isArray(a) ? (a as Record<string, NumTree>) : {};
  const out: Record<string, NumTree> = {};
  for (const k of Object.keys(b))
    out[k] = lerpTree(obj[k], (b as Record<string, NumTree>)[k]!, t, from);
  return out as T;
}

/** True when two trees hold the same numbers (NaN equals NaN). */
export function sameTree(a: NumTree | undefined, b: NumTree): boolean {
  if (a === b) return true;
  if (typeof b === 'number') return typeof a === 'number' && (a === b || (a !== a && b !== b));
  if (Array.isArray(b)) {
    if (!Array.isArray(a) || a.length !== b.length) return false;
    for (let i = 0; i < b.length; i++)
      if (!sameTree(a[i] as NumTree, b[i] as NumTree)) return false;
    return true;
  }
  if (!a || typeof a !== 'object' || Array.isArray(a)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of kb)
    if (!sameTree((a as Record<string, NumTree>)[k], (b as Record<string, NumTree>)[k]!))
      return false;
  return true;
}

/** Ease in-out cubic. */
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Returns `target`, eased over `duration` ms from whatever was on screen when it changed.
 * One rAF loop per change, stopped at the end (idle when nothing changes). With `enabled`
 * false (reduced motion, `animate={false}`) the new value shows at once.
 */
export function useTween<T extends NumTree>(target: T, duration: number, enabled: boolean): T {
  const [shown, setShown] = React.useState<T>(target);
  const shownRef = React.useRef<T>(target);
  const first = React.useRef(true);

  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const from = shownRef.current;
    // a new object with the same numbers (inline props): nothing to animate
    if (sameTree(from, target)) return;
    if (!enabled || duration <= 0 || typeof requestAnimationFrame === 'undefined') {
      const id =
        typeof requestAnimationFrame === 'undefined'
          ? 0
          : requestAnimationFrame(() => {
              shownRef.current = target;
              setShown(target);
            });
      if (!id) {
        shownRef.current = target;
        queueMicrotask(() => setShown(target));
      }
      return () => {
        if (id) cancelAnimationFrame(id);
      };
    }
    let raf = 0;
    let t0 = -1;
    const tick = (now: number) => {
      if (t0 < 0) t0 = now;
      const p = Math.min(1, (now - t0) / duration);
      const v = p >= 1 ? target : lerpTree(from, target, easeInOut(p));
      shownRef.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, enabled]);

  return shown;
}
