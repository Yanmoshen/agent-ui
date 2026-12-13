/*
 * The ring pool shared by HoverRipple (batch 7) and ClickRipple (batch 8): a clip layer
 * with a few pooled, decorative ring spans, each animated with the Web Animations API on
 * transform and opacity only (the compositor runs it; no frame loop). The rings' size is
 * set once per resize.
 */
import * as React from 'react';
import { clamp } from '../text/shared';
import { r2, reducedNow, type LocalPoint } from './shared';

export const RING_POOL = 8;

export interface RingOptions {
  /** How long one ring takes to spread and fade, ms. */
  duration: number;
  /** Rings per ripple, 1–4. */
  rings: number;
  /** Delay between the rings, ms. */
  ringDelay: number;
  /** Ring opacity at its brightest, 0–1. */
  intensity: number;
  /** The spread's easing. */
  easing?: string;
}

export interface RingPool {
  clipRef: React.RefObject<HTMLSpanElement | null>;
  /** The root's size (px) and the rings' diameter, read on resize. */
  box: React.RefObject<{ w: number; h: number; d: number }>;
  /** Spreads rings from a root-local point. */
  ripple(p: LocalPoint, o: RingOptions): void;
  /** The root's centre (keyboard activation). */
  centre(): LocalPoint;
}

export function useRingPool(rootRef: React.RefObject<HTMLElement | null>): RingPool {
  const clipRef = React.useRef<HTMLSpanElement | null>(null);
  const box = React.useRef({ w: 0, h: 0, d: 0 });
  const next = React.useRef(0);

  // the rings' size: twice the diagonal, so a ring from a corner still covers the box
  React.useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const s = box.current;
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
  }, [rootRef]);

  const ripple = React.useCallback((p: LocalPoint, c: RingOptions) => {
    const clip = clipRef.current;
    const s = box.current;
    if (!clip || !s.d) return;
    const reduced = reducedNow();
    const n = clamp(Math.round(c.rings), 1, 4);
    const spans = clip.getElementsByClassName('aui-fx-rip-ring');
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
      const span = spans[next.current % Math.max(1, spans.length)] as HTMLElement | undefined;
      next.current++;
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
        easing: c.easing ?? 'cubic-bezier(0.22, 0.7, 0.24, 1)',
      });
      if (reduced) break;
    }
  }, []);

  const centre = React.useCallback(() => ({ x: box.current.w / 2, y: box.current.h / 2 }), []);

  return { clipRef, box, ripple, centre };
}

/** The clip layer with the pooled rings (and any extra layers before them). */
export const RingClip = React.forwardRef<HTMLSpanElement, { children?: React.ReactNode }>(
  ({ children }, ref) => (
    <span ref={ref} aria-hidden="true" className="aui-fx-rip-clip">
      {children}
      {Array.from({ length: RING_POOL }, (_, i) => (
        <span key={i} className="aui-fx-rip-ring" />
      ))}
    </span>
  ),
);
RingClip.displayName = 'RingClip';
