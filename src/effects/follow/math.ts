/*
 * Pure maths of the pointer-following hover effects (batch 7): which side the pointer
 * came in from, the tilt of a card under the pointer, the magnet pull and the poses of a
 * card stack. Tested in follow.test.tsx.
 */
import { falloff } from '../pointer/engine';

export type Side = 'left' | 'right' | 'top' | 'bottom';

/**
 * The side of a `w × h` box a point (box-local px) is nearest to, measured as an angle
 * from the centre with the box squashed to a square, so a wide card's short sides are not
 * favoured. A point at the very centre counts as `bottom` (a keyboard focus or a tap).
 */
export function entrySide(x: number, y: number, w: number, h: number): Side {
  const dx = (x - w / 2) / Math.max(1, w / 2);
  const dy = (y - h / 2) / Math.max(1, h / 2);
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return 'bottom';
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'top' : 'bottom';
}

/** Unit vector pointing out of a side: left (-1, 0), right (1, 0), top (0, -1), bottom (0, 1). */
export function sideVector(side: Side): { x: number; y: number } {
  switch (side) {
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
    case 'top':
      return { x: 0, y: -1 };
    default:
      return { x: 0, y: 1 };
  }
}

/**
 * The tilt of a card for a pointer at box-local (x, y): the side under the pointer
 * presses down, away from the viewer. `nx`, `ny` are the pointer's position from the
 * centre, -1 … 1 (clamped); `rx`, `ry` the CSS `rotateX` / `rotateY` angles in degrees.
 */
export function tiltAngles(
  x: number,
  y: number,
  w: number,
  h: number,
  maxAngle: number,
): { nx: number; ny: number; rx: number; ry: number } {
  const nx = clampUnit(w > 0 ? (x / w) * 2 - 1 : 0);
  const ny = clampUnit(h > 0 ? (y / h) * 2 - 1 : 0);
  return { nx, ny, rx: tiltX(ny, maxAngle), ry: tiltY(nx, maxAngle) };
}
/** rotateX for a normalised pointer height: the bottom half tips the bottom edge away. */
export const tiltX = (ny: number, maxAngle: number) => -ny * maxAngle + 0;
/** rotateY for a normalised pointer x: the right half tips the right edge away. */
export const tiltY = (nx: number, maxAngle: number) => nx * maxAngle + 0;

const clampUnit = (n: number) => Math.max(-1, Math.min(1, n));

/**
 * The magnet's pull for a pointer at box-local (x, y) on a `w × h` element: the offset
 * (px) the element moves toward the pointer, `strength` × the pointer's offset from the
 * centre, faded by `f` from 1 over the element to 0 at `radius` px outside its edge.
 */
export function magnetPull(
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  strength: number,
): { x: number; y: number; f: number } {
  const dx = x - w / 2;
  const dy = y - h / 2;
  const ox = Math.max(0, Math.abs(dx) - w / 2);
  const oy = Math.max(0, Math.abs(dy) - h / 2);
  const f = ox === 0 && oy === 0 ? 1 : falloff(Math.hypot(ox, oy), radius, 'smooth');
  return { x: dx * strength * f + 0, y: dy * strength * f + 0, f };
}

export type StackLayout = 'fan' | 'spread' | 'cascade';

export interface StackPose {
  /** Offset, px. */
  x: number;
  y: number;
  /** Rotation, degrees. */
  r: number;
  s: number;
}

export interface StackOptions {
  /** Degrees between neighbours (fan), or the slight turn of a spread. */
  angle: number;
  /** Px between neighbours. */
  distance: number;
  /** How far the open stack rises, px. */
  lift: number;
  /** The pile's turn at rest, degrees. */
  restTilt: number;
}

/**
 * Where card `i` of `n` sits (0 is the top card). At rest the cards pile up behind the top
 * one, each a little lower, smaller and turned the other way; open, they lay out left to
 * right with the top card on the right (it overlaps the others, as in a hand of cards):
 * `fan` on an arc, `spread` in a row, `cascade` on a diagonal down to the right.
 */
export function stackPose(
  layout: StackLayout,
  i: number,
  n: number,
  open: boolean,
  o: StackOptions,
): StackPose {
  if (!open) {
    if (i === 0) return { x: 0, y: 0, r: 0, s: 1 };
    const sign = i % 2 ? -1 : 1;
    return {
      x: sign * i * 1.5,
      y: i * 5,
      r: sign * o.restTilt * (0.6 + 0.4 * i),
      s: round(1 - Math.min(0.24, i * 0.035)),
    };
  }
  const j = n - 1 - i;
  const k = j - (n - 1) / 2;
  switch (layout) {
    case 'spread':
      return {
        x: round(k * o.distance),
        y: -o.lift,
        r: round(k * o.angle * 0.2),
        s: 1,
      };
    case 'cascade':
      return {
        x: round(k * o.distance * 0.62),
        y: round(k * o.distance * 0.42 - o.lift),
        r: 0,
        s: 1,
      };
    default: {
      const t = (k * o.angle * Math.PI) / 180;
      const unit = Math.sin((Math.abs(o.angle) * Math.PI) / 180);
      if (unit < 1e-3) return { x: round(k * o.distance), y: -o.lift, r: 0, s: 1 };
      // the arc's radius puts neighbours `distance` apart along the arc's chord
      const R = o.distance / unit;
      return {
        x: round(R * Math.sin(t)),
        y: round(R * (1 - Math.cos(t)) - o.lift),
        r: round(k * o.angle),
        s: 1,
      };
    }
  }
}

const round = (n: number) => Math.round(n * 100) / 100 + 0;
