import * as React from 'react';
import { rampFrom } from '../text/shared';
import { Deco, HoverRoot, ms, px, type HoverBaseProps } from './shared';

export interface GoldEdgeGlowProps extends HoverBaseProps {
  /** Width of the foil rim, px. Default 1.5. */
  rimWidth?: number;
  /** Size of the soft outer glow, px. Default 18. */
  glow?: number;
  /** Rim colour ramp (drawn at 135°, its highlight drifts on hover). Default the theme foil. */
  stops?: string[];
  /** Glow colour. Default a soft theme gold. */
  glowColor?: string;
  /** Enter duration, ms. Default 420. */
  duration?: number;
}

/**
 * 金边亮起 — a thin gold foil rim fades in round the card with a soft outer glow and a warm
 * haze just inside the edge; the rim's highlight drifts a little along it as it lights.
 * The rim is a masked layer over the card, not a border, so nothing moves. The glow sits
 * outside the root: keep `overflow: hidden` off it.
 */
export const GoldEdgeGlow = React.forwardRef<HTMLElement, GoldEdgeGlowProps>(
  ({ rimWidth = 1.5, glow = 18, stops, glowColor, duration = 420, children, ...props }, ref) => (
    <HoverRoot
      ref={ref}
      fx="aui-fx-edge"
      vars={{
        '--fx-rim': px(Math.max(0.5, rimWidth)),
        '--fx-glow': px(Math.max(0, glow)),
        '--fx-ramp': stops?.length ? rampFrom(stops, 135) : undefined,
        '--fx-glow-c': glowColor,
        '--fx-dur': ms(duration),
      }}
      before={<Deco className="aui-fx-edge-glow" />}
      after={<Deco className="aui-fx-edge-rim" />}
      {...props}
    >
      {children}
    </HoverRoot>
  ),
);
GoldEdgeGlow.displayName = 'GoldEdgeGlow';
