import type * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import * as MenubarPrimitive from '@radix-ui/react-menubar';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { createMenuParts, useMenuHighlight } from '../menu/menu-parts';

export type MenubarProps = React.ComponentPropsWithoutRef<typeof MenubarPrimitive.Root>;

/**
 * A desktop-style menu bar (Radix Menubar). Once one menu is open, hovering a neighbour
 * switches to it; ← and → move between menus, ↓ opens one. `value` / `defaultValue` /
 * `onValueChange` name the open menu.
 */
export const Menubar = React.forwardRef<HTMLDivElement, MenubarProps>(
  ({ className, ...props }, ref) => (
    <MenubarPrimitive.Root ref={ref} className={cn('aui-mb', className)} {...props} />
  ),
);
Menubar.displayName = 'Menubar';

/** One menu of the bar: a `MenubarTrigger` and a `MenubarContent`. */
export const MenubarMenu = MenubarPrimitive.Menu;

export const MenubarTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof MenubarPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <MenubarPrimitive.Trigger ref={ref} className={cn('aui-mb-trigger', className)} {...props} />
));
MenubarTrigger.displayName = 'MenubarTrigger';

export type MenubarContentProps = React.ComponentPropsWithoutRef<typeof MenubarPrimitive.Content>;

export const MenubarContent = React.forwardRef<HTMLDivElement, MenubarContentProps>(
  ({ className, children, onFocusCapture, sideOffset = 6, align = 'start', ...props }, ref) => {
    const { highlight, onFocusCapture: track } = useMenuHighlight();
    return (
      <MenubarPrimitive.Portal>
        <MenubarPrimitive.Content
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
        </MenubarPrimitive.Content>
      </MenubarPrimitive.Portal>
    );
  },
);
MenubarContent.displayName = 'MenubarContent';

const parts = createMenuParts(
  MenubarPrimitive as unknown as typeof DropdownMenuPrimitive,
  'Menubar',
);

export const MenubarItem = parts.Item;
export const MenubarCheckboxItem = parts.CheckboxItem;
export const MenubarRadioGroup = parts.RadioGroup;
export const MenubarRadioItem = parts.RadioItem;
export const MenubarSub = parts.Sub;
export const MenubarSubTrigger = parts.SubTrigger;
export const MenubarSubContent = parts.SubContent;
export const MenubarLabel = parts.Label;
export const MenubarSeparator = parts.Separator;
export const MenubarGroup = parts.Group;
