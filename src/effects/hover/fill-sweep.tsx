import * as React from 'react';
import { rampFrom } from '../text/shared';
import { Deco, HoverRoot, ms, px, type HoverBaseProps } from './shared';

export type FillDirection = 'left' | 'right' | 'up' | 'down';

export interface FillSweepProps extends HoverBaseProps {
  /** The side the fill comes in from (it leaves through the opposite one). Default `left`. */
  direction?: FillDirection;
  /** Fill duration, ms (leaving takes a quarter longer). Default 520. */
  duration?: number;
  /** Fill ramp, deepening along the sweep. Default the deep gold ramp. */
  stops?: string[];
  /** Text and icon colour on the fill. Default the ink for gold surfaces. */
  ink?: string;
  /** Width of the bright leading edge while the fill grows, px; 0 for none. Default 22. */
  edge?: number;
}

const ANGLE: Record<FillDirection, number> = { left: 90, right: 90, up: 0, down: 180 };

/**
 * 背景从左填满 — the deep gold ramp fills the surface from one side behind a bright leading
 * edge; the ramp stays put and deepens toward the far side, and the text and icons turn
 * to the ink colour exactly where the fill has passed (an ink copy of the content travels
 * inside the fill, laid out like the real one). Leaving, the fill slides out through the
 * far side. Give the root its rest look (a soft fill or none) and padding.
 */
export const FillSweep = React.forwardRef<HTMLElement, FillSweepProps>(
  (
    { direction = 'left', duration = 520, stops, ink, edge = 22, asChild, children, ...props },
    ref,
  ) => {
    // with asChild the content to copy is the child's own children
    const content =
      asChild && React.isValidElement<{ children?: React.ReactNode }>(children)
        ? children.props.children
        : children;
    return (
      <HoverRoot
        ref={ref}
        fx="aui-fx-fill"
        data-dir={direction}
        asChild={asChild}
        vars={{
          '--fx-dur': ms(duration),
          '--fx-ramp': stops?.length ? rampFrom(stops, ANGLE[direction]) : undefined,
          '--fx-ink': ink,
          '--fx-edge-w': px(Math.max(0, edge)),
        }}
        after={
          <Deco className="aui-fx-fill-layer" inert>
            {edge > 0 ? <span className="aui-fx-fill-edge" /> : null}
            {content}
          </Deco>
        }
        {...props}
      >
        {children}
      </HoverRoot>
    );
  },
);
FillSweep.displayName = 'FillSweep';
