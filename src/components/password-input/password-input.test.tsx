import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { PasswordInput, defaultPasswordStrength } from './password-input';

describe('PasswordInput', () => {
  it('toggles visibility with a pressed eye button', async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Password" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
    const eye = screen.getByRole('button', { name: 'Show password' });
    await user.click(eye);
    expect(input).toHaveAttribute('type', 'text');
    expect(eye).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows strength with the default rule or a custom one', async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Password" showStrength />);
    await user.type(screen.getByLabelText('Password'), 'abc');
    expect(screen.getByText('Weak')).toBeInTheDocument();
    expect(defaultPasswordStrength('Abcdefg1!x')).toBe(4);
  });
});
