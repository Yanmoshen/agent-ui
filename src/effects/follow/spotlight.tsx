import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { smoothK } from '../pointer/engine';
import { offsetIn } from '../pointer/shared';
import { clamp, fxVars } from '../text/shared';
import type { HoverElement } from '../hover/shared';
import { FX_ROOT, r2, r3, useFollow, type LocalPoint } from './shared';

export interface SpotlightProps extends React.HTMLAttributes<HTMLElement> {
  /** The group element. Default `div`. */
  as?: HoverElement;
  /** Radius of the light, px. Default 240. */
  radius?: number;
  /** Strength of the light, 0–1. Default 0.7. */
  intensity?: number;
  /** Colour of the light. Default the theme gold. */
  color?: string;
  /** Light each card's rim where the light is near. Default true. */
  rim?: boolean;
  /** Width of the rim light, px. Default 1.5. */
  rimWidth?: number;
  /** A faint glow on the page between the cards, 0–1. Default 0.5. */
  floor?: number;
  /** How smoothly the light trails the pointer, 0 (at once) – 1 (slow). Default 0.22. */
  smoothing?: number;
  /** Which elements are lit cards. Default the group's children. */
  itemSelector?: string;
}

interface State {
  x: number;
  y: number;
  tx: number;
  ty: number;
  on: number;
  tOn: number;
  items: HTMLElement[];
  boxes: { x: number; y: number; w: number; h: number }[];
  hovered: boolean;
  focusAt: number;
  last: string;
}

const ITEMS = ':scope > :not(.aui-fx-sl-floor)';
const MARK = 'data-aui-sl';

/**
 * 聚光灯 — one soft gold light follows the pointer across a card or a whole grid of cards:
 * it warms each card's surface under its content and lights each card's rim where it
 * passes near, with a faint glow on the page between them. It trails the pointer a little
 * and fades in and out. The light is three custom properties on the group, written from
 * the shared loop; the cards' offsets are measured on mount and resize. Cards are the
 * group's children (or `itemSelector`); each becomes a positioned, isolated box and
 * receives `::before` and `::after` layers, so keep those free on the cards.
 */
export const Spotlight = React.forwardRef<HTMLElement, SpotlightProps>(
  (
    {
      as,
      radius = 240,
      intensity = 0.7,
      color,
      rim = true,
      rimWidth = 1.5,
      floor = 0.5,
      smoothing = 0.22,
      itemSelector = ITEMS,
      className,
      style,
      children,
      onPointerDown,
      onPointerUp,
      onPointerCancel,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const cfg = { smoothing: clamp(smoothing, 0, 1), itemSelector };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });
    const s = React.useRef<State>({
      x: 0,
      y: 0,
      tx: 0,
      ty: 0,
      on: 0,
      tOn: 0,
      items: [],
      boxes: [],
      hovered: false,
      focusAt: -1,
      last: '',
    });

    /** Finds the cards, marks them and writes their offsets (on mount, resize, children). */
    const tag = React.useCallback(() => {
      const root = rootRef.current;
      if (!root) return;
      const st = s.current;
      let items: HTMLElement[];
      try {
        items = Array.from(root.querySelectorAll<HTMLElement>(cfgRef.current.itemSelector));
      } catch {
        items = [];
      }
      st.items = items.filter((el) => !el.classList.contains('aui-fx-sl-floor'));
      st.boxes = st.items.map((el) => {
        if (!el.hasAttribute(MARK)) el.setAttribute(MARK, '');
        const o = offsetIn(el, root);
        el.style.setProperty('--fx-ix', `${o.x}px`);
        el.style.setProperty('--fx-iy', `${o.y}px`);
        return { x: o.x, y: o.y, w: el.offsetWidth, h: el.offsetHeight };
      });
    }, []);

    const write = () => {
      const root = rootRef.current;
      if (!root) return;
      const st = s.current;
      const key = `${r2(st.x)}|${r2(st.y)}|${r3(st.on)}`;
      if (key === st.last) return;
      st.last = key;
      root.style.setProperty('--fx-sx', `${r2(st.x)}px`);
      root.style.setProperty('--fx-sy', `${r2(st.y)}px`);
      root.style.setProperty('--fx-so', String(r3(st.on)));
    };

    /** The card holding a root-local point, or -1. */
    const cardAt = (p: LocalPoint) =>
      s.current.boxes.findIndex(
        (b) => p.x >= b.x && p.y >= b.y && p.x <= b.x + b.w && p.y <= b.y + b.h,
      );

    const aim = (p: LocalPoint, fresh: boolean, snapToCard: boolean) => {
      const st = s.current;
      let to = p;
      if (snapToCard) {
        const i = cardAt(p);
        const b = st.boxes[i];
        if (b) to = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
      }
      st.tx = to.x;
      st.ty = to.y;
      // a fresh entry starts where the pointer is, not where the light faded out
      if (fresh) {
        st.x = to.x;
        st.y = to.y;
      }
    };

    const follow = useFollow(rootRef, {
      margin: Math.max(0, radius * 0.35),
      measure: tag,
      move(p) {
        const st = s.current;
        if (p) {
          aim(p, st.on < 0.02, follow.gate.reduced);
          st.hovered = true;
          st.tOn = 1;
        } else {
          st.hovered = false;
          st.tOn = st.focusAt >= 0 ? 1 : 0;
        }
      },
      focus(target) {
        const st = s.current;
        st.focusAt = target ? st.items.findIndex((el) => el.contains(target)) : -1;
        const b = st.boxes[st.focusAt];
        if (b && !st.hovered) {
          aim({ x: b.x + b.w / 2, y: b.y + b.h / 2 }, st.on < 0.02, false);
          st.tOn = 1;
        } else if (!b && !st.hovered) st.tOn = 0;
      },
      tick(dt, reduced) {
        const st = s.current;
        if (reduced) {
          st.x = st.tx;
          st.y = st.ty;
          st.on = st.tOn;
          write();
          return false;
        }
        const k = smoothK(dt, cfgRef.current.smoothing);
        st.x += (st.tx - st.x) * k;
        st.y += (st.ty - st.y) * k;
        // the light fades in quicker than it fades out
        const kOn = smoothK(dt, st.tOn > st.on ? 0.35 : 0.9);
        st.on += (st.tOn - st.on) * kOn;
        const still =
          Math.abs(st.tx - st.x) < 0.2 &&
          Math.abs(st.ty - st.y) < 0.2 &&
          Math.abs(st.tOn - st.on) < 0.002;
        if (still) {
          st.x = st.tx;
          st.y = st.ty;
          st.on = st.tOn;
        }
        write();
        return !still;
      },
    });

    // cards may change with the children: re-tag after each render (writes only)
    React.useLayoutEffect(() => {
      tag();
    });
    React.useEffect(() => {
      s.current.last = '';
      follow.kick();
    }, [follow, radius, intensity, rim]);

    // touch: the light comes on under a press and fades out on release
    const press = (e: React.PointerEvent<HTMLElement>) => {
      onPointerDown?.(e);
      if (e.pointerType !== 'touch') return;
      const st = s.current;
      aim(follow.local(e.clientX, e.clientY), true, false);
      st.tOn = 1;
      follow.kick();
    };
    const release = (e: React.PointerEvent<HTMLElement>) => {
      if (e.type === 'pointerup') onPointerUp?.(e);
      else onPointerCancel?.(e);
      if (e.pointerType !== 'touch') return;
      const st = s.current;
      st.tOn = st.focusAt >= 0 ? 1 : 0;
      follow.kick();
    };

    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn(FX_ROOT, 'aui-fx-sl', className)}
        data-rim={rim ? '' : undefined}
        style={fxVars(
          {
            '--fx-r': `${Math.max(10, radius)}px`,
            '--fx-i': clamp(intensity, 0, 1),
            '--fx-sl-c': color,
            '--fx-rw': `${Math.max(0, rimWidth)}px`,
            '--fx-floor': clamp(floor, 0, 1),
          },
          style,
        )}
        onPointerDown={press}
        onPointerUp={release}
        onPointerCancel={release}
        {...props}
      >
        <span aria-hidden="true" className="aui-fx-sl-floor" />
        {children}
      </Comp>
    );
  },
);
Spotlight.displayName = 'Spotlight';
