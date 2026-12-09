import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PlusIcon } from '../icon/icon';
import { IconButton } from './icon-button';

describe('IconButton', () => {
  it('is a button named by aria-label, with a decorative icon', () => {
    render(
      <IconButton aria-label="新建">
        <PlusIcon />
      </IconButton>,
    );
    const button = screen.getByRole('button', { name: '新建' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('defaults to a square ghost button and supports round', () => {
    const { rerender } = render(<IconButton aria-label="x" />);
    expect(screen.getByRole('button')).toHaveClass('bg-transparent', 'w-[34px]');
    rerender(<IconButton aria-label="x" shape="round" size="lg" variant="solid" />);
    expect(screen.getByRole('button')).toHaveClass('rounded-full', 'w-10', 'bg-foil');
  });
});
