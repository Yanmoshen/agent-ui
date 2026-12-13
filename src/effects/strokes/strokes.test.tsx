import { describe, expect, it } from 'vitest';
import { getStrokes, loadedStrokeChunks, strokeChunkOf } from './index';

describe('stroke-order data loader', () => {
  it('loads only the chunk a character needs, once', async () => {
    expect(loadedStrokeChunks()).toEqual([]);
    const d = await getStrokes('墨');
    expect(loadedStrokeChunks()).toEqual([strokeChunkOf('墨')]);
    expect(d).not.toBeNull();
    // 墨 has 15 strokes; each stroke has an outline and a brush path of [x, y] points
    expect(d!.strokes).toHaveLength(15);
    expect(d!.medians).toHaveLength(15);
    expect(d!.strokes[0]).toMatch(/^m-?\d/);
    expect(d!.medians[0]![0]).toHaveLength(2);
    // the same chunk is not imported again
    await getStrokes('墨');
    expect(loadedStrokeChunks()).toHaveLength(1);
  });

  it('finds 墨 韵 流 金 and other common characters', async () => {
    const counts: Record<string, number> = { 墨: 15, 韵: 13, 流: 10, 金: 8 };
    for (const [c, n] of Object.entries(counts)) {
      const d = await getStrokes(c);
      expect(d, c).not.toBeNull();
      expect(d!.strokes, c).toHaveLength(n);
    }
    for (const c of ['我', '的', '中', '国', '爱', '龙', '書', '鬱', '一', '乙']) {
      const d = await getStrokes(c);
      expect(d, c).not.toBeNull();
      expect(d!.strokes.length, c).toBeGreaterThan(0);
      expect(d!.medians.length, c).toBe(d!.strokes.length);
    }
  });

  it('returns null for Latin letters, digits, punctuation and the empty string', async () => {
    for (const c of ['A', 'z', '7', '!', '', ' ']) expect(await getStrokes(c), c).toBeNull();
    expect(strokeChunkOf('A')).toBeNull();
  });

  it('splits the data into about 100 chunks by code point', () => {
    const chunks = new Set(
      ['一', '丁', '中', '国', '流', '金', '韵', '墨', '龠'].map(strokeChunkOf),
    );
    expect(chunks.size).toBeGreaterThan(4);
    // neighbours in code point share a chunk
    expect(strokeChunkOf('一')).toBe(strokeChunkOf('丁'));
  });
});
