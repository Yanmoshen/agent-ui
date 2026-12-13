/*
 * Shared pieces of the pointer-following hover effects (batch 7).
 *
 * `useFollow` drives the spring effects (Tilt3D, Magnetic, Spotlight, Magnifier) from the
 * batch 5 engine: the root registers with the shared pointer hub while it is on screen in
 * a visible tab, and its ticker runs on the shared frame loop only while the pointer is
 * near or a spring is settling. The hub caches the root's box (re-read after scroll and
 * resize, never per frame); the root's size is read on mount and resize. Under reduced
 * motion the ticker still runs once per change and the effect jumps to its end state.
 *
 * `useHoverIntent` drives the event-only effects (FlipCard, HoverReveal, CardStack,
 * HoverRipple): a hovering pointer coming in and going out (with the box-local point, for
 * direction), keyboard focus (`:focus-visible`) inside the root, and touch taps. Nothing
 * runs between events; the CSS transitions do the motion.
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
} from '../pointer/engine';

export type { LocalPoint } from '../pointer/engine';

/** Marks every batch 7 root (the perf script hovers these). */
export const FX_ROOT = 'aui-fx aui-fx-hp';

/** Rounds for style strings. */
export const r2 = (n: number) => Math.round(n * 100) / 100 + 0;
export const r3 = (n: number) => Math.round(n * 1000) / 1000 + 0;

/** True when focus arrived by keyboard (`:focus-visible`), tolerant of old engines. */
export function focusVisible(t: EventTarget | null) {
  const el = t as Element | null;
  if (!el?.matches) return false;
  try {
    return el.matches(':focus-visible');
  } catch {
    return true;
  }
}

/** A spring's tuning, shared by the spring effects' props. */
export interface SpringTuning {
  /** Spring stiffness (higher snaps faster). */
  stiffness: number;
  /** Spring damping (below 2√stiffness it overshoots a little before settling). */
  damping: number;
}

export interface FollowOptions {
  /** How far outside the root (px) the pointer still counts as near. Default 0. */
  margin?: number;
  /** The hovering pointer is near (root-local px) or gone (null). */
  move(p: LocalPoint | null): void;
  /** Keyboard focus arrived inside the root (the focused element) or left it (null). */
  focus?(target: Element | null): void;
  /** Read the geometry the ticker needs (mount, resize, font load; layout is clean). */
  measure?(root: HTMLElement, size: { w: number; h: number }): void;
  /** Advance by `dt` ms; return true while anything still moves. Reduced: jump to the end. */
  tick(dt: number, reduced: boolean): boolean;
}

export interface Follow {
  gate: MotionGate;
  /** The root's layout size (px), read on mount and resize. */
  size: React.RefObject<{ w: number; h: number }>;
  /** Run the ticker now (after a prop change, a tap or a key). */
  kick(): void;
  /** A client point in root-local px, from the cached box. */
  local(clientX: number, clientY: number): LocalPoint;
}

export function useFollow(
  rootRef: React.RefObject<HTMLElement | null>,
  opts: FollowOptions,
): Follow {
  const latest = React.useRef(opts);
  React.useLayoutEffect(() => {
    latest.current = opts;
  });
  const gate = useMotionGate(rootRef);
  const active = gate.inView && gate.pageVisible;
  const reduced = React.useRef(gate.reduced);
  React.useLayoutEffect(() => {
    reduced.current = gate.reduced;
  }, [gate.reduced]);
  const [ticker] = React.useState<Ticker>(
    () => (dt: number) => latest.current.tick(dt, reduced.current),
  );
  const fieldRef = React.useRef<Field | null>(null);
  const activeRef = React.useRef(active);
  React.useLayoutEffect(() => {
    activeRef.current = active;
  }, [active]);
  const size = React.useRef({ w: 0, h: 0 });
  const rect = React.useRef<DOMRect | null>(null);

  const kick = React.useCallback(() => {
    if (activeRef.current) wake(ticker);
  }, [ticker]);

  // geometry: on mount, on resize and when fonts load
  React.useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      size.current = { w: el.offsetWidth, h: el.offsetHeight };
      latest.current.measure?.(el, size.current);
      rect.current = null;
      if (fieldRef.current) fieldRef.current.rect = null;
      kick();
    };
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    } else measure();
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    fonts?.addEventListener?.('loadingdone', measure);
    return () => {
      ro?.disconnect();
      fonts?.removeEventListener?.('loadingdone', measure);
    };
  }, [rootRef, kick]);

  // the hub, while on screen in a visible tab
  const margin = Math.max(0, opts.margin ?? 0);
  React.useEffect(() => {
    const el = rootRef.current;
    if (!active || !el) return;
    const field: Field = {
      el,
      margin,
      rect: null,
      near: false,
      move(p) {
        latest.current.move(p);
        wake(ticker);
      },
    };
    fieldRef.current = field;
    // settle whatever was left moving when it went off screen
    wake(ticker);
    addField(field);
    return () => {
      removeField(field);
      fieldRef.current = null;
      latest.current.move(null);
      sleep(ticker);
    };
  }, [active, margin, rootRef, ticker]);

  // keyboard focus
  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const fin = (e: FocusEvent) => {
      if (!focusVisible(e.target)) return;
      latest.current.focus?.(e.target as Element);
      kick();
    };
    const fout = (e: FocusEvent) => {
      const next = e.relatedTarget as Node | null;
      if (next && el.contains(next)) return;
      latest.current.focus?.(null);
      kick();
    };
    el.addEventListener('focusin', fin);
    el.addEventListener('focusout', fout);
    return () => {
      el.removeEventListener('focusin', fin);
      el.removeEventListener('focusout', fout);
    };
  }, [rootRef, kick]);

  // reduced motion switched: show the matching look
  React.useEffect(() => {
    kick();
  }, [gate.reduced, kick]);

  const local = React.useCallback(
    (clientX: number, clientY: number): LocalPoint => {
      const f = fieldRef.current;
      let r = f?.rect ?? rect.current;
      if (!r) {
        r = rootRef.current?.getBoundingClientRect() ?? null;
        if (f) f.rect = r;
        else rect.current = r;
      }
      return r ? { x: clientX - r.left, y: clientY - r.top } : { x: 0, y: 0 };
    },
    [rootRef],
  );

  return { gate, size, kick, local };
}

/* ---------------- event-only effects ---------------- */

export type IntentSource = 'pointer' | 'focus' | 'tap';

export interface IntentHandlers {
  /** Turned on: a hovering pointer came in (at `p`, root-local px), focus or a tap. */
  enter(p: LocalPoint, source: IntentSource, size: { w: number; h: number }): void;
  /** Turned off: the pointer went out (at `p`), focus left, or a second / outside tap. */
  leave(p: LocalPoint | null, source: IntentSource, size: { w: number; h: number }): void;
}

export interface IntentOptions {
  /** A tap toggles the effect (FlipCard, CardStack, HoverReveal). Default true. */
  tapToggle?: boolean;
  /** Keyboard focus turns it on. Default true. */
  focus?: boolean;
  /** A hovering pointer turns it on. Default true. */
  hover?: boolean;
}

/**
 * Hover, keyboard focus and taps as on / off events with the root-local point. The root's
 * box is read once when the pointer comes in (layout is clean in an event) and reused for
 * the way out. A tap toggles; a tap outside closes, so nothing stays stuck on touch.
 */
export function useHoverIntent(
  rootRef: React.RefObject<HTMLElement | null>,
  handlers: IntentHandlers,
  options: IntentOptions = {},
) {
  const latest = React.useRef(handlers);
  React.useLayoutEffect(() => {
    latest.current = handlers;
  });
  const { tapToggle = true, focus = true, hover = true } = options;
  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let rect: DOMRect | null = null;
    let hovered = false;
    let focused = false;
    let tapped = false;
    let downAt: { x: number; y: number; id: number } | null = null;
    const on = () => hovered || focused || tapped;
    const size = () => ({ w: el.offsetWidth, h: el.offsetHeight });
    const pt = (e: { clientX: number; clientY: number }) => {
      if (!rect) rect = el.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const centre = () => {
      const s = size();
      return { x: s.w / 2, y: s.h / 2 };
    };
    const change = (apply: () => void, p: LocalPoint | null, source: IntentSource) => {
      const was = on();
      apply();
      const now = on();
      if (now && !was) latest.current.enter(p ?? centre(), source, size());
      else if (!now && was) latest.current.leave(p, source, size());
    };
    const touchy = (e: PointerEvent) => e.pointerType === 'touch' || e.pointerType === 'pen';

    const over = (e: PointerEvent) => {
      if (!hover || touchy(e)) return;
      rect = el.getBoundingClientRect();
      change(() => (hovered = true), pt(e), 'pointer');
    };
    const out = (e: PointerEvent) => {
      if (!hover || touchy(e)) return;
      change(() => (hovered = false), pt(e), 'pointer');
    };
    const down = (e: PointerEvent) => {
      if (!touchy(e)) return;
      downAt = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };
    const up = (e: PointerEvent) => {
      if (!touchy(e) || !downAt || downAt.id !== e.pointerId) return;
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      downAt = null;
      if (moved > 10 || !tapToggle) return;
      rect = el.getBoundingClientRect();
      const p = pt(e);
      change(() => (tapped = !tapped), p, 'tap');
      if (tapped) listenOutside(true);
    };
    const cancel = () => {
      downAt = null;
    };
    // a tap anywhere else closes a tapped-open effect
    const outside = (e: PointerEvent) => {
      if (el.contains(e.target as Node)) return;
      listenOutside(false);
      change(() => (tapped = false), null, 'tap');
    };
    let listening = false;
    const listenOutside = (v: boolean) => {
      if (v === listening) return;
      listening = v;
      const m = v ? 'addEventListener' : 'removeEventListener';
      document[m]('pointerdown', outside as EventListener, true);
    };
    const fin = (e: FocusEvent) => {
      if (!focus || !focusVisible(e.target)) return;
      change(() => (focused = true), null, 'focus');
    };
    const fout = (e: FocusEvent) => {
      const next = e.relatedTarget as Node | null;
      if (next && el.contains(next)) return;
      change(() => (focused = false), null, 'focus');
    };
    el.addEventListener('pointerenter', over);
    el.addEventListener('pointerleave', out);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('focusin', fin);
    el.addEventListener('focusout', fout);
    const onScroll = () => {
      rect = null;
    };
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      el.removeEventListener('pointerenter', over);
      el.removeEventListener('pointerleave', out);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel);
      el.removeEventListener('focusin', fin);
      el.removeEventListener('focusout', fout);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
      listenOutside(false);
    };
  }, [rootRef, tapToggle, focus, hover]);
}

/** Reads the user's reduced-motion setting at call time. */
export const reducedNow = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
