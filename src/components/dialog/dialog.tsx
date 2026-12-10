import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { cn } from '../../lib/cn';
import { useReturnFocus } from '../../lib/use-return-focus';
import { useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import { useScrollGutter } from '../../lib/use-scroll-gutter';
import { CloseButton } from '../close-button/close-button';

type Point = { x: number; y: number };
interface DialogContextValue {
  /** Remember the center of the element that opened the dialog (viewport px). */
  setOrigin: (p: Point) => void;
  /** Read and forget it. */
  takeOrigin: () => Point | null;
}
const DialogContext = React.createContext<DialogContextValue | null>(null);

export interface DialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Defaults to true: focus is trapped and the page behind is inert. */
  modal?: boolean;
  children?: React.ReactNode;
}

/**
 * A general dialog (Radix Dialog). It zooms out of the element that opened it and back into
 * it on close. Clicking the scrim, Esc or the close button closes it; focus is trapped while
 * open and returns to the trigger afterwards. For a decision the user must make, use
 * AlertDialog instead.
 */
export function Dialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  modal = true,
  children,
}: DialogProps) {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const origin = React.useRef<Point | null>(null);
  const ctx = React.useMemo<DialogContextValue>(
    () => ({
      setOrigin: (p) => {
        origin.current = p;
      },
      takeOrigin: () => {
        const p = origin.current;
        origin.current = null;
        return p;
      },
    }),
    [],
  );
  return (
    <DialogContext.Provider value={ctx}>
      <DialogPrimitive.Root open={open} onOpenChange={setOpen} modal={modal}>
        {children}
      </DialogPrimitive.Root>
    </DialogContext.Provider>
  );
}

const centerOf = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/** Opens the dialog and marks where it grows from. Use `asChild` to keep your own button. */
export const DialogTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Trigger>
>(({ onClick, ...props }, ref) => {
  const ctx = React.useContext(DialogContext);
  return (
    <DialogPrimitive.Trigger
      ref={ref}
      onClick={(e) => {
        onClick?.(e);
        ctx?.setOrigin(centerOf(e.currentTarget));
      }}
      {...props}
    />
  );
});
DialogTrigger.displayName = 'DialogTrigger';

export const DialogClose = DialogPrimitive.Close;

const Gutter = () => {
  useScrollGutter(true);
  return null;
};

export interface DialogContentProps extends React.ComponentPropsWithoutRef<
  typeof DialogPrimitive.Content
> {
  /** Panel width (capped to the viewport). Defaults to 440. */
  width?: number | string;
  /** Class for the scrim. */
  overlayClassName?: string;
}

/** Scrim + panel. Compose DialogHeader, DialogBody and DialogFooter inside. */
export const DialogContent = React.forwardRef<HTMLDivElement, DialogContentProps>(
  (
    {
      width = 440,
      overlayClassName,
      className,
      style,
      children,
      onOpenAutoFocus,
      onCloseAutoFocus,
      ...props
    },
    ref,
  ) => {
    const ctx = React.useContext(DialogContext);
    const returnFocus = useReturnFocus();
    // the panel mounts inside a Portal (one render after opening), so track the element
    // itself: the origin is set each time a new panel mounts, still before the first paint
    const panel = React.useRef<HTMLDivElement | null>(null);
    const [mounts, setMounts] = React.useState(0);
    const track = React.useCallback((el: HTMLDivElement | null) => {
      panel.current = el;
      if (el) setMounts((n) => n + 1);
    }, []);
    const composed = useComposedRefs<HTMLDivElement>(ref, track);

    // Grow from the trigger: transform-origin = its center, in panel coordinates. Read once,
    // on open, before the first frame. Without a recorded trigger, use the focused element.
    React.useLayoutEffect(() => {
      const el = panel.current;
      if (!el) return;
      let o = ctx?.takeOrigin() ?? null;
      const active = document.activeElement;
      if (!o && active && active !== document.body && !el.contains(active)) o = centerOf(active);
      if (!o) return;
      const r = el.getBoundingClientRect(); // scaled around its center, so the center is true
      const left = r.left + r.width / 2 - el.offsetWidth / 2;
      const top = r.top + r.height / 2 - el.offsetHeight / 2;
      el.style.transformOrigin = `${Math.round(o.x - left)}px ${Math.round(o.y - top)}px`;
    }, [ctx, mounts]);

    return (
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={cn('aui-scrim', overlayClassName)} />
        <DialogPrimitive.Content
          ref={composed}
          className={cn('aui-dlg', className)}
          style={{
            ['--aui-dlg-w' as string]: typeof width === 'number' ? `${width}px` : width,
            ...style,
          }}
          onOpenAutoFocus={(e) => {
            returnFocus.capture();
            onOpenAutoFocus?.(e);
          }}
          onCloseAutoFocus={(e) => {
            onCloseAutoFocus?.(e);
            if (!e.defaultPrevented) returnFocus.restore(e);
          }}
          {...props}
        >
          <Gutter />
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    );
  },
);
DialogContent.displayName = 'DialogContent';

export interface DialogHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Hide the close button. */
  hideClose?: boolean;
  /** Accessible name of the close button. Defaults to "Close". */
  closeLabel?: string;
}

/** Title row with a close button. Put a DialogTitle inside. */
export const DialogHeader = React.forwardRef<HTMLDivElement, DialogHeaderProps>(
  ({ hideClose, closeLabel = 'Close', className, children, ...props }, ref) => (
    <div ref={ref} className={cn('aui-dlg-head', className)} {...props}>
      <div className="aui-dlg-headtext">{children}</div>
      {hideClose ? null : (
        <DialogPrimitive.Close asChild>
          <CloseButton aria-label={closeLabel} />
        </DialogPrimitive.Close>
      )}
    </div>
  ),
);
DialogHeader.displayName = 'DialogHeader';

export const DialogTitle = React.forwardRef<
  HTMLHeadingElement,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title ref={ref} className={cn('aui-dlg-title', className)} {...props} />
));
DialogTitle.displayName = 'DialogTitle';

export const DialogDescription = React.forwardRef<
  HTMLParagraphElement,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description ref={ref} className={cn('aui-dlg-desc', className)} {...props} />
));
DialogDescription.displayName = 'DialogDescription';

export interface DialogBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Called with how far the body has been read (0…100) as it scrolls. A DialogProgress in
   * the same dialog follows it on its own.
   */
  onReadProgress?: (percent: number) => void;
}

/** The dialog's content. Long content scrolls here, between a fixed header and footer. */
export const DialogBody = React.forwardRef<HTMLDivElement, DialogBodyProps>(
  ({ onReadProgress, onScroll, className, ...props }, ref) => {
    const inner = React.useRef<HTMLDivElement>(null);
    const composed = useComposedRefs(ref, inner);
    const report = (el: HTMLElement) => {
      const max = el.scrollHeight - el.clientHeight;
      const p = max > 0 ? Math.min(100, (el.scrollTop / max) * 100) : 100;
      el.closest<HTMLElement>('.aui-dlg')?.style.setProperty('--aui-rp', p.toFixed(1));
      onReadProgress?.(p);
    };
    const reportRef = React.useRef(report);
    React.useLayoutEffect(() => {
      reportRef.current = report;
    });
    React.useEffect(() => {
      if (inner.current) reportRef.current(inner.current);
    }, []);
    return (
      <div
        ref={composed}
        className={cn('aui-dlg-body', className)}
        onScroll={(e) => {
          onScroll?.(e);
          report(e.currentTarget);
        }}
        {...props}
      />
    );
  },
);
DialogBody.displayName = 'DialogBody';

/** A reading-progress bar under the header; it follows the DialogBody's scroll. */
export const DialogProgress = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} role="presentation" className={cn('aui-rp aui-dlg-rp', className)} {...props}>
    <i />
  </div>
));
DialogProgress.displayName = 'DialogProgress';

export const DialogFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('aui-dlg-foot', className)} {...props} />
  ),
);
DialogFooter.displayName = 'DialogFooter';
