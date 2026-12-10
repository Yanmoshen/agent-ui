import * as ToggleGroupPrimitive from '@radix-ui/react-toggle-group';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useFieldControlProps } from '../form-field/form-field-context';

type Common = {
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
  orientation?: 'horizontal' | 'vertical';
  /** md = 30px items (default), sm = 24px. */
  size?: 'sm' | 'md';
  /** Arrow keys wrap around. Defaults to true. */
  loop?: boolean;
  dir?: 'ltr' | 'rtl';
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'dir' | 'onChange'>;

export type ToggleGroupProps =
  | (Common & {
      type: 'single';
      value?: string;
      defaultValue?: string;
      onValueChange?: (value: string) => void;
      /** Single only: pressing the pressed item turns it off. Defaults to true; set false for alignment-style groups that always keep one. */
      allowDeselect?: boolean;
    })
  | (Common & {
      type: 'multiple';
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[]) => void;
      allowDeselect?: never;
    });

/**
 * A row of toggle buttons (Radix ToggleGroup), single or multiple choice. Pressed items get
 * a soft gold fill that looks pressed in; no borders. Icon-only items need an aria-label.
 */
export const ToggleGroup = React.forwardRef<HTMLDivElement, ToggleGroupProps>((props, ref) => {
  const field = useFieldControlProps(props, { group: true });
  const { className, size = 'md', ...rest } = props;
  if (rest.type === 'single') {
    const { allowDeselect = true, value: v, defaultValue: dv, onValueChange, ...single } = rest;
    return (
      <SingleGroup
        ref={ref}
        {...single}
        {...field}
        value={v}
        defaultValue={dv}
        onValueChange={onValueChange}
        allowDeselect={allowDeselect}
        data-size={size}
        className={cn('aui-tg', className)}
      />
    );
  }
  return (
    <ToggleGroupPrimitive.Root
      ref={ref}
      data-slot="toggle-group"
      {...rest}
      {...field}
      data-size={size}
      className={cn('aui-tg', className)}
    />
  );
});
ToggleGroup.displayName = 'ToggleGroup';

type SingleProps = Omit<
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root>,
  'type' | 'value' | 'defaultValue' | 'onValueChange'
> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  allowDeselect: boolean;
  'data-size': string;
};

const SingleGroup = React.forwardRef<HTMLDivElement, SingleProps>(
  ({ value, defaultValue, onValueChange, allowDeselect, ...props }, ref) => {
    const [inner, setInner] = React.useState(defaultValue ?? '');
    const current = value !== undefined ? value : inner;
    return (
      <ToggleGroupPrimitive.Root
        ref={ref}
        data-slot="toggle-group"
        {...props}
        type="single"
        value={current}
        onValueChange={(next: string) => {
          if (!next && !allowDeselect) return;
          if (value === undefined) setInner(next);
          onValueChange?.(next);
        }}
      />
    );
  },
);
SingleGroup.displayName = 'ToggleGroupSingle';

export type ToggleGroupItemProps = React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item>;

/** One toggle. Give icon-only items an aria-label. */
export const ToggleGroupItem = React.forwardRef<
  React.ComponentRef<typeof ToggleGroupPrimitive.Item>,
  ToggleGroupItemProps
>(({ className, ...props }, ref) => (
  <ToggleGroupPrimitive.Item ref={ref} className={cn('aui-tg-item', className)} {...props} />
));
ToggleGroupItem.displayName = 'ToggleGroupItem';
