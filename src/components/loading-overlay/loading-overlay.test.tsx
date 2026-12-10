import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LoadingOverlay } from './loading-overlay';

describe('LoadingOverlay', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const overlay = () => document.querySelector('.aui-lo')!;

  it('waits for `delay` before showing, and marks the region busy at once', () => {
    const { rerender } = render(
      <LoadingOverlay loading={false} data-testid="region">
        <table />
      </LoadingOverlay>,
    );
    rerender(
      <LoadingOverlay loading data-testid="region">
        <table />
      </LoadingOverlay>,
    );
    expect(screen.getByTestId('region')).toHaveAttribute('aria-busy', 'true');
    act(() => vi.advanceTimersByTime(299));
    expect(overlay()).toHaveAttribute('data-state', 'hidden');
    act(() => vi.advanceTimersByTime(1));
    expect(overlay()).toHaveAttribute('data-state', 'visible');
  });

  it('a request faster than the delay never shows the overlay', () => {
    const { rerender } = render(<LoadingOverlay loading delay={300} />);
    act(() => vi.advanceTimersByTime(150));
    rerender(<LoadingOverlay loading={false} delay={300} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(overlay()).toHaveAttribute('data-state', 'hidden');
  });

  it('shows the elapsed time while visible', () => {
    render(<LoadingOverlay loading delay={0} showElapsed label="Syncing" />);
    act(() => vi.advanceTimersByTime(1200));
    expect(screen.getByRole('status')).toHaveTextContent('Syncing');
    expect(screen.getByRole('status')).toHaveTextContent('1.2 s');
  });
});
