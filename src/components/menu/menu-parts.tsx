/*
 * Shared menu engine for DropdownMenu, ContextMenu and Menubar (batch 4). The three Radix
 * primitives expose the same parts (Item, CheckboxItem, RadioItem, Sub…), each bound to its
 * own scope, so `createMenuParts` builds one styled set per primitive.
 *
 * - A pale gold block slides between items. It follows focus (Radix moves focus on hover and
 *   arrow keys), measuring the focused row once per move; nothing is read per frame.
 * - Check items draw their check in and stay open; radio items pop a gold bead, then close
 *   after a beat so the bead is seen.
 */
import type * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { prefersReducedMotion } from '../../lib/compose-refs';
import { useReplay } from '../../lib/use-replay';
import { Kbd } from '../kbd/kbd';

type Kit = Pick<
  typeof DropdownMenuPrimitive,
  | 'Item'
  | 'CheckboxItem'
  | 'RadioGroup'
  | 'RadioItem'
  | 'Sub'
  | 'SubTrigger'
  | 'SubContent'
  | 'Label'
  | 'Separator'
  | 'Group'
  | 'Portal'
>;

/* ------------------------------------------------------------------ */
/* sliding highlight                                                   */
/* ------------------------------------------------------------------ */

/**
 * The highlight block for one menu panel. Spread `onFocusCapture` on the panel and render
 * `highlight` as its first child. Focus events bubbling from a portaled submenu are ignored.
 */
export function useMenuHighlight() {
  const ref = React.useRef<HTMLSpanElement>(null);
  const onFocusCapture = React.useCallback((e: React.FocusEvent<HTMLElement>) => {
    const panel = e.currentTarget;
    const hl = ref.current;
    const target = e.target as HTMLElement;
    if (!hl || !panel.contains(target)) return;
    const item = target === panel ? null : target.closest<HTMLElement>('[data-aui-mi]');
    if (!item || !panel.contains(item)) {
      hl.removeAttribute('data-on');
      return;
    }
    hl.toggleAttribute('data-danger', item.hasAttribute('data-danger'));
    const wasOn = hl.hasAttribute('data-on');
    if (!wasOn) hl.setAttribute('data-jump', '');
    hl.style.transform = `translateY(${item.offsetTop}px)`;
    hl.style.height = `${item.offsetHeight}px`;
    if (!wasOn) {
      void hl.offsetWidth;
      hl.removeAttribute('data-jump');
      hl.setAttribute('data-on', '');
    }
  }, []);
  const highlight = <span ref={ref} className="aui-mn-hl" aria-hidden="true" />;
  return { highlight, onFocusCapture };
}

/* ------------------------------------------------------------------ */
/* small pieces                                                        */
/* ------------------------------------------------------------------ */

/** Keyboard hint: an array renders one small keycap per key. */
export type MenuShortcut = React.ReactNode | readonly string[];

function Keys({ shortcut }: { shortcut: MenuShortcut }) {
  if (shortcut == null || shortcut === false) return null;
  if (Array.isArray(shortcut)) {
    return (
      <span className="aui-mi-keys" aria-hidden="true">
        {shortcut.map((k, i) => (
          <Kbd key={i} variant="subtle" className="aui-mi-key">
            {k}
          </Kbd>
        ))}
      </span>
    );
  }
  return (
    <span className="aui-mi-keys" aria-hidden="true">
      {shortcut as React.ReactNode}
    </span>
  );
}

const Check = () => (
  <span className="aui-mi-icon aui-mi-check" aria-hidden="true">
    <svg viewBox="0 0 24 24">
      <path pathLength={1} d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  </span>
);

const ChevronRight = () => (
  <svg className="aui-mi-sub" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 6l6 6-6 6" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* the factory                                                         */
/* ------------------------------------------------------------------ */

export interface MenuItemProps extends React.ComponentPropsWithoutRef<
  typeof DropdownMenuPrimitive.Item
> {
  /** Leading icon (16px). The slot is kept empty without one, so labels line up. */
  icon?: React.ReactNode;
  /** Keyboard hint at the end, e.g. `['Ctrl', 'E']`. */
  shortcut?: MenuShortcut;
  /** Red text and a red highlight. */
  danger?: boolean;
}

export interface MenuCheckboxItemProps extends React.ComponentPropsWithoutRef<
  typeof DropdownMenuPrimitive.CheckboxItem
> {
  shortcut?: MenuShortcut;
  /** Close the menu when toggled. Defaults to false: the check draws in and the menu stays. */
  closeOnSelect?: boolean;
}

export interface MenuRadioItemProps extends React.ComponentPropsWithoutRef<
  typeof DropdownMenuPrimitive.RadioItem
> {
  shortcut?: MenuShortcut;
  /** Close the menu after picking (after a short beat, so the bead is seen). Defaults to true. */
  closeOnSelect?: boolean;
}

export interface MenuSubTriggerProps extends React.ComponentPropsWithoutRef<
  typeof DropdownMenuPrimitive.SubTrigger
> {
  icon?: React.ReactNode;
}

export type MenuSubContentProps = React.ComponentPropsWithoutRef<
  typeof DropdownMenuPrimitive.SubContent
>;

export interface MenuUserHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The avatar: an initial or an <img>. */
  avatar?: React.ReactNode;
  name: React.ReactNode;
  /** Second line, e.g. the email address. */
  detail?: React.ReactNode;
}

export function createMenuParts(P: Kit, name: string) {
  const Item = React.forwardRef<HTMLDivElement, MenuItemProps>(
    ({ className, icon, shortcut, danger, children, onClick, disabled, ...props }, ref) => {
      const [shake, replayShake] = useReplay();
      return (
        <P.Item
          ref={ref}
          data-aui-mi=""
          data-danger={danger ? '' : undefined}
          data-aui-shake={shake}
          disabled={disabled}
          className={cn('aui-mi', className)}
          onClick={(e) => {
            onClick?.(e);
            if (disabled) replayShake();
          }}
          {...props}
        >
          <span className="aui-mi-icon" aria-hidden="true">
            {icon}
          </span>
          <span className="aui-mi-label">{children}</span>
          <Keys shortcut={shortcut} />
        </P.Item>
      );
    },
  );
  Item.displayName = `${name}Item`;

  const CheckboxItem = React.forwardRef<HTMLDivElement, MenuCheckboxItemProps>(
    ({ className, shortcut, closeOnSelect = false, children, onSelect, ...props }, ref) => (
      <P.CheckboxItem
        ref={ref}
        data-aui-mi=""
        className={cn('aui-mi', className)}
        onSelect={(e) => {
          onSelect?.(e);
          if (!closeOnSelect) e.preventDefault();
        }}
        {...props}
      >
        <Check />
        <span className="aui-mi-label">{children}</span>
        <Keys shortcut={shortcut} />
      </P.CheckboxItem>
    ),
  );
  CheckboxItem.displayName = `${name}CheckboxItem`;

  const RadioItem = React.forwardRef<HTMLDivElement, MenuRadioItemProps>(
    ({ className, shortcut, closeOnSelect = true, children, onSelect, ...props }, ref) => {
      // Radix closes the whole menu when a select event is not prevented. To let the bead pop
      // first, the first select is prevented and the item is clicked again a beat later.
      const closing = React.useRef(false);
      return (
        <P.RadioItem
          ref={ref}
          data-aui-mi=""
          className={cn('aui-mi', className)}
          onSelect={(e) => {
            if (closing.current) return;
            onSelect?.(e);
            if (!closeOnSelect) {
              e.preventDefault();
              return;
            }
            if (e.defaultPrevented || prefersReducedMotion()) return;
            e.preventDefault();
            const el = e.target as HTMLElement;
            window.setTimeout(() => {
              if (!el.isConnected) return;
              closing.current = true;
              el.click();
              closing.current = false;
            }, 160);
          }}
          {...props}
        >
          <span className="aui-mi-icon" aria-hidden="true">
            <span className="aui-mi-bead" />
          </span>
          <span className="aui-mi-label">{children}</span>
          <Keys shortcut={shortcut} />
        </P.RadioItem>
      );
    },
  );
  RadioItem.displayName = `${name}RadioItem`;

  const SubTrigger = React.forwardRef<HTMLDivElement, MenuSubTriggerProps>(
    ({ className, icon, children, ...props }, ref) => (
      <P.SubTrigger ref={ref} data-aui-mi="" className={cn('aui-mi', className)} {...props}>
        <span className="aui-mi-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="aui-mi-label">{children}</span>
        <ChevronRight />
      </P.SubTrigger>
    ),
  );
  SubTrigger.displayName = `${name}SubTrigger`;

  const SubContent = React.forwardRef<HTMLDivElement, MenuSubContentProps>(
    ({ className, children, onFocusCapture, ...props }, ref) => {
      const { highlight, onFocusCapture: track } = useMenuHighlight();
      return (
        <P.Portal>
          <P.SubContent
            ref={ref}
            sideOffset={2}
            alignOffset={-5}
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
          </P.SubContent>
        </P.Portal>
      );
    },
  );
  SubContent.displayName = `${name}SubContent`;

  const Label = React.forwardRef<
    HTMLDivElement,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>
  >(({ className, ...props }, ref) => (
    <P.Label ref={ref} className={cn('aui-mn-label', className)} {...props} />
  ));
  Label.displayName = `${name}Label`;

  const Separator = React.forwardRef<
    HTMLDivElement,
    React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
  >(({ className, ...props }, ref) => (
    <P.Separator ref={ref} className={cn('aui-mn-sep', className)} {...props} />
  ));
  Separator.displayName = `${name}Separator`;

  const UserHeader = React.forwardRef<HTMLDivElement, MenuUserHeaderProps>(
    ({ className, avatar, name: who, detail, ...props }, ref) => (
      <P.Label ref={ref} className={cn('aui-mn-user', className)} {...props}>
        {avatar != null ? (
          <span className="aui-mn-avatar" aria-hidden="true">
            {avatar}
          </span>
        ) : null}
        <span className="min-w-0">
          <b>{who}</b>
          {detail != null ? <small>{detail}</small> : null}
        </span>
      </P.Label>
    ),
  );
  UserHeader.displayName = `${name}UserHeader`;

  return {
    Item,
    CheckboxItem,
    RadioItem,
    RadioGroup: P.RadioGroup,
    Sub: P.Sub,
    SubTrigger,
    SubContent,
    Label,
    Separator,
    Group: P.Group,
    UserHeader,
  };
}
