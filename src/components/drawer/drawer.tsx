import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import { useScrollGutter } from '../../lib/use-scroll-gutter';
import { CloseButton } from '../close-button/close-button';

export type DrawerSide = 'right' | 'left' | 'bottom';

interface DrawerContextValue {
  setOpen: (open: boolean) => void;
}
const DrawerContext = React.createContext<DrawerContextValue | null>(null);

export interface DrawerProps {
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  /** Called when the drawer asks to open or close. */
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

/** A side panel over a blurred scrim (Radix Dialog): focus is trapped and restored, Esc closes. */
export function Drawer({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
}: DrawerProps) {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const ctx = React.useMemo(() => ({ setOpen }), [setOpen]);
  return (
    <DrawerContext.Provider value={ctx}>
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        {children}
      </DialogPrimitive.Root>
    </DrawerContext.Provider>
  );
}

/** The element that opens the drawer. Use `asChild` to keep your own button. */
export const DrawerTrigger = DialogPrimitive.Trigger;
/** Closes the drawer. Use `asChild` to wrap your own button. */
export const DrawerClose = DialogPrimitive.Close;

export interface DrawerContentProps extends React.ComponentPropsWithoutRef<
  typeof DialogPrimitive.Content
> {
  /**
   * `right` (default) and `left`: floating panels inset 8px with 14px corners. `bottom`: a
   * sheet with a drag handle; drag it down past ~30% of its height to dismiss.
   */
  side?: DrawerSide;
  /** Class for the scrim. */
  overlayClassName?: string;
  /** Share of the sheet's height a drag must pass to dismiss it. Defaults to 0.3. */
  dragThreshold?: number;
  /** Portal the scrim and panel into this element instead of `document.body`. */
  container?: HTMLElement | null;
}

const Gutter = () => {
  useScrollGutter(true);
  return null;
};

/**
 * Scrim + panel. Compose `DrawerHeader`, `DrawerBody` (scrolls) and `DrawerFooter` inside; the
 * header and footer stay fixed. Focus moves to the panel on open and back to the trigger on
 * close.
 */
export const DrawerContent = React.forwardRef<HTMLDivElement, DrawerContentProps>(
  (
    {
      side = 'right',
      overlayClassName,
      dragThreshold = 0.3,
      container,
      className,
      children,
      onOpenAutoFocus,
      ...props
    },
    ref,
  ) => {
    const ctx = React.useContext(DrawerContext);
    const panelRef = React.useRef<HTMLDivElement>(null);
    const overlayRef = React.useRef<HTMLDivElement>(null);
    const composed = useComposedRefs(ref, panelRef);
    const drag = React.useRef<{ y0: number; h: number; dy: number } | null>(null);

    // Dragging writes styles straight to the panel (no re-render). The height is read once,
    // when the drag starts.
    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      const panel = panelRef.current;
      if (!panel || e.button !== 0) return;
      drag.current = { y0: e.clientY, h: panel.offsetHeight, dy: 0 };
      panel.setAttribute('data-dragging', '');
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const d = drag.current;
      const panel = panelRef.current;
      if (!d || !panel) return;
      d.dy = Math.max(0, e.clientY - d.y0);
      panel.style.transform = `translateY(${d.dy}px)`;
      if (overlayRef.current) {
        overlayRef.current.style.opacity = String(1 - Math.min(1, d.dy / d.h) * 0.8);
      }
    };
    const onPointerEnd = () => {
      const d = drag.current;
      const panel = panelRef.current;
      drag.current = null;
      if (!d || !panel) return;
      panel.removeAttribute('data-dragging');
      if (d.dy > d.h * dragThreshold) {
        // leave the offsets in place: the exit animation continues from here
        ctx?.setOpen(false);
        return;
      }
      panel.style.transform = '';
      if (overlayRef.current) overlayRef.current.style.opacity = '';
    };

    return (
      <DialogPrimitive.Portal container={container}>
        <DialogPrimitive.Overlay
          ref={overlayRef}
          data-drawer=""
          className={cn('aui-scrim', overlayClassName)}
        />
        <DialogPrimitive.Content
          ref={composed}
          data-side={side}
          className={cn('aui-drawer', className)}
          onOpenAutoFocus={(e) => {
            onOpenAutoFocus?.(e);
            if (e.defaultPrevented) return;
            e.preventDefault();
            panelRef.current?.focus();
          }}
          {...props}
        >
          <Gutter />
          {side === 'bottom' ? (
            <div
              className="aui-drawer-handle"
              aria-hidden="true"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
            >
              <span />
            </div>
          ) : null}
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    );
  },
);
DrawerContent.displayName = 'DrawerContent';

export interface DrawerHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Hide the × button. */
  hideClose?: boolean;
  /** Name of the × button. Defaults to "Close". */
  closeLabel?: string;
}

/** Fixed top row: put a `DrawerTitle` in it; an × button closes the drawer. */
export const DrawerHeader = React.forwardRef<HTMLDivElement, DrawerHeaderProps>(
  ({ className, children, hideClose = false, closeLabel = 'Close', ...props }, ref) => (
    <div ref={ref} className={cn('aui-drawer-head', className)} {...props}>
      {children}
      {hideClose ? null : (
        <DialogPrimitive.Close asChild>
          <CloseButton shape="square" size="sm" aria-label={closeLabel} />
        </DialogPrimitive.Close>
      )}
    </div>
  ),
);
DrawerHeader.displayName = 'DrawerHeader';

export const DrawerTitle = React.forwardRef<
  HTMLHeadingElement,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title ref={ref} className={cn('aui-drawer-title', className)} {...props} />
));
DrawerTitle.displayName = 'DrawerTitle';

export const DrawerDescription = React.forwardRef<
  HTMLParagraphElement,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description ref={ref} className={cn('aui-drawer-desc', className)} {...props} />
));
DrawerDescription.displayName = 'DrawerDescription';

/** The scrolling middle. */
export const DrawerBody = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('aui-drawer-body', className)} {...props} />
  ),
);
DrawerBody.displayName = 'DrawerBody';

/** Fixed bottom row for actions. */
export const DrawerFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('aui-drawer-foot', className)} {...props} />
  ),
);
DrawerFooter.displayName = 'DrawerFooter';
