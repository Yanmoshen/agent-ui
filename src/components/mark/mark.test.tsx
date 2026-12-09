import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Mark, MarkGroup } from './mark';

type Cb = (entries: { target: Element; isIntersecting: boolean }[]) => void;
let instances: { cb: Cb; observed: Set<Element> }[] = [];

describe('Mark', () => {
  beforeEach(() => {
    instances = [];
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observed = new Set<Element>();
        constructor(public cb: Cb) {
          instances.push(this);
        }
        observe(el: Element) {
          this.observed.add(el);
        }
        unobserve(el: Element) {
          this.observed.delete(el);
        }
        disconnect() {}
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('renders a <mark> that draws when it scrolls into view', () => {
    render(<Mark tone="orange">修复了崩溃</Mark>);
    const m = screen.getByText('修复了崩溃');
    expect(m.tagName).toBe('MARK');
    expect(m).toHaveAttribute('data-tone', 'orange');
    expect(m).not.toHaveAttribute('data-drawn');
    const io = instances.at(-1)!;
    expect(io.observed.has(m)).toBe(true);
    act(() => io.cb([{ target: m, isIntersecting: true }]));
    expect(m).toHaveAttribute('data-drawn');
    expect(io.observed.has(m)).toBe(false);
  });

  it('a group shares one observer and staggers its marks', () => {
    render(
      <MarkGroup stagger={200}>
        <Mark>一</Mark>
        <Mark>二</Mark>
      </MarkGroup>,
    );
    const group = screen.getByText('一').parentElement!;
    expect(group).toHaveStyle({ '--aui-mark-stagger': '200ms' });
    expect(screen.getByText('二')).toHaveStyle({ '--aui-mark-i': '1' });
    const io = instances.at(-1)!;
    expect(io.observed.has(group)).toBe(true);
    expect(io.observed.has(screen.getByText('一'))).toBe(false);
  });

  it('animate={false} is drawn at once', () => {
    render(<Mark animate={false}>静态</Mark>);
    expect(screen.getByText('静态')).toHaveAttribute('data-drawn');
  });
});
