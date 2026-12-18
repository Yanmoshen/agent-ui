/**
 * Pure windowing & offset maths for `VirtualList`.
 * Supports O(1) fixed-height slicing and O(log N) dynamic-height prefix-sum indexing
 * with lazy incremental rebuilds from the earliest modified row.
 */

export interface VirtualRange {
  startIndex: number;
  endIndex: number;
  totalHeight: number;
  offsetTop: number;
}

export type VirtualScrollAlign = 'auto' | 'start' | 'center' | 'end';

/**
 * Computes the visible `[startIndex, endIndex]` (inclusive) window for uniform row heights.
 */
export function computeFixedRange(
  scrollTop: number,
  viewportHeight: number,
  itemCount: number,
  itemHeight: number,
  overscan = 6,
  gap = 0,
): VirtualRange {
  if (itemCount <= 0 || itemHeight <= 0) {
    return { startIndex: 0, endIndex: -1, totalHeight: 0, offsetTop: 0 };
  }
  const stride = itemHeight + gap;
  const totalHeight = Math.max(0, itemCount * stride - gap);
  const clampedScroll = Math.max(0, scrollTop);
  const rawStart = Math.floor(clampedScroll / stride);
  const rawEnd = Math.ceil((clampedScroll + Math.max(0, viewportHeight)) / stride) - 1;
  const startIndex = Math.max(0, Math.min(itemCount - 1, rawStart - overscan));
  const endIndex = Math.max(startIndex, Math.min(itemCount - 1, rawEnd + overscan));
  return {
    startIndex,
    endIndex,
    totalHeight,
    offsetTop: startIndex * stride,
  };
}

/**
 * Dynamic row-height measurement store with lazy prefix sums and O(log N) offset lookup.
 * Designed for 10,000+ rows with zero full-scan overhead during scrolling.
 */
export class VirtualOffsetIndex {
  private count: number;
  private estimate: number;
  private gap: number;
  private measured = new Map<number, number>();
  private offsets: Float64Array;
  private dirtyFrom = 0;

  constructor(count: number, estimatedItemHeight: number, gap = 0) {
    this.count = Math.max(0, count);
    this.estimate = Math.max(1, estimatedItemHeight);
    this.gap = Math.max(0, gap);
    this.offsets = new Float64Array(this.count + 1);
    this.dirtyFrom = 0;
  }

  resize(count: number, estimatedItemHeight: number, gap = 0): void {
    const nextCount = Math.max(0, count);
    const nextEst = Math.max(1, estimatedItemHeight);
    const nextGap = Math.max(0, gap);
    const estChanged = nextEst !== this.estimate || nextGap !== this.gap;
    this.estimate = nextEst;
    this.gap = nextGap;

    if (nextCount !== this.count) {
      const nextOffsets = new Float64Array(nextCount + 1);
      const keep = Math.min(this.count, nextCount);
      if (!estChanged && keep > 0) {
        nextOffsets.set(this.offsets.subarray(0, keep + 1));
      }
      this.offsets = nextOffsets;
      // Drop measurements beyond new count
      if (nextCount < this.count) {
        for (const k of this.measured.keys()) {
          if (k >= nextCount) this.measured.delete(k);
        }
      }
      this.dirtyFrom = estChanged ? 0 : Math.min(this.dirtyFrom, keep);
      this.count = nextCount;
    } else if (estChanged) {
      this.dirtyFrom = 0;
    }
  }

  /** Record a measured height for `index`. Returns true if the cached height changed. */
  setSize(index: number, size: number): boolean {
    if (index < 0 || index >= this.count || !Number.isFinite(size) || size <= 0) return false;
    const prev = this.measured.get(index);
    if (prev !== undefined && Math.abs(prev - size) < 0.5) return false;
    this.measured.set(index, size);
    if (index < this.dirtyFrom) this.dirtyFrom = index;
    return true;
  }

  clearMeasurements(): void {
    this.measured.clear();
    this.dirtyFrom = 0;
  }

  getSize(index: number): number {
    return this.measured.get(index) ?? this.estimate;
  }

  private ensureUpTo(targetIndex: number): void {
    const limit = Math.min(this.count, Math.max(0, targetIndex));
    if (this.dirtyFrom > limit) return;
    if (this.dirtyFrom === 0) this.offsets[0] = 0;
    let acc = this.offsets[this.dirtyFrom]!;
    for (let i = this.dirtyFrom; i < limit; i++) {
      acc += this.getSize(i) + (i < this.count - 1 ? this.gap : 0);
      this.offsets[i + 1] = acc;
    }
    this.dirtyFrom = limit;
  }

  getOffset(index: number): number {
    if (this.count === 0) return 0;
    const clamped = Math.max(0, Math.min(this.count, index));
    this.ensureUpTo(clamped);
    return this.offsets[clamped]!;
  }

  getTotalHeight(): number {
    if (this.count === 0) return 0;
    this.ensureUpTo(this.count);
    return this.offsets[this.count]!;
  }

  /** Binary-searches the row index whose vertical span contains `offset`. */
  findIndexAtOffset(offset: number): number {
    if (this.count === 0) return 0;
    this.ensureUpTo(this.count);
    if (offset <= 0) return 0;
    const total = this.offsets[this.count]!;
    if (offset >= total) return this.count - 1;

    let lo = 0;
    let hi = this.count - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >>> 1;
      if (this.offsets[mid]! <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  getVisibleRange(scrollTop: number, viewportHeight: number, overscan = 6): VirtualRange {
    if (this.count === 0) {
      return { startIndex: 0, endIndex: -1, totalHeight: 0, offsetTop: 0 };
    }
    this.ensureUpTo(this.count);
    const clampedScroll = Math.max(0, scrollTop);
    const first = this.findIndexAtOffset(clampedScroll);
    const last = this.findIndexAtOffset(clampedScroll + Math.max(0, viewportHeight));
    const startIndex = Math.max(0, first - overscan);
    const endIndex = Math.min(this.count - 1, last + overscan);
    return {
      startIndex,
      endIndex,
      totalHeight: this.offsets[this.count]!,
      offsetTop: this.offsets[startIndex]!,
    };
  }

  getScrollOffsetForIndex(
    index: number,
    align: VirtualScrollAlign,
    currentScrollTop: number,
    viewportHeight: number,
  ): number {
    if (this.count === 0) return 0;
    const clamped = Math.max(0, Math.min(this.count - 1, index));
    const itemStart = this.getOffset(clamped);
    const itemSize = this.getSize(clamped);
    const itemEnd = itemStart + itemSize;
    const maxScroll = Math.max(0, this.getTotalHeight() - viewportHeight);

    let target = itemStart;
    if (align === 'end') {
      target = itemEnd - viewportHeight;
    } else if (align === 'center') {
      target = itemStart - (viewportHeight - itemSize) / 2;
    } else if (align === 'auto') {
      if (itemStart >= currentScrollTop && itemEnd <= currentScrollTop + viewportHeight) {
        return currentScrollTop;
      }
      target = itemStart < currentScrollTop ? itemStart : itemEnd - viewportHeight;
    }
    return Math.max(0, Math.min(maxScroll, target));
  }
}
