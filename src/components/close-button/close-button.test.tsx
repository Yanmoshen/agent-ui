import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CloseButton } from './close-button';

describe('CloseButton', () => {
  it('is a button named "Close" by default, with a decorative ×', () => {
    render(<CloseButton />);
    const b = screen.getByRole('button', { name: 'Close' });
    expect(b).toHaveAttribute('type', 'button');
    expect(b).toHaveClass('aui-close');
    expect(b.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('takes variant, shape and a custom name; on-image defaults to sm', () => {
    render(<CloseButton variant="on-image" shape="square" aria-label="移除图片" />);
    const b = screen.getByRole('button', { name: '移除图片' });
    expect(b).toHaveAttribute('data-variant', 'on-image');
    expect(b).toHaveAttribute('data-shape', 'square');
    expect(b).toHaveAttribute('data-size', 'sm');
  });

  it('asChild renders the child with the × inside', () => {
    render(
      <CloseButton asChild>
        <a href="#x">x</a>
      </CloseButton>,
    );
    const link = screen.getByRole('link', { name: 'Close' });
    expect(link).toHaveClass('aui-close');
    expect(link.querySelector('svg')).not.toBeNull();
  });
});
