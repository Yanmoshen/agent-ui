import * as React from 'react';
import { DebossFilter } from './relief-filter';
import { FxFace, FxRoot, fxVars, themeRamps, useFxId, type TextEffectBaseProps } from './shared';

export interface DebossTextProps extends TextEffectBaseProps {
  /** How deep the letters are pressed, in px. Default 2. */
  depth?: number;
  /** Where the light comes from, in degrees: 0 top, 90 right, 315 top-left (default). */
  lightAngle?: number;
  /** Softness of the inner shadow, in px. Default 1.2. */
  softness?: number;
  /** Lay foil inside the pressed letters. Default false (bare paper). */
  foil?: boolean;
  /** Fill of the pressed letters: a colour or gradient. Overrides the paper / foil default. */
  fill?: string;
  /** Inner shadow colour. Default a theme shade. */
  shadowColor?: string;
  /** Colour of the lit lip on the far edge. Default a theme highlight. */
  highlightColor?: string;
}

/**
 * 烫印凹字 — letters pressed into the paper: a shadow falls inside the edges facing the
 * light and the far rim catches it. An SVG filter on the real text draws both, so foil
 * inside the letters takes the same relief. Static: nothing animates.
 */
export const DebossText = React.forwardRef<HTMLElement, DebossTextProps>(
  (
    {
      depth = 2,
      lightAngle = 315,
      softness = 1.2,
      foil = false,
      fill,
      shadowColor,
      highlightColor,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const id = useFxId('aui-deboss');
    return (
      <FxRoot
        ref={ref}
        fx="aui-fx-deboss"
        data-foil={foil ? '' : undefined}
        before={
          <DebossFilter
            id={id}
            depth={Math.max(0, depth)}
            lightAngle={lightAngle}
            blur={Math.max(0, softness)}
          />
        }
        style={fxVars(
          {
            '--fx-fill': fill ?? (foil ? themeRamps.deep : undefined),
            '--fx-shade': shadowColor,
            '--fx-light': highlightColor,
            '--fx-filter': `url(#${id})`,
          },
          style,
        )}
        {...props}
      >
        <FxFace className="aui-fx-clip aui-fx-relief">{children}</FxFace>
      </FxRoot>
    );
  },
);
DebossText.displayName = 'DebossText';
