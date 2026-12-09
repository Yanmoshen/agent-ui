import * as React from 'react';
import { cn } from '../../lib/cn';
import {
  ButtonGroupContext,
  type ButtonGroupOrientation,
  type ButtonGroupVariant,
} from './button-group-context';

export interface ButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `surface`: white keys joined by hairline gaps. `soft`: pale gold pills. Defaults to surface. */
  variant?: ButtonGroupVariant;
  /** Defaults to horizontal. */
  orientation?: ButtonGroupOrientation;
}

/**
 * Joins Buttons (and IconButtons) into one bar with hairline gaps and no borders.
 * Mark the selected item with `aria-pressed` or `data-state="on"` to give it the
 * gold bottom line; the group itself does not manage selection.
 */
export const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(
  ({ className, variant = 'surface', orientation = 'horizontal', ...props }, ref) => {
    const ctx = React.useMemo(() => ({ variant, orientation }), [variant, orientation]);
    return (
      <ButtonGroupContext.Provider value={ctx}>
        <div
          ref={ref}
          role="group"
          data-orientation={orientation}
          data-variant={variant}
          className={cn(
            'inline-flex',
            orientation === 'vertical' && 'flex-col',
            variant === 'surface'
              ? 'gap-px overflow-hidden rounded-control bg-hair-strong shadow-elev-1'
              : 'gap-[2px]',
            className,
          )}
          {...props}
        />
      </ButtonGroupContext.Provider>
    );
  },
);
ButtonGroup.displayName = 'ButtonGroup';
