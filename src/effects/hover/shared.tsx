/*
 * Shared pieces of the hover effects.
 *
 * Most hover effects are CSS: the root carries `.aui-fx-hov` (the `--fx-on` switch in
 * effects-hover.css) plus its own class, and a few `aria-hidden` decorative spans. A root
 * renders as a `div` (or `as`), or with `asChild` as its single child element, merging
 * props, so a card, link or button can take the effect directly:
 *
 *   <HoverLift asChild><article className="card">…</article></HoverLift>
 *
 * Numbers arrive as props and reach the CSS as custom properties on the root.
 */
import { Slot, Slottable } from '@radix-ui/react-slot';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { fxVars } from '../text/shared';

/** Elements a hover wrapper can render as. */
export type HoverElement =
  | 'div'
  | 'span'
  | 'a'
  | 'button'
  | 'article'
  | 'section'
  | 'figure'
  | 'li'
  | 'label'
  | 'nav'
  | 'ul'
  | 'ol'
  | 'header'
  | 'footer'
  | 'aside';

export interface HoverBaseProps extends React.HTMLAttributes<HTMLElement> {
  /** The element to render. Default `div` (`span` for the inline effects). */
  as?: HoverElement;
  /** Render the single child element as the root instead, merging props and classes. */
  asChild?: boolean;
}

export const ms = (n: number) => `${Math.max(0, Math.round(n))}ms`;
export const px = (n: number) => `${Math.round(n * 100) / 100}px`;

interface HoverRootProps extends HoverBaseProps {
  /** The effect's class. */
  fx: string;
  /** Custom properties; undefined ones are left out. */
  vars?: Record<string, string | number | undefined>;
  /** Decorative layers before and after the content. */
  before?: React.ReactNode;
  after?: React.ReactNode;
  defaultAs?: HoverElement;
  [data: `data-${string}`]: string | undefined;
}

/** The root every wrapper effect renders. */
export const HoverRoot = React.forwardRef<HTMLElement, HoverRootProps>(
  (
    {
      fx,
      vars,
      before,
      after,
      as,
      asChild,
      defaultAs = 'div',
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const Comp = (asChild ? Slot : (as ?? defaultAs)) as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-hov', fx, className)}
        style={fxVars(vars ?? {}, style)}
        {...props}
      >
        {before}
        <Slottable>{children}</Slottable>
        {after}
      </Comp>
    );
  },
);
HoverRoot.displayName = 'HoverRoot';

/** A decorative layer: hidden from assistive tech, never hit by the pointer. */
export function Deco({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span aria-hidden="true" className={cn('aui-fx-hov-deco', className)} {...props} />;
}

const HOVER = '(hover: hover)';
const REDUCED = '(prefers-reduced-motion: reduce)';
const matches = (q: string) =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(q).matches
    : false;

/** Read at call time: the device can hover. */
export const canHover = () => matches(HOVER);
/** Read at call time: the user asked for reduced motion. */
export const reducedMotion = () => matches(REDUCED);

export interface HoverEvents {
  /** The pointer entered or keyboard focus arrived (or a touch press began). */
  enter(e: Event): void;
  /** The pointer left or focus went away (or the touch press ended). */
  leave(e: Event): void;
}

/**
 * Calls `enter` and `leave` for the same moments the CSS switch uses: a hovering pointer
 * entering and leaving `el`, keyboard focus (`:focus-visible`) arriving inside it and
 * leaving it, and on touch a press and its release. Events only: nothing runs between them.
 */
export function useHoverEvents(
  el: () => HTMLElement | null,
  handlers: HoverEvents,
  deps: React.DependencyList = [],
) {
  const latest = React.useRef(handlers);
  React.useLayoutEffect(() => {
    latest.current = handlers;
  });
  React.useEffect(() => {
    const node = el();
    if (!node) return;
    let hovered = false;
    let focused = false;
    let pressed = false;
    const on = () => hovered || focused || pressed;
    const set = (e: Event, apply: () => void) => {
      const was = on();
      apply();
      const now = on();
      if (now && !was) latest.current.enter(e);
      else if (!now && was) latest.current.leave(e);
    };
    const isTouch = (e: PointerEvent) => e.pointerType === 'touch';
    const over = (e: PointerEvent) => {
      if (!isTouch(e)) set(e, () => (hovered = true));
    };
    const out = (e: PointerEvent) => {
      if (!isTouch(e)) set(e, () => (hovered = false));
    };
    const down = (e: PointerEvent) => {
      if (isTouch(e)) set(e, () => (pressed = true));
    };
    const up = (e: PointerEvent) => {
      if (pressed) set(e, () => (pressed = false));
    };
    const focusIn = (e: FocusEvent) => {
      const t = e.target as Element | null;
      let visible: boolean;
      try {
        visible = !!t?.matches(':focus-visible');
      } catch {
        visible = true;
      }
      if (visible) set(e, () => (focused = true));
    };
    const focusOut = (e: FocusEvent) => {
      const next = e.relatedTarget as Node | null;
      if (next && node.contains(next)) return;
      set(e, () => (focused = false));
    };
    node.addEventListener('pointerenter', over);
    node.addEventListener('pointerleave', out);
    node.addEventListener('pointerdown', down);
    // a touch press is captured by the element it began on, so its release comes here too
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
    node.addEventListener('focusin', focusIn);
    node.addEventListener('focusout', focusOut);
    return () => {
      node.removeEventListener('pointerenter', over);
      node.removeEventListener('pointerleave', out);
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('pointerup', up);
      node.removeEventListener('pointercancel', up);
      node.removeEventListener('focusin', focusIn);
      node.removeEventListener('focusout', focusOut);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
