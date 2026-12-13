/*
 * Pure maths of the scroll effects (batch 8): the marquee's copy count and lap time, the
 * reveal stagger, and the parallax shift. Tested in scroll.test.tsx.
 */

export interface MarqueePlan {
  /** Copies of the content in the track (the first one is the real one). */
  copies: number;
  /** One lap — the track moving by one copy — in ms (0: not moving). */
  duration: number;
}

/**
 * How a marquee runs: enough copies that the track still covers the viewport after moving
 * by one copy (so the seam never shows), and the lap time that makes the speed `speed` px/s
 * whatever the content's length. `content` is one copy's length including its trailing gap.
 */
export function marqueePlan(viewport: number, content: number, speed: number): MarqueePlan {
  if (!(content > 0)) return { copies: 2, duration: 0 };
  const copies = Math.max(2, Math.ceil(Math.max(0, viewport) / content) + 1);
  const duration = speed > 0 ? Math.round((content / speed) * 1000) : 0;
  return { copies, duration };
}

/**
 * Delays (ms) for items of a group that came into view together: in document order (by
 * index), `stagger` apart, capped at `maxDelay`. Items that arrive later start their own
 * run from 0, so a long list never waits for its first rows.
 */
export function revealDelays(
  indices: readonly number[],
  stagger: number,
  maxDelay = Infinity,
): Map<number, number> {
  const order = Array.from(new Set(indices)).sort((a, b) => a - b);
  const out = new Map<number, number>();
  const step = Math.max(0, stagger);
  order.forEach((index, k) => out.set(index, Math.min(k * step, Math.max(0, maxDelay))));
  return out;
}

/**
 * A parallax layer's shift (px) at `progress` 0–1 through the viewport (0: the section's
 * top meets the viewport's bottom, 1: its bottom meets the viewport's top). Centred on
 * screen it sits where it is laid out; a positive depth lags behind the page (a far
 * layer), a negative one runs ahead (a near layer). Total travel is `depth × strength`.
 */
export function parallaxShift(progress: number, depth: number, strength: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return (p - 0.5) * depth * strength + 0;
}

/**
 * Progress 0–1 of a section through the viewport from its top in document px (`top`), its
 * height, the viewport height and the scroll offset (no layout read needed per frame).
 */
export function viewProgress(top: number, height: number, viewport: number, scrollY: number) {
  const span = viewport + height;
  if (!(span > 0)) return 0.5;
  return Math.min(1, Math.max(0, (scrollY + viewport - top) / span));
}
