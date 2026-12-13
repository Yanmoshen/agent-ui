import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { marqueePlan, parallaxShift, revealDelays, viewProgress } from './math';
import { ScrollReveal } from './scroll-reveal';

describe('marqueePlan', () => {
  it('times one lap so the speed is px/s whatever the content length', () => {
    // 600 px of content at 50 px/s: 12 s per lap; twice the content, twice the time
    expect(marqueePlan(800, 600, 50).duration).toBe(12000);
    expect(marqueePlan(800, 1200, 50).duration).toBe(24000);
    // twice the speed, half the time
    expect(marqueePlan(800, 600, 100).duration).toBe(6000);
  });

  it('adds copies until the track still covers the viewport after one lap', () => {
    expect(marqueePlan(800, 600, 50).copies).toBe(3);
    expect(marqueePlan(1000, 200, 50).copies).toBe(6);
    // content wider than the viewport still needs a second copy for the seam
    expect(marqueePlan(400, 900, 50).copies).toBe(2);
  });

  it('stands still without speed or content', () => {
    expect(marqueePlan(800, 600, 0)).toEqual({ copies: 3, duration: 0 });
    expect(marqueePlan(800, 0, 50)).toEqual({ copies: 2, duration: 0 });
  });
});

describe('revealDelays', () => {
  it('staggers a batch in document order, whatever order the entries came in', () => {
    const d = revealDelays([4, 1, 3], 100);
    expect([...d.entries()]).toEqual([
      [1, 0],
      [3, 100],
      [4, 200],
    ]);
  });

  it('caps the delay and ignores duplicates', () => {
    const d = revealDelays([0, 1, 2, 3, 3, 4], 300, 700);
    expect([...d.values()]).toEqual([0, 300, 600, 700, 700]);
  });
});

describe('parallax maths', () => {
  it('rests at the centre and travels depth × strength in all', () => {
    expect(parallaxShift(0.5, 0.8, 200)).toBe(0);
    expect(parallaxShift(0, 0.8, 200)).toBe(-80);
    expect(parallaxShift(1, 0.8, 200)).toBe(80);
    // near layers run the other way; progress is clamped
    expect(parallaxShift(1, -0.5, 200)).toBe(-50);
    expect(parallaxShift(2, 1, 100)).toBe(50);
  });

  it('measures progress through the viewport from cached geometry', () => {
    // a 200 px section at document top 1000 in an 800 px viewport
    expect(viewProgress(1000, 200, 800, 200)).toBe(0); // top meets the viewport bottom
    expect(viewProgress(1000, 200, 800, 700)).toBe(0.5);
    expect(viewProgress(1000, 200, 800, 1200)).toBe(1); // bottom meets the viewport top
    expect(viewProgress(1000, 200, 800, 5000)).toBe(1);
  });
});

/* ---------- ScrollReveal with a scripted IntersectionObserver ---------- */
type Cb = IntersectionObserverCallback;
let observers: { cb: Cb; targets: Set<Element> }[] = [];

class FakeIO {
  cb: Cb;
  targets = new Set<Element>();
  constructor(cb: Cb) {
    this.cb = cb;
    observers.push(this);
  }
  observe(el: Element) {
    this.targets.add(el);
  }
  unobserve(el: Element) {
    this.targets.delete(el);
  }
  disconnect() {
    this.targets.clear();
  }
  takeRecords() {
    return [];
  }
}

const entry = (el: Element, ratio: number): IntersectionObserverEntry =>
  ({
    target: el,
    isIntersecting: ratio > 0,
    intersectionRatio: ratio,
    intersectionRect: { height: ratio * 100 } as DOMRectReadOnly,
    rootBounds: { height: 800 } as DOMRectReadOnly,
  }) as IntersectionObserverEntry;

describe('ScrollReveal', () => {
  beforeEach(() => {
    observers = [];
    vi.stubGlobal('IntersectionObserver', FakeIO);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reveals a batch in document order with staggered delays, a later batch from 0', () => {
    const { container } = render(
      <ScrollReveal stagger={80} delay={20}>
        <p>一</p>
        <p>二</p>
        <p>三</p>
        <p>四</p>
      </ScrollReveal>,
    );
    const items = Array.from(container.querySelectorAll('p'));
    expect(items.map((el) => el.getAttribute('data-aui-sr'))).toEqual(['out', 'out', 'out', 'out']);
    const io = observers.at(-1)!;
    // the third and the first arrive together (out of order), then the fourth alone
    act(() => io.cb([entry(items[2]!, 0.6), entry(items[0]!, 0.6)], io as never));
    expect(items[0]).toHaveAttribute('data-aui-sr', 'in');
    expect(items[2]).toHaveAttribute('data-aui-sr', 'in');
    expect(items[1]).toHaveAttribute('data-aui-sr', 'out');
    expect(items[0]!.style.getPropertyValue('--fx-sr-delay')).toBe('20ms');
    expect(items[2]!.style.getPropertyValue('--fx-sr-delay')).toBe('100ms');
    act(() => io.cb([entry(items[3]!, 0.6)], io as never));
    expect(items[3]!.style.getPropertyValue('--fx-sr-delay')).toBe('20ms');
    // once: revealed items leave the observer
    expect(io.targets.has(items[0]!)).toBe(false);
    expect(io.targets.has(items[1]!)).toBe(true);
  });

  it('hides an item that left the viewport when once is off', () => {
    const { container } = render(
      <ScrollReveal once={false}>
        <p>一</p>
      </ScrollReveal>,
    );
    const p = container.querySelector('p')!;
    const io = observers.at(-1)!;
    act(() => io.cb([entry(p, 0.5)], io as never));
    expect(p).toHaveAttribute('data-aui-sr', 'in');
    act(() => io.cb([entry(p, 0)], io as never));
    expect(p).toHaveAttribute('data-aui-sr', 'out');
  });

  it('waits for the threshold share of an item', () => {
    const { container } = render(
      <ScrollReveal threshold={0.5}>
        <p>一</p>
      </ScrollReveal>,
    );
    const p = container.querySelector('p')!;
    const io = observers.at(-1)!;
    act(() => io.cb([entry(p, 0.2)], io as never));
    expect(p).toHaveAttribute('data-aui-sr', 'out');
    act(() => io.cb([entry(p, 0.5)], io as never));
    expect(p).toHaveAttribute('data-aui-sr', 'in');
  });
});
