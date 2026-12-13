import { describe, expect, it } from 'vitest';
import { thresholdAt } from '../gauge-chart';
import {
  arcBounds,
  arcPath,
  gaugeAngle,
  inSpan,
  layoutLabels,
  mergeSmall,
  normAngle,
  pieAngles,
  polarPoint,
  radarPoints,
  rad,
  roseRadius,
  spanAt,
  spreadColumn,
  TAU,
  toPolar,
} from './polar';

const close = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

describe('angles and arcs', () => {
  it('measures angles from 12 o’clock, clockwise', () => {
    expect(toPolar(10, 0, 10, 10).angle).toBeCloseTo(0);
    expect(toPolar(20, 10, 10, 10).angle).toBeCloseTo(Math.PI / 2);
    expect(toPolar(10, 20, 10, 10).angle).toBeCloseTo(Math.PI);
    expect(toPolar(0, 10, 10, 10).angle).toBeCloseTo((3 * Math.PI) / 2);
    expect(toPolar(13, 14, 10, 10).radius).toBeCloseTo(5);
    const [x, y] = polarPoint(0, 0, 10, Math.PI / 2);
    expect(x).toBeCloseTo(10);
    expect(y).toBeCloseTo(0);
    expect(normAngle(-Math.PI / 2)).toBeCloseTo((3 * Math.PI) / 2);
  });
  it('finds the span under an angle, across the 0 seam', () => {
    const spans = [
      { a0: -0.5, a1: 1 },
      { a0: 1, a1: 3 },
      { a0: 3, a1: TAU - 0.5 },
    ];
    expect(spanAt(0.2, spans)).toBe(0);
    expect(spanAt(TAU - 0.2, spans)).toBe(0);
    expect(spanAt(2, spans)).toBe(1);
    expect(spanAt(5, spans)).toBe(2);
    expect(inSpan(1, { a0: 1, a1: 1 })).toBe(false); // a closed (hidden) slice
    expect(inSpan(4, { a0: 0, a1: TAU })).toBe(true);
  });
  it('draws annular sectors and nothing for empty ones', () => {
    expect(arcPath(20, 50, 0, Math.PI / 2)).toMatch(/^M/);
    expect(arcPath(20, 50, 1, 1)).toBe('');
    expect(arcPath(50, 50, 0, 1)).toBe('');
    // corners and gaps change the outline
    expect(arcPath(20, 50, 0, 1, 2, 4)).not.toBe(arcPath(20, 50, 0, 1));
  });
  it('bounds a partial arc (half and 240° gauges)', () => {
    const half = arcBounds(-Math.PI / 2, Math.PI / 2, 1);
    expect(half).toEqual({ left: -1, right: 1, top: -1, bottom: 0 });
    const g = arcBounds(rad(-120), rad(120), 1);
    expect(g.top).toBeCloseTo(-1);
    expect(g.bottom).toBeCloseTo(0.5);
    expect(g.left).toBeCloseTo(-1);
  });
});

describe('pie layout', () => {
  it('splits the circle by value, skipping negatives and hidden slices', () => {
    const a = pieAngles([1, 1, 2]);
    expect(a.map((s) => s.a1 - s.a0).map((w) => w / TAU)).toEqual([0.25, 0.25, 0.5]);
    expect(a[2]!.a1).toBeCloseTo(TAU);
    const h = pieAngles([1, -3, 1, 2], { weights: [1, 1, 0, 1] });
    expect(h[1]!.a1 - h[1]!.a0).toBe(0);
    expect(h[2]!.a1 - h[2]!.a0).toBe(0);
    expect((h[3]!.a1 - h[3]!.a0) / TAU).toBeCloseTo(2 / 3);
    const half = pieAngles([1, 1], { start: -Math.PI / 2, sweep: Math.PI });
    expect(half[0]).toEqual({ a0: -Math.PI / 2, a1: 0 });
    expect(half[1]!.a1).toBeCloseTo(Math.PI / 2);
  });
  it('merges small slices into 其他 only when two or more qualify', () => {
    const items = [
      { key: 'a', name: '线上', value: 60 },
      { key: 'b', name: '门店', value: 30 },
      { key: 'c', name: '批发', value: 6 },
      { key: 'd', name: '分销', value: 3 },
      { key: 'e', name: '其他渠道', value: 1 },
    ];
    const m = mergeSmall(items, 0.05);
    expect(m.map((i) => i.name)).toEqual(['线上', '门店', '批发', '其他']);
    expect(m[3]!.value).toBe(4);
    expect(m[3]!.members!.map((i) => i.key)).toEqual(['d', 'e']);
    expect(mergeSmall(items, 0.02).map((i) => i.key)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(mergeSmall(items, 0)).toHaveLength(5);
  });
});

describe('outside labels', () => {
  it('pushes a crowded column apart and keeps it in bounds', () => {
    expect(spreadColumn([10, 12, 13], 10, 0, 100)).toEqual([10, 20, 30]);
    expect(spreadColumn([90, 95, 99], 10, 0, 100)).toEqual([80, 90, 100]);
    // too many to fit: spread evenly
    expect(spreadColumn([5, 5, 5, 5, 5], 30, 0, 100)).toEqual([0, 25, 50, 75, 100]);
  });
  it('never overlaps labels of many thin slices', () => {
    // 12 slices, most of them tiny and bunched at the top right
    const spans = pieAngles([40, 1, 1, 1, 1, 1, 1, 20, 1, 1, 1, 30]);
    const placed = layoutLabels(
      spans.map((s) => ({ angle: (s.a0 + s.a1) / 2, r: 80 })),
      { cx: 200, cy: 120, radius: 80, gap: 16, top: 10, bottom: 230 },
    );
    expect(placed).toHaveLength(12);
    for (const side of ['left', 'right'] as const) {
      const ys = placed
        .filter((p) => p.side === side)
        .map((p) => p.y)
        .sort((a, b) => a - b);
      for (let i = 1; i < ys.length; i++)
        expect(ys[i]! - ys[i - 1]!).toBeGreaterThanOrEqual(16 - 1e-9);
      ys.forEach((y) => {
        expect(y).toBeGreaterThanOrEqual(10);
        expect(y).toBeLessThanOrEqual(230);
      });
    }
    // right half labels sit right of the circle, left ones left of it
    placed.forEach((p) => expect(p.side === 'right' ? p.x > 280 : p.x < 120).toBe(true));
  });
});

describe('rose, radar, gauge', () => {
  it('scales petals by radius or by area', () => {
    expect(roseRadius(50, 100, 0, 100, 'radius')).toBe(50);
    expect(roseRadius(25, 100, 0, 100, 'area')).toBeCloseTo(50);
    expect(roseRadius(100, 100, 20, 100, 'area')).toBeCloseTo(100);
    expect(roseRadius(0, 100, 20, 100, 'area')).toBeCloseTo(20);
    expect(roseRadius(200, 100, 0, 100)).toBeCloseTo(100);
  });
  it('places radar points by each axis’ own max, clamped', () => {
    const p = radarPoints([50, 10, 300, NaN], [100, 10, 100, 100], 0, 0, 100);
    expect(p[0]![1]).toBeCloseTo(-50); // axis 0 points up
    expect(close(p[1]![0], 100)).toBe(true); // axis 1 at 3 o'clock, full
    expect(p[2]![1]).toBeCloseTo(100); // clamped to the rim, pointing down
    expect(p[3]![0]).toBeCloseTo(0); // missing: at the centre
    expect(p[3]![1]).toBeCloseTo(0);
    const shared = radarPoints([5, 5, 5], 10, 0, 0, 60);
    shared.forEach(([x, y]) => expect(Math.hypot(x, y)).toBeCloseTo(30));
  });
  it('maps a gauge value to its angle and finds its threshold band', () => {
    const a0 = rad(-120);
    const a1 = rad(120);
    expect(gaugeAngle(0, 0, 100, a0, a1)).toBeCloseTo(a0);
    expect(gaugeAngle(50, 0, 100, a0, a1)).toBeCloseTo(0);
    expect(gaugeAngle(75, 0, 100, a0, a1)).toBeCloseTo(rad(60));
    expect(gaugeAngle(130, 0, 100, a0, a1)).toBeCloseTo(a1);
    expect(gaugeAngle(-5, 0, 100, a0, a1)).toBeCloseTo(a0);
    const bands = [
      { value: 100, color: 'g', label: '达标' },
      { value: 60, color: 'r', label: '落后' },
      { value: 85, color: 's', label: '接近' },
    ];
    expect(thresholdAt(40, bands)!.label).toBe('落后');
    expect(thresholdAt(60, bands)!.label).toBe('落后');
    expect(thresholdAt(70, bands)!.label).toBe('接近');
    expect(thresholdAt(99, bands)!.label).toBe('达标');
  });
});
