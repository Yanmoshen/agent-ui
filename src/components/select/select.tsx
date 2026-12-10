import * as SelectPrimitive from '@radix-ui/react-select';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { prefersReducedMotion } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import { FieldCheck, useFieldControlProps } from '../form-field/form-field-context';
import { ChevronDownIcon } from '../icon/icon';
import { OptionCheck, useSlidingHighlight } from '../listbox/listbox';

type TriggerProps = Omit<
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>,
  'value' | 'defaultValue' | 'dir'
>;

export interface SelectProps extends TriggerProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shown while nothing is selected. */
  placeholder?: React.ReactNode;
  /** md = 34px (default), sm = 28px. */
  size?: 'sm' | 'md';
  /** `field` (default) or `bare`: no well, for an InputGroup addon. */
  variant?: 'field' | 'bare';
  name?: string;
  required?: boolean;
  dir?: 'ltr' | 'rtl';
  /** Class for the floating list. */
  contentClassName?: string;
}

/**
 * A select built on Radix Select (type-ahead, groups, disabled options, Esc, full
 * keyboard). The list grows out of the field; a pale gold block slides between options
 * instead of jumping (it measures the row once per highlight change), and the chosen
 * option's check is drawn in. After a pick the list stays open for a beat so the check
 * can draw, then closes.
 */
export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      value: valueProp,
      defaultValue,
      onValueChange,
      open: openProp,
      defaultOpen,
      onOpenChange,
      placeholder,
      size = 'md',
      variant = 'field',
      name,
      required,
      disabled,
      dir,
      className,
      contentClassName,
      children,
      ...props
    },
    ref,
  ) => {
    const [value, setValue] = useControllableState<string | undefined>({
      value: valueProp,
      defaultValue,
      onChange: onValueChange as ((v: string | undefined) => void) | undefined,
    });
    const [open, setOpen] = useControllableState({
      value: openProp,
      defaultValue: defaultOpen ?? false,
      onChange: onOpenChange,
    });
    const picked = React.useRef(false);
    const closeTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
    React.useEffect(() => () => clearTimeout(closeTimer.current), []);

    const handleValueChange = (v: string) => {
      picked.current = true;
      setValue(v);
    };
    const handleOpenChange = (next: boolean) => {
      clearTimeout(closeTimer.current);
      if (!next && picked.current && !prefersReducedMotion()) {
        // keep the list for a moment so the check mark is seen drawing in
        picked.current = false;
        closeTimer.current = setTimeout(() => setOpen(false), 160);
        return;
      }
      picked.current = false;
      setOpen(next);
    };

    const field = useFieldControlProps(props);
    const { element: highlight, place } = useSlidingHighlight();

    return (
      <SelectPrimitive.Root
        value={value ?? ''}
        onValueChange={handleValueChange}
        open={open}
        onOpenChange={handleOpenChange}
        name={name}
        required={required}
        disabled={disabled}
        dir={dir}
      >
        <SelectPrimitive.Trigger
          ref={ref}
          data-size={size}
          data-variant={variant}
          data-slot="select-trigger"
          className={cn('aui-field aui-select-trigger', className)}
          {...props}
          {...field}
        >
          <span className="aui-select-value">
            <SelectPrimitive.Value placeholder={placeholder} />
          </span>
          {variant === 'field' ? <FieldCheck /> : null}
          <SelectPrimitive.Icon asChild>
            <ChevronDownIcon className="aui-chev" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            className={cn('aui-pop aui-select-content', contentClassName)}
            style={
              {
                minWidth: 'var(--radix-select-trigger-width)',
                '--aui-pop-available': 'var(--radix-select-content-available-height)',
                '--aui-pop-origin': 'var(--radix-select-content-transform-origin)',
              } as React.CSSProperties
            }
          >
            <SelectPrimitive.Viewport
              className="aui-pop-scroll"
              // Radix hides the scrollbar with an unlayered rule; inline style wins over it.
              style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(226,178,76,.5) transparent' }}
              onFocusCapture={(e) => {
                const row = (e.target as HTMLElement).closest<HTMLElement>('[role="option"]');
                if (row) place(row);
              }}
              onPointerLeave={() => place(null)}
            >
              {highlight}
              {children}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    );
  },
);
Select.displayName = 'Select';

export interface SelectItemProps extends React.ComponentPropsWithoutRef<
  typeof SelectPrimitive.Item
> {
  /** Muted text at the end of the row. */
  description?: React.ReactNode;
}

/**
 * One option. `textValue` drives type-ahead: give "beijing" to a "北京" row and typing b
 * jumps to it.
 */
export const SelectItem = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Item>,
  SelectItemProps
>(({ className, description, children, ...props }, ref) => (
  <SelectPrimitive.Item ref={ref} className={cn('aui-option', className)} {...props}>
    <SelectPrimitive.ItemText>
      <span className="aui-option-label">{children}</span>
    </SelectPrimitive.ItemText>
    {description != null ? <span className="aui-option-desc">{description}</span> : null}
    <OptionCheck />
  </SelectPrimitive.Item>
));
SelectItem.displayName = 'SelectItem';

export interface SelectGroupProps extends React.ComponentPropsWithoutRef<
  typeof SelectPrimitive.Group
> {
  /** The group heading. */
  label?: React.ReactNode;
}

/** A labelled group of options. */
export const SelectGroup = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Group>,
  SelectGroupProps
>(({ label, children, ...props }, ref) => (
  <SelectPrimitive.Group ref={ref} {...props}>
    {label != null ? (
      <SelectPrimitive.Label className="aui-list-group">{label}</SelectPrimitive.Label>
    ) : null}
    {children}
  </SelectPrimitive.Group>
));
SelectGroup.displayName = 'SelectGroup';

/** A hairline between options. */
export const SelectSeparator = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator ref={ref} className={cn('aui-list-sep', className)} {...props} />
));
SelectSeparator.displayName = 'SelectSeparator';
