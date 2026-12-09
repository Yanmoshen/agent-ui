import { render, screen } from '@testing-library/react';
import * as React from 'react';
import { describe, expect, it } from 'vitest';
import { Tag } from './tag';

describe('Tag', () => {
  it('renders text with the neutral variant by default', () => {
    render(<Tag>Draft</Tag>);
    const tag = screen.getByText('Draft');
    expect(tag).toHaveAttribute('data-variant', 'neutral');
    expect(tag).toHaveClass('bg-surface-2');
  });

  it('running always shows a breathing dot that is hidden from assistive tech', () => {
    const { container } = render(<Tag variant="running">Running</Tag>);
    const dot = container.querySelector('[data-slot="tag-dot"]');
    expect(dot).toHaveClass('animate-ping-gold');
    expect(dot).toHaveAttribute('aria-hidden', 'true');
  });

  it.each(['gold', 'success', 'warning', 'danger', 'info', 'neutral'] as const)(
    '%s shows a dot only when asked',
    (variant) => {
      const { container, rerender } = render(<Tag variant={variant}>x</Tag>);
      expect(container.querySelector('[data-slot="tag-dot"]')).toBeNull();
      rerender(
        <Tag variant={variant} dot>
          x
        </Tag>,
      );
      expect(container.querySelector('[data-slot="tag-dot"]')).not.toBeNull();
    },
  );

  it('warning uses its own orange tokens, not the gold ones', () => {
    render(<Tag variant="warning">Quota</Tag>);
    expect(screen.getByText('Quota')).toHaveClass('bg-warning-bg', 'text-warning');
    expect(screen.getByText('Quota')).not.toHaveClass('bg-soft');
  });

  it('forwards ref and className, and accepts role="status" for live updates', () => {
    const ref = React.createRef<HTMLSpanElement>();
    render(
      <Tag ref={ref} role="status" className="ml-2">
        Online
      </Tag>,
    );
    expect(screen.getByRole('status')).toBe(ref.current);
    expect(ref.current).toHaveClass('ml-2');
  });
});
