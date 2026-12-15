/*
 * Calendar layout: which column and row each day takes, in weeks that start on Monday by
 * default. `year` runs weeks left to right with weekdays down (GitHub's graph); `month` runs
 * weekdays left to right with weeks down (a wall calendar). Days are counted by calendar
 * date in local time, so daylight saving never drops or repeats one.
 */

export interface CalendarDay {
  /** 20260305 for 2026-03-05. */
  key: number;
  date: Date;
  col: number;
  row: number;
}

export interface CalendarMonth {
  /** 0–11, and its year. */
  month: number;
  year: number;
  /** Cell of the first day shown of this month. */
  col: number;
  row: number;
}

export interface CalendarLayout {
  days: CalendarDay[];
  months: CalendarMonth[];
  cols: number;
  rows: number;
}

/** A local date from a Date, a timestamp or `YYYY-MM-DD` (read as a local date, not UTC). */
export function toDay(v: unknown): Date | null {
  if (v instanceof Date || typeof v === 'number') {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  if (typeof v !== 'string') return null;
  const m = /^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?/.exec(v.trim());
  if (!m) return null;
  const month = Number(m[2]) - 1;
  const day = Number(m[3] ?? 1);
  const d = new Date(Number(m[1]), month, day);
  return d.getMonth() === month && d.getDate() === day ? d : null;
}

export const dayKey = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

/** Place of a date in its week: 0 for the first day (`weekStart` 1 = Monday, 0 = Sunday). */
export const weekdayIndex = (d: Date, weekStart = 1) => (d.getDay() - weekStart + 7) % 7;

/** Lays out every day from `start` to `end` (inclusive). */
export function calendarLayout(
  start: Date,
  end: Date,
  { view = 'year', weekStart = 1 }: { view?: 'year' | 'month'; weekStart?: number } = {},
): CalendarLayout {
  const days: CalendarDay[] = [];
  const months: CalendarMonth[] = [];
  const lastKey = dayKey(end);
  const lead = weekdayIndex(start, weekStart);
  let weeks = 0;
  for (let i = 0; ; i++) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = dayKey(date);
    if (!(key <= lastKey)) break;
    const week = Math.floor((lead + i) / 7);
    const wd = (lead + i) % 7;
    const col = view === 'year' ? week : wd;
    const row = view === 'year' ? wd : week;
    weeks = week + 1;
    days.push({ key, date, col, row });
    if (i === 0 || date.getDate() === 1)
      months.push({ month: date.getMonth(), year: date.getFullYear(), col, row });
  }
  return {
    days,
    months,
    cols: view === 'year' ? weeks : 7,
    rows: view === 'year' ? 7 : weeks,
  };
}

/**
 * Month labels of the year view: each at its first column, dropping one that would touch the
 * next (a range that starts in a month's last days).
 */
export function monthLabels(months: readonly CalendarMonth[], minGap = 3): CalendarMonth[] {
  return months.filter((m, i) => {
    const next = months[i + 1];
    return !next || next.col - m.col >= minGap;
  });
}
