import * as React from 'react';
import { cn } from '../../lib/cn';

export interface BadgeProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  count: number;
  /** Larger counts show as `${max}+`. Defaults to 99. */
  max?: number;
  /** Show the badge at 0. Hidden at 0 by default. */
  showZero?: boolean;
  /** danger (red), gold (foil), or soft (pale gold pill, the default for inline badges). */
  tone?: 'danger' | 'gold' | 'soft';
  /** Text for screen readers, e.g. "3 unread". Defaults to the shown number. */
  label?: string;
  /** The element to sit on (top-right corner). Without it the badge is inline. */
  children?: React.ReactElement;
}

/** The text a badge shows for a count. */
export function formatCount(count: number, max = 99): string {
  return count > max ? `${max}+` : String(count);
}

/**
 * A count badge. Wrap an element (an IconButton, an avatar) to pin it to the top-right
 * corner, or use it inline. When the count changes the digits roll in and the badge
 * bumps once.
 */
export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ count, max = 99, showZero = false, tone, label, children, className, ...props }, ref) => {
    const text = formatCount(count, max);
    const [initial] = React.useState(count);
    const changed = count !== initial;
    const hidden = count <= 0 && !showZero;
    const resolvedTone = tone ?? (children ? 'danger' : 'soft');

    const badge = hidden ? null : (
      <span
        // remount on every change so the roll and bump animations replay
        key={changed ? `n${count}` : 'initial'}
        ref={ref}
        data-slot="badge"
        data-tone={resolvedTone}
        data-bump={changed ? '' : undefined}
        className={cn('aui-badge', className)}
        {...props}
      >
        <span className="aui-badge-roll" aria-hidden="true">
          {text}
        </span>
        <span className="sr-only">{label ?? text}</span>
      </span>
    );

    if (!children) return badge;
    return (
      <span data-slot="badge-anchor" className="aui-badge-anchor">
        {children}
        {badge}
      </span>
    );
  },
);
Badge.displayName = 'Badge';
