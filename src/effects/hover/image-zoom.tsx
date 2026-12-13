import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { chain, clamp } from '../text/shared';
import { Deco, HoverRoot, ms, type HoverBaseProps } from './shared';

export type ZoomOrigin = 'center' | 'pointer';

export interface ImageZoomProps extends Omit<HoverBaseProps, 'asChild'> {
  /** Image source; or pass an `<img>`, `<video>` or `<picture>` as children. */
  src?: string;
  /** Alt text for `src`. */
  alt?: string;
  /** Scale while hovered. Default 1.08. */
  scale?: number;
  /** Enter duration, ms (leaving takes a quarter longer). Default 900. */
  duration?: number;
  /** Zoom towards the centre, or towards where the pointer came in. Default `center`. */
  origin?: ZoomOrigin;
  /** Brightness lift while hovered, 0–1. Default 0.5. */
  brighten?: number;
  /** Strength of the soft vignette at rest (fades out on hover), 0–1. Default 0.6. */
  vignette?: number;
}

/**
 * 图片放大 — the picture scales slowly inside its frame, a warm light lifts it a little
 * and the soft inner vignette it has at rest fades out. With `origin="pointer"` it zooms
 * towards the point where the pointer came in (set once on entry, never per move). Give
 * the root a size (or an aspect ratio) and a radius; the media fills it (`object-fit:
 * cover`).
 */
export const ImageZoom = React.forwardRef<HTMLElement, ImageZoomProps>(
  (
    {
      src,
      alt = '',
      scale = 1.08,
      duration = 900,
      origin = 'center',
      brighten = 0.5,
      vignette = 0.6,
      onPointerEnter,
      onPointerLeave,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const local = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(local, forwardedRef);
    const leftAt = React.useRef(-Infinity);
    const out = duration * 1.25;

    const enter = (e: React.PointerEvent<HTMLElement>) => {
      const el = local.current;
      if (origin !== 'pointer' || !el || e.pointerType === 'touch') return;
      // only from rest: moving the origin of a picture still zoomed in would make it jump
      if (performance.now() - leftAt.current < out) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = clamp(((e.clientX - r.left) / r.width) * 100, 0, 100);
      const y = clamp(((e.clientY - r.top) / r.height) * 100, 0, 100);
      el.style.setProperty('--fx-ox', `${Math.round(x)}%`);
      el.style.setProperty('--fx-oy', `${Math.round(y)}%`);
    };
    const leave = () => {
      leftAt.current = performance.now();
    };

    return (
      <HoverRoot
        ref={ref}
        fx="aui-fx-zoom"
        data-origin={origin}
        vars={{
          '--fx-scale': Math.max(1, scale),
          '--fx-dur': ms(duration),
          '--fx-bright': clamp(brighten, 0, 1),
          '--fx-vig': clamp(vignette, 0, 1),
        }}
        onPointerEnter={chain(onPointerEnter, enter)}
        onPointerLeave={chain(onPointerLeave, leave)}
        after={
          <>
            <Deco className="aui-fx-zoom-lift" />
            <Deco className="aui-fx-zoom-vig" />
          </>
        }
        {...props}
      >
        <span className="aui-fx-zoom-media">
          {src ? <img src={src} alt={alt} draggable={false} /> : children}
        </span>
      </HoverRoot>
    );
  },
);
ImageZoom.displayName = 'ImageZoom';
