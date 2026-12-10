import * as React from 'react';
import { cn } from './cn';

export interface CollapseProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Shown (1fr) or collapsed (0fr). */
  open: boolean;
  /** Class for the inner clipping box. */
  innerClassName?: string;
}

/**
 * Animates its height between 0 and auto with `grid-template-rows: 0fr / 1fr`, so nothing is
 * measured. When collapsed the content is `inert` (out of the tab order and the a11y tree)
 * and turns `visibility: hidden` once the transition ends.
 */
export const Collapse = React.forwardRef<HTMLDivElement, CollapseProps>(
  ({ open, className, innerClassName, children, ...props }, ref) => (
    <div
      ref={ref}
      data-state={open ? 'open' : 'closed'}
      inert={!open || undefined}
      className={cn('aui-collapse', className)}
      {...props}
    >
      <div className={cn('aui-collapse-in', innerClassName)}>{children}</div>
    </div>
  ),
);
Collapse.displayName = 'Collapse';
