import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeToggle } from './theme-toggle';

const root = document.documentElement;
afterEach(() => {
  root.removeAttribute('data-theme');
  root.classList.remove('dark', 'light');
});

describe('ThemeToggle', () => {
  it('uncontrolled: toggles data-theme on <html> and reflects it as a switch', async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    const sw = screen.getByRole('switch', { name: 'Dark theme' });
    expect(sw).toHaveAttribute('aria-checked', 'false');
    await user.click(sw);
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(sw).toHaveAttribute('aria-checked', 'true');
    expect(sw).toHaveAttribute('data-state', 'dark');
    await user.click(sw);
    expect(root).toHaveAttribute('data-theme', 'light');
    expect(sw).toHaveAttribute('aria-checked', 'false');
  });

  it('follows outside changes and can use the `dark` class', async () => {
    const user = userEvent.setup();
    render(<ThemeToggle variant="icon" attribute="class" label="暗色主题" />);
    const b = screen.getByRole('button', { name: '暗色主题' });
    expect(b).toHaveAttribute('aria-pressed', 'false');
    await user.click(b);
    expect(root).toHaveClass('dark');
    expect(b).toHaveAttribute('aria-pressed', 'true');
  });

  it('controlled: reports the next theme and leaves the document alone', async () => {
    const user = userEvent.setup();
    const onThemeChange = vi.fn();
    render(<ThemeToggle theme="dark" onThemeChange={onThemeChange} />);
    await user.click(screen.getByRole('switch'));
    expect(onThemeChange).toHaveBeenCalledWith('light');
    expect(root).not.toHaveAttribute('data-theme');
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  });
});
