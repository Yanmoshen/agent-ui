/**
 * Pure index wrapping, stepping, and swipe-threshold math for `Carousel`.
 */

/** Resolve a target index into `[0, count - 1]` with optional modulo wrapping when `loop` is true. */
export function resolveCarouselIndex(target: number, count: number, loop: boolean): number {
  if (count <= 0) return 0;
  if (loop) {
    const mod = target % count;
    return mod < 0 ? mod + count : mod;
  }
  return Math.min(Math.max(0, Math.trunc(target)), count - 1);
}

/** Compute next slide index after stepping by `delta` (`+1` next, `-1` prev). */
export function stepCarouselIndex(
  current: number,
  delta: number,
  count: number,
  loop: boolean,
): { index: number; changed: boolean } {
  if (count <= 1 || delta === 0) {
    return { index: resolveCarouselIndex(current, count, loop), changed: false };
  }
  const safeCurrent = resolveCarouselIndex(current, count, loop);
  const next = resolveCarouselIndex(safeCurrent + delta, count, loop);
  return { index: next, changed: next !== safeCurrent };
}

/** Decide whether a horizontal pointer drag should advance (`+1`), go back (`-1`), or snap back (`0`). */
export function resolveSwipeDelta(
  dragPx: number,
  containerWidth: number,
  thresholdRatio = 0.18,
  minPx = 32,
): -1 | 0 | 1 {
  const safeWidth = Math.max(1, containerWidth);
  const threshold = Math.max(minPx, safeWidth * Math.min(0.45, Math.max(0.05, thresholdRatio)));
  if (dragPx <= -threshold) return 1;
  if (dragPx >= threshold) return -1;
  return 0;
}

/** Determine whether previous / next controls should be enabled. */
export function getCarouselNavAvailability(
  current: number,
  count: number,
  loop: boolean,
): { canPrev: boolean; canNext: boolean } {
  if (count <= 1) return { canPrev: false, canNext: false };
  if (loop) return { canPrev: true, canNext: true };
  const safe = resolveCarouselIndex(current, count, false);
  return { canPrev: safe > 0, canNext: safe < count - 1 };
}
