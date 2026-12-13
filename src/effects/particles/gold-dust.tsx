import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { lerp } from '../lib/timeline';
import { useMotionGate } from '../use-motion-gate';
import { isDarkAt, part, pick, rand, rnd, shp, star, TAU, wake, type Particle } from './engine';
import { mountLayer, useLatest } from './use-layer';

export interface GoldDustProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Motes in the air, 10–240. Default 90. */
  count?: number;
  /** Drift speed, 1–20. Default 6. */
  speed?: number;
  /** How much motes twinkle and how often a four-point glint flashes, 0–10. Default 6. */
  twinkle?: number;
  /** Near motes follow the pointer more than far ones. Default true. */
  parallax?: boolean;
  /** The slanted light shaft; motes crossing it light up. Default true. */
  shaft?: boolean;
  /** Darken the corners. Default true. */
  vignette?: boolean;
  /** Paint the dark stage behind the dust. Default true. */
  backdrop?: boolean;
  /**
   * `dark` draws the bright dark-stage dust with additive light (the sample); `auto` follows
   * the theme around it (darker gold, no additive light, on a light page). Default `dark`.
   */
  tone?: 'dark' | 'auto';
}

interface Cfg {
  count: number;
  speed: number;
  twinkle: number;
  parallax: boolean;
  shaft: boolean;
}

/** The ambient dust controller: motes, the pointer parallax and the glints. */
function createAmbient(
  root: HTMLElement,
  canvas: HTMLCanvasElement | null,
  cfg: React.RefObject<Cfg>,
  auto: boolean,
) {
  const m = mountLayer(root, canvas, { max: 320, dark: auto ? isDarkAt(root) : true });
  const amb = m.L;
  let ox = 0,
    oy = 0,
    tx = 0,
    ty = 0,
    acc = 0,
    themeT = 0;

  const beam = (x: number, y: number) => {
    if (!cfg.current.shaft) return 0;
    const x0 = amb.w * 0.52 + 75,
      y0 = -amb.h * 0.2,
      d = (x - x0) * 0.9272 + (y - y0) * 0.3746;
    return Math.exp(-(d * d) / 3400);
  };
  // near motes move more: parallax
  const placeMote = (p: Particle) => {
    p.x = (p.wx as number) + ox * (p.z as number) * 26;
    p.y = (p.wy as number) + oy * (p.z as number) * 14;
    p.bk = beam(p.x, p.y);
  };
  const ambUpdate = (p: Particle, dt: number, t: number) => {
    const v = cfg.current.speed / 6,
      z = p.z as number;
    let wx = p.wx as number,
      wy = p.wy as number;
    if (p.k === 'flake') {
      wy += (6 + 10 * z) * v * (p.sp as number) * dt;
      wx += (Math.sin(p.flip) * 7 + Math.sin(t * 0.4 + p.ph) * 3) * v * dt;
      p.rot += p.vr * v * dt;
      p.flip += p.vf * v * dt;
      if (wy > amb.h + 14) {
        wy = -14;
        wx = rnd(0, amb.w);
      }
    } else {
      wy -= (3 + 12 * z) * v * (p.sp as number) * dt * (p.k === 'bokeh' ? 0.35 : 1);
      wx += Math.sin(t * 0.5 * (p.sp as number) + p.ph) * (4 + 8 * z) * v * dt;
      if (wy < -26) {
        wy = amb.h + 26;
        wx = rnd(0, amb.w);
      }
    }
    if (wx < -30) wx += amb.w + 60;
    else if (wx > amb.w + 30) wx -= amb.w + 60;
    p.wx = wx;
    p.wy = wy;
    placeMote(p);
    return true;
  };
  const ambAlpha = (p: Particle, t: number) => {
    const k = (cfg.current.twinkle / 10) * (p.k === 'bokeh' ? 0.4 : 0.65),
      tw = 0.5 + 0.5 * Math.sin(t * p.tw + p.ph);
    return (p.base as number) * (1 - k + k * tw) * (1 + 1.4 * (p.bk as number));
  };
  const mote = (anywhere: boolean) => {
    const z = Math.pow(rand(), 1.35),
      kind = z > 0.86 ? 'bokeh' : rand() < 0.2 ? 'flake' : 'dot';
    return part({
      k: kind,
      z,
      wx: rnd(-20, amb.w + 20),
      wy: anywhere ? rnd(0, amb.h) : kind === 'flake' ? -12 : amb.h + 12,
      x: 0,
      y: 0,
      age: 0,
      life: Infinity,
      ph: rnd(0, TAU),
      tw: rnd(1.2, 3.6),
      sp: rnd(0.6, 1.3),
      shade: pick(),
      shape: shp(),
      rot: rnd(0, TAU),
      vr: rnd(-1.2, 1.2),
      flip: rnd(0, TAU),
      vf: rnd(1.4, 3.6) * (rand() < 0.5 ? -1 : 1),
      size:
        kind === 'bokeh'
          ? lerp(9, 22, (z - 0.86) / 0.14)
          : kind === 'flake'
            ? lerp(3.5, 8.5, z)
            : lerp(0.9, 3, z),
      base:
        kind === 'bokeh' ? rnd(0.35, 0.6) : kind === 'flake' ? lerp(0.55, 1, z) : lerp(0.3, 1, z),
      add: kind !== 'flake',
      bk: 0,
      update: ambUpdate,
      alpha: ambAlpha,
    });
  };

  amb.tickers.push({
    active: () => !amb.still,
    fn(dt) {
      const e = Math.min(1, dt * 3);
      ox += (tx - ox) * e;
      oy += (ty - oy) * e;
      acc += cfg.current.twinkle * 0.4 * dt; // occasional four-point glints on a mote
      while (acc >= 1) {
        acc--;
        const ms = amb.ps.filter((p) => p.update === ambUpdate && p.k !== 'bokeh');
        const mo = ms[(rand() * ms.length) | 0];
        if (mo)
          amb.spawn(
            star(mo.x, mo.y, lerp(5, 11, mo.z as number) * (1 + (mo.bk as number)), rnd(0.5, 0.9), {
              follow: mo,
            }),
          );
      }
      if (auto && (themeT += dt) > 0.5) {
        themeT = 0;
        amb.dark = isDarkAt(root);
      }
    },
  });

  const fill = () => {
    const want = Math.round(cfg.current.count),
      motes = amb.ps.filter((p) => p.update === ambUpdate);
    if (motes.length > want) {
      const drop = new Set(motes.slice(want));
      amb.ps = amb.ps.filter((p) => !drop.has(p) && !(p.follow && drop.has(p.follow)));
    }
    for (let i = motes.length; i < want; i++) {
      const p = mote(true);
      placeMote(p);
      amb.ps.push(p);
    }
    if (amb.still) amb.draw();
    else wake();
  };

  const onMove = (e: PointerEvent) => {
    if (!cfg.current.parallax) return;
    const r = root.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width - 0.5;
    ty = (e.clientY - r.top) / r.height - 0.5;
  };
  const onLeave = () => {
    tx = ty = 0;
  };
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerleave', onLeave);

  return {
    fill,
    gate(inView: boolean, reduced: boolean) {
      m.gate(inView, reduced);
      if (reduced) amb.draw();
    },
    dispose() {
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      m.dispose();
    },
  };
}

/**
 * 金粉微粒 — an ambient layer of gold dust to put behind any content. Three depths: far
 * motes small and dim, near ones large and soft like bokeh in front of the lens, and
 * between them slowly tumbling flakes of gold leaf that glint when they face you. Motes
 * crossing the light shaft light up, now and then one flashes a four-point star, and near
 * motes follow the pointer more than far ones. Drawn on the shared particle engine; it
 * pauses off-screen and in hidden tabs, and stands still under reduced motion.
 */
export const GoldDust = React.forwardRef<HTMLDivElement, GoldDustProps>(
  (
    {
      count = 90,
      speed = 6,
      twinkle = 6,
      parallax = true,
      shaft = true,
      vignette = true,
      backdrop = true,
      tone = 'dark',
      className,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const ref = useComposedRefs<HTMLDivElement | null>(rootRef, forwardedRef);
    const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
    const cfg = useLatest<Cfg>({ count, speed, twinkle, parallax, shaft });
    const gate = useMotionGate(rootRef);
    const ctl = React.useRef<ReturnType<typeof createAmbient> | null>(null);
    const gateRef = useLatest(gate);

    React.useLayoutEffect(() => {
      const root = rootRef.current;
      if (!root) return;
      const c = createAmbient(root, canvasRef.current, cfg, tone === 'auto');
      ctl.current = c;
      c.gate(gateRef.current.inView, gateRef.current.reduced);
      c.fill();
      return () => {
        c.dispose();
        ctl.current = null;
      };
    }, [cfg, gateRef, tone]);

    React.useEffect(() => {
      ctl.current?.gate(gate.inView, gate.reduced);
    }, [gate.inView, gate.reduced]);

    React.useEffect(() => {
      ctl.current?.fill();
    }, [count]);

    return (
      <div
        ref={ref}
        className={cn(
          'aui-fx aui-fx-dust',
          backdrop && 'aui-fx-dust-backdrop',
          shaft && 'aui-fx-dust-shaft',
          vignette && 'aui-fx-dust-vignette',
          className,
        )}
        {...props}
      >
        <canvas ref={canvasRef} className="aui-fx-dust-canvas" aria-hidden="true" />
        {children}
      </div>
    );
  },
);
GoldDust.displayName = 'GoldDust';
