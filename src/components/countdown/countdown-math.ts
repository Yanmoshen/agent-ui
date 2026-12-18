/**
 * Pure remaining-time, splitting, and formatting helpers for `Countdown`.
 */

export type CountdownFormat = 'DD:HH:MM:SS' | 'HH:MM:SS' | 'MM:SS' | 'SS' | (string & {});

export interface CountdownParts {
  /** Remaining duration in milliseconds (clamped >= 0). */
  totalMs: number;
  /** Whole days remaining (when `DD` is present in format; 0 otherwise). */
  days: number;
  /** Hours component (0–23 when `DD` is present; accumulated total hours when `DD` is absent). */
  hours: number;
  /** Minutes component (0–59 when `HH` is present; accumulated total minutes when `HH` is absent). */
  minutes: number;
  /** Seconds component (0–59 when `MM` is present; accumulated total seconds when `MM` is absent). */
  seconds: number;
  /** Milliseconds component (0–999). */
  milliseconds: number;
  /** Always the accumulated total whole hours regardless of format. */
  totalHours: number;
  /** True when `totalMs === 0`. */
  finished: boolean;
}

export type CountdownUnitKey = 'days' | 'hours' | 'minutes' | 'seconds' | 'milliseconds';

export interface CountdownSegment {
  key: CountdownUnitKey;
  value: string;
}

export function computeRemainingMs(targetMs: number, nowMs: number): number {
  if (!Number.isFinite(targetMs) || !Number.isFinite(nowMs)) return 0;
  return Math.max(0, targetMs - nowMs);
}

/**
 * Splits remaining milliseconds into structured calendar/clock components according to `format`.
 */
export function splitCountdown(
  remainingMs: number,
  format: CountdownFormat = 'HH:MM:SS',
): CountdownParts {
  const totalMs = Math.max(0, Math.floor(remainingMs));
  const hasD = format.includes('DD') || format.includes('D');
  const hasH = format.includes('HH') || format.includes('H');
  const hasM = format.includes('MM') || format.includes('M');

  const totalSeconds = Math.floor(totalMs / 1000);
  const totalHours = Math.floor(totalSeconds / 3600);
  const milliseconds = totalMs % 1000;

  let rem = totalSeconds;
  let days = 0;
  let hours = 0;
  let minutes = 0;

  if (hasD) {
    days = Math.floor(rem / 86400);
    rem -= days * 86400;
  }
  if (hasH) {
    hours = Math.floor(rem / 3600);
    rem -= hours * 3600;
  }
  if (hasM) {
    minutes = Math.floor(rem / 60);
    rem -= minutes * 60;
  }
  const seconds = rem;

  return {
    totalMs,
    days,
    hours,
    minutes,
    seconds,
    milliseconds,
    totalHours,
    finished: totalMs === 0,
  };
}

function pad(n: number, len = 2): string {
  return String(Math.max(0, Math.floor(n))).padStart(len, '0');
}

/**
 * Converts `CountdownParts` into ordered display segments matching `format` and optional ms.
 */
export function formatCountdownSegments(
  parts: CountdownParts,
  format: CountdownFormat = 'HH:MM:SS',
  showMilliseconds = false,
  msDigits: 1 | 2 | 3 = 2,
): CountdownSegment[] {
  const segments: CountdownSegment[] = [];
  if (format.includes('DD') || format.includes('D')) {
    segments.push({ key: 'days', value: pad(parts.days, format.includes('DD') ? 2 : 1) });
  }
  if (format.includes('HH') || format.includes('H')) {
    segments.push({ key: 'hours', value: pad(parts.hours, format.includes('HH') ? 2 : 1) });
  }
  if (format.includes('MM') || format.includes('M')) {
    segments.push({ key: 'minutes', value: pad(parts.minutes, format.includes('MM') ? 2 : 1) });
  }
  if (format.includes('SS') || format.includes('S') || segments.length === 0) {
    segments.push({ key: 'seconds', value: pad(parts.seconds, format.includes('SS') ? 2 : 1) });
  }
  if (showMilliseconds) {
    const divisor = msDigits === 1 ? 100 : msDigits === 2 ? 10 : 1;
    segments.push({
      key: 'milliseconds',
      value: pad(Math.floor(parts.milliseconds / divisor), msDigits),
    });
  }
  return segments;
}

/**
 * Computes the next remaining ms when resuming from a paused state or ticking live.
 */
export function advanceCountdownDeadline(remainingMs: number, nowMs: number): number {
  return nowMs + Math.max(0, remainingMs);
}
