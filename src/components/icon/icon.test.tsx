import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { iconSet, StarIcon } from './icon';

describe('Icon', () => {
  it('ships the 24-icon set', () => {
    expect(Object.keys(iconSet)).toHaveLength(24);
  });

  it('is decorative by default and an image when titled', () => {
    const { container, rerender } = render(<StarIcon />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '18');
    rerender(<StarIcon title="收藏" />);
    expect(screen.getByRole('img', { name: '收藏' })).toBeInTheDocument();
  });

  it('size, strokeWidth, redraw and a per-instance foil gradient', () => {
    const { container } = render(
      <>
        <StarIcon foil redraw size={24} strokeWidth={1.5} />
        <StarIcon foil />
      </>,
    );
    const [a, b] = Array.from(container.querySelectorAll('svg'));
    expect(a).toHaveStyle({ width: '24px', height: '24px' });
    expect(a).toHaveAttribute('stroke-width', '1.5');
    expect(a).toHaveAttribute('data-redraw');
    const idA = a!.querySelector('linearGradient')!.id;
    const idB = b!.querySelector('linearGradient')!.id;
    expect(idA).not.toBe(idB);
    expect(a).toHaveAttribute('stroke', `url(#${idA})`);
  });
});
