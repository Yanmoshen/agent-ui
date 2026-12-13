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
  lights: CardLight[];
  hovered: boolean;
  focusAt: number;
  last: string;
}

/** The light layers injected into one card: the surface glow and the rim glow. */
interface CardLight {
  card: HTMLElement;
  lamp: HTMLSpanElement;
  glow: HTMLSpanElement;
  rim: HTMLSpanElement | null;
  rimGlow: HTMLSpanElement | null;
  /** The light reaches this card (its layers are being moved). */
  near: boolean;
  opacity: string;
}

const span = (cls: string, child?: HTMLElement) => {
  const el = document.createElement('span');
  el.className = cls;
  el.setAttribute('aria-hidden', 'true');
  if (child) el.appendChild(child);
  return el;
};

const ITEMS = ':scope > :not(.aui-fx-sl-floor)';
const MARK = 'data-aui-sl';
const OPAQUE = 0.99;

/** Puts a card's light layers at its end (again, if a re-render dropped them). */
function mount(l: CardLight) {
  if (l.lamp.parentNode !== l.card) l.card.appendChild(l.lamp);
  if (l.rim && l.rim.parentNode !== l.card) l.card.appendChild(l.rim);
}
function unmount(l: CardLight) {
  l.lamp.remove();
  l.rim?.remove();
  l.card.removeAttribute(MARK);
}

/**
 * 聚光灯 — one soft gold light follows the pointer across a card or a whole grid of cards:
 * it warms each card's surface under its content and lights each card's rim where it
 * passes near, with a faint glow on the page between them. It trails the pointer a little
 * and fades in and out. The light is pre-rendered: a radial glow on the page, and in each
 * card a glow under the content and one inside a ring mask, all moved by transform from the
 * shared loop, and only in the cards the light reaches (nothing is repainted per frame and
 * nothing on the group is restyled). The cards' offsets are measured on mount and resize.
 * Cards are the group's children (or `itemSelector`); each becomes a positioned, isolated
 * box and receives two decorative `aria-hidden` spans at its end.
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
    const floorRef = React.useRef<HTMLSpanElement | null>(null);
    const cfg = {
      smoothing: clamp(smoothing, 0, 1),
      itemSelector,
      radius: Math.max(10, radius),
      intensity: clamp(intensity, 0, 1),
      floor: clamp(floor, 0, 1),
      rim,
    };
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
      lights: [],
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
      const withRim = cfgRef.current.rim;
      const old = new Map(st.lights.map((l) => [l.card, l]));
      st.lights = st.items.map((el) => {
        if (!el.hasAttribute(MARK)) el.setAttribute(MARK, '');
        let l = old.get(el);
        old.delete(el);
        if (!l) {
          const glow = span('aui-fx-sl-g');
          l = {
            card: el,
            lamp: span('aui-fx-sl-lamp', glow),
            glow,
            rim: null,
            rimGlow: null,
            near: false,
            opacity: '',
          };
        }
        if (withRim && !l.rim) {
          l.rimGlow = span('aui-fx-sl-g');
          l.rim = span('aui-fx-sl-rim', l.rimGlow);
        } else if (!withRim && l.rim) {
          l.rim.remove();
          l.rim = l.rimGlow = null;
        }
        mount(l);
        l.near = false;
        l.opacity = '';
        return l;
      });
      // cards that left the group give their layers back
      for (const l of old.values()) unmount(l);
      st.boxes = st.items.map((el) => {
        const o = offsetIn(el, root);
        return { x: o.x, y: o.y, w: el.offsetWidth, h: el.offsetHeight };
      });
      st.last = '';
    }, []);

    const write = () => {
      const floor = floorRef.current;
      if (!floor) return;
      const st = s.current;
      const key = `${r2(st.x)}|${r2(st.y)}|${r3(st.on)}`;
      if (key === st.last) return;
      st.last = key;
      const c = cfgRef.current;
      const R = c.radius;
      const on = st.on;
      // the page glow
      floor.style.transform = `translate3d(${r2(st.x - R * 1.15)}px, ${r2(st.y - R * 1.15)}px, 0)`;
      floor.style.opacity = String(r3(Math.min(OPAQUE, on * c.floor * c.intensity)));
      // the cards the light reaches; the others are parked once, dark
      const surface = String(r3(Math.min(OPAQUE, on * c.intensity)));
      const rimOn = String(r3(Math.min(OPAQUE, on * (0.45 + c.intensity * 0.55))));
      for (let i = 0; i < st.lights.length; i++) {
        const l = st.lights[i]!;
        const b = st.boxes[i];
        if (!b) continue;
        const dx = Math.max(b.x - st.x, 0, st.x - (b.x + b.w));
        const dy = Math.max(b.y - st.y, 0, st.y - (b.y + b.h));
        const near = on > 0.001 && dx * dx + dy * dy < R * R;
        if (!near) {
          if (l.near || l.opacity !== '0') {
            l.near = false;
            l.opacity = '0';
            l.lamp.style.opacity = '0';
            if (l.rim) l.rim.style.opacity = '0';
          }
          continue;
        }
        // a re-render of the card's own text may have dropped the layers
        if (l.lamp.parentNode !== l.card) mount(l);
        l.near = true;
        const lx = st.x - b.x;
        const ly = st.y - b.y;
        l.glow.style.transform = `translate3d(${r2(lx - R)}px, ${r2(ly - R)}px, 0)`;
        if (l.rimGlow)
          l.rimGlow.style.transform = `translate3d(${r2(lx - R * 0.8)}px, ${r2(ly - R * 0.8)}px, 0)`;
        if (l.opacity !== surface) {
          l.opacity = surface;
          l.lamp.style.opacity = surface;
          if (l.rim) l.rim.style.opacity = rimOn;
        } else if (l.rim && l.rim.style.opacity !== rimOn) l.rim.style.opacity = rimOn;
      }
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

    // cards may change with the children: re-tag after each render
    React.useLayoutEffect(() => {
      tag();
      follow.kick();
    });
    React.useEffect(() => {
      s.current.last = '';
      follow.kick();
    }, [follow, radius, intensity, rim, floor]);
    // unmount: give the cards their layers back
    React.useEffect(
      () => () => {
        for (const l of s.current.lights) unmount(l);
        s.current.lights = [];
      },
      [],
    );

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
            '--fx-sl-c': color,
            '--fx-rw': `${Math.max(0, rimWidth)}px`,
          },
          style,
        )}
        onPointerDown={press}
        onPointerUp={release}
        onPointerCancel={release}
        {...props}
      >
        <span aria-hidden="true" className="aui-fx-sl-floor">
          <span ref={floorRef} className="aui-fx-sl-g" />
        </span>
        {children}
      </Comp>
    );
  },
);
Spotlight.displayName = 'Spotlight';
