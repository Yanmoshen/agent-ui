import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button, type ButtonProps } from '../button/button';

export interface IconButtonProps extends Omit<ButtonProps, 'iconOnly' | 'aria-label'> {
  /** Required: an icon-only button has no visible text to name it. */
  'aria-label': string;
  /** `square` (8px corners) or `round`. Defaults to square. */
  shape?: 'square' | 'round';
}

/**
 * A Button that holds only an icon: solid / soft / ghost, sm / md / lg (28 / 34 / 40px),
 * square or round. The icon is drawn at 18px in every size, as in the prototype.
 */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, shape = 'square', variant = 'ghost', ...props }, ref) => (
    <Button
      ref={ref}
      iconOnly
      variant={variant}
      data-shape={shape}
      className={cn(
        '[&_svg:not([class*=size-])]:size-[18px]',
        shape === 'round' && 'rounded-full',
        className,
      )}
      {...props}
    />
  ),
);
IconButton.displayName = 'IconButton';
