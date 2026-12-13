import { act, fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HoverHighlight } from './hover-highlight';
import { itemIndexOf, pillInsets, pillTarget } from './highlight-math';

describe('pillInsets', () => {
  const size = { w: 400, h: 40 };

  it('maps an item box to clip insets from each edge', () => {
    expect(pillInsets({ x: 100, y: 4, w: 80, h: 32 }, size)).toEqual({
      top: 4,
      right: 220,
      bottom: 4,
      left: 100,
    });
  });

  it('grows by the padding on each side, or by x and y separately', () => {
    expect(pillInsets({ x: 100, y: 8, w: 80, h: 24 }, size, 4)).toEqual({
      top: 4,
      right: 216,
      bottom: 4,
      left: 96,
    });
    expect(pillInsets({ x: 100, y: 8, w: 80, h: 24 }, size, { x: 10, y: 2 })).toEqual({
      top: 6,
      right: 210,
      bottom: 6,
      left: 90,
    });
  });

  it('a negative padding shrinks the pill', () => {
    const i = pillInsets({ x: 100, y: 0, w: 80, h: 40 }, size, -3);
    expect(i.left).toBe(103);
    expect(400 - i.left - i.right).toBe(74);
    expect(40 - i.top - i.bottom).toBe(34);
  });

  it('stays inside the group, never with crossing edges', () => {
    // padding past the group's edges is cut off at the edge
    expect(pillInsets({ x: 0, y: 0, w: 60, h: 40 }, size, 8)).toEqual({
      top: 0,
      right: 332,
      bottom: 0,
      left: 0,
    });
    expect(pillInsets({ x: 360, y: 0, w: 60, h: 40 }, size, 0).right).toBe(0);
    // an item outside the group collapses to the edge instead of inverting
    const out = pillInsets({ x: 500, y: 0, w: 40, h: 40 }, size);
    expect(out.left).toBe(400);
    expect(out.right).toBe(0);
    // a pill shrunk past nothing does not invert either
    const tiny = pillInsets({ x: 100, y: 10, w: 4, h: 4 }, size, -6);
    expect(tiny.left + tiny.right).toBeLessThanOrEqual(400);
    expect(tiny.top + tiny.bottom).toBeLessThanOrEqual(40);
  });
});

describe('pillTarget and itemIndexOf', () => {
  it('prefers hover, then focus, then the active item when returning', () => {
    expect(pillTarget({ hover: 2, focus: 1, active: 0, returnToActive: true })).toBe(2);
    expect(pillTarget({ hover: -1, focus: 1, active: 0, returnToActive: true })).toBe(1);
    expect(pillTarget({ hover: -1, focus: -1, active: 0, returnToActive: true })).toBe(0);
    expect(pillTarget({ hover: -1, focus: -1, active: 0, returnToActive: false })).toBe(-1);
    expect(pillTarget({ hover: -1, focus: -1, active: -1, returnToActive: true })).toBe(-1);
  });

  it('finds the item that holds a target, or -1 for a gap', () => {
    const root = document.createElement('div');
    root.innerHTML = '<a><span>x</span></a><a>y</a>';
    const items = Array.from(root.children);
    expect(itemIndexOf(root.querySelector('span'), items)).toBe(0);
    expect(itemIndexOf(items[1]!, items)).toBe(1);
    expect(itemIndexOf(root, items)).toBe(-1);
    expect(itemIndexOf(null, items)).toBe(-1);
  });
});

/** Gives jsdom elements a layout box (jsdom lays nothing out). */
function box(el: HTMLElement, x: number, y: number, w: number, h: number) {
  Object.defineProperty(el, 'offsetLeft', { configurable: true, value: x });
  Object.defineProperty(el, 'offsetTop', { configurable: true, value: y });
  Object.defineProperty(el, 'offsetWidth', { configurable: true, value: w });
  Object.defineProperty(el, 'offsetHeight', { configurable: true, value: h });
}

function setup(props: { returnToActive?: boolean; padding?: number } = {}) {
  const r = render(
    <HoverHighlight data-testid="group" {...props}>
      <a href="#a">首页</a>
      <a href="#b" aria-current="page">
        作品
      </a>
      <a href="#c">关于</a>
    </HoverHighlight>,
  );
  const group = r.getByTestId('group');
  Object.defineProperty(group, 'clientWidth', { configurable: true, value: 300 });
  Object.defineProperty(group, 'clientHeight', { configurable: true, value: 40 });
  const items = Array.from(group.querySelectorAll<HTMLElement>(':scope > a'));
  items.forEach((el, i) => {
    box(el, i * 100, 0, 80, 40);
    Object.defineProperty(el, 'offsetParent', { configurable: true, value: group });
  });
  const layer = group.querySelector<HTMLElement>('.aui-fx-hl-layer')!;
  const ins = () => ['t', 'r', 'b', 'l'].map((k) => layer.style.getPropertyValue(`--hl-${k}`));
  return { group, items, layer, ins };
}

describe('HoverHighlight', () => {
  it('renders the pill as a decorative layer and the items untouched', () => {
    const { group, layer, items } = setup();
    expect(layer).toHaveAttribute('aria-hidden', 'true');
    expect(group).toHaveClass('aui-fx', 'aui-fx-hl');
    expect(items).toHaveLength(3);
  });

  it('slides to the hovered item, keeps its place over a gap, returns to the active item', () => {
    const { group, items, layer, ins } = setup();
    act(() => {
      fireEvent.pointerEnter(group);
      fireEvent.pointerOver(items[2]!);
    });
    expect(layer).toHaveAttribute('data-show');
    expect(ins()).toEqual(['0px', '20px', '0px', '200px']);
    // the gap between items: the pill stays
    act(() => {
      fireEvent.pointerOver(group);
    });
    expect(ins()).toEqual(['0px', '20px', '0px', '200px']);
    // the next item: a slide, not a snap
    act(() => {
      fireEvent.pointerOver(items[0]!);
    });
    expect(ins()).toEqual(['0px', '220px', '0px', '0px']);
    expect(layer).not.toHaveAttribute('data-snap');
    // leaving the group: back to the aria-current item
    act(() => {
      fireEvent.pointerLeave(group);
    });
    expect(ins()).toEqual(['0px', '120px', '0px', '100px']);
    expect(layer).toHaveAttribute('data-show');
  });

  it('fades out on leave without returnToActive, and follows keyboard focus', () => {
    const { group, items, layer, ins } = setup({ returnToActive: false, padding: 4 });
    act(() => {
      items[1]!.focus();
    });
    expect(layer).toHaveAttribute('data-show');
    expect(ins()).toEqual(['0px', '116px', '0px', '96px']);
    act(() => {
      items[1]!.blur();
    });
    expect(layer).not.toHaveAttribute('data-show');
    act(() => {
      fireEvent.pointerEnter(group);
      fireEvent.pointerOver(items[0]!);
    });
    // appearing from nothing: in place, no slide from where it faded out
    expect(layer).toHaveAttribute('data-snap');
    act(() => {
      fireEvent.pointerLeave(group);
    });
    expect(layer).not.toHaveAttribute('data-show');
  });
});
