import * as React from 'react';
import { formatNumber } from './format';
import type { XValue } from './scales';
import { seriesColor } from './theme';
import type { Datum, SeriesSpec, ValueFormat } from './types';

export interface PreparedSeries {
  key: string;
  name: string;
  color: string;
  index: number;
}

export interface Prepared {
  xs: XValue[];
  series: PreparedSeries[];
  /** [series][row], NaN where a row has no number. */
  values: number[][];
}

export const toNumber = (v: unknown) =>
  typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;

/**
 * The props to render from. Preparing thousands of values takes tens of ms on a slow machine:
 * with `heavy`, new props are rendered at low priority, in slices, so a click or key press in
 * between is answered at once. All props wait together, so rows and field names never mix.
 * Charts of ordinary size (`heavy` false) render at once, with no second pass.
 */
export function useLateProps<P extends object>(latest: P, heavy: boolean): P {
  return React.useDeferredValue(heavy ? latest : null) ?? latest;
}

/** Reads the x values and each series' numbers out of the rows. */
export function prepare(
  data: readonly Datum[],
  x: string,
  series: readonly SeriesSpec[],
): Prepared {
  const xs = data.map((d, i) => {
    const v = d[x];
    return v instanceof Date || typeof v === 'number' || typeof v === 'string' ? v : String(i);
  });
  return {
    xs,
    series: series.map((s, i) => ({
      key: s.key,
      name: s.name ?? s.key,
      color: s.color ?? seriesColor(i),
      index: i,
    })),
    values: series.map((s) => data.map((d) => toNumber(d[s.key]))),
  };
}

export function makeFormat(f: ValueFormat | undefined): (v: number) => string {
  if (typeof f === 'function') return f;
  return (v) => formatNumber(v, f);
}

/** True when there is no finite number to draw. */
export function isEmpty(values: readonly (readonly number[])[]) {
  return !values.some((r) => r.some(Number.isFinite));
}

/** A one-paragraph summary for `aria-label`: series, range and each series' high and low. */
export function summarize(
  kind: string,
  title: string | undefined,
  labels: readonly string[] | ((index: number) => string),
  series: readonly PreparedSeries[],
  values: readonly (readonly number[])[],
  format: (v: number) => string,
): string {
  const at = typeof labels === 'function' ? labels : (i: number) => labels[i] ?? '';
  const n = typeof labels === 'function' ? (values[0]?.length ?? 0) : labels.length;
  const head = `${title ? `${title}，` : ''}${kind}，${series.map((s) => s.name).join('、')}，共 ${n} 项${n > 1 ? `（${at(0)} 至 ${at(n - 1)}）` : ''}。`;
  const parts = series.slice(0, 6).map((s, k) => {
    const row = values[k] ?? [];
    let hi = -1;
    let lo = -1;
    row.forEach((v, i) => {
      if (!Number.isFinite(v)) return;
      if (hi < 0 || v > row[hi]!) hi = i;
      if (lo < 0 || v < row[lo]!) lo = i;
    });
    if (hi < 0) return `${s.name}无数据`;
    return `${s.name}最高 ${format(row[hi]!)}（${at(hi)}），最低 ${format(row[lo]!)}（${at(lo)}）`;
  });
  return head + parts.join('；') + '。';
}

/**
 * `value`, or the previous one while `equal` says they match: keeps memos keyed on an
 * inline prop (a new `series` array every render) from recomputing.
 */
export function useStable<T>(value: T, equal: (a: T, b: T) => boolean): T {
  const [kept, setKept] = React.useState(value);
  const same = kept === value || equal(kept, value);
  if (!same) setKept(value);
  return same ? kept : value;
}

export const sameSeries = (a: readonly object[], b: readonly object[]) =>
  a.length === b.length &&
  a.every((s, i) => {
    const t = b[i] as Record<string, unknown>;
    const r = s as Record<string, unknown>;
    const keys = new Set([...Object.keys(r), ...Object.keys(t)]);
    for (const k of keys) if (r[k] !== t[k]) return false;
    return true;
  });

/** Same x values (dates compared by time). */
export const sameXs = (a: readonly unknown[], b: readonly unknown[]) => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const p = a[i];
    const q = b[i];
    if (p === q) continue;
    if (p instanceof Date && q instanceof Date && p.getTime() === q.getTime()) continue;
    return false;
  }
  return true;
};

/** Series hidden through the legend. The last visible one cannot be hidden. */
export function useHiddenSeries(keys: readonly string[]) {
  const [hidden, setHidden] = React.useState<ReadonlySet<string>>(() => new Set());
  const toggle = React.useCallback(
    (key: string) =>
      setHidden((h) => {
        const next = new Set(h);
        if (next.has(key)) next.delete(key);
        else if (keys.filter((k) => !next.has(k)).length > 1) next.add(key);
        return next;
      }),
    [keys],
  );
  return [hidden, toggle] as const;
}
