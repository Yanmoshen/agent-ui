import * as SwitchPrimitive from '@radix-ui/react-switch';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useFieldControlProps } from '../form-field/form-field-context';

export type SwitchProps = React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>;

/** On/off toggle. The track sinks in when off and turns to gold foil when on; the thumb springs across. */
export const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  SwitchProps
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      'peer relative box-border inline-flex h-[22px] w-[38px] shrink-0 cursor-pointer items-center rounded-full border-0 p-0 focus-ring outline-none',
      'bg-surface-2 shadow-[var(--aui-inset),inset_0_0_0_1px_var(--color-hair)] transition-[background-color,box-shadow] duration-250',
      'data-[state=checked]:bg-foil data-[state=checked]:shadow-[inset_0_1px_0_rgba(255,255,255,.4),inset_0_-1px_0_rgba(130,85,0,.15)]',
      'disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
      className,
    )}
    {...props}
    {...useFieldControlProps(props)}
  >
    <SwitchPrimitive.Thumb
      className={cn(
        'pointer-events-none absolute top-[3px] left-[3px] block size-4 rounded-full',
        'bg-linear-to-b from-white to-[#f4f1ea] shadow-[0_1px_2px_rgba(0,0,0,.18),0_2px_6px_-1px_rgba(0,0,0,.12)]',
        'transition-transform duration-350 ease-spring data-[state=checked]:translate-x-4',
        'motion-reduce:transition-none',
      )}
    />
  </SwitchPrimitive.Root>
));
Switch.displayName = 'Switch';
