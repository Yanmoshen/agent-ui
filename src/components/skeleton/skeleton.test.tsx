import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Skeleton } from './skeleton';

describe('Skeleton.Swap', () => {
  it('stacks skeleton and content in one box and swaps which one is visible', () => {
    const { container, rerender } = render(
      <Skeleton.Swap loaded={false} skeleton={<Skeleton height={96} />}>
        <p>Real content</p>
      </Skeleton.Swap>,
    );
    const box = container.firstElementChild!;
    // one grid cell holding both layers: the box is sized by both, so it cannot jump
    expect(box).toHaveClass('aui-skel-swap');
    expect(box.children).toHaveLength(2);
    const [skel, content] = Array.from(box.children);
    expect(box).toHaveAttribute('aria-busy', 'true');
    expect(skel).toHaveAttribute('data-visible');
    expect(content).not.toHaveAttribute('data-visible');
    expect(content).toHaveAttribute('inert');

    rerender(
      <Skeleton.Swap loaded skeleton={<Skeleton height={96} />}>
        <p>Real content</p>
      </Skeleton.Swap>,
    );
    expect(container.firstElementChild).toBe(box);
    expect(box.children).toHaveLength(2);
    expect(box).toHaveAttribute('aria-busy', 'false');
    expect(skel).not.toHaveAttribute('data-visible');
    expect(content).toHaveAttribute('data-visible');
    expect(content).not.toHaveAttribute('inert');
  });

  it('primitives take size, shape and a shimmer delay', () => {
    const { container } = render(
      <>
        <Skeleton width={120} height={20} delay={80} />
        <Skeleton.Circle size={40} />
        <Skeleton.Text lines={3} />
      </>,
    );
    const [block, circle, lines] = Array.from(container.children) as HTMLElement[];
    expect(block!.style.width).toBe('120px');
    expect(block!.style.getPropertyValue('--aui-skel-delay')).toBe('80ms');
    expect(circle).toHaveAttribute('data-shape', 'circle');
    expect(lines!.children).toHaveLength(3);
  });
});
