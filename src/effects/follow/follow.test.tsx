import { describe, expect, it } from 'vitest';
import { flipTurn } from './flip-card';
import { entrySide, magnetPull, sideVector, stackPose, tiltAngles, tiltX, tiltY } from './math';

describe('entrySide', () => {
  it('picks the nearest side by angle from the centre', () => {
    expect(entrySide(2, 50, 200, 100)).toBe('left');
    expect(entrySide(198, 50, 200, 100)).toBe('right');
    expect(entrySide(100, 1, 200, 100)).toBe('top');
    expect(entrySide(100, 99, 200, 100)).toBe('bottom');
  });

  it('squashes the box to a square, so a wide card does not favour its short sides', () => {
    // 30 px in from the left, 10 px below the top of a 400 × 100 card: 0.075 of the width
    // against 0.1 of the height, so the left edge; 60 px in and 4 px down: the top edge
    expect(entrySide(30, 10, 400, 100)).toBe('left');
    expect(entrySide(60, 4, 400, 100)).toBe('top');
  });

  it('counts the very centre as bottom and survives an empty box', () => {
    expect(entrySide(100, 50, 200, 100)).toBe('bottom');
    expect(entrySide(0, 0, 0, 0)).toBe('bottom');
  });

  it('maps sides to outward unit vectors', () => {
    expect(sideVector('left')).toEqual({ x: -1, y: 0 });
    expect(sideVector('right')).toEqual({ x: 1, y: 0 });
    expect(sideVector('top')).toEqual({ x: 0, y: -1 });
    expect(sideVector('bottom')).toEqual({ x: 0, y: 1 });
  });
});

describe('tiltAngles', () => {
  it('is flat at the centre and reaches the max angle at the edges', () => {
    expect(tiltAngles(100, 50, 200, 100, 12)).toEqual({ nx: 0, ny: 0, rx: 0, ry: 0 });
    expect(tiltAngles(200, 50, 200, 100, 12)).toEqual({ nx: 1, ny: 0, rx: 0, ry: 12 });
    expect(tiltAngles(100, 0, 200, 100, 12)).toEqual({ nx: 0, ny: -1, rx: 12, ry: 0 });
  });

  it('presses the side under the pointer away from the viewer', () => {
    // CSS: rotateY(+) sends the right edge back; rotateX(−) sends the bottom edge back
    expect(tiltY(1, 10)).toBeGreaterThan(0);
    expect(tiltX(1, 10)).toBeLessThan(0);
    const corner = tiltAngles(200, 100, 200, 100, 10);
    expect(corner.ry).toBe(10);
    expect(corner.rx).toBe(-10);
  });

  it('clamps a pointer outside the card and survives an empty box', () => {
    expect(tiltAngles(500, -300, 200, 100, 8)).toEqual({ nx: 1, ny: -1, rx: 8, ry: 8 });
    expect(tiltAngles(5, 5, 0, 0, 8)).toEqual({ nx: 0, ny: 0, rx: 0, ry: 0 });
  });
});

describe('magnetPull', () => {
  it('follows the pointer by strength while it is over the element', () => {
    expect(magnetPull(80, 20, 100, 40, 60, 0.5)).toEqual({ x: 15, y: 0, f: 1 });
  });

  it('fades out smoothly to nothing at the radius outside the edge', () => {
    const near = magnetPull(110, 20, 100, 40, 60, 0.5);
    const far = magnetPull(150, 20, 100, 40, 60, 0.5);
    const gone = magnetPull(160, 20, 100, 40, 60, 0.5);
    expect(near.f).toBeGreaterThan(far.f);
    expect(far.f).toBeGreaterThan(0);
    expect(gone).toEqual({ x: 0, y: 0, f: 0 });
  });
});

describe('flipTurn', () => {
  const w = 200;
  const h = 300;
  it('turns away from the side the pointer came in from', () => {
    expect(flipTurn({ x: 2, y: 150 }, w, h, 'y', 'auto')).toEqual({ axis: 'y', sign: 1 });
    expect(flipTurn({ x: 198, y: 150 }, w, h, 'y', 'auto')).toEqual({ axis: 'y', sign: -1 });
    expect(flipTurn({ x: 100, y: 2 }, w, h, 'x', 'auto')).toEqual({ axis: 'x', sign: -1 });
    expect(flipTurn({ x: 100, y: 298 }, w, h, 'x', 'auto')).toEqual({ axis: 'x', sign: 1 });
  });

  it('on a fixed axis, an entry from the other axis uses the nearer half', () => {
    expect(flipTurn({ x: 30, y: 2 }, w, h, 'y', 'auto')).toEqual({ axis: 'y', sign: 1 });
    expect(flipTurn({ x: 170, y: 298 }, w, h, 'y', 'auto')).toEqual({ axis: 'y', sign: -1 });
  });

  it('auto picks the axis from the side; fixed always turns the same way', () => {
    expect(flipTurn({ x: 100, y: 2 }, w, h, 'auto', 'auto').axis).toBe('x');
    expect(flipTurn({ x: 2, y: 150 }, w, h, 'auto', 'auto').axis).toBe('y');
    expect(flipTurn({ x: 198, y: 150 }, w, h, 'auto', 'fixed')).toEqual({ axis: 'y', sign: 1 });
    expect(flipTurn({ x: 198, y: 150 }, w, h, 'x', 'fixed')).toEqual({ axis: 'x', sign: 1 });
  });
});

describe('stackPose', () => {
  const o = { angle: 10, distance: 60, lift: 8, restTilt: 3 };

  it('piles the cards at rest: the top one square, the others lower, smaller, alternating', () => {
    expect(stackPose('fan', 0, 4, false, o)).toEqual({ x: 0, y: 0, r: 0, s: 1 });
    const a = stackPose('fan', 1, 4, false, o);
    const b = stackPose('fan', 2, 4, false, o);
    expect(a.y).toBeGreaterThan(0);
    expect(b.y).toBeGreaterThan(a.y);
    expect(b.s).toBeLessThan(a.s);
    expect(Math.sign(a.r)).toBe(-Math.sign(b.r));
  });

  it('fans symmetric on an arc with the top card on the right', () => {
    const n = 3;
    const poses = [0, 1, 2].map((i) => stackPose('fan', i, n, true, o));
    expect(poses[0]!.x).toBeGreaterThan(0);
    expect(poses[1]).toEqual({ x: 0, y: -8, r: 0, s: 1 });
    expect(poses[2]!.x).toBeCloseTo(-poses[0]!.x, 5);
    expect(poses[0]!.r).toBe(10);
    // the outer cards dip below the middle one, as on an arc
    expect(poses[0]!.y).toBeGreaterThan(poses[1]!.y);
    // neighbours sit about `distance` apart
    expect(Math.hypot(poses[0]!.x, poses[0]!.y - poses[1]!.y)).toBeCloseTo(60, 0);
  });

  it('spreads in a row and cascades down to the right', () => {
    expect(stackPose('spread', 0, 3, true, o)).toEqual({ x: 60, y: -8, r: 2, s: 1 });
    expect(stackPose('spread', 2, 3, true, o).x).toBe(-60);
    const top = stackPose('cascade', 0, 3, true, o);
    const back = stackPose('cascade', 2, 3, true, o);
    expect(top.x).toBeGreaterThan(back.x);
    expect(top.y).toBeGreaterThan(back.y);
    expect(top.r).toBe(0);
  });

  it('a fan with no angle falls back to a row', () => {
    expect(stackPose('fan', 0, 2, true, { ...o, angle: 0 })).toEqual({ x: 30, y: -8, r: 0, s: 1 });
  });
});
