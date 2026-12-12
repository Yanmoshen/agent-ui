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

export interface ExtrudeTextProps extends TextEffectBaseProps {
  /** Thickness in 1px layers. Default 8. */
  depth?: number;
  /** Direction the block extends toward, in degrees: 0 up, 90 right, 135 down-right (default). */
  direction?: number;
  /** Colour of the sides; each layer further back is a little darker. Default deep gold. */
  sideColor?: string;
  /** How much darker the back layer is than the front one, 0–1. Default 0.45. */
  sideShade?: number;
  /** Face fill: a colour or gradient. Default the theme gold ramp. */
  fill?: string;
  /** Soft shadow under the block. Default a theme shadow; `'none'` turns it off. */
  dropColor?: string;
  /** Tilt slightly toward the pointer's side on hover (transform only). Default false. */
  tiltOnHover?: boolean;
  /** Tilt in degrees. Default 10. */
  tiltAngle?: number;
  /** Perspective distance for the tilt, px. Default 600. */
  perspective?: number;
}

/** Text-shadow stack for the sides; static, so it is computed once per prop change. */
export function extrudeShadow(depth: number, direction: number, shade: number, drop?: string) {
  const v = angleVector(direction);
  const n = Math.round(clamp(depth, 0, 60));
  const parts: string[] = [];
  for (let i = 1; i <= n; i++) {
    const dark = Math.round((n > 1 ? (i - 1) / (n - 1) : 0) * shade * 100);
    parts.push(
      `${(v.x * i).toFixed(2)}px ${(v.y * i).toFixed(2)}px 0 color-mix(in srgb, var(--fx-side, var(--aui-fx-side)) ${100 - dark}%, #000)`,
    );
  }
  if (drop !== 'none' && n > 0) {
    const d = n + 2;
    parts.push(
      `${(v.x * d).toFixed(2)}px ${(v.y * d + 2).toFixed(2)}px ${Math.max(4, n)}px ${drop ?? 'var(--aui-fx-drop)'}`,
    );
  }
  return parts.length ? parts.join(', ') : 'none';
}

/**
 * 立体厚度字 — a gold face over a stack of 1px layers that darken toward the back, so the
 * letters read as a solid block. The sides are one decorative copy carrying a text-shadow
 * stack; the hover tilt moves the whole stack by `transform`.
 */
export const ExtrudeText = React.forwardRef<HTMLElement, ExtrudeTextProps>(
  (
    {
      depth = 8,
      direction = 135,
      sideColor,
      sideShade = 0.45,
      fill,
      dropColor,
      tiltOnHover = false,
      tiltAngle = 10,
      perspective = 600,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const shadow = React.useMemo(
      () => extrudeShadow(depth, direction, clamp(sideShade, 0, 1), dropColor),
      [depth, direction, sideShade, dropColor],
    );
    const v = angleVector(direction);
    return (
      <FxRoot
        ref={ref}
        fx="aui-fx-extrude"
        data-tilt={tiltOnHover ? '' : undefined}
        style={fxVars(
          {
            '--fx-side': sideColor,
            '--fx-fill': fill,
            '--fx-shadow': shadow,
            '--fx-persp': `${Math.max(50, perspective)}px`,
            // turn so the sides show more: rotate about the axes against the extrusion
            '--fx-rx': `${(v.y * tiltAngle).toFixed(2)}deg`,
            '--fx-ry': `${(-v.x * tiltAngle).toFixed(2)}deg`,
          },
          style,
        )}
        {...props}
      >
        <FxLayer className="aui-fx-extrude-sides">{children}</FxLayer>
        <FxFace className="aui-fx-clip">{children}</FxFace>
      </FxRoot>
    );
  },
);
ExtrudeText.displayName = 'ExtrudeText';
