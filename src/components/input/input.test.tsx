import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Input } from './input';

describe('Input', () => {
  it('renders a textbox and accepts typing', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Input aria-label="Name" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Name' });
    await user.type(input, 'abc');
    expect(input).toHaveValue('abc');
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it('forwards ref and merges className onto the input', () => {
    const ref = React.createRef<HTMLInputElement>();
    render(<Input ref={ref} aria-label="x" className="w-40" />);
    expect(ref.current).toBe(screen.getByRole('textbox'));
    expect(ref.current).toHaveClass('w-40', 'shadow-field');
    expect(ref.current).not.toHaveClass('w-full');
  });

  it('renders start icon and shortcut hint, padding the text away from them', () => {
    const { container } = render(
      <Input aria-label="Search" startIcon={<svg data-testid="icon" />} shortcut="⌘K" />,
    );
    const input = screen.getByRole('textbox', { name: 'Search' });
    expect(input).toHaveClass('pl-8', 'pr-11');
    expect(screen.getByTestId('icon')).toBeInTheDocument();
    const kbd = container.querySelector('kbd');
    expect(kbd).toHaveTextContent('⌘K');
    // decorative adornments are hidden from assistive tech
    expect(kbd).toHaveAttribute('aria-hidden', 'true');
  });

  it('exposes invalid and disabled states', () => {
    render(
      <>
        <Input aria-label="bad" aria-invalid />
        <Input aria-label="off" disabled />
      </>,
    );
    expect(screen.getByRole('textbox', { name: 'bad' })).toBeInvalid();
    expect(screen.getByRole('textbox', { name: 'off' })).toBeDisabled();
  });

  it('can be focused with Tab', async () => {
    const user = userEvent.setup();
    render(<Input aria-label="Name" />);
    await user.tab();
    expect(screen.getByRole('textbox')).toHaveFocus();
  });
});
