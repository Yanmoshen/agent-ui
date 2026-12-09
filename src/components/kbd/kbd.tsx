import * as React from 'react';
import { cn } from '../../lib/cn';

export type KbdProps = React.HTMLAttributes<HTMLElement>;

/** A keyboard shortcut hint, e.g. ⌘K. */
export const Kbd = React.forwardRef<HTMLElement, KbdProps>(({ className, ...props }, ref) => (
  <kbd
    ref={ref}
    className={cn(
      'inline-flex h-[18px] items-center rounded-[4px] bg-surface-2 px-[5px] font-aui text-[11px] leading-none font-normal text-fg-faint shadow-[inset_0_-1px_0_var(--color-hair-strong)]',
      className,
    )}
    {...props}
  />
));
Kbd.displayName = 'Kbd';
