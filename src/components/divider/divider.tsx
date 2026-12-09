import * as React from 'react';
import { cn } from '../../lib/cn';

export interface DividerProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * `hair`: a hairline. `foil`: a gold line fading out at both ends. `label`: hairlines
   * either side of the children (e.g. "or"). `ornament`: gold lines either side of a foil
   * diamond that turns on hover.
   */
  variant?: 'hair' | 'foil' | 'label' | 'ornament';
  /** Defaults to horizontal. A vertical divider is 18px tall unless sized. */
  orientation?: 'horizontal' | 'vertical';
  /** Purely visual: hide it from assistive tech. Defaults to false (role="separator"). */
  decorative?: boolean;
}

/** A divider line in four styles, horizontal or vertical. */
export const Divider = React.forwardRef<HTMLDivElement, DividerProps>(
  (
    {
      className,
      variant = 'hair',
      orientation = 'horizontal',
      decorative = false,
      children,
      ...props
    },
    ref,
  ) => {
    const a11y = decorative
      ? { role: 'none' as const }
      : {
          role: 'separator' as const,
          'aria-orientation': orientation === 'vertical' ? ('vertical' as const) : undefined,
        };
    return (
      <div
        ref={ref}
        data-variant={variant}
        data-orientation={orientation}
        className={cn('aui-divider', className)}
        {...a11y}
        {...props}
      >
        {variant === 'label' ? children : null}
        {variant === 'ornament' ? <i className="aui-divider-gem" aria-hidden="true" /> : null}
      </div>
    );
  },
);
Divider.displayName = 'Divider';
