import * as React from 'react';
import { cn } from '../../lib/cn';

export interface ProgressProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Current value from 0 to `max`. `null` or omitted: indeterminate (a sliding gold segment). */
  value?: number | null;
  /** Defaults to 100. With `steps`, defaults to the number of steps. */
  max?: number;
  /** sm 4px, md 8px (default), lg 12px. */
  size?: 'sm' | 'md' | 'lg';
  /** A light sheen flows through the filled part (e.g. while an upload runs). */
  active?: boolean;
  /**
   * Split the bar into this many segments; `value` is the number of finished steps. Each
   * segment shows its own slice of the one full gradient.
   */
  steps?: number;
  /** Text for assistive tech instead of the number, e.g. "Step 2 of 5: address". */
  valueText?: string;
}

/**
 * A progress bar whose gold deepens from left to right. The whole gradient is painted and
 * clipped to the value, so every spot keeps its shade while the value grows. The value
 * animates through the registered `--aui-v` property; reaching the end glows once.
 */
export const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  (
    {
      value,
      max: maxProp,
      size = 'md',
      active = false,
      steps,
      valueText,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const indeterminate = value == null;
    const max = maxProp ?? steps ?? 100;
    const v = indeterminate ? 0 : Math.min(max, Math.max(0, value));
    const pct = max > 0 ? (v / max) * 100 : 0;
    const aria = {
      role: 'progressbar' as const,
      'aria-valuemin': 0,
      'aria-valuemax': max,
      'aria-valuenow': indeterminate ? undefined : v,
      'aria-valuetext': valueText,
      'aria-busy': indeterminate || undefined,
    };

    if (steps != null && steps > 0) {
      return (
        <div
          ref={ref}
          {...aria}
          data-size={size}
          className={cn('aui-progress-steps', className)}
          style={{ '--aui-n': steps, ...style } as React.CSSProperties}
          {...props}
        >
          {Array.from({ length: steps }, (_, i) => (
            <span
              key={i}
              className="aui-progress-step"
              data-done={i < v ? '' : undefined}
              style={
                { '--aui-bp': `${steps > 1 ? (i / (steps - 1)) * 100 : 0}%` } as React.CSSProperties
              }
            />
          ))}
        </div>
      );
    }

    return (
      <div
        ref={ref}
        {...aria}
        data-size={size}
        data-indeterminate={indeterminate ? '' : undefined}
        data-active={active && !indeterminate ? '' : undefined}
        data-complete={!indeterminate && pct >= 100 ? '' : undefined}
        className={cn('aui-progress', className)}
        style={{ '--aui-v': pct, ...style } as React.CSSProperties}
        {...props}
      >
        {indeterminate ? (
          <span className="aui-progress-seg" />
        ) : (
          <span className="aui-progress-fill" />
        )}
      </div>
    );
  },
);
Progress.displayName = 'Progress';

export interface TopLoadingBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** True while the page is loading: the bar trickles forward. False: it completes and fades. */
  loading: boolean;
  /** `fixed` (default) pins it to the viewport top; `absolute` to the nearest positioned box. */
  position?: 'fixed' | 'absolute';
  /** Accessible name. Defaults to "Loading". */
  label?: string;
}

type Phase = 'idle' | 'loading' | 'done' | 'fade';
const TRICKLE = [30, 55, 70, 80, 86, 90];
const TRICKLE_AT = [16, 280, 540, 800, 1600, 2600];

/**
 * A thin gold line along the top of the page for route changes. While `loading` it trickles
 * to 90% on a short fixed schedule (timers, no animation loop); when loading ends it runs to
 * 100%, then fades out.
 */
export const TopLoadingBar = React.forwardRef<HTMLDivElement, TopLoadingBarProps>(
  ({ loading, position = 'fixed', label = 'Loading', className, style, ...props }, ref) => {
    const [phase, setPhase] = React.useState<Phase>('idle');
    const [v, setV] = React.useState(0);
    const wasLoading = React.useRef(false);

    React.useEffect(() => {
      const timers: ReturnType<typeof setTimeout>[] = [];
      const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
      if (loading) {
        wasLoading.current = true;
        TRICKLE.forEach((x, i) =>
          at(TRICKLE_AT[i]!, () => {
            setPhase('loading');
            setV(x);
          }),
        );
      } else if (wasLoading.current) {
        wasLoading.current = false;
        at(0, () => {
          setPhase('done');
          setV(100);
        });
        at(420, () => setPhase('fade'));
        at(740, () => {
          setPhase('idle');
          setV(0);
        });
      }
      return () => timers.forEach(clearTimeout);
    }, [loading]);

    return (
      <div
        ref={ref}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(v)}
        aria-hidden={phase === 'idle' || undefined}
        data-state={phase}
        data-position={position}
        className={cn('aui-toploader', className)}
        style={{ '--aui-v': v, ...style } as React.CSSProperties}
        {...props}
      />
    );
  },
);
TopLoadingBar.displayName = 'TopLoadingBar';
