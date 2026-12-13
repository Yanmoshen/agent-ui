import { Slot, Slottable } from '@radix-ui/react-slot';
import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { chain, clamp, fxVars } from '../text/shared';
import type { HoverElement } from '../hover/shared';
import { RingClip, useRingPool } from '../follow/ripple';
import { reducedNow, type LocalPoint } from '../follow/shared';
import { r2 } from './shared';

export interface ClickRippleProps extends React.HTMLAttributes<HTMLElement> {
  /** The element to render. Default `div`. */
  as?: HoverElement;
  /** Render the single child element (a button, a list row, a card) as the root instead. */
  asChild?: boolean;
  /** Ring colour. Default the theme gold. */
  color?: string;
  /** How long one ring takes to spread and fade, ms. Default 720. */
  duration?: number;
  /** Rings per click, 1–4. Default 2. */
  rings?: number;
  /** Delay between the rings, ms. Default 110. */
  ringDelay?: number;
  /** Ring opacity at its brightest, 0–1. Default 0.7. */
  intensity?: number;
  /** Ring thickness as a fraction of its radius, 0.02–0.4. Default 0.14. */
  thickness?: number;
  /** Always ripple from the centre, wherever the click lands (icon buttons). Default false. */
  centered?: boolean;
  /** A soft gold glow under the finger while the press is held, 0–1 (0: none). Default 0.5. */
  pressGlow?: number;
  /** Rings under the content (`under`, buttons and rows) or over it (`over`, cards with media). Default `under`. */
  placement?: 'under' | 'over';
}

/** Elements that turn Enter / Space into a click themselves. */
const NATIVE = 'button, a[href], input, select, textarea, summary';

/**
 * 点击波纹 — a press spreads two soft gold rings from the point of the click (a brighter one,
 * then a fainter, slower one) over a warm glow that stays under the finger while the press
 * is held and fades on release, all clipped to the element's radius. Keyboard activation
 * (Enter / Space, or a click a screen reader sends) ripples from the centre. Shares the
 * ring pool of HoverRipple: pooled decorative spans animated with the Web Animations API on
 * transform and opacity only, no frame loop. Reduced motion: a soft glow fades in and out.
 */
export const ClickRipple = React.forwardRef<HTMLElement, ClickRippleProps>(
  (
    {
      as,
      asChild,
      color,
      duration = 720,
      rings = 2,
      ringDelay = 110,
      intensity = 0.7,
      thickness = 0.14,
      centered = false,
      pressGlow = 0.5,
      placement = 'under',
      className,
      style,
      children,
      onPointerDown,
      onPointerUp,
      onPointerCancel,
      onPointerLeave,
      onClick,
      onKeyDown,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const pool = useRingPool(rootRef);
    const { clipRef } = pool;
    const pressRef = React.useRef<HTMLSpanElement | null>(null);
    const held = React.useRef<Animation | null>(null);
    const cfg = {
      duration,
      rings,
      ringDelay,
      intensity,
      easing: 'cubic-bezier(0.16, 0.8, 0.3, 1)',
      centered,
      glow: clamp(pressGlow, 0, 1),
    };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });

    const ripple = (p: LocalPoint) => {
      const c = cfgRef.current;
      pool.ripple(c.centered ? pool.centre() : p, c);
    };

    /** The held glow: in under the press point, out on release. */
    const glowIn = (p: LocalPoint) => {
      const el = pressRef.current;
      const c = cfgRef.current;
      const { d } = pool.box.current;
      if (!el || !d || c.glow <= 0 || typeof el.animate !== 'function') return;
      const at = c.centered ? pool.centre() : p;
      // its size follows the rings' (set once per resize in CSS): nothing is laid out per press
      const size = d * 0.32;
      const t = `translate(${r2(at.x - size / 2)}px, ${r2(at.y - size / 2)}px)`;
      held.current?.cancel();
      const reduced = reducedNow();
      held.current = el.animate(
        [
          { transform: `${t} scale(${reduced ? 1 : 0.55})`, opacity: 0 },
          { transform: `${t} scale(1)`, opacity: c.glow * 0.9 },
        ],
        {
          duration: reduced ? 160 : 260,
          easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
          fill: 'forwards',
        },
      );
    };
    const glowOut = () => {
      const el = pressRef.current;
      const a = held.current;
      if (!el || !a) return;
      held.current = null;
      const from = getComputedStyle(el);
      const out = el.animate(
        [
          { transform: from.transform, opacity: from.opacity },
          { transform: from.transform, opacity: 0 },
        ],
        { duration: 460, easing: 'cubic-bezier(0.3, 0, 0.4, 1)', fill: 'forwards' },
      );
      a.cancel();
      out.onfinish = () => out.cancel();
    };

    const local = (e: { clientX: number; clientY: number }) => {
      const r = rootRef.current!.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const down = (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      const p = local(e);
      ripple(p);
      glowIn(p);
    };
    const up = () => glowOut();
    // a click with no pointer behind it (detail 0): Enter / Space on a native control, or a
    // screen reader's activation
    const click = (e: React.MouseEvent<HTMLElement>) => {
      if (e.detail === 0) ripple(pool.centre());
    };
    const key = (e: React.KeyboardEvent<HTMLElement>) => {
      const el = rootRef.current;
      if (!el || e.target !== el || e.repeat) return;
      if (e.key !== 'Enter' && e.key !== ' ') return;
      // native controls click on their own (handled above): only role="button" rows and cards
      if (el.matches(NATIVE)) return;
      ripple(pool.centre());
    };

    const Comp = (asChild ? Slot : (as ?? 'div')) as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-rip aui-fx-crip', className)}
        data-place={placement}
        style={fxVars(
          {
            '--fx-rip-c': color,
            '--fx-rip-t': clamp(thickness, 0.02, 0.4),
          },
          style,
        )}
        onPointerDown={chain(onPointerDown, down)}
        onPointerUp={chain(onPointerUp, up)}
        onPointerCancel={chain(onPointerCancel, up)}
        onPointerLeave={chain(onPointerLeave, up)}
        onClick={chain(onClick, click)}
        onKeyDown={chain(onKeyDown, key)}
        {...props}
      >
        <Slottable>{children}</Slottable>
        <RingClip ref={clipRef}>
          <span ref={pressRef} className="aui-fx-crip-press" />
        </RingClip>
      </Comp>
    );
  },
);
ClickRipple.displayName = 'ClickRipple';
