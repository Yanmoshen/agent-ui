import * as React from 'react';
import { graphemes } from '../entrance/split';
import { useMotionGate } from '../use-motion-gate';
import { canAnimate, seeded } from './motion';
import {
  TfRoot,
  allFinished,
  cancelAll,
  useLatest,
  useMeasure,
  useReplay,
  useRootRef,
  vars,
  type TransformBaseProps,
} from './shared';

export interface MorphWordProps extends TransformBaseProps {
  /** Words to morph through, in order. */
  words?: readonly string[];
  /** One morph: the word shown first (with `to`; ignored when `words` is given). */
  from?: string;
  /** One morph: the word it becomes. */
  to?: string;
  /** ms one morph takes. Default 1500. */
  duration?: number;
  /** ms a word rests before the next morph. Default 1600. */
  interval?: number;
  /** Start again after the last word. Default true with `words`, false with `from`/`to`. */
  loop?: boolean;
  /** Gold dust particles per character that leaves or arrives. 0: none. Default 9. */
  dust?: number;
  /** How far the dust drifts, em. Default 0.55. */
  spread?: number;
  /** Height of the arc a gliding character travels, em. Default 0.2. */
  lift?: number;
  /** ms between one gliding character starting and the next. Default 40. */
  stagger?: number;
  /** Where the words sit in the box (the widest word's width). Default `center`. */
  align?: 'start' | 'center' | 'end';
  /** Text fill (colour or gradient). Default the theme's foil. */
  color?: string;
  /** Called when a non-looping sequence has reached its last word. */
  onComplete?: () => void;
}

export interface MorphPlan {
  /** [from index, to index] of characters that glide to their new place. */
  moves: [number, number][];
  /** from indices that dissolve. */
  removed: number[];
  /** to indices that condense in. */
  added: number[];
}

/**
 * Which characters of `a` become which of `b`: the longest common subsequence glides in
 * order, then any leftover equal characters glide out of order (nearest first), so an
 * anagram rearranges itself. Whatever is left dissolves or condenses.
 */
export function morphPlan(a: readonly string[], b: readonly string[]): MorphPlan {
  const n = a.length,
    m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const moves: [number, number][] = [];
  const usedA = new Set<number>(),
    usedB = new Set<number>();
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[i] === b[j]) {
      moves.push([i, j]);
      usedA.add(i);
      usedB.add(j);
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++;
    else j++;
  }
  for (let i = 0; i < n; i++) {
    if (usedA.has(i)) continue;
    let best = -1;
    for (let j = 0; j < m; j++)
      if (!usedB.has(j) && b[j] === a[i] && (best < 0 || Math.abs(j - i) < Math.abs(best - i)))
        best = j;
    if (best >= 0) {
      moves.push([i, best]);
      usedA.add(i);
      usedB.add(best);
    }
  }
  moves.sort((x, y) => x[1] - y[1]);
  return {
    moves,
    removed: a.map((_, i) => i).filter((i) => !usedA.has(i)),
    added: b.map((_, j) => j).filter((j) => !usedB.has(j)),
  };
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const BLANK = /^\s*$/;

/**
 * 词语变形 — one word becomes another. Characters the two share glide to their new
 * places along a small arc (FLIP: measured once, moved by `transform`) and settle with a
 * slight overshoot and a glint; characters that leave sink and crumble into gold dust;
 * new ones condense out of dust that gathers where they will stand. Works the same for
 * Chinese and Latin (grapheme by grapheme). The box holds the widest word from the start.
 * Every word's characters are laid out once and only shown, hidden and moved, so a morph
 * lays nothing out. Pauses off-screen and in hidden tabs; reduced motion shows the word
 * without the morph.
 */
export const MorphWord = React.forwardRef<HTMLElement, MorphWordProps>(
  (
    {
      words: wordsProp,
      from,
      to,
      duration = 1500,
      interval = 1600,
      loop: loopProp,
      dust = 9,
      spread = 0.55,
      lift = 0.2,
      stagger = 40,
      align = 'center',
      color,
      onComplete,
      playKey,
      actionRef,
      style,
      ...props
    },
    forwardedRef,
  ) => {
    const words = React.useMemo(
      () => (wordsProp && wordsProp.length ? [...wordsProp] : [from ?? '', to ?? from ?? '']),
      // the joined text is the identity of the list
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [wordsProp?.join('\u0000'), from, to],
    );
    const loop = loopProp ?? !!(wordsProp && wordsProp.length);
    const units = React.useMemo(() => words.map((w) => graphemes(w)), [words]);
    const pool = React.useMemo(() => {
      let most = 0;
      for (let i = 0; i < units.length; i++)
        most = Math.max(most, units[i]!.length + (units[(i + 1) % units.length]?.length ?? 0));
      return Math.min(220, Math.max(0, Math.round(dust)) * most);
    }, [units, dust]);

    const [rootRef, ref] = useRootRef(forwardedRef);
    const gate = useMotionGate(rootRef, words.length > 1);
    const { run } = useReplay(playKey, actionRef);
    const [ended, setEnded] = React.useState(false);
    const cur = React.useRef(0);
    const boxes = React.useRef<Box[][]>([]);
    const fontPx = React.useRef(16);
    const anims = React.useRef<Animation[]>([]);
    const done = useLatest(onComplete);
    const opts = useLatest({ duration, dust, spread, lift, stagger, loop, reduced: gate.reduced });

    const layers = React.useCallback(
      () =>
        rootRef.current
          ? Array.from(rootRef.current.querySelectorAll<HTMLElement>('.aui-fx-morph-word'))
          : [],
      [rootRef],
    );
    const show = React.useCallback(
      (i: number) => layers().forEach((l, k) => l.toggleAttribute('data-on', k === i)),
      [layers],
    );

    useMeasure(rootRef, () => {
      const root = rootRef.current;
      if (root) fontPx.current = parseFloat(getComputedStyle(root).fontSize) || 16;
      boxes.current = layers().map((l) =>
        Array.from(l.querySelectorAll<HTMLElement>('.aui-fx-morph-u')).map((u) => ({
          x: u.offsetLeft,
          y: u.offsetTop,
          w: u.offsetWidth,
          h: u.offsetHeight,
        })),
      );
    }, [units, align]);

    const finish = React.useCallback(() => {
      const busy = anims.current.length > 0;
      cancelAll(anims.current);
      return busy;
    }, []);

    const morph = React.useCallback(() => {
      const L = layers();
      const n = L.length;
      if (n < 2) return;
      finish();
      const o = opts.current;
      const i = cur.current;
      const j = (i + 1) % n;
      cur.current = j;
      const last = !o.loop && j === n - 1;
      if (last) setEnded(true);
      show(j);
      const A = Array.from(L[i]!.querySelectorAll<HTMLElement>('.aui-fx-morph-u'));
      const B = Array.from(L[j]!.querySelectorAll<HTMLElement>('.aui-fx-morph-u'));
      if (!canAnimate(L[j]) || o.reduced) {
        if (last) queueMicrotask(() => done.current?.());
        return;
      }
      const ba = boxes.current[i] ?? [];
      const bb = boxes.current[j] ?? [];
      const plan = morphPlan(units[i]!, units[j]!);
      const D = Math.max(200, o.duration);
      const t = { duration: D, fill: 'both' as const };
      const at = (ms: number) => Math.min(1, Math.max(0, ms / D));
      const list: Animation[] = [];
      const rand = seeded(i * 977 + j * 131 + 7);
      const emPx = (v: number) => v * fontPx.current;

      // characters that glide: an arc with a small overshoot, then a glint as they settle
      const moveStart = D * 0.12;
      const moveLen = D * 0.62;
      plan.moves.forEach(([a, b], k) => {
        const ua = A[a],
          ub = B[b],
          pa = ba[a],
          pb = bb[b];
        if (!ua || !ub || !pa || !pb) return;
        const dx = pb.x - pa.x,
          dy = pb.y - pa.y;
        const begin = moveStart + k * Math.max(0, o.stagger);
        const len = Math.min(moveLen, D - begin - D * 0.12);
        const frames: Keyframe[] = [{ offset: 0, transform: 'translate(0px, 0px)', opacity: 1 }];
        const steps = 14;
        const h = Math.abs(dx) < 1 ? 0 : emPx(o.lift) * Math.min(1, Math.abs(dx) / emPx(1.2));
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          // ease in-out along the path; the overshoot is added after it
          const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
          const x = dx * e;
          const y = dy * e - h * Math.sin(Math.PI * u);
          frames.push({
            offset: at(begin + u * len),
            transform: `translate(${x}px, ${y}px)`,
            opacity: 1,
          });
        }
        const sx = Math.sign(dx) * Math.min(emPx(0.05), Math.abs(dx) * 0.08);
        frames.push(
          {
            offset: at(begin + len + D * 0.06),
            transform: `translate(${dx + sx}px, ${dy}px)`,
            opacity: 1,
          },
          {
            offset: at(begin + len + D * 0.14),
            transform: `translate(${dx}px, ${dy}px)`,
            opacity: 1,
          },
          { offset: 1, transform: `translate(${dx}px, ${dy}px)`, opacity: 1 },
        );
        list.push(ua.animate(frames, t));
        // the target stays hidden until the traveller is there
        list.push(ub.animate([{ opacity: 0 }, { opacity: 0 }], t));
        const glint = ua.querySelector<HTMLElement>('.aui-fx-morph-glint');
        if (glint && Math.abs(dx) + Math.abs(dy) > 1) {
          const land = begin + len;
          list.push(
            glint.animate(
              [
                { offset: 0, opacity: 0 },
                { offset: at(land - D * 0.08), opacity: 0 },
                { offset: at(land + D * 0.02), opacity: 0.9 },
                { offset: at(land + D * 0.2), opacity: 0 },
                { offset: 1, opacity: 0 },
              ],
              t,
            ),
          );
        }
      });

      // dust: a fixed pool of specks, taken in order
      const specks = rootRef.current
        ? Array.from(rootRef.current.querySelectorAll<HTMLElement>('.aui-fx-morph-dust'))
        : [];
      let next = 0;
      const perChar = Math.max(0, Math.round(o.dust));
      const spreadPx = emPx(o.spread);

      // characters that leave: sink, shrink and crumble into dust
      plan.removed.forEach((a, k) => {
        const ua = A[a],
          pa = ba[a];
        if (!ua || !pa) return;
        const begin = D * 0.02 + k * Math.max(0, o.stagger) * 0.6;
        const len = D * 0.42;
        list.push(
          ua.animate(
            [
              { offset: 0, transform: 'translate(0, 0) scale(1)', opacity: 1 },
              {
                offset: at(begin),
                transform: 'translate(0, 0) scale(1)',
                opacity: 1,
                easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)',
              },
              {
                offset: at(begin + len * 0.35),
                transform: `translate(0, ${-emPx(0.04)}px) scale(1.03)`,
                opacity: 1,
                easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)',
              },
              {
                offset: at(begin + len),
                transform: `translate(0, ${emPx(0.32)}px) scale(0.82, 0.7)`,
                opacity: 0,
              },
              {
                offset: 1,
                transform: `translate(0, ${emPx(0.32)}px) scale(0.82, 0.7)`,
                opacity: 0,
              },
            ],
            t,
          ),
        );
        if (BLANK.test(units[i]![a]!)) return;
        for (let s = 0; s < perChar && next < specks.length; s++) {
          const el = specks[next++]!;
          const x0 = pa.x + pa.w * (0.15 + 0.7 * rand());
          const y0 = pa.y + pa.h * (0.3 + 0.5 * rand());
          const x1 = x0 + (rand() - 0.5) * spreadPx;
          const y1 = y0 + spreadPx * (0.5 + 0.9 * rand());
          const sc = 0.6 + rand() * 0.9;
          const st = begin + len * (0.3 + 0.4 * rand());
          const life = D * (0.28 + 0.22 * rand());
          list.push(
            el.animate(
              [
                { offset: 0, transform: `translate(${x0}px, ${y0}px) scale(${sc})`, opacity: 0 },
                {
                  offset: at(st),
                  transform: `translate(${x0}px, ${y0}px) scale(${sc})`,
                  opacity: 0,
                  easing: 'ease-out',
                },
                {
                  offset: at(st + life * 0.15),
                  transform: `translate(${x0 + (x1 - x0) * 0.15}px, ${y0 + (y1 - y0) * 0.1}px) scale(${sc})`,
                  opacity: 0.95,
                  easing: 'cubic-bezier(0.4, 0, 0.9, 0.6)',
                },
                {
                  offset: at(st + life),
                  transform: `translate(${x1}px, ${y1}px) scale(${sc * 0.3})`,
                  opacity: 0,
                },
                { offset: 1, transform: `translate(${x1}px, ${y1}px) scale(0)`, opacity: 0 },
              ],
              t,
            ),
          );
        }
      });

      // characters that arrive: dust gathers where they will stand, then they condense
      plan.added.forEach((b, k) => {
        const ub = B[b],
          pb = bb[b];
        if (!ub || !pb) return;
        const appear = D * 0.58 + k * Math.max(0, o.stagger) * 0.6;
        const settle = Math.min(D, appear + D * 0.3);
        list.push(
          ub.animate(
            [
              { offset: 0, transform: `translate(0, ${-emPx(0.14)}px) scale(1.16)`, opacity: 0 },
              {
                offset: at(appear),
                transform: `translate(0, ${-emPx(0.14)}px) scale(1.16)`,
                opacity: 0,
                easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
              },
              {
                offset: at(appear + (settle - appear) * 0.6),
                transform: `translate(0, ${emPx(0.02)}px) scale(0.98)`,
                opacity: 1,
                easing: 'ease-in-out',
              },
              { offset: at(settle), transform: 'translate(0, 0) scale(1)', opacity: 1 },
              { offset: 1, transform: 'translate(0, 0) scale(1)', opacity: 1 },
            ],
            t,
          ),
        );
        const glint = ub.querySelector<HTMLElement>('.aui-fx-morph-glint');
        if (glint)
          list.push(
            glint.animate(
              [
                { offset: 0, opacity: 0 },
                { offset: at(appear + D * 0.04), opacity: 0 },
                { offset: at(appear + D * 0.14), opacity: 0.85 },
                { offset: at(settle + D * 0.05), opacity: 0 },
                { offset: 1, opacity: 0 },
              ],
              t,
            ),
          );
        if (BLANK.test(units[j]![b]!)) return;
        for (let s = 0; s < perChar && next < specks.length; s++) {
          const el = specks[next++]!;
          const x1 = pb.x + pb.w * (0.15 + 0.7 * rand());
          const y1 = pb.y + pb.h * (0.25 + 0.55 * rand());
          const ang = rand() * Math.PI * 2;
          const r = spreadPx * (0.5 + 0.6 * rand());
          const x0 = x1 + Math.cos(ang) * r;
          const y0 = y1 + Math.sin(ang) * r * 0.7;
          const sc = 0.5 + rand() * 0.8;
          const st = appear - D * (0.2 + 0.12 * rand());
          list.push(
            el.animate(
              [
                { offset: 0, transform: `translate(${x0}px, ${y0}px) scale(${sc})`, opacity: 0 },
                {
                  offset: at(st),
                  transform: `translate(${x0}px, ${y0}px) scale(${sc})`,
                  opacity: 0,
                  easing: 'ease-out',
                },
                {
                  offset: at(st + D * 0.06),
                  opacity: 0.9,
                  transform: `translate(${x0 + (x1 - x0) * 0.2}px, ${y0 + (y1 - y0) * 0.2}px) scale(${sc})`,
                  easing: 'cubic-bezier(0.5, 0, 0.75, 0)',
                },
                {
                  offset: at(appear + D * 0.08),
                  transform: `translate(${x1}px, ${y1}px) scale(${sc * 0.4})`,
                  opacity: 0.2,
                },
                {
                  offset: Math.min(1, at(appear + D * 0.14)),
                  transform: `translate(${x1}px, ${y1}px) scale(0)`,
                  opacity: 0,
                },
                ...(at(appear + D * 0.14) < 1
                  ? [{ offset: 1, transform: `translate(${x1}px, ${y1}px) scale(0)`, opacity: 0 }]
                  : []),
              ],
              t,
            ),
          );
        }
      });

      anims.current = list;
      allFinished(list).then(() => {
        if (anims.current !== list) return;
        finish();
        if (last) done.current?.();
      });
    }, [layers, finish, opts, show, units, rootRef, done]);

    // replay: back to the first word
    React.useLayoutEffect(() => {
      if (run === 0) return;
      finish();
      cur.current = 0;
      setEnded(false);
      show(0);
    }, [run, finish, show]);

    // reduced motion: a one-shot shows its last word, a loop its first
    React.useLayoutEffect(() => {
      if (!gate.reduced) return;
      finish();
      cur.current = loop ? 0 : words.length - 1;
      show(cur.current);
    }, [gate.reduced, loop, words.length, finish, show]);

    const running = gate.running && !ended && words.length > 1;
    // the first morph after `interval`, then one every `interval` + `duration`
    const morphRef = useLatest(morph);
    React.useEffect(() => {
      if (!running) return;
      let t: ReturnType<typeof setTimeout>;
      const rest = Math.max(100, interval);
      const queue = (wait: number) => {
        t = setTimeout(() => {
          morphRef.current();
          queue(rest + Math.max(200, duration));
        }, wait);
      };
      queue(rest);
      return () => clearTimeout(t);
    }, [running, interval, duration, run, morphRef]);
    React.useEffect(() => {
      if (!gate.running) finish();
    }, [gate.running, finish]);
    React.useEffect(() => () => cancelAll(anims.current), []);

    // the visual layers only change with their inputs: a replay re-renders nothing here
    const visual = React.useMemo(
      () => (
        <span className="aui-fx-morph-stack" aria-hidden="true">
          {units.map((u, i) => (
            <span key={i} className="aui-fx-morph-word" data-on={i === 0 ? '' : undefined}>
              {u.map((ch, k) => (
                <span key={k} className="aui-fx-morph-u">
                  {ch}
                  <span className="aui-fx-morph-glint">{ch}</span>
                </span>
              ))}
            </span>
          ))}
          <span className="aui-fx-morph-dustbox">
            {Array.from({ length: pool }, (_, k) => (
              <i key={k} className="aui-fx-morph-dust" />
            ))}
          </span>
        </span>
      ),
      [units, pool],
    );

    return (
      <TfRoot
        ref={ref}
        fx="aui-fx-morph"
        text={loop ? words.join(' / ') : words[words.length - 1]!}
        data-align={align}
        style={vars({ '--fx-fill': color }, style)}
        {...props}
      >
        {visual}
      </TfRoot>
    );
  },
);
MorphWord.displayName = 'MorphWord';
