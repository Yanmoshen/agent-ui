import * as ToastPrimitive from '@radix-ui/react-toast';
import * as React from 'react';
import { cn } from '../../lib/cn';

/** Wrap your app (or the part that shows toasts) once. */
export const ToastProvider = ToastPrimitive.Provider;
export type ToastProviderProps = ToastPrimitive.ToastProviderProps;

export const ToastViewport = React.forwardRef<
  React.ComponentRef<typeof ToastPrimitive.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    className={cn(
      'fixed right-0 bottom-0 z-[100] m-0 box-border flex max-h-screen w-full max-w-[420px] list-none flex-col items-end gap-2 p-4 outline-none',
      className,
    )}
    {...props}
  />
));
ToastViewport.displayName = 'ToastViewport';

export type ToastProps = React.ComponentPropsWithoutRef<typeof ToastPrimitive.Root>;

/** A frosted dark-glass notice. Compose with ToastIcon, ToastTitle, ToastDescription, ToastAction. */
export const Toast = React.forwardRef<React.ComponentRef<typeof ToastPrimitive.Root>, ToastProps>(
  ({ className, ...props }, ref) => (
    <ToastPrimitive.Root
      ref={ref}
      className={cn(
        'pointer-events-auto relative box-border flex w-fit max-w-full items-center gap-2.5 rounded-card py-2 pr-2 pl-3 font-aui text-[13px] leading-normal',
        'bg-toast text-toast-fg shadow-toast backdrop-blur-[14px] backdrop-saturate-[1.4]',
        'data-[state=closed]:animate-toast-out data-[state=open]:animate-toast-in',
        'data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform data-[swipe=end]:animate-toast-swipe-out data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x)',
        'motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  ),
);
Toast.displayName = 'Toast';

/** Round foil badge at the start of a toast. Defaults to a check mark. */
export const ToastIcon = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, children, ...props }, ref) => (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="toast-icon"
      className={cn(
        'grid size-5 shrink-0 place-items-center rounded-full bg-foil text-on-gold inset-shadow-foil [&_svg]:size-3',
        className,
      )}
      {...props}
    >
      {children ?? (
        <svg
          viewBox="0 0 24 24"
          className="fill-none stroke-current stroke-3 [stroke-linecap:round] [stroke-linejoin:round]"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      )}
    </span>
  ),
);
ToastIcon.displayName = 'ToastIcon';

export const ToastTitle = React.forwardRef<
  React.ComponentRef<typeof ToastPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Title ref={ref} className={cn('min-w-0 font-[550]', className)} {...props} />
));
ToastTitle.displayName = 'ToastTitle';

export const ToastDescription = React.forwardRef<
  React.ComponentRef<typeof ToastPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Description
    ref={ref}
    className={cn('min-w-0 text-xs text-toast-fg/70', className)}
    {...props}
  />
));
ToastDescription.displayName = 'ToastDescription';

const toastButton =
  'inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control border-0 bg-transparent px-2.5 font-aui text-xs leading-none font-[550] whitespace-nowrap text-gold-light outline-none transition-colors duration-180 hover:bg-white/8 hover:text-[#fff1c8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light [&_svg]:size-3.5';

export const ToastAction = React.forwardRef<
  React.ComponentRef<typeof ToastPrimitive.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Action>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Action ref={ref} className={cn(toastButton, className)} {...props} />
));
ToastAction.displayName = 'ToastAction';

export const ToastClose = React.forwardRef<
  React.ComponentRef<typeof ToastPrimitive.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Close>
>(({ className, children, ...props }, ref) => (
  <ToastPrimitive.Close
    ref={ref}
    aria-label={props['aria-label'] ?? 'Close'}
    className={cn(toastButton, 'w-7 px-0 text-toast-fg/60 hover:text-toast-fg', className)}
    {...props}
  >
    {children ?? (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="fill-none stroke-current stroke-2 [stroke-linecap:round]"
      >
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    )}
  </ToastPrimitive.Close>
));
ToastClose.displayName = 'ToastClose';
