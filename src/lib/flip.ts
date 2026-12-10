import * as React from 'react';
import { prefersReducedMotion } from './compose-refs';

/*
 * FLIP ("first, last, invert, play"): when a layout prop changes, elements glide from where
 * they were to where they are now instead of jumping. Positions are read only when asked
 * (a prop change, a resize), the motion is a Web Animation on `transform` only, and nothing
 * runs while idle. Skipped under prefers-reduced-motion.
 */

export const FLIP_DURATION = 460;
export const FLIP_EASING = 'cubic-bezier(.2,.8,.2,1)';

/** A box in px, relative to some origin (usually the container). */
export interface LayoutBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AnimateLayoutOptions {
  /** In ms. Defaults to 460. */
  duration?: number;
  /** Defaults to the smooth curve `cubic-bezier(.2,.8,.2,1)`. */
  easing?: string;
  /** Also scale between the old and the new size (not only move). Defaults to true. */
  scale?: boolean;
}

const FLIP_ID = 'aui-flip';

/** The translate/scale a running FLIP animation currently applies (identity when none). */
function currentTransform(el: Element) {
  const running = el.getAnimations?.().some((a) => a.id === FLIP_ID && a.playState === 'running');
  if (!running) return { a: 1, d: 1, e: 0, f: 0 };
  const t = getComputedStyle(el).transform;
  if (!t || t === 'none') return { a: 1, d: 1, e: 0, f: 0 };
  const m = new DOMMatrixReadOnly(t);
  return { a: m.a || 1, d: m.d || 1, e: m.e, f: m.f };
}

/**
 * Where `el` sits in the layout (its box without our in-flight FLIP transform), relative to
 * `origin`'s top-left corner.
 */
export function readLayout(el: Element, origin?: Element | null): LayoutBox {
  const r = el.getBoundingClientRect();
  const o = origin ? origin.getBoundingClientRect() : { left: 0, top: 0 };
  const t = currentTransform(el);
  return {
    x: r.left - t.e - o.left,
    y: r.top - t.f - o.top,
    w: r.width / t.a,
    h: r.height / t.d,
  };
}

/** Where `el` is on screen right now (including an in-flight FLIP), relative to `origin`. */
function readVisual(el: Element, prev: LayoutBox): LayoutBox {
  const t = currentTransform(el);
  return { x: prev.x + t.e, y: prev.y + t.f, w: prev.w * t.a, h: prev.h * t.d };
}

/**
 * Plays one FLIP: `el` is already at `last`; it starts drawn at `first` and glides home.
 * Returns the animation, or null when there is nothing to do (or motion is reduced).
 */
export function animateLayout(
  el: Element,
  first: LayoutBox,
  last: LayoutBox,
  { duration = FLIP_DURATION, easing = FLIP_EASING, scale = true }: AnimateLayoutOptions = {},
): Animation | null {
  if (prefersReducedMotion() || typeof el.animate !== 'function') return null;
  if (!last.w || !last.h) return null;
  const dx = first.x - last.x;
  const dy = first.y - last.y;
  const sx = scale ? first.w / last.w : 1;
  const sy = scale ? first.h / last.h : 1;
  if (
    Math.abs(dx) < 0.5 &&
    Math.abs(dy) < 0.5 &&
    Math.abs(sx - 1) < 0.01 &&
    Math.abs(sy - 1) < 0.01
  )
    return null;
  const anim = el.animate(
    [
      { transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
      { transformOrigin: '0 0', transform: 'none' },
    ],
    { duration, easing },
  );
  anim.id = FLIP_ID;
  return anim;
}

function cancelFlip(el: Element) {
  el.getAnimations?.().forEach((a) => {
    if (a.id === FLIP_ID) a.cancel();
  });
}

export interface FlipController {
  /** Remember where every item is now. */
  capture: () => void;
  /** The layout has just changed: glide every item from its remembered box to its new one. */
  play: () => void;
}

type Boxes = WeakMap<Element, LayoutBox>;

function captureBoxes(c: HTMLElement, items: Element[]): Boxes {
  const next: Boxes = new WeakMap();
  for (const el of items) next.set(el, readLayout(el, c));
  return next;
}

function playBoxes(
  c: HTMLElement,
  items: Element[],
  boxes: Boxes,
  opts: AnimateLayoutOptions & { enabled?: boolean },
): Boxes {
  if (opts.enabled === false || prefersReducedMotion()) return captureBoxes(c, items);
  // where each item is drawn now (old layout + any running FLIP), before cancelling
  const firsts = items.map((el) => {
    const prev = boxes.get(el);
    return prev ? readVisual(el, prev) : null;
  });
  items.forEach(cancelFlip);
  const next: Boxes = new WeakMap();
  items.forEach((el, i) => {
    const last = readLayout(el, c);
    next.set(el, last);
    const first = firsts[i];
    if (first) animateLayout(el, first, last, opts);
  });
  return next;
}

const childrenOf = (c: HTMLElement) => Array.from(c.children);

/**
 * A FLIP controller for the items of a container (its element children by default). Boxes
 * are kept relative to the container, so scrolling in between does not matter, and an
 * animation that is still running is continued from where it is drawn.
 */
export function createFlip(
  getContainer: () => HTMLElement | null,
  getItems: (container: HTMLElement) => Element[] = childrenOf,
  options: () => AnimateLayoutOptions & { enabled?: boolean } = () => ({}),
): FlipController {
  let boxes: Boxes = new WeakMap();
  return {
    capture: () => {
      const c = getContainer();
      if (c) boxes = captureBoxes(c, getItems(c));
    },
    play: () => {
      const c = getContainer();
      if (c) boxes = playBoxes(c, getItems(c), boxes, options());
    },
  };
}

export interface UseFlipOptions extends AnimateLayoutOptions {
  /** `false` turns the motion off (positions still update at once). Defaults to true. */
  enabled?: boolean;
  /** Which elements move. Defaults to the container's element children. */
  getItems?: (container: HTMLElement) => Element[];
  /**
   * Re-read the boxes when the container resizes (ResizeObserver). Defaults to true; turn it
   * off when you watch the size yourself and call `play()` / `capture()`.
   */
  observeResize?: boolean;
}

/**
 * Glides the children of `ref` to their new places whenever one of `deps` changes. Between
 * changes it re-reads the boxes after each render and each resize of the container, so the
 * next animation starts from the right place.
 *
 * Returns the controller, for layouts that change without a prop change (e.g. a container
 * query switching columns: call `play()` from your ResizeObserver).
 */
export function useFlip(
  ref: React.RefObject<HTMLElement | null>,
  deps: React.DependencyList,
  { enabled = true, getItems, observeResize = true, ...anim }: UseFlipOptions = {},
): FlipController {
  const opts = React.useRef({ enabled, ...anim });
  const itemsRef = React.useRef(getItems);
  const boxes = React.useRef<Boxes>(new WeakMap());
  React.useLayoutEffect(() => {
    opts.current = { enabled, ...anim };
    itemsRef.current = getItems;
  });
  const items = React.useCallback(
    (c: HTMLElement) => (itemsRef.current ? itemsRef.current(c) : childrenOf(c)),
    [],
  );
  const capture = React.useCallback(() => {
    const c = ref.current;
    if (c) boxes.current = captureBoxes(c, items(c));
  }, [ref, items]);
  const play = React.useCallback(() => {
    const c = ref.current;
    if (c) boxes.current = playBoxes(c, items(c), boxes.current, opts.current);
  }, [ref, items]);
  const flip = React.useMemo(() => ({ capture, play }), [capture, play]);
  const prevDeps = React.useRef<React.DependencyList | null>(null);
  // after every render: play if a dep changed, otherwise just refresh the remembered boxes
  React.useLayoutEffect(() => {
    const before = prevDeps.current;
    prevDeps.current = deps;
    const changed =
      before !== null &&
      (before.length !== deps.length || deps.some((d, i) => !Object.is(d, before[i])));
    if (changed) flip.play();
    else flip.capture();
  });
  React.useEffect(() => {
    const el = ref.current;
    if (!observeResize || !el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => flip.capture());
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, flip, observeResize]);
  return flip;
}
