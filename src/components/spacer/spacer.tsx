import * as React from 'react';
import { cn } from '../../lib/cn';

/** The spacing scale, in px. */
export const spacingScale = [4, 8, 12, 16, 24, 32] as const;
export type SpacingStep = (typeof spacingScale)[number];

export interface SpacerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** A step on the spacing scale: 4, 8, 12, 16, 24 or 32 px. Defaults to 16. */
  size?: SpacingStep;
  /** `y` (default) adds height, `x` adds width (for flex rows). */
  axis?: 'x' | 'y';
}

/** Empty space from the spacing scale. Hidden from assistive tech. */
export const Spacer = React.forwardRef<HTMLDivElement, SpacerProps>(
  ({ className, size = 16, axis = 'y', style, ...props }, ref) => (
    <div
      ref={ref}
      aria-hidden="true"
      data-size={size}
      data-axis={axis}
      className={cn('shrink-0', axis === 'x' ? 'inline-block self-stretch' : 'block', className)}
      style={{ ...(axis === 'x' ? { width: size } : { height: size }), ...style }}
      {...props}
    />
  ),
);
Spacer.displayName = 'Spacer';
