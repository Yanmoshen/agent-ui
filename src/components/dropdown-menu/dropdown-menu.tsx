import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import {
  createMenuParts,
  useMenuHighlight,
  type MenuCheckboxItemProps,
  type MenuItemProps,
  type MenuRadioItemProps,
  type MenuSubContentProps,
  type MenuSubTriggerProps,
  type MenuUserHeaderProps,
} from '../menu/menu-parts';

export interface DropdownMenuProps {
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Modal menus block the page while open (Radix default). Defaults to true. */
  modal?: boolean;
  dir?: 'ltr' | 'rtl';
  children?: React.ReactNode;
}

/**
 * A menu that opens from a button (Radix DropdownMenu). Arrow keys, Home / End, typeahead,
 * → for submenus and Esc all work; submenus also open on hover. The panel is positioned
 * `fixed` next to its trigger and flips at the screen edges.
 */
export function DropdownMenu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: DropdownMenuProps) {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  return <DropdownMenuPrimitive.Root open={open} onOpenChange={setOpen} {...props} />;
}

/** The button that opens the menu. Use `asChild` to keep your own Button. */
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

export type DropdownMenuContentProps = React.ComponentPropsWithoutRef<
  typeof DropdownMenuPrimitive.Content
>;

/** The floating panel. Defaults: below the trigger, start-aligned, 6px away. */
export const DropdownMenuContent = React.forwardRef<HTMLDivElement, DropdownMenuContentProps>(
  ({ className, children, onFocusCapture, sideOffset = 6, align = 'start', ...props }, ref) => {
    const { highlight, onFocusCapture: track } = useMenuHighlight();
    return (
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          ref={ref}
          sideOffset={sideOffset}
          align={align}
          collisionPadding={8}
          className={cn('aui-mn', className)}
          onFocusCapture={(e) => {
            onFocusCapture?.(e);
            track(e);
          }}
          {...props}
        >
          {highlight}
          {children}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    );
  },
);
DropdownMenuContent.displayName = 'DropdownMenuContent';

const parts = createMenuParts(DropdownMenuPrimitive, 'DropdownMenu');

/** A plain row: icon, label, optional shortcut. `danger` turns it red. Use `onSelect`. */
export const DropdownMenuItem = parts.Item;
/** A row with a check that draws in. Stays open when toggled unless `closeOnSelect`. */
export const DropdownMenuCheckboxItem = parts.CheckboxItem;
/** Groups radio rows; `value` / `onValueChange`. */
export const DropdownMenuRadioGroup = parts.RadioGroup;
/** A radio row with a gold bead. */
export const DropdownMenuRadioItem = parts.RadioItem;
/** Wraps a submenu: `DropdownMenuSubTrigger` + `DropdownMenuSubContent`. */
export const DropdownMenuSub = parts.Sub;
export const DropdownMenuSubTrigger = parts.SubTrigger;
export const DropdownMenuSubContent = parts.SubContent;
/** A small muted title above a group of rows. */
export const DropdownMenuLabel = parts.Label;
export const DropdownMenuSeparator = parts.Separator;
export const DropdownMenuGroup = parts.Group;
/** Avatar, name and a second line at the top of an account menu. */
export const DropdownMenuUserHeader = parts.UserHeader;

export type {
  MenuItemProps as DropdownMenuItemProps,
  MenuCheckboxItemProps as DropdownMenuCheckboxItemProps,
  MenuRadioItemProps as DropdownMenuRadioItemProps,
  MenuSubTriggerProps as DropdownMenuSubTriggerProps,
  MenuSubContentProps as DropdownMenuSubContentProps,
  MenuUserHeaderProps as DropdownMenuUserHeaderProps,
};
