import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Alert } from './alert';

describe('Alert', () => {
  it('uses role alert for warning and danger, status otherwise', () => {
    render(
      <>
        <Alert tone="danger" title="Payment failed" />
        <Alert tone="success" title="Saved" />
      </>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Payment failed');
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
  });

  it('dismiss collapses it, makes it inert and reports the change', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { container } = render(
      <Alert title="Saved" description="Synced" dismissible onOpenChange={onOpenChange} />,
    );
    const root = container.firstElementChild!;
    expect(root).toHaveAttribute('data-state', 'open');
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(root).toHaveAttribute('data-state', 'closed');
    expect(root).toHaveAttribute('inert');
  });
});
