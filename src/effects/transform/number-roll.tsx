import * as React from 'react';
import { useMotionGate } from '../use-motion-gate';
import { canAnimate, curveNodes, fromNodes, mod, type MotionEasing } from './motion';
import {
  TfRoot,
  allFinished,
  clampNum,
  em,
  useLatest,
  useReplay,
  useRootRef,
  vars,
  type TransformBaseProps,
} from './shared';

/** How a reel turns: the short way, always up, always down, or with the value (`trend`). */
export type RollDirection = 'shortest' | 'up' | 'down' | 'trend';
/** How unused leading digit slots look: hidden, faint zeros, or plain zeros. */
export type RollLeading = 'blank' | 'dim' | 'zero';

export interface NumberRollFormat {
  /** BCP 47 locale for separators and digits. Default the browser's. */
  locale?: string;
  /** `Intl.NumberFormat` options (decimals, currency, percent, grouping…). */
  format?: Intl.NumberFormatOptions;
  /**
   * Integer digit slots kept at all times, so the width never jumps (leading slots follow
   * `leading`). 0: as many as the value needs. Default 0.
   */
  digits?: number;
}

export interface NumberRollProps extends TransformBaseProps, NumberRollFormat {
  /** The number shown; a new value rolls the reels to it. */
  value: number;
  /** Where the first roll and every replay start from. Default 0. */
  from?: number;
  /** Text before the number (not rolled), e.g. `¥`. */
  prefix?: string;
  /** Text after the number (not rolled), e.g. ` 人`. */
  suffix?: string;
  /** Leading digit slots (see `digits`). Default `blank`. */
  leading?: RollLeading;
  /** ms one reel takes. Default 1400. */
  duration?: number;
  /** ms between one reel starting and the next, right to left. Default 70. */
  stagger?: number;
  /** Which way the reels turn. Default `trend` (up when the value grows). */
  direction?: RollDirection;
  /** Extra full turns for every reel that moves. Default 0. */
  turns?: number;
  /** Curve of each roll. `spring` passes the digit and settles back. Default `spring`. */
  easing?: MotionEasing;
  /** With `spring`: how far past its digit a reel swings, in digit heights. Default 0.22. */
  overshoot?: number;
  /** 0–1: strength of the trailing copy that reads as motion blur while fast. Default 0.55. */
  blur?: number;
  /** ms the trailing copy lags behind the reel. Default 26. */
  trail?: number;
  /** 0–1: brightness of the flash as a reel lands. 0 turns it off. Default 0.85. */
  glint?: number;
  /** ms of the landing flash. Default 520. */
  glintDuration?: number;
  /** Height of one reel line, em. Default 1.18. */
  lineHeight?: number;
  /** 0–0.45: part of the reel window faded at its top and bottom edges. Default 0.16. */
  fade?: number;
  /** Roll from `from` on mount. Off: start on `value`. Default true. */
  animateOnMount?: boolean;
  /** Digit fill (colour or gradient). Default the theme's foil. */
  color?: string;
  /** Called when a roll has settled. */
  onComplete?: () => void;
}

export type NumberCell =
  | { kind: 'digit'; key: string; digit: number; lead: boolean }
  | { kind: 'sym'; key: string; text: string; lead: boolean };

/** Number formats are slow to make: one per locale and options, kept. */
const formats = new Map<string, Intl.NumberFormat>();
function formatter(locale: string | undefined, format: Intl.NumberFormatOptions | undefined) {
  const key = `${locale ?? ''}|${JSON.stringify(format ?? {})}`;
  let out = formats.get(key);
  if (!out) {
    try {
      out = new Intl.NumberFormat(locale, format);
    } catch {
      out = new Intl.NumberFormat(undefined, format);
    }
    if (formats.size > 64) formats.clear();
    formats.set(key, out);
  }
  return out;
}

/** The ten digit glyphs of the locale's numbering system (`0`–`9`, `٠`–`٩`…). */
export function digitGlyphs(locale?: string, format?: Intl.NumberFormatOptions): string[] {
  const ns = formatter(locale, format).resolvedOptions().numberingSystem;
  const one = formatter(locale, { numberingSystem: ns, useGrouping: false });
  return Array.from({ length: 10 }, (_, d) => one.format(d));
}

const intDigits = (parts: Intl.NumberFormatPart[]) =>
  parts.reduce((n, p) => n + (p.type === 'integer' ? Array.from(p.value).length : 0), 0);

/**
 * The cells of a formatted number: one reel per digit, one static cell per other part.
 * Keys are stable across values (integer digits by place from the right, fraction digits
 * from the decimal point), so the same reel keeps turning when the value changes. With
 * `digits`, the integer part is padded to that many slots and the padding (with its group
 * separators) is marked `lead`.
 */
export function numberCells(value: number, opts: NumberRollFormat = {}): NumberCell[] {
  const { locale, format, digits = 0 } = opts;
  const real = formatter(locale, format);
  const min = Math.max(1, format?.minimumIntegerDigits ?? 1, Math.floor(digits));
  const nf =
    digits > 0 ? formatter(locale, { ...format, minimumIntegerDigits: Math.min(21, min) }) : real;
  const glyphs = digitGlyphs(locale, format);
  const realCount = intDigits(real.formatToParts(value));
  const parts = nf.formatToParts(value);
  let left = intDigits(parts);
  let frac = 0;
  const seen: Record<string, number> = {};
  const out: NumberCell[] = [];
  for (const p of parts) {
    if (p.type === 'integer' || p.type === 'fraction') {
      for (const ch of Array.from(p.value)) {
        const d = glyphs.indexOf(ch);
        if (p.type === 'integer') {
          const place = --left;
          if (d < 0) out.push({ kind: 'sym', key: `i${place}`, text: ch, lead: false });
          else out.push({ kind: 'digit', key: `i${place}`, digit: d, lead: place >= realCount });
        } else {
          const k = frac++;
          if (d < 0) out.push({ kind: 'sym', key: `f${k}`, text: ch, lead: false });
          else out.push({ kind: 'digit', key: `f${k}`, digit: d, lead: false });
        }
      }
    } else if (p.type === 'group') {
      // a separator belongs to the digit on its right
      out.push({ kind: 'sym', key: `g${left - 1}`, text: p.value, lead: left - 1 >= realCount });
    } else {
      const n = (seen[p.type] = (seen[p.type] ?? -1) + 1);
      out.push({ kind: 'sym', key: `${p.type}${n}`, text: p.value, lead: false });
    }
  }
  return out;
}

/**
 * Signed steps a reel turns from digit `from` to digit `to` (positive: up, the next digit
 * comes from below). `trend` is the sign of the value's change, for `direction="trend"`;
 * `turns` adds full turns to every reel that moves.
 */
export function reelTravel(
  from: number,
  to: number,
  direction: RollDirection = 'shortest',
  trend = 1,
  turns = 0,
): number {
  const up = mod(to - from, 10);
  if (up === 0) return 0;
  const down = up - 10;
  let d: number;
  if (direction === 'up') d = up;
  else if (direction === 'down') d = down;
  else if (direction === 'trend') d = trend < 0 ? down : up;
  else d = up <= 5 ? up : down;
  return d + Math.sign(d) * 10 * Math.max(0, Math.floor(turns));
}

interface Active {
  start: number;
  begin: number;
  dur: number;
  from: number;
  to: number;
  f: (t: number) => number;
  anims: Animation[];
}
interface ReelState {
  pos: number;
  active: Active | null;
  /** where the current roll is headed (also before its animations are built) */
  goal: number | null;
}

const now = () =>
  typeof document !== 'undefined' && typeof document.timeline?.currentTime === 'number'
    ? document.timeline.currentTime
    : performance.now();

const posAt = (a: Active, t: number) =>
  a.from + (a.to - a.from) * a.f(clampNum((t - a.start - a.begin) / a.dur, 0, 1));

/**
 * 数字滚动 — an odometer: every digit is a reel of 0–9 that rolls to the new value, right
 * to left, passes its digit a little and settles. Fast reels trail a faint copy (a
 * motion blur made of transforms and opacity, not filters), each reel window fades at its
 * edges like a drum, and a reel flashes once as it lands. Locale formatting (separators,
 * decimals, currency, the locale's digits) with tabular figures; `digits` keeps a fixed
 * number of slots so the width never jumps. A reel's digits are one strip of text moved
 * by `transform`: no text changes and no layout while rolling. Off-screen, in hidden tabs
 * and under reduced motion a new value shows at once.
 */
export const NumberRoll = React.forwardRef<HTMLElement, NumberRollProps>(
  (
    {
      value,
      from = 0,
      locale,
      format,
      digits = 0,
      prefix,
      suffix,
      leading = 'blank',
      duration = 1400,
      stagger = 70,
      direction = 'trend',
      turns = 0,
      easing = 'spring',
      overshoot = 0.22,
      blur = 0.55,
      trail = 26,
      glint = 0.85,
      glintDuration = 520,
      lineHeight = 1.18,
      fade = 0.16,
      animateOnMount = true,
      color,
      onComplete,
      playKey,
      actionRef,
      style,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const gate = useMotionGate(rootRef, true);
    const { run } = useReplay(playKey, actionRef);
    const fmtKey = JSON.stringify(format ?? {});
    const fmt = React.useMemo(
      () => ({ locale, format, digits }),
      // fmtKey is the identity of `format`
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [locale, fmtKey, digits],
    );
    const cells = React.useMemo(() => numberCells(value, fmt), [value, fmt]);
    const glyphs = React.useMemo(() => digitGlyphs(fmt.locale, fmt.format), [fmt]);
    const spin = Math.max(0, Math.floor(turns));
    const len = 10 * (3 + 2 * spin);
    const base = 10 * (1 + spin);
    const strip = React.useMemo(
      () => Array.from({ length: len }, (_, i) => glyphs[i % 10]).join('\n'),
      [glyphs, len],
    );
    const ghosts = blur > 0 ? 1 : 0;
    const srText = React.useMemo(
      () => `${prefix ?? ''}${formatter(fmt.locale, fmt.format).format(value)}${suffix ?? ''}`,
      [prefix, suffix, value, fmt],
    );

    const reels = React.useRef(new Map<string, ReelState>());
    const last = React.useRef<{ value: number; run: number } | null>(null);
    const gen = React.useRef(0);
    const pending = React.useRef(0);
    const done = useLatest(onComplete);

    const setPos = React.useCallback(
      (cell: Element, p: number) => {
        const t = `translate3d(0, ${(-p / len) * 100}%, 0)`;
        cell.querySelectorAll<HTMLElement>('.aui-fx-odo-strip').forEach((s) => {
          s.style.transform = t;
        });
      },
      [len],
    );

    /** Ends every roll where it is headed and leaves the reels at rest. */
    const settleAll = React.useCallback(() => {
      const root = rootRef.current;
      cancelAnimationFrame(pending.current);
      for (const [key, st] of reels.current) {
        if (st.goal === null) continue;
        st.pos = base + mod(Math.round(st.goal), 10);
        st.active?.anims.forEach((a) => a.cancel());
        st.active = null;
        st.goal = null;
        const cell = root?.querySelector(`.aui-fx-odo-cell[data-key="${key}"]`);
        if (cell) setPos(cell, st.pos);
      }
    }, [rootRef, base, setPos]);

    const timing = useLatest({
      duration,
      stagger,
      direction,
      turns: spin,
      easing,
      overshoot,
      blur,
      trail,
      glint,
      glintDuration,
      animateOnMount,
      from,
      fmt,
      running: gate.running,
      reduced: gate.reduced,
    });

    React.useLayoutEffect(() => {
      const root = rootRef.current;
      if (!root) return;
      const o = timing.current;
      const first = last.current === null;
      const replay = !first && last.current!.run !== run;
      const prevValue = last.current?.value ?? o.from;
      last.current = { value, run };
      const restart = replay || (first && o.animateOnMount);
      const seed = restart
        ? new Map(
            numberCells(o.from, o.fmt)
              .filter((c) => c.kind === 'digit')
              .map((c) => [c.key, (c as { digit: number }).digit]),
          )
        : null;
      const trend = Math.sign(value - (restart ? o.from : prevValue));
      const myGen = ++gen.current;
      cancelAnimationFrame(pending.current);
      const animate = !o.reduced && o.running && canAnimate(root) && (!first || o.animateOnMount);
      // A roll is planned and built on the next frames, not in this commit (a replay click
      // already pays for the re-render); a board that only jumps is set at once.
      const go = () => {
        const t0 = now();
        const els = new Map<string, HTMLElement>();
        root
          .querySelectorAll<HTMLElement>('.aui-fx-odo-cell[data-key]')
          .forEach((el) => els.set(el.dataset.key!, el));

        // forget reels that are gone
        for (const key of [...reels.current.keys()])
          if (!els.has(key)) {
            reels.current.get(key)?.active?.anims.forEach((a) => a.cancel());
            reels.current.delete(key);
          }

        const plans: { cell: HTMLElement; st: ReelState; fromPos: number; toPos: number }[] = [];
        for (const c of cells) {
          if (c.kind !== 'digit') continue;
          const cell = els.get(c.key);
          if (!cell) continue;
          let st = reels.current.get(c.key);
          if (!st) {
            st = {
              pos: base + (seed?.get(c.key) ?? (first && !o.animateOnMount ? c.digit : 0)),
              active: null,
              goal: null,
            };
            reels.current.set(c.key, st);
          } else if (restart) {
            st.active?.anims.forEach((a) => a.cancel());
            st.active = null;
            st.pos = base + (seed?.get(c.key) ?? 0);
          }
          const cur = st.active ? posAt(st.active, t0) : st.pos;
          st.active?.anims.forEach((a) => a.cancel());
          st.active = null;
          st.goal = null;
          const nearest = Math.round(cur);
          const curDigit = mod(nearest, 10);
          const delta = reelTravel(curDigit, c.digit, o.direction, trend || 1, o.turns);
          const shift = base + curDigit - nearest;
          const fromPos = cur + shift;
          const toPos = base + curDigit + delta;
          if (!animate || Math.abs(toPos - fromPos) < 1e-3) {
            st.pos = base + c.digit;
            setPos(cell, st.pos);
            continue;
          }
          // at rest on the (normalised) start until the animations are built next frame
          st.pos = fromPos;
          st.goal = toPos;
          setPos(cell, fromPos);
          plans.push({ cell, st, fromPos, toPos });
        }
        if (plans.length === 0) {
          if (!first || restart) queueMicrotask(() => gen.current === myGen && done.current?.());
          return;
        }

        // Built over two frames, half the reels each, those that start first first. Right
        // to left: the last cell in reading order starts first. Each curve is a few nodes
        // joined by CSS easings: a handful of keyframes per reel.
        plans.reverse();
        const all: Animation[] = [];
        let made = 0;
        const build = () => {
          const start = now();
          const dur = Math.max(60, o.duration);
          const chunk = plans.slice(made, made + Math.ceil(plans.length / 2));
          chunk.forEach((pl, i) => {
            const rank = made + i;
            const begin = rank * Math.max(0, o.stagger);
            const dist = Math.abs(pl.toPos - pl.fromPos);
            const nodes = curveNodes(o.easing, Math.min(0.5, o.overshoot / Math.max(dist, 0.001)));
            const f = fromNodes(nodes);
            // the moment the reel first reaches its digit (the peak of a spring)
            const landAt = nodes.length > 2 ? nodes[1]!.t : 0.85;
            const flashEnd = o.glint > 0 ? begin + dur * landAt + o.glintDuration : 0;
            const lagMax = o.blur > 0 ? o.trail * 2 : 0;
            const total = Math.max(begin + dur + lagMax, flashEnd);
            const at = (ms: number) => clampNum(ms / total, 0, 1);
            const y = (p: number) => `translate3d(0, ${(-p / len) * 100}%, 0)`;
            const travel = (lag: number): Keyframe[] => {
              const frames: Keyframe[] = [{ offset: 0, transform: y(pl.fromPos) }];
              for (const nd of nodes)
                frames.push({
                  offset: at(begin + lag + nd.t * dur),
                  transform: y(pl.fromPos + (pl.toPos - pl.fromPos) * nd.v),
                  easing: nd.ease,
                });
              frames.push({ offset: 1, transform: y(pl.toPos) });
              return frames;
            };
            const strips = pl.cell.querySelectorAll<HTMLElement>('.aui-fx-odo-strip');
            const main = strips[strips.length - 1]!;
            const timing = { duration: total, fill: 'both' as const };
            const anims = [main.animate(travel(0), timing)];

            // the trailing copy: the reel a few ms ago, brightest while it runs fastest
            const run = dur * landAt;
            const speed = Math.min(1, dist / Math.max(1, run) / (10 / 1000));
            for (let g = 0; g < strips.length - 1; g++) {
              const lag = o.trail * (g + 1);
              const peak = o.blur * speed * 0.5;
              const ghost = strips[g]!;
              // one animation: the lagging travel plus an opacity that rises and falls with
              // the speed (keyframes that name only one property leave the other alone)
              const fade: Keyframe[] = [
                { offset: 0, opacity: 0 },
                { offset: at(begin + lag + run * 0.08), opacity: 0, easing: 'ease-out' },
                { offset: at(begin + lag + run * 0.35), opacity: peak, easing: 'ease-in' },
                { offset: at(begin + lag + run * 0.92), opacity: 0 },
                { offset: 1, opacity: 0 },
              ];
              const both = [...travel(lag), ...fade].sort(
                (a, b) => (a.offset as number) - (b.offset as number),
              );
              anims.push(ghost.animate(both, timing));
            }

            // the landing flash on the settled digit
            const flash = pl.cell.querySelector<HTMLElement>('.aui-fx-odo-glint');
            if (flash && o.glint > 0) {
              const land = begin + dur * landAt;
              anims.push(
                flash.animate(
                  [
                    { offset: 0, opacity: 0 },
                    { offset: at(land - 60), opacity: 0 },
                    {
                      offset: at(land + 40),
                      opacity: o.glint,
                      easing: 'cubic-bezier(0.3,0,0.2,1)',
                    },
                    { offset: at(land + o.glintDuration), opacity: 0 },
                    { offset: 1, opacity: 0 },
                  ],
                  timing,
                ),
              );
            }
            pl.st.active = { start, begin, dur, from: pl.fromPos, to: pl.toPos, f, anims };
            all.push(...anims);
          });
          made += chunk.length;
          if (made < plans.length) {
            pending.current = requestAnimationFrame(build);
            return;
          }

          allFinished(all).then(() => {
            if (gen.current !== myGen) return;
            for (const pl of plans) {
              if (!pl.st.active) continue;
              pl.st.pos = base + mod(Math.round(pl.toPos), 10);
              setPos(pl.cell, pl.st.pos);
              for (const a of pl.st.active.anims) a.cancel();
              pl.st.active = null;
              pl.st.goal = null;
            }
            done.current?.();
          });
        };
        build();
      };
      if (animate) pending.current = requestAnimationFrame(go);
      else go();
    }, [cells, value, run, rootRef, base, len, setPos, timing, done]);

    // a roll still going when the effect leaves the screen ends where it was headed
    React.useEffect(() => {
      if (!gate.running) settleAll();
    }, [gate.running, settleAll]);

    React.useEffect(() => {
      const map = reels.current;
      const raf = pending;
      return () => {
        cancelAnimationFrame(raf.current);
        for (const st of map.values()) st.active?.anims.forEach((a) => a.cancel());
      };
    }, []);

    // the visual layers only change with their inputs: a replay re-renders nothing here
    const visual = React.useMemo(
      () => (
        <span className="aui-fx-odo-row" aria-hidden="true">
          {prefix ? <span className="aui-fx-odo-affix">{prefix}</span> : null}
          {cells.map((c) =>
            c.kind === 'digit' ? (
              <span
                key={c.key}
                className="aui-fx-odo-cell"
                data-key={c.key}
                data-lead={c.lead ? '' : undefined}
              >
                <span className="aui-fx-odo-sizer">{glyphs[0]}</span>
                <span className="aui-fx-odo-reel">
                  {Array.from({ length: ghosts }, (_, g) => (
                    <span key={g} className="aui-fx-odo-strip aui-fx-odo-ghost">
                      {strip}
                    </span>
                  ))}
                  <span className="aui-fx-odo-strip aui-fx-odo-main">{strip}</span>
                </span>
                <span className="aui-fx-odo-glint">{glyphs[c.digit]}</span>
              </span>
            ) : (
              <span key={c.key} className="aui-fx-odo-sym" data-lead={c.lead ? '' : undefined}>
                {c.text}
              </span>
            ),
          )}
          {suffix ? <span className="aui-fx-odo-affix">{suffix}</span> : null}
        </span>
      ),
      [prefix, suffix, cells, glyphs, ghosts, strip],
    );

    return (
      <TfRoot
        ref={ref}
        fx="aui-fx-odo"
        text={srText}
        data-leading={leading}
        style={vars(
          {
            '--fx-fill': color,
            '--fx-lh': em(lineHeight),
            '--fx-fade': `${clampNum(fade, 0, 0.45) * 100}%`,
          },
          style,
        )}
        {...props}
      >
        {visual}
      </TfRoot>
    );
  },
);
NumberRoll.displayName = 'NumberRoll';
