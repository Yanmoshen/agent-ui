import * as React from 'react';
import { clamp } from '../text/shared';
import { Deco, HoverRoot, ms, type HoverBaseProps } from './shared';

export interface ShineSweepProps extends HoverBaseProps {
  /** Tilt of the band from vertical, degrees. Default 20. */
  angle?: number;
  /** Band width, % of the surface width. Default 36. */
  width?: number;
  /** How long one sweep takes, ms. Default 850. */
  duration?: number;
  /** Strength of the band and the warm glow, 0–1. Default 0.85. */
  intensity?: number;
  /** Band colours: the soft gold edges and the bright core. Default the theme's. */
  color?: string;
  coreColor?: string;
}

/**
 * 按钮扫光 — a diagonal gold-white band crosses the surface once per hover, clipped to its
 * radius, while a warm glow lifts the top of the surface. Leaving fades the band where it
 * is (it never runs back), then it returns to the start unseen. Wrap a button or card
 * (`asChild`); the root clips its content to its own radius.
 */
export const ShineSweep = React.forwardRef<HTMLElement, ShineSweepProps>(
  (
    {
      angle = 20,
      width = 36,
      duration = 850,
      intensity = 0.85,
      color,
      coreColor,
      children,
      ...props
    },
    ref,
  ) => (
    <HoverRoot
      ref={ref}
      fx="aui-fx-ss"
      vars={{
        '--fx-angle': `${clamp(angle, -60, 60)}deg`,
        '--fx-w': `${clamp(width, 4, 100)}%`,
        '--fx-dur': ms(duration),
        '--fx-i': clamp(intensity, 0, 1),
        '--fx-ss-gold': color,
        '--fx-ss-core': coreColor,
      }}
      after={
        <>
          <Deco className="aui-fx-ss-glow" />
          <Deco className="aui-fx-ss-track">
            <span className="aui-fx-ss-band" />
          </Deco>
        </>
      }
      {...props}
    >
      {children}
    </HoverRoot>
  ),
);
ShineSweep.displayName = 'ShineSweep';
