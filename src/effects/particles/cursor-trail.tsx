import * as React from 'react';
import { cn } from '../../lib/cn';
import {
  flake,
  getKit,
  isDarkAt,
  prefersReduced,
  rand,
  rnd,
  spark,
  star,
  wake,
  type Extra,
  type Layer,
  type Owner,
} from './engine';
import { getOverlay } from './overlay';
import { useComposedRefs } from '../../lib/compose-refs';
import { useLatest, useWarmOverlay } from './use-layer';

export interface CursorTrailProps extends React.HTMLAttributes<HTMLDivElement> {
  /** How many sparks and scraps fast moves throw off, 1–10. Default 5. */
  density?: number;
  /** How long the ribbon and the sparks last, 3–20. Default 9. */
  life?: number;
  /** Ribbon width and spark size, 2–10. Default 5. */
  size?: number;
  /** Particle cap for this area. Default 400. */
  maxParticles?: number;
  /** Stop drawing the trail. */
  disabled?: boolean;
}

interface Cfg {
  density: number;
  life: number;
  size: number;
}

interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

/** The glowing ribbon behind the pointer: soft glow, gold body, hot core, tapering to the tail. */
function makeRibbon(cfg: React.RefObject<Cfg>, dark: () => boolean): Extra & { pts: TrailPoint[] } {
  const T = () => 0.22 + cfg.current.life * 0.012;
  return {
    pts: [],
    step(_dt, t) {
      const lim = T();
      while (this.pts.length && t - this.pts[this.pts.length - 1]!.t > lim) this.pts.pop();
      return this.pts.length > 0;
    },
    draw(c, L: Layer) {
      const P = this.pts,
        n = P.length;
      if (n < 2) return;
      const dk = dark();
      const K = getKit(dk);
      const D = L.D,
        lim = T(),
        t = L.t,
        sz = cfg.current.size;
      c.setTransform(D, 0, 0, D, 0, 0);
      c.lineCap = 'round';
      c.globalCompositeOperation = dk ? 'lighter' : 'source-over';
      for (let pass = 0; pass < 3; pass++) {
        c.strokeStyle = K.trail[pass]!;
        for (let i = 1; i < n; i++) {
          const k = 1 - (t - P[i]!.t) / lim;
          if (k <= 0) continue;
          const w = sz * 0.55 * Math.pow(k, 0.7) + 0.3;
          c.lineWidth = pass === 0 ? w * 4.2 : pass === 1 ? w * 1.6 : w * 0.55;
          c.globalAlpha = pass === 0 ? 0.12 * k : pass === 1 ? 0.78 * k : 0.85 * k;
          c.beginPath();
          c.moveTo(P[i - 1]!.x, P[i - 1]!.y);
          c.lineTo(P[i]!.x, P[i]!.y);
          c.stroke();
        }
      }
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    },
  };
}

/**
 * 金粉光标拖尾 — wraps an area; moving the pointer over it leaves a glowing gold ribbon that
 * tapers toward its tail, and fast moves throw off four-point glints and tumbling scraps of
 * gold leaf. Nothing is drawn while the pointer rests. Drawn on the shared page overlay
 * (pointer-events none); nothing under reduced motion.
 */
export const CursorTrail = React.forwardRef<HTMLDivElement, CursorTrailProps>(
  (
    {
      density = 5,
      life = 9,
      size = 5,
      maxParticles = 400,
      disabled = false,
      className,
      onPointerMove,
      onPointerLeave,
      ...props
    },
    ref,
  ) => {
    const cfg = useLatest<Cfg>({ density, life, size });
    const local = React.useRef<HTMLDivElement | null>(null);
    const composed = useComposedRefs<HTMLDivElement | null>(local, ref);
    useWarmOverlay(local);
    const state = React.useRef<{
      ribbon: ReturnType<typeof makeRibbon> | null;
      last: { x: number; y: number } | null;
      own: Owner;
      dark: boolean;
    }>({ ribbon: null, last: null, own: { n: 0, max: maxParticles }, dark: false });
    React.useLayoutEffect(() => {
      state.current.own.max = maxParticles;
    }, [maxParticles]);

    // the ribbon leaves the overlay with the component
    React.useEffect(() => {
      const s = state.current;
      return () => {
        if (!s.ribbon) return;
        const fx = getOverlay();
        fx.extras = fx.extras.filter((e) => e !== s.ribbon);
        s.ribbon = null;
      };
    }, []);

    const move = (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || prefersReduced()) return;
      const s = state.current,
        x = e.clientX,
        y = e.clientY;
      const fx = getOverlay();
      if (!s.ribbon) {
        s.dark = isDarkAt(e.currentTarget);
        s.ribbon = makeRibbon(cfg, () => s.dark);
      }
      const ribbon = s.ribbon;
      if (!s.last) s.dark = isDarkAt(e.currentTarget);
      ribbon.pts.unshift({ x, y, t: fx.t });
      if (ribbon.pts.length > 48) ribbon.pts.length = 48;
      if (!fx.extras.includes(ribbon)) fx.extras.push(ribbon);
      const base = { dk: s.dark, own: s.own };
      const lastPt = s.last;
      if (lastPt) {
        const dx = x - lastPt.x,
          dy = y - lastPt.y,
          d = Math.hypot(dx, dy),
          dens = cfg.current.density,
          ts = cfg.current.size,
          lf = cfg.current.life / 10;
        const n = Math.min(10, Math.floor((d * dens) / 34 + rand()));
        for (let i = 0; i < n; i++) {
          const k = rand(),
            px = lastPt.x + dx * k + rnd(-3, 3),
            py = lastPt.y + dy * k + rnd(-3, 3),
            vx = -dx * 2 + rnd(-25, 25),
            vy = -dy * 2 + rnd(-40, 5);
          if (rand() < 0.3)
            fx.add(
              flake(px, py, vx, vy, {
                g: 70,
                kd: 2.6,
                size: rnd(0.6, 1) * ts * 1.1,
                life: lf * rnd(0.6, 1.2),
                fade: 0.5,
                flut: 12,
                ...base,
              }),
            );
          else
            fx.add(
              spark(px, py, vx, vy, {
                g: 60,
                kd: 2.6,
                size: rnd(0.5, 1) * ts * 0.55,
                life: lf * rnd(0.6, 1.2),
                fade: 0.6,
                streak: false,
                ...base,
              }),
            );
        }
        if (rand() < (Math.min(0.55, d / 110) * dens) / 8)
          fx.add(star(x + rnd(-8, 8), y + rnd(-8, 8), (rnd(6, 11) * ts) / 5, rnd(0.45, 0.8), base));
      }
      s.last = { x, y };
      wake();
    };

    return (
      <div
        ref={composed}
        className={cn('aui-fx aui-fx-trail', className)}
        onPointerMove={(e) => {
          onPointerMove?.(e);
          move(e);
        }}
        onPointerLeave={(e) => {
          onPointerLeave?.(e);
          state.current.last = null;
        }}
        {...props}
      />
    );
  },
);
CursorTrail.displayName = 'CursorTrail';
