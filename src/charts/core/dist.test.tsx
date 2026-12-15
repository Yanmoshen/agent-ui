import { describe, expect, it } from 'vitest';
import { bandAt } from '../bullet-chart';
import { calendarLayout, monthLabels, toDay, weekdayIndex } from './calendar';
import { bubbleAt, pointIndex } from './nearest';
import { levelOf, levelThresholds, rampAt, rampColor, rampDomain } from './ramp';
import { bandIndex } from './scales';
import {
  binValues,
  boxStats,
  bubbleRadius,
  density,
  funnelSteps,
  linearFit,
  waterfallSteps,
} from './stats';
import { MarkWriter } from './svg';

describe('histogram bins', () => {
  it('puts edges on round numbers and counts every value once', () => {
    const b = binValues([1, 12, 19.5, 20, 33, 47, 50], { bins: 5 });
    expect(b.edges).toEqual([0, 10, 20, 30, 40, 50]);
    // 20 starts the third bin; 50, the last edge, stays in the last one
    expect(b.counts).toEqual([1, 2, 1, 1, 2]);
    expect(b.total).toBe(7);
  });
  it('keeps decimal edges clean', () => {
    expect(binValues([0.11, 0.39], { binWidth: 0.1 }).edges).toEqual([0.1, 0.2, 0.3, 0.4]);
    expect(binValues([0.02, 0.58], { bins: 6 }).edges).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
  });
  it('takes cut points, adding a bin for values outside them', () => {
    const b = binValues([5, 60, 99, 100, 250], { thresholds: [100, 50] });
    expect(b.edges).toEqual([5, 50, 100, 250]);
    expect(b.counts).toEqual([1, 2, 2]);
    expect(binValues([60, 70], { thresholds: [50, 100] }).edges).toEqual([50, 100]);
  });
  it('handles one value, no value and values that are not numbers', () => {
    expect(binValues([7, 7, 7])).toEqual({ edges: [6.5, 7.5], counts: [3], total: 3 });
    expect(binValues([NaN, Infinity])).toEqual({ edges: [], counts: [], total: 0 });
    expect(binValues([1, NaN, 2], { bins: 1 }).total).toBe(2);
  });
  it('draws a density that integrates to 1', () => {
    const at = Array.from({ length: 400 }, (_, i) => -20 + i * 0.2);
    const area = density([10, 12, 13, 20, 31], at).reduce((a, b) => a + b * 0.2, 0);
    expect(area).toBeCloseTo(1, 2);
    // the gridded sum for many values agrees with the plain one
    const many = Array.from({ length: 600 }, (_, i) => (i * 37) % 101);
    const plain = many.reduce((a, d) => a + Math.exp(-0.5 * ((40 - d) / 6) ** 2), 0);
    expect(density(many, [40], 6)[0]).toBeCloseTo(plain / (600 * 6 * Math.sqrt(2 * Math.PI)), 5);
  });
});

describe('box plot statistics', () => {
  it('finds quartiles, Tukey whiskers and outliers', () => {
    const s = boxStats([1, 2, 3, 4, 5, 6, 7, 8, 40])!;
    expect([s.q1, s.median, s.q3]).toEqual([3, 5, 7]);
    // fences at -3 and 13: the whiskers end on values, not on the fences
    expect([s.min, s.max]).toEqual([1, 8]);
    expect(s.outliers).toEqual([40]);
    expect(s.count).toBe(9);
  });
  it('interpolates, and range 0 runs to the ends', () => {
    expect(boxStats([1, 2, 3, 4])!.q1).toBe(1.75);
    const s = boxStats([1, 2, 3, 4, 100], 0)!;
    expect([s.min, s.max, s.outliers.length]).toEqual([1, 100, 0]);
    expect(boxStats([])).toBeNull();
  });
});

describe('waterfall running totals', () => {
  it('carries changes, sets and shows totals', () => {
    const s = waterfallSteps([
      { value: 320, total: true },
      { value: 148.1 },
      { value: -74.3 },
      { total: true },
      { value: -500 },
      { value: 10, total: true },
      { value: 5 },
    ]);
    expect(s.map((x) => [x.kind, x.start, x.end])).toEqual([
      ['total', 0, 320],
      ['up', 320, 468.1],
      ['down', 468.1, 393.8],
      ['total', 0, 393.8],
      ['down', 393.8, -106.2],
      ['total', 0, 10],
      ['up', 10, 15],
    ]);
  });
  it('treats a missing change as nothing', () => {
    expect(waterfallSteps([{ value: NaN }, { value: 3 }]).map((x) => x.end)).toEqual([0, 3]);
  });
});

describe('funnel conversion', () => {
  it('gives step and overall rates and the loss', () => {
    const s = funnelSteps([1000, 400, 100]);
    expect(s.map((x) => x.rate)).toEqual([1, 0.4, 0.25]);
    expect(s.map((x) => x.overall)).toEqual([1, 0.4, 0.1]);
    expect(s.map((x) => x.lost)).toEqual([0, 600, 300]);
  });
  it('never divides by an empty stage', () => {
    const s = funnelSteps([10, 0, 5]);
    expect(s[1]!.rate).toBe(0);
    expect(s[2]!.rate).toBeNaN();
    expect(s[2]!.overall).toBe(0.5);
    expect(funnelSteps([0, 0])[1]!.overall).toBeNaN();
  });
});

describe('calendar layout', () => {
  it('lays a year out in weeks from Monday', () => {
    const l = calendarLayout(new Date(2026, 0, 1), new Date(2026, 11, 31));
    expect(l.days).toHaveLength(365);
    expect(l.cols).toBe(53);
    // 2026-01-01 is a Thursday, the 5th the first Monday
    expect([l.days[0]!.col, l.days[0]!.row]).toEqual([0, 3]);
    expect([l.days[4]!.key, l.days[4]!.col, l.days[4]!.row]).toEqual([20260105, 1, 0]);
    expect(l.months).toHaveLength(12);
    expect(l.days.at(-1)!.key).toBe(20261231);
  });
  it('handles leap years, Sunday starts and the month view', () => {
    expect(calendarLayout(new Date(2028, 0, 1), new Date(2028, 11, 31)).days).toHaveLength(366);
    expect(weekdayIndex(new Date(2026, 0, 4), 0)).toBe(0);
    expect(weekdayIndex(new Date(2026, 0, 4), 1)).toBe(6);
    const m = calendarLayout(new Date(2026, 10, 1), new Date(2026, 10, 30), { view: 'month' });
    // 1 November 2026 is a Sunday: the last column of the first of six rows
    expect([m.days[0]!.col, m.days[0]!.row, m.cols, m.rows]).toEqual([6, 0, 7, 6]);
    expect([m.days[1]!.col, m.days[1]!.row]).toEqual([0, 1]);
  });
  it('reads dates as local days and rejects nonsense', () => {
    const d = toDay('2026-03-05')!;
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 2, 5, 0]);
    expect(toDay('2026-02-31')).toBeNull();
    expect(toDay('昨天')).toBeNull();
  });
  it('drops a month label that would touch the next', () => {
    const l = calendarLayout(new Date(2026, 0, 30), new Date(2026, 2, 31));
    expect(monthLabels(l.months).map((m) => m.month)).toEqual([1, 2]);
  });
});

describe('nearest point in two dimensions', () => {
  it('agrees with a full search', () => {
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const xs = Array.from({ length: 500 }, () => rnd() * 600);
    const ys = Array.from({ length: 500 }, () => rnd() * 300);
    const index = pointIndex(xs, ys);
    for (let k = 0; k < 50; k++) {
      const [x, y] = [rnd() * 600, rnd() * 300];
      const d = xs.map((v, i) => Math.hypot(v - x, ys[i]! - y));
      expect(d[index.find(x, y)]).toBeCloseTo(Math.min(...d), 9);
    }
  });
  it('respects the radius, gaps and skipped points', () => {
    const index = pointIndex([0, 10, NaN], [0, 0, 0], (i) => i === 1);
    expect(index.find(9, 0)).toBe(0);
    expect(index.find(9, 0, 5)).toBe(-1);
    expect(pointIndex([], []).find(0, 0)).toBe(-1);
  });
  it('picks the small bubble on top of the large one', () => {
    const at = (x: number) => bubbleAt(x, 0, [0, 10], [0, 0], [40, 8]);
    expect(at(12)).toBe(1);
    expect(at(-20)).toBe(0);
    expect(at(44)).toBe(0);
    expect(at(60)).toBe(-1);
  });
  it('finds the band between uneven edges', () => {
    expect([-5, 0, 29, 30, 99, 200].map((x) => bandIndex([0, 30, 100], x))).toEqual([
      0, 0, 0, 1, 1, 1,
    ]);
    expect(bandIndex([], 4)).toBe(-1);
  });
});

describe('fits, sizes and colour levels', () => {
  it('fits a line and scales bubbles by area', () => {
    const f = linearFit([0, 1, 2, NaN], [1, 3, 5, 9])!;
    expect([f.slope, f.intercept, f.r2, f.from, f.to]).toEqual([2, 1, 1, 0, 2]);
    expect(linearFit([3, 3], [1, 2])).toBeNull();
    expect(bubbleRadius(25, 100, 40)).toBe(20);
    expect(bubbleRadius(-1, 100, 40, 4)).toBe(4);
  });
  it('keeps colours fixed per value', () => {
    expect(rampDomain([212, 588])).toEqual([0, 600]);
    expect(rampDomain([212, 588], [0, 1000])).toEqual([0, 1000]);
    expect(rampColor(0)).toBe('var(--aui-chart-seq-0)');
    expect(rampColor(2)).toBe('var(--aui-chart-seq-5)');
    expect(rampColor(0.5, ['white', 'black'])).toBe('color-mix(in oklab, black 50%, white)');
    expect(rampAt(5, [5, 5])).toBe(0);
  });
  it('cuts levels at round values', () => {
    expect(levelThresholds(9800, 5)).toEqual([2000, 4000, 6000, 8000]);
    expect([0, NaN, 1, 2000, 9800].map((v) => levelOf(v, [2000, 4000, 6000, 8000]))).toEqual([
      0, 0, 1, 2, 5,
    ]);
    expect([50, 70, 85, 120].map((v) => bandAt(v, [70, 85, 100]))).toEqual([0, 1, 2, 2]);
  });
});

describe('mark paths', () => {
  it('writes the same path data as joined strings, across buffer growth', () => {
    const w = new MarkWriter('l-3 4Z');
    let plain = '';
    for (let i = 0; i < 2000; i++) {
      const x = (i * 7919) % 12345;
      const y = i % 9 ? (i * 31) % 1000 : -i / 10;
      w.add(x + 0.2, y);
      plain += `M${x} ${Math.round(y) || 0}l-3 4Z`;
    }
    expect(String(w)).toBe(plain);
    expect(String(new MarkWriter('h1'))).toBe('');
  });
});

describe('point index of a large cloud', () => {
  it('is exact from the first lookup, while the tree is still being built', () => {
    const n = 6000;
    const xs = Array.from({ length: n }, (_, i) => ((i * 7919) % 10007) / 10);
    const ys = Array.from({ length: n }, (_, i) => ((i * 104729) % 10009) / 20);
    const index = pointIndex(xs, ys, (i) => i % 7 === 0);
    for (let k = 0; k < 12; k++) {
      const [x, y] = [(k * 83.3) % 1000, (k * 41.7) % 500];
      let best = Infinity;
      for (let i = 0; i < n; i++)
        if (i % 7) best = Math.min(best, Math.hypot(xs[i]! - x, ys[i]! - y));
      const i = index.find(x, y);
      expect(i % 7).not.toBe(0);
      expect(Math.hypot(xs[i]! - x, ys[i]! - y)).toBeCloseTo(best, 9);
    }
    expect(index.find(-500, -500, 20)).toBe(-1);
  });
});
