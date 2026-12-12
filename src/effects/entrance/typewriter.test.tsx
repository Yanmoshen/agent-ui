import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Typewriter } from './typewriter';
import { typewriterSteps, type TypeTiming } from './typewriter-steps';

const timing: TypeTiming = {
  speed: 100,
  jitter: 0,
  startDelay: 50,
  pause: 500,
  deleteSpeed: 20,
  loop: false,
};

describe('typewriterSteps', () => {
  it('types one string and finishes', () => {
    expect([...typewriterSteps([2], timing)]).toEqual([
      { s: 0, n: 1, wait: 150, phase: 'type' },
      { s: 0, n: 2, wait: 100, phase: 'type' },
      { s: 0, n: 2, wait: 0, phase: 'done' },
    ]);
  });

  it('types, pauses, deletes and types the next', () => {
    expect([...typewriterSteps([2, 1], { ...timing, startDelay: 0 })]).toEqual([
      { s: 0, n: 1, wait: 100, phase: 'type' },
      { s: 0, n: 2, wait: 100, phase: 'type' },
      { s: 0, n: 2, wait: 500, phase: 'pause' },
      { s: 0, n: 1, wait: 20, phase: 'delete' },
      { s: 0, n: 0, wait: 20, phase: 'delete' },
      { s: 1, n: 1, wait: 100, phase: 'type' },
      { s: 1, n: 1, wait: 0, phase: 'done' },
    ]);
  });

  it('loops back to the first string', () => {
    const it = typewriterSteps([1, 1], { ...timing, loop: true });
    const seq = Array.from({ length: 8 }, () => it.next().value);
    expect(seq.map((x) => x && `${x.phase}:${x.s}/${x.n}`)).toEqual([
      'type:0/1',
      'pause:0/1',
      'delete:0/0',
      'type:1/1',
      'pause:1/1',
      'delete:1/0',
      'type:0/1',
      'pause:0/1',
    ]);
  });

  it('varies waits by the jitter, within bounds', () => {
    const steps = [
      ...typewriterSteps([3], { ...timing, startDelay: 0, jitter: 0.5, random: () => 0 }),
    ];
    expect(steps.slice(0, 3).map((s) => s.wait)).toEqual([50, 50, 50]);
  });

  it('yields nothing for empty text', () => {
    expect([...typewriterSteps([0, 0], timing)]).toEqual([]);
  });
});

describe('Typewriter', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const shown = (el: HTMLElement, k: number) =>
    el.querySelectorAll<HTMLElement>('.aui-fx-type-layer')[k]!.style.getPropertyValue('--fx-n');

  it('types and deletes on schedule, keeping every string laid out', () => {
    const onComplete = vi.fn();
    render(
      <Typewriter
        as="p"
        data-testid="tw"
        strings={['ab', '中']}
        loop={false}
        speed={100}
        jitter={0}
        pause={500}
        deleteSpeed={20}
        onComplete={onComplete}
      />,
    );
    const el = screen.getByTestId('tw');
    // all characters are in the DOM from the start, aria-hidden; the text is read once
    expect(el.querySelectorAll('.aui-fx-u')).toHaveLength(3);
    expect(el.querySelector('.aui-fx-split')).toHaveAttribute('aria-hidden', 'true');
    expect(el.querySelector('.aui-fx-sr')).toHaveTextContent('ab / 中');
    expect(shown(el, 0)).toBe('0');

    act(() => vi.advanceTimersByTime(100));
    expect(shown(el, 0)).toBe('1');
    expect(el).toHaveAttribute('data-busy');
    act(() => vi.advanceTimersByTime(100));
    expect(shown(el, 0)).toBe('2');
    expect(el).not.toHaveAttribute('data-busy'); // waiting: the caret blinks
    act(() => vi.advanceTimersByTime(500 + 20));
    expect(shown(el, 0)).toBe('1');
    act(() => vi.advanceTimersByTime(20));
    expect(shown(el, 0)).toBe('0');
    act(() => vi.advanceTimersByTime(100));
    expect(shown(el, 1)).toBe('1');
    expect(onComplete).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(el).toHaveAttribute('data-state', 'done');
  });

  it('waits for a manual trigger, then replays on playKey', () => {
    const { rerender } = render(
      <Typewriter data-testid="tw" trigger="manual" speed={50} jitter={0} playKey={0}>
        你好
      </Typewriter>,
    );
    const el = screen.getByTestId('tw');
    act(() => vi.advanceTimersByTime(500));
    expect(el).toHaveAttribute('data-state', 'idle');
    expect(shown(el, 0)).toBe('0');

    rerender(
      <Typewriter data-testid="tw" trigger="manual" speed={50} jitter={0} playKey={1}>
        你好
      </Typewriter>,
    );
    act(() => vi.advanceTimersByTime(100));
    expect(shown(el, 0)).toBe('2');
    act(() => vi.advanceTimersByTime(1));
    expect(el).toHaveAttribute('data-state', 'done');

    rerender(
      <Typewriter data-testid="tw" trigger="manual" speed={50} jitter={0} playKey={2}>
        你好
      </Typewriter>,
    );
    expect(shown(el, 0)).toBe('0');
    act(() => vi.advanceTimersByTime(50));
    expect(shown(el, 0)).toBe('1');
  });
});
