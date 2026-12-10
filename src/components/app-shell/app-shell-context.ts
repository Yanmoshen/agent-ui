import * as React from 'react';

export type AppShellMode = 'desktop' | 'tablet' | 'phone';

export interface AppShellContextValue {
  mode: AppShellMode;
  /** The navbar shows as the icon rail. */
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  /** The shell element (the phone drawer is portalled into it). */
  shell: HTMLElement | null;
  navId: string;
  /** The aside column is closed (hidden, or not desktop). */
  asideHidden: boolean;
  /** Labels for the burger and the drawer. */
  labels: AppShellLabels;
}

export interface AppShellLabels {
  /** Burger button. Defaults to "Open navigation". */
  openNav: string;
  /** Burger button while the drawer is open. Defaults to "Close navigation". */
  closeNav: string;
  /** Name of the drawer. Defaults to "Navigation". */
  drawer: string;
}

export const AppShellContext = React.createContext<AppShellContextValue | null>(null);

/** The surrounding AppShell's layout state (null outside one). */
export function useAppShell() {
  return React.useContext(AppShellContext);
}

/** Set inside a navigation drawer, so a Sidebar there renders expanded and closes on pick. */
export const InDrawerContext = React.createContext<null | { close: () => void }>(null);
