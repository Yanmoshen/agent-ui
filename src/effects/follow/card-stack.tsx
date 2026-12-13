import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { fxVars } from '../text/shared';
import type { HoverElement } from '../hover/shared';
import { stackPose, type StackLayout } from './math';
import { FX_ROOT, useHoverIntent } from './shared';

export interface CardStackProps extends React.HTMLAttributes<HTMLElement> {
  /** The root element. Default `div`. */
  as?: HoverElement;
  /** How the stack opens: `fan` (an arc), `spread` (a row) or `cascade` (a diagonal). Default `fan`. */
  layout?: StackLayout;
  /** Degrees between neighbouring cards in a fan (a spread turns a fifth of it). Default 9. */
  angle?: number;
  /** Px between neighbouring cards when open. Default 64. */
  distance?: number;
  /** Delay between cards as they move, ms. Default 45. */
  stagger?: number;
  /** Duration of each card's move, ms. Default 620. */
  duration?: number;
  /** How far the open stack rises, px. Default 10. */
  lift?: number;
  /** How far a hovered card rises above the others, px. Default 16. */
  raise?: number;
  /** The pile's turn at rest, degrees. Default 3. */
  restTilt?: number;
  /** Most cards shown; the rest are left out. Default 5. */
  maxCards?: number;
  /** Corner radius of the cards' shadows, px (match the cards). Default 14. */
  radius?: number;
  /** Controlled: open. */
  open?: boolean;
  /** Called when hover, focus or a tap opens or closes it. */
  onOpenChange?: (open: boolean) => void;
}

/**
 * 卡片堆展开 — a pile of cards fans out when hovered (as a fan, a row or a cascade), each card
 * lifting on its own staggered, slightly springy path with its own layered shadow; over the
 * open stack, the hovered card rises further and comes to the front. It closes back into a
 * pile in reverse order. The poses are computed once per prop change and handed to CSS as
 * custom properties; nothing runs between events. Open cards reach past the root, so leave
 * room around it. A tap opens and closes it on touch; keyboard focus inside opens it.
 */
export const CardStack = React.forwardRef<HTMLElement, CardStackProps>(
  (
    {
      as,
      layout = 'fan',
      angle = 9,
      distance = 64,
      stagger = 45,
      duration = 620,
      lift = 10,
      raise = 16,
      restTilt = 3,
      maxCards = 5,
      radius = 14,
      open,
      onOpenChange,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const [own, setOwn] = React.useState(false);
    const isOpen = open ?? own;
    useHoverIntent(rootRef, {
      enter: () => {
        setOwn(true);
        onOpenChange?.(true);
      },
      leave: () => {
        setOwn(false);
        onOpenChange?.(false);
      },
    });

    const cards = React.Children.toArray(children)
      .filter(React.isValidElement)
      .slice(0, Math.max(1, Math.round(maxCards)));
    const n = cards.length;
    const o = { angle, distance, lift, restTilt };

    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <Comp
        ref={ref}
        tabIndex={0}
        aria-expanded={isOpen}
        className={cn(FX_ROOT, 'aui-fx-cs', className)}
        data-on={isOpen ? '' : undefined}
        style={fxVars(
          {
            '--fx-dur': `${Math.max(0, duration)}ms`,
            '--fx-stagger': `${Math.max(0, stagger)}ms`,
            '--fx-raise': `${raise}px`,
            '--fx-radius': `${Math.max(0, radius)}px`,
            '--fx-n': n,
          },
          style,
        )}
        {...props}
      >
        {cards.map((card, i) => {
          const a = stackPose(layout, i, n, false, o);
          const b = stackPose(layout, i, n, true, o);
          return (
            <div
              key={card.key ?? i}
              className="aui-fx-cs-card"
              style={
                {
                  '--i': i,
                  '--fx-z': n - i,
                  '--ax': `${a.x}px`,
                  '--ay': `${a.y}px`,
                  '--ar': `${a.r}deg`,
                  '--as': a.s,
                  '--bx': `${b.x}px`,
                  '--by': `${b.y}px`,
                  '--br': `${b.r}deg`,
                  '--bs': b.s,
                } as React.CSSProperties
              }
            >
              <span aria-hidden="true" className="aui-fx-cs-shadow">
                <span className="aui-fx-cs-near" />
                <span className="aui-fx-cs-far" />
              </span>
              {card}
            </div>
          );
        })}
      </Comp>
    );
  },
);
CardStack.displayName = 'CardStack';
