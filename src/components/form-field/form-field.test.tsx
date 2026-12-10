import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Input } from '../input/input';
import { NumberInput } from '../number-input/number-input';
import { FormField } from './form-field';

describe('FormField', () => {
  it('labels the control and points aria-describedby at the hint', () => {
    const { container } = render(
      <FormField label="Nickname" required hint="2 to 16 characters">
        <Input />
      </FormField>,
    );
    const input = screen.getByRole('textbox', { name: 'Nickname' });
    expect(input).toHaveAccessibleDescription('2 to 16 characters');
    expect(input).toHaveAttribute('aria-required', 'true');
    // the message line is always rendered, so its height is reserved
    expect(container.querySelector('.aui-ff-msg')).toBeInTheDocument();
  });

  it('an error replaces the hint on the same line and marks the control invalid', () => {
    const { container, rerender } = render(
      <FormField label="Copies" hint="Up to 20">
        <NumberInput />
      </FormField>,
    );
    const lines = () => container.querySelectorAll('.aui-ff-msg').length;
    expect(lines()).toBe(1);
    rerender(
      <FormField label="Copies" hint="Up to 20" error="Too many">
        <NumberInput />
      </FormField>,
    );
    const input = screen.getByRole('spinbutton', { name: 'Copies' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Too many');
    expect(lines()).toBe(1);
    expect(container.querySelector('[data-slot="form-field"]')).toHaveAttribute('data-invalid');
  });

  it('wires a plain element child too', () => {
    render(
      <FormField label="Site" error="Bad URL">
        <input />
      </FormField>,
    );
    const input = screen.getByRole('textbox', { name: 'Site' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Bad URL');
  });
});
