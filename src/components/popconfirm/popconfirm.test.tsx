import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button/button';
import { Popconfirm } from './popconfirm';

describe('Popconfirm', () => {
  it('danger: focus starts on Cancel; Cancel closes, calls onCancel and returns focus', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(
      <Popconfirm
        title="Delete file?"
        onCancel={onCancel}
        onConfirm={onConfirm}
        confirmLabel="Delete"
      >
        <Button>Remove</Button>
      </Popconfirm>,
    );
    const trigger = screen.getByRole('button', { name: 'Remove' });
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: 'Delete file?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(trigger).toHaveFocus();
  });

  it('Esc cancels too', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <Popconfirm title="Delete file?" onCancel={onCancel}>
        <Button>Remove</Button>
      </Popconfirm>,
    );
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Remove' })).toHaveFocus();
  });

  it('gold: focus starts on Confirm; an async confirm spins, then closes and returns focus', async () => {
    const user = userEvent.setup();
    let resolve!: () => void;
    const onConfirm = vi.fn(() => new Promise<void>((r) => (resolve = r)));
    const onCancel = vi.fn();
    render(
      <Popconfirm
        tone="gold"
        title="Publish?"
        confirmLabel="Publish"
        onConfirm={onConfirm}
        onCancel={onCancel}
      >
        <Button>Release</Button>
      </Popconfirm>,
    );
    const trigger = screen.getByRole('button', { name: 'Release' });
    await user.click(trigger);
    const confirm = screen.getByRole('button', { name: 'Publish' });
    expect(confirm).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    resolve();
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(onCancel).not.toHaveBeenCalled();
    expect(trigger).toHaveFocus();
  });
});
