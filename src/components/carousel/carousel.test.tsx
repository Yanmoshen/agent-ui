import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Carousel } from './carousel';
import {
  getCarouselNavAvailability,
  resolveCarouselIndex,
  resolveSwipeDelta,
  stepCarouselIndex,
} from './carousel-math';

describe('Carousel math', () => {
  it('wraps indices modulo count when loop is true and clamps when loop is false', () => {
    expect(resolveCarouselIndex(-1, 4, true)).toBe(3);
    expect(resolveCarouselIndex(4, 4, true)).toBe(0);
    expect(resolveCarouselIndex(9, 4, true)).toBe(1);

    expect(resolveCarouselIndex(-2, 4, false)).toBe(0);
    expect(resolveCarouselIndex(9, 4, false)).toBe(3);
  });

  it('steps forward/backward with correct changed flag and nav availability', () => {
    expect(stepCarouselIndex(3, 1, 4, true)).toEqual({ index: 0, changed: true });
    expect(stepCarouselIndex(0, -1, 4, true)).toEqual({ index: 3, changed: true });

    expect(stepCarouselIndex(3, 1, 4, false)).toEqual({ index: 3, changed: false });
    expect(stepCarouselIndex(0, -1, 4, false)).toEqual({ index: 0, changed: false });

    expect(getCarouselNavAvailability(0, 4, false)).toEqual({ canPrev: false, canNext: true });
    expect(getCarouselNavAvailability(3, 4, false)).toEqual({ canPrev: true, canNext: false });
    expect(getCarouselNavAvailability(0, 4, true)).toEqual({ canPrev: true, canNext: true });
  });

  it('resolves horizontal swipe delta from drag distance and threshold ratio', () => {
    expect(resolveSwipeDelta(-120, 500, 0.18)).toBe(1);
    expect(resolveSwipeDelta(120, 500, 0.18)).toBe(-1);
    expect(resolveSwipeDelta(-20, 500, 0.18)).toBe(0);
  });
});

describe('Carousel component', () => {
  it('navigates via buttons, indicators, and keyboard ArrowLeft/ArrowRight', () => {
    const onIndexChange = vi.fn();
    render(
      <Carousel
        loop
        onIndexChange={onIndexChange}
        items={[<div key="a">第一张</div>, <div key="b">第二张</div>, <div key="c">第三张</div>]}
      />,
    );

    const region = screen.getByRole('region', { name: '轮播画廊' });
    fireEvent.click(screen.getByRole('button', { name: '下一张' }));
    expect(onIndexChange).toHaveBeenLastCalledWith(1);

    fireEvent.keyDown(region, { key: 'ArrowLeft' });
    expect(onIndexChange).toHaveBeenLastCalledWith(0);

    // Loop wrap backward from 0 -> 2
    fireEvent.keyDown(region, { key: 'ArrowLeft' });
    expect(onIndexChange).toHaveBeenLastCalledWith(2);

    // Indicator dot click
    fireEvent.click(screen.getByRole('tab', { name: '跳转到第 2 张' }));
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });

  it('pauses autoplay on hover and resumes on leave', () => {
    vi.useFakeTimers();
    try {
      const onIndexChange = vi.fn();
      render(
        <Carousel
          autoplay
          interval={1000}
          pauseOnHover
          onIndexChange={onIndexChange}
          items={[<div key="a">S1</div>, <div key="b">S2</div>, <div key="c">S3</div>]}
        />,
      );
      const region = screen.getByRole('region', { name: '轮播画廊' });
      expect(region).toHaveAttribute('data-autoplay', 'running');

      fireEvent.mouseEnter(region);
      expect(region).toHaveAttribute('data-autoplay', 'paused');
      vi.advanceTimersByTime(3000);
      expect(onIndexChange).not.toHaveBeenCalled();

      fireEvent.mouseLeave(region);
      expect(region).toHaveAttribute('data-autoplay', 'running');
      vi.advanceTimersByTime(1100);
      expect(onIndexChange).toHaveBeenCalledWith(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
