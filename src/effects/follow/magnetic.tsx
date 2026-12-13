import { Slot } from '@radix-ui/react-slot';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { springAtRest, stepSpring, type Spring } from '../pointer/engine';
import { clamp, fxVars } from '../text/shared';
import type { HoverElement } from '../hover/shared';
import { magnetPull } from './math';
import { FX_ROOT, r2, r3, useFollow, type LocalPoint } from './shared';

export interface MagneticProps extends React.HTMLAttributes<HTMLElement> {
  /** The element that moves. Default `span`. */
  as?: HoverElement;
  /** Render the single child element (a button, a link) as the moving body. */
  asChild?: boolean;
  /** How far outside its edge the pointer starts to pull, px. Default 80. */
  radius?: number;
  /** Fraction of the pointer's offset from the centre the body follows. Default 0.3. */
  strength?: number;
  /** Extra fraction the inner label follows on top of the body. Default 0.16. */
  innerStrength?: number;
  /** Largest move of the body, px. Default 18. */
  maxShift?: number;
  /** Scale while the pointer is over it. Default 1.04. */
  scale?: number;
  /** Strength of the soft gold highlight under the pointer and the hover shadow, 0–1. Default 1. */
  glow?: number;
  /** Spring stiffness. Default 200. */
  stiffness?: number;
  /** Spring damping (below 2√stiffness it overshoots a little). Default 13. */
  damping?: number;
  /** Class of the outer, unmoving wrapper (the pointer field). */
  wrapperClassName?: string;
}

interface State {
  bx: Spring;
  by: Spring;
  ix: Spring;
  iy: Spring;
  hx: Spring;
  hy: Spring;
  on: Spring;
  t: { bx: number; by: number; ix: number; iy: number; hx: number; hy: number; on: number };
  hovered: boolean;
  focused: boolean;
  radius: string;
  last: string;
}

const zero = () => ({ x: 0, v: 0 });

/**
 * 磁吸 — a button or icon is drawn toward the pointer once it comes within `radius` of its
 * edge, its label a little further than its body, and springs back with a small overshoot
 * when the pointer leaves. A soft gold highlight sits under the pointer and a layered
 * shadow deepens as it lifts. The pointer field is an unmoving wrapper, so the moving body
 * never shifts the box that is measured. Keyboard focus lifts it without moving it.
 */
export const Magnetic = React.forwardRef<HTMLElement, MagneticProps>(
  (
    {
      as,
      asChild,
      radius = 80,
      strength = 0.3,
      innerStrength = 0.16,
      maxShift = 18,
      scale = 1.04,
      glow = 1,
      stiffness = 200,
      damping = 13,
      wrapperClassName,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const rootRef = React.useRef<HTMLSpanElement | null>(null);
    const cfg = {
      radius: Math.max(0, radius),
      strength: clamp(strength, 0, 1),
      inner: clamp(innerStrength, 0, 1),
      max: Math.max(0, maxShift),
      stiffness: Math.max(1, stiffness),
      damping: Math.max(0, damping),
    };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });
    const s = React.useRef<State>({
      bx: zero(),
      by: zero(),
      ix: zero(),
      iy: zero(),
      hx: { x: 50, v: 0 },
      hy: { x: 50, v: 0 },
      on: zero(),
      t: { bx: 0, by: 0, ix: 0, iy: 0, hx: 50, hy: 50, on: 0 },
      hovered: false,
      focused: false,
      radius: '',
      last: '',
    });

    const write = () => {
      const root = rootRef.current;
      if (!root) return;
      const st = s.current;
      const key = `${r2(st.bx.x)}|${r2(st.by.x)}|${r2(st.ix.x)}|${r2(st.iy.x)}|${r2(st.hx.x)}|${r2(st.hy.x)}|${r3(st.on.x)}`;
      if (key === st.last) return;
      st.last = key;
      const set = (k: string, v: string) => root.style.setProperty(k, v);
      set('--fx-bx', `${r2(st.bx.x)}px`);
      set('--fx-by', `${r2(st.by.x)}px`);
      set('--fx-ix', `${r2(st.ix.x)}px`);
      set('--fx-iy', `${r2(st.iy.x)}px`);
      set('--fx-hx', `${r2(st.hx.x)}%`);
      set('--fx-hy', `${r2(st.hy.x)}%`);
      set('--fx-on', String(r3(st.on.x)));
    };

    const follow = useFollow(rootRef, {
      margin: cfg.radius,
      measure(root) {
        // the shadow and highlight take the body's corner radius (read on resize only)
        const body = root.firstElementChild as HTMLElement | null;
        if (!body || typeof getComputedStyle === 'undefined') return;
        const r = getComputedStyle(body).borderRadius;
        if (r && r !== s.current.radius) {
          s.current.radius = r;
          root.style.setProperty('--fx-mag-r', r);
        }
      },
      move(p: LocalPoint | null) {
        const st = s.current;
        const c = cfgRef.current;
        const t = st.t;
        if (p) {
          const { w, h } = follow.size.current;
          const pull = magnetPull(p.x, p.y, w, h, c.radius, 1);
          const lim = (n: number, m: number) => clamp(n, -m, m);
          t.bx = lim(pull.x * c.strength, c.max);
          t.by = lim(pull.y * c.strength, c.max);
          t.ix = lim(pull.x * c.inner, c.max * 0.6);
          t.iy = lim(pull.y * c.inner, c.max * 0.6);
          t.hx = clamp(w > 0 ? (p.x / w) * 100 : 50, -20, 120);
          t.hy = clamp(h > 0 ? (p.y / h) * 100 : 50, -20, 120);
          t.on = pull.f;
          st.hovered = pull.f > 0;
        } else {
          st.hovered = false;
          t.bx = t.by = t.ix = t.iy = 0;
          t.on = st.focused ? 1 : 0;
        }
      },
      focus(target) {
        const st = s.current;
        st.focused = !!target;
        if (!st.hovered) {
          st.t.on = st.focused ? 1 : 0;
          st.t.hx = 50;
          st.t.hy = 30;
        }
      },
      tick(dt, reduced) {
        const st = s.current;
        const c = cfgRef.current;
        const t = st.t;
        const springs: [Spring, number][] = [
          [st.bx, reduced ? 0 : t.bx],
          [st.by, reduced ? 0 : t.by],
          [st.ix, reduced ? 0 : t.ix],
          [st.iy, reduced ? 0 : t.iy],
          [st.hx, t.hx],
          [st.hy, t.hy],
          [st.on, t.on],
        ];
        let moving = false;
        for (const [sp, to] of springs) {
          if (reduced) {
            sp.x = to;
            sp.v = 0;
            continue;
          }
          stepSpring(sp, to, c.stiffness, c.damping, dt);
          const eps = sp === st.on ? 0.0005 : 0.02;
          if (springAtRest(sp, to, eps)) {
            sp.x = to;
            sp.v = 0;
          } else moving = true;
        }
        write();
        return moving;
      },
    });

    React.useEffect(() => {
      follow.kick();
    }, [follow, scale, glow]);

    const inner = (c: React.ReactNode) => (
      <>
        <span aria-hidden="true" className="aui-fx-mag-hi" />
        <span className="aui-fx-mag-inner">{c}</span>
      </>
    );
    const bodyClass = cn('aui-fx-mag-body', className);
    const body =
      asChild && React.isValidElement<{ children?: React.ReactNode }>(children) ? (
        <Slot ref={ref} className={bodyClass} {...props}>
          {React.cloneElement(children, undefined, inner(children.props.children))}
        </Slot>
      ) : (
        React.createElement(
          (as ?? 'span') as React.ElementType,
          { ref, className: bodyClass, ...props },
          inner(children),
        )
      );

    return (
      <span
        ref={rootRef}
        className={cn(FX_ROOT, 'aui-fx-mag', wrapperClassName)}
        style={fxVars({
          '--fx-scale': Math.max(0.5, scale),
          '--fx-glow': clamp(glow, 0, 1),
        })}
      >
        {body}
        <span aria-hidden="true" className="aui-fx-mag-shadow" />
      </span>
    );
  },
);
Magnetic.displayName = 'Magnetic';
