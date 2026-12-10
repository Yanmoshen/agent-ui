import * as React from 'react';
import { cn } from '../../lib/cn';
import { Collapse } from '../../lib/collapse';
import { prefersReducedMotion } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import { InDrawerContext, useAppShell } from '../app-shell/app-shell-context';
import { NavDrawer } from '../app-shell/nav-drawer';
import { ScrollArea } from '../scroll-area/scroll-area';
import { Tooltip } from '../tooltip/tooltip';

export interface SidebarLabels {
  /** Trigger, expanded. Defaults to "Collapse". */
  collapse: string;
  /** Trigger, collapsed. Defaults to "Expand". */
  expand: string;
  /** Name of the navigation landmark. Defaults to "Main". */
  nav: string;
  /** Name of the drawer (with `drawer`). Defaults to "Navigation". */
  drawer: string;
}

const defaultLabels: SidebarLabels = {
  collapse: 'Collapse',
  expand: 'Expand',
  nav: 'Main',
  drawer: 'Navigation',
};

interface SidebarContextValue {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  value: string | undefined;
  setValue: (v: string) => void;
  labels: SidebarLabels;
  id: string;
  closeDrawer?: () => void;
}

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

function useSidebar(part: string) {
  const ctx = React.useContext(SidebarContext);
  if (!ctx) throw new Error(`${part} must be used inside <Sidebar>`);
  return ctx;
}

export interface SidebarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'defaultValue'> {
  /** Icon rail mode (controlled). */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** The active item's `value` (controlled). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Width when expanded, in px. Defaults to 220. */
  width?: number;
  /** Width of the icon rail, in px. Defaults to 54. */
  collapsedWidth?: number;
  /**
   * Toggle with Ctrl/⌘ + this key (ignored while typing in a field). `true` means `b`.
   * Off by default.
   */
  shortcut?: boolean | string;
  /** Render as a left Drawer instead (small screens). AppShell does this for you on phones. */
  drawer?: boolean;
  /** With `drawer`: open state. */
  drawerOpen?: boolean;
  onDrawerOpenChange?: (open: boolean) => void;
  labels?: Partial<SidebarLabels>;
}

/** Remembers where the active highlight was drawn before an update, then glides it over. */
class HighlightGlide extends React.Component<{
  value: string | undefined;
  collapsed: boolean;
  root: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
}> {
  getSnapshotBeforeUpdate(prev: { value: string | undefined }) {
    if (prev.value === this.props.value) return null;
    const hl = this.props.root.current?.querySelector('.aui-sb-hl');
    return hl ? hl.getBoundingClientRect() : null;
  }
  componentDidUpdate(_p: unknown, _s: unknown, snap: DOMRect | null) {
    if (!snap || prefersReducedMotion()) return;
    const hl = this.props.root.current?.querySelector<HTMLElement>('.aui-sb-hl');
    if (!hl || typeof hl.animate !== 'function') return;
    const b = hl.getBoundingClientRect();
    if (!b.width || !snap.width) return;
    hl.animate(
      [
        {
          transform: `translate(${snap.left - b.left}px, ${snap.top - b.top}px)`,
          width: `${snap.width}px`,
          height: `${snap.height}px`,
        },
        { transform: 'none', width: `${b.width}px`, height: `${b.height}px` },
      ],
      { duration: 420, easing: 'cubic-bezier(.34,1.3,.64,1)' },
    );
  }
  render() {
    return this.props.children;
  }
}

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable ||
    !!t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));

/**
 * App navigation that folds into a 54px icon rail. The width eases, labels fade and slide,
 * the gold highlight glides to the active item; in the rail, items get tooltips and badges
 * turn into small gold dots. Inside an AppShell it follows the shell (rail on tablets,
 * drawer on phones).
 */
export const Sidebar = React.forwardRef<HTMLDivElement, SidebarProps>(
  (
    {
      collapsed: collapsedProp,
      defaultCollapsed = false,
      onCollapsedChange,
      value: valueProp,
      defaultValue,
      onValueChange,
      width = 220,
      collapsedWidth = 54,
      shortcut = false,
      drawer = false,
      drawerOpen,
      onDrawerOpenChange,
      labels: labelsProp,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const shell = useAppShell();
    const inDrawer = React.useContext(InDrawerContext);
    const labelsKey = JSON.stringify({ ...defaultLabels, ...shell?.labels, ...labelsProp });
    const labels = React.useMemo(() => JSON.parse(labelsKey) as SidebarLabels, [labelsKey]);
    const [ownCollapsed, setOwnCollapsed] = useControllableState({
      value: collapsedProp,
      defaultValue: defaultCollapsed,
      onChange: onCollapsedChange,
    });
    const [value, setValue] = useControllableState<string | undefined>({
      value: valueProp,
      defaultValue,
      onChange: onValueChange as ((v: string | undefined) => void) | undefined,
    });
    const [ownDrawerOpen, setOwnDrawerOpen] = useControllableState({
      value: drawerOpen,
      defaultValue: false,
      onChange: onDrawerOpenChange,
    });

    const collapsed = inDrawer || drawer ? false : shell ? shell.collapsed : ownCollapsed;
    const setCollapsed = shell && !inDrawer ? shell.setCollapsed : setOwnCollapsed;
    const id = React.useId();
    const root = React.useRef<HTMLDivElement | null>(null);
    const setRefs = React.useCallback(
      (n: HTMLDivElement | null) => {
        root.current = n;
        if (typeof ref === 'function') ref(n);
        else if (ref) ref.current = n;
      },
      [ref],
    );

    const collapsedRef = React.useRef(collapsed);
    React.useLayoutEffect(() => {
      collapsedRef.current = collapsed;
    });
    React.useEffect(() => {
      if (!shortcut || drawer || inDrawer) return;
      const key = typeof shortcut === 'string' ? shortcut.toLowerCase() : 'b';
      const onKey = (e: KeyboardEvent) => {
        if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
        if (e.key.toLowerCase() !== key || isTyping(e.target)) return;
        e.preventDefault();
        setCollapsed(!collapsedRef.current);
      };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }, [shortcut, drawer, inDrawer, setCollapsed]);

    const closeOwn = React.useCallback(() => setOwnDrawerOpen(false), [setOwnDrawerOpen]);
    const closeDrawer = inDrawer ? inDrawer.close : drawer ? closeOwn : undefined;
    const ctx = React.useMemo<SidebarContextValue>(
      () => ({
        collapsed,
        setCollapsed,
        value,
        setValue: (v: string) => setValue(v),
        labels,
        id,
        closeDrawer,
      }),
      [collapsed, setCollapsed, value, setValue, id, closeDrawer, labels],
    );

    const body = (
      <SidebarContext.Provider value={ctx}>
        <div
          ref={setRefs}
          id={id}
          data-collapsed={collapsed ? '' : undefined}
          data-in-shell={shell && !inDrawer && !drawer ? '' : undefined}
          className={cn('aui-sb', className)}
          style={
            {
              '--aui-sb-w': `${width}px`,
              '--aui-sb-rail': `${collapsedWidth}px`,
              ...style,
            } as React.CSSProperties
          }
          {...props}
        >
          <HighlightGlide value={value} collapsed={collapsed} root={root}>
            {children}
          </HighlightGlide>
        </div>
      </SidebarContext.Provider>
    );

    if (drawer && !inDrawer) {
      return (
        <NavDrawer
          open={ownDrawerOpen}
          onOpenChange={setOwnDrawerOpen}
          label={labels.drawer}
          width={width}
        >
          {body}
        </NavDrawer>
      );
    }
    return body;
  },
);
Sidebar.displayName = 'Sidebar';

export interface SidebarHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** A logo or mark that stays visible in the rail. */
  icon?: React.ReactNode;
}

/** The top row: a logo and the product name (the name fades out in the rail). */
export const SidebarHeader = React.forwardRef<HTMLDivElement, SidebarHeaderProps>(
  ({ icon, className, children, ...props }, ref) => (
    <div ref={ref} className={cn('aui-sb-head', className)} {...props}>
      {icon ?? <span className="aui-sb-logo" aria-hidden="true" />}
      <span className="aui-sb-label">{children}</span>
    </div>
  ),
);
SidebarHeader.displayName = 'SidebarHeader';

export interface SidebarContentProps extends React.HTMLAttributes<HTMLElement> {
  /** Name of the navigation landmark. Defaults to the Sidebar's `labels.nav` ("Main"). */
  label?: string;
}

/** The scrolling list of items and groups (a `nav` landmark). */
export const SidebarContent = React.forwardRef<HTMLElement, SidebarContentProps>(
  ({ label, className, children, ...props }, ref) => {
    const sb = useSidebar('SidebarContent');
    return (
      <nav
        ref={ref}
        aria-label={label ?? sb.labels.nav}
        className={cn('aui-sb-nav', className)}
        {...props}
      >
        <ScrollArea
          className="aui-sb-scroll"
          viewportClassName="aui-sb-vp"
          viewportProps={{ tabIndex: -1 }}
          edges
        >
          <div className="aui-sb-list">{children}</div>
        </ScrollArea>
      </nav>
    );
  },
);
SidebarContent.displayName = 'SidebarContent';

export interface SidebarGroupProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** The small heading. In the rail it becomes a hairline. */
  label: React.ReactNode;
  /** The heading folds the group. Defaults to true. */
  collapsible?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** A labelled set of items that can fold (grid rows 0fr ↔ 1fr, nothing measured). */
export const SidebarGroup = React.forwardRef<HTMLDivElement, SidebarGroupProps>(
  (
    {
      label,
      collapsible = true,
      open: openProp,
      defaultOpen = true,
      onOpenChange,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const [open, setOpen] = useControllableState({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
    });
    const bodyId = React.useId();
    const isOpen = collapsible ? open : true;
    return (
      <div ref={ref} className={cn('aui-sb-group', className)} {...props}>
        {collapsible ? (
          <button
            type="button"
            className="aui-sb-group-head"
            aria-expanded={isOpen}
            aria-controls={bodyId}
            onClick={() => setOpen(!open)}
          >
            <span className="aui-sb-label">{label}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true" className="aui-sb-chev">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        ) : (
          <div className="aui-sb-group-head" data-static="">
            <span className="aui-sb-label">{label}</span>
          </div>
        )}
        <Collapse id={bodyId} open={isOpen} innerClassName="aui-sb-group-body">
          {children}
        </Collapse>
      </div>
    );
  },
);
SidebarGroup.displayName = 'SidebarGroup';

type ItemBase = {
  /** Identifies the item; the Sidebar's `value` marks the active one. */
  value?: string;
  /** Mark active regardless of `value`. */
  active?: boolean;
  icon?: React.ReactNode;
  /** A count or tag after the label; in the rail it becomes a small gold dot. */
  badge?: React.ReactNode;
  /** Rail tooltip. Defaults to the label when it is a string. */
  tooltip?: React.ReactNode;
};

export type SidebarItemProps = ItemBase &
  (
    | ({ href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>)
    | ({ href?: undefined } & React.ButtonHTMLAttributes<HTMLButtonElement>)
  );

/** A navigation entry: a link with `href`, otherwise a button. */
export const SidebarItem = React.forwardRef<HTMLElement, SidebarItemProps>((allProps, ref) => {
  const { value, active, icon, badge, tooltip, className, children, onClick, ...rest } =
    allProps as ItemBase & React.HTMLAttributes<HTMLElement> & { href?: string };
  const sb = useSidebar('SidebarItem');
  const isActive = active ?? (value !== undefined && sb.value === value);
  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (value !== undefined) sb.setValue(value);
    if (sb.closeDrawer) {
      const close = sb.closeDrawer;
      window.setTimeout(close, prefersReducedMotion() ? 0 : 220);
    }
  };
  const inner = (
    <>
      {icon ? (
        <span className="aui-sb-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="aui-sb-label">{children}</span>
      {badge !== undefined && badge !== null ? (
        <>
          <span className="aui-sb-badge aui-sb-label">{badge}</span>
          <i className="aui-sb-dot" aria-hidden="true" />
        </>
      ) : null}
      {isActive ? <span className="aui-sb-hl" aria-hidden="true" /> : null}
    </>
  );
  const common = {
    className: cn('aui-sb-item', className),
    'data-active': isActive ? '' : undefined,
    'aria-current': isActive ? ('page' as const) : undefined,
    onClick: handleClick,
  };
  const el =
    'href' in rest && rest.href !== undefined ? (
      <a
        ref={ref as React.Ref<HTMLAnchorElement>}
        {...common}
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {inner}
      </a>
    ) : (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        type="button"
        {...common}
        {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
      >
        {inner}
      </button>
    );
  const tip = tooltip ?? (typeof children === 'string' ? children : undefined);
  if (!tip) return el;
  return (
    <Tooltip content={tip} side="right" sideOffset={10} disabled={!sb.collapsed}>
      {el}
    </Tooltip>
  );
});
SidebarItem.displayName = 'SidebarItem';

/** The bottom row (account, settings…). */
export const SidebarFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('aui-sb-foot', className)} {...props} />
  ),
);
SidebarFooter.displayName = 'SidebarFooter';

export interface SidebarTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Show the "Collapse" / "Expand" text next to the chevron. Defaults to true. */
  showLabel?: boolean;
}

/** Folds the Sidebar into the rail and back. */
export const SidebarTrigger = React.forwardRef<HTMLButtonElement, SidebarTriggerProps>(
  ({ showLabel = true, className, onClick, ...props }, ref) => {
    const sb = useSidebar('SidebarTrigger');
    if (sb.closeDrawer) return null;
    const text = sb.collapsed ? sb.labels.expand : sb.labels.collapse;
    return (
      <button
        ref={ref}
        type="button"
        aria-label={text}
        aria-expanded={!sb.collapsed}
        aria-controls={sb.id}
        className={cn('aui-sb-trigger', className)}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented) sb.setCollapsed(!sb.collapsed);
        }}
        {...props}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
        {showLabel ? (
          <span className="aui-sb-label" aria-hidden="true">
            {text}
          </span>
        ) : null}
      </button>
    );
  },
);
SidebarTrigger.displayName = 'SidebarTrigger';
