import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import { scrollTopOf, useScrollListener, type ScrollTarget } from '../../lib/scroll-target';

export interface AppHeaderProps extends React.HTMLAttributes<HTMLElement> {
  /** The scroll container the header sits at the top of (a ref), or the window (default). */
  target?: ScrollTarget;
  /** Slide away while scrolling down, come back on the way up. Defaults to false. */
  hideOnScroll?: boolean;
  /** Scrolled past this, the header turns frosted and shrinks, in px. Defaults to 8. */
  stuckAt?: number;
  /** Below this, the header never hides, in px. Defaults to 140. */
  hideAfter?: number;
}

/**
 * A sticky top bar. Transparent at the top; once the target scrolls, it turns to frosted
 * glass and shrinks from 56px to 44px. It overlays the content (it takes no layout
 * height), so give the content `padding-top: var(--aui-header-h)` (56px) and nothing jumps
 * when it shrinks or hides.
 */
export const AppHeader = React.forwardRef<HTMLElement, AppHeaderProps>(
  (
    { target, hideOnScroll = false, stuckAt = 8, hideAfter = 140, className, onFocus, ...props },
    ref,
  ) => {
    const [stuck, setStuck] = React.useState(false);
    const [hidden, setHidden] = React.useState(false);
    const lastY = React.useRef(0);
    useScrollListener(target, (s) => {
      const y = scrollTopOf(s);
      setStuck(y > stuckAt);
      if (hideOnScroll && y > hideAfter && y - lastY.current > 3) setHidden(true);
      else if (lastY.current - y > 3 || y <= hideAfter) setHidden(false);
      lastY.current = y;
    });
    const isHidden = hideOnScroll && hidden;
    return (
      <header
        ref={ref}
        data-stuck={stuck ? '' : undefined}
        data-hidden={isHidden ? '' : undefined}
        className={cn('aui-ah', className)}
        onFocus={(e) => {
          onFocus?.(e);
          setHidden(false);
        }}
        {...props}
      />
    );
  },
);
AppHeader.displayName = 'AppHeader';

export interface AppHeaderBrandProps extends React.HTMLAttributes<HTMLElement> {
  /** Render the child (for example a link) instead of a span. */
  asChild?: boolean;
  /** The mark before the name. Defaults to a small foil tile. */
  mark?: React.ReactNode;
}

/** The product name with a foil mark; both shrink with the header. */
export const AppHeaderBrand = React.forwardRef<HTMLElement, AppHeaderBrandProps>(
  ({ asChild, mark, className, children, ...props }, ref) => {
    const Comp = asChild ? Slot : 'span';
    return (
      <Comp ref={ref} className={cn('aui-ah-brand', className)} {...props}>
        {asChild ? (
          children
        ) : (
          <>
            {mark ?? <i className="aui-ah-mark" aria-hidden="true" />}
            {children}
          </>
        )}
      </Comp>
    );
  },
);
AppHeaderBrand.displayName = 'AppHeaderBrand';

const NavCtx = React.createContext<{
  value: string;
  select: (v: string) => void;
} | null>(null);

export interface AppHeaderNavProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  'defaultValue' | 'onChange'
> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Accessible name of the nav landmark. Defaults to "Main". */
  label?: string;
}

/** The header's links, with a foil underline that slides to the current one. */
export const AppHeaderNav = React.forwardRef<HTMLElement, AppHeaderNavProps>(
  (
    {
      value: valueProp,
      defaultValue,
      onValueChange,
      label = 'Main',
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const [value, setValue] = useControllableState({
      value: valueProp,
      defaultValue: defaultValue ?? '',
      onChange: onValueChange,
    });
    const navRef = React.useRef<HTMLElement>(null);
    const lineRef = React.useRef<HTMLSpanElement>(null);
    const placed = React.useRef(false);
    const setRefs = useComposedRefs(ref, navRef);

    React.useLayoutEffect(() => {
      const nav = navRef.current;
      const line = lineRef.current;
      if (!nav || !line) return;
      const place = (instant: boolean) => {
        const a = nav.querySelector<HTMLElement>('[aria-current="page"]');
        line.style.opacity = a ? '1' : '0';
        if (!a) return;
        if (instant) line.style.transition = 'none';
        line.style.width = `${Math.max(0, a.offsetWidth - 16)}px`;
        line.style.transform = `translateX(${a.offsetLeft + 8}px)`;
        if (instant) {
          void line.offsetWidth;
          line.style.transition = '';
        }
      };
      place(!placed.current);
      placed.current = true;
      const ro = new ResizeObserver(() => place(true));
      ro.observe(nav);
      return () => ro.disconnect();
    }, [value]);

    const ctx = React.useMemo(() => ({ value, select: setValue }), [value, setValue]);
    return (
      <NavCtx.Provider value={ctx}>
        <nav ref={setRefs} aria-label={label} className={cn('aui-ah-nav', className)} {...props}>
          {children}
          <span ref={lineRef} className="aui-ah-line" aria-hidden="true" />
        </nav>
      </NavCtx.Provider>
    );
  },
);
AppHeaderNav.displayName = 'AppHeaderNav';

export interface AppHeaderNavLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  value: string;
  /** Render the child (for example a router link) instead of an anchor. */
  asChild?: boolean;
}

export const AppHeaderNavLink = React.forwardRef<HTMLAnchorElement, AppHeaderNavLinkProps>(
  ({ value, asChild, className, onClick, ...props }, ref) => {
    const ctx = React.useContext(NavCtx);
    const Comp = asChild ? Slot : 'a';
    return (
      <Comp
        ref={ref}
        aria-current={ctx?.value === value ? 'page' : undefined}
        className={cn('aui-ah-link', className)}
        onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
          onClick?.(e);
          if (!e.defaultPrevented) ctx?.select(value);
        }}
        {...props}
      />
    );
  },
);
AppHeaderNavLink.displayName = 'AppHeaderNavLink';
