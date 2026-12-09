import { Slot, Slottable } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../../lib/cn';
import {
  ButtonGroupContext,
  buttonGroupItemClass,
  buttonGroupSoftCorners,
} from '../button-group/button-group-context';
import { Spinner } from '../spinner/spinner';

export const buttonVariants = cva(
  [
    'relative box-border inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 border-0 font-aui leading-none font-[550] whitespace-nowrap no-underline select-none',
    'rounded-control focus-ring outline-none',
    'transition-[transform,box-shadow,background-color,filter,color] duration-180 ease-smooth',
    'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
    'motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100',
  ],
  {
    variants: {
      variant: {
        /** Primary: gold foil, top highlight, gold glow, sheen on hover. */
        solid: [
          'sheen bg-foil text-on-gold shadow-btn [text-shadow:0_1px_0_rgba(255,255,255,.35)]',
          'hover:-translate-y-px hover:shadow-btn-hover hover:saturate-[1.06]',
          'active:translate-y-0 active:scale-[.985] active:shadow-btn-active',
        ],
        /** Secondary: pale gold fill. */
        soft: [
          'bg-soft text-soft-fg inset-shadow-highlight-soft',
          'hover:bg-soft-hover active:scale-[.985]',
        ],
        /** Tertiary: no fill until hovered. */
        ghost: ['bg-transparent text-fg-muted', 'hover:bg-hover hover:text-fg active:scale-[.985]'],
      },
      size: {
        sm: 'h-7 px-2.5 text-xs [&_svg:not([class*=size-])]:size-3.5',
        md: 'h-[34px] px-3.5 text-[13px] [&_svg:not([class*=size-])]:size-4',
        lg: 'h-10 px-[18px] text-sm [&_svg:not([class*=size-])]:size-[18px]',
      },
      iconOnly: {
        true: 'px-0',
        false: '',
      },
    },
    compoundVariants: [
      { iconOnly: true, size: 'sm', class: 'w-7' },
      { iconOnly: true, size: 'md', class: 'w-[34px]' },
      { iconOnly: true, size: 'lg', class: 'w-10' },
    ],
    defaultVariants: { variant: 'solid', size: 'md', iconOnly: false },
  },
);

type ButtonVariantProps = VariantProps<typeof buttonVariants>;

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, Omit<ButtonVariantProps, 'iconOnly'> {
  /** Render the single child element instead of a <button>, merging props (e.g. a link). */
  asChild?: boolean;
  /** Square button that holds only an icon. Give it an `aria-label`. */
  iconOnly?: boolean;
  /** Show a spinner and disable the button. */
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      iconOnly = false,
      asChild = false,
      loading = false,
      disabled,
      children,
      type,
      ...props
    },
    ref,
  ) => {
    const group = React.useContext(ButtonGroupContext);
    const isDisabled = Boolean(disabled || loading);
    const Comp = asChild ? Slot : 'button';
    const stateProps = asChild
      ? {
          'aria-disabled': isDisabled || undefined,
          'data-disabled': isDisabled ? '' : undefined,
          tabIndex: isDisabled ? -1 : undefined,
        }
      : { type: type ?? 'button', disabled: isDisabled };

    return (
      <Comp
        ref={ref}
        className={cn(
          // Inside a ButtonGroup the group decides fill and radius, not the variant.
          buttonVariants({ variant: group ? null : variant, size, iconOnly }),
          group && buttonGroupItemClass[group.variant],
          group?.variant === 'soft' && buttonGroupSoftCorners[group.orientation],
          className,
        )}
        aria-busy={loading || undefined}
        data-loading={loading ? '' : undefined}
        {...stateProps}
        {...props}
      >
        {loading ? <Spinner data-slot="spinner" /> : null}
        {iconOnly && loading && !asChild ? null : <Slottable>{children}</Slottable>}
      </Comp>
    );
  },
);
Button.displayName = 'Button';
