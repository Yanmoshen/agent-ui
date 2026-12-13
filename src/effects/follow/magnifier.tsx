import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { springAtRest, stepSpring, type Spring } from '../pointer/engine';
import { clamp, fxVars } from '../text/shared';
import { FX_ROOT, r2, r3, useFollow, type LocalPoint } from './shared';

export interface MagnifierProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Image source (bundle it; no network). */
  src: string;
  /** Alt text. */
  alt?: string;
  /** Lens diameter, px. Default 150. */
  lensSize?: number;
  /** Magnification inside the lens. Default 2.2. */
  zoom?: number;
  /** Width of the gold metal ring, px. Default 5. */
  ringWidth?: number;
  /** Lens offset from the pointer, px (the magnified point stays under the pointer). Default 0. */
  offsetX?: number;
  /** Lens offset from the pointer, px. Default 0. */
  offsetY?: number;
  /** Extra magnification at the lens edge (a glass bulge), 0–0.5. Default 0.14. */
  distortion?: number;
  /** Strength of the glass highlight, 0–1. Default 0.7. */
  shine?: number;
  /** Spring stiffness of the lens. Default 300. */
  stiffness?: number;
  /** Spring damping of the lens. Default 26. */
  damping?: number;
  /** Keyboard step of the arrow keys, as a fraction of the image. Default 0.05. */
  keyStep?: number;
}

interface State {
  x: Spring;
  y: Spring;
  on: Spring;
  tx: number;
  ty: number;
  tOn: number;
  hovered: boolean;
  focused: boolean;
  pressed: boolean;
  /** Displayed image box inside the root (object-fit: cover). */
  img: { ox: number; oy: number; w: number; h: number };
  last: string;
}

const zero = () => ({ x: 0, v: 0 });

/**
 * 放大镜 — a round lens follows the pointer over an image and shows it magnified: a gold
 * metal ring, a glass highlight with a soft inner shade, and a slightly stronger zoom at
 * the rim, the look of a curved glass edge. It springs in on entry, trails the pointer a
 * touch and shrinks away smoothly on leave. The image fills the root (`object-fit: cover`);
 * give the root a size or an aspect ratio and a radius. Keyboard: focus the image and move
 * the lens with the arrow keys. Touch: press and hold to look.
 */
export const Magnifier = React.forwardRef<HTMLDivElement, MagnifierProps>(
  (
    {
      src,
      alt = '',
      lensSize = 150,
      zoom = 2.2,
      ringWidth = 5,
      offsetX = 0,
      offsetY = 0,
      distortion = 0.14,
      shine = 0.7,
      stiffness = 300,
      damping = 26,
      keyStep = 0.05,
      className,
      style,
      onKeyDown,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const ref = useComposedRefs<HTMLDivElement | null>(rootRef, forwardedRef);
    const imgRef = React.useRef<HTMLImageElement | null>(null);
    const L = Math.max(40, lensSize);
    const cfg = {
      L,
      ox: offsetX,
      oy: offsetY,
      stiffness: Math.max(1, stiffness),
      damping: Math.max(0, damping),
    };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });
    const s = React.useRef<State>({
      x: zero(),
      y: zero(),
      on: zero(),
      tx: 0,
      ty: 0,
      tOn: 0,
      hovered: false,
      focused: false,
      pressed: false,
      img: { ox: 0, oy: 0, w: 0, h: 0 },
      last: '',
    });

    /** The displayed image box: `object-fit: cover`, centred. */
    const fit = () => {
      const root = rootRef.current;
      const img = imgRef.current;
      if (!root) return;
      const W = follow.size.current.w || root.offsetWidth;
      const H = follow.size.current.h || root.offsetHeight;
      const nw = img?.naturalWidth || W;
      const nh = img?.naturalHeight || H;
      const k = Math.max(W / nw, H / nh);
      const w = nw * k;
      const h = nh * k;
      const box = { ox: (W - w) / 2, oy: (H - h) / 2, w, h };
      s.current.img = box;
      root.style.setProperty('--fx-iw', `${r2(w)}px`);
      root.style.setProperty('--fx-ih', `${r2(h)}px`);
      s.current.last = '';
    };

    const write = () => {
      const root = rootRef.current;
      if (!root) return;
      const st = s.current;
      const c = cfgRef.current;
      const key = `${r2(st.x.x)}|${r2(st.y.x)}|${r3(st.on.x)}`;
      if (key === st.last) return;
      st.last = key;
      // the lens's top-left corner, and the point of the image under the pointer
      root.style.setProperty('--fx-lx', `${r2(st.x.x + c.ox - c.L / 2)}px`);
      root.style.setProperty('--fx-ly', `${r2(st.y.x + c.oy - c.L / 2)}px`);
      root.style.setProperty('--fx-px', `${r2(st.x.x - st.img.ox)}px`);
      root.style.setProperty('--fx-py', `${r2(st.y.x - st.img.oy)}px`);
      root.style.setProperty('--fx-on', String(r3(st.on.x)));
    };

    const show = (p: LocalPoint, fresh: boolean) => {
      const st = s.current;
      const { w, h } = follow.size.current;
      st.tx = clamp(p.x, 0, w);
      st.ty = clamp(p.y, 0, h);
      if (fresh) {
        // appear where the pointer is, not where the lens faded out
        st.x = { x: st.tx, v: 0 };
        st.y = { x: st.ty, v: 0 };
      }
      st.tOn = 1;
    };
    const retire = () => {
      const st = s.current;
      st.tOn = st.hovered || st.focused || st.pressed ? 1 : 0;
    };

    const follow = useFollow(rootRef, {
      measure: fit,
      move(p) {
        const st = s.current;
        if (p) {
          show(p, st.on.x < 0.05);
          st.hovered = true;
        } else {
          st.hovered = false;
          retire();
        }
      },
      focus(target) {
        const st = s.current;
        st.focused = !!target;
        if (st.focused && !st.hovered) {
          const { w, h } = follow.size.current;
          show({ x: w / 2, y: h / 2 }, st.on.x < 0.05);
        } else retire();
      },
      tick(dt, reduced) {
        const st = s.current;
        const c = cfgRef.current;
        if (reduced) {
          st.x = { x: st.tx, v: 0 };
          st.y = { x: st.ty, v: 0 };
          st.on = { x: st.tOn, v: 0 };
          write();
          return false;
        }
        stepSpring(st.x, st.tx, c.stiffness, c.damping, dt);
        stepSpring(st.y, st.ty, c.stiffness, c.damping, dt);
        // the lens pops in with a small overshoot and eases out
        stepSpring(st.on, st.tOn, 260, st.tOn > 0 ? 19 : 30, dt);
        const rest =
          springAtRest(st.x, st.tx, 0.05) &&
          springAtRest(st.y, st.ty, 0.05) &&
          springAtRest(st.on, st.tOn, 0.0005);
        if (rest) {
          st.x = { x: st.tx, v: 0 };
          st.y = { x: st.ty, v: 0 };
          st.on = { x: st.tOn, v: 0 };
        }
        write();
        return !rest;
      },
    });

    React.useEffect(() => {
      s.current.last = '';
      follow.kick();
    }, [follow, L, offsetX, offsetY, zoom]);

    // arrow keys move the lens while the image has keyboard focus
    const key = (e: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e);
      const st = s.current;
      if (!st.focused || e.defaultPrevented) return;
      const { w, h } = follow.size.current;
      const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      const dy = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      if (!dx && !dy) return;
      e.preventDefault();
      show({ x: st.tx + dx * w * keyStep, y: st.ty + dy * h * keyStep }, false);
      follow.kick();
    };

    // touch: press and hold to look, the lens follows the finger until it lifts
    const down = (e: React.PointerEvent<HTMLDivElement>) => {
      onPointerDown?.(e);
      if (e.pointerType !== 'touch') return;
      s.current.pressed = true;
      show(follow.local(e.clientX, e.clientY), true);
      follow.kick();
    };
    const drag = (e: React.PointerEvent<HTMLDivElement>) => {
      onPointerMove?.(e);
      if (e.pointerType !== 'touch' || !s.current.pressed) return;
      show(follow.local(e.clientX, e.clientY), false);
      follow.kick();
    };
    const up = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.type === 'pointerup') onPointerUp?.(e);
      else onPointerCancel?.(e);
      if (e.pointerType !== 'touch') return;
      s.current.pressed = false;
      retire();
      follow.kick();
    };

    const z = Math.max(1, zoom);
    return (
      <div
        ref={ref}
        tabIndex={0}
        className={cn(FX_ROOT, 'aui-fx-lens', className)}
        data-cursor={offsetX === 0 && offsetY === 0 ? 'none' : undefined}
        style={fxVars(
          {
            '--fx-L': `${L}px`,
            '--fx-z': z,
            '--fx-z2': r3(z * (1 + clamp(distortion, 0, 0.5))),
            '--fx-ring': `${Math.max(0, ringWidth)}px`,
            '--fx-shine': clamp(shine, 0, 1),
            '--fx-src': `url("${src.replace(/"/g, '%22')}")`,
          },
          style,
        )}
        onKeyDown={key}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={up}
        onPointerCancel={up}
        {...props}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          draggable={false}
          className="aui-fx-lens-img"
          onLoad={() => {
            fit();
            follow.kick();
          }}
        />
        <span aria-hidden="true" className="aui-fx-lens-glass">
          <span className="aui-fx-lens-view" />
          <span className="aui-fx-lens-edge" />
          <span className="aui-fx-lens-shine" />
          <span className="aui-fx-lens-ring" />
        </span>
      </div>
    );
  },
);
Magnifier.displayName = 'Magnifier';
