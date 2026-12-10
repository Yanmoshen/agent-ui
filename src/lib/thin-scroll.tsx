import * as React from 'react';
import { cn } from './cn';
import { useComposedRefs, prefersReducedMotion } from './compose-refs';

/*
 * Internal: a scroll box with the thin gold scrollbar from the BackToTop prototype. The
 * native bar is hidden; a 4px foil thumb (6px on hover) sits on a hairline track, shows
 * while scrolling or hovering and fades out after a moment. The thumb can be dragged and
 * the track clicked. Not exported from the package root yet (a ScrollArea can promote it).
 *
 * Geometry is read only on scroll, on resize (ResizeObserver) and on pointer events; the
 * thumb moves with a transform.
 */

export interface ThinScrollProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Ref to the scrolling element (pass it to TOC, BackToTop, AppHeader…). */
  viewportRef?: React.Ref<HTMLDivElement>;
  /** Class for the scrolling element (padding goes here). */
  viewportClassName?: string;
  /** Extra props for the scrolling element (aria-label, tabIndex…). */
  viewportProps?: React.HTMLAttributes<HTMLDivElement>;
  /** Rendered over the viewport, inside the clipped stage (e.g. a BackToTop button). */
  overlay?: React.ReactNode;
  /** How long the bar stays after scrolling stops, in ms. Defaults to 400. */
  hideDelay?: number;
}

export const ThinScroll = React.forwardRef<HTMLDivElement, ThinScrollProps>(
  (
    {
      viewportRef,
      viewportClassName,
      viewportProps,
      overlay,
      hideDelay = 400,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const box = React.useRef<HTMLDivElement | null>(null);
    const content = React.useRef<HTMLDivElement>(null);
    const track = React.useRef<HTMLDivElement>(null);
    const thumb = React.useRef<HTMLSpanElement>(null);
    const hideT = React.useRef<number | undefined>(undefined);
    const composedBox = useComposedRefs(viewportRef, box);

    const geo = React.useCallback(() => {
      const b = box.current!;
      const t = track.current!;
      const h = b.clientHeight;
      const H = b.scrollHeight;
      const trackH = t.clientHeight;
      const thH = Math.max(28, (trackH * h) / Math.max(1, H));
      return { trackH, thH, max: H - h };
    }, []);

    const update = React.useCallback(
      (show: boolean) => {
        const b = box.current;
        const t = track.current;
        const th = thumb.current;
        if (!b || !t || !th) return;
        const g = geo();
        const y = g.max > 0 ? (b.scrollTop / g.max) * (g.trackH - g.thH) : 0;
        th.style.height = `${g.thH}px`;
        th.style.transform = `translateY(${y}px)`;
        t.style.display = g.max > 0 ? '' : 'none';
        if (show) {
          t.setAttribute('data-on', '');
          window.clearTimeout(hideT.current);
          hideT.current = window.setTimeout(() => t.removeAttribute('data-on'), hideDelay);
        }
      },
      [geo, hideDelay],
    );

    React.useEffect(() => {
      const b = box.current;
      if (!b) return;
      const onScroll = () => update(true);
      b.addEventListener('scroll', onScroll, { passive: true });
      const ro = new ResizeObserver(() => update(false));
      ro.observe(b);
      if (content.current) ro.observe(content.current);
      update(false);
      return () => {
        b.removeEventListener('scroll', onScroll);
        ro.disconnect();
        window.clearTimeout(hideT.current);
      };
    }, [update]);

    const onThumbDown = (e: React.PointerEvent<HTMLSpanElement>) => {
      const b = box.current;
      const t = track.current;
      if (!b || !t || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      t.setAttribute('data-drag', '');
      const y0 = e.clientY;
      const s0 = b.scrollTop;
      const g = geo();
      const ratio = g.max / Math.max(1, g.trackH - g.thH);
      const el = e.currentTarget;
      const move = (ev: PointerEvent) => {
        b.scrollTop = s0 + (ev.clientY - y0) * ratio;
      };
      const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        t.removeAttribute('data-drag');
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    };

    const onTrackDown = (e: React.PointerEvent<HTMLDivElement>) => {
      const b = box.current;
      if (!b || e.target !== e.currentTarget) return;
      const r = e.currentTarget.getBoundingClientRect();
      const g = geo();
      const f = (e.clientY - r.top - g.thH / 2) / Math.max(1, r.height - g.thH);
      b.scrollTo({
        top: Math.max(0, Math.min(1, f)) * g.max,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    };

    return (
      <div ref={ref} className={cn('aui-thin', className)} {...props}>
        <div
          ref={composedBox}
          className={cn('aui-thin-viewport', viewportClassName)}
          {...viewportProps}
        >
          <div ref={content}>{children}</div>
        </div>
        <div ref={track} className="aui-thin-track" aria-hidden="true" onPointerDown={onTrackDown}>
          <span ref={thumb} className="aui-thin-thumb" onPointerDown={onThumbDown} />
        </div>
        {overlay}
      </div>
    );
  },
);
ThinScroll.displayName = 'ThinScroll';
