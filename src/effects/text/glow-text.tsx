import * as React from 'react';
import { useMotionGate } from '../use-motion-gate';
import {
  FxFace,
  FxLayer,
  FxRoot,
  clamp,
  fxVars,
  useRootRef,
  type TextEffectBaseProps,
} from './shared';

export interface GlowTextProps extends TextEffectBaseProps {
  /** Glow strength, 0–1 (opacity of the halo). Default 0.85. */
  intensity?: number;
  /** Glow radius in px; the halo layers reach 0.25×, 0.5×, 1× and 2× of it. Default 16. */
  radius?: number;
  /** Glow colour. Default warm gold for the theme. */
  color?: string;
  /** Text fill: a colour or gradient. Default the theme gold ramp. */
  fill?: string;
  /** Slowly breathe the glow in and out. Default false. */
  breathe?: boolean;
  /** Seconds per breath. Default 3.2. */
  breatheSpeed?: number;
  /** How far the glow fades at the bottom of a breath, 0–1. Default 0.55. */
  breatheDepth?: number;
}

/**
 * 金色辉光字 — the text over a layered warm halo (four text-shadows on a decorative copy).
 * Breathing animates only the halo's opacity. Pauses off-screen, in hidden tabs and under
 * reduced motion (the halo then stays at full strength).
 */
export const GlowText = React.forwardRef<HTMLElement, GlowTextProps>(
  (
    {
      intensity = 0.85,
      radius = 16,
      color,
      fill,
      breathe = false,
      breatheSpeed = 3.2,
      breatheDepth = 0.55,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const { running } = useMotionGate(rootRef, breathe);
    return (
      <FxRoot
        ref={ref}
        fx="aui-fx-glow"
        data-breathe={breathe ? '' : undefined}
        data-paused={breathe && !running ? '' : undefined}
        style={fxVars(
          {
            '--fx-glow': color,
            '--fx-fill': fill,
            '--fx-i': clamp(intensity, 0, 1),
            '--fx-r': `${Math.max(0, radius)}px`,
            '--fx-speed': `${Math.max(0.2, breatheSpeed)}s`,
            '--fx-depth': clamp(breatheDepth, 0, 1),
          },
          style,
        )}
        {...props}
      >
        <FxLayer className="aui-fx-glow-halo">{children}</FxLayer>
        <FxFace className="aui-fx-clip">{children}</FxFace>
      </FxRoot>
    );
  },
);
GlowText.displayName = 'GlowText';
