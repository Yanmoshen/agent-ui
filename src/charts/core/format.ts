/*
 * Number and date formatting for the charts, Chinese locale by default. Abbreviation to
 * 万 / 亿 is optional: `abbreviate: 'auto'` switches at 1万 and 1亿, `'wan'` / `'yi'` force
 * one unit, `false` (the default) keeps plain digits with thousands separators.
 */

export type Abbreviate = false | 'auto' | 'wan' | 'yi';

export interface NumberFormatOptions {
  /** Digits after the point. Default: 0 for whole numbers, up to 2 otherwise. */
  digits?: number;
  /** At most this many digits after the point, trailing zeros dropped (used by ticks). */
  maxDigits?: number;
  /** 万 / 亿 abbreviation. Default false. */
  abbreviate?: Abbreviate;
  /** Text after the number (a unit such as 元 or %). */
  suffix?: string;
  /** Text before the number (such as ¥). */
  prefix?: string;
  /** Locale for digits and separators. Default `zh-CN`. */
  locale?: string;
  /** Always show the sign (+12). Default false. */
  signed?: boolean;
}

const WAN = 1e4;
const YI = 1e8;

const cache = new Map<string, Intl.NumberFormat>();
function nf(locale: string, min: number, max: number) {
  const key = `${locale}|${min}|${max}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, { minimumFractionDigits: min, maximumFractionDigits: max });
    cache.set(key, f);
  }
  return f;
}

/** Formats a number: `formatNumber(123456, { abbreviate: 'auto' })` → `12.35万`. */
export function formatNumber(value: number, options: NumberFormatOptions = {}): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '-∞';
  const {
    abbreviate = false,
    prefix = '',
    suffix = '',
    locale = 'zh-CN',
    signed = false,
  } = options;
  const abs = Math.abs(value);
  let unit = '';
  let n = value;
  if (abbreviate === 'yi' || (abbreviate === 'auto' && abs >= YI)) {
    n = value / YI;
    unit = '亿';
  } else if (abbreviate === 'wan' || (abbreviate === 'auto' && abs >= WAN)) {
    n = value / WAN;
    unit = '万';
  }
  const whole = Number.isInteger(n);
  const digits = options.digits;
  const f =
    digits !== undefined
      ? nf(locale, digits, digits)
      : options.maxDigits !== undefined
        ? nf(locale, 0, options.maxDigits)
        : whole
          ? nf(locale, 0, 0)
          : nf(locale, 0, Math.abs(n) >= 100 ? 1 : 2);
  const body = f.format(Math.abs(n));
  const sign = n < 0 ? '-' : signed && n > 0 ? '+' : '';
  return `${sign}${prefix}${body}${unit}${suffix}`;
}

/** Formats a ratio as a percentage: `formatPercent(0.1234)` → `12.3%`. */
export function formatPercent(ratio: number, digits = 1, locale = 'zh-CN'): string {
  if (ratio === null || ratio === undefined || Number.isNaN(ratio)) return '—';
  const v = ratio * 100;
  const whole = Math.abs(v - Math.round(v)) < 1e-9;
  return `${nf(locale, 0, whole ? 0 : digits).format(v)}%`;
}

/** A tick formatter: picks enough digits for the step between ticks. */
export function tickFormatter(
  ticks: number[],
  options: NumberFormatOptions = {},
): (v: number) => string {
  if (options.digits !== undefined) return (v) => formatNumber(v, options);
  const step = ticks.length > 1 ? Math.abs((ticks[1] ?? 0) - (ticks[0] ?? 0)) : 1;
  const max = Math.max(...ticks.map(Math.abs), 0);
  let scale = 1;
  if (options.abbreviate === 'yi' || (options.abbreviate === 'auto' && max >= YI)) scale = YI;
  else if (options.abbreviate === 'wan' || (options.abbreviate === 'auto' && max >= WAN))
    scale = WAN;
  const s = step / scale;
  const digits = s >= 1 || s === 0 ? 0 : Math.min(4, Math.ceil(-Math.log10(s) - 1e-9));
  return (v) => formatNumber(v, { ...options, maxDigits: digits });
}

export type DateGranularity = 'year' | 'quarter' | 'month' | 'day' | 'hour' | 'minute';

const pad = (n: number) => String(n).padStart(2, '0');

/** Formats a date in Chinese: year 2026年, quarter 2026 Q1, month 3月, day 3月5日, hour 14:00. */
export function formatDate(
  date: Date | number,
  granularity: DateGranularity = 'day',
  withYear = false,
): string {
  const d = typeof date === 'number' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '—';
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  switch (granularity) {
    case 'year':
      return `${y}年`;
    case 'quarter':
      return `${withYear ? `${y} ` : ''}Q${Math.floor((m - 1) / 3) + 1}`;
    case 'month':
      return withYear || m === 1 ? `${y}年${m}月` : `${m}月`;
    case 'day':
      return `${withYear ? `${y}年` : ''}${m}月${d.getDate()}日`;
    case 'hour':
      return `${pad(d.getHours())}:00`;
    case 'minute':
      return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}

/** Picks a date granularity for ticks that are `stepMs` apart. */
export function granularityFor(stepMs: number): DateGranularity {
  const day = 864e5;
  if (stepMs >= 360 * day) return 'year';
  if (stepMs >= 85 * day) return 'quarter';
  if (stepMs >= 28 * day) return 'month';
  if (stepMs >= day) return 'day';
  if (stepMs >= 36e5) return 'hour';
  return 'minute';
}
