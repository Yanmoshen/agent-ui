import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Spacer, spacingScale } from './spacer';

describe('Spacer', () => {
  it('adds hidden space from the scale', () => {
    expect(spacingScale).toEqual([4, 8, 12, 16, 24, 32]);
    const { container, rerender } = render(<Spacer size={24} />);
    const el = container.firstElementChild as HTMLElement;
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el).toHaveStyle({ height: '24px' });
    rerender(<Spacer size={8} axis="x" />);
    expect(container.firstElementChild).toHaveStyle({ width: '8px' });
  });
});
