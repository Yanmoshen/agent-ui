import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Sticky } from './sticky';

type IOCallback = (entries: Partial<IntersectionObserverEntry>[]) => void;
let observers: { cb: IOCallback; options?: IntersectionObserverInit; targets: Element[] }[] = [];

class MockIO {
  targets: Element[] = [];
  constructor(cb: IOCallback, options?: IntersectionObserverInit) {
    observers.push({ cb, options, targets: this.targets });
  }
  observe(el: Element) {
    this.targets.push(el);
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

const rect = (top: number, bottom: number) => ({ top, bottom }) as DOMRectReadOnly;

describe('Sticky', () => {
  beforeEach(() => {
    observers = [];
    vi.stubGlobal('IntersectionObserver', MockIO);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('turns data-stuck on when its sentinel scrolls past the edge, and off again', () => {
    const onStuckChange = vi.fn();
    render(
      <section data-testid="sec">
        <Sticky data-testid="s" offset={34} onStuckChange={onStuckChange}>
          Title
        </Sticky>
        <p>text</p>
      </section>,
    );
    const s = screen.getByTestId('s');
    const io = observers[0]!;
    expect(io.options?.rootMargin).toBe('-34px 0px 0px 0px');
    const [sentinel, parent] = io.targets;
    expect(parent).toBe(screen.getByTestId('sec'));
    expect(s).not.toHaveAttribute('data-stuck');
    expect(s.style.top).toBe('34px');

    // scrolled: the sentinel is above the (offset) top edge, the section still reaches it
    act(() =>
      io.cb([
        {
          target: sentinel,
          isIntersecting: false,
          boundingClientRect: rect(-20, -19),
          rootBounds: rect(34, 600) as DOMRectReadOnly,
        },
        {
          target: parent,
          isIntersecting: true,
          boundingClientRect: rect(-20, 400),
          rootBounds: rect(34, 600) as DOMRectReadOnly,
        },
      ]),
    );
    expect(s).toHaveAttribute('data-stuck');
    expect(onStuckChange).toHaveBeenLastCalledWith(true);

    // the whole section has scrolled past: loose again
    act(() =>
      io.cb([
        {
          target: parent,
          isIntersecting: false,
          boundingClientRect: rect(-300, 20),
          rootBounds: rect(34, 600) as DOMRectReadOnly,
        },
      ]),
    );
    expect(s).not.toHaveAttribute('data-stuck');
    expect(onStuckChange).toHaveBeenLastCalledWith(false);
  });

  it('side="bottom" is stuck while there is more content below', () => {
    render(
      <div>
        <p>text</p>
        <Sticky data-testid="s" side="bottom">
          Save
        </Sticky>
      </div>,
    );
    const s = screen.getByTestId('s');
    expect(s.style.bottom).toBe('0px');
    const io = observers[0]!;
    const [sentinel] = io.targets;
    act(() =>
      io.cb([
        {
          target: sentinel,
          isIntersecting: false,
          boundingClientRect: rect(900, 901),
          rootBounds: rect(0, 600) as DOMRectReadOnly,
        },
      ]),
    );
    expect(s).toHaveAttribute('data-stuck');
    act(() =>
      io.cb([
        {
          target: sentinel,
          isIntersecting: true,
          boundingClientRect: rect(500, 501),
          rootBounds: rect(0, 600) as DOMRectReadOnly,
        },
      ]),
    );
    expect(s).not.toHaveAttribute('data-stuck');
  });

  it('stuckStyle={false} drops the built-in look', () => {
    render(<Sticky data-testid="s" stuckStyle={false} />);
    expect(screen.getByTestId('s')).not.toHaveAttribute('data-appearance');
  });
});
