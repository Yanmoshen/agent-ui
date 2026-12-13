import { Slot, Slottable } from '@radix-ui/react-slot';
import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { chain, clamp, fxVars } from '../text/shared';
import type { HoverElement } from '../hover/shared';
import { FX_ROOT, focusVisible, r2, reducedNow, type LocalPoint } from './shared';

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

const POOL = 8;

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
    const clipRef = React.useRef<HTMLSpanElement | null>(null);
    const st = React.useRef({ next: 0, w: 0, h: 0, d: 0 });
    const cfg = { duration, rings, ringDelay, intensity };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });

    // the rings' size: twice the diagonal, so a ring from a corner still covers the box
    React.useLayoutEffect(() => {
      const el = rootRef.current;
      if (!el) return;
      const measure = () => {
        const s = st.current;
        s.w = el.offsetWidth;
        s.h = el.offsetHeight;
        s.d = Math.ceil(2 * Math.hypot(s.w, s.h)) + 2;
        el.style.setProperty('--fx-rd', `${s.d}px`);
      };
      if (typeof ResizeObserver === 'undefined') {
        measure();
        return;
      }
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    const ripple = (p: LocalPoint) => {
      const clip = clipRef.current;
      const s = st.current;
      if (!clip || !s.d) return;
      const c = cfgRef.current;
      const reduced = reducedNow();
      const n = clamp(Math.round(c.rings), 1, 4);
      const spans = clip.children;
      // the ring's radius only needs to reach the farthest corner from the point
      const far = Math.max(
        Math.hypot(p.x, p.y),
        Math.hypot(s.w - p.x, p.y),
        Math.hypot(p.x, s.h - p.y),
        Math.hypot(s.w - p.x, s.h - p.y),
      );
      const end = clamp((far * 2.15) / s.d, 0.05, 1);
      const at = `translate(${r2(p.x - s.d / 2)}px, ${r2(p.y - s.d / 2)}px)`;
      const peak = clamp(c.intensity, 0, 1);
      for (let k = 0; k < n; k++) {
        const span = spans[s.next % spans.length] as HTMLElement | undefined;
        s.next++;
        if (!span || typeof span.animate !== 'function') continue;
        span.getAnimations?.().forEach((a) => a.cancel());
        const fade = k === 0 ? 1 : 0.55;
        const frames: Keyframe[] = reduced
          ? [
              { transform: `${at} scale(${r2(end * 0.4)})`, opacity: 0 },
              { opacity: peak * 0.6, offset: 0.3 },
              { transform: `${at} scale(${r2(end * 0.4)})`, opacity: 0 },
            ]
          : [
              { transform: `${at} scale(0.02)`, opacity: 0 },
              { opacity: peak * fade, offset: 0.14 },
              { opacity: peak * fade * 0.5, offset: 0.55 },
              { transform: `${at} scale(${r2(end)})`, opacity: 0 },
            ];
        span.animate(frames, {
          duration: Math.max(60, c.duration * (k === 0 ? 1 : 1.12)),
          delay: reduced ? 0 : k * Math.max(0, c.ringDelay),
          easing: 'cubic-bezier(0.22, 0.7, 0.24, 1)',
        });
        if (reduced) break;
      }
    };

    const local = (e: { clientX: number; clientY: number }) => {
      const r = rootRef.current!.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const centre = () => ({ x: st.current.w / 2, y: st.current.h / 2 });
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
        <span ref={clipRef} aria-hidden="true" className="aui-fx-rip-clip">
          {Array.from({ length: POOL }, (_, i) => (
            <span key={i} className="aui-fx-rip-ring" />
          ))}
        </span>
      </Comp>
    );
  },
);
HoverRipple.displayName = 'HoverRipple';
