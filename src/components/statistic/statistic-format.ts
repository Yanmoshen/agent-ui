export type StatisticTrend = 'up' | 'down' | 'flat';
export type StatisticTrendConvention = 'default' | 'cn-finance' | 'gold';
export type StatisticTrendTone = 'green' | 'wine' | 'gold' | 'neutral';

export interface StatisticFormatOptions {
  locale?: string;
  precision?: number;
  format?: Intl.NumberFormatOptions;
}

const formatCache = new Map<string, Intl.NumberFormat>();

function getFormatter(locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let nf = formatCache.get(key);
  if (!nf) {
    nf = new Intl.NumberFormat(locale, options);
    if (formatCache.size > 64) formatCache.clear();
    formatCache.set(key, nf);
  }
  return nf;
}

/**
 * Formats a numeric (or string) KPI value with `Intl.NumberFormat` and optional `precision`.
 */
export function formatStatisticNumber(
  value: number | string,
  options: StatisticFormatOptions = {},
): string {
  if (typeof value === 'string') return value;
  if (!Number.isFinite(value)) return '—';
  const { locale = 'zh-CN', precision, format } = options;
  const intlOpts: Intl.NumberFormatOptions = { ...format };
  if (precision != null) {
    const digits = Math.max(0, Math.min(20, Math.floor(precision)));
    intlOpts.minimumFractionDigits = digits;
    intlOpts.maximumFractionDigits = digits;
  }
  return getFormatter(locale, intlOpts).format(value);
}

/**
 * Resolves the semantic color tone for a trend direction under the chosen convention:
 * - `default`: up = ink-green, down = muted wine, flat = neutral
 * - `cn-finance`: up = muted wine (红涨), down = ink-green (绿跌), flat = neutral
 * - `gold`: up = gold foil ink, down = muted wine, flat = neutral
 */
export function resolveTrendTone(
  trend: StatisticTrend,
  convention: StatisticTrendConvention = 'default',
): StatisticTrendTone {
  if (trend === 'flat') return 'neutral';
  if (convention === 'cn-finance') {
    return trend === 'up' ? 'wine' : 'green';
  }
  if (convention === 'gold') {
    return trend === 'up' ? 'gold' : 'wine';
  }
  return trend === 'up' ? 'green' : 'wine';
}
