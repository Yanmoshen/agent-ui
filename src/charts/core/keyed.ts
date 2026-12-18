/*
 * A tween for marks that come and go: items are matched by id, so one that stays moves from
 * where it is to where it goes, a new one starts where `enter` puts it and fades in, and one
 * that leaves travels to where `exit` sends it while it fades out (a treemap's drill-down).
 */
import * as React from 'react';
import { easeInOut } from './tween';

export interface KeyedItem<M> {
  id: string;
  v: readonly number[];
  meta: M;
}
export interface KeyedShown<M> extends KeyedItem<M> {
  /** 0 (gone) to 1 (here). */
  a: number;
}

export interface KeyedMotion {
  /** Where a new item starts, given where it ends. Default: in place. */
  enter?: (v: readonly number[]) => readonly number[];
  /** Where a leaving item goes, given where it is. Default: in place. */
  exit?: (v: readonly number[]) => readonly number[];
}

/** The picture at `t` (0–1) between what was shown and the new items. Leaving ones come first. */
export function mixKeyed<M>(
  from: readonly KeyedShown<M>[],
  to: readonly KeyedItem<M>[],
  t: number,
  { enter, exit }: KeyedMotion = {},
): KeyedShown<M>[] {
  if (t >= 1) return to.map((it) => ({ ...it, a: 1 }));
  const was = new Map(from.map((s) => [s.id, s]));
  const stays = new Set(to.map((it) => it.id));
  const mix = (a: readonly number[], b: readonly number[]) =>
    b.map((v, k) => (a[k] ?? v) + (v - (a[k] ?? v)) * t);
  const out: KeyedShown<M>[] = [];
  for (const s of from)
    if (!stays.has(s.id)) out.push({ ...s, v: mix(s.v, exit?.(s.v) ?? s.v), a: s.a * (1 - t) });
  for (const it of to) {
    const s = was.get(it.id);
    out.push(
      s
        ? { ...it, v: mix(s.v, it.v), a: s.a + (1 - s.a) * t }
        : { ...it, v: mix(enter?.(it.v) ?? it.v, it.v), a: t },
    );
  }
  return out;
}

const same = <M>(a: readonly KeyedShown<M>[], b: readonly KeyedItem<M>[]) =>
  a.length === b.length &&
  a.every((s, i) => {
    const t = b[i]!;
    return s.id === t.id && s.a === 1 && s.v.every((v, k) => v === t.v[k]);
  });

/** `items` eased over `duration` from what is on screen; one rAF loop per change. */
export function useKeyedTween<M>(
  items: readonly KeyedItem<M>[],
  duration: number,
  enabled: boolean,
  /** Read once, when the items change. */
  motion?: React.RefObject<KeyedMotion | null>,
): readonly KeyedShown<M>[] {
  const [shown, setShown] = React.useState(() => mixKeyed([], items, 1));
  const now = React.useRef(shown);
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const from = now.current;
    const how = motion?.current ?? {};
    const put = (s: KeyedShown<M>[]) => {
      now.current = s;
      setShown(s);
    };
    const jump = !enabled || duration <= 0 || same(from, items);
    let t0 = -1;
    const tick = (time: number) => {
      if (t0 < 0) t0 = time;
      const p = jump ? 1 : Math.min(1, (time - t0) / duration);
      put(mixKeyed(from, items, p >= 1 ? 1 : easeInOut(p), how));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    let raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [items, duration, enabled, motion]);
  return shown;
}
