import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { offsetIn } from '../pointer/shared';
import { fxVars } from '../text/shared';
import {
  itemIndexOf,
  pillInsets,
  pillTarget,
  type Box,
  type Insets,
  type Padding,
} from './highlight-math';
import { ms, px, type HoverElement } from './shared';

export interface HoverHighlightProps extends React.HTMLAttributes<HTMLElement> {
  /** The group element. Default `div`. */
  as?: HoverElement;
  /** Pill corner radius, px. Default 10. */
  radius?: number;
  /** Space between an item and the pill's edge, px (or `{ x, y }`); negative shrinks it. Default 0. */
  padding?: Padding;
  /** How long the pill takes to slide to the next item, ms. Default 320. */
  duration?: number;
  /** When the pointer leaves the group, slide back to the active item instead of fading out. Default true. */
  returnToActive?: boolean;
  /** The active item's index; by default the item that matches `activeSelector`. */
  active?: number;
  /** Which elements are items. Default the group's children. */
  itemSelector?: string;
  /** How the active item is recognised (on it or inside it). Default `aria-current`, `aria-selected="true"`, `data-active`. */
  activeSelector?: string;
  /** A thin gold foil line along the pill's bottom edge, px; 0 for none. Default 2. */
  accent?: number;
  /** Pill fill (any background). Default a soft theme gold. */
  fill?: string;
}

const ITEMS = ':scope > :not(.aui-fx-hl-layer)';
const ACTIVE =
  '[aria-current]:not([aria-current="false"]), [aria-selected="true"], [data-active]:not([data-active="false"])';

/**
 * 底色跟随 — in a group of items (a nav, a list, tabs) a soft gold pill slides to whichever
 * item is hovered or keyboard-focused, resizing as it goes, and on leaving the group slides
 * back to the active item (or fades out). The pill is one clip-path over the group, so a
 * change is one write of four custom properties; item boxes are measured when the pointer
 * enters and on resize, never per frame. Pointer gaps between items keep the pill where it
 * is. A tap moves it too, and it returns when the touch ends.
 */
export const HoverHighlight = React.forwardRef<HTMLElement, HoverHighlightProps>(
  (
    {
      as,
      radius = 10,
      padding = 0,
      duration = 320,
      returnToActive = true,
      active,
      itemSelector = ITEMS,
      activeSelector = ACTIVE,
      accent = 2,
      fill,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const local = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(local, forwardedRef);
    const layerRef = React.useRef<HTMLSpanElement | null>(null);
    const cfg = { padding, returnToActive, active, itemSelector, activeSelector };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });
    const st = React.useRef({
      items: [] as HTMLElement[],
      boxes: [] as Box[],
      size: { w: 0, h: 0 },
      hover: -1,
      focus: -1,
      /** where the pill is (-1 hidden) */
      at: -1,
      shown: false,
    });

    const measure = React.useCallback(() => {
      const root = local.current;
      if (!root) return;
      const s = st.current;
      let items: HTMLElement[];
      try {
        items = Array.from(root.querySelectorAll<HTMLElement>(cfgRef.current.itemSelector));
      } catch {
        items = [];
      }
      s.items = items.filter((el) => !el.classList.contains('aui-fx-hl-layer'));
      s.size = { w: root.clientWidth, h: root.clientHeight };
      s.boxes = s.items.map((el) => {
        const o = offsetIn(el, root);
        return { x: o.x, y: o.y, w: el.offsetWidth, h: el.offsetHeight };
      });
    }, []);

    const activeIndex = () => {
      const c = cfgRef.current;
      const s = st.current;
      if (typeof c.active === 'number') return c.active < s.items.length ? c.active : -1;
      for (let i = 0; i < s.items.length; i++) {
        const el = s.items[i]!;
        try {
          if (el.matches(c.activeSelector) || el.querySelector(c.activeSelector)) return i;
        } catch {
          return -1;
        }
      }
      return -1;
    };

    /** Puts the pill where it belongs now. `snap`: no slide (first appearance, resize). */
    const place = React.useCallback((snap = false) => {
      const layer = layerRef.current;
      if (!layer) return;
      const s = st.current;
      const c = cfgRef.current;
      const to = pillTarget({
        hover: s.hover,
        focus: s.focus,
        active: activeIndex(),
        returnToActive: c.returnToActive,
      });
      const box = to >= 0 ? s.boxes[to] : undefined;
      if (!box) {
        if (s.shown) {
          // fade out where it is
          layer.removeAttribute('data-show');
          s.shown = false;
        }
        s.at = -1;
        return;
      }
      if (to === s.at && s.shown && !snap) return;
      const ins: Insets = pillInsets(box, s.size, c.padding);
      // appearing from nothing: in place (it grows in), not sliding from where it was
      const instant = snap || !s.shown;
      if (instant) layer.setAttribute('data-snap', '');
      else layer.removeAttribute('data-snap');
      layer.style.setProperty('--hl-t', px(ins.top));
      layer.style.setProperty('--hl-r', px(ins.right));
      layer.style.setProperty('--hl-b', px(ins.bottom));
      layer.style.setProperty('--hl-l', px(ins.left));
      if (!s.shown) layer.setAttribute('data-show', '');
      s.shown = true;
      s.at = to;
    }, []);

    // measure on mount and resize (and font load): the resting pill, if any, follows at once
    React.useLayoutEffect(() => {
      const root = local.current;
      if (!root) return;
      const update = () => {
        measure();
        place(true);
      };
      let ro: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(update);
        ro.observe(root);
      } else update();
      const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
      fonts?.addEventListener?.('loadingdone', update);
      return () => {
        ro?.disconnect();
        fonts?.removeEventListener?.('loadingdone', update);
      };
    }, [measure, place]);

    // a changed active item (or prop) moves the resting pill
    React.useEffect(() => {
      measure();
      place();
    });

    React.useEffect(() => {
      const root = local.current;
      if (!root) return;
      const s = st.current;
      const enter = () => measure();
      const over = (e: PointerEvent) => {
        if (s.items.length === 0) measure();
        const i = itemIndexOf(e.target as Node, s.items);
        // a gap between items keeps the pill where it is
        if (i < 0 || i === s.hover) return;
        s.hover = i;
        place();
      };
      const leave = () => {
        s.hover = -1;
        place();
      };
      const focusIn = (e: FocusEvent) => {
        measure();
        const i = itemIndexOf(e.target as Node, s.items);
        if (i < 0) return;
        s.focus = i;
        place();
      };
      const focusOut = (e: FocusEvent) => {
        const next = e.relatedTarget as Node | null;
        if (next && root.contains(next)) return;
        s.focus = -1;
        place();
      };
      root.addEventListener('pointerenter', enter);
      root.addEventListener('pointerover', over);
      root.addEventListener('pointerleave', leave);
      root.addEventListener('focusin', focusIn);
      root.addEventListener('focusout', focusOut);
      return () => {
        root.removeEventListener('pointerenter', enter);
        root.removeEventListener('pointerover', over);
        root.removeEventListener('pointerleave', leave);
        root.removeEventListener('focusin', focusIn);
        root.removeEventListener('focusout', focusOut);
      };
    }, [measure, place]);

    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-hl', className)}
        style={fxVars(
          {
            '--fx-dur': ms(duration),
            '--fx-radius': px(Math.max(0, radius)),
            '--fx-bar': px(Math.max(0, accent)),
            '--fx-hl-fill': fill,
          },
          style,
        )}
        {...props}
      >
        <span ref={layerRef} aria-hidden="true" className="aui-fx-hl-layer">
          <span className="aui-fx-hl-pill" />
          {accent > 0 ? <span className="aui-fx-hl-bar" /> : null}
        </span>
        {children}
      </Comp>
    );
  },
);
HoverHighlight.displayName = 'HoverHighlight';
