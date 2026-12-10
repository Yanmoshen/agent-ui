import * as React from 'react';

/**
 * Remembers what had focus when a Radix Dialog-based overlay opened and gives it focus back
 * when it closes, even when the overlay was opened without a Radix `Trigger` (controlled
 * `open`, a hotkey, a menu item). Call `capture` from `onOpenAutoFocus` (before Radix moves
 * focus) and `restore` from `onCloseAutoFocus`.
 */
export function useReturnFocus() {
  const target = React.useRef<HTMLElement | null>(null);
  return React.useMemo(
    () => ({
      capture() {
        const a = document.activeElement;
        target.current = a instanceof HTMLElement && a !== document.body ? a : null;
      },
      restore(e: Event) {
        const t = target.current;
        target.current = null;
        if (t?.isConnected) {
          e.preventDefault();
          t.focus({ preventScroll: true });
        }
      },
    }),
    [],
  );
}
