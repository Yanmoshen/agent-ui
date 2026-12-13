import { describe, expect, it } from 'vitest';
import { formatDate, formatNumber, formatPercent, tickFormatter } from './format';
import { nearestIndex, valueDomain, valueTicks, xModel } from './scales';
import { stackValues } from './stack';
import { decimate } from './decimate';
import { lerpTree, sameTree } from './tween';

describe('formatNumber', () => {
  it('groups thousands, Chinese locale', () => {
    expect(formatNumber(1234567)).toBe('1,234,567');
    expect(formatNumber(-42)).toBe('-42');
    expect(formatNumber(3.14159)).toBe('3.14');
    expect(formatNumber(NaN)).toBe('—');
  });
  it('abbreviates to 万 and 亿 when asked', () => {
    expect(formatNumber(123456, { abbreviate: 'auto' })).toBe('12.35万');
    expect(formatNumber(9999, { abbreviate: 'auto' })).toBe('9,999');
    expect(formatNumber(250000000, { abbreviate: 'auto' })).toBe('2.5亿');
    expect(formatNumber(50000, { abbreviate: 'wan' })).toBe('5万');
    expect(formatNumber(-3_600_000, { abbreviate: 'auto', digits: 1 })).toBe('-360.0万');
  });
  it('adds prefix, suffix and sign', () => {
    expect(formatNumber(12, { prefix: '¥', suffix: '元', signed: true })).toBe('+¥12元');
    expect(formatNumber(-12, { prefix: '¥' })).toBe('-¥12');
  });
  it('formats percentages and dates', () => {
    expect(formatPercent(0.1234)).toBe('12.3%');
    expect(formatPercent(0.5)).toBe('50%');
    const d = new Date(2026, 2, 5, 14, 30);
    expect(formatDate(d, 'month')).toBe('3月');
    expect(formatDate(d, 'day')).toBe('3月5日');
    expect(formatDate(d, 'quarter', true)).toBe('2026 Q1');
    expect(formatDate(d, 'minute')).toBe('14:30');
    expect(formatDate(new Date(2026, 0, 1), 'month')).toBe('2026年1月');
  });
  it('picks tick digits from the step', () => {
    expect([0, 0.5, 1].map(tickFormatter([0, 0.5, 1]))).toEqual(['0', '0.5', '1']);
    expect([0, 20000, 40000].map(tickFormatter([0, 20000, 40000], { abbreviate: 'auto' }))).toEqual(
      ['0', '2万', '4万'],
    );
  });
});

describe('scales', () => {
  it('rounds the value domain out to nice numbers and keeps zero', () => {
    expect(valueDomain([[42, 91]])).toEqual([0, 100]);
    expect(valueDomain([[42, 91]], { includeZero: false })).toEqual([40, 100]);
    expect(valueDomain([[-12, 30]])).toEqual([-20, 30]);
    expect(valueDomain([[5, 5]])).toEqual([0, 5]);
    expect(valueDomain([[]])).toEqual([0, 1]);
    expect(valueDomain([[3, 7]], { max: 10 })).toEqual([0, 10]);
    expect(valueTicks([0, 100], 5)).toEqual([0, 20, 40, 60, 80, 100]);
  });
  it('lays categories out as points (lines) or bands (bars)', () => {
    const pts = xModel(['1月', '2月', '3月'], 200, { layout: 'point' });
    expect(pts.positions).toEqual([0, 100, 200]);
    const bands = xModel(['a', 'b'], 200, { layout: 'band', paddingInner: 0, paddingOuter: 0 });
    expect(bands.positions).toEqual([50, 150]);
    expect(bands.bandwidth).toBe(100);
  });
  it('thins out labels that would overlap', () => {
    const months = Array.from({ length: 12 }, (_, i) => `${i + 1}月`);
    const narrow = xModel(months, 200, { layout: 'point' });
    expect(narrow.ticks.length).toBeLessThan(12);
    expect(narrow.ticks[0]!.label).toBe('1月');
    expect(xModel(months, 1200, { layout: 'point' }).ticks).toHaveLength(12);
  });
  it('uses a time axis for many dates', () => {
    const days = Array.from({ length: 60 }, (_, i) => new Date(2026, 0, 1 + i));
    const m = xModel(days, 600, { layout: 'point' });
    expect(m.kind).toBe('time');
    expect(m.positions[0]).toBe(0);
    expect(m.positions[59]).toBeCloseTo(600);
  });
});

describe('nearestIndex (tooltip nearest point)', () => {
  it('finds the closest position by bisection', () => {
    const xs = [0, 10, 20, 30];
    expect(nearestIndex(xs, -5)).toBe(0);
    expect(nearestIndex(xs, 4)).toBe(0);
    expect(nearestIndex(xs, 6)).toBe(1);
    expect(nearestIndex(xs, 26)).toBe(3);
    expect(nearestIndex(xs, 999)).toBe(3);
    expect(nearestIndex([], 5)).toBe(-1);
  });
  it('handles 5,000 uneven points', () => {
    const xs = Array.from({ length: 5000 }, (_, i) => i * 0.2 + (i % 7) * 0.01);
    for (const i of [0, 1, 777, 2500, 4999]) expect(nearestIndex(xs, xs[i]! + 0.04)).toBe(i);
  });
});

describe('stackValues', () => {
  const v = [
    [18, 22, 25],
    [12, 13, 15],
    [8, 9, 9],
  ];
  it('stacks series on each other', () => {
    const s = stackValues(v);
    expect(s.y0[0]).toEqual([0, 0, 0]);
    expect(s.y1[0]).toEqual([18, 22, 25]);
    expect(s.y0[2]).toEqual([30, 35, 40]);
    expect(s.y1[2]).toEqual([38, 44, 49]);
    expect(s.totals).toEqual([38, 44, 49]);
  });
  it('100% mode fills 0–1', () => {
    const s = stackValues(v, { normalize: true });
    s.y1[2]!.forEach((t) => expect(t).toBeCloseTo(1));
    expect(s.y1[0]![0]).toBeCloseTo(18 / 38);
    expect(s.sums).toEqual([38, 44, 49]);
  });
  it('stacks negatives down from zero and honours weights', () => {
    const s = stackValues([
      [10, -4],
      [5, -6],
    ]);
    expect(s.y0[1]![1]).toBe(-10);
    expect(s.y1[1]![1]).toBe(-4);
    const hidden = stackValues(v, { weights: [1, 0, 1] });
    expect(hidden.y0[2]).toEqual([18, 22, 25]);
    expect(hidden.totals).toEqual([26, 31, 34]);
  });
  it('treats missing numbers as zero', () => {
    const s = stackValues([
      [1, NaN],
      [2, 3],
    ]);
    expect(s.y1[1]).toEqual([3, 3]);
  });
});

describe('lerpTree (data updates ease from the old values)', () => {
  it('interpolates nested numbers', () => {
    expect(lerpTree({ v: [0, 10], d: [0, 100] }, { v: [10, 20], d: [0, 200] }, 0.5)).toEqual({
      v: [5, 15],
      d: [0, 150],
    });
  });
  it('tells equal trees apart from changed ones', () => {
    expect(sameTree({ v: [1, NaN], d: [0, 1] }, { v: [1, NaN], d: [0, 1] })).toBe(true);
    expect(sameTree({ v: [1, 2] }, { v: [1, 3] })).toBe(false);
    expect(sameTree([1], [1, 2])).toBe(false);
  });
  it('grows added points from zero and keeps gaps', () => {
    expect(lerpTree([1], [3, 8], 0.5)).toEqual([2, 4]);
    const r = lerpTree([1, 2], [NaN, 4], 0.5);
    expect(r[0]).toBeNaN();
    expect(r[1]).toBe(3);
  });
});

describe('decimate (dense lines)', () => {
  it('keeps the low and high of every 2 px, in order, plus both ends', () => {
    const xs = Array.from({ length: 1000 }, (_, i) => i * 0.1); // 100 px
    const ys = xs.map((_, i) => Math.sin(i / 7) * 50 + (i === 555 ? 400 : 0));
    const idx = decimate(xs, ys);
    expect(idx.length).toBeLessThanOrEqual(102);
    expect(idx[0]).toBe(0);
    expect(idx[idx.length - 1]).toBe(999);
    expect(idx).toContain(555); // a spike survives
    for (let i = 1; i < idx.length; i++) expect(idx[i]).toBeGreaterThan(idx[i - 1]!);
  });
  it('keeps gaps', () => {
    const xs = [0, 0.5, 1, 1.5, 2, 2.5];
    const idx = decimate(xs, [1, 2, NaN, 3, 4, 5]);
    expect(idx).toContain(2);
  });
});
