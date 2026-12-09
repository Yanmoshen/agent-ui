import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Switch } from './switch';

describe('Switch', () => {
  it('has the switch role and toggles aria-checked on click', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Switch aria-label="Web search" onCheckedChange={onChange} />);
    const sw = screen.getByRole('switch', { name: 'Web search' });
    expect(sw).toHaveAttribute('aria-checked', 'false');
    await user.click(sw);
    expect(sw).toHaveAttribute('aria-checked', 'true');
    expect(sw).toHaveAttribute('data-state', 'checked');
    expect(onChange).toHaveBeenLastCalledWith(true);
  });

  it('toggles with Space and Enter after tabbing to it', async () => {
    const user = userEvent.setup();
    render(<Switch aria-label="Memory" />);
    await user.tab();
    const sw = screen.getByRole('switch');
    expect(sw).toHaveFocus();
    await user.keyboard(' ');
    expect(sw).toBeChecked();
    await user.keyboard('{Enter}');
    expect(sw).not.toBeChecked();
  });

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup();
    render(<Switch aria-label="Off" disabled />);
    const sw = screen.getByRole('switch');
    await user.click(sw);
    expect(sw).not.toBeChecked();
    expect(sw).toBeDisabled();
  });

  it('forwards ref and className', () => {
    const ref = React.createRef<HTMLButtonElement>();
    render(<Switch ref={ref} aria-label="x" className="my-switch" />);
    expect(ref.current).toHaveClass('my-switch');
  });
});
