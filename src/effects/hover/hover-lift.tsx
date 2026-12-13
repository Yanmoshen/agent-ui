import * as React from 'react';
import { Deco, HoverRoot, ms, px, type HoverBaseProps } from './shared';

export interface HoverLiftProps extends HoverBaseProps {
  /** How far the card rises, px. Default 6. */
  lift?: number;
  /** Depth of the hover shadow: 0 none, 1 default, 2 deep and wide. Default 1. */
  depth?: number;
  /** A faint gold sheen and a foil line along the top edge. Default true. */
  sheen?: boolean;
  /** Enter duration, ms (leaving takes a quarter longer). Default 360. */
  duration?: number;
}

/**
 * 卡片上浮 — the card rises a few px; a tight contact shadow and a wide soft one fade in
 * one after the other, so the shadow grows softer and wider in layers, and a faint gold
 * sheen with a foil line appears along the top edge. Keep `overflow: hidden` off the root
 * (the shadows sit outside it); round the media inside instead.
 */
export const HoverLift = React.forwardRef<HTMLElement, HoverLiftProps>(
  ({ lift = 6, depth = 1, sheen = true, duration = 360, children, ...props }, ref) => (
    <HoverRoot
      ref={ref}
      fx="aui-fx-lift"
      vars={{
        '--fx-lift': px(Math.max(0, lift)),
        '--fx-depth': Math.max(0, depth),
        '--fx-dur': ms(duration),
      }}
      before={
        <Deco className="aui-fx-lift-shadow">
          <span className="aui-fx-lift-near" />
          <span className="aui-fx-lift-far" />
        </Deco>
      }
      after={
        sheen ? (
          <Deco className="aui-fx-lift-sheen">
            <span className="aui-fx-lift-line" />
          </Deco>
        ) : null
      }
      {...props}
    >
      {children}
    </HoverRoot>
  ),
);
HoverLift.displayName = 'HoverLift';
