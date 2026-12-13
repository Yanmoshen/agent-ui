import * as React from 'react';
import { clamp } from '../text/shared';
import { HoverRoot, ms, px, type HoverBaseProps } from './shared';

export type UnderlineOrigin = 'left' | 'center';

export interface UnderlineDrawProps extends HoverBaseProps {
  /** Line thickness, px. Default 2. */
  thickness?: number;
  /** Gap below the text, px. Default 2. */
  offset?: number;
  /** Where the line starts drawing. It always retracts to the right. Default `left`. */
  origin?: UnderlineOrigin;
  /** Draw duration, ms (retracting takes a quarter longer). Default 420. */
  duration?: number;
  /** Ramp ends, start to end of the text. Default the theme gold. */
  from?: string;
  to?: string;
  /** Soft halo under the line, 0–1. Default 1 (the theme's). */
  halo?: number;
}

/**
 * 下划线画出 — a gold underline draws from the left (or the centre) on hover and retracts
 * toward the right on leave. It is a background on the inline text, so it follows the
 * text across line breaks, drawing line by line; the ramp is fixed along the text. Renders
 * a `span`; use `asChild` to put it on a link.
 */
export const UnderlineDraw = React.forwardRef<HTMLElement, UnderlineDrawProps>(
  (
    {
      thickness = 2,
      offset = 2,
      origin = 'left',
      duration = 420,
      from,
      to,
      halo = 1,
      children,
      ...props
    },
    ref,
  ) => {
    const h = clamp(halo, 0, 1);
    return (
      <HoverRoot
        ref={ref}
        fx="aui-fx-ul"
        defaultAs="span"
        data-origin={origin}
        vars={{
          '--fx-ul-th': px(Math.max(0.5, thickness)),
          '--fx-ul-off': px(Math.max(0, offset)),
          '--fx-dur': ms(duration),
          '--fx-ul-from': from,
          '--fx-ul-to': to,
          '--fx-ul-halo':
            h === 1
              ? undefined
              : `color-mix(in srgb, var(--aui-fx-ul-halo) ${Math.round(h * 100)}%, transparent)`,
        }}
        {...props}
      >
        {children}
      </HoverRoot>
    );
  },
);
UnderlineDraw.displayName = 'UnderlineDraw';
