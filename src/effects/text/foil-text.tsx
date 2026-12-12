import * as React from 'react';
import { useMotionGate } from '../use-motion-gate';
import {
  FxFace,
  FxLayer,
  FxRoot,
  clamp,
  fxVars,
  rampFrom,
  themeRamps,
  useRootRef,
  type TextEffectBaseProps,
} from './shared';

export type FoilPreset = 'deep' | 'light';

export interface FoilTextProps extends TextEffectBaseProps {
  /** Seconds for the highlight band to cross the text once. Default 5. */
  speed?: number;
  /** Angle of the highlight band in degrees (CSS gradient angle). Default 105. */
  angle?: number;
  /** Gold ramp. `deep` (default) runs pale → deep; `light` stays in the pale golds. */
  preset?: FoilPreset;
  /** Custom colour stops, left to right (`'#F9E6AE'` or `'#F9E6AE 30%'`). Overrides `preset`. */
  stops?: string[];
  /** Width of the highlight band, % of the text width (2–50). Default 22. */
  bandWidth?: number;
  /** Highlight colour. Default a warm white that suits the theme. */
  highlight?: string;
  /** Let the band drift. Off: the band rests on the text. Default true. */
  animate?: boolean;
}

/**
 * 烫金流光字 — a metallic foil ramp clipped to the text with a highlight band drifting
 * across it. The ramp is fixed (each spot keeps its shade); only the band moves, as a
 * masked window slid by `transform` (compositor only). Pauses off-screen, in hidden tabs
 * and under reduced motion, where the band rests on the left third.
 */
export const FoilText = React.forwardRef<HTMLElement, FoilTextProps>(
  (
    {
      speed = 5,
      angle = 105,
      preset = 'deep',
      stops,
      bandWidth = 22,
      highlight,
      animate = true,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const { running } = useMotionGate(rootRef, animate);
    const fill = stops?.length ? rampFrom(stops) : themeRamps[preset];
    return (
      <FxRoot
        ref={ref}
        fx="aui-fx-foil"
        stackClassName="aui-fx-sweep-stack"
        data-animate={animate ? '' : undefined}
        data-paused={animate && !running ? '' : undefined}
        style={fxVars(
          {
            '--fx-fill': fill,
            '--fx-speed': `${Math.max(0.1, speed)}s`,
            '--fx-angle': `${angle}deg`,
            '--fx-band': `${clamp(bandWidth, 2, 50)}%`,
            '--fx-hl': highlight,
          },
          style,
        )}
        {...props}
      >
        <FxFace className="aui-fx-clip">{children}</FxFace>
        <FxLayer className="aui-fx-sweep">
          <span className="aui-fx-sweep-text">{children}</span>
        </FxLayer>
      </FxRoot>
    );
  },
);
FoilText.displayName = 'FoilText';
