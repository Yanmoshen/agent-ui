import * as NavigationMenuPrimitive from '@radix-ui/react-navigation-menu';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';

export interface NavigationMenuProps extends Omit<
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.Root>,
  'value' | 'defaultValue' | 'onValueChange'
> {
  /** Controlled open item (`''` when closed). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Widest a panel may grow, in px. It never grows past the menu's own width. Defaults to 400. */
  maxWidth?: number;
}

/**
 * A site header mega menu (Radix NavigationMenu). One shared panel morphs its width, height
 * and position between items instead of closing and reopening; a small arrow follows the
 * active trigger and the content slides in from the direction of travel. Esc closes, ↓ on a
 * trigger opens it and moves into the panel.
 *
 * Positions are measured only when the open item changes; the panel then moves with CSS.
 */
export const NavigationMenu = React.forwardRef<HTMLElement, NavigationMenuProps>(
  (
    {
      value: valueProp,
      defaultValue = '',
      onValueChange,
      maxWidth = 400,
      className,
      children,
      style,
      delayDuration = 120,
      ...props
    },
    ref,
  ) => {
    const navRef = React.useRef<HTMLElement>(null);
    const composed = useComposedRefs(ref, navRef);
    const [value, setValue] = useControllableState({
      value: valueProp,
      defaultValue,
      onChange: onValueChange,
    });
    const prev = React.useRef(value);

    React.useLayoutEffect(() => {
      const nav = navRef.current;
      const from = prev.current;
      prev.current = value;
      if (!nav || !value) return;
      const trigger = Array.from(nav.querySelectorAll<HTMLElement>('.aui-nm-trigger')).find(
        (t) => t.getAttribute('data-state') === 'open',
      );
      if (!trigger) return;
      const n = nav.getBoundingClientRect();
      const t = trigger.getBoundingClientRect();
      nav.style.setProperty('--aui-nm-w', `${n.width}px`);
      nav.style.setProperty('--aui-nm-cx', `${t.left + t.width / 2 - n.left}px`);
      // switching between open items morphs; a fresh open just appears in place
      nav.toggleAttribute('data-morph', Boolean(from));
    }, [value]);

    return (
      <NavigationMenuPrimitive.Root
        ref={composed}
        value={value}
        onValueChange={setValue}
        delayDuration={delayDuration}
        className={cn('aui-nm', className)}
        style={{ '--aui-nm-maxw': `${maxWidth}px`, ...style } as React.CSSProperties}
        {...props}
      >
        {children}
        <div className="aui-nm-vpw">
          <NavigationMenuPrimitive.Viewport className="aui-nm-vp" />
        </div>
      </NavigationMenuPrimitive.Root>
    );
  },
);
NavigationMenu.displayName = 'NavigationMenu';

/** The bar of triggers and links. */
export const NavigationMenuList = React.forwardRef<
  HTMLUListElement,
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.List>
>(({ className, children, ...props }, ref) => (
  <NavigationMenuPrimitive.List ref={ref} className={cn('aui-nm-list', className)} {...props}>
    {children}
    <NavigationMenuPrimitive.Indicator className="aui-nm-ind" />
  </NavigationMenuPrimitive.List>
));
NavigationMenuList.displayName = 'NavigationMenuList';

/** One entry of the bar: a trigger + content, or a single link. */
export const NavigationMenuItem = NavigationMenuPrimitive.Item;

const Chevron = () => (
  <svg className="aui-nm-chev" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const NavigationMenuTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.Trigger>
>(({ className, children, onKeyDown, ...props }, ref) => (
  <NavigationMenuPrimitive.Trigger
    ref={ref}
    className={cn('aui-nm-trigger', className)}
    onKeyDown={(e) => {
      onKeyDown?.(e);
      // ↓ on a closed trigger opens it and moves into the panel (Radix only enters an open one)
      if (e.defaultPrevented || e.key !== 'ArrowDown') return;
      const trigger = e.currentTarget;
      if (trigger.getAttribute('data-state') === 'open') return;
      e.preventDefault();
      trigger.click();
      window.setTimeout(() => {
        const id = trigger.getAttribute('aria-controls');
        const panel = id ? document.getElementById(id) : null;
        panel
          ?.querySelector<HTMLElement>('a[href], button:not([disabled]), [tabindex="0"]')
          ?.focus();
      }, 60);
    }}
    {...props}
  >
    {children}
    <Chevron />
  </NavigationMenuPrimitive.Trigger>
));
NavigationMenuTrigger.displayName = 'NavigationMenuTrigger';

/** A panel. It renders into the shared viewport and slides in from the direction of travel. */
export const NavigationMenuContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.Content>
>(({ className, ...props }, ref) => (
  <NavigationMenuPrimitive.Content ref={ref} className={cn('aui-nm-pane', className)} {...props} />
));
NavigationMenuContent.displayName = 'NavigationMenuContent';

export interface NavigationMenuLinkProps extends Omit<
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.Link>,
  'title'
> {
  /** Icon tile for a panel row. */
  icon?: React.ReactNode;
  /** Bold first line of a panel row. Without it the link is a plain bar link. */
  title?: React.ReactNode;
  /** Muted second line of a panel row. */
  description?: React.ReactNode;
}

/**
 * A link. In the bar, a plain link (children). In a panel, pass `title` (and `icon`,
 * `description`) for the icon-tile row.
 */
export const NavigationMenuLink = React.forwardRef<HTMLAnchorElement, NavigationMenuLinkProps>(
  ({ className, icon, title, description, children, ...props }, ref) => {
    if (title == null) {
      return (
        <NavigationMenuPrimitive.Link
          ref={ref}
          className={cn('aui-nm-trigger aui-nm-plain', className)}
          {...props}
        >
          {children}
        </NavigationMenuPrimitive.Link>
      );
    }
    return (
      <NavigationMenuPrimitive.Link ref={ref} className={cn('aui-nm-link', className)} {...props}>
        {icon != null ? (
          <span className="aui-nm-tile" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span className="min-w-0">
          <b>{title}</b>
          {description != null ? <span className="aui-nm-desc">{description}</span> : null}
          {children}
        </span>
      </NavigationMenuPrimitive.Link>
    );
  },
);
NavigationMenuLink.displayName = 'NavigationMenuLink';

export interface NavigationMenuFeaturedProps extends Omit<
  React.ComponentPropsWithoutRef<typeof NavigationMenuPrimitive.Link>,
  'title'
> {
  /** Big number or word at the top (e.g. "2.0"). */
  kicker?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
}

/** A foil feature card for a panel; a light sweeps across it on hover. */
export const NavigationMenuFeatured = React.forwardRef<
  HTMLAnchorElement,
  NavigationMenuFeaturedProps
>(({ className, kicker, title, description, ...props }, ref) => (
  <NavigationMenuPrimitive.Link ref={ref} className={cn('aui-nm-feat', className)} {...props}>
    {kicker != null ? <span className="aui-nm-kicker">{kicker}</span> : null}
    <b>{title}</b>
    {description != null ? <span>{description}</span> : null}
  </NavigationMenuPrimitive.Link>
));
NavigationMenuFeatured.displayName = 'NavigationMenuFeatured';

export interface NavigationMenuGridProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Columns of link rows. Defaults to 1. */
  columns?: 1 | 2;
}

/** Lays out panel rows in one or two columns. */
export const NavigationMenuGrid = React.forwardRef<HTMLDivElement, NavigationMenuGridProps>(
  ({ className, columns = 1, ...props }, ref) => (
    <div ref={ref} data-columns={columns} className={cn('aui-nm-grid', className)} {...props} />
  ),
);
NavigationMenuGrid.displayName = 'NavigationMenuGrid';
