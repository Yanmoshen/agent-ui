import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { chain, clamp, fxVars } from '../text/shared';
import type { HoverElement } from '../hover/shared';
import { entrySide, type Side } from './math';
import { FX_ROOT, useHoverIntent, type LocalPoint } from './shared';

export type FlipTrigger = 'hover' | 'click' | 'focus' | 'manual';
export type FlipAxis = 'y' | 'x' | 'auto';
export type FlipDirection = 'auto' | 'fixed';

export interface FlipCardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  /** The root element. Default `div`. */
  as?: HoverElement;
  /** The front face. */
  front: React.ReactNode;
  /** The back face. */
  back: React.ReactNode;
  /**
   * What flips it: `hover` (and keyboard focus), `click` (and Enter / Space) or `focus`
   * only; a tap flips it on touch screens. `manual`: nothing on the card itself, only the
   * controlled `flipped` prop (a button elsewhere, a quiz's state). Default `hover`.
   */
  trigger?: FlipTrigger;
  /** Turn around the vertical axis (`y`), the horizontal one (`x`) or whichever the entry side suggests (`auto`). Default `y`. */
  axis?: FlipAxis;
  /** `auto`: the card turns away from the side the pointer came in from; `fixed`: always the same way. Default `auto`. */
  direction?: FlipDirection;
  /** Duration of the turn, ms. Default 760. */
  duration?: number;
  /** How far the card lifts toward the viewer mid-turn, px. Default 40. */
  lift?: number;
  /** Strength of the gold highlight sliding across mid-turn, 0–1. Default 0.8. */
  highlight?: number;
  /** Corner radius of the faces, px. Default 16. */
  radius?: number;
  /** Controlled: show the back. */
  flipped?: boolean;
  /** Called when a trigger asks to flip. */
  onFlippedChange?: (flipped: boolean) => void;
}

interface Turn {
  axis: 'x' | 'y';
  sign: 1 | -1;
}

/**
 * The turn for a pointer that came in at `p` on a `w × h` card: the side it came in from
 * lifts toward the viewer and swings across, so the card turns away from the pointer.
 */
export function flipTurn(
  p: LocalPoint,
  w: number,
  h: number,
  axis: FlipAxis,
  direction: FlipDirection,
): Turn {
  const fixedAxis = axis === 'auto' ? 'y' : axis;
  if (direction === 'fixed') return { axis: fixedAxis, sign: 1 };
  const side: Side = entrySide(p.x, p.y, w, h);
  const horizontal = side === 'left' || side === 'right';
  const ax = axis === 'auto' ? (horizontal ? 'y' : 'x') : axis;
  if (ax === 'y') {
    const fromLeft = horizontal ? side === 'left' : p.x < w / 2;
    return { axis: 'y', sign: fromLeft ? 1 : -1 };
  }
  const fromTop = horizontal ? p.y < h / 2 : side === 'top';
  return { axis: 'x', sign: fromTop ? -1 : 1 };
}

/**
 * 翻面 — the card turns over to its back face in perspective. The turn follows the side the
 * pointer came in from, lifts the card a little toward the viewer, darkens each face as it
 * turns edge-on and slides a gold highlight across it mid-turn, with a small settle at the
 * end; a layered shadow grows and shrinks with the lift. Hover, click or focus flips it (a
 * tap always does on touch); reduced motion cross-fades the faces instead. The motion is one
 * registered custom property eased by CSS; nothing runs between events.
 */
export const FlipCard = React.forwardRef<HTMLElement, FlipCardProps>(
  (
    {
      as,
      front,
      back,
      trigger = 'hover',
      axis = 'y',
      direction = 'auto',
      duration = 760,
      lift = 40,
      highlight = 0.8,
      radius = 16,
      flipped,
      onFlippedChange,
      className,
      style,
      onClick,
      onKeyDown,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const [own, setOwn] = React.useState(false);
    const on = flipped ?? own;
    const [turn, setTurn] = React.useState<Turn>({ axis: axis === 'auto' ? 'y' : axis, sign: 1 });
    const changedAt = React.useRef(-Infinity);
    const dur = Math.max(0, duration);

    const set = (next: boolean, p: LocalPoint | null, size: { w: number; h: number }) => {
      // pick the turn only from rest: changing it mid-turn would make the card jump
      const now = typeof performance !== 'undefined' ? performance.now() : 0;
      if (next && p && now - changedAt.current > dur)
        setTurn(flipTurn(p, size.w, size.h, axis, direction));
      changedAt.current = now;
      setOwn(next);
      onFlippedChange?.(next);
    };

    useHoverIntent(
      rootRef,
      {
        enter: (p, _src, size) => set(true, p, size),
        leave: (p, _src, size) => set(false, p, size),
      },
      {
        hover: trigger === 'hover',
        focus: trigger === 'hover' || trigger === 'focus',
        tapToggle: trigger === 'hover' || trigger === 'focus',
      },
    );

    const click = (e: React.MouseEvent<HTMLElement>) => {
      const el = rootRef.current;
      if (trigger !== 'click' || !el) return;
      // a link or button on a face does its own thing
      const t = e.target as Element;
      if (t !== el && t.closest('a, button, input, select, textarea, [role="button"]') !== el)
        return;
      const r = el.getBoundingClientRect();
      set(!on, { x: e.clientX - r.left, y: e.clientY - r.top }, { w: r.width, h: r.height });
    };
    const key = (e: React.KeyboardEvent<HTMLElement>) => {
      if (trigger !== 'click' || e.target !== rootRef.current) return;
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      const el = rootRef.current;
      set(!on, null, { w: el.offsetWidth, h: el.offsetHeight });
    };

    // the turn's axis also changes when the prop does (at rest)
    React.useEffect(() => {
      if (!on) setTurn((t) => (axis !== 'auto' && t.axis !== axis ? { ...t, axis } : t));
    }, [axis, on]);

    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <Comp
        ref={ref}
        tabIndex={trigger === 'manual' ? undefined : 0}
        role={trigger === 'click' ? 'button' : undefined}
        aria-pressed={trigger === 'click' ? on : undefined}
        className={cn(FX_ROOT, 'aui-fx-fc', className)}
        data-on={on ? '' : undefined}
        data-axis={turn.axis}
        data-trigger={trigger}
        style={fxVars(
          {
            '--fx-sign': turn.sign,
            '--fx-dur': `${dur}ms`,
            '--fx-lift': `${Math.max(0, lift)}px`,
            '--fx-hl': clamp(highlight, 0, 1),
            '--fx-radius': `${Math.max(0, radius)}px`,
          },
          style,
        )}
        onClick={chain(onClick, click)}
        onKeyDown={chain(onKeyDown, key)}
        {...props}
      >
        <span aria-hidden="true" className="aui-fx-fc-shadow" />
        <div className="aui-fx-fc-inner">
          <div
            className="aui-fx-fc-face aui-fx-fc-front"
            aria-hidden={on || undefined}
            inert={on || undefined}
          >
            {front}
            <span aria-hidden="true" className="aui-fx-fc-shade" />
            <span aria-hidden="true" className="aui-fx-fc-shine" />
          </div>
          <div
            className="aui-fx-fc-face aui-fx-fc-back"
            aria-hidden={!on || undefined}
            inert={!on || undefined}
          >
            {back}
            <span aria-hidden="true" className="aui-fx-fc-shade" />
            <span aria-hidden="true" className="aui-fx-fc-shine" />
          </div>
        </div>
      </Comp>
    );
  },
);
FlipCard.displayName = 'FlipCard';
