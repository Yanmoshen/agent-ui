import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NumberInput } from './number-input';

describe('NumberInput', () => {
  it('is a spinbutton that steps with keys and buttons, and clamps at the limits', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(
      <NumberInput
        aria-label="Copies"
        defaultValue={3}
        min={1}
        max={5}
        onValueChange={onValueChange}
      />,
    );
    const input = screen.getByRole('spinbutton', { name: 'Copies' });
    expect(input).toHaveAttribute('aria-valuenow', '3');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input).toHaveValue('4');
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Increase' }), { button: 0 });
    fireEvent.pointerUp(screen.getByRole('button', { name: 'Increase' }));
    expect(input).toHaveValue('5');
    expect(screen.getByRole('button', { name: 'Increase' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input).toHaveValue('5');
    expect(container.querySelector('.aui-number')).toHaveAttribute('data-aui-shake');
    await user.clear(input);
    await user.type(input, '99{Enter}');
    expect(input).toHaveValue('5');
    await user.clear(input);
    await user.type(input, '0');
    fireEvent.blur(input);
    expect(input).toHaveValue('1');
    expect(onValueChange).toHaveBeenLastCalledWith(1);
  });

  it('keeps precision and uses format', () => {
    render(
      <NumberInput
        aria-label="Rate"
        defaultValue={0.5}
        step={0.1}
        format={(n) => `${n.toFixed(1)}x`}
        parse={(s) => parseFloat(s)}
      />,
    );
    const input = screen.getByRole('spinbutton');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input).toHaveValue('0.6x');
    expect(input).toHaveAttribute('aria-valuetext', '0.6x');
  });
});
