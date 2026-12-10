import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import { Button } from '../button/button';

export interface PopconfirmProps {
  /** The trigger: one element (e.g. an IconButton). It gets aria-expanded automatically. */
  children: React.ReactElement;
  title: React.ReactNode;
  description?: React.ReactNode;
  /**
   * `danger` (default): an orange warning tile, a red confirm, focus starts on Cancel.
   * `gold`: a foil tile and a solid gold confirm, focus starts on Confirm.
   */
  tone?: 'danger' | 'gold';
  /** Replace the tile icon. */
  icon?: React.ReactNode;
  /** Confirm button text. Defaults to "Confirm". */
  confirmLabel?: React.ReactNode;
  /** Cancel button text. Defaults to "Cancel". */
  cancelLabel?: React.ReactNode;
  /**
   * Runs on confirm. Return a promise to show a busy spinner on the button (same width)
   * until it settles; the bubble closes when it resolves and stays open if it rejects.
   */
  onConfirm?: () => void | Promise<unknown>;
  /** Called when the bubble closes without confirming (Cancel, Esc or a click outside). */
  onCancel?: () => void;
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Preferred side; it flips to the other side when there is no room. Defaults to top. */
  side?: 'top' | 'bottom';
  /** Class for the bubble. */
  className?: string;
}

const WarnIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3.8 2.8 19.5h18.4L12 3.8z" />
    <path d="M12 10v4.5M12 17.2v.01" />
  </svg>
);
const MegaphoneIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
  </svg>
);

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * A small confirm bubble that grows out of its trigger, with the arrow pointing at the
 * trigger's centre (Radix Popover; it flips above or below by space and follows the trigger
 * on scroll and resize). It does not cover the page. Esc and a click outside cancel; Tab
 * stays inside the bubble; focus returns to the trigger when it closes.
 */
export function Popconfirm({
  children,
  title,
  description,
  tone = 'danger',
  icon,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = 'top',
  className,
}: PopconfirmProps) {
  const [open, setOpenState] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [busy, setBusy] = React.useState(false);
  const confirmed = React.useRef(false);
  const cancelRef = React.useRef<HTMLButtonElement>(null);
  const confirmRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();
  const descId = React.useId();

  const setOpen = (next: boolean) => {
    if (next) confirmed.current = false;
    else if (!confirmed.current) onCancel?.();
    setOpenState(next);
  };

  const confirm = async () => {
    if (busy) return;
    const result = onConfirm?.();
    if (result && typeof (result as Promise<unknown>).then === 'function') {
      setBusy(true);
      try {
        await result;
      } catch {
        setBusy(false);
        return;
      }
      setBusy(false);
    }
    confirmed.current = true;
    setOpen(false);
  };

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>{children}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          role="dialog"
          aria-labelledby={titleId}
          aria-describedby={description != null ? descId : undefined}
          side={side}
          sideOffset={10}
          collisionPadding={8}
          arrowPadding={12}
          data-tone={tone}
          className={cn('aui-pcf', className)}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (tone === 'danger' ? cancelRef : confirmRef).current?.focus({ preventScroll: true });
          }}
          onInteractOutside={(e) => {
            if (busy) e.preventDefault();
          }}
          onEscapeKeyDown={(e) => {
            if (busy) e.preventDefault();
          }}
          // keep Tab inside the bubble
          onKeyDown={(e) => {
            if (e.key !== 'Tab') return;
            const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE));
            if (!items.length) return;
            const first = items[0]!;
            const last = items[items.length - 1]!;
            const active = document.activeElement;
            if (e.shiftKey && (active === first || !e.currentTarget.contains(active))) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && active === last) {
              e.preventDefault();
              first.focus();
            }
          }}
        >
          <PopoverPrimitive.Arrow asChild width={12} height={6}>
            <span className="aui-pcf-arrow" />
          </PopoverPrimitive.Arrow>
          <div className="aui-pcf-head">
            <span className="aui-pcf-tile" aria-hidden="true">
              {icon ?? (tone === 'danger' ? <WarnIcon /> : <MegaphoneIcon />)}
            </span>
            <div className="min-w-0">
              <p id={titleId} className="aui-pcf-title">
                {title}
              </p>
              {description != null ? (
                <p id={descId} className="aui-pcf-desc">
                  {description}
                </p>
              ) : null}
            </div>
          </div>
          <div className="aui-pcf-foot">
            <Button
              ref={cancelRef}
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              {cancelLabel}
            </Button>
            <Button
              ref={confirmRef}
              variant={tone === 'danger' ? 'danger' : 'solid'}
              size="sm"
              loading={busy}
              onClick={() => void confirm()}
            >
              {confirmLabel}
            </Button>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
