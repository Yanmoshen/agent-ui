import * as React from 'react';
import { useMotionGate } from '../use-motion-gate';
import {
  EnterRoot,
  Units,
  clampNum,
  unitsOf,
  useLoop,
  useRootRef,
  useSplit,
  vars,
  type LoopProps,
} from './shared';

export interface WaveTextProps extends LoopProps {
  /** Height of the wave, em. Default 0.18. */
  amplitude?: number;
  /** Units per wave cycle: larger is a longer, gentler wave. Default 8. */
  wavelength?: number;
  /** Time one cycle takes at a single unit, ms. Default 1600. */
  speed?: number;
  /** Brighten each unit in step with its height. Default true. */
  glint?: boolean;
  /** Strength of the brightening, 0–1. Default 0.85. */
  glintStrength?: number;
  /** Colour of the brightening. Default a pale gold for the theme. */
  glintColor?: string;
  /** Run the wave. Default true. */
  animate?: boolean;
}

const SWING = 'cubic-bezier(0.37, 0, 0.63, 1)'; // sine-like in and out

/**
 * 波浪字 — a wave runs through the characters without end. Each character bobs by one
 * Web Animation (transform), a fraction of a cycle behind its neighbour; the glint is a
 * pale copy of the character inside it whose opacity rides the same timing, so the crest
 * is the brightest. Pauses off-screen and in hidden tabs; under reduced motion the text
 * stands still.
 */
export const WaveText = React.forwardRef<HTMLElement, WaveTextProps>(
  (
    {
      amplitude = 0.18,
      wavelength = 8,
      speed = 1600,
      glint = true,
      glintStrength = 0.85,
      glintColor,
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
    const amp = Math.max(0, amplitude);
    const wl = Math.max(1, wavelength);
    const cycle = Math.max(100, speed);
    const g = clampNum(glintStrength, 0, 1);
    useLoop({
      enabled: animate && !reduced,
      running,
      playKey,
      config: [text, split, amp, wl, cycle, glint, g].join('|'),
      build: () => {
        const root = rootRef.current;
        const units = unitsOf(root);
        if (!units[0] || typeof units[0].animate !== 'function') return undefined;
        // all phases negative, so the wave is already moving on the first frame
        const timing = (i: number): KeyframeAnimationOptions => ({
          duration: cycle,
          delay: cycle * (i / wl - count - 1),
          iterations: Infinity,
        });
        const out = units.map((el, i) =>
          el.animate(
            [
              { transform: 'translateY(0em)', easing: SWING },
              { transform: `translateY(${-amp}em)`, easing: SWING },
              { transform: 'translateY(0em)' },
            ],
            timing(i),
          ),
        );
        if (glint)
          unitsOf(root, '.aui-fx-wave-glint').forEach((el, i) =>
            out.push(
              el.animate(
                [{ opacity: 0, easing: SWING }, { opacity: g, easing: SWING }, { opacity: 0 }],
                timing(i),
              ),
            ),
          );
        return out;
      },
    });
    return (
      <EnterRoot
        ref={ref}
        fx="aui-fx-wave"
        text={text}
        data-paused={animate && !running ? '' : undefined}
        style={vars({ '--fx-color': color, '--fx-glint-color': glintColor }, style)}
        {...props}
      >
        <span className="aui-fx-split" aria-hidden="true">
          <Units tokens={tokens} overlays={glint ? ['aui-fx-wave-glint'] : undefined} />
        </span>
      </EnterRoot>
    );
  },
);
WaveText.displayName = 'WaveText';
