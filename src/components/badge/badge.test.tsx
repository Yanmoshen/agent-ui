import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge, formatCount } from './badge';

describe('Badge', () => {
  it('caps at max (99 by default) and shows 99+', () => {
    expect(formatCount(120)).toBe('99+');
    expect(formatCount(99)).toBe('99');
    render(<Badge count={120} />);
    expect(screen.getByText('99+', { selector: '.aui-badge-roll' })).toBeInTheDocument();
  });

  it('is hidden at 0 unless showZero', () => {
    const { container, rerender } = render(<Badge count={0} />);
    expect(container.querySelector('.aui-badge')).toBeNull();
    rerender(<Badge count={0} showZero />);
    expect(container.querySelector('.aui-badge')).toHaveTextContent('0');
  });

  it('pins to the wrapped element, with a screen-reader label', () => {
    render(
      <Badge count={3} label="3 条未读">
        <button type="button">通知</button>
      </Badge>,
    );
    const badge = document.querySelector('.aui-badge')!;
    expect(badge.parentElement).toHaveClass('aui-badge-anchor');
    expect(badge).toHaveAttribute('data-tone', 'danger');
    expect(screen.getByText('3 条未读')).toHaveClass('sr-only');
    expect(screen.getByRole('button', { name: '通知' })).toBeInTheDocument();
  });

  it('rolls and bumps when the count changes, not on first render', () => {
    const { container, rerender } = render(<Badge count={3} />);
    expect(container.querySelector('.aui-badge')).not.toHaveAttribute('data-bump');
    rerender(<Badge count={4} />);
    const badge = container.querySelector('.aui-badge')!;
    expect(badge).toHaveAttribute('data-bump');
    expect(badge).toHaveTextContent('4');
  });
});
