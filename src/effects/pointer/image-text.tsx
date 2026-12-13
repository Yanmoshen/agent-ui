import * as React from 'react';
import {
  FxFace,
  FxLayer,
  clamp,
  fxVars,
  useRootRef,
  type TextEffectBaseProps,
} from '../text/shared';
import { smoothK } from './engine';
import { OPAQUE, r2, usePointerField, type LocalPoint } from './shared';
import { cn } from '../../lib/cn';

export type ImageTextFit = 'cover' | 'contain' | 'fill';
export type ImageTextMedia = 'auto' | 'image' | 'video' | 'gradient';

export interface ImageTextProps extends TextEffectBaseProps {
  /** Image or video URL shown through the letters. */
  src?: string;
  /** A CSS gradient shown through the letters instead of (or under) `src`. */
  gradient?: string;
  /** What `src` is. `auto` (default) reads it from the file extension. */
  media?: ImageTextMedia;
  /** How the picture fills the text box. Default `cover`. */
  fit?: ImageTextFit;
  /** Horizontal focus of the picture, % (0 left edge – 100 right edge). Default 50. */
  focusX?: number;
  /** Vertical focus of the picture, %. Default 50. */
  focusY?: number;
  /**
   * How far the picture drifts after the pointer, px (negative drifts the other way).
   * Default 16.
   */
  parallax?: number;
  /** How smoothly it follows, 0 (at once) – 1 (slow). Default 0.55. */
  smoothing?: number;
  /** Draw a gold foil rim round the letters. Default true. */
  rim?: boolean;
  /** Rim width, px. Default 1.5. */
  rimWidth?: number;
  /** Rim colour. Default the theme gold. */
  rimColor?: string;
  /** Glint that runs along the rim near the pointer, 0–1. Default 0.9. */
  rimGlint?: number;
  /** Radius of that glint, px. Default 120. */
  glintRadius?: number;
  /** A colour laid over the picture inside the letters (use alpha), e.g. `rgba(40,20,0,.25)`. */
  tint?: string;
}

const VIDEO = /\.(mp4|webm|ogv|mov|m4v)(\?|#|$)/i;

/**
 * 图片透字 — big text that shows a picture (an image, a video or a gradient) through its
 * letters. The picture drifts a little after the pointer and eases back when it leaves,
 * and an optional gold foil rim outlines the letters, with a glint that follows the
 * pointer along the edges. Images and gradients are clipped to the glyphs
 * (`background-clip: text`; the drift moves `background-position`). A video plays in an
 * isolated layer cut out by the text with blend modes (exact outside the letters on any
 * background); it moves by transform and pauses off screen. The face is the real text.
 * Static under reduced motion and on touch-only devices.
 */
export const ImageText = React.forwardRef<HTMLElement, ImageTextProps>(
  (
    {
      as,
      src,
      gradient,
      media = 'auto',
      fit = 'cover',
      focusX = 50,
      focusY = 50,
      parallax = 16,
      smoothing = 0.55,
      rim = true,
      rimWidth = 1.5,
      rimColor,
      rimGlint = 0.9,
      glintRadius = 120,
      tint,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const stackRef = React.useRef<HTMLSpanElement | null>(null);
    const faceRef = React.useRef<HTMLSpanElement | null>(null);
    const videoRef = React.useRef<HTMLVideoElement | null>(null);
    const winRef = React.useRef<HTMLSpanElement | null>(null);
    const glintRef = React.useRef<HTMLSpanElement | null>(null);
    const kind: Exclude<ImageTextMedia, 'auto'> =
      media !== 'auto' ? media : src ? (VIDEO.test(src) ? 'video' : 'image') : 'gradient';
    const P = Math.abs(parallax);
    const cfgRef = React.useRef({ parallax, smoothing, rimGlint });
    React.useLayoutEffect(() => {
      cfgRef.current = { parallax, smoothing, rimGlint };
    });
    const s = React.useRef({
      x: 0,
      y: 0,
      tx: 0,
      ty: 0,
      gx: 0,
      gy: 0,
      on: 0,
      onT: 0,
      ox: 0,
      oy: 0,
      w: 1,
      h: 1,
    });

    /** Where the glint heads (stack px). */
    const gTarget = React.useRef({ x: 0, y: 0 });

    const draw = () => {
      const st = s.current;
      const c = cfgRef.current;
      // drift: -1…1 across the box, times the parallax
      const dx = r2(st.x * c.parallax),
        dy = r2(st.y * c.parallax);
      if (kind === 'video') {
        const v = videoRef.current;
        if (v) v.style.transform = `translate(${dx}px,${dy}px)`;
      } else {
        const f = faceRef.current;
        if (f) {
          f.style.setProperty('--fx-dx', `${dx}px`);
          f.style.setProperty('--fx-dy', `${dy}px`);
        }
      }
      const win = winRef.current,
        g = glintRef.current;
      if (win && g) {
        const wx = r2(st.gx - st.w / 2),
          wy = r2(st.gy - st.h / 2);
        win.style.transform = `translate(${wx}px,${wy}px)`;
        g.style.transform = `translate(${-wx}px,${-wy}px)`;
        win.style.opacity = String(r2(clamp(st.on * c.rimGlint, 0, OPAQUE)));
      }
    };

    const field = usePointerField(rootRef, {
      margin: 40,
      layoutKey: String(React.Children.count(children)),
      measure() {
        const stack = stackRef.current;
        if (!stack) return;
        const st = s.current;
        st.ox = stack.offsetLeft;
        st.oy = stack.offsetTop;
        st.w = stack.offsetWidth || 1;
        st.h = stack.offsetHeight || 1;
      },
      move(p: LocalPoint | null) {
        const st = s.current;
        if (p) {
          const lx = p.x - st.ox,
            ly = p.y - st.oy;
          st.tx = clamp((lx / st.w) * 2 - 1, -1, 1);
          st.ty = clamp((ly / st.h) * 2 - 1, -1, 1);
          if (st.on < 0.02) {
            st.gx = lx;
            st.gy = ly;
          }
          st.onT = 1;
          gTarget.current = { x: lx, y: ly };
        } else {
          st.tx = st.ty = 0;
          st.onT = 0;
        }
      },
      reset() {
        const st = s.current;
        st.x = st.y = st.tx = st.ty = st.on = st.onT = 0;
        draw();
      },
      tick(dt) {
        const st = s.current;
        const k = smoothK(dt, cfgRef.current.smoothing);
        st.x += (st.tx - st.x) * k;
        st.y += (st.ty - st.y) * k;
        const kg = smoothK(dt, 0.25);
        st.gx += (gTarget.current.x - st.gx) * kg;
        st.gy += (gTarget.current.y - st.gy) * kg;
        st.on += (st.onT - st.on) * smoothK(dt, st.onT > st.on ? 0.3 : 0.7);
        const still =
          Math.abs(st.tx - st.x) < 0.002 &&
          Math.abs(st.ty - st.y) < 0.002 &&
          Math.abs(gTarget.current.x - st.gx) < 0.3 &&
          Math.abs(gTarget.current.y - st.gy) < 0.3 &&
          Math.abs(st.onT - st.on) < 0.003;
        if (still) {
          st.x = st.tx;
          st.y = st.ty;
          st.on = st.onT;
        }
        draw();
        return !still;
      },
    });
    React.useEffect(() => {
      field.kick();
    }, [field, parallax, rimGlint]);

    // a video plays only while it can be seen and motion is allowed
    React.useEffect(() => {
      const v = videoRef.current;
      if (!v) return;
      if (field.gate.running) {
        const p = v.play?.();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else v.pause?.();
    }, [field.gate.running, kind, src]);

    const size = fit === 'fill' ? '100% 100%' : fit;
    const tintLayer = tint ? `linear-gradient(${tint}, ${tint})` : undefined;
    const pictures = [
      tintLayer,
      kind === 'image' && src ? `url("${src.replace(/"/g, '%22')}")` : undefined,
      kind === 'gradient' || gradient ? gradient : undefined,
    ].filter(Boolean) as string[];
    const Comp = (as ?? 'span') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-ptr aui-fx-img', className)}
        data-media={kind}
        data-rim={rim ? '' : undefined}
        style={fxVars(
          {
            '--fx-pic': kind === 'video' ? undefined : pictures.join(', ') || undefined,
            '--fx-pic-size':
              kind === 'video'
                ? undefined
                : pictures.map((_, i) => (tintLayer && i === 0 ? 'auto' : size)).join(', '),
            '--fx-fx': `${clamp(focusX, 0, 100)}%`,
            '--fx-fy': `${clamp(focusY, 0, 100)}%`,
            '--fx-pad': `${P}px`,
            '--fx-rim-w': `${Math.max(0, rimWidth)}px`,
            '--fx-rim': rimColor,
            '--fx-tint': tint,
            '--fx-glint-r': `${Math.max(10, glintRadius)}px`,
            '--fx-fit': fit,
          },
          style,
        )}
        {...props}
      >
        <span ref={stackRef} className="aui-fx-stack aui-fx-img-stack">
          {kind === 'video' ? (
            <span className="aui-fx-layer aui-fx-img-group">
              <FxLayer className="aui-fx-img-media">
                <video
                  ref={videoRef}
                  src={src}
                  muted
                  loop
                  playsInline
                  autoPlay={false}
                  preload="auto"
                  tabIndex={-1}
                />
              </FxLayer>
              {tint ? <FxLayer className="aui-fx-img-tint" /> : null}
              <FxFace className="aui-fx-img-cut">{children}</FxFace>
            </span>
          ) : (
            <span ref={faceRef} className="aui-fx-layer aui-fx-face aui-fx-img-face">
              {children}
            </span>
          )}
          {rim ? (
            <>
              <FxLayer className="aui-fx-img-rim">{children}</FxLayer>
              <FxLayer ref={winRef} className="aui-fx-img-win">
                <span ref={glintRef} className="aui-fx-img-glint">
                  {children}
                </span>
              </FxLayer>
            </>
          ) : null}
        </span>
      </Comp>
    );
  },
);
ImageText.displayName = 'ImageText';
