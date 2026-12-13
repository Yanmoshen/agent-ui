/*
 * SVG building helpers for the story effects (the approved sample's `el` and `grad`), plus
 * per-instance ids: every gradient, filter, mask and clip id gets the instance's prefix,
 * so two effects on one page never share or overwrite each other's defs.
 */
import * as React from 'react';

export const NS = 'http://www.w3.org/2000/svg';
export const FONT = 'Inter, "PingFang SC", "Microsoft YaHei", sans-serif';
export const KAI = '"STKaiti","KaiTi","Kaiti SC","BiauKai",serif';

export type Attrs = Record<string, string | number>;

/** Creates an SVG element with attributes, appended to `p` when given. */
export function el<K extends keyof SVGElementTagNameMap>(
  n: K,
  a: Attrs = {},
  p?: Element | null,
): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, n);
  for (const k in a) e.setAttribute(k, String(a[k]));
  if (p) p.appendChild(e);
  return e;
}

/** A gradient with stops `[offset, color, opacity?]`. */
export function grad(
  defs: Element,
  id: string,
  attrs: Attrs,
  stops: readonly (readonly [number, string, number?])[],
  type: 'linearGradient' | 'radialGradient' = 'linearGradient',
) {
  const g = el(type, { id, ...attrs }, defs);
  for (const [o, c, op] of stops)
    el('stop', { offset: o, 'stop-color': c, ...(op != null ? { 'stop-opacity': op } : {}) }, g);
  return g;
}

/** Removes every child of `n`. */
export const clear = (n: Element) => {
  while (n.firstChild) n.removeChild(n.firstChild);
};

/** An id maker unique to this component instance: `u('liq')` → `aui-r1-liq`. */
export function useIds() {
  const raw = React.useId();
  return React.useMemo(() => {
    const p = 'aui' + raw.replace(/[^a-zA-Z0-9_-]/g, '');
    return (s: string) => `${p}-${s}`;
  }, [raw]);
}
export type Ids = (s: string) => string;

/** Waits for web fonts when the page has them (text is measured from the real glyphs). */
export const fontsReady = (): Promise<unknown> =>
  typeof document !== 'undefined' && document.fonts?.ready
    ? document.fonts.ready
    : Promise.resolve();

/*
 * Scene builds take turns: each runs in a task of its own, so a page with several story
 * effects (or one replay button driving several) never builds them all in one long task.
 */
const builds: (() => void)[] = [];
let buildTimer: ReturnType<typeof setTimeout> | undefined;
function nextBuild() {
  buildTimer = undefined;
  const run = builds.shift();
  if (builds.length) buildTimer = setTimeout(nextBuild, 0);
  run?.();
}
/** Run `build` in its own task, after builds already queued. Returns a cancel function. */
export function queueBuild(build: () => void): () => void {
  const job = () => build();
  builds.push(job);
  if (buildTimer === undefined) buildTimer = setTimeout(nextBuild, 0);
  return () => {
    const i = builds.indexOf(job);
    if (i >= 0) builds.splice(i, 1);
  };
}

/*
 * setAttribute that skips a write whose value has not changed: a scene redraws every frame,
 * and many of its attributes (a settled foam bubble, a bottle that has left) keep their
 * value, so the unchanged writes would only cost style and paint invalidation.
 */
const lastAttrs = new WeakMap<Element, Record<string, string>>();
export function setAttr(e: Element, name: string, value: string) {
  let m = lastAttrs.get(e);
  if (!m) lastAttrs.set(e, (m = {}));
  if (m[name] === value) return;
  m[name] = value;
  e.setAttribute(name, value);
}
