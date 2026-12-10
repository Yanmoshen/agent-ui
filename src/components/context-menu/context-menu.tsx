import * as ContextMenuPrimitive from '@radix-ui/react-context-menu';
import type * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { prefersReducedMotion } from '../../lib/compose-refs';
import { createMenuParts, useMenuHighlight } from '../menu/menu-parts';

export interface ContextMenuProps {
  onOpenChange?: (open: boolean) => void;
  /** Modal menus block the page while open (Radix default). Defaults to true. */
  modal?: boolean;
  dir?: 'ltr' | 'rtl';
  children?: React.ReactNode;
}

/**
 * A menu that opens at the pointer on right click (Radix ContextMenu). It flips at the screen
 * edges. Touch: long press. Keyboard: focus the area and press Shift + F10 or the menu key.
 */
export function ContextMenu(props: ContextMenuProps) {
  return <ContextMenuPrimitive.Root {...props} />;
}

export interface ContextMenuTriggerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Give the area a name for screen readers, e.g. "Image, press Shift F10 for actions". */
  'aria-label'?: string;
  disabled?: boolean;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
}

/**
 * The area that listens for right clicks. A gold ripple spreads where you clicked. It is
 * focusable (tabIndex 0) so Shift + F10 can open the menu from the keyboard.
 */
export const ContextMenuTrigger = React.forwardRef<HTMLDivElement, ContextMenuTriggerProps>(
  ({ className, children, onContextMenu, onKeyDown, disabled, ...props }, ref) => {
    const [ripples, setRipples] = React.useState<Ripple[]>([]);
    const seq = React.useRef(0);
    return (
      <ContextMenuPrimitive.Trigger asChild disabled={disabled}>
        <div
          ref={ref}
          tabIndex={disabled ? undefined : 0}
          className={cn('aui-ctx', className)}
          onContextMenu={(e) => {
            onContextMenu?.(e);
            if (disabled || prefersReducedMotion()) return;
            const r = e.currentTarget.getBoundingClientRect();
            const id = ++seq.current;
            setRipples((list) => [...list, { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
          }}
          onKeyDown={(e) => {
            onKeyDown?.(e);
            if (e.defaultPrevented || disabled) return;
            if ((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu') {
              e.preventDefault();
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.dispatchEvent(
                new MouseEvent('contextmenu', {
                  bubbles: true,
                  cancelable: true,
                  clientX: r.left + r.width / 2,
                  clientY: r.top + r.height / 2,
                }),
              );
            }
          }}
          {...props}
        >
          {children}
          <span className="aui-ctx-ripples" aria-hidden="true">
            {ripples.map((rp) => (
              <span
                key={rp.id}
                className="aui-ctx-ripple"
                style={{ left: rp.x, top: rp.y }}
                onAnimationEnd={() => setRipples((list) => list.filter((x) => x.id !== rp.id))}
              />
            ))}
          </span>
        </div>
      </ContextMenuPrimitive.Trigger>
    );
  },
);
ContextMenuTrigger.displayName = 'ContextMenuTrigger';

export type ContextMenuContentProps = React.ComponentPropsWithoutRef<
  typeof ContextMenuPrimitive.Content
>;

/** The floating panel, grown from the pointer. */
export const ContextMenuContent = React.forwardRef<HTMLDivElement, ContextMenuContentProps>(
  ({ className, children, onFocusCapture, ...props }, ref) => {
    const { highlight, onFocusCapture: track } = useMenuHighlight();
    return (
      <ContextMenuPrimitive.Portal>
        <ContextMenuPrimitive.Content
          ref={ref}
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
        </ContextMenuPrimitive.Content>
      </ContextMenuPrimitive.Portal>
    );
  },
);
ContextMenuContent.displayName = 'ContextMenuContent';

const parts = createMenuParts(
  ContextMenuPrimitive as unknown as typeof DropdownMenuPrimitive,
  'ContextMenu',
);

export const ContextMenuItem = parts.Item;
export const ContextMenuCheckboxItem = parts.CheckboxItem;
export const ContextMenuRadioGroup = parts.RadioGroup;
export const ContextMenuRadioItem = parts.RadioItem;
export const ContextMenuSub = parts.Sub;
export const ContextMenuSubTrigger = parts.SubTrigger;
export const ContextMenuSubContent = parts.SubContent;
export const ContextMenuLabel = parts.Label;
export const ContextMenuSeparator = parts.Separator;
export const ContextMenuGroup = parts.Group;
