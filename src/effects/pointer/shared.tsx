/*
 * Shared pieces of the pointer effects.
 *
 * `usePointerField` wires an effect to the engine: it registers the root with the pointer
 * hub while the effect is on screen, in a visible tab, without reduced motion and on a
 * device that can hover; it re-measures the effect's geometry on mount, resize and font
 * load (never per frame); and it runs the effect's ticker on the shared loop whenever the
 * pointer moves near or leaves. Off screen the ticker sleeps where it is and settles when
 * the effect comes back.
 */
import * as React from 'react';
import { useMotionGate, type MotionGate } from '../use-motion-gate';
import {
  addField,
  removeField,
  sleep,
  wake,
  type Field,
  type LocalPoint,
  type Ticker,
} from './engine';

export type { FalloffCurve, LocalPoint } from './engine';

const HOVER = '(any-hover: hover)';

/** True on devices with a pointer that can hover (false on touch-only devices). */
export function useHoverCapable() {
  return React.useSyncExternalStore(
    (cb) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
      const mql = window.matchMedia(HOVER);
      mql.addEventListener?.('change', cb);
      return () => mql.removeEventListener?.('change', cb);
    },
    () =>
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      window.matchMedia(HOVER).matches,
    () => true,
  );
}

export interface PointerFieldOptions {
  /** Listen at all. */
  enabled?: boolean;
  /** How far outside the root (px) the pointer still counts as near. */
  margin: number;
  /** Also listen on touch-only devices (for a tap response). */
  touch?: boolean;
  /** Changes when the measured geometry changes (the text, the split unit). */
  layoutKey?: string;
  /** The pointer is near (root-local px) or left (null). */
  move(p: LocalPoint | null): void;
  /** A press inside the root. */
  down?(p: LocalPoint): void;
  /** Read the geometry the ticker needs (on mount, resize, font load). */
  measure(): void;
  /** Show the rest look at once (reduced motion, no hover). */
  reset(): void;
  /** Advance by `dt` ms; return true while anything still moves. */
  tick: Ticker;
}

export interface PointerField {
  gate: MotionGate;
  /** The device can hover. */
  hover: boolean;
  /** Pointer events reach the effect right now. */
  live: boolean;
  /** Run the ticker (after a prop change, say). */
  kick(): void;
}

export function usePointerField(
  rootRef: React.RefObject<HTMLElement | null>,
  opts: PointerFieldOptions,
): PointerField {
  const latest = React.useRef(opts);
  React.useLayoutEffect(() => {
    latest.current = opts;
  });
  const enabled = opts.enabled !== false;
  const gate = useMotionGate(rootRef, enabled);
  const hover = useHoverCapable();
  const live = gate.running && (hover || !!opts.touch);
  const [ticker] = React.useState<Ticker>(
    () => (dt: number, now: number) => latest.current.tick(dt, now),
  );
  const fieldRef = React.useRef<Field | null>(null);

  // geometry: on mount, on resize and when fonts load (layout is clean in each)
  React.useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      latest.current.measure();
      if (fieldRef.current) fieldRef.current.rect = null;
    };
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      // fires once on observe, after layout: the first measure
      ro = new ResizeObserver(measure);
      ro.observe(el);
    } else measure();
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    fonts?.addEventListener?.('loadingdone', measure);
    return () => {
      ro?.disconnect();
      fonts?.removeEventListener?.('loadingdone', measure);
    };
  }, [rootRef, opts.layoutKey]);

  // the hub: only while live
  React.useEffect(() => {
    const el = rootRef.current;
    if (!live || !el) return;
    const field: Field = {
      el,
      margin: opts.margin,
      rect: null,
      near: false,
      move(p) {
        latest.current.move(p);
        wake(ticker);
      },
      down(p) {
        if (!latest.current.down) return;
        latest.current.down(p);
        wake(ticker);
      },
    };
    fieldRef.current = field;
    // settle anything left moving when it went off screen
    wake(ticker);
    addField(field);
    return () => {
      removeField(field);
      fieldRef.current = null;
      latest.current.move(null);
      sleep(ticker);
    };
  }, [live, opts.margin, rootRef, ticker]);

  // reduced motion or no hover: the rest look, at once
  React.useLayoutEffect(() => {
    if (gate.reduced || (!hover && !opts.touch)) {
      sleep(ticker);
      latest.current.reset();
    }
  }, [gate.reduced, hover, opts.touch, ticker]);

  const kick = React.useCallback(() => {
    if (fieldRef.current) wake(ticker);
  }, [ticker]);

  return { gate, hover, live, kick };
}

/** Offset of `el` from `root`'s border box (layout position: transforms ignored). */
export function offsetIn(el: HTMLElement, root: HTMLElement) {
  let x = 0,
    y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    const p = n.offsetParent as HTMLElement | null;
    if (p === null) break;
    n = p;
  }
  return { x, y };
}

/** One measured unit: layout box relative to the root, in px. */
export interface UnitBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Layout boxes of `units` relative to `root` (the root should be positioned). */
export function measureUnits(units: readonly HTMLElement[], root: HTMLElement): UnitBox[] {
  return units.map((u) => {
    const o = offsetIn(u, root);
    return { x: o.x, y: o.y, w: u.offsetWidth, h: u.offsetHeight };
  });
}

/** Rounds to 2 decimals for style strings (fewer distinct values, shorter strings). */
export const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * The highest opacity the scripts write. An element whose opacity crosses 1 gains or loses
 * its stacking context, and Chrome lays an absolutely positioned one out again each time
 * (ProximityScale's highlight copies did, about once per character per pass); staying
 * just under 1 keeps every change paint- or compositor-only.
 */
export const OPAQUE = 0.99;
