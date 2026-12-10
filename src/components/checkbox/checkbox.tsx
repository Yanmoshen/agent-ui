import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useFieldControlProps } from '../form-field/form-field-context';

export type CheckboxProps = React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>;

/** Checkbox whose tick is drawn in with a stroke animation when checked. Supports `checked="indeterminate"`. */
export const Checkbox = React.forwardRef<
  React.ComponentRef<typeof CheckboxPrimitive.Root>,
  CheckboxProps
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      'group peer relative box-border inline-grid size-[17px] shrink-0 cursor-pointer place-items-center rounded-[5px] border-0 p-0 focus-ring outline-none',
      'bg-field shadow-field transition-[background-color,box-shadow] duration-180',
      'hover:shadow-field-hover',
      'data-[state=checked]:bg-foil data-[state=checked]:shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_1px_2px_rgba(130,85,0,.25)]',
      'data-[state=indeterminate]:bg-foil data-[state=indeterminate]:shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_1px_2px_rgba(130,85,0,.25)]',
      'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:shadow-field-invalid',
      'motion-reduce:transition-none',
      className,
    )}
    {...props}
    {...useFieldControlProps(props)}
  >
    <CheckboxPrimitive.Indicator forceMount className="pointer-events-none grid place-items-center">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-3 fill-none stroke-on-gold stroke-3 [stroke-linecap:round] [stroke-linejoin:round]"
      >
        {/* tick: drawn in via stroke-dashoffset */}
        <path
          d="M20 6 9 17l-5-5"
          pathLength={1}
          className={cn(
            'transition-[stroke-dashoffset] duration-300 ease-smooth [stroke-dasharray:1_2] [stroke-dashoffset:1.1]',
            'group-data-[state=checked]:[stroke-dashoffset:0] motion-reduce:transition-none',
          )}
        />
        {/* dash for the indeterminate state */}
        <path
          d="M6 12h12"
          pathLength={1}
          className={cn(
            'transition-[stroke-dashoffset] duration-300 ease-smooth [stroke-dasharray:1_2] [stroke-dashoffset:1.1]',
            'group-data-[state=indeterminate]:[stroke-dashoffset:0] motion-reduce:transition-none',
          )}
        />
      </svg>
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
));
Checkbox.displayName = 'Checkbox';
