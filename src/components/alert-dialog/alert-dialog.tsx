import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import { useReplay } from '../../lib/use-replay';
import { useScrollGutter } from '../../lib/use-scroll-gutter';
import { Button } from '../button/button';
import { Input } from '../input/input';

interface AlertDialogContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
}
const AlertDialogContext = React.createContext<AlertDialogContextValue | null>(null);

export interface AlertDialogProps {
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  /** Called when the dialog asks to open or close. */
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

/**
 * A modal that asks for a decision (Radix AlertDialog). The scrim is blurred and clicking it
 * does not close the dialog; it gives a small nudge instead. Esc and Cancel close it.
 */
export function AlertDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
}: AlertDialogProps) {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const ctx = React.useMemo(() => ({ open, setOpen }), [open, setOpen]);
  return (
    <AlertDialogContext.Provider value={ctx}>
      <AlertDialogPrimitive.Root open={open} onOpenChange={setOpen}>
        {children}
      </AlertDialogPrimitive.Root>
    </AlertDialogContext.Provider>
  );
}

/** The element that opens the dialog. Use `asChild` to keep your own button. */
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;

export interface AlertDialogContentProps extends Omit<
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Content>,
  'title'
> {
  /** `danger` (red tile, red action, focus starts on Cancel) or `default` (gold). */
  tone?: 'default' | 'danger';
  /** Icon in the 40px tile; it wobbles once on open. */
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /**
   * Type-to-confirm: the action stays disabled until the input matches this text
   * (surrounding spaces ignored). Enter submits once it matches; otherwise the field shakes.
   */
  confirmText?: string;
  /** Label above the type-to-confirm input. Defaults to "Type {confirmText} to confirm". */
  confirmPrompt?: React.ReactNode;
  /** Action button text. Defaults to "Confirm". */
  actionLabel?: React.ReactNode;
  /** Cancel button text. Defaults to "Cancel". */
  cancelLabel?: React.ReactNode;
  /**
   * Runs on the action. Return a promise to keep the dialog open with a busy spinner (the
   * button keeps its width) until it settles; it closes when the promise resolves and stays
   * open if it rejects.
   */
  onAction?: () => void | Promise<unknown>;
  /** Called when Cancel is pressed. */
  onCancel?: () => void;
  /** Class for the scrim. */
  overlayClassName?: string;
}

const Gutter = () => {
  useScrollGutter(true);
  return null;
};

/** Scrim + panel. Put it inside `AlertDialog`. Extra `children` render above the buttons. */
export const AlertDialogContent = React.forwardRef<HTMLDivElement, AlertDialogContentProps>(
  (
    {
      tone = 'default',
      icon,
      title,
      description,
      confirmText,
      confirmPrompt,
      actionLabel = 'Confirm',
      cancelLabel = 'Cancel',
      onAction,
      onCancel,
      overlayClassName,
      className,
      children,
      onOpenAutoFocus,
      ...props
    },
    ref,
  ) => {
    const ctx = React.useContext(AlertDialogContext);
    const [nudge, replayNudge] = useReplay();
    const [shake, replayShake] = useReplay();
    const [typed, setTyped] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const actionRef = React.useRef<HTMLButtonElement>(null);
    const inputRef = React.useRef<HTMLInputElement>(null);
    const inputId = React.useId();
    const gated = confirmText != null;
    const matches = !gated || typed.trim() === confirmText;

    const runAction = async () => {
      if (!matches || busy) return;
      const result = onAction?.();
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
      ctx?.setOpen(false);
    };

    return (
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Overlay
          className={cn('aui-scrim', overlayClassName)}
          // a decision is required: the scrim does not close, it nudges the panel
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) replayNudge();
          }}
        />
        <AlertDialogPrimitive.Content
          ref={ref}
          data-tone={tone}
          data-gated={gated ? '' : undefined}
          data-aui-nudge={nudge}
          className={cn('aui-dialog', className)}
          {...(description == null ? { 'aria-describedby': undefined } : null)}
          onOpenAutoFocus={(e) => {
            onOpenAutoFocus?.(e);
            if (e.defaultPrevented) return;
            // reset per opening; Radix focuses Cancel by default (the safe choice for danger)
            setTyped('');
            if (gated) {
              e.preventDefault();
              inputRef.current?.focus();
            } else if (tone !== 'danger') {
              e.preventDefault();
              actionRef.current?.focus();
            }
          }}
          {...props}
        >
          <Gutter />
          <div className="aui-dialog-head">
            {icon != null ? (
              <span className="aui-dialog-icon" aria-hidden="true">
                {icon}
              </span>
            ) : null}
            <div className="min-w-0 flex-1">
              <AlertDialogPrimitive.Title className="aui-dialog-title">
                {title}
              </AlertDialogPrimitive.Title>
              {description != null ? (
                <AlertDialogPrimitive.Description className="aui-dialog-desc">
                  {description}
                </AlertDialogPrimitive.Description>
              ) : null}
            </div>
          </div>
          {gated ? (
            <div className="aui-dialog-confirm">
              <label htmlFor={inputId}>
                {confirmPrompt ?? (
                  <>
                    Type <code>{confirmText}</code> to confirm
                  </>
                )}
              </label>
              <Input
                ref={inputRef}
                id={inputId}
                value={typed}
                autoComplete="off"
                placeholder={confirmText}
                data-aui-shake={shake}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  if (matches) void runAction();
                  else replayShake();
                }}
              />
            </div>
          ) : null}
          {children}
          <div className="aui-dialog-foot">
            <AlertDialogPrimitive.Cancel asChild>
              <Button variant="ghost" onClick={onCancel} disabled={busy}>
                {cancelLabel}
              </Button>
            </AlertDialogPrimitive.Cancel>
            <Button
              ref={actionRef}
              variant={tone === 'danger' ? 'danger' : 'solid'}
              className="aui-dialog-action"
              disabled={!matches}
              loading={busy}
              onClick={() => void runAction()}
            >
              {actionLabel}
            </Button>
          </div>
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    );
  },
);
AlertDialogContent.displayName = 'AlertDialogContent';
