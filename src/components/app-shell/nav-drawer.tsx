import * as React from 'react';
import { cn } from '../../lib/cn';
import { useReturnFocus } from '../../lib/use-return-focus';
import { Drawer, DrawerContent, DrawerTitle } from '../drawer/drawer';
import { InDrawerContext } from './app-shell-context';

/** Internal: navigation in a left Drawer (AppShell on phones, or `<Sidebar drawer>`). */
export function NavDrawer({
  open,
  onOpenChange,
  container,
  label,
  width,
  id,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Portal into this element (the shell) instead of the page. */
  container?: HTMLElement | null;
  label: string;
  width?: number;
  id?: string;
  children: React.ReactNode;
}) {
  const ctx = React.useMemo(() => ({ close: () => onOpenChange(false) }), [onOpenChange]);
  const contained = !!container;
  // opened by a burger (no Radix Trigger): give focus back to it on close
  const returnFocus = useReturnFocus();
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        id={id}
        side="left"
        container={container}
        aria-describedby={undefined}
        onOpenAutoFocus={() => returnFocus.capture()}
        onCloseAutoFocus={(e) => returnFocus.restore(e)}
        className={cn('aui-nav-drawer', contained && 'aui-nav-drawer-in')}
        overlayClassName={cn(contained && 'aui-nav-scrim-in')}
        style={width ? ({ '--aui-nav-drawer-w': `${width}px` } as React.CSSProperties) : undefined}
      >
        <DrawerTitle className="sr-only">{label}</DrawerTitle>
        <InDrawerContext.Provider value={ctx}>{children}</InDrawerContext.Provider>
      </DrawerContent>
    </Drawer>
  );
}
