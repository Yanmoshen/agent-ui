import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  dockShifts,
  falloff,
  pointerLoopRunning,
  smoothK,
  springAtRest,
  stepSpring,
  wake,
  type FalloffCurve,
} from './engine';
import { repelTarget } from './repel-text';
import { revealRange, revealWindows, unitLight } from './scroll-reveal-text';

const CURVES: FalloffCurve[] = ['smooth', 'gaussian', 'cosine', 'linear', 'quad'];

describe('falloff', () => {
  it('is 1 at the pointer, 0 at and beyond the radius, for every curve', () => {
    for (const c of CURVES) {
      expect(falloff(0, 100, c)).toBeCloseTo(1, 6);
      expect(falloff(100, 100, c)).toBe(0);
      expect(falloff(250, 100, c)).toBe(0);
      expect(falloff(-30, 100, c)).toBeCloseTo(falloff(30, 100, c), 9);
    }
  });

  it('falls monotonically and stays in [0, 1]', () => {
    for (const c of CURVES) {
      let prev = 1;
      for (let d = 0; d <= 100; d += 2.5) {
        const v = falloff(d, 100, c);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
        expect(v).toBeLessThanOrEqual(prev + 1e-12);
        prev = v;
      }
    }
  });

  it('has the documented shapes at the half radius', () => {
    expect(falloff(50, 100, 'linear')).toBeCloseTo(0.5);
    expect(falloff(50, 100, 'quad')).toBeCloseTo(0.25);
    expect(falloff(50, 100, 'cosine')).toBeCloseTo(0.5);
    expect(falloff(50, 100, 'smooth')).toBeCloseTo(0.5);
    // gaussian is the narrowest bell: it gathers the effect close to the pointer
    expect(falloff(50, 100, 'gaussian')).toBeCloseTo(0.317, 2);
    expect(falloff(50, 100, 'gaussian')).toBeLessThan(falloff(50, 100, 'smooth'));
  });

  it('is 0 for a zero or invalid radius', () => {
    expect(falloff(0, 0)).toBe(0);
    expect(falloff(0, Number.NaN)).toBe(0);
  });
});

describe('smoothK', () => {
  it('jumps with no smoothing and never overshoots', () => {
    expect(smoothK(16, 0)).toBe(1);
    for (const s of [0.1, 0.5, 1]) {
      const k = smoothK(16, s);
      expect(k).toBeGreaterThan(0);
      expect(k).toBeLessThan(1);
    }
  });

  it('is frame-rate independent: two half steps equal one whole step', () => {
    const one = smoothK(32, 0.5);
    const half = smoothK(16, 0.5);
    expect(1 - (1 - half) * (1 - half)).toBeCloseTo(one, 10);
  });
});

describe('stepSpring', () => {
  it('overshoots when under-damped, then settles on the target', () => {
    const s = { x: 0, v: 0 };
    let max = 0;
    for (let t = 0; t < 3000; t += 16) {
      stepSpring(s, 20, 180, 13, 16);
      max = Math.max(max, s.x);
    }
    expect(max).toBeGreaterThan(20.5); // a little overshoot
    expect(max).toBeLessThan(30); // but only a little
    expect(springAtRest(s, 20)).toBe(true);
  });

  it('does not overshoot when critically damped', () => {
    const k = 180;
    const s = { x: 0, v: 0 };
    let max = 0;
    for (let t = 0; t < 3000; t += 16) {
      stepSpring(s, 20, k, 2 * Math.sqrt(k), 16);
      max = Math.max(max, s.x);
    }
    expect(max).toBeLessThanOrEqual(20 + 1e-6);
    expect(springAtRest(s, 20)).toBe(true);
  });

  it('stays stable on a long frame (the step is capped and sub-stepped)', () => {
    const s = { x: 0, v: 0 };
    stepSpring(s, 10, 600, 5, 1000);
    expect(Number.isFinite(s.x)).toBe(true);
    expect(Math.abs(s.x)).toBeLessThan(40);
  });

  it('springs back to rest after a kick', () => {
    const s = { x: 0, v: 500 };
    for (let t = 0; t < 4000; t += 16) stepSpring(s, 0, 180, 13, 16);
    expect(springAtRest(s, 0)).toBe(true);
  });
});

describe('dockShifts', () => {
  const lefts = [0, 10, 20, 30, 40];
  const widths = [10, 10, 10, 10, 10];

  it('keeps everything still without growth', () => {
    expect(dockShifts(lefts, widths, [0, 0, 0, 0, 0], 25)).toEqual([0, 0, 0, 0, 0]);
  });

  it('pushes neighbours apart around the pointer and keeps its point still', () => {
    const extras = [0, 4, 10, 4, 0];
    const sh = dockShifts(lefts, widths, extras, 25); // pointer in the middle of unit 2
    expect(sh[2]).toBeCloseTo(0); // the unit under the pointer stays put
    expect(sh[0]).toBeLessThan(0); // left side moves left
    expect(sh[4]).toBeGreaterThan(0); // right side moves right
    expect(sh[4]! - sh[0]!).toBeCloseTo(18); // all the extra width, shared out
    // a grown unit's two neighbours clear it: no overlap
    expect(sh[2]! - sh[1]!).toBeCloseTo((extras[1]! + extras[2]!) / 2);
  });
});

describe('repelTarget', () => {
  it('pushes away from the pointer, strongest close by, nothing outside the radius', () => {
    const near = repelTarget(110, 50, 100, 50, 80, 20);
    expect(near.x).toBeGreaterThan(0);
    expect(near.y).toBeCloseTo(0);
    const far = repelTarget(170, 50, 100, 50, 80, 20);
    expect(far.x).toBeLessThan(near.x);
    expect(repelTarget(200, 50, 100, 50, 80, 20)).toEqual({ x: 0, y: 0 });
    // straight under the pointer: up
    expect(repelTarget(100, 50, 100, 50, 80, 20).y).toBeCloseTo(-20);
  });
});

describe('scroll reveal windows', () => {
  it('lights units in order, inside 0–1, the front `front` units wide', () => {
    const w = revealWindows(10, 3);
    expect(w).toHaveLength(10);
    expect(w[0]!.a).toBe(0);
    expect(w[9]!.b).toBeCloseTo(1);
    for (let i = 1; i < 10; i++) expect(w[i]!.a).toBeGreaterThan(w[i - 1]!.a);
    for (const x of w) {
      expect(x.m).toBeGreaterThan(x.a);
      expect(x.m).toBeLessThan(x.b);
    }
    // about three units in progress at once
    const at = 0.5;
    const lighting = w.filter((x) => x.a < at && at < x.b).length;
    expect(lighting).toBeGreaterThanOrEqual(2);
    expect(lighting).toBeLessThanOrEqual(4);
  });

  it('lights a unit across its window and flares it in the middle', () => {
    const w = { a: 0.2, b: 0.4, m: 0.32 };
    expect(unitLight(0.1, w)).toEqual({ k: 0, flare: 0 });
    expect(unitLight(0.5, w)).toEqual({ k: 1, flare: 0 });
    expect(unitLight(0.32, w).flare).toBeCloseTo(1);
    expect(unitLight(0.3, w).k).toBeCloseTo(0.5);
    expect(unitLight(0.36, w).flare).toBeGreaterThan(0);
    expect(unitLight(0.36, w).flare).toBeLessThan(1);
  });

  it('maps viewport offsets to the cover range', () => {
    // top at 100% of the viewport is the very start; bottom at 0% the very end
    expect(revealRange(100, 0, 800, 400)).toEqual({ from: 0, to: 100 });
    const r = revealRange(85, 45, 800, 400);
    expect(r.from).toBeCloseTo((0.15 * 800 * 100) / 1200);
    expect(r.to).toBeCloseTo(((1200 - 0.45 * 800) * 100) / 1200);
    expect(r.to).toBeGreaterThan(r.from);
  });
});

describe('shared pointer loop', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('runs while a ticker is busy and stops when it settles', () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    let left = 3;
    wake(() => --left > 0);
    expect(pointerLoopRunning()).toBe(true);
    let t = 0;
    while (frames.length) {
      t += 16;
      frames.shift()!(t);
    }
    expect(left).toBe(0);
    expect(pointerLoopRunning()).toBe(false);
  });
});
