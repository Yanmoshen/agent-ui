import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button, type ButtonProps } from '../button/button';
import { ChevronDownIcon } from '../icon/icon';
import {
  menuContentClass,
  menuItemClass,
  menuSeparatorClass,
  menuShortcutClass,
} from '../menu/menu-styles';

export interface SplitButtonProps extends Omit<ButtonProps, 'asChild' | 'iconOnly'> {
  /** Menu rows, usually SplitButtonItem elements. */
  menu: React.ReactNode;
  /** Accessible name of the caret. Defaults to "More options". */
  menuLabel?: string;
  /** Only solid and soft read as one split control. Defaults to solid. */
  variant?: 'solid' | 'soft';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Props for the menu panel (alignment, offset, className…). */
  contentProps?: React.ComponentPropsWithoutRef<typeof DropdownMenu.Content>;
}

const caretWidth = { sm: 'w-[28px]', md: 'w-[32px]', lg: 'w-[36px]' } as const;

/**
 * A main action with a caret beside it that opens more ways to do it. The caret turns
 * over while the menu is open. Built on Radix DropdownMenu: arrow keys, typeahead,
 * Esc and outside click all work.
 */
export const SplitButton = React.forwardRef<HTMLButtonElement, SplitButtonProps>(
  (
    {
      menu,
      menuLabel = 'More options',
      variant = 'solid',
      size = 'md',
      open,
      defaultOpen,
      onOpenChange,
      contentProps,
      className,
      disabled,
      ...props
    },
    ref,
  ) => (
    <div data-slot="split-button" className="relative inline-flex">
      <Button
        ref={ref}
        variant={variant}
        size={size}
        disabled={disabled}
        className={cn('rounded-r-none', className)}
        {...props}
      />
      <DropdownMenu.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
        <DropdownMenu.Trigger asChild disabled={disabled}>
          <Button
            variant={variant}
            size={size ?? 'md'}
            iconOnly
            aria-label={menuLabel}
            data-variant={variant}
            className={cn('aui-split-caret rounded-l-none', caretWidth[size ?? 'md'])}
          >
            <ChevronDownIcon className={size === 'sm' ? 'size-[16px]' : 'size-[18px]'} />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={6}
            {...contentProps}
            className={cn(menuContentClass, contentProps?.className)}
          >
            {menu}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  ),
);
SplitButton.displayName = 'SplitButton';

export interface SplitButtonItemProps extends React.ComponentPropsWithoutRef<
  typeof DropdownMenu.Item
> {
  /** Leading icon. */
  icon?: React.ReactNode;
  /** Keyboard hint shown at the end of the row, e.g. "⌘T". */
  shortcut?: React.ReactNode;
}

/** One row in a SplitButton menu. Use `onSelect` for its action. */
export const SplitButtonItem = React.forwardRef<
  React.ComponentRef<typeof DropdownMenu.Item>,
  SplitButtonItemProps
>(({ className, icon, shortcut, children, ...props }, ref) => (
  <DropdownMenu.Item ref={ref} className={cn(menuItemClass, className)} {...props}>
    {icon}
    {children}
    {shortcut != null ? <span className={menuShortcutClass}>{shortcut}</span> : null}
  </DropdownMenu.Item>
));
SplitButtonItem.displayName = 'SplitButtonItem';

/** A hairline between groups of rows. */
export const SplitButtonSeparator = React.forwardRef<
  React.ComponentRef<typeof DropdownMenu.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenu.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenu.Separator ref={ref} className={cn(menuSeparatorClass, className)} {...props} />
));
SplitButtonSeparator.displayName = 'SplitButtonSeparator';
