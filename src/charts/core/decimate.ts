/*
 * Min / max decimation for dense lines: per `bucket` pixels keep the lowest and the
 * highest point (in their order), so the drawn path keeps the full line's envelope with
 * about one point per pixel. Gaps (non-numbers) are kept so the line still breaks; the
 * first and last points are always kept. Hover keeps using every point; only the drawing
 * is thinned.
 */
export function decimate(xs: readonly number[], ys: readonly number[], bucket = 2): number[] {
  const n = xs.length;
  const out: number[] = [];
  const push = (k: number) => {
    if (k >= 0 && out[out.length - 1] !== k) out.push(k);
  };
  let i = 0;
  while (i < n) {
    const b = Math.floor(xs[i]! / bucket);
    let lo = -1;
    let hi = -1;
    let gap = -1;
    for (; i < n && Math.floor(xs[i]! / bucket) === b; i++) {
      const y = ys[i]!;
      if (!Number.isFinite(y)) {
        if (gap < 0) gap = i;
        continue;
      }
      if (lo < 0 || y < ys[lo]!) lo = i;
      if (hi < 0 || y > ys[hi]!) hi = i;
    }
    const keep = [lo, hi, gap].filter((k) => k >= 0).sort((a, c) => a - c);
    keep.forEach(push);
  }
  if (n > 0 && out[0] !== 0) out.unshift(0);
  push(n - 1);
  return out;
}
