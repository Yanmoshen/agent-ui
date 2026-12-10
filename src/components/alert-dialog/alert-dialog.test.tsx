import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button/button';
import { AlertDialog, AlertDialogContent, AlertDialogTrigger } from './alert-dialog';

function Demo(props: Partial<React.ComponentProps<typeof AlertDialogContent>>) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button>Delete</Button>
      </AlertDialogTrigger>
      <AlertDialogContent tone="danger" title="Delete project?" actionLabel="Delete" {...props} />
    </AlertDialog>
  );
}

describe('AlertDialog', () => {
  it('a scrim click does not close it (it nudges); Esc does, and focus returns', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const trigger = screen.getByRole('button', { name: 'Delete' });
    await user.click(trigger);
    const dialog = screen.getByRole('alertdialog');
    // destructive: focus starts on the safe action
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    const scrim = document.querySelector('.aui-scrim')!;
    fireEvent.pointerDown(scrim);
    expect(screen.getByRole('alertdialog')).toBe(dialog);
    expect(dialog).toHaveAttribute('data-aui-nudge', 'a');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('type-to-confirm keeps the action disabled until the text matches; Enter submits', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<Demo confirmText="agent-ui" onAction={onAction} />);
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const input = screen.getByRole('textbox');
    expect(input).toHaveFocus();
    const action = screen.getAllByRole('button', { name: 'Delete' }).at(-1)!;
    expect(action).toBeDisabled();
    await user.type(input, 'agent{Enter}');
    expect(onAction).not.toHaveBeenCalled();
    expect(input).toHaveAttribute('data-aui-shake', 'a');
    await user.type(input, '-ui');
    expect(action).toBeEnabled();
    await user.keyboard('{Enter}');
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('an async action shows a busy spinner and closes when it resolves', async () => {
    const user = userEvent.setup();
    let resolve!: () => void;
    const onAction = vi.fn(() => new Promise<void>((r) => (resolve = r)));
    render(<Demo tone="default" onAction={onAction} />);
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const action = screen.getAllByRole('button', { name: 'Delete' }).at(-1)!;
    // neutral dialogs focus the action
    expect(action).toHaveFocus();
    await user.click(action);
    expect(action).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    resolve();
    await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });
});
