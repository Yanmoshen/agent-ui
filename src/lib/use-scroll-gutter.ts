import * as React from 'react';

let holders = 0;

/**
 * Keeps the page from shifting sideways while a modal locks scrolling.
 *
 * Radix locks scroll by hiding the body overflow and padding the body by the scrollbar
 * width. That moves fixed and full-width elements, and doubles up on pages that already
 * reserve the gutter. Instead, while `active`, this keeps the root's scrollbar gutter
 * (`scrollbar-gutter: stable`) and drops the body margin Radix adds (see feedback.css).
 *
 * It only kicks in when the page had a classic scrollbar when the modal opened, measured
 * once in a layout effect (before Radix applies its lock in a passive effect).
 */
export function useScrollGutter(active: boolean) {
  React.useLayoutEffect(() => {
    if (!active || typeof window === 'undefined') return;
    const root = document.documentElement;
    const gap = window.innerWidth - root.clientWidth;
    if (gap <= 0 && holders === 0) return;
    holders += 1;
    root.setAttribute('data-aui-scroll-gutter', '');
    return () => {
      holders -= 1;
      if (holders <= 0) {
        holders = 0;
        root.removeAttribute('data-aui-scroll-gutter');
      }
    };
  }, [active]);
}
