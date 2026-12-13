import { describe, expect, it } from 'vitest';
import {
  annotateStrokes,
  lineBoxes,
  markerBands,
  penStroke,
  shareTime,
  underlineLines,
  type AnnotateType,
  type Box,
} from './geometry';

const box: Box = { x: 10, y: 20, w: 120, h: 40 };
const TYPES: AnnotateType[] = ['circle', 'box', 'underline', 'strike', 'bracket', 'cross', 'arrow'];

describe('annotateStrokes (seeded rough shapes)', () => {
  it('draws the same marks for the same seed, every type', () => {
    for (const type of TYPES) {
      const a = annotateStrokes({ type, box, seed: 7, roughness: 1.4, passes: 2 });
      const b = annotateStrokes({ type, box, seed: 7, roughness: 1.4, passes: 2 });
      expect(a.length).toBeGreaterThan(0);
      expect(b).toEqual(a);
      for (const s of a) for (const p of s) expect(Number.isFinite(p[0] + p[1])).toBe(true);
    }
  });

  it('draws different marks for another seed', () => {
    for (const type of TYPES) {
      const a = annotateStrokes({ type, box, seed: 1 });
      const b = annotateStrokes({ type, box, seed: 2 });
      expect(b).not.toEqual(a);
    }
  });

  it('goes round once per pass, and the circle never quite closes', () => {
    expect(annotateStrokes({ type: 'circle', box, passes: 3 })).toHaveLength(3);
    expect(annotateStrokes({ type: 'box', box, passes: 2 })).toHaveLength(8);
    const [loop] = annotateStrokes({ type: 'circle', box, passes: 1, seed: 4 });
    const a = loop![0]!,
      z = loop![loop!.length - 1]!;
    expect(Math.hypot(a[0] - z[0], a[1] - z[1])).toBeGreaterThan(0.5);
  });

  it('underlines and strikes each line box', () => {
    const lines = [
      { x: 0, y: 0, w: 200, h: 20 },
      { x: 0, y: 30, w: 90, h: 20 },
    ];
    const u = annotateStrokes({ type: 'underline', box, lines, passes: 1 });
    expect(u).toHaveLength(2);
    // under each line, in order
    expect(u[0]![0]![1]).toBeGreaterThan(20);
    expect(u[1]![0]![1]).toBeGreaterThan(50);
    expect(annotateStrokes({ type: 'strike', box, lines, passes: 2 })).toHaveLength(4);
  });
});

describe('lineBoxes (multi-line segments)', () => {
  it('merges fragments on one line, keeps lines apart, in reading order', () => {
    const out = lineBoxes([
      { x: 0, y: 40, w: 60, h: 20 }, // line 3
      { x: 120, y: 0, w: 80, h: 20 }, // line 1, right part
      { x: 0, y: 20, w: 200, h: 20 }, // line 2
      { x: 10, y: 1, w: 100, h: 18 }, // line 1, left part (a nested inline)
      { x: 50, y: 5, w: 0, h: 20 }, // empty: dropped
    ]);
    expect(out).toEqual([
      { x: 10, y: 0, w: 190, h: 20 },
      { x: 0, y: 20, w: 200, h: 20 },
      { x: 0, y: 40, w: 60, h: 20 },
    ]);
  });

  it('does not merge lines that only touch', () => {
    expect(
      lineBoxes([
        { x: 0, y: 0, w: 10, h: 20 },
        { x: 0, y: 19, w: 10, h: 20 },
      ]),
    ).toHaveLength(2);
  });
});

describe('pen strokes, underline and marker shapes', () => {
  const line = [
    [0, 0],
    [100, 0],
    [100, 60],
  ] as const;

  it('times the pen from 0 to 1, slower where it turns, and varies the width', () => {
    const st = penStroke(line, { width: 4, seed: 3 });
    expect(st.frames[0]).toEqual({ t: 0, s: 0 });
    expect(st.frames[st.frames.length - 1]).toEqual({ t: 1, s: 1 });
    for (let i = 1; i < st.frames.length; i++)
      expect(st.frames[i]!.s).toBeGreaterThanOrEqual(st.frames[i - 1]!.s);
    expect(st.length).toBeGreaterThan(140);
    expect(st.maxWidth).toBeGreaterThan(4);
    // lingering costs time
    const quick = penStroke(line, { width: 4, seed: 3, linger: 0 });
    expect(st.duration).toBeGreaterThan(quick.duration * 1.05);
    expect(penStroke(line, { width: 4, seed: 3 })).toEqual(st);
  });

  it('underline styles: double draws two lines, wave crosses the base line', () => {
    expect(underlineLines(0, 200, 30, 'double', 2, 20, 1)).toHaveLength(2);
    const [wave] = underlineLines(0, 200, 30, 'wave', 2, 20, 1);
    const ys = wave!.map((p) => p[1]);
    expect(Math.min(...ys)).toBeLessThan(30);
    expect(Math.max(...ys)).toBeGreaterThan(30);
  });

  it('marker bands: one sweep per line, two overlapping sweeps on a long line', () => {
    const lines = [
      { x: 0, y: 0, w: 300, h: 24 },
      { x: 0, y: 30, w: 100, h: 24 },
    ];
    const bands = markerBands(lines, 1.5, 2, 200);
    expect(bands).toHaveLength(3);
    expect(bands[1]!.x0).toBeLessThan(bands[0]!.x1); // the overlap
    for (const b of bands) expect(Math.abs(b.angle)).toBeLessThanOrEqual(1.5);
    expect(markerBands(lines, 1.5, 2, 200)).toEqual(bands);
  });

  it('shares time by length with gaps', () => {
    const t = shareTime([100, 300], 1000, 100);
    expect(t[0]).toEqual({ start: 0, duration: 225 });
    expect(t[1]!.start).toBe(325);
    expect(t[1]!.start + t[1]!.duration).toBe(1000);
  });
});
