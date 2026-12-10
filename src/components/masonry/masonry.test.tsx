import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Masonry } from './masonry';

// jsdom has no layout: give the container a width and each card the height in its data-h.
const offsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
const clientWidth = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth');

describe('Masonry', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get(this: HTMLElement) {
        const card = this.classList.contains('aui-masonry-item')
          ? (this.firstElementChild as HTMLElement | null)
          : null;
        return Number(card?.dataset.h ?? 0);
      },
    });
    Object.defineProperty(Element.prototype, 'clientWidth', {
      configurable: true,
      get(this: Element) {
        return this.classList.contains('aui-masonry') ? 320 : 0;
      },
    });
  });
  afterEach(() => {
    if (offsetHeight) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', offsetHeight);
    if (clientWidth) Object.defineProperty(Element.prototype, 'clientWidth', clientWidth);
  });

  const items = (hs: number[]) => hs.map((h, i) => <div key={i} data-h={h} />);

  it('puts each card into the shortest column', () => {
    const { container } = render(
      <Masonry columns={3} gap={10} animate={false}>
        {items([100, 50, 80, 30, 40])}
      </Masonry>,
    );
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.aui-masonry-item'));
    const at = (el: HTMLElement) => [Number(el.dataset.x), Number(el.dataset.y)];
    // column width (320 - 2 × 10) / 3 = 100
    expect(cards[0]!.style.width).toBe('100px');
    expect(at(cards[0]!)).toEqual([0, 0]);
    expect(at(cards[1]!)).toEqual([110, 0]);
    expect(at(cards[2]!)).toEqual([220, 0]);
    // shortest is column 2 (50 + 10 = 60)
    expect(at(cards[3]!)).toEqual([110, 60]);
    // now column 1 is 100, column 2 is 100, column 3 is 90 → column 3
    expect(at(cards[4]!)).toEqual([220, 90]);
    expect(cards[4]!.style.transform).toBe('translate(220px, 90px)');
    // tallest column: 100 + 10 + 30 + 10 = 150 vs 80 + 10 + 40 = 130 → 100, height 110 - …
    expect((container.firstElementChild as HTMLElement).style.height).toBe('130px');
  });

  it('takes responsive columns by its own width', () => {
    const { container } = render(
      <Masonry columns={{ base: 2, md: 4 }} gap={0} animate={false}>
        {items([10, 10, 10])}
      </Masonry>,
    );
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.aui-masonry-item'));
    // 320px is below md (640): 2 columns of 160
    expect(cards[0]!.style.width).toBe('160px');
    expect(cards[2]!.dataset.y).toBe('10');
  });
});
