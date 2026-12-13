import { Slot, Slottable } from '@radix-ui/react-slot';
import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { springAtRest, stepSpring, type Spring } from '../pointer/engine';
import { clamp, fxVars } from '../text/shared';
import type { HoverElement } from '../hover/shared';
import { tiltAngles } from './math';
import { FX_ROOT, r3, useFollow, type LocalPoint } from './shared';

export interface Tilt3DProps extends React.HTMLAttributes<HTMLElement> {
  /** The card element. Default `div`. */
  as?: HoverElement;
  /** Render the single child element as the card instead, merging props and classes. */
  asChild?: boolean;
  /** Largest tilt at the card's edge, degrees. Default 12. */
  maxAngle?: number;
  /** Perspective distance, px (smaller looks deeper). Default 900. */
  perspective?: number;
  /** Strength of the gold glare sheet, 0–1. Default 0.6. */
  glare?: number;
  /** Scale while hovered. Default 1.04. */
  scale?: number;
  /** Depth of the hover shadow: 0 none, 1 default, 2 deep. Default 1. */
  shadow?: number;
  /** How far the shadow slides away from the pointer at full tilt, px. Default 14. */
  shadowShift?: number;
  /** Spring stiffness. Default 170. */
  stiffness?: number;
  /** Spring damping (below 2√stiffness it overshoots a little). Default 17. */
  damping?: number;
  /** Class of the outer perspective wrapper (size it here in a grid or flex layout). */
  wrapperClassName?: string;
}

interface State {
  nx: Spring;
  ny: Spring;
  on: Spring;
  tx: number;
  ty: number;
  tOn: number;
  hovered: boolean;
  focused: boolean;
  last: string;
}

/** Keyboard focus: a gentle fixed tilt toward the top-left, glare high on the card. */
const FOCUS_POSE = { x: -0.45, y: -0.55 };

/**
 * 3D 倾斜 — the card tilts toward the pointer in perspective (the side under the pointer
 * presses down), a gold glare sheet and a foil band move across its surface, and a layered
 * soft shadow slides the other way. Springs with a little overshoot carry every part, and
 * it settles back flat when the pointer leaves. `Tilt3D.Layer` children float at their own
 * `depth` above the surface for parallax. Keep `overflow: hidden` off the card (it would
 * flatten the layers); round the media inside instead.
 */
const Tilt3DRoot = React.forwardRef<HTMLElement, Tilt3DProps>(
  (
    {
      as,
      asChild,
      maxAngle = 12,
      perspective = 900,
      glare = 0.6,
      scale = 1.04,
      shadow = 1,
      shadowShift = 14,
      stiffness = 170,
      damping = 17,
      wrapperClassName,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const cardRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(cardRef, forwardedRef);
    const cfg = { stiffness: Math.max(1, stiffness), damping: Math.max(0, damping) };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });
    const s = React.useRef<State>({
      nx: { x: 0, v: 0 },
      ny: { x: 0, v: 0 },
      on: { x: 0, v: 0 },
      tx: 0,
      ty: 0,
      tOn: 0,
      hovered: false,
      focused: false,
      last: '',
    });

    const retarget = () => {
      const st = s.current;
      if (st.hovered) st.tOn = 1;
      else if (st.focused) {
        st.tx = FOCUS_POSE.x;
        st.ty = FOCUS_POSE.y;
        st.tOn = 1;
      } else {
        st.tx = st.ty = st.tOn = 0;
      }
    };

    const write = (reduced: boolean) => {
      const root = rootRef.current;
      if (!root) return;
      const st = s.current;
      const nx = reduced ? 0 : st.nx.x;
      const ny = reduced ? 0 : st.ny.x;
      // the glare still follows the pointer under reduced motion: it is light, not motion
      const gx = reduced ? st.tx : st.nx.x;
      const gy = reduced ? st.ty : st.ny.x;
      const key = `${r3(nx)}|${r3(ny)}|${r3(st.on.x)}|${r3(gx)}|${r3(gy)}`;
      if (key === st.last) return;
      st.last = key;
      root.style.setProperty('--fx-nx', String(r3(nx)));
      root.style.setProperty('--fx-ny', String(r3(ny)));
      root.style.setProperty('--fx-gx', String(r3(gx)));
      root.style.setProperty('--fx-gy', String(r3(gy)));
      root.style.setProperty('--fx-on', String(r3(st.on.x)));
    };

    const follow = useFollow(rootRef, {
      measure(root) {
        // the shadow takes the card's corner radius (read on resize only)
        const card = cardRef.current;
        if (!card || typeof getComputedStyle === 'undefined') return;
        root.style.setProperty('--fx-tilt-r', getComputedStyle(card).borderRadius || '16px');
      },
      move(p: LocalPoint | null) {
        const st = s.current;
        if (p) {
          const { w, h } = follow.size.current;
          const t = tiltAngles(p.x, p.y, w, h, 1);
          st.tx = t.nx;
          st.ty = t.ny;
          st.hovered = true;
        } else st.hovered = false;
        retarget();
      },
      focus(target) {
        s.current.focused = !!target;
        retarget();
      },
      tick(dt, reduced) {
        const st = s.current;
        const c = cfgRef.current;
        if (reduced) {
          st.nx = { x: st.tx, v: 0 };
          st.ny = { x: st.ty, v: 0 };
          st.on = { x: st.tOn, v: 0 };
          write(true);
          return false;
        }
        stepSpring(st.nx, st.tx, c.stiffness, c.damping, dt);
        stepSpring(st.ny, st.ty, c.stiffness, c.damping, dt);
        stepSpring(st.on, st.tOn, c.stiffness, c.damping, dt);
        const rest =
          springAtRest(st.nx, st.tx, 0.0005) &&
          springAtRest(st.ny, st.ty, 0.0005) &&
          springAtRest(st.on, st.tOn, 0.0005);
        if (rest) {
          st.nx = { x: st.tx, v: 0 };
          st.ny = { x: st.ty, v: 0 };
          st.on = { x: st.tOn, v: 0 };
        }
        write(false);
        return !rest;
      },
    });

    React.useEffect(() => {
      s.current.last = '';
      follow.kick();
    }, [follow, maxAngle, scale]);

    const Comp = (asChild ? Slot : (as ?? 'div')) as React.ElementType;
    return (
      <div
        ref={rootRef}
        className={cn(FX_ROOT, 'aui-fx-tilt', wrapperClassName)}
        style={fxVars({
          '--fx-max': clamp(maxAngle, 0, 45),
          '--fx-persp': `${Math.max(100, perspective)}px`,
          '--fx-glare': clamp(glare, 0, 1),
          '--fx-scale': Math.max(0.5, scale),
          '--fx-depth': Math.max(0, shadow),
          '--fx-shift': `${shadowShift}px`,
        })}
      >
        <span aria-hidden="true" className="aui-fx-tilt-shadow">
          <span className="aui-fx-tilt-near" />
          <span className="aui-fx-tilt-far" />
        </span>
        <Comp ref={ref} className={cn('aui-fx-tilt-card', className)} style={style} {...props}>
          <Slottable>{children}</Slottable>
          <span aria-hidden="true" className="aui-fx-tilt-glare">
            <span className="aui-fx-tilt-foil" />
          </span>
        </Comp>
      </div>
    );
  },
);
Tilt3DRoot.displayName = 'Tilt3D';

export interface Tilt3DLayerProps extends React.HTMLAttributes<HTMLElement> {
  /** Height above the card's surface while hovered, px (negative sinks it). Default 30. */
  depth?: number;
  /** The element. Default `div`. */
  as?: HoverElement;
}

/** A part of a Tilt3D card that floats `depth` px above its surface while hovered. */
const Tilt3DLayer = React.forwardRef<HTMLElement, Tilt3DLayerProps>(
  ({ depth = 30, as, className, style, ...props }, ref) => {
    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx-tilt-layer', className)}
        style={fxVars({ '--fx-z': `${depth}px` }, style)}
        {...props}
      />
    );
  },
);
Tilt3DLayer.displayName = 'Tilt3D.Layer';

export const Tilt3D = Object.assign(Tilt3DRoot, { Layer: Tilt3DLayer });
