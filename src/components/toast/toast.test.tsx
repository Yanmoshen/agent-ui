import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { MAX_PARTICLES, peekDustField } from './dust-field';
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastIcon,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  isDarkTheme,
} from './toast';

function Harness({ onAction = () => {} }: { onAction?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <ToastProvider duration={Infinity}>
      <button type="button" onClick={() => setOpen(true)}>
        Save
      </button>
      <Toast open={open} onOpenChange={setOpen}>
        <ToastIcon />
        <ToastTitle>Agent saved</ToastTitle>
        <ToastDescription>All changes stored.</ToastDescription>
        <ToastAction altText="Undo the save" onClick={onAction}>
          Undo
        </ToastAction>
        <ToastClose aria-label="Dismiss" />
      </Toast>
      <ToastViewport label="Notifications ({hotkey})" />
    </ToastProvider>
  );
}

describe('Toast', () => {
  it('opens into a labelled notifications region and is announced to screen readers', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.queryByText('Agent saved', { selector: 'div' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('region', { name: /Notifications/ })).toBeInTheDocument();
    const toast = screen.getByRole('listitem');
    expect(toast).toHaveAttribute('tabindex', '0');
    expect(toast).toHaveTextContent('Agent saved');
    expect(toast).toHaveTextContent('All changes stored.');
    // Radix mirrors the toast text into a visually hidden live region for about a second.
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'assertive');
    await waitFor(() => expect(status).toHaveTextContent('Agent saved'), { timeout: 900 });
  });

  it('runs the action and closes', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<Harness onAction={onAction} />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Agent saved')).toBeNull();
  });

  it('the close button has an accessible name and dismisses the toast', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText('Agent saved')).toBeNull();
  });

  it('F8 moves focus to the viewport and Escape dismisses the focused toast', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    fireEvent.keyDown(document, { key: 'F8', code: 'F8' });
    const viewport = screen.getByRole('region', { name: /Notifications/ }).querySelector('ol');
    expect(viewport).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('listitem')).toHaveFocus();
    await act(async () => {
      await user.keyboard('{Escape}');
    });
    expect(screen.queryByText('Agent saved')).toBeNull();
  });

  it('the icon is decorative', () => {
    render(
      <ToastProvider>
        <Toast open>
          <ToastIcon data-testid="icon" />
          <ToastTitle>Hi</ToastTitle>
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    expect(screen.getByTestId('icon')).toHaveAttribute('aria-hidden', 'true');
  });
});

/* ------------------------------------------------------------------ */
/* gold-dust writing                                                    */
/* ------------------------------------------------------------------ */

// jsdom has no 2D canvas; a stub keeps the particle loop quiet.
const ctxStub = new Proxy({}, { get: () => () => {} }) as unknown as CanvasRenderingContext2D;
HTMLCanvasElement.prototype.getContext = (() => ctxStub) as never;

const variants = ['default', 'success', 'error', 'warning', 'info'] as const;

function Shown({
  variant,
  duration = Infinity,
  onClose,
}: {
  variant?: (typeof variants)[number];
  duration?: number;
  onClose?: () => void;
}) {
  return (
    <ToastProvider duration={duration}>
      <Toast defaultOpen variant={variant} onOpenChange={(o) => !o && onClose?.()}>
        <ToastIcon />
        <div>
          <ToastTitle>Sync finished</ToastTitle>
          <ToastDescription>32 new documents.</ToastDescription>
        </div>
        <ToastClose aria-label="Dismiss" />
      </Toast>
      <ToastViewport label="Notifications ({hotkey})" />
    </ToastProvider>
  );
}

const fireAnimationEnd = (el: Element, animationName: string) => {
  const e = new Event('animationend', { bubbles: true });
  Object.assign(e, { animationName });
  el.dispatchEvent(e);
};
const nextFrames = (ms: number) => new Promise((r) => setTimeout(r, ms));

function mockReducedMotion(reduce: boolean) {
  const original = window.matchMedia;
  window.matchMedia = ((q: string) => ({
    matches: reduce && q.includes('reduce'),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  return () => {
    window.matchMedia = original;
  };
}

describe('Toast · gold-dust writing', () => {
  it.each(variants)('%s exposes its real text right away', async (variant) => {
    render(<Shown variant={variant} />);
    const toast = screen.getByRole('listitem');
    expect(toast).toHaveAttribute('data-variant', variant);
    expect(toast).toHaveAttribute('data-writing');
    // the real text is in place from the first frame; the mask is visual only
    const real = toast.querySelectorAll('.aui-toast-w');
    expect(Array.from(real, (n) => n.textContent)).toEqual(['Sync finished', '32 new documents.']);
    // and it is announced once, without the gold copy
    const status = screen.getByRole('status');
    await waitFor(() => expect(status).toHaveTextContent('Sync finished'), { timeout: 900 });
    expect(status.textContent?.match(/Sync finished/g)).toHaveLength(1);
  });

  it('keeps the gold copy, the icon and the dust canvas away from assistive tech', () => {
    render(<Shown variant="success" />);
    const toast = screen.getByRole('listitem');
    const gold = toast.querySelectorAll('.aui-toast-g');
    expect(gold).toHaveLength(2);
    gold.forEach((g) => expect(g).toHaveAttribute('aria-hidden', 'true'));
    expect(toast.querySelector('[data-slot="toast-icon"]')).toHaveAttribute('aria-hidden', 'true');
    const canvas = document.querySelector('canvas[data-aui-toast-dust]') as HTMLCanvasElement;
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(canvas.style.pointerEvents).toBe('none');
    expect(document.querySelectorAll('canvas[data-aui-toast-dust]')).toHaveLength(1);
  });

  it('the icon gradient id is unique per toast', () => {
    render(
      <ToastProvider duration={Infinity}>
        <Toast defaultOpen>
          <ToastIcon />
          <ToastTitle>a</ToastTitle>
        </Toast>
        <Toast defaultOpen variant="success">
          <ToastIcon />
          <ToastTitle>b</ToastTitle>
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    const ids = Array.from(document.querySelectorAll('linearGradient'), (g) => g.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  describe('exit', () => {
    let style: HTMLStyleElement;
    beforeAll(() => {
      // Give the closed state its dissolve animation, as the library CSS does.
      style = document.createElement('style');
      style.textContent = ".aui-toast[data-state='closed'] { animation-name: aui-toast-dissolve; }";
      document.head.appendChild(style);
    });
    afterAll(() => style.remove());

    it('the close button starts the quick dissolve and removes the toast when it ends', async () => {
      const user = userEvent.setup();
      render(<Shown variant="info" />);
      await user.click(screen.getByRole('button', { name: 'Dismiss' }));
      const toast = screen.getByRole('listitem');
      expect(toast).toHaveAttribute('data-state', 'closed');
      expect(toast).toHaveAttribute('data-exit', 'fast');
      act(() => fireAnimationEnd(toast, 'aui-toast-dissolve'));
      expect(screen.queryByRole('listitem')).toBeNull();
    });

    it('the timer runs the full dissolve, then removes the toast', async () => {
      const onClose = vi.fn();
      render(<Shown variant="warning" duration={60} onClose={onClose} />);
      const toast = screen.getByRole('listitem');
      await waitFor(() => expect(toast).toHaveAttribute('data-state', 'closed'));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(toast).not.toHaveAttribute('data-exit');
      act(() => fireAnimationEnd(toast, 'aui-toast-dissolve'));
      expect(screen.queryByRole('listitem')).toBeNull();
    });
  });

  it('spawns dust while writing', async () => {
    render(<Shown variant="success" />);
    await nextFrames(400);
    const field = peekDustField(document)!;
    expect(field.count).toBeGreaterThan(0);
    expect(field.running).toBe(true);
  });

  it('reduced motion: no writing, no particles, the text and icon are just there', async () => {
    const restore = mockReducedMotion(true);
    try {
      render(<Shown variant="error" />);
      const toast = screen.getByRole('listitem');
      expect(toast).toHaveAttribute('data-motion', 'reduce');
      expect(toast).not.toHaveAttribute('data-writing');
      await nextFrames(250);
      const field = peekDustField(document)!;
      expect(field.count).toBe(0);
      expect(field.running).toBe(false);
      expect(toast).not.toHaveAttribute('data-flourish');
    } finally {
      restore();
    }
  });

  it('unmounting stops the animation loop and removes the canvas', async () => {
    const { unmount } = render(<Shown variant="warning" />);
    await nextFrames(200);
    const field = peekDustField(document)!;
    expect(field.running).toBe(true);
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    unmount();
    expect(field.running).toBe(false);
    expect(peekDustField(document)).toBeUndefined();
    expect(document.querySelector('canvas[data-aui-toast-dust]')).toBeNull();
    const calls = raf.mock.calls.length;
    await nextFrames(120);
    expect(raf.mock.calls.length).toBe(calls);
    raf.mockRestore();
  });
});

it('runs a single animation loop however many toasts spawn dust', async () => {
  const raf = vi.spyOn(window, 'requestAnimationFrame');
  render(
    <ToastProvider duration={Infinity}>
      {(['success', 'warning', 'info'] as const).map((v) => (
        <Toast key={v} defaultOpen variant={v}>
          <ToastIcon />
          <ToastTitle>{v}</ToastTitle>
        </Toast>
      ))}
      <ToastViewport />
    </ToastProvider>,
  );
  await nextFrames(300);
  const before = raf.mock.calls.length;
  await nextFrames(300);
  // jsdom ticks rAF at ~60Hz: one loop means roughly 18 frames in 300ms, not hundreds
  expect(raf.mock.calls.length - before).toBeLessThan(30);
  raf.mockRestore();
});

describe('Toast · performance guards', () => {
  it('goes fully idle once writing and dust are done: no loop, no mask', async () => {
    render(<Shown variant="warning" />);
    const toast = screen.getByRole('listitem');
    expect(toast).toHaveAttribute('data-writing');
    await nextFrames(2700);
    const field = peekDustField(document)!;
    expect(field.running).toBe(false);
    expect(field.count).toBe(0);
    expect(toast).not.toHaveAttribute('data-writing');
  }, 6000);

  it('caps particles', () => {
    render(<Shown />);
    const field = peekDustField(document)!;
    for (let i = 0; i < 2000; i++) field.spawn(0, 0, { c: '#fff' }, false);
    expect(field.count).toBe(MAX_PARTICLES);
  });

  it('reads the nearest theme scope, so a light panel inside a dark page is light', () => {
    const { container } = render(
      <div className="dark">
        <div data-testid="d" />
        <div className="light">
          <div data-testid="l" />
          <div data-theme="dark">
            <div data-testid="dd" />
          </div>
        </div>
      </div>,
    );
    expect(isDarkTheme(screen.getByTestId('d'))).toBe(true);
    expect(isDarkTheme(screen.getByTestId('l'))).toBe(false);
    expect(isDarkTheme(screen.getByTestId('dd'))).toBe(true);
    expect(isDarkTheme(container)).toBe(false);
  });
});
