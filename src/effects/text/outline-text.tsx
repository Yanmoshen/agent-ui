import * as React from 'react';
import { FxFace, FxLayer, FxRoot, fxVars, themeRamps, type TextEffectBaseProps } from './shared';

export interface OutlineTextProps extends TextEffectBaseProps {
  /** Stroke width in px. Default 1.5. */
  strokeWidth?: number;
  /** Stroke colour. Default the theme gold. Ignored when `strokeGradient` is set. */
  strokeColor?: string;
  /**
   * Paint the stroke with a gradient: `true` for the theme gold ramp, or any CSS gradient.
   * A gradient stroke needs a solid inside, so the letters are filled with `hollowColor`.
   */
  strokeGradient?: boolean | string;
  /** Inside colour when the stroke is a gradient. Default the page colour. */
  hollowColor?: string;
  /** Fill the letters on hover / keyboard focus, sweeping left to right. Default false. */
  fillOnHover?: boolean;
  /** Seconds the fill sweep takes. Default 0.6. */
  fillDuration?: number;
  /** Fill used by the hover sweep: a colour or gradient. Default the theme gold ramp. */
  fill?: string;
}

/**
 * 空心描边字 — hollow letters drawn by their stroke. With `fillOnHover` a gold fill sweeps
 * in from the left: a decorative copy inside a clip that slides by `transform` only.
 */
export const OutlineText = React.forwardRef<HTMLElement, OutlineTextProps>(
  (
    {
      strokeWidth = 1.5,
      strokeColor,
      strokeGradient = false,
      hollowColor,
      fillOnHover = false,
      fillDuration = 0.6,
      fill,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const gradient =
      strokeGradient === true
        ? themeRamps.deep
        : typeof strokeGradient === 'string'
          ? strokeGradient
          : undefined;
    return (
      <FxRoot
        ref={ref}
        fx="aui-fx-outline"
        data-gradient={gradient ? '' : undefined}
        data-fill={fillOnHover ? '' : undefined}
        style={fxVars(
          {
            '--fx-sw': `${Math.max(0, strokeWidth)}px`,
            '--fx-stroke': strokeColor,
            '--fx-stroke-grad': gradient,
            '--fx-hollow': hollowColor,
            '--fx-dur': `${Math.max(0, fillDuration)}s`,
            '--fx-fill': fill,
          },
          style,
        )}
        {...props}
      >
        <FxFace className="aui-fx-outline-face">{children}</FxFace>
        {fillOnHover ? (
          <FxLayer className="aui-fx-outline-fill">
            <span className="aui-fx-outline-fill-text aui-fx-clip">{children}</span>
          </FxLayer>
        ) : null}
      </FxRoot>
    );
  },
);
OutlineText.displayName = 'OutlineText';
