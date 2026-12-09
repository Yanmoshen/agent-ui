import * as React from 'react';
import { cn } from '../../lib/cn';

export interface RibbonProps extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * `corner`: a diagonal band across the top-right corner (the card needs
   * `overflow: hidden`). `bookmark`: a hanging tab with an icon. `edge`: a tab folded
   * around the left edge.
   */
  variant?: 'corner' | 'bookmark' | 'edge';
  /** Defaults to foil. */
  tone?: 'foil' | 'red';
  /** Bookmark emblem. Defaults to a star. */
  icon?: React.ReactNode;
  /** Accessible name for the bookmark, which has no text. */
  label?: string;
}

/**
 * A ribbon pinned to a card. Place it as a direct child of a `position: relative` card;
 * when the card is hovered a glint sweeps across the corner band, or the bookmark lengthens.
 */
export const Ribbon = React.forwardRef<HTMLSpanElement, RibbonProps>(
  ({ variant = 'corner', tone = 'foil', icon, label, children, className, ...props }, ref) => {
    const isBookmark = variant === 'bookmark';
    return (
      <span
        ref={ref}
        data-variant={variant}
        data-tone={tone}
        role={isBookmark && label ? 'img' : undefined}
        aria-label={isBookmark ? label : undefined}
        className={cn('aui-ribbon', className)}
        {...props}
      >
        {isBookmark
          ? (icon ?? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
              </svg>
            ))
          : children}
      </span>
    );
  },
);
Ribbon.displayName = 'Ribbon';
