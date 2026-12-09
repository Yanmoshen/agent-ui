import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CopyButton } from './copy-button';

const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
const setClipboard = (value: unknown) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value });

describe('CopyButton', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else delete (navigator as { clipboard?: unknown }).clipboard;
  });

  it('copies, shows the copied state, then resets after the timeout', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const onCopy = vi.fn();
    render(<CopyButton value="pnpm add agent-ui" onCopy={onCopy} timeout={1600} />);
    const button = screen.getByRole('button', { name: 'Copy' });

    await act(async () => {
      fireEvent.click(button);
    });
    expect(writeText).toHaveBeenCalledWith('pnpm add agent-ui');
    expect(onCopy).toHaveBeenCalledWith('pnpm add agent-ui');
    expect(button).toHaveAttribute('data-copied');
    expect(button).toHaveAccessibleName('Copied');
    expect(screen.getByRole('status')).toHaveTextContent('Copied');

    act(() => vi.advanceTimersByTime(1599));
    expect(button).toHaveAttribute('data-copied');
    act(() => vi.advanceTimersByTime(1));
    expect(button).not.toHaveAttribute('data-copied');
    expect(button).toHaveAccessibleName('Copy');
  });

  it('icon-only mode is named by its labels', async () => {
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    render(<CopyButton value="x" iconOnly label="复制链接" copiedLabel="已复制" />);
    const button = screen.getByRole('button', { name: '复制链接' });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(button).toHaveAccessibleName('已复制');
  });

  it('without any clipboard it stays put and reports the error instead of throwing', async () => {
    setClipboard(undefined);
    const onCopyError = vi.fn();
    render(<CopyButton value="x" onCopyError={onCopyError} />);
    const button = screen.getByRole('button', { name: 'Copy' });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(onCopyError).toHaveBeenCalledTimes(1);
    expect(button).not.toHaveAttribute('data-copied');
  });
});
