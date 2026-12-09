import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastIcon,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from './toast';

function Harness({ onAction = () => {} }: { onAction?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <ToastProvider duration={Infinity}>
      <button type="button" onClick={() => setOpen(true)}>
        Save
      </button>
      <Toast open={open} onOpenChange={setOpen}>
        <ToastIcon />
        <ToastTitle>Agent saved</ToastTitle>
        <ToastDescription>All changes stored.</ToastDescription>
        <ToastAction altText="Undo the save" onClick={onAction}>
          Undo
        </ToastAction>
        <ToastClose aria-label="Dismiss" />
      </Toast>
      <ToastViewport label="Notifications ({hotkey})" />
    </ToastProvider>
  );
}

describe('Toast', () => {
  it('opens into a labelled notifications region and is announced to screen readers', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.queryByText('Agent saved', { selector: 'div' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('region', { name: /Notifications/ })).toBeInTheDocument();
    const toast = screen.getByRole('listitem');
    expect(toast).toHaveAttribute('tabindex', '0');
    expect(toast).toHaveTextContent('Agent saved');
    expect(toast).toHaveTextContent('All changes stored.');
    // Radix mirrors the toast text into a visually hidden live region for about a second.
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'assertive');
    await waitFor(() => expect(status).toHaveTextContent('Agent saved'), { timeout: 900 });
  });

  it('runs the action and closes', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<Harness onAction={onAction} />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Agent saved')).toBeNull();
  });

  it('the close button has an accessible name and dismisses the toast', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText('Agent saved')).toBeNull();
  });

  it('F8 moves focus to the viewport and Escape dismisses the focused toast', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    fireEvent.keyDown(document, { key: 'F8', code: 'F8' });
    const viewport = screen.getByRole('region', { name: /Notifications/ }).querySelector('ol');
    expect(viewport).toHaveFocus();
    await user.tab();
    expect(screen.getByText('Agent saved').closest('li')).toHaveFocus();
    await act(async () => {
      await user.keyboard('{Escape}');
    });
    expect(screen.queryByText('Agent saved')).toBeNull();
  });

  it('the icon is decorative', () => {
    render(
      <ToastProvider>
        <Toast open>
          <ToastIcon data-testid="icon" />
          <ToastTitle>Hi</ToastTitle>
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    expect(screen.getByTestId('icon')).toHaveAttribute('aria-hidden', 'true');
  });
});
