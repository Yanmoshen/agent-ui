import * as React from 'react';
import {
  FxFace,
  FxLayer,
  FxRoot,
  angleVector,
  clamp,
  fxVars,
  type TextEffectBaseProps,
} from './shared';

export interface LongShadowTextProps extends TextEffectBaseProps {
  /** Shadow length in px. Default 60. */
  length?: number;
  /** Direction the shadow falls, in degrees: 0 up, 90 right, 135 down-right (default). */
  angle?: number;
  /** Shadow colour. Default a theme shade. */
  shadowColor?: string;
  /** Fade the shadow out toward its end. Default true. */
  fade?: boolean;
  /** Face fill: a colour or gradient. Default the theme gold ramp. */
  fill?: string;
}

/** Text-shadow stack for a flat long shadow: one 1px step per pixel of length. */
export function longShadow(length: number, angle: number, fade: boolean) {
  const v = angleVector(angle);
  const n = Math.round(clamp(length, 0, 240));
  const parts: string[] = [];
  for (let i = 1; i <= n; i++) {
    const alpha = fade ? Math.round((1 - (i - 1) / n) * 1000) / 10 : 100;
    parts.push(
      `${(v.x * i).toFixed(2)}px ${(v.y * i).toFixed(2)}px 0 color-mix(in srgb, var(--fx-long, var(--aui-fx-long)) ${alpha}%, transparent)`,
    );
  }
  return parts.length ? parts.join(', ') : 'none';
}

/**
 * 长投影字 — a flat shadow running off at 45° (or any angle), fading toward its end. One
 * decorative copy carries the shadow stack behind the real text. Static.
 */
export const LongShadowText = React.forwardRef<HTMLElement, LongShadowTextProps>(
  (
    { length = 60, angle = 135, shadowColor, fade = true, fill, style, children, ...props },
    ref,
  ) => {
    const shadow = React.useMemo(() => longShadow(length, angle, fade), [length, angle, fade]);
    return (
      <FxRoot
        ref={ref}
        fx="aui-fx-long"
        style={fxVars(
          { '--fx-long': shadowColor, '--fx-fill': fill, '--fx-shadow': shadow },
          style,
        )}
        {...props}
      >
        <FxLayer className="aui-fx-long-shadow">{children}</FxLayer>
        <FxFace className="aui-fx-clip">{children}</FxFace>
      </FxRoot>
    );
  },
);
LongShadowText.displayName = 'LongShadowText';
