import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { clamp, fxVars } from '../text/shared';
import type { HoverElement } from '../hover/shared';
import { entrySide, sideVector, type Side } from './math';
import { FX_ROOT, useHoverIntent, type LocalPoint } from './shared';

export type RevealDirection = 'auto' | 'fixed';

export interface HoverRevealProps extends React.HTMLAttributes<HTMLElement> {
  /** The root element. Default `figure`. */
  as?: HoverElement;
  /** Image source (bundle it; no network). Or pass `media`. */
  src?: string;
  /** Alt text for `src`. */
  alt?: string;
  /** The picture, when not `src` (an `<img>`, `<video>`, painted art). */
  media?: React.ReactNode;
  /** Strength of the gold-brown scrim behind the caption, 0–1. Default 0.8. */
  scrim?: number;
  /** Duration of the slide, ms. Default 560. */
  duration?: number;
  /** Delay between the caption's items (title, text, action …), ms. Default 70. */
  stagger?: number;
  /** `auto`: the caption slides in from the side the pointer came in from and out the side it left by; `fixed`: always from `from`. Default `auto`. */
  direction?: RevealDirection;
  /** The side used by `fixed` and by keyboard focus and taps. Default `bottom`. */
  from?: Side;
  /** How far each caption item travels on its own, px. Default 18. */
  distance?: number;
  /** Zoom of the picture while revealed. Default 1.05. */
  zoom?: number;
}

/**
 * 遮罩浮出说明 — over an image card, a caption on a soft gold-brown scrim slides in from the
 * side the pointer came in from and leaves by the side it went out of; its items (the
 * children: title, then text, then action) follow one after another, and the picture zooms
 * in a touch. The slide is a registered custom property eased by CSS: the side is written
 * once per entry and exit, never per frame, and kept if the pointer turns back mid-slide so
 * nothing jumps. Keyboard focus and taps reveal it from `from`.
 */
export const HoverReveal = React.forwardRef<HTMLElement, HoverRevealProps>(
  (
    {
      as,
      src,
      alt = '',
      media,
      scrim = 0.8,
      duration = 560,
      stagger = 70,
      direction = 'auto',
      from = 'bottom',
      distance = 18,
      zoom = 1.05,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const st = React.useRef({ side: from as Side, at: -Infinity });
    const dur = Math.max(0, duration);

    const place = (on: boolean, p: LocalPoint | null, size: { w: number; h: number }) => {
      const el = rootRef.current;
      if (!el) return;
      const now = performance.now();
      // mid-slide the side stays, so turning back reverses the slide instead of jumping
      const settled = now - st.current.at > dur;
      if (settled) {
        st.current.side = direction === 'fixed' || !p ? from : entrySide(p.x, p.y, size.w, size.h);
      }
      st.current.at = now;
      const v = sideVector(st.current.side);
      el.style.setProperty('--fx-dx', String(v.x));
      el.style.setProperty('--fx-dy', String(v.y));
      if (on) el.setAttribute('data-on', '');
      else el.removeAttribute('data-on');
    };

    useHoverIntent(rootRef, {
      enter: (p, src, size) => place(true, src === 'pointer' ? p : null, size),
      leave: (p, src, size) => place(false, src === 'pointer' ? p : null, size),
    });

    const v = sideVector(from);
    const items = React.Children.toArray(children).filter((c) => c !== null && c !== '');
    const Comp = (as ?? 'figure') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn(FX_ROOT, 'aui-fx-rv', className)}
        style={fxVars(
          {
            '--fx-dx': v.x,
            '--fx-dy': v.y,
            '--fx-dur': `${dur}ms`,
            '--fx-stagger': `${Math.max(0, stagger)}ms`,
            '--fx-scrim': clamp(scrim, 0, 1),
            '--fx-dist': `${distance}px`,
            '--fx-zoom': Math.max(1, zoom),
          },
          style,
        )}
        {...props}
      >
        <div className="aui-fx-rv-media">
          {src ? <img src={src} alt={alt} draggable={false} /> : media}
        </div>
        <div className="aui-fx-rv-panel">
          <span aria-hidden="true" className="aui-fx-rv-scrim" />
          <div className="aui-fx-rv-content">
            {items.map((c, i) => (
              <div
                key={i}
                className="aui-fx-rv-item"
                style={{ '--fx-i': i } as React.CSSProperties}
              >
                {c}
              </div>
            ))}
          </div>
        </div>
      </Comp>
    );
  },
);
HoverReveal.displayName = 'HoverReveal';
