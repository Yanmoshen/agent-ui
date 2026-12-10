import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScrollArea } from './scroll-area';

describe('ScrollArea', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const setup = (props: React.ComponentProps<typeof ScrollArea> = {}) => {
    const r = render(
      <ScrollArea data-testid="sa" viewportProps={{ 'aria-label': 'List' }} {...props}>
        <div style={{ height: 1000 }}>content</div>
      </ScrollArea>,
    );
    const root = r.getByTestId('sa');
    const viewport = r.getByLabelText('List');
    return { root, viewport };
  };

  it('shows the bars while scrolling and hides them `scrollHideDelay` (400ms) after it stops', () => {
    const { root, viewport } = setup({ type: 'scroll' });
    expect(root).toHaveAttribute('data-type', 'scroll');
    expect(root).not.toHaveAttribute('data-scrolling');
    fireEvent.scroll(viewport);
    expect(root).toHaveAttribute('data-scrolling');
    act(() => vi.advanceTimersByTime(300));
    fireEvent.scroll(viewport); // still scrolling: the timer restarts
    act(() => vi.advanceTimersByTime(399));
    expect(root).toHaveAttribute('data-scrolling');
    act(() => vi.advanceTimersByTime(1));
    expect(root).not.toHaveAttribute('data-scrolling');
  });

  it('honours a custom delay', () => {
    const { root, viewport } = setup({ scrollHideDelay: 1000 });
    fireEvent.scroll(viewport);
    act(() => vi.advanceTimersByTime(999));
    expect(root).toHaveAttribute('data-scrolling');
    act(() => vi.advanceTimersByTime(1));
    expect(root).not.toHaveAttribute('data-scrolling');
  });

  it('type "hover": shown while the pointer is in, hidden the delay after it leaves', () => {
    const { root } = setup({ type: 'hover' });
    fireEvent.pointerEnter(root);
    expect(root).toHaveAttribute('data-hovering');
    fireEvent.pointerLeave(root);
    act(() => vi.advanceTimersByTime(399));
    expect(root).toHaveAttribute('data-hovering');
    act(() => vi.advanceTimersByTime(1));
    expect(root).not.toHaveAttribute('data-hovering');
  });

  it('the viewport is focusable for native keyboard scrolling', () => {
    const { viewport } = setup();
    expect(viewport).toHaveAttribute('tabindex', '0');
  });
});
