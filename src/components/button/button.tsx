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
    'aui-btn relative box-border inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 border-0 font-aui leading-none font-[550] whitespace-nowrap no-underline select-none',
    'rounded-control focus-ring outline-none',
    'transition-[transform,box-shadow,background-color,filter,color] duration-180 ease-smooth',
    'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
    'motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100',
    // busy keeps full opacity; with no icon slot the label fades out under the spinner
    'data-[loading]:disabled:opacity-100 data-[loading]:aria-disabled:opacity-100',
    'data-[overlay]:text-transparent! data-[overlay]:[text-shadow:none]! [&[data-overlay]>*:not(.aui-btn-overlay)]:opacity-0',
  ],
  {
    variants: {
      variant: {
        /** Primary: gold foil, top highlight, gold glow, sheen on hover. */
        solid: [
          'sheen bg-foil text-on-gold shadow-btn [--aui-btn-fg:var(--color-on-gold)] [text-shadow:0_1px_0_rgba(255,255,255,.35)]',
          'hover:-translate-y-px hover:shadow-btn-hover hover:saturate-[1.06]',
          'active:translate-y-0 active:scale-[.985] active:shadow-btn-active',
        ],
        /** Secondary: pale gold fill. */
        soft: [
          'bg-soft text-soft-fg inset-shadow-highlight-soft [--aui-btn-fg:var(--color-soft-fg)]',
          'hover:bg-soft-hover active:scale-[.985]',
        ],
        /** Tertiary: no fill until hovered. */
        ghost: [
          'bg-transparent text-fg-muted [--aui-btn-fg:var(--color-fg-muted)]',
          'hover:bg-hover hover:text-fg active:scale-[.985]',
        ],
        /** Destructive: a red gradient with the same lift and sheen as solid. Greys out while disabled. */
        danger: [
          'aui-btn-danger sheen text-white [--aui-btn-fg:#fff]',
          'hover:-translate-y-px active:translate-y-0 active:scale-[.985]',
        ],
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
  /**
   * Busy: disables the button without changing its width. With an `icon`, the icon slot
   * swaps to a spinner and the label stays; without one, the label fades and a spinner
   * takes its place.
   */
  loading?: boolean;
  /** Leading icon slot (16px). `loading` and `done` swap it in place. */
  icon?: React.ReactNode;
  /** Show a drawn check in the icon slot (or over the label without an icon), e.g. "saved". */
  done?: boolean;
}

const CheckMark = () => (
  <svg
    className="aui-btn-check"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.6}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path pathLength={1} d="M5 12.5l4.5 4.5L19 7" />
  </svg>
);

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      iconOnly = false,
      asChild = false,
      loading = false,
      icon,
      done = false,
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
    const spinnerTone =
      variant == null || variant === 'solid' || variant === 'danger' ? 'current' : 'gold';
    const hasIcon = icon !== undefined;
    // without an icon slot, busy and done states cover the label instead
    const overlay = !hasIcon && (loading || done);
    const slotState = loading ? 'loading' : done ? 'done' : 'idle';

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
        data-done={done ? '' : undefined}
        data-overlay={overlay ? '' : undefined}
        {...stateProps}
        {...props}
      >
        {hasIcon ? (
          <span className="aui-btn-icon" data-state={slotState} aria-hidden="true">
            <span className="aui-btn-icon-idle">{icon}</span>
            <Spinner data-slot="spinner" tone={spinnerTone} size={15} />
            <CheckMark />
          </span>
        ) : null}
        {overlay ? (
          <span className="aui-btn-overlay" aria-hidden="true">
            {loading ? <Spinner data-slot="spinner" tone={spinnerTone} /> : <CheckMark />}
          </span>
        ) : null}
        <Slottable>{children}</Slottable>
      </Comp>
    );
  },
);
Button.displayName = 'Button';
