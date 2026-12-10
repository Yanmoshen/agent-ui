import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CountdownButton, InputGroup, InputGroupAddon, InputGroupInput } from './input-group';

afterEach(() => {
  vi.useRealTimers();
});

describe('InputGroup', () => {
  it('fuses addons and an input; the countdown button waits, then re-enables', async () => {
    vi.useFakeTimers();
    render(
      <InputGroup>
        <InputGroupAddon>https://</InputGroupAddon>
        <InputGroupInput aria-label="Phone" />
        <CountdownButton
          seconds={2}
          label="Get code"
          resendLabel="Again"
          countdownLabel={(s) => `${s}s`}
        />
      </InputGroup>,
    );
    expect(screen.getByRole('textbox', { name: 'Phone' })).toHaveAttribute('spellcheck', 'false');
    const btn = screen.getByRole('button', { name: 'Get code' });
    expect(btn).toHaveClass('aui-ig-btn');
    await act(async () => {
      fireEvent.click(btn);
    });
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent('2s');
    for (let i = 0; i < 2; i++) {
      await act(async () => {
        vi.advanceTimersByTime(1000);
      });
    }
    expect(btn).toBeEnabled();
    expect(btn).toHaveTextContent('Again');
  });
});
