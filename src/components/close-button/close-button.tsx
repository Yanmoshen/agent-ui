import { Slot, Slottable } from '@radix-ui/react-slot';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { CloseIcon } from '../icon/icon';

export interface CloseButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** `default` (muted), `danger` (red on hover) or `on-image` (translucent dark, for photos). */
  variant?: 'default' | 'danger' | 'on-image';
  /** Defaults to round. */
  shape?: 'round' | 'square';
  /** md = 30px, sm = 26px. on-image defaults to sm. */
  size?: 'sm' | 'md';
  /** Render the single child instead of a <button> (e.g. a Radix Dialog.Close); the × goes inside it. */
  asChild?: boolean;
}

/**
 * An × button. The × turns 90° on hover. Padding is reset and the icon is a centred
 * grid item, so it sits exactly in the middle at every size. Defaults to the name "Close".
 */
export const CloseButton = React.forwardRef<HTMLButtonElement, CloseButtonProps>(
  (
    {
      className,
      variant = 'default',
      shape = 'round',
      size,
      asChild = false,
      children,
      type,
      ...props
    },
    ref,
  ) => {
    const shared = {
      'aria-label': props['aria-label'] ?? 'Close',
      'data-variant': variant,
      'data-shape': shape,
      'data-size': size ?? (variant === 'on-image' ? 'sm' : 'md'),
      className: cn('aui-close focus-ring', className),
    };
    if (asChild) {
      return (
        <Slot ref={ref} {...shared} {...props} aria-label={shared['aria-label']}>
          <Slottable>{children}</Slottable>
          <CloseIcon />
        </Slot>
      );
    }
    return (
      <button
        ref={ref}
        type={type ?? 'button'}
        {...shared}
        {...props}
        aria-label={shared['aria-label']}
      >
        {children ?? <CloseIcon />}
      </button>
    );
  },
);
CloseButton.displayName = 'CloseButton';
