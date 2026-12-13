import { Slot, Slottable } from '@radix-ui/react-slot';
import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { chain, clamp, fxVars } from '../text/shared';
import type { HoverElement } from '../hover/shared';
import { RingClip, useRingPool } from './ripple';
import { FX_ROOT, focusVisible, type LocalPoint } from './shared';

export type RippleOn = 'enter' | 'click' | 'both';

export interface HoverRippleProps extends React.HTMLAttributes<HTMLElement> {
  /** The element to render. Default `div`. */
  as?: HoverElement;
  /** Render the single child element (a button, a card) as the root instead. */
  asChild?: boolean;
  /** Ring colour. Default the theme gold. */
  color?: string;
  /** How long one ring takes to spread and fade, ms. Default 900. */
  duration?: number;
  /** Rings per ripple. Default 2. */
  rings?: number;
  /** Delay between the rings of one ripple, ms. Default 130. */
  ringDelay?: number;
  /** Ring opacity at its brightest, 0–1. Default 0.6. */
  intensity?: number;
  /** Ring thickness as a fraction of its radius, 0.02–0.4. Default 0.1. */
  thickness?: number;
  /** When it ripples: the pointer coming in, a click, or both. Default `both`. */
  on?: RippleOn;
  /** Rings under the content (`under`, for buttons) or over it (`over`, for cards with media). Default `under`. */
  placement?: 'under' | 'over';
}

/**
 * 波纹 — a soft gold ring spreads from the point where the pointer came in (and from the
 * point of a click or tap), followed by a second, fainter one, clipped to the element's
 * radius. Each ring is a pooled, decorative span animated with the Web Animations API on
 * transform and opacity only (the compositor runs it; no frame loop); its size is set once
 * per resize. Keyboard focus and Enter / Space ripple from the centre. Reduced motion: a
 * soft glow fades in and out where the ring would start.
 */
export const HoverRipple = React.forwardRef<HTMLElement, HoverRippleProps>(
  (
    {
      as,
      asChild,
      color,
      duration = 900,
      rings = 2,
      ringDelay = 130,
      intensity = 0.6,
      thickness = 0.1,
      on = 'both',
      placement = 'under',
      className,
      style,
      children,
      onPointerEnter,
      onPointerDown,
      onKeyDown,
      onFocus,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const pool = useRingPool(rootRef);
    const { clipRef } = pool;
    const cfg = { duration, rings, ringDelay, intensity };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });
    const ripple = (p: LocalPoint) => pool.ripple(p, cfgRef.current);

    const local = (e: { clientX: number; clientY: number }) => {
      const r = rootRef.current!.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const centre = pool.centre;
    const enters = on === 'enter' || on === 'both';
    const clicks = on === 'click' || on === 'both';

    const enter = (e: React.PointerEvent<HTMLElement>) => {
      if (enters && e.pointerType !== 'touch') ripple(local(e));
    };
    const down = (e: React.PointerEvent<HTMLElement>) => {
      // a touch press ripples whatever `on` says: it is the only hover a finger has
      if (clicks || e.pointerType === 'touch') ripple(local(e));
    };
    const key = (e: React.KeyboardEvent<HTMLElement>) => {
      if (clicks && !e.repeat && (e.key === 'Enter' || e.key === ' ')) ripple(centre());
    };
    const focus = (e: React.FocusEvent<HTMLElement>) => {
      if (enters && e.target === rootRef.current && focusVisible(e.target)) ripple(centre());
    };

    const Comp = (asChild ? Slot : (as ?? 'div')) as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn(FX_ROOT, 'aui-fx-rip', className)}
        data-place={placement}
        style={fxVars(
          {
            '--fx-rip-c': color,
            '--fx-rip-t': clamp(thickness, 0.02, 0.4),
          },
          style,
        )}
        onPointerEnter={chain(onPointerEnter, enter)}
        onPointerDown={chain(onPointerDown, down)}
        onKeyDown={chain(onKeyDown, key)}
        onFocus={chain(onFocus, focus)}
        {...props}
      >
        <Slottable>{children}</Slottable>
        <RingClip ref={clipRef} />
      </Comp>
    );
  },
);
HoverRipple.displayName = 'HoverRipple';
