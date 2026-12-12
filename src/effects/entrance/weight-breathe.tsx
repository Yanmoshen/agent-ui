import * as React from 'react';
import { useMotionGate } from '../use-motion-gate';
import {
  EnterRoot,
  Units,
  clampNum,
  useRootRef,
  useSplit,
  vars,
  unitsOf,
  useLoop,
  type LoopProps,
} from './shared';

export interface WeightBreatheProps extends LoopProps {
  /** The thin end: the real font weight the text is set in (100–900). Default 300. */
  minWeight?: number;
  /** The bold end the breath reaches, as a weight look (100–1000). Default 800. */
  maxWeight?: number;
  /** Time of one breath (thin → bold → thin), ms. Default 3200. */
  speed?: number;
  /** Let the breath travel across the characters as a wave. Default false. */
  wave?: boolean;
  /** With `wave`: characters one breath spans; larger is a slower-moving wave. Default 10. */
  waveSpread?: number;
  /** Stroke added per 100 weight units, em. Tune it to the font. Default 0.012. */
  strokePerWeight?: number;
  /** Run the breath. Default true. */
  animate?: boolean;
}

/** Stroke width (em) that makes `min` look like `max`. */
export function weightStroke(min: number, max: number, perHundred = 0.012) {
  return Math.round(Math.max(0, max - min) * perHundred * 10) / 1000;
}

const OVERLAYS = ['aui-fx-weight-half', 'aui-fx-weight-full'];

/**
 * 可变字重呼吸 — the text slowly breathes between a thin and a bold look. Animating
 * `font-weight` (or a stroke width) would lay the text out again every frame, so the text
 * keeps one real weight (`minWeight`) and two copies of each character sit over it with
 * a fixed stroke in the text colour, half and full of the bold look's extra thickness;
 * their opacity rises and falls in turn (Web Animations). Only opacity animates, and every
 * copy is the same glyph, so Latin and CJK line up exactly. With `wave` each character
 * breathes a little after its neighbour. Pauses off-screen and in hidden tabs; under
 * reduced motion the text rests at `minWeight`.
 */
export const WeightBreathe = React.forwardRef<HTMLElement, WeightBreatheProps>(
  (
    {
      minWeight = 300,
      maxWeight = 800,
      speed = 3200,
      wave = false,
      waveSpread = 10,
      strokePerWeight = 0.012,
      animate = true,
      split = 'char',
      color,
      playKey,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const { text, tokens, count } = useSplit(children, split);
    const { running, reduced } = useMotionGate(rootRef, animate);
    const weight = clampNum(minWeight, 100, 900);
    const cycle = Math.max(200, speed);
    const spread = Math.max(1, waveSpread);
    useLoop({
      enabled: animate && !reduced,
      running,
      playKey,
      config: [text, split, cycle, wave, spread].join('|'),
      build: () => {
        const root = rootRef.current;
        const half = unitsOf(root, '.aui-fx-weight-half');
        const full = unitsOf(root, '.aui-fx-weight-full');
        if (!half[0] || typeof half[0].animate !== 'function') return undefined;
        // thin → half stroke → full stroke → half → thin
        const timing = (i: number): KeyframeAnimationOptions => ({
          duration: cycle,
          delay: wave ? cycle * (i / spread - count - 1) : 0,
          iterations: Infinity,
          easing: 'ease-in-out',
        });
        return [
          ...half.map((el, i) =>
            el.animate(
              [
                { opacity: 0 },
                { opacity: 1, offset: 0.25 },
                { opacity: 1, offset: 0.75 },
                { opacity: 0 },
              ],
              timing(i),
            ),
          ),
          ...full.map((el, i) =>
            el.animate(
              [
                { opacity: 0 },
                { opacity: 0, offset: 0.25 },
                { opacity: 1, offset: 0.5 },
                { opacity: 0, offset: 0.75 },
                { opacity: 0 },
              ],
              timing(i),
            ),
          ),
        ];
      },
    });
    return (
      <EnterRoot
        ref={ref}
        fx="aui-fx-weight"
        text={text}
        data-paused={animate && !running ? '' : undefined}
        style={vars(
          {
            '--fx-color': color,
            '--fx-sw-max': `${weightStroke(weight, clampNum(maxWeight, 100, 1000), strokePerWeight)}em`,
            fontWeight: weight,
          },
          style,
        )}
        {...props}
      >
        <span className="aui-fx-split" aria-hidden="true">
          <Units tokens={tokens} overlays={OVERLAYS} />
        </span>
      </EnterRoot>
    );
  },
);
WeightBreathe.displayName = 'WeightBreathe';
