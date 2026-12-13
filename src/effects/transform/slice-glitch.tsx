import * as React from 'react';
import { textOf } from '../entrance/split';
import { useMotionGate } from '../use-motion-gate';
import { canAnimate, seeded } from './motion';
import {
  TfRoot,
  allFinished,
  cancelAll,
  clampNum,
  useGatedInterval,
  useReplay,
  useLatest,
  useRootRef,
  vars,
  type TransformBaseProps,
} from './shared';

export type SliceTrigger = 'loop' | 'hover' | 'manual';

export interface SliceGlitchProps extends TransformBaseProps {
  /** The text: a string, or inline children whose text is used. */
  children?: React.ReactNode;
  /** Horizontal slices (2–12). Default 5. */
  slices?: number;
  /** Largest sideways shift of a slice, em. Default 0.16. */
  maxOffset?: number;
  /** `loop`: ms between bursts (± `jitter`). Default 2800. */
  interval?: number;
  /** 0–1: randomness of the interval. Default 0.35. */
  jitter?: number;
  /** ms one burst lasts, snap-back included. Default 420. */
  burst?: number;
  /** Thickness of the gold highlight on each cut, em. 0: none. Default 0.035. */
  edge?: number;
  /** Colour of the cut highlight. Default the theme glint gold. */
  edgeColor?: string;
  /** `loop` bursts on a timer, `hover` when the pointer enters, `manual` only on replay. Default `loop`. */
  trigger?: SliceTrigger;
  /** Text fill (colour or gradient). Default the theme's foil. */
  color?: string;
  /** Called after each burst has snapped back. */
  onComplete?: () => void;
}

/** Cut lines between slices, as fractions of the height: even, nudged a little per cut. */
export function sliceCuts(n: number, seed = 3): number[] {
  const k = clampNum(Math.round(n), 2, 12);
  const rand = seeded(seed * 101 + k);
  const out: number[] = [];
  for (let i = 1; i < k; i++) out.push((i + (rand() - 0.5) * 0.5) / k);
  return out;
}

/**
 * 文字切片错位 — the text is cut into a few horizontal slices that slip sideways in short
 * bursts, each cut lit by a thin gold edge, then snap back with a small recoil. Quiet by
 * design: few slices, short bursts, long rests. The slices are clipped copies of the text
 * (static `clip-path`), shown only during a burst and moved by `transform`; the real text
 * sits underneath for selection and screen readers. Loops pause off-screen and in hidden
 * tabs; reduced motion never bursts.
 */
export const SliceGlitch = React.forwardRef<HTMLElement, SliceGlitchProps>(
  (
    {
      slices = 5,
      maxOffset = 0.16,
      interval = 2800,
      jitter = 0.35,
      burst = 420,
      edge = 0.035,
      edgeColor,
      trigger = 'loop',
      color,
      onComplete,
      playKey,
      actionRef,
      onPointerEnter,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const gate = useMotionGate(rootRef, true);
    const { run } = useReplay(playKey, actionRef);
    const text = textOf(children);
    const cuts = React.useMemo(() => sliceCuts(slices), [slices]);
    const bands = React.useMemo(() => {
      const lines = [0, ...cuts, 1];
      return lines.slice(0, -1).map((top, i) => ({ top, bottom: lines[i + 1]! }));
    }, [cuts]);
    const anims = React.useRef<Animation[]>([]);
    const count = React.useRef(0);
    const done = useLatest(onComplete);
    const opts = useLatest({ maxOffset, burst, reduced: gate.reduced });

    const stop = React.useCallback(() => cancelAll(anims.current), []);

    const burstNow = React.useCallback(() => {
      const root = rootRef.current;
      const o = opts.current;
      if (!root || o.reduced) return;
      const face = root.querySelector<HTMLElement>('.aui-fx-slice-face');
      const layer = root.querySelector<HTMLElement>('.aui-fx-slice-cuts');
      const list = Array.from(root.querySelectorAll<HTMLElement>('.aui-fx-slice-s'));
      if (!face || !layer || !canAnimate(face)) return;
      stop();
      const L = Math.max(80, o.burst);
      const t = { duration: L };
      const rand = seeded(++count.current * 7919 + 17);
      const max = Math.max(0, o.maxOffset);
      const out: Animation[] = [
        face.animate([{ opacity: 0 }, { opacity: 0 }], t),
        layer.animate([{ opacity: 1 }, { opacity: 1 }], t),
      ];
      // about half the slices move, never none; neighbours tend to go opposite ways
      const moving = list.map(() => rand() < 0.55);
      if (!moving.some(Boolean)) moving[Math.floor(rand() * list.length)] = true;
      let dir = rand() < 0.5 ? -1 : 1;
      list.forEach((s, i) => {
        dir = -dir;
        if (!moving[i]) return;
        const a = dir * max * (0.45 + 0.55 * rand());
        const b = -dir * max * (0.15 + 0.3 * rand());
        const hold = 0.26 + rand() * 0.12;
        out.push(
          s.animate(
            [
              { offset: 0, transform: 'translateX(0)', easing: 'cubic-bezier(0.1, 0.9, 0.2, 1)' },
              { offset: 0.07, transform: `translateX(${a}em)` },
              { offset: hold, transform: `translateX(${a * 0.86}em)`, easing: 'steps(1, end)' },
              { offset: hold + 0.05, transform: `translateX(${b}em)` },
              {
                offset: 0.58,
                transform: `translateX(${b * 0.8}em)`,
                easing: 'cubic-bezier(0.3, 0, 0.1, 1)',
              },
              { offset: 0.72, transform: `translateX(${-a * 0.12}em)`, easing: 'ease-in-out' },
              { offset: 0.86, transform: `translateX(${a * 0.04}em)`, easing: 'ease-out' },
              { offset: 1, transform: 'translateX(0)' },
            ],
            t,
          ),
        );
        const strength = Math.min(1, Math.abs(a) / Math.max(0.001, max));
        const edges = s.querySelector<HTMLElement>('.aui-fx-slice-edges');
        if (edges)
          out.push(
            edges.animate(
              [
                { offset: 0, opacity: 0 },
                { offset: 0.06, opacity: strength },
                { offset: hold, opacity: strength * 0.7 },
                { offset: hold + 0.05, opacity: strength * 0.9 },
                { offset: 0.66, opacity: 0.25 * strength },
                { offset: 0.8, opacity: 0 },
                { offset: 1, opacity: 0 },
              ],
              t,
            ),
          );
      });
      anims.current = out;
      allFinished(out).then(() => {
        if (anims.current !== out) return;
        anims.current = [];
        done.current?.();
      });
    }, [rootRef, opts, stop, done]);

    // a burst is built on the next frame, never inside the click or timer task
    const raf = React.useRef(0);
    const fire = React.useCallback(() => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(burstNow);
    }, [burstNow]);

    // replays (and playKey changes) burst once, whatever the trigger
    React.useEffect(() => {
      if (run > 0) fire();
    }, [run, fire]);

    useGatedInterval(
      trigger === 'loop' && gate.running,
      Math.max(200, interval),
      fire,
      clampNum(jitter, 0, 0.9),
    );
    React.useEffect(() => {
      if (gate.running) return;
      cancelAnimationFrame(raf.current);
      stop();
    }, [gate.running, stop]);
    React.useEffect(
      () => () => {
        cancelAnimationFrame(raf.current);
        stop();
      },
      [stop],
    );

    const e = Math.max(0, edge);
    // the visual layers only change with their inputs: a replay re-renders nothing here
    const visual = React.useMemo(
      () => (
        <span className="aui-fx-slice-stack" aria-hidden="true">
          <span className="aui-fx-slice-face">{text}</span>
          <span className="aui-fx-slice-cuts">
            {bands.map((b, i) => (
              <span
                key={i}
                className="aui-fx-slice-s"
                style={{
                  clipPath: `inset(${i === 0 ? '-0.5em' : `${b.top * 100}%`} -0.5em ${i === bands.length - 1 ? '-0.5em' : `${(1 - b.bottom) * 100}%`} -0.5em)`,
                }}
              >
                <span className="aui-fx-slice-text">{text}</span>
                {e > 0 ? (
                  <span className="aui-fx-slice-edges">
                    {i > 0 ? (
                      <span
                        className="aui-fx-slice-edge"
                        style={{
                          clipPath: `inset(${b.top * 100}% -0.5em calc(${(1 - b.top) * 100}% - ${e}em) -0.5em)`,
                        }}
                      >
                        {text}
                      </span>
                    ) : null}
                    {i < bands.length - 1 ? (
                      <span
                        className="aui-fx-slice-edge"
                        style={{
                          clipPath: `inset(calc(${b.bottom * 100}% - ${e}em) -0.5em ${(1 - b.bottom) * 100}% -0.5em)`,
                        }}
                      >
                        {text}
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </span>
            ))}
          </span>
        </span>
      ),
      [text, bands, e],
    );

    return (
      <TfRoot
        ref={ref}
        fx="aui-fx-slice"
        text={text}
        style={vars({ '--fx-fill': color, '--fx-edge-color': edgeColor }, style)}
        onPointerEnter={(ev) => {
          onPointerEnter?.(ev);
          if (trigger === 'hover' && gate.running) fire();
        }}
        {...props}
      >
        {visual}
      </TfRoot>
    );
  },
);
SliceGlitch.displayName = 'SliceGlitch';
