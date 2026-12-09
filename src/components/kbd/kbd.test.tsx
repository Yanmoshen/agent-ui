import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Kbd, KbdGroup } from './kbd';

describe('Kbd', () => {
  it('renders a keycap <kbd>', () => {
    render(<Kbd>Esc</Kbd>);
    const k = screen.getByText('Esc');
    expect(k.tagName).toBe('KBD');
    expect(k).toHaveClass('aui-kbd');
    expect(k).toHaveAttribute('data-variant', 'keycap');
  });

  it('listen presses the keycap while the key is held (aliases included)', () => {
    render(
      <>
        <Kbd listen="k">K</Kbd>
        <Kbd listen="esc">Esc</Kbd>
        <Kbd listen="↵">Enter</Kbd>
      </>,
    );
    const k = screen.getByText('K');
    const esc = screen.getByText('Esc');
    act(() => {
      fireEvent.keyDown(window, { key: 'K' });
    });
    expect(k).toHaveAttribute('data-pressed');
    expect(esc).not.toHaveAttribute('data-pressed');
    act(() => {
      fireEvent.keyUp(window, { key: 'K' });
      fireEvent.keyDown(window, { key: 'Escape' });
      fireEvent.keyDown(window, { key: 'Enter' });
    });
    expect(k).not.toHaveAttribute('data-pressed');
    expect(esc).toHaveAttribute('data-pressed');
    expect(screen.getByText('Enter')).toHaveAttribute('data-pressed');
    act(() => {
      fireEvent.blur(window);
    });
    expect(esc).not.toHaveAttribute('data-pressed');
  });

  it('KbdGroup joins keys with a separator', () => {
    const { container } = render(
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd variant="gold">K</Kbd>
      </KbdGroup>,
    );
    expect(container.firstElementChild).toHaveTextContent('Ctrl+K');
    expect(screen.getByText('K')).toHaveAttribute('data-variant', 'gold');
  });
});
