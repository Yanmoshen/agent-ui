import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackToTop } from './back-to-top';

function Demo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div style={{ position: 'relative' }}>
      <div ref={box} data-testid="box" style={{ height: 200, overflow: 'auto' }}>
        <div style={{ height: 2000 }} />
      </div>
      <BackToTop target={box} />
    </div>
  );
}

const scrollBox = (el: HTMLElement, top: number) => {
  el.scrollTop = top;
  fireEvent.scroll(el);
};

describe('BackToTop', () => {
  beforeEach(() => {
    // reduced motion: no flight, it jumps straight to the top
    vi.stubGlobal(
      'matchMedia',
      vi.fn((q: string) => ({
        matches: q.includes('reduce'),
        media: q,
        addEventListener() {},
        removeEventListener() {},
      })),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('hides below the threshold, shows above it, and a click scrolls the target to 0', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const box = screen.getByTestId('box');
    Object.defineProperty(box, 'scrollHeight', { configurable: true, value: 2000 });
    Object.defineProperty(box, 'clientHeight', { configurable: true, value: 200 });
    // hidden: aria-hidden and out of the tab order, so query by label
    const button = screen.getByLabelText('Back to top');
    expect(button).toHaveAttribute('data-state', 'hidden');
    act(() => scrollBox(box, 80));
    expect(button).toHaveAttribute('data-state', 'hidden');
    act(() => scrollBox(box, 600));
    expect(button).toHaveAttribute('data-state', 'visible');
    expect(screen.getByRole('button', { name: 'Back to top' })).toBe(button);
    await user.click(button);
    expect(box.scrollTop).toBe(0);
    act(() => {
      fireEvent.scroll(box);
    });
    expect(button).toHaveAttribute('data-state', 'hidden');
  });
});
