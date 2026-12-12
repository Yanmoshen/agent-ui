import { cva } from 'class-variance-authority';
import * as React from 'react';
import { EmbossFilter } from './relief-filter';
import { FxFace, FxRoot, fxVars, useFxId, type TextEffectBaseProps } from './shared';

export type EmbossMaterial = 'paper' | 'gold';

const embossVariants = cva('aui-fx-emboss', {
  variants: {
    material: { paper: 'aui-fx-emboss-paper', gold: 'aui-fx-emboss-gold' },
  },
  defaultVariants: { material: 'paper' },
});

export interface EmbossTextProps extends TextEffectBaseProps {
  /** Height of the relief in px. Default 2. */
  height?: number;
  /** Where the light comes from, in degrees: 0 top, 90 right, 315 top-left (default). */
  lightAngle?: number;
  /** Softness of the bevel, in px. Default 1. */
  softness?: number;
  /** `paper` (blind emboss, the letters in the paper's own colour) or `gold`. Default paper. */
  material?: EmbossMaterial;
  /** Fill of the letters: a colour or gradient. Overrides the material default. */
  fill?: string;
  /** Bevel highlight colour. Default from the material and theme. */
  highlightColor?: string;
  /** Bevel shade colour. Default from the material and theme. */
  shadowColor?: string;
  /** Drop shadow colour. Default from the theme. */
  dropColor?: string;
}

/**
 * 浮雕字 — raised letters lit from the top-left: bright bevel on the lit edges, shade on
 * the far ones and a soft drop shadow. An SVG filter on the real text; static.
 */
export const EmbossText = React.forwardRef<HTMLElement, EmbossTextProps>(
  (
    {
      height = 2,
      lightAngle = 315,
      softness = 1,
      material = 'paper',
      fill,
      highlightColor,
      shadowColor,
      dropColor,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const id = useFxId('aui-emboss');
    return (
      <FxRoot
        ref={ref}
        fx={embossVariants({ material })}
        className={className}
        before={
          <EmbossFilter
            id={id}
            height={Math.max(0, height)}
            lightAngle={lightAngle}
            blur={Math.max(0, softness)}
          />
        }
        style={fxVars(
          {
            '--fx-fill': fill,
            '--fx-light': highlightColor,
            '--fx-shade': shadowColor,
            '--fx-drop': dropColor,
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
EmbossText.displayName = 'EmbossText';
