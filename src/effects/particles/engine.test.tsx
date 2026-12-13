import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mulberry } from '../lib/timeline';
import {
  aliveCount,
  flake,
  Layer,
  loopRunning,
  register,
  setRandom,
  spark,
  unregister,
  type Owner,
} from './engine';

let frames: FrameRequestCallback[] = [];
let now = 0;

beforeEach(() => {
  frames = [];
  now = 0;
  setRandom(mulberry(1));
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    frames.push(cb);
    return frames.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = [];
  });
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  setRandom();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Runs scheduled frames at 60 fps until none is scheduled (or the limit). */
function runFrames(limit = 2000) {
  let n = 0;
  while (frames.length && n < limit) {
    const cb = frames.shift()!;
    now += 1000 / 60;
    cb(now);
    n++;
  }
  return n;
}

describe('particle engine', () => {
  it('caps a layer: at the cap the oldest particle goes first', () => {
    const L = new Layer(null, { max: 5 });
    L.resize(400, 300);
    const ps = Array.from({ length: 8 }, (_, i) => spark(i, 0, 0, 0));
    ps.forEach((p) => L.add(p));
    expect(L.ps).toHaveLength(5);
    expect(L.ps).toEqual(ps.slice(3));
  });

  it('caps each owner on a shared layer and frees its slots as particles die', () => {
    const L = new Layer(null, { max: 100 });
    L.resize(400, 300);
    const a: Owner = { n: 0, max: 3 },
      b: Owner = { n: 0, max: 10 };
    for (let i = 0; i < 6; i++) L.add(spark(i, 0, 0, 0, { own: a, life: 0.1 }));
    for (let i = 0; i < 4; i++) L.add(spark(i, 0, 0, 0, { own: b, life: 10 }));
    expect(L.ps.filter((p) => p.own === a)).toHaveLength(3);
    expect(a.n).toBe(3);
    expect(b.n).toBe(4);
    // a's oldest went first: the survivors are its last three
    expect(L.ps.filter((p) => p.own === a).map((p) => p.x)).toEqual([3, 4, 5]);
    L.step(0.2); // a's particles are past their life
    expect(a.n).toBe(0);
    expect(b.n).toBe(4);
  });

  it('runs one loop while particles live and stops completely once none is alive', () => {
    const L = new Layer(null, { max: 50 });
    L.resize(400, 300);
    register(L);
    try {
      expect(loopRunning()).toBe(false);
      L.add(flake(200, 100, 0, -50, { life: 0.5 }));
      L.add(spark(200, 100, 30, -30, { life: 0.3 }));
      expect(loopRunning()).toBe(true);
      expect(aliveCount()).toBe(2);
      const n = runFrames();
      expect(n).toBeGreaterThan(10); // it did animate
      expect(n).toBeLessThan(60); // and stopped soon after the last particle died
      expect(aliveCount()).toBe(0);
      expect(loopRunning()).toBe(false);
      expect(frames).toHaveLength(0);
    } finally {
      unregister(L);
    }
  });

  it('does not run for a layer that is off screen or frozen', () => {
    const L = new Layer(null);
    L.resize(400, 300);
    register(L);
    try {
      L.visible = false;
      L.add(spark(1, 1, 0, 0, { life: 5 }));
      expect(runFrames()).toBe(1); // one frame finds nothing busy and does not reschedule
      expect(loopRunning()).toBe(false);
      L.visible = true;
      L.still = true;
      L.add(spark(1, 1, 0, 0, { life: 5 }));
      expect(runFrames()).toBe(1);
      expect(loopRunning()).toBe(false);
    } finally {
      unregister(L);
    }
  });
});
