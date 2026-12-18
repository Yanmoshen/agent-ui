import * as React from 'react';
import { useMotionGate } from '../../effects/use-motion-gate';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { Skeleton } from '../skeleton/skeleton';
import {
  formatStatisticNumber,
  resolveTrendTone,
  type StatisticTrend,
  type StatisticTrendConvention,
} from './statistic-format';

export type StatisticSize = 'sm' | 'md' | 'lg';
export type StatisticAlign = 'start' | 'center' | 'end';
export type StatisticSurface = 'none' | 'card';

export interface StatisticProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'title' | 'prefix'
> {
  /** Metric label shown above the value. */
  title?: React.ReactNode;
  /** Numeric or formatted KPI value. Numbers support `Intl` formatting and rAF count-up. */
  value: number | string;
  /** Leading symbol or icon before the value (e.g. `¥`). */
  prefix?: React.ReactNode;
  /** Trailing unit or symbol after the value (e.g. `万元`, `%`). */
  suffix?: React.ReactNode;
  /** Decimal precision shorthand applied to `Intl.NumberFormat`. */
  precision?: number;
  /** BCP 47 locale for `Intl.NumberFormat`. Defaults to `zh-CN`. */
  locale?: string;
  /** Full `Intl.NumberFormatOptions` override. */
  format?: Intl.NumberFormatOptions;
  /** Custom value formatter (receives current animated or final value). */
  formatter?: (value: number | string) => React.ReactNode;
  /** Optional trend direction indicator (`up` / `down` / `flat`). */
  trend?: StatisticTrend;
  /** Delta text next to the trend arrow (e.g. `+12.4%`). */
  trendValue?: React.ReactNode;
  /** Comparison caption next to the trend badge (e.g. `较上月`). */
  trendLabel?: React.ReactNode;
  /** Color convention for trends: `default` (green up / wine down), `cn-finance` (wine up / green down), or `gold`. */
  trendConvention?: StatisticTrendConvention;
  /** Animate count-up on enter and when `value` changes. Stops immediately at end and pauses off screen. Defaults to true. */
  animate?: boolean;
  /** Count-up duration in ms. Defaults to 720. */
  duration?: number;
  /** Change this key to replay the count-up from 0. */
  playKey?: number | string;
  /** Show skeleton placeholder state. Defaults to false. */
  loading?: boolean;
  /** Optional card surface (`none` or `card`). Defaults to `none`. */
  surface?: StatisticSurface;
  /** Metric display size. Defaults to `md`. */
  size?: StatisticSize;
  /** Text alignment. Defaults to `start`. */
  align?: StatisticAlign;
  /** Apply gold-foil gradient fill to the primary value. Defaults to false. */
  accent?: boolean;
  /** Card corner radius in px when `surface="card"`. Defaults to 8. */
  radius?: number;
  /** Optional footer block below the metric. */
  footer?: React.ReactNode;
}

const TrendIcon = ({ trend }: { trend: StatisticTrend }) => {
  if (trend === 'up') {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M8 12.5V3.5M4 7.5 8 3.5l4 4" />
      </svg>
    );
  }
  if (trend === 'down') {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M8 3.5v9M4 8.5l4 4 4-4" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 8h9" />
    </svg>
  );
};

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * KPI metric display with `Intl.NumberFormat` formatting, configurable muted wine/ink-green/gold
 * trends, skeleton loading state, and reduced-motion-safe rAF count-up that stops immediately at
 * completion and pauses off screen.
 */
export const Statistic = React.forwardRef<HTMLDivElement, StatisticProps>(
  (
    {
      title,
      value,
      prefix,
      suffix,
      precision,
      locale = 'zh-CN',
      format,
      formatter,
      trend,
      trendValue,
      trendLabel,
      trendConvention = 'default',
      animate = true,
      duration = 720,
      playKey,
      loading = false,
      surface = 'none',
      size = 'md',
      align = 'start',
      accent = false,
      radius = 8,
      footer,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const rootRef = React.useRef<HTMLDivElement>(null);
    const valueSpanRef = React.useRef<HTMLSpanElement>(null);
    const composedRef = useComposedRefs(ref, rootRef);

    const isNumeric = typeof value === 'number' && Number.isFinite(value);
    const gate = useMotionGate(rootRef, animate && isNumeric && !loading);

    const formattedFinal = React.useMemo(() => {
      if (formatter) return formatter(value);
      return formatStatisticNumber(value, { locale, precision, format });
    }, [value, locale, precision, format, formatter]);

    // When custom formatter returns non-string ReactNode, animate via state; for plain strings
    // update the text node imperatively inside rAF (0 React re-renders per frame).
    const isStringOutput = typeof formattedFinal === 'string';
    const [animatedCustom, setAnimatedCustom] = React.useState<React.ReactNode>(formattedFinal);

    const prevValueRef = React.useRef<number | null>(null);
    const prevPlayKeyRef = React.useRef<number | string | undefined>(playKey);
    const playedRef = React.useRef(false);

    React.useEffect(() => {
      if (!isNumeric || loading) return;
      const target = value as number;
      const playKeyChanged = prevPlayKeyRef.current !== playKey;
      prevPlayKeyRef.current = playKey;

      const writeDisplay = (n: number) => {
        if (formatter) {
          const out = formatter(n);
          if (typeof out === 'string' && valueSpanRef.current) {
            valueSpanRef.current.textContent = out;
          } else {
            setAnimatedCustom(out);
          }
        } else if (valueSpanRef.current) {
          valueSpanRef.current.textContent = formatStatisticNumber(n, {
            locale,
            precision,
            format,
          });
        }
      };

      // Instant render when animation is off, reduced motion is on, or duration <= 0
      if (!animate || gate.reduced || duration <= 0) {
        prevValueRef.current = target;
        playedRef.current = true;
        writeDisplay(target);
        return;
      }

      // Pause completely while off screen or tab hidden (0 rAF!)
      if (!gate.running) {
        return;
      }

      const from = playKeyChanged || !playedRef.current ? 0 : (prevValueRef.current ?? 0);
      playedRef.current = true;

      if (Math.abs(target - from) < 1e-9) {
        prevValueRef.current = target;
        writeDisplay(target);
        return;
      }

      let rafId = 0;
      let startTs: number | null = null;

      const step = (ts: number) => {
        if (startTs == null) startTs = ts;
        const progress = Math.min(1, (ts - startTs) / duration);
        const eased = easeOutCubic(progress);
        const current = from + (target - from) * eased;
        prevValueRef.current = current;
        writeDisplay(progress >= 1 ? target : current);
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          prevValueRef.current = target;
        }
      };

      writeDisplay(from);
      rafId = requestAnimationFrame(step);
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
      };
    }, [
      value,
      isNumeric,
      loading,
      animate,
      duration,
      playKey,
      gate.running,
      gate.reduced,
      locale,
      precision,
      format,
      formatter,
    ]);

    const trendTone = trend ? resolveTrendTone(trend, trendConvention) : undefined;

    return (
      <div
        ref={composedRef}
        data-slot="statistic"
        data-surface={surface}
        data-size={size}
        data-align={align}
        data-accent={accent ? '' : undefined}
        aria-busy={loading || undefined}
        className={cn('aui-dd aui-stat', className)}
        style={{ '--aui-stat-radius': `${radius}px`, ...style } as React.CSSProperties}
        {...props}
      >
        {title != null ? <div className="aui-stat-title">{title}</div> : null}
        {loading ? (
          <div className="flex flex-col gap-2 py-1" aria-hidden="true">
            <Skeleton
              width={size === 'lg' ? 148 : 112}
              height={size === 'lg' ? 36 : 28}
              radius={6}
            />
            {trend || trendLabel ? <Skeleton width={92} height={16} radius={5} delay={60} /> : null}
          </div>
        ) : (
          <>
            <div className="aui-stat-value-row">
              {prefix != null ? <span className="aui-stat-affix">{prefix}</span> : null}
              <span
                ref={valueSpanRef}
                className="aui-stat-value"
                aria-label={typeof formattedFinal === 'string' ? formattedFinal : undefined}
              >
                {isStringOutput ? formattedFinal : animatedCustom}
              </span>
              {suffix != null ? <span className="aui-stat-affix">{suffix}</span> : null}
            </div>
            {trend != null || trendValue != null || trendLabel != null ? (
              <div className="aui-stat-trend-row">
                {trend != null ? (
                  <span className="aui-stat-trend" data-tone={trendTone}>
                    <TrendIcon trend={trend} />
                    {trendValue != null ? <span>{trendValue}</span> : null}
                  </span>
                ) : trendValue != null ? (
                  <span className="aui-stat-trend" data-tone="neutral">
                    {trendValue}
                  </span>
                ) : null}
                {trendLabel != null ? (
                  <span className="aui-stat-trend-label">{trendLabel}</span>
                ) : null}
              </div>
            ) : null}
            {footer != null ? <div className="aui-stat-footer">{footer}</div> : null}
          </>
        )}
      </div>
    );
  },
);
Statistic.displayName = 'Statistic';
