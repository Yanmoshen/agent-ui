import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { smoothK } from '../pointer/engine';
import { clamp, fxVars } from '../text/shared';
import { useFollow, type LocalPoint } from '../follow/shared';
import { FX_BG, OPAQUE, t3, type BackgroundBaseProps } from './shared';

export interface GoldAuraProps extends BackgroundBaseProps {
  /** Glow colours, cycled over the glows. Default the theme's honey, amber and champagne. */
  colors?: string[];
  /** How many glows, 1–5. Default 3. */
  count?: number;
  /** Drift speed: 1 is one slow wander every 30–45 s, 2 twice as fast, 0 still. Default 1. */
  speed?: number;
  /** Strength of the glows, 0–1. Default 0.8. */
  intensity?: number;
  /** Glow size as a share of the box's longer side, 0.2–1.5. Default 0.62. */
  size?: number;
  /** How far the glows lean toward the pointer, px (0: no pointer reaction). Default 36. */
  pointer?: number;
  /** How smoothly they follow the pointer, 0 (at once) – 1 (slow). Default 0.7. */
  smoothing?: number;
  /** A faint warm wash under the glows, 0–1. Default 0.5. */
  wash?: number;
}

/**
 * Where each glow sits (centre, % of the box), its size factor, its depth (how far it
 * leans to the pointer) and its drift periods (s, at speed 1) — irregular on purpose, so the
 * glows never line up into a visible cycle.
 */
const GLOWS = [
  { x: 24, y: 30, s: 1, d: 1, px: 37, py: 29, pb: 23, hx: 40, hy: 38 },
  { x: 78, y: 62, s: 0.86, d: 0.62, px: 43, py: 31, pb: 19, hx: 58, hy: 36 },
  { x: 56, y: 12, s: 0.7, d: 1.35, px: 29, py: 41, pb: 27, hx: 46, hy: 54 },
  { x: 10, y: 86, s: 0.62, d: 0.8, px: 47, py: 34, pb: 31, hx: 62, hy: 44 },
  { x: 92, y: 18, s: 0.55, d: 1.15, px: 33, py: 45, pb: 17, hx: 38, hy: 60 },
] as const;

interface State {
  x: number;
  y: number;
  tx: number;
  ty: number;
  last: string;
}

/**
 * 金色光晕背景 — two to five large soft gold glows wander slowly behind the content, like
 * light through amber: each is a pre-rendered radial gradient with a warmer core set off
 * centre, drifting on two incommensurate eased paths (one horizontal, one vertical with a
 * slow breath of size and strength), so the motion never repeats visibly. With `pointer`
 * the glows lean toward the pointer, the nearer ones more. Everything moves by transform
 * (compositor animations, no blur filter is animated); the loops hold off screen and in
 * hidden tabs, and reduced motion shows the glows still. The layer is decorative.
 */
export const GoldAura = React.forwardRef<HTMLElement, GoldAuraProps>(
  (
    {
      as,
      colors,
      count = 3,
      speed = 1,
      intensity = 0.8,
      size = 0.62,
      pointer = 36,
      smoothing = 0.7,
      wash = 0.5,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const n = clamp(Math.round(count), 1, GLOWS.length);
    const leans = React.useRef<(HTMLSpanElement | null)[]>([]);
    const cfg = { pointer: Math.max(0, pointer), smoothing: clamp(smoothing, 0, 1), n };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });
    const s = React.useRef<State>({ x: 0, y: 0, tx: 0, ty: 0, last: '' });

    const write = () => {
      const st = s.current;
      const key = `${st.x.toFixed(2)}|${st.y.toFixed(2)}`;
      if (key === st.last) return;
      st.last = key;
      const c = cfgRef.current;
      for (let i = 0; i < c.n; i++) {
        const el = leans.current[i];
        const g = GLOWS[i];
        if (el && g) el.style.transform = t3(st.x * c.pointer * g.d, st.y * c.pointer * g.d);
      }
    };

    const follow = useFollow(rootRef, {
      move(p: LocalPoint | null) {
        const st = s.current;
        const { w, h } = follow.size.current;
        if (p && w > 0 && h > 0 && cfgRef.current.pointer > 0) {
          st.tx = clamp((p.x / w) * 2 - 1, -1, 1);
          st.ty = clamp((p.y / h) * 2 - 1, -1, 1);
        } else {
          st.tx = 0;
          st.ty = 0;
        }
      },
      tick(dt, reduced) {
        const st = s.current;
        if (reduced) {
          st.x = 0;
          st.y = 0;
          write();
          return false;
        }
        const k = smoothK(dt, cfgRef.current.smoothing);
        st.x += (st.tx - st.x) * k;
        st.y += (st.ty - st.y) * k;
        const still = Math.abs(st.tx - st.x) < 0.002 && Math.abs(st.ty - st.y) < 0.002;
        if (still) {
          st.x = st.tx;
          st.y = st.ty;
        }
        write();
        return !still;
      },
    });
    const paused = !follow.gate.running;

    React.useEffect(() => {
      s.current.last = '';
      follow.kick();
    }, [follow, pointer, n]);

    const v = speed > 0 ? 1 / speed : 0;
    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn(FX_BG, 'aui-fx-aura', className)}
        data-paused={paused || speed <= 0 ? '' : undefined}
        style={fxVars(
          {
            '--fx-i': clamp(intensity, 0, 1) * OPAQUE,
            '--fx-size': clamp(size, 0.2, 1.5),
            '--fx-wash': clamp(wash, 0, 1) * OPAQUE,
          },
          style,
        )}
        {...props}
      >
        <span aria-hidden="true" className="aui-fx-bg-layer aui-fx-aura-layer">
          <span className="aui-fx-aura-wash" />
          {GLOWS.slice(0, n).map((g, i) => (
            <span
              key={i}
              className="aui-fx-aura-spot"
              style={fxVars({
                '--fx-x': `${g.x}%`,
                '--fx-y': `${g.y}%`,
                '--fx-s': g.s,
                '--fx-c': colors?.length ? colors[i % colors.length] : undefined,
                '--fx-hx': `${g.hx}%`,
                '--fx-hy': `${g.hy}%`,
              })}
              data-tone={(i % 3) + 1}
            >
              <span
                ref={(el) => {
                  leans.current[i] = el;
                }}
                className="aui-fx-aura-lean"
              >
                <span
                  className="aui-fx-aura-dx"
                  style={{
                    animationDuration: `${(g.px * v).toFixed(2)}s`,
                    animationDelay: `${(-g.px * v * (0.17 + i * 0.23)).toFixed(2)}s`,
                  }}
                >
                  <span
                    className="aui-fx-aura-dy"
                    style={{
                      animationDuration: `${(g.py * v).toFixed(2)}s, ${(g.pb * v).toFixed(2)}s`,
                      animationDelay: `${(-g.py * v * (0.61 - i * 0.11)).toFixed(2)}s, ${(-g.pb * v * (0.3 + i * 0.17)).toFixed(2)}s`,
                    }}
                  >
                    <span className="aui-fx-aura-glow" />
                  </span>
                </span>
              </span>
            </span>
          ))}
        </span>
        {children}
      </Comp>
    );
  },
);
GoldAura.displayName = 'GoldAura';
