/*
 * Shared menu surface: the floating panel and its rows. SplitButton uses it now; the
 * full DropdownMenu (and ContextMenu / Select lists) should build on the same classes.
 * The open/close motion lives in basics.css under `.aui-menu`.
 */

/** The floating panel. Pair with Radix `*.Content`. */
export const menuContentClass = [
  'aui-menu z-50 box-border min-w-[170px] rounded-[10px] bg-surface p-[5px] font-aui text-fg outline-none',
  'shadow-[var(--aui-elev-2),0_0_0_1px_var(--color-hair)]',
].join(' ');

/** One row. Highlight (hover or arrow keys) is pale gold. */
export const menuItemClass = [
  'relative box-border flex w-full cursor-pointer items-center gap-[8px] rounded-[6px] px-[9px] py-[7px] text-[13px] leading-[1.4] text-fg outline-none select-none',
  'data-highlighted:bg-soft data-highlighted:text-soft-fg',
  'data-disabled:pointer-events-none data-disabled:opacity-50',
  '[&_svg]:size-[16px] [&_svg]:shrink-0',
].join(' ');

/** The keyboard hint at the end of a row. */
export const menuShortcutClass = 'ml-auto pl-[12px] font-aui-mono text-[11px] text-fg-faint';

/** A hairline between groups of rows. */
export const menuSeparatorClass = 'mx-[4px] my-[5px] h-px bg-hair-strong';
