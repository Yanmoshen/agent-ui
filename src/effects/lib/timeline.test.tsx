import { describe, expect, it } from 'vitest';
import {
  circ,
  clamp,
  eBack,
  eIn,
  eIO,
  eOut,
  eSine,
  hash,
  invEIO,
  lerp,
  mulberry,
  seg,
  star4,
} from './timeline';

describe('timeline helpers', () => {
  it('clamp, lerp and seg map time into segments', () => {
    expect(clamp(-1)).toBe(0);
    expect(clamp(2)).toBe(1);
    expect(clamp(5, 0, 10)).toBe(5);
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(seg(100, 200, 300)).toBe(0);
    expect(seg(250, 200, 300)).toBe(0.5);
    expect(seg(400, 200, 300)).toBe(1);
  });

  it('easings start at 0, end at 1 and keep their shape', () => {
    for (const e of [eIn, eOut, eIO, eSine, eBack]) {
      expect(e(0)).toBeCloseTo(0, 10);
      expect(e(1)).toBeCloseTo(1, 10);
    }
    expect(eIn(0.5)).toBeCloseTo(0.125);
    expect(eOut(0.5)).toBeCloseTo(0.875);
    expect(eIO(0.5)).toBeCloseTo(0.5);
    expect(eSine(0.5)).toBeCloseTo(0.5);
    // eBack overshoots past 1 before settling
    expect(Math.max(...Array.from({ length: 99 }, (_, i) => eBack((i + 1) / 100)))).toBeGreaterThan(
      1,
    );
  });

  it('invEIO inverts eIO', () => {
    for (const y of [0.05, 0.3, 0.5, 0.7, 0.95]) expect(eIO(invEIO(y))).toBeCloseTo(y, 9);
  });

  it('mulberry repeats per seed, hash is stable in [0, 1)', () => {
    const a = mulberry(7),
      b = mulberry(7);
    const xs = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(xs);
    xs.forEach((x) => expect(x >= 0 && x < 1).toBe(true));
    expect(hash(3)).toBe(hash(3));
    expect(hash(3) >= 0 && hash(3) < 1).toBe(true);
  });

  it('circ and star4 build path data', () => {
    expect(circ(0, 0, 0)).toBe('');
    expect(circ(10, 5, 2)).toBe('M8.00 5.00a2.00 2.00 0 1 0 4.00 0a2.00 2.00 0 1 0 -4.00 0');
    expect(star4(0, 0, 10).startsWith('M0 -10 Q')).toBe(true);
  });
});
