import * as React from 'react';
import { cn } from '../../lib/cn';

export interface SpinnerProps extends React.SVGProps<SVGSVGElement> {
  /** Accessible label. When omitted the spinner is decorative (aria-hidden). */
  label?: string;
}

/** A small rotating ring used for loading states. Inherits the current text colour. */
export const Spinner = React.forwardRef<SVGSVGElement, SpinnerProps>(
  ({ className, label, ...props }, ref) => (
    <svg
      ref={ref}
      viewBox="0 0 24 24"
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn('size-4 shrink-0 animate-spin-soft', className)}
      {...props}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  ),
);
Spinner.displayName = 'Spinner';
