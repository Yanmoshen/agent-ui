import * as React from 'react';
import { cn } from '../../lib/cn';

export type CircularProgressSize = 'xs' | 'sm' | 'md' | 'lg';

export interface CircularProgressProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'children'
> {
  /** 0–100. `null` or omitted: indeterminate (a spinning comet). */
  value?: number | null;
  /** xs 18px (inline), sm 30px, md 56px, lg 92px (default). md and lg show the number. */
  size?: CircularProgressSize;
  /** Hide the centre label on md and lg. */
  hideLabel?: boolean;
  /** Text for assistive tech instead of the percentage. */
  valueText?: string;
}

/**
 * A ring painted with a conic gradient that deepens clockwise, masked to the value, with a
 * rounded start cap and a glowing bead at the head. The centre number rolls with the value
 * (a CSS counter on the registered `--aui-cv` integer, so it counts as the ring moves). At 100
 * it swaps to a drawn check and the ring glows once.
 */
export const CircularProgress = React.forwardRef<HTMLDivElement, CircularProgressProps>(
  ({ value, size = 'lg', hideLabel = false, valueText, className, style, ...props }, ref) => {
    const indeterminate = value == null;
    const v = indeterminate ? 0 : Math.round(Math.min(100, Math.max(0, value)));
    const labelled = !indeterminate && !hideLabel && (size === 'md' || size === 'lg');
    return (
      <div
        ref={ref}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={indeterminate ? undefined : v}
        aria-valuetext={valueText}
        aria-busy={indeterminate || undefined}
        data-size={size}
        data-indeterminate={indeterminate ? '' : undefined}
        data-complete={!indeterminate && v >= 100 ? '' : undefined}
        className={cn('aui-cp', className)}
        style={{ '--aui-cv': v, ...style } as React.CSSProperties}
        {...props}
      >
        <span className="aui-cp-track" />
        <span className="aui-cp-arc" />
        {indeterminate ? null : (
          <>
            <span className="aui-cp-cap" />
            <span className="aui-cp-bead" />
          </>
        )}
        {labelled ? (
          <>
            <span className="aui-cp-num" aria-hidden="true">
              <small>%</small>
            </span>
            <span className="aui-cp-ok" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path pathLength={1} d="M5 12.5l4.5 4.5L19 7" />
              </svg>
            </span>
          </>
        ) : null}
      </div>
    );
  },
);
CircularProgress.displayName = 'CircularProgress';
