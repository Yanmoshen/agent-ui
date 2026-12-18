import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VirtualList } from './virtual-list';
import { computeFixedRange, VirtualOffsetIndex } from './virtual-math';

describe('VirtualList maths', () => {
  it('computes fixed-height visible window with overscan and gap', () => {
    const r0 = computeFixedRange(0, 400, 10_000, 50, 4, 0);
    expect(r0.startIndex).toBe(0);
    expect(r0.endIndex).toBe(11); // 0..7 visible + 4 overscan
    expect(r0.totalHeight).toBe(500_000);
    expect(r0.offsetTop).toBe(0);

    const rMid = computeFixedRange(250_000, 400, 10_000, 50, 5, 0);
    expect(rMid.startIndex).toBe(4995);
    expect(rMid.endIndex).toBe(5012);
    expect(rMid.offsetTop).toBe(4995 * 50);

    const rGap = computeFixedRange(0, 200, 10, 40, 1, 10);
    // stride = 50, totalHeight = 10*50 - 10 = 490
    expect(rGap.totalHeight).toBe(490);
    expect(rGap.startIndex).toBe(0);
    expect(rGap.endIndex).toBe(4);
  });

  it('handles empty list safely', () => {
    const empty = computeFixedRange(100, 400, 0, 50, 6);
    expect(empty).toEqual({ startIndex: 0, endIndex: -1, totalHeight: 0, offsetTop: 0 });
  });

  it('tracks dynamic row heights, prefix sums, binary search and scroll alignment', () => {
    const idx = new VirtualOffsetIndex(10_000, 50, 4);
    // 10_000 * 54 - 4 = 539_996
    expect(idx.getTotalHeight()).toBe(539_996);
    expect(idx.getOffset(0)).toBe(0);
    expect(idx.getOffset(10)).toBe(540);

    // Measure row 2 as 120px (+70px taller than estimate)
    expect(idx.setSize(2, 120)).toBe(true);
    // Sub-pixel noise is ignored
    expect(idx.setSize(2, 120.2)).toBe(false);
    expect(idx.getOffset(2)).toBe(108);
    expect(idx.getOffset(3)).toBe(108 + 120 + 4);
    expect(idx.getTotalHeight()).toBe(539_996 + 70);

    // Binary search finds row 2 across its taller span
    expect(idx.findIndexAtOffset(108)).toBe(2);
    expect(idx.findIndexAtOffset(220)).toBe(2);
    expect(idx.findIndexAtOffset(232)).toBe(3);

    // Alignment calculations
    const row5Start = idx.getOffset(5);
    expect(idx.getScrollOffsetForIndex(5, 'start', 0, 300)).toBe(row5Start);
    expect(idx.getScrollOffsetForIndex(5, 'end', 0, 300)).toBe(row5Start + 50 - 300);
    expect(idx.getScrollOffsetForIndex(5, 'center', 0, 300)).toBe(row5Start - 125);
    // 'auto' stays put when already in view
    expect(idx.getScrollOffsetForIndex(2, 'auto', 50, 300)).toBe(50);
  });

  it('renders a constant small DOM slice for 10,000 rows', () => {
    const items = Array.from({ length: 10_000 }, (_, i) => `日志 #${i}`);
    const { container } = render(
      <VirtualList
        items={items}
        height={300}
        itemHeight={50}
        overscan={4}
        renderItem={(it) => <div>{it}</div>}
      />,
    );
    const rendered = container.querySelectorAll('.aui-vlist-row');
    // 300/50 = 6 visible + 4 overscan below = 10 rows (<< 10,000)
    expect(rendered.length).toBeLessThan(20);
    expect(screen.getByText('日志 #0')).toBeInTheDocument();
    expect(screen.queryByText('日志 #5000')).toBeNull();
  });
});
