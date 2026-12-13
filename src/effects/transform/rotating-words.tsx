import * as React from 'react';
import { graphemes, textOf } from '../entrance/split';
import { useMotionGate } from '../use-motion-gate';
import { canAnimate } from './motion';
import {
  TfRoot,
  allFinished,
  cancelAll,
  clampNum,
  useGatedInterval,
  useLatest,
  useMeasure,
  useReplay,
  useRootRef,
  vars,
  type TransformBaseProps,
} from './shared';

/** How one word gives way to the next. */
export type RotateTransition = 'slide' | 'flip' | 'blur' | 'type';

export interface RotatingWordsProps extends TransformBaseProps {
  /** The words the slot cycles through. */
  words: readonly string[];
  /** Sentence text before the slot. */
  before?: React.ReactNode;
  /** Sentence text after the slot. */
  after?: React.ReactNode;
  /** ms from one word change to the next. Default 2600. */
  interval?: number;
  /** The change. Default `slide`. */
  transition?: RotateTransition;
  /** ms one change takes. Default 760. */
  duration?: number;
  /** Hold the current word while the pointer is over the sentence. Default true. */
  pauseOnHover?: boolean;
  /** Start again after the last word. Off: stop on it. Default true. */
  loop?: boolean;
  /** How the sentence sits in its box as the slot narrows: its start, centre or end stays put. Default `start`. */
  align?: 'start' | 'center' | 'end';
  /** A gold underline under the slot that stretches to each word. Default true. */
  underline?: boolean;
  /** `slide`: travel of a word, em. Default 0.85. */
  distance?: number;
  /** `slide` and `flip`: how far the incoming word passes its rest, em / degrees ÷ 100. Default 0.08. */
  overshoot?: number;
  /** `blur`: blur radius of the soft copy, px. Default 7. */
  blur?: number;
  /** Slot text fill (colour or gradient). Default the theme's foil. */
  color?: string;
  /** Called when a non-looping cycle has reached its last word. */
  onComplete?: () => void;
}

interface Geo {
  max: number;
  widths: number[];
  /** per word: the right edge of each character, px from the word's start */
  edges: number[][];
}

const SPRING = 'cubic-bezier(0.34, 1.32, 0.5, 1)';
const EXIT = 'cubic-bezier(0.55, 0, 0.75, 0.35)';
const ENTER = 'cubic-bezier(0.2, 0.75, 0.3, 1)';

/**
 * 轮换词 — one slot in a sentence cycles through words: they slide up, flip over, swap
 * through a soft blur, or are deleted and typed. The slot reserves the widest word, so
 * the sentence never reflows; the words around it are moved by `transform` to close the
 * gap and glide as the slot narrows or widens, with a little spring, while a gold
 * underline stretches to the new word and a glint runs along it. Words are measured once
 * (and on resize). Pauses while hovered, off-screen and in hidden tabs; under reduced
 * motion the first word stays.
 */
export const RotatingWords = React.forwardRef<HTMLElement, RotatingWordsProps>(
  (
    {
      words,
      before,
      after,
      interval = 2600,
      transition = 'slide',
      duration = 760,
      pauseOnHover = true,
      loop = true,
      align = 'start',
      underline = true,
      distance = 0.85,
      overshoot = 0.08,
      blur = 7,
      color,
      onComplete,
      playKey,
      actionRef,
      onPointerEnter,
      onPointerLeave,
      style,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const gate = useMotionGate(rootRef, words.length > 1);
    const { run } = useReplay(playKey, actionRef);
    const [hover, setHover] = React.useState(false);
    const [ended, setEnded] = React.useState(false);
    const wordsKey = words.join('\u0000');
    const units = React.useMemo(
      () => wordsKey.split('\u0000').map((w) => graphemes(w)),
      [wordsKey],
    );

    const cur = React.useRef(0);
    const geo = React.useRef<Geo>({ max: 0, widths: [], edges: [] });
    const anims = React.useRef<Animation[]>([]);
    const done = useLatest(onComplete);
    const opts = useLatest({ transition, duration, distance, overshoot, align, loop });

    const parts = React.useCallback(() => {
      const root = rootRef.current;
      const q = (s: string) => root?.querySelector<HTMLElement>(s) ?? null;
      return {
        before: q('.aui-fx-rot-before'),
        after: q('.aui-fx-rot-after'),
        inner: q('.aui-fx-rot-inner'),
        bar: q('.aui-fx-rot-bar'),
        caret: q('.aui-fx-rot-caret'),
        words: root ? Array.from(root.querySelectorAll<HTMLElement>('.aui-fx-rot-word')) : [],
      };
    }, [rootRef]);

    /** translateX of the text before the slot, the slot's words and the text after, for word `i`. */
    const offsets = React.useCallback(
      (i: number) => {
        const { max, widths } = geo.current;
        const d = max - (widths[i] ?? max);
        const a = opts.current.align;
        const k = a === 'center' ? 0.5 : a === 'end' ? 1 : 0;
        return { lead: d * k, tail: -d * (1 - k), scale: max ? (widths[i] ?? max) / max : 1 };
      },
      [opts],
    );

    const place = React.useCallback(
      (i: number) => {
        const p = parts();
        const o = offsets(i);
        if (p.before) p.before.style.transform = `translateX(${o.lead}px)`;
        if (p.inner) p.inner.style.transform = `translateX(${o.lead}px)`;
        if (p.after) p.after.style.transform = `translateX(${o.tail}px)`;
        if (p.bar) p.bar.style.transform = `scaleX(${o.scale})`;
        const edge = geo.current.edges[i];
        if (p.caret) p.caret.style.transform = `translateX(${edge?.[edge.length - 1] ?? 0}px)`;
        p.words.forEach((w, k) => w.toggleAttribute('data-on', k === i));
      },
      [parts, offsets],
    );

    useMeasure(rootRef, () => {
      const p = parts();
      const widths = p.words.map((w) => w.offsetWidth);
      const edges = p.words.map((w) =>
        Array.from(w.querySelectorAll<HTMLElement>('.aui-fx-rot-u')).map(
          (u) => u.offsetLeft + u.offsetWidth,
        ),
      );
      geo.current = { max: Math.max(0, ...widths), widths, edges };
      if (!anims.current.length) place(cur.current);
    }, [wordsKey, transition]);

    const finish = React.useCallback(() => {
      const busy = anims.current.length > 0;
      cancelAll(anims.current);
      rootRef.current?.removeAttribute('data-busy');
      return busy;
    }, [rootRef]);

    const next = React.useCallback(() => {
      const p = parts();
      const n = p.words.length;
      if (n < 2) return;
      finish();
      const o = opts.current;
      const from = cur.current;
      const to = (from + 1) % n;
      cur.current = to;
      const last = !o.loop && to === n - 1;
      place(to);
      if (last) setEnded(true);
      const out = p.words[from]!;
      const inn = p.words[to]!;
      if (!canAnimate(inn)) {
        if (last) done.current?.();
        return;
      }
      const D = Math.max(80, o.duration);
      const t = { duration: D, fill: 'both' as const };
      const list: Animation[] = [];
      const a = offsets(from);
      const b = offsets(to);

      // the sentence closes up around the new word
      const glide = (el: HTMLElement | null, x0: number, x1: number) => {
        if (el && x0 !== x1)
          list.push(
            el.animate(
              [
                { transform: `translateX(${x0}px)`, easing: SPRING },
                { transform: `translateX(${x1}px)` },
              ],
              t,
            ),
          );
      };
      glide(p.before, a.lead, b.lead);
      glide(p.inner, a.lead, b.lead);
      glide(p.after, a.tail, b.tail);
      if (p.bar) {
        list.push(
          p.bar.animate(
            [
              { transform: `scaleX(${a.scale})`, easing: SPRING },
              { transform: `scaleX(${b.scale})` },
            ],
            t,
          ),
        );
        const glint = p.bar.firstElementChild as HTMLElement | null;
        if (glint)
          list.push(
            glint.animate(
              [
                { transform: 'translateX(-30%)', opacity: 0 },
                { opacity: 1, offset: 0.3 },
                { transform: 'translateX(330%)', opacity: 0 },
              ],
              { duration: D * 1.1, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
            ),
          );
      }

      const dist = o.distance;
      const ov = o.overshoot;
      if (o.transition === 'slide') {
        list.push(
          out.animate(
            [
              { transform: 'translateY(0)', opacity: 1, easing: EXIT },
              { transform: `translateY(${-dist}em) scaleY(0.92)`, opacity: 0, offset: 0.5 },
              { transform: `translateY(${-dist}em) scaleY(0.92)`, opacity: 0 },
            ],
            t,
          ),
          inn.animate(
            [
              { transform: `translateY(${dist}em) scaleY(0.92)`, opacity: 0 },
              {
                transform: `translateY(${dist}em) scaleY(0.92)`,
                opacity: 0,
                offset: 0.16,
                easing: ENTER,
              },
              {
                transform: `translateY(${-ov}em)`,
                opacity: 1,
                offset: 0.72,
                easing: 'ease-in-out',
              },
              { transform: 'translateY(0)', opacity: 1 },
            ],
            t,
          ),
        );
      } else if (o.transition === 'flip') {
        const tilt = ov * 100;
        list.push(
          out.animate(
            [
              { transform: 'perspective(5em) rotateX(0deg)', opacity: 1, easing: EXIT },
              { transform: 'perspective(5em) rotateX(84deg)', opacity: 0, offset: 0.48 },
              { transform: 'perspective(5em) rotateX(84deg)', opacity: 0 },
            ],
            t,
          ),
          inn.animate(
            [
              { transform: 'perspective(5em) rotateX(-84deg)', opacity: 0 },
              {
                transform: 'perspective(5em) rotateX(-84deg)',
                opacity: 0,
                offset: 0.3,
                easing: ENTER,
              },
              {
                transform: `perspective(5em) rotateX(${tilt}deg)`,
                opacity: 1,
                offset: 0.78,
                easing: 'ease-in-out',
              },
              { transform: 'perspective(5em) rotateX(0deg)', opacity: 1 },
            ],
            t,
          ),
        );
        // the face darkens as it turns away
        const shade = (el: HTMLElement, frames: Keyframe[]) => {
          const s = el.querySelector<HTMLElement>('.aui-fx-rot-shade');
          if (s) list.push(s.animate(frames, t));
        };
        shade(out, [{ opacity: 0 }, { opacity: 0.6, offset: 0.48 }, { opacity: 0 }]);
        shade(inn, [
          { opacity: 0.6 },
          { opacity: 0.6, offset: 0.3 },
          { opacity: 0, offset: 0.7 },
          { opacity: 0 },
        ]);
      } else if (o.transition === 'blur') {
        const soft = (el: HTMLElement) => el.querySelector<HTMLElement>('.aui-fx-rot-soft');
        const sharp = (el: HTMLElement) => el.querySelector<HTMLElement>('.aui-fx-rot-sharp')!;
        list.push(
          sharp(out).animate(
            [
              { opacity: 1, transform: 'scale(1)', easing: 'ease-in' },
              { opacity: 0, transform: 'scale(1.06)', offset: 0.42 },
              { opacity: 0, transform: 'scale(1.06)' },
            ],
            t,
          ),
          sharp(inn).animate(
            [
              { opacity: 0, transform: 'scale(0.94)' },
              { opacity: 0, transform: 'scale(0.94)', offset: 0.38, easing: ENTER },
              { opacity: 1, transform: 'scale(1)', offset: 0.88 },
              { opacity: 1, transform: 'scale(1)' },
            ],
            t,
          ),
        );
        const so = soft(out);
        const si = soft(inn);
        if (so)
          list.push(
            so.animate(
              [
                { opacity: 0, transform: 'scale(1)' },
                { opacity: 0.85, transform: 'scale(1.04)', offset: 0.22 },
                { opacity: 0, transform: 'scale(1.1)', offset: 0.55 },
                { opacity: 0, transform: 'scale(1.1)' },
              ],
              t,
            ),
          );
        if (si)
          list.push(
            si.animate(
              [
                { opacity: 0, transform: 'scale(0.9)' },
                { opacity: 0, transform: 'scale(0.9)', offset: 0.25 },
                { opacity: 0.85, transform: 'scale(0.97)', offset: 0.5 },
                { opacity: 0, transform: 'scale(1)', offset: 0.9 },
                { opacity: 0 },
              ],
              t,
            ),
          );
      } else {
        // type: delete back to the start, then type the new word; the caret follows
        rootRef.current?.setAttribute('data-busy', '');
        const outU = Array.from(out.querySelectorAll<HTMLElement>('.aui-fx-rot-u'));
        const inU = Array.from(inn.querySelectorAll<HTMLElement>('.aui-fx-rot-u'));
        const del = 0.36;
        const gapAt = 0.46;
        const at = (k: number, nn: number, a0: number, a1: number) =>
          a0 + ((a1 - a0) * k) / Math.max(1, nn);
        outU.forEach((u, k) => {
          const off = at(outU.length - k, outU.length, 0, del);
          list.push(
            u.animate(
              [
                { opacity: 1, offset: 0 },
                { opacity: 1, offset: Math.max(0, off - 0.001) },
                { opacity: 0, offset: off },
                { opacity: 0, offset: 1 },
              ],
              t,
            ),
          );
        });
        inU.forEach((u, k) => {
          const off = at(k + 1, inU.length, gapAt, 0.97);
          list.push(
            u.animate(
              [
                { opacity: 0, offset: 0 },
                { opacity: 0, offset: Math.max(0, off - 0.001) },
                { opacity: 1, offset: off },
                { opacity: 1, offset: 1 },
              ],
              t,
            ),
          );
        });
        if (p.caret) {
          const eo = geo.current.edges[from] ?? [];
          const ei = geo.current.edges[to] ?? [];
          const frames: Keyframe[] = [];
          // caret x is relative to the slot's words, which glide too: subtract nothing,
          // the caret lives inside them
          for (let k = eo.length; k >= 0; k--)
            frames.push({
              offset: at(eo.length - k, eo.length, 0, del),
              transform: `translateX(${k ? eo[k - 1] : 0}px)`,
              easing: 'step-end',
            });
          for (let k = 1; k <= ei.length; k++)
            frames.push({
              offset: at(k, ei.length, gapAt, 0.97),
              transform: `translateX(${ei[k - 1]}px)`,
              easing: 'step-end',
            });
          frames.push({ offset: 1, transform: `translateX(${ei[ei.length - 1] ?? 0}px)` });
          // offsets must not decrease
          for (let k = 1; k < frames.length; k++)
            frames[k]!.offset = Math.max(
              frames[k - 1]!.offset as number,
              frames[k]!.offset as number,
            );
          list.push(p.caret.animate(frames, t));
        }
      }

      anims.current = list;
      allFinished(list).then(() => {
        if (anims.current !== list) return;
        finish();
        if (last) done.current?.();
      });
    }, [parts, finish, opts, place, offsets, done, rootRef]);

    // replay: back to the first word
    React.useLayoutEffect(() => {
      if (run === 0) return;
      finish();
      cur.current = 0;
      setEnded(false);
      place(0);
    }, [run, finish, place]);

    const running = gate.running && !(pauseOnHover && hover) && !ended && words.length > 1;
    useGatedInterval(running, Math.max(interval, duration + 100), next, 0, run);

    // off-screen or hidden mid-change: land on the new word
    React.useEffect(() => {
      if (!gate.running) finish();
    }, [gate.running, finish]);
    React.useEffect(() => () => cancelAll(anims.current), []);

    const sr = `${textOf(before)}${words.join(' / ')}${textOf(after)}`;
    // the visual layers only change with their inputs: a replay re-renders nothing here
    const visual = React.useMemo(
      () => (
        <span className="aui-fx-rot-line" aria-hidden="true">
          {before != null ? <span className="aui-fx-rot-before">{before}</span> : null}
          <span className="aui-fx-rot-slot">
            <span className="aui-fx-rot-inner">
              {units.map((u, i) => (
                <span key={i} className="aui-fx-rot-word" data-on={i === 0 ? '' : undefined}>
                  <span className="aui-fx-rot-sharp">
                    {u.map((ch, k) => (
                      <span key={k} className="aui-fx-rot-u">
                        {ch}
                      </span>
                    ))}
                  </span>
                  {transition === 'blur' ? (
                    <span className="aui-fx-rot-soft">{u.join('')}</span>
                  ) : null}
                  {transition === 'flip' ? (
                    <span className="aui-fx-rot-shade">{u.join('')}</span>
                  ) : null}
                </span>
              ))}
              {transition === 'type' ? <span className="aui-fx-rot-caret" /> : null}
              {underline ? (
                <span className="aui-fx-rot-bar">
                  <i className="aui-fx-rot-glint" />
                </span>
              ) : null}
            </span>
          </span>
          {after != null ? <span className="aui-fx-rot-after">{after}</span> : null}
        </span>
      ),
      [before, after, units, transition, underline],
    );

    return (
      <TfRoot
        ref={ref}
        fx="aui-fx-rot"
        text={sr}
        data-transition={transition}
        data-paused={transition === 'type' && !running ? '' : undefined}
        style={vars(
          {
            '--fx-fill': color,
            '--fx-blur': `${clampNum(blur, 0, 40)}px`,
          },
          style,
        )}
        onPointerEnter={(e) => {
          onPointerEnter?.(e);
          setHover(true);
        }}
        onPointerLeave={(e) => {
          onPointerLeave?.(e);
          setHover(false);
        }}
        {...props}
      >
        {visual}
      </TfRoot>
    );
  },
);
RotatingWords.displayName = 'RotatingWords';
