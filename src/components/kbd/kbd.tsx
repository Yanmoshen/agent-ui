import * as React from 'react';
import { cn } from '../../lib/cn';

export interface KbdProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * `keycap` (default): a key with depth. `gold`: a keycap with gold ink and a gold ring
   * when pressed, for the key that matters. `subtle`: a flat inline hint (used inside Input).
   */
  variant?: 'keycap' | 'gold' | 'subtle';
  /**
   * Press the keycap while this key is held, matched against `KeyboardEvent.key`
   * case-insensitively. Aliases: esc, ctrl, cmd / ⌘ / meta, alt / ⌥, return / ↵, space.
   */
  listen?: string;
}

/* ------------------------------------------------------------------ */
/* one shared keyboard listener for every listening Kbd                 */
/* ------------------------------------------------------------------ */

const ALIASES: Record<string, string> = {
  esc: 'escape',
  ctrl: 'control',
  cmd: 'meta',
  '⌘': 'meta',
  command: 'meta',
  '⌥': 'alt',
  option: 'alt',
  '⇧': 'shift',
  return: 'enter',
  '↵': 'enter',
  space: ' ',
  spacebar: ' ',
};

export function normalizeKey(key: string): string {
  const k = key.toLowerCase();
  return ALIASES[k] ?? k;
}

const registry = new Map<string, Set<HTMLElement>>();
let listening: Window | null = null;

function press(key: string, down: boolean) {
  registry.get(normalizeKey(key))?.forEach((el) => {
    if (down) el.setAttribute('data-pressed', '');
    else el.removeAttribute('data-pressed');
  });
}
const onKeyDown = (e: KeyboardEvent) => press(e.key, true);
const onKeyUp = (e: KeyboardEvent) => press(e.key, false);
const onBlur = () =>
  registry.forEach((set) => set.forEach((el) => el.removeAttribute('data-pressed')));

function subscribe(key: string, el: HTMLElement) {
  const k = normalizeKey(key);
  let set = registry.get(k);
  if (!set) registry.set(k, (set = new Set()));
  set.add(el);
  const win = el.ownerDocument.defaultView;
  if (!listening && win) {
    listening = win;
    win.addEventListener('keydown', onKeyDown);
    win.addEventListener('keyup', onKeyUp);
    win.addEventListener('blur', onBlur);
  }
  return () => {
    set.delete(el);
    el.removeAttribute('data-pressed');
    if (set.size === 0) registry.delete(k);
    if (registry.size === 0 && listening) {
      listening.removeEventListener('keydown', onKeyDown);
      listening.removeEventListener('keyup', onKeyUp);
      listening.removeEventListener('blur', onBlur);
      listening = null;
    }
  };
}

/**
 * A keyboard key. With `listen`, the keycap presses down while that key is held; every
 * listening Kbd on the page shares one keydown/keyup listener, and pressing just toggles
 * a `data-pressed` attribute (no React re-render).
 */
export const Kbd = React.forwardRef<HTMLElement, KbdProps>(
  ({ className, variant = 'keycap', listen, ...props }, forwardedRef) => {
    const innerRef = React.useRef<HTMLElement | null>(null);
    const setRef = React.useCallback(
      (node: HTMLElement | null) => {
        innerRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );
    React.useEffect(() => {
      const el = innerRef.current;
      if (!listen || !el) return;
      return subscribe(listen, el);
    }, [listen]);

    return (
      <kbd
        ref={setRef}
        data-variant={variant}
        className={cn(
          variant === 'subtle'
            ? 'inline-flex h-[18px] items-center rounded-[4px] bg-surface-2 px-[5px] font-aui text-[11px] leading-none font-normal text-fg-faint shadow-[inset_0_-1px_0_var(--color-hair-strong)]'
            : 'aui-kbd',
          className,
        )}
        {...props}
      />
    );
  },
);
Kbd.displayName = 'Kbd';

export interface KbdGroupProps extends React.HTMLAttributes<HTMLElement> {
  /** Shown between keys. Defaults to "+". */
  separator?: React.ReactNode;
}

/** A key combination such as Ctrl + K: puts a separator between its Kbd children. */
export const KbdGroup = React.forwardRef<HTMLElement, KbdGroupProps>(
  ({ className, separator = '+', children, ...props }, ref) => {
    const items = React.Children.toArray(children).filter(Boolean);
    return (
      <kbd ref={ref} className={cn('aui-kbd-group', className)} {...props}>
        {items.map((child, i) => (
          <React.Fragment key={i}>
            {i > 0 ? <span className="aui-kbd-plus">{separator}</span> : null}
            {child}
          </React.Fragment>
        ))}
      </kbd>
    );
  },
);
KbdGroup.displayName = 'KbdGroup';
