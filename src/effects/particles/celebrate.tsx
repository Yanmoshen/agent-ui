import * as React from 'react';
import { Button, type ButtonProps } from '../../components/button/button';
import { cn } from '../../lib/cn';
import {
  flake,
  isDarkAt,
  part,
  pick,
  prefersReduced,
  rand,
  rnd,
  spark,
  TAU,
  type Owner,
} from './engine';
import { getOverlay } from './overlay';
import { useWarmOverlay } from './use-layer';

export interface BurstOptions {
  /** Flakes and sparks, 30–400. Default 160. */
  count?: number;
  /** Launch speed, 4–20. Default 11. */
  power?: number;
  /** Gravity, 2–20. Default 9. */
  gravity?: number;
  /** Spread of the fountain in degrees, 20–160. Default 70. */
  spread?: number;
  /**
   * Flakes land on this element's bottom edge and lie flat before fading (the sample's stage
   * floor). Default none: they fall out of view.
   */
  floor?: Element | null;
  /** Squeeze the source element (scale .93 → 1.05 → 1). Default true for an element. */
  bounce?: boolean;
  /** Use the dark-page look. Default: from the theme around the source. */
  dark?: boolean;
}

export interface ShowerOptions {
  /** Flakes, 30–400. Default 160. */
  count?: number;
  /** Gravity, 2–20. Default 9. */
  gravity?: number;
  /** Use the dark-page look. Default: from the page theme. */
  dark?: boolean;
}

/** A point in viewport coordinates (e.g. a pointer event's clientX/clientY). */
export interface CelebratePoint {
  x: number;
  y: number;
}

/** The imperative celebration API. */
export interface CelebrateApi {
  /** A burst of gold from an element (or a viewport point): flash, shockwave, flakes, ribbons. */
  burst(from: Element | CelebratePoint, options?: BurstOptions): void;
  /** Gold leaf showering down from the top of the screen. */
  shower(options?: ShowerOptions): void;
}

const BOUNCE: Keyframe[] = [
  { transform: 'scale(1)' },
  { transform: 'scale(.93)', offset: 0.22 },
  { transform: 'scale(1.05)', offset: 0.6 },
  { transform: 'scale(1)' },
];

/** A burst from `from`; particles count against `own` when given. */
export function burst(
  from: Element | CelebratePoint,
  options: BurstOptions = {},
  own?: Owner,
): void {
  if (typeof window === 'undefined' || prefersReduced()) return;
  const isEl = typeof (from as Element).getBoundingClientRect === 'function';
  const el = isEl ? (from as Element) : null;
  const p = from as CelebratePoint;
  const r = el
    ? el.getBoundingClientRect()
    : { left: p.x - 60, top: p.y - 20, width: 120, height: 40, right: p.x + 60, bottom: p.y + 20 };
  const fx = getOverlay();
  const dk = options.dark ?? isDarkAt(el ?? document.body);
  const cx = r.left + r.width / 2,
    cy = r.top + 4;
  const n = options.count ?? 160,
    P = options.power ?? 11,
    G = (options.gravity ?? 9) * 60,
    S = ((options.spread ?? 70) * Math.PI) / 180;
  const st = options.floor?.getBoundingClientRect();
  const floor = st ? { floor: st.bottom - 3, fx0: st.left + 4, fx1: st.right - 4 } : {};
  const base = { dk, own };
  if (el && (options.bounce ?? true) && typeof (el as HTMLElement).animate === 'function')
    (el as HTMLElement).animate(BOUNCE, { duration: 460, easing: 'ease-out' });
  fx.add(
    part({
      k: 'flash',
      x: cx,
      y: r.top + r.height / 2,
      size: r.width * 1.5,
      life: 0.34,
      age: 0,
      fade: 0.01,
      add: true,
      ...base,
    }),
  );
  fx.add(
    part({
      k: 'ring',
      x: cx,
      y: r.top + r.height / 2,
      r0: r.width * 0.42,
      r1: r.width * 0.42 + (120 * P) / 11,
      sq: 0.62,
      life: 0.6,
      age: 0,
      fade: 0.01,
      add: true,
      ...base,
    }),
  );
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + rnd(-S / 2, S / 2),
      x = cx + rnd(-r.width / 3, r.width / 3);
    if (rand() < 0.22) {
      const sp = P * rnd(60, 120);
      fx.add(spark(x, cy, Math.cos(a) * sp, Math.sin(a) * sp, { g: G * 0.5, ...base }));
    } else {
      const sp = P * rnd(45, 95);
      fx.add(flake(x, cy, Math.cos(a) * sp, Math.sin(a) * sp, { g: G, ...floor, ...base }));
    }
  }
  const m = Math.max(4, Math.round(n / 16));
  for (let i = 0; i < m; i++) {
    const a = -Math.PI / 2 + rnd(-S / 2.4, S / 2.4),
      sp = P * rnd(36, 60);
    fx.add(
      part({
        k: 'streamer',
        x: cx + rnd(-r.width / 4, r.width / 4),
        y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        g: G * 0.38,
        kd: 1.9,
        pts: [],
        n: 22,
        tw: rnd(0, TAU),
        vt: rnd(11, 17),
        w: rnd(5, 8),
        amp: rnd(4, 8),
        ph: rnd(0, TAU),
        shade: pick(),
        age: 0,
        life: rnd(2.2, 3.2),
        fade: 0.8,
        ...base,
      }),
    );
  }
}

/** Gold leaf showering from the top of the screen; particles count against `own`. */
export function shower(options: ShowerOptions = {}, own?: Owner): void {
  if (typeof window === 'undefined' || prefersReduced()) return;
  const fx = getOverlay();
  const dk = options.dark ?? isDarkAt(document.body);
  const n = options.count ?? 160,
    G = (options.gravity ?? 9) * 14,
    W = window.innerWidth;
  for (let i = 0; i < n; i++)
    fx.add(
      flake(rnd(0, W), rnd(-200, -10), rnd(-30, 30), rnd(40, 140), {
        g: G,
        kd: rnd(1.2, 2),
        vf: rnd(3, 7),
        life: rnd(4.5, 7),
        flut: rnd(30, 70),
        dk,
        own,
      }),
    );
  for (let i = 0; i < Math.round(n / 20); i++)
    fx.add(
      part({
        k: 'streamer',
        x: rnd(0, W),
        y: rnd(-120, -20),
        vx: rnd(-20, 20),
        vy: rnd(40, 120),
        g: G * 0.5,
        kd: 1.2,
        pts: [],
        n: 22,
        tw: rnd(0, TAU),
        vt: rnd(8, 13),
        w: rnd(5, 8),
        amp: rnd(4, 8),
        ph: rnd(0, TAU),
        shade: pick(),
        age: 0,
        life: rnd(4.5, 6.5),
        fade: 1,
        dk,
        own,
      }),
    );
}

/**
 * 撒金粉庆祝 — returns `{ burst, shower }`. `burst(element | point, options)` fires from an
 * element: it squeezes, a flash and a gold shockwave go off, flakes of gold leaf tumble out
 * (glinting as they face you) with curling ribbons, and with `floor` they land and lie flat
 * before fading. `shower(options)` lets gold leaf fall from the top of the screen. Defaults
 * passed here apply to every call. The particles of one hook are capped at `maxParticles`
 * (default 900; at the cap the oldest go first). Nothing happens under reduced motion.
 */
export function useCelebrate(
  defaults: BurstOptions & { maxParticles?: number } = {},
): CelebrateApi {
  const { maxParticles = 900, ...rest } = defaults;
  const own = React.useRef<Owner>({ n: 0, max: maxParticles });
  const latest = React.useRef(rest);
  useWarmOverlay();
  React.useLayoutEffect(() => {
    latest.current = rest;
    own.current.max = maxParticles;
  });
  return React.useMemo<CelebrateApi>(
    () => ({
      burst: (from, options) => burst(from, { ...latest.current, ...options }, own.current),
      shower: (options) =>
        shower(
          {
            count: latest.current.count,
            gravity: latest.current.gravity,
            dark: latest.current.dark,
            ...options,
          },
          own.current,
        ),
    }),
    [],
  );
}

export interface CelebrateButtonProps extends ButtonProps, Omit<BurstOptions, 'floor'> {
  /** Flakes land on this element's bottom edge (`parent`: the button's parent). Default none. */
  floor?: Element | 'parent' | null;
  /** Particle cap for this button. Default 900. */
  maxParticles?: number;
}

/**
 * A foil button that bursts gold when clicked (see `useCelebrate`). The click still reaches
 * your `onClick`; call `event.preventDefault()` there to skip the burst.
 */
export const CelebrateButton = React.forwardRef<HTMLButtonElement, CelebrateButtonProps>(
  (
    {
      count,
      power,
      gravity,
      spread,
      floor,
      bounce,
      dark,
      maxParticles,
      onClick,
      className,
      ...props
    },
    ref,
  ) => {
    const api = useCelebrate({ maxParticles });
    return (
      <Button
        ref={ref}
        className={cn('aui-fx aui-fx-celebrate', className)}
        onClick={(e) => {
          onClick?.(e);
          if (e.defaultPrevented) return;
          const btn = e.currentTarget;
          const fl = floor === 'parent' ? btn.parentElement : floor;
          api.burst(btn, { count, power, gravity, spread, bounce, dark, floor: fl });
        }}
        {...props}
      />
    );
  },
);
CelebrateButton.displayName = 'CelebrateButton';
