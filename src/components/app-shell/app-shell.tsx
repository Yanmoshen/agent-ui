import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import { ScrollArea, type ScrollAreaProps } from '../scroll-area/scroll-area';
import {
  AppShellContext,
  useAppShell,
  type AppShellContextValue,
  type AppShellLabels,
  type AppShellMode,
} from './app-shell-context';
import { NavDrawer } from './nav-drawer';

export { useAppShell, type AppShellMode, type AppShellLabels };

/** Container widths (px) below which the shell switches mode. */
export interface AppShellBreakpoints {
  /** Below this: the navbar folds into the rail and the aside hides. Defaults to 1024. */
  tablet: number;
  /** Below this: the navbar becomes a drawer behind a burger. Defaults to 640. */
  phone: number;
}

export interface AppShellProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Navbar width, in px. Defaults to 220. */
  navbarWidth?: number;
  /** Navbar width as an icon rail, in px. Defaults to 54. */
  railWidth?: number;
  /** Aside width, in px. Defaults to 260. */
  asideWidth?: number;
  /** Header height, in px. Defaults to 56. */
  headerHeight?: number;
  /** Width of the phone drawer, in px. Defaults to 260. */
  drawerWidth?: number;
  /** Height of the shell (px or a CSS length). Defaults to `100dvh`. */
  height?: number | string;
  /** Where the modes switch, by the shell's own width. */
  breakpoints?: Partial<AppShellBreakpoints>;
  /** Force a mode instead of measuring. */
  mode?: AppShellMode;
  onModeChange?: (mode: AppShellMode) => void;
  /** Show the navbar column. Defaults to true. */
  navbarVisible?: boolean;
  /** Show the aside column (desktop only). Defaults to true. */
  asideVisible?: boolean;
  /** Desktop navbar as the icon rail (controlled). Tablets always start as the rail. */
  navbarCollapsed?: boolean;
  defaultNavbarCollapsed?: boolean;
  onNavbarCollapsedChange?: (collapsed: boolean) => void;
  /** Phone drawer open state (controlled). */
  drawerOpen?: boolean;
  defaultDrawerOpen?: boolean;
  onDrawerOpenChange?: (open: boolean) => void;
  labels?: Partial<AppShellLabels>;
}

const defaultLabels: AppShellLabels = {
  openNav: 'Open navigation',
  closeNav: 'Close navigation',
  drawer: 'Navigation',
};

const modeFor = (w: number, bp: AppShellBreakpoints): AppShellMode =>
  w < bp.phone ? 'phone' : w < bp.tablet ? 'tablet' : 'desktop';

/**
 * A full page frame: a frosted header, a navbar (usually a Sidebar), the main area and an
 * optional aside, on one CSS grid whose columns ease when panels open or close. It follows
 * its own width: on tablets the navbar folds into the icon rail and the aside hides; on
 * phones the navbar becomes a drawer behind a burger (scrim, Esc to close).
 */
export const AppShell = React.forwardRef<HTMLDivElement, AppShellProps>(
  (
    {
      navbarWidth = 220,
      railWidth = 54,
      asideWidth = 260,
      headerHeight = 56,
      drawerWidth = 260,
      height = '100dvh',
      breakpoints,
      mode: modeProp,
      onModeChange,
      navbarVisible = true,
      asideVisible = true,
      navbarCollapsed,
      defaultNavbarCollapsed = false,
      onNavbarCollapsedChange,
      drawerOpen: drawerOpenProp,
      defaultDrawerOpen = false,
      onDrawerOpenChange,
      labels: labelsProp,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const [shell, setShell] = React.useState<HTMLDivElement | null>(null);
    const setRefs = React.useCallback(
      (n: HTMLDivElement | null) => {
        setShell(n);
        if (typeof ref === 'function') ref(n);
        else if (ref) ref.current = n;
      },
      [ref],
    );
    const tablet = breakpoints?.tablet ?? 1024;
    const phone = breakpoints?.phone ?? 640;
    // null until the shell has been measured once (the first paint lays out as desktop)
    const [measured, setMeasured] = React.useState<AppShellMode | null>(null);
    const mode = modeProp ?? measured ?? 'desktop';
    const known = modeProp !== undefined || measured !== null;
    const onModeRef = React.useRef(onModeChange);
    React.useLayoutEffect(() => {
      onModeRef.current = onModeChange;
    });

    // the shell's own width picks the mode: read once on mount, then on resize
    React.useLayoutEffect(() => {
      if (!shell || modeProp) return;
      const bp = { tablet, phone };
      const apply = (w: number) => setMeasured(modeFor(w, bp));
      apply(shell.clientWidth);
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver((entries) => {
        const e = entries[entries.length - 1];
        if (!e) return;
        const w = e.borderBoxSize?.[0]?.inlineSize ?? e.contentRect.width;
        apply(w);
      });
      ro.observe(shell);
      return () => ro.disconnect();
    }, [shell, modeProp, tablet, phone]);

    const lastMode = React.useRef(mode);
    React.useEffect(() => {
      if (lastMode.current === mode) return;
      lastMode.current = mode;
      onModeRef.current?.(mode);
    }, [mode]);

    const [deskCollapsed, setDeskCollapsed] = useControllableState({
      value: navbarCollapsed,
      defaultValue: defaultNavbarCollapsed,
      onChange: onNavbarCollapsedChange,
    });
    // on tablets the rail is the default; the trigger can still open it until the mode changes
    const [tabletOpen, setTabletOpen] = React.useState(false);
    const [drawerOpen, setDrawerOpen] = useControllableState({
      value: drawerOpenProp,
      defaultValue: defaultDrawerOpen,
      onChange: onDrawerOpenChange,
    });
    const [prevMode, setPrevMode] = React.useState(mode);
    if (prevMode !== mode) {
      setPrevMode(mode);
      setTabletOpen(false);
    }
    // the drawer only exists on phones; wait for the first measurement so a drawer that is
    // open on mount (on a phone) is not closed by the provisional desktop mode
    React.useEffect(() => {
      if (known && mode !== 'phone' && drawerOpen) setDrawerOpen(false);
    }, [known, mode, drawerOpen, setDrawerOpen]);

    const collapsed = mode === 'tablet' ? !tabletOpen : mode === 'desktop' ? deskCollapsed : false;
    const setCollapsed = React.useCallback(
      (v: boolean) => {
        if (mode === 'tablet') setTabletOpen(!v);
        else setDeskCollapsed(v);
      },
      [mode, setDeskCollapsed],
    );

    const navId = React.useId();
    const labelsKey = JSON.stringify({ ...defaultLabels, ...labelsProp });
    const labels = React.useMemo(() => JSON.parse(labelsKey) as AppShellLabels, [labelsKey]);
    const nw = !navbarVisible || mode === 'phone' ? 0 : collapsed ? railWidth : navbarWidth;
    const aw = !asideVisible || mode !== 'desktop' ? 0 : asideWidth;
    const asideHidden = aw === 0;
    const ctx = React.useMemo<AppShellContextValue>(
      () => ({
        mode,
        collapsed,
        setCollapsed,
        drawerOpen,
        setDrawerOpen,
        shell,
        navId,
        asideHidden,
        labels,
      }),
      [mode, collapsed, setCollapsed, drawerOpen, setDrawerOpen, shell, navId, asideHidden, labels],
    );

    return (
      <AppShellContext.Provider value={ctx}>
        <div
          ref={setRefs}
          data-mode={mode}
          data-collapsed={collapsed ? '' : undefined}
          data-drawer-open={mode === 'phone' && drawerOpen ? '' : undefined}
          className={cn('aui-shell', className)}
          style={
            {
              '--aui-shell-nw': `${nw}px`,
              '--aui-shell-aw': `${aw}px`,
              '--aui-shell-aside': `${asideWidth}px`,
              '--aui-shell-hh': `${headerHeight}px`,
              '--aui-nav-drawer-w': `${drawerWidth}px`,
              height: typeof height === 'number' ? `${height}px` : height,
              ...style,
            } as React.CSSProperties
          }
          {...props}
        >
          {children}
        </div>
      </AppShellContext.Provider>
    );
  },
);
AppShell.displayName = 'AppShell';

function useShell(part: string) {
  const ctx = useAppShell();
  if (!ctx) throw new Error(`${part} must be used inside <AppShell>`);
  return ctx;
}

/** The frosted top bar, across the whole shell. */
export const AppShellHeader = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, ...props }, ref) => (
    <header ref={ref} className={cn('aui-shell-header', className)} {...props} />
  ),
);
AppShellHeader.displayName = 'AppShellHeader';

/** Opens the navbar drawer on phones; takes no room in other modes. */
export const AppShellBurger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, onClick, ...props }, ref) => {
  const s = useShell('AppShellBurger');
  const phoneMode = s.mode === 'phone';
  return (
    <button
      ref={ref}
      type="button"
      aria-label={s.drawerOpen ? s.labels.closeNav : s.labels.openNav}
      aria-expanded={phoneMode ? s.drawerOpen : undefined}
      aria-controls={phoneMode && s.drawerOpen ? s.navId : undefined}
      aria-hidden={phoneMode ? undefined : true}
      tabIndex={phoneMode ? undefined : -1}
      data-shown={phoneMode ? '' : undefined}
      className={cn('aui-shell-burger', className)}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) s.setDrawerOpen(!s.drawerOpen);
      }}
      {...props}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    </button>
  );
});
AppShellBurger.displayName = 'AppShellBurger';

/**
 * The navbar column (put a Sidebar in it). On phones its content moves into a left drawer
 * inside the shell, below the header.
 */
export const AppShellNavbar = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
  const s = useShell('AppShellNavbar');
  if (s.mode === 'phone') {
    return (
      <>
        <div ref={ref} className={cn('aui-shell-nav', className)} data-empty="" {...props} />
        <NavDrawer
          id={s.navId}
          open={s.drawerOpen}
          onOpenChange={s.setDrawerOpen}
          container={s.shell}
          label={s.labels.drawer}
        >
          {children}
        </NavDrawer>
      </>
    );
  }
  return (
    <div ref={ref} id={s.navId} className={cn('aui-shell-nav', className)} {...props}>
      {children}
    </div>
  );
});
AppShellNavbar.displayName = 'AppShellNavbar';

export interface AppShellMainProps extends React.HTMLAttributes<HTMLElement> {
  /** Scroll inside a ScrollArea (gold bars). Defaults to true. */
  scroll?: boolean;
  /** Props for that ScrollArea. */
  scrollAreaProps?: Omit<ScrollAreaProps, 'children'>;
  /** Class for the scrolling element (put padding here). */
  viewportClassName?: string;
}

/** The main region (a `main` landmark); it scrolls on its own. */
export const AppShellMain = React.forwardRef<HTMLElement, AppShellMainProps>(
  ({ scroll = true, scrollAreaProps, viewportClassName, className, children, ...props }, ref) => (
    <main ref={ref} className={cn('aui-shell-main', className)} {...props}>
      {scroll ? (
        <ScrollArea
          className="aui-shell-scroll"
          viewportClassName={viewportClassName}
          {...scrollAreaProps}
        >
          {children}
        </ScrollArea>
      ) : (
        children
      )}
    </main>
  ),
);
AppShellMain.displayName = 'AppShellMain';

/**
 * The right panel (a `complementary` landmark). Its content keeps its width while the column
 * opens or closes, so nothing reflows mid-way; hidden, it leaves the tab order.
 */
export const AppShellAside = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, children, ...props }, ref) => {
    const hidden = useShell('AppShellAside').asideHidden;
    return (
      <aside
        ref={ref}
        className={cn('aui-shell-aside', className)}
        inert={hidden || undefined}
        data-hidden={hidden ? '' : undefined}
        {...props}
      >
        <div className="aui-shell-aside-in">{children}</div>
      </aside>
    );
  },
);
AppShellAside.displayName = 'AppShellAside';
