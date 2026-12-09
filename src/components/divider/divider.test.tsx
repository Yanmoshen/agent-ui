import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Divider } from './divider';

describe('Divider', () => {
  it('is a separator; vertical sets aria-orientation', () => {
    const { rerender } = render(<Divider />);
    expect(screen.getByRole('separator')).toHaveAttribute('data-variant', 'hair');
    rerender(<Divider orientation="vertical" variant="foil" />);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('label shows its text; ornament draws a decorative gem; decorative hides it', () => {
    const { container, rerender } = render(<Divider variant="label">或者</Divider>);
    expect(screen.getByRole('separator')).toHaveTextContent('或者');
    rerender(<Divider variant="ornament" />);
    expect(container.querySelector('.aui-divider-gem')).toHaveAttribute('aria-hidden', 'true');
    rerender(<Divider decorative />);
    expect(screen.queryByRole('separator')).toBeNull();
  });
});
