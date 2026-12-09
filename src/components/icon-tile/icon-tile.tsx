import * as React from 'react';
import { cn } from '../../lib/cn';

export type IconTileTone = 'foil' | 'soft' | 'success' | 'info' | 'warning' | 'danger';

export interface IconTileProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Defaults to soft. */
  tone?: IconTileTone;
  /** sm 32px, md 44px, lg 56px. Defaults to md. */
  size?: 'sm' | 'md' | 'lg';
}

/**
 * A tinted square that holds one icon, for the start of list rows and feature cards.
 * Tilts slightly on hover. Decorative by default; give it `role="img"` and an
 * `aria-label` if the icon carries meaning.
 */
export const IconTile = React.forwardRef<HTMLSpanElement, IconTileProps>(
  ({ className, tone = 'soft', size = 'md', ...props }, ref) => (
    <span
      ref={ref}
      data-tone={tone}
      data-size={size}
      className={cn('aui-tile', className)}
      {...props}
    />
  ),
);
IconTile.displayName = 'IconTile';
