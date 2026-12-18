import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Countdown } from './countdown';
import {
  advanceCountdownDeadline,
  computeRemainingMs,
  formatCountdownSegments,
  splitCountdown,
} from './countdown-math';

describe('Countdown logic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-12T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('computes clamped remaining ms and splits DD:HH:MM:SS vs HH:MM:SS correctly', () => {
    expect(computeRemainingMs(5000, 8000)).toBe(0);
    expect(computeRemainingMs(10_500, 8000)).toBe(2500);

    const ms = (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000 + 678;
    const withDays = splitCountdown(ms, 'DD:HH:MM:SS');
    expect(withDays).toMatchObject({
      days: 2,
      hours: 3,
      minutes: 4,
      seconds: 5,
      milliseconds: 678,
      totalHours: 51,
      finished: false,
    });

    const hoursOnly = splitCountdown(ms, 'HH:MM:SS');
    expect(hoursOnly).toMatchObject({
      days: 0,
      hours: 51,
      minutes: 4,
      seconds: 5,
      finished: false,
    });

    const segs = formatCountdownSegments(withDays, 'DD:HH:MM:SS', true, 2);
    expect(segs.map((s) => `${s.key}:${s.value}`)).toEqual([
      'days:02',
      'hours:03',
      'minutes:04',
      'seconds:05',
      'milliseconds:67',
    ]);
    expect(advanceCountdownDeadline(4500, 1000)).toBe(5500);
  });

  it('ticks every second, preserves remaining time across pause/resume, and fires onFinish once', () => {
    const onFinish = vi.fn();
    const onTick = vi.fn();
    const { rerender } = render(
      <Countdown
        durationMs={3000}
        format="MM:SS"
        paused={false}
        onFinish={onFinish}
        onTick={onTick}
        finishedText="已结束"
      />,
    );

    const timer = screen.getByRole('timer');
    expect(timer).toHaveTextContent('00:03');

    // Advance 1s -> 00:02
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(timer).toHaveTextContent('00:02');
    expect(onFinish).not.toHaveBeenCalled();

    // Pause for 5s -> must stay frozen at 00:02
    rerender(
      <Countdown
        durationMs={3000}
        format="MM:SS"
        paused
        onFinish={onFinish}
        onTick={onTick}
        finishedText="已结束"
      />,
    );
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(timer).toHaveTextContent('00:02');
    expect(onFinish).not.toHaveBeenCalled();

    // Resume -> finishes after remaining 2s
    rerender(
      <Countdown
        durationMs={3000}
        format="MM:SS"
        paused={false}
        onFinish={onFinish}
        onTick={onTick}
        finishedText="已结束"
      />,
    );
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(timer).toHaveTextContent('已结束');
    expect(onFinish).toHaveBeenCalledTimes(1);

    // Extra time does not re-trigger onFinish
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
