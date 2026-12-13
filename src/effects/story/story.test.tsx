import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChampagneProgress } from './champagne-progress';
import { FRAME_BUDGET, StoryPlayer, storyLoopRunning, type Scene } from './player';
import { domeAt, glassRuns, liquidAt, strokeEdge, topOf } from './pour-geometry';
import { blobPath } from './wax-seal';

describe('PourText geometry: glass runs and the foam top', () => {
  // two columns of letter: x 1–3 a tall stroke (y 2–9), x 5 a stroke with a gap (y 1–2, 6–8)
  const on = (x: number, y: number) =>
    (x >= 1 && x <= 3 && y >= 2 && y <= 9) ||
    (x === 5 && ((y >= 1 && y <= 2) || (y >= 6 && y <= 8)))
      ? 255
      : 0;
  const runs = glassRuns(on, 7, 10);

  it('finds the vertical runs of glass in each column', () => {
    expect(runs[0]).toEqual([]);
    expect(runs[2]).toEqual([[2, 9]]);
    expect(runs[5]).toEqual([
      [1, 2],
      [6, 8],
    ]);
    expect(topOf(runs)).toEqual([null, 2, 2, 2, null, 1, null]);
  });

  it('puts the wine (and its foam) only on liquid inside a letter', () => {
    // surface above the letter: foam sits on the letter's top
    expect(liquidAt(runs, 2, 0)).toBe(2);
    // surface inside a stroke: at the surface
    expect(liquidAt(runs, 2, 5)).toBe(5);
    expect(liquidAt(runs, 5, 7)).toBe(7);
    // surface in the gap between two strokes of one column: no wine there
    expect(liquidAt(runs, 5, 4)).toBeNull();
    // an empty column
    expect(liquidAt(runs, 0, 5)).toBeNull();
    // x is rounded and clamped to the image
    expect(liquidAt(runs, 2.4, 0)).toBe(2);
    expect(liquidAt(runs, -9, 0)).toBeNull();
  });

  it('rounds the foam crown off toward a stroke end', () => {
    const top0 = [null, ...Array<number>(30).fill(50), null];
    const edge = strokeEdge(top0);
    // at the very end of the stroke the run stops at once; in the middle it reaches the cap
    expect(edge[1]).toBe(1);
    expect(edge[16]).toBe(14);
    expect(domeAt(edge, 1)).toBeCloseTo(Math.sqrt(1 / 11));
    expect(domeAt(edge, 16)).toBe(1);
    // a step in the top (another stroke) also counts as an end
    const step = [...Array<number>(10).fill(50), ...Array<number>(10).fill(80)];
    expect(strokeEdge(step)[9]).toBe(1);
  });
});

describe('WaxSeal blob outline', () => {
  it('is empty with no wax and a closed path otherwise', () => {
    expect(blobPath(0, 0, 0)).toBe('');
    const d = blobPath(31, 0, 0);
    expect(d.startsWith('M')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    expect(d.match(/C/g)).toHaveLength(44);
  });
});

describe('story player', () => {
  let frames: FrameRequestCallback[] = [];
  let now = 0;
  beforeEach(() => {
    frames = [];
    now = 0;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(performance, 'now').mockImplementation(() => now);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const run = (limit = 1000) => {
    let n = 0;
    while (frames.length && n < limit) {
      const cb = frames.shift()!;
      now += 1000 / 60;
      cb(now);
      n++;
    }
    return n;
  };
  const scene = (end: number) => {
    const seen: number[] = [];
    const s: Scene = {
      render: (tm) => {
        seen.push(tm);
        return tm < end;
      },
      end: () => end,
    };
    return { s, seen };
  };

  it('plays to the end, completes once, and stops the loop', () => {
    const { s, seen } = scene(500);
    const done = vi.fn();
    const p = new StoryPlayer(s, done);
    p.play();
    expect(storyLoopRunning()).toBe(true);
    const n = run();
    expect(n).toBeGreaterThan(25);
    expect(n).toBeLessThan(40);
    expect(seen.at(-1)).toBeGreaterThanOrEqual(500);
    expect(done).toHaveBeenCalledTimes(1);
    expect(storyLoopRunning()).toBe(false);
  });

  it('does not advance off screen and resumes where it was', () => {
    const { s, seen } = scene(1000);
    const p = new StoryPlayer(s);
    p.play();
    run(10);
    const t = p.t;
    p.setVisible(false);
    expect(run()).toBeLessThanOrEqual(1);
    expect(storyLoopRunning()).toBe(false);
    now += 5000; // time passes off screen
    p.setVisible(true);
    run(1);
    expect(p.t - t).toBeLessThan(60); // at most one capped step, not 5 s
    run();
    expect(seen.at(-1)).toBeGreaterThanOrEqual(1000);
  });

  it('lets scenes take turns when one frame runs over budget', () => {
    // each render costs more wall time than the frame budget on its own
    const slow = () => {
      const drawn: number[] = [];
      const s: Scene = {
        render: (tm) => {
          drawn.push(tm);
          now += FRAME_BUDGET + 1;
          return tm < 400;
        },
        end: () => 400,
      };
      return { s, drawn };
    };
    const a = slow(),
      b = slow();
    const pa = new StoryPlayer(a.s),
      pb = new StoryPlayer(b.s);
    pa.play();
    pb.play();
    a.drawn.length = b.drawn.length = 0;
    run(1);
    // one scene drew this frame, the other waited and goes first in the next
    expect(a.drawn.length + b.drawn.length).toBe(1);
    const first = a.drawn.length ? b : a;
    run(1);
    expect(first.drawn).toHaveLength(1);
    // both still reach their end, at their own speed
    run();
    expect(a.drawn.at(-1)).toBeGreaterThanOrEqual(400);
    expect(b.drawn.at(-1)).toBeGreaterThanOrEqual(400);
    expect(storyLoopRunning()).toBe(false);
  });

  it('shows the final moment at once under reduced motion', () => {
    const { s, seen } = scene(800);
    const done = vi.fn();
    const p = new StoryPlayer(s, done);
    p.configure(true, done);
    p.play();
    expect(seen).toEqual([800]);
    expect(done).toHaveBeenCalledTimes(1);
    expect(storyLoopRunning()).toBe(false);
  });
});

describe('ChampagneProgress', () => {
  it('is a real progressbar whose aria values follow value', () => {
    const { rerender } = render(<ChampagneProgress value={38} label="正在导入文件" />);
    const bar = screen.getByRole('progressbar', { name: '正在导入文件' });
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar).toHaveAttribute('aria-valuenow', '38');
    rerender(<ChampagneProgress value={72.6} label="正在导入文件" />);
    expect(bar).toHaveAttribute('aria-valuenow', '73');
    rerender(<ChampagneProgress value={140} label="正在导入文件" />);
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    rerender(<ChampagneProgress value={-5} aria-label="导入进度" />);
    expect(screen.getByRole('progressbar', { name: '导入进度' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
  });

  it('keeps the rolling digits and the drawing away from screen readers', () => {
    const { container } = render(<ChampagneProgress value={50} label="导入" />);
    act(() => {});
    expect(container.querySelector('.aui-fx-roll')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
