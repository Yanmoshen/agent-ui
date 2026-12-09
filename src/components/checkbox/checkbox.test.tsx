import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from './checkbox';

describe('Checkbox', () => {
  it('has the checkbox role and toggles on click', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox aria-label="Read docs" onCheckedChange={onChange} />);
    const box = screen.getByRole('checkbox', { name: 'Read docs' });
    expect(box).not.toBeChecked();
    await user.click(box);
    expect(box).toBeChecked();
    expect(onChange).toHaveBeenLastCalledWith(true);
  });

  it('toggles with Space and is labelled by a wrapping <label>', async () => {
    const user = userEvent.setup();
    render(
      <label>
        <Checkbox /> Send mail
      </label>,
    );
    const box = screen.getByRole('checkbox', { name: 'Send mail' });
    await user.tab();
    expect(box).toHaveFocus();
    await user.keyboard(' ');
    expect(box).toBeChecked();
    await user.click(screen.getByText('Send mail'));
    expect(box).not.toBeChecked();
  });

  it('reports the indeterminate state as aria-checked="mixed"', () => {
    render(<Checkbox aria-label="All" checked="indeterminate" />);
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'mixed');
  });

  it('keeps the tick mounted so it can be drawn in', () => {
    const { container, rerender } = render(<Checkbox aria-label="t" checked={false} />);
    expect(container.querySelector('svg path')).toBeInTheDocument();
    rerender(<Checkbox aria-label="t" checked />);
    expect(screen.getByRole('checkbox')).toHaveAttribute('data-state', 'checked');
  });

  it('does not toggle when disabled; forwards ref', async () => {
    const user = userEvent.setup();
    const ref = React.createRef<HTMLButtonElement>();
    render(<Checkbox ref={ref} aria-label="off" disabled />);
    await user.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });
});
