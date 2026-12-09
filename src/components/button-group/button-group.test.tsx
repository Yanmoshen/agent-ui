import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from '../button/button';
import { ButtonGroup } from './button-group';

describe('ButtonGroup', () => {
  it('renders a labelled group and takes over the buttons’ fill and radius', () => {
    render(
      <ButtonGroup aria-label="对齐">
        <Button aria-pressed>左</Button>
        <Button>右</Button>
      </ButtonGroup>,
    );
    const group = screen.getByRole('group', { name: '对齐' });
    expect(group).toHaveAttribute('data-orientation', 'horizontal');
    const [left, right] = screen.getAllByRole('button');
    expect(left).toHaveClass('rounded-none', 'bg-surface');
    expect(left).not.toHaveClass('bg-foil');
    expect(left).toHaveAttribute('aria-pressed', 'true');
    expect(right).toHaveClass('rounded-none');
  });

  it('supports the soft variant and vertical orientation', () => {
    render(
      <ButtonGroup variant="soft" orientation="vertical" aria-label="g">
        <Button>日</Button>
      </ButtonGroup>,
    );
    expect(screen.getByRole('group')).toHaveClass('flex-col');
    expect(screen.getByRole('button')).toHaveClass('bg-soft', 'first:rounded-t-control');
  });

  it('leaves buttons outside a group alone', () => {
    render(<Button>外</Button>);
    expect(screen.getByRole('button')).toHaveClass('bg-foil', 'rounded-control');
  });
});
