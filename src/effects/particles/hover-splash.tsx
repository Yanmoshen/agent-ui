import { Slot } from '@radix-ui/react-slot';
import * as React from 'react';
import { cn } from '../../lib/cn';
import {
  flake,
  isDarkAt,
  part,
  prefersReduced,
  rand,
  rnd,
  spark,
  star,
  type Owner,
} from './engine';
import { useComposedRefs } from '../../lib/compose-refs';
import { getOverlay } from './overlay';
import { useWarmOverlay } from './use-layer';

export interface HoverSplashProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Sparks and scraps per entry, 6–60. Default 22. */
  count?: number;
  /** How far they fly, 2–12. Default 5. */
  power?: number;
  /** Particle cap for this card. Default 200. */
  maxParticles?: number;
  /** Render the single child as the card instead of a div, merging props. */
  asChild?: boolean;
}

/**
 * Splash from the card edge nearest to (ex, ey): a rim light along that edge, a warm sweep
 * across the card from that side, and a little splash of gold dust, scraps and glints.
 */
export function splash(
  card: HTMLElement,
  ex: number,
  ey: number,
  count = 22,
  power = 5,
  own?: Owner,
) {
  if (prefersReduced()) return;
  const r = card.getBoundingClientRect();
  const dl = ex - r.left,
    dr = r.right - ex,
    dtp = ey - r.top,
    db = r.bottom - ey,
    m = Math.min(dl, dr, dtp, db);
  const out = m === dl ? [-1, 0] : m === dr ? [1, 0] : m === dtp ? [0, -1] : [0, 1]; // outward from the entry edge
  const ox = out[0]!,
    oy = out[1]!;
  const x = m === dl ? r.left : m === dr ? r.right : ex,
    y = m === dtp ? r.top : m === db ? r.bottom : ey,
    vertical = oy === 0;
  card.style.setProperty('--aui-fx-ex', x - r.left + 'px');
  card.style.setProperty('--aui-fx-ey', y - r.top + 'px');
  if (typeof card.animate === 'function')
    card.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 750,
      easing: 'ease-out',
      pseudoElement: '::after',
    });
  const base = { dk: isDarkAt(card), own };
  // the particles start on the next frame: the pointer event already pays for the hover
  // styles and the sweep, and both together on the first hover could make one long task
  requestAnimationFrame(() => spawnSplash(x, y, ox, oy, vertical, r, count, power, base));
}

function spawnSplash(
  x: number,
  y: number,
  ox: number,
  oy: number,
  vertical: boolean,
  r: DOMRect,
  count: number,
  power: number,
  base: { dk: boolean; own?: Owner },
) {
  const fx = getOverlay();
  fx.add(
    part({
      k: 'rim',
      x,
      y,
      rot: vertical ? Math.PI / 2 : 0,
      len: (vertical ? r.height : r.width) * 1.1,
      life: 0.6,
      age: 0,
      fade: 0.01,
      add: true,
      ...base,
    }),
  );
  const P = power;
  for (let i = 0; i < count; i++) {
    const sp = P * rnd(25, 70),
      vx = ox * sp + rnd(-60, 60),
      vy = oy * sp - rnd(30, 140);
    const px = x + (vertical ? rnd(-3, 3) : rnd(-24, 24)),
      py = y + (vertical ? rnd(-24, 24) : rnd(-3, 3));
    if (rand() < 0.45)
      fx.add(
        spark(px, py, vx, vy, { g: 380, kd: 3, size: rnd(1.4, 2.6), life: rnd(0.5, 0.9), ...base }),
      );
    else
      fx.add(
        flake(px, py, vx, vy, {
          g: 420,
          kd: 3,
          size: rnd(3, 6.5),
          life: rnd(0.7, 1.2),
          fade: 0.45,
          flut: 25,
          ...base,
        }),
      );
  }
  for (let i = 0; i < 2; i++)
    fx.add(
      star(
        x + (vertical ? ox * rnd(4, 14) : rnd(-20, 20)),
        y + (vertical ? rnd(-20, 20) : oy * rnd(4, 14)),
        rnd(7, 11),
        rnd(0.4, 0.65),
        base,
      ),
    );
}

/**
 * 金粉溅起 — wraps a card (or becomes it, with `asChild`). When the pointer enters, the edge it
 * came through lights up with a rim of light, a warm sweep crosses the card from that side,
 * and a small splash of gold dust, scraps of leaf and glints flies off that edge. Style the
 * card itself; the sweep is clipped to it (`overflow: hidden`, inherited radius).
 */
export const HoverSplash = React.forwardRef<HTMLDivElement, HoverSplashProps>(
  (
    { count = 22, power = 5, maxParticles = 200, asChild, className, onPointerEnter, ...props },
    ref,
  ) => {
    const own = React.useRef<Owner>({ n: 0, max: maxParticles });
    const local = React.useRef<HTMLDivElement | null>(null);
    const composed = useComposedRefs<HTMLDivElement | null>(local, ref);
    useWarmOverlay(local);
    React.useLayoutEffect(() => {
      own.current.max = maxParticles;
    }, [maxParticles]);
    const Comp = asChild ? Slot : 'div';
    return (
      <Comp
        ref={composed}
        className={cn('aui-fx aui-fx-splash', className)}
        onPointerEnter={(e: React.PointerEvent<HTMLDivElement>) => {
          onPointerEnter?.(e);
          splash(e.currentTarget, e.clientX, e.clientY, count, power, own.current);
        }}
        {...props}
      />
    );
  },
);
HoverSplash.displayName = 'HoverSplash';
