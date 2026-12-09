import * as Popover from '@radix-ui/react-popover';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button, type ButtonProps } from '../button/button';
import { ShareIcon } from '../icon/icon';

export interface ShareTarget {
  /** Stable key; defaults to the label. */
  key?: string;
  label: string;
  icon: React.ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
}

export interface ShareButtonProps extends Omit<ButtonProps, 'asChild'> {
  /** Where to share. Each pops in a moment after the one before it. */
  targets: ShareTarget[];
  /** Trigger text. Defaults to "Share". Ignored when children are given. */
  label?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Props for the popover panel (side, align, offset, className…). */
  contentProps?: React.ComponentPropsWithoutRef<typeof Popover.Content>;
}

/**
 * A button that opens a small panel of share targets (Radix Popover). The targets pop in
 * one after another; picking one runs its `onSelect` and closes the panel.
 */
export const ShareButton = React.forwardRef<HTMLButtonElement, ShareButtonProps>(
  (
    {
      targets,
      label = 'Share',
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      contentProps,
      variant = 'soft',
      children,
      ...props
    },
    ref,
  ) => {
    const [openState, setOpenState] = React.useState(defaultOpen);
    const open = openProp ?? openState;
    const setOpen = (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    };
    return (
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <Button ref={ref} variant={variant} {...props}>
            {children ?? (
              <>
                <ShareIcon />
                {label}
              </>
            )}
          </Button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={8}
            {...contentProps}
            className={cn('aui-share-pop', contentProps?.className)}
          >
            {targets.map((t, i) => (
              <button
                key={t.key ?? t.label}
                type="button"
                className="aui-share-target focus-ring"
                disabled={t.disabled}
                style={{ '--aui-i': i } as React.CSSProperties}
                onClick={() => {
                  t.onSelect?.();
                  setOpen(false);
                }}
              >
                <span className="aui-share-tile" aria-hidden="true">
                  {t.icon}
                </span>
                {t.label}
              </button>
            ))}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    );
  },
);
ShareButton.displayName = 'ShareButton';
