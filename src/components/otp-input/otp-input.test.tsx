import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { OTPInput } from './otp-input';

describe('OTPInput', () => {
  it('is a labelled group of labelled cells; paste fills them and fires onComplete', () => {
    const onComplete = vi.fn();
    render(<OTPInput aria-label="Code" onComplete={onComplete} groupSize={3} />);
    expect(screen.getByRole('group', { name: 'Code' })).toBeInTheDocument();
    const cells = screen.getAllByRole('textbox');
    expect(cells).toHaveLength(6);
    expect(cells[0]).toHaveAccessibleName('Digit 1 of 6');
    fireEvent.paste(cells[0]!, { clipboardData: { getData: () => '24 68-10' } });
    expect(cells.map((c) => (c as HTMLInputElement).value).join('')).toBe('246810');
    expect(onComplete).toHaveBeenCalledWith('246810');
  });

  it('auto-advances, skips non-digits, Backspace goes back', async () => {
    const user = userEvent.setup();
    render(<OTPInput length={4} />);
    const cells = screen.getAllByRole('textbox');
    await user.click(cells[0]!);
    await user.keyboard('1a2');
    expect(cells[2]).toHaveFocus();
    await user.keyboard('{Backspace}');
    expect(cells[1]).toHaveFocus();
    expect(cells[1]).toHaveValue('');
  });
});
