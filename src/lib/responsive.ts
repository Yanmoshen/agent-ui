import * as React from 'react';

/*
 * Responsive values for the layout components. Breakpoints are *container* widths (container
 * queries), mobile first: `base` applies from 0, `sm` from `breakpoints.sm` up, and so on.
 *
 * The default breakpoints live in the stylesheet as `@container` rules. Custom breakpoints
 * cannot be CSS variables inside `@container (…)`, so a component given its own renders a
 * small scoped `<style>` with the same rules at its widths (see `containerRules`).
 */

export type BreakpointKey = 'base' | 'sm' | 'md' | 'lg';
export const breakpointKeys: readonly BreakpointKey[] = ['base', 'sm', 'md', 'lg'];

/** Minimum container widths (px) where `sm`, `md` and `lg` start. */
export interface Breakpoints {
  sm: number;
  md: number;
  lg: number;
}

/** Defaults: the Container sizes (480 / 640 / 860). */
export const defaultBreakpoints: Breakpoints = { sm: 480, md: 640, lg: 860 };

/** A value, or one per breakpoint (mobile first; missing keys inherit the one below). */
export type Responsive<T> = T | Partial<Record<BreakpointKey, T>>;

const isPerBreakpoint = <T>(v: Responsive<T>): v is Partial<Record<BreakpointKey, T>> =>
  typeof v === 'object' &&
  v !== null &&
  !Array.isArray(v) &&
  Object.keys(v).some((k) => (breakpointKeys as readonly string[]).includes(k));

/** Every breakpoint's value, filled mobile first. */
export function resolveResponsive<T>(
  value: Responsive<T> | undefined,
  fallback: T,
): Record<BreakpointKey, T> {
  if (value === undefined) return { base: fallback, sm: fallback, md: fallback, lg: fallback };
  if (!isPerBreakpoint(value)) {
    const v = value as T;
    return { base: v, sm: v, md: v, lg: v };
  }
  const out = {} as Record<BreakpointKey, T>;
  let last = fallback;
  for (const k of breakpointKeys) {
    if (value[k] !== undefined) last = value[k] as T;
    out[k] = last;
  }
  return out;
}

/** CSS variables `--{name}-base` … `--{name}-lg` for a responsive value. */
export function responsiveVars<T>(
  name: string,
  value: Responsive<T> | undefined,
  fallback: T,
  toCss: (v: T) => string = String,
): Record<string, string> {
  const r = resolveResponsive(value, fallback);
  const out: Record<string, string> = {};
  for (const k of breakpointKeys) out[`--${name}-${k}`] = toCss(r[k]);
  return out;
}

/** Which breakpoint a container of `width` px is in. */
export function breakpointFor(width: number, bps: Breakpoints = defaultBreakpoints): BreakpointKey {
  if (width >= bps.lg) return 'lg';
  if (width >= bps.md) return 'md';
  if (width >= bps.sm) return 'sm';
  return 'base';
}

export function mergeBreakpoints(bps?: Partial<Breakpoints>): Breakpoints {
  return { ...defaultBreakpoints, ...bps };
}

export function sameBreakpoints(a: Breakpoints, b: Breakpoints) {
  return a.sm === b.sm && a.md === b.md && a.lg === b.lg;
}

/** `16` → `16px`; strings pass through. */
export const px = (v: number | string) => (typeof v === 'number' ? `${v}px` : v);

/**
 * Scoped container-query rules for custom breakpoints: for each target selector, every
 * variable `--x` picks `--x-{bp}` of the active breakpoint. `scope` is a class unique to the
 * instance; the rules out-rank the stylesheet's default ones by specificity.
 */
export function containerRules(
  scope: string,
  container: string,
  bps: Breakpoints,
  targets: { selector: string; vars: string[] }[],
): string {
  const block = (k: BreakpointKey) =>
    targets
      .map(
        (t) => `.${scope}${t.selector}{${t.vars.map((v) => `--${v}:var(--${v}-${k});`).join('')}}`,
      )
      .join('');
  return [
    block('base'),
    `@container ${container} (min-width:${bps.sm}px){${block('sm')}}`,
    `@container ${container} (min-width:${bps.md}px){${block('md')}}`,
    `@container ${container} (min-width:${bps.lg}px){${block('lg')}}`,
  ].join('');
}

/** A CSS-safe class for this instance. */
export function useScopeClass(prefix: string) {
  const id = React.useId();
  return `${prefix}-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}
