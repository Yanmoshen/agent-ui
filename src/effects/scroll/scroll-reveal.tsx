import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { clamp, fxVars } from '../text/shared';
import type { BackgroundElement } from '../background/shared';
import { reducedNow } from '../follow/shared';
import { revealDelays } from './math';

export type RevealVariant = 'fade-up' | 'fade-left' | 'zoom' | 'blur-in' | 'gold-wipe';

export interface ScrollRevealProps extends React.HTMLAttributes<HTMLElement> {
  /** The group element. Default `div`. */
  as?: BackgroundElement;
  /** How items come in. Default `fade-up`. */
  variant?: RevealVariant;
  /** How far items travel in (fade-up, fade-left), px; the zoom's start scale follows it. Default 28. */
  distance?: number;
  /** Duration of one item's entrance, ms. Default 760. */
  duration?: number;
  /** Delay between items that come into view together, ms. Default 90. */
  stagger?: number;
  /** Longest stagger delay in one batch, ms. Default 720. */
  maxStagger?: number;
  /** Delay before the first item, ms. Default 0. */
  delay?: number;
  /** Reveal once (`true`), or hide again when an item leaves the viewport and replay. Default true. */
  once?: boolean;
  /** Share of an item that must be visible before it comes in, 0–1. Default 0.18. */
  threshold?: number;
  /** Blur at the start of `blur-in`, px. Items larger than `blurMaxArea` skip the blur. Default 10. */
  blur?: number;
  /** Largest item (px²) that gets the `blur-in` blur; bigger ones fade and settle only. Default 120000. */
  blurMaxArea?: number;
  /** IntersectionObserver root margin: a negative bottom margin reveals a little later. Default `0px 0px -6% 0px`. */
  rootMargin?: string;
  /** Which elements are items. Default the group's children. */
  itemSelector?: string;
}

const MARK = 'data-aui-sr';
const ITEMS = ':scope > *';

/**
 * 滚动进场 — the group's items fade, slide, zoom, sharpen or are wiped in with a gold edge as
 * they scroll into view, in document order, staggered within each batch that arrives
 * together (a later batch starts its own run). One IntersectionObserver per group, no
 * scroll listener; each item flips one data attribute and CSS transitions do the motion on
 * transform, opacity, clip-path (and a small blur only on small items). Without script the
 * content simply shows; reduced motion shows it at once. Revealed items keep an identity
 * transform (so nothing is laid out when an entrance ends): a `position: fixed` element
 * inside an item is placed relative to the item. `gold-wipe` uses each item's `::after` for
 * the gold edge, so keep that free on the items.
 */
export const ScrollReveal = React.forwardRef<HTMLElement, ScrollRevealProps>(
  (
    {
      as,
      variant = 'fade-up',
      distance = 28,
      duration = 760,
      stagger = 90,
      maxStagger = 720,
      delay = 0,
      once = true,
      threshold = 0.18,
      blur = 10,
      blurMaxArea = 120000,
      rootMargin = '0px 0px -6% 0px',
      itemSelector = ITEMS,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const ioRef = React.useRef<IntersectionObserver | null>(null);
    const items = React.useRef<HTMLElement[]>([]);
    const cfg = { stagger, maxStagger, delay, blurMaxArea, variant, itemSelector, once };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });

    const show = (el: HTMLElement, wait: number) => {
      el.style.setProperty('--fx-sr-delay', `${Math.round(wait)}ms`);
      el.setAttribute(MARK, 'in');
    };

    /** Finds the items, marks the new ones hidden and hands them to the observer. */
    const tag = React.useCallback(() => {
      const root = rootRef.current;
      if (!root) return;
      const c = cfgRef.current;
      let found: HTMLElement[];
      try {
        found = Array.from(root.querySelectorAll<HTMLElement>(c.itemSelector));
      } catch {
        found = [];
      }
      items.current = found;
      const io = ioRef.current;
      const instant = !io || reducedNow();
      for (const el of found) {
        if (el.getAttribute('data-aui-sr-v') !== c.variant)
          el.setAttribute('data-aui-sr-v', c.variant);
        if (!el.hasAttribute(MARK)) {
          if (instant) show(el, 0);
          else el.setAttribute(MARK, 'out');
        }
        // a big blurred layer costs a lot to raster: only small items blur
        if (c.variant === 'blur-in')
          el.toggleAttribute('data-aui-sr-flat', el.offsetWidth * el.offsetHeight > c.blurMaxArea);
        // a revealed item of a `once` group is done with the observer
        if (!(c.once && el.getAttribute(MARK) === 'in')) io?.observe(el);
      }
      root.setAttribute('data-ready', '');
    }, []);

    // one observer per group
    React.useLayoutEffect(() => {
      const root = rootRef.current;
      if (!root) return;
      if (typeof IntersectionObserver === 'undefined' || reducedNow()) {
        ioRef.current = null;
        tag();
        return;
      }
      const t = clamp(threshold, 0, 1);
      const io = new IntersectionObserver(
        (entries) => {
          const list = items.current;
          const coming: number[] = [];
          for (const e of entries) {
            const el = e.target as HTMLElement;
            const i = list.indexOf(el);
            if (i < 0) continue;
            const vh = e.rootBounds?.height ?? Infinity;
            // a tall item that can never show `threshold` of itself counts at half a viewport
            const enough =
              e.isIntersecting &&
              (e.intersectionRatio >= t - 1e-3 || e.intersectionRect.height >= vh * 0.5);
            if (enough && el.getAttribute(MARK) !== 'in') coming.push(i);
            else if (!e.isIntersecting && !once && el.getAttribute(MARK) === 'in') {
              el.style.setProperty('--fx-sr-delay', '0ms');
              el.setAttribute(MARK, 'out');
            }
          }
          if (!coming.length) return;
          const c = cfgRef.current;
          const delays = revealDelays(coming, c.stagger, c.maxStagger);
          for (const i of coming) {
            const el = list[i]!;
            show(el, c.delay + (delays.get(i) ?? 0));
            if (once) io.unobserve(el);
          }
        },
        { threshold: [0, t], rootMargin },
      );
      ioRef.current = io;
      tag();
      return () => {
        io.disconnect();
        ioRef.current = null;
      };
    }, [threshold, once, rootMargin, tag]);

    // items may change with the children: re-tag after each render
    React.useLayoutEffect(() => {
      tag();
    });

    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-reveal', className)}
        data-variant={variant}
        style={fxVars(
          {
            '--fx-sr-d': `${Math.max(0, distance)}px`,
            '--fx-sr-s': clamp(1 - Math.max(0, distance) / 350, 0.6, 1),
            '--fx-sr-dur': `${Math.max(0, duration)}ms`,
            '--fx-sr-blur': `${Math.max(0, blur)}px`,
          },
          style,
        )}
        {...props}
      >
        {children}
      </Comp>
    );
  },
);
ScrollReveal.displayName = 'ScrollReveal';
