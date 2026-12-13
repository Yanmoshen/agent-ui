import * as React from 'react';
import { EnterRoot, useSplit, vars } from '../entrance/shared';
import type { IndexedToken, SplitBy } from '../entrance/split';
import { clamp, useRootRef, type TextEffectBaseProps } from '../text/shared';
import { useMotionGate } from '../use-motion-gate';

export interface ScrollRevealTextProps extends Omit<TextEffectBaseProps, 'color'> {
  /**
   * Where the reveal starts: when the paragraph's top reaches this far down the viewport,
   * % of its height from the top. Default 85.
   */
  start?: number;
  /**
   * Where it ends: when the paragraph's bottom reaches this far down the viewport, %.
   * Default 45.
   */
  end?: number;
  /** Opacity of the words not yet lit, 0–1. Default 0.16. */
  dimOpacity?: number;
  /** Light the text word by word (`word`, default) or character by character (`char`). */
  unit?: SplitBy;
  /** Colour of the lit text. Default the theme's gold-ink. */
  color?: string;
  /** Colour the current word flares to as it lights. Default the theme's bright gold. */
  highlightColor?: string;
  /** How many units light at once (the width of the lit front), ≥ 1. Default 3. */
  front?: number;
  /** How far an unlit unit sits below its line, em (it rises as it lights). Default 0.08. */
  rise?: number;
  /**
   * What moves it: `css` a scroll-driven animation per unit on a view timeline, `script`
   * one passive scroll listener writing only the units that change. `auto` (default) uses
   * `css` where view timelines exist and the text has at most `CSS_UNIT_LIMIT` units, else
   * `script`: with every unit animated, Chrome samples them all on each scrolled frame,
   * which measured 2.5–4× the script's main-thread time on a 100-word paragraph.
   */
  driver?: 'auto' | 'css' | 'script';
}

/** Most units the `auto` driver gives scroll-driven CSS animations. */
export const CSS_UNIT_LIMIT = 60;

/**
 * Each unit's share of the reveal, 0–1: it starts lighting at `a` and is fully lit at `b`;
 * its flare peaks at `m`. Units light in reading order with `front` of them in progress
 * at once.
 */
export function revealWindows(count: number, front = 3) {
  const n = Math.max(1, count);
  const w = Math.min(1, Math.max(1, front) / (n + Math.max(1, front) - 1));
  const step = n > 1 ? (1 - w) / (n - 1) : 0;
  return Array.from({ length: count }, (_, i) => {
    const a = i * step;
    return { a, b: a + w, m: a + w * 0.6 };
  });
}

/**
 * The reveal range on the paragraph's view timeline, as `cover` percentages: from the top
 * at `start`% of the viewport to the bottom at `end`%. `vh` is the viewport height and
 * `h` the paragraph's, in px.
 */
export function revealRange(start: number, end: number, vh: number, h: number) {
  const len = vh + h;
  if (!(len > 0)) return { from: 0, to: 100 };
  const from = (((100 - clamp(start, 0, 100)) / 100) * vh) / len;
  const to = (len - (clamp(end, 0, 100) / 100) * vh) / len;
  return { from: clamp(from * 100, 0, 100), to: clamp(Math.max(to, from + 0.01) * 100, 0, 100) };
}

/** Scroll-driven animations with named view timelines are available. */
const hasViewTimeline = () =>
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('view-timeline-name: --a') &&
  CSS.supports('animation-range: cover 0% cover 100%');

/**
 * Progress of one unit (0 dim – 1 lit) and its flare (0–1, peaking at its window's 60%)
 * at reveal progress `p`. The CSS keyframes draw the same curve; the fallback uses this.
 */
export function unitLight(p: number, w: { a: number; b: number; m: number }) {
  const k = clamp((p - w.a) / (w.b - w.a || 1), 0, 1);
  const flare = k <= 0 || k >= 1 ? 0 : k < 0.6 ? k / 0.6 : (1 - k) / 0.4;
  return { k, flare };
}

function Words({
  tokens,
  windows,
}: {
  tokens: readonly IndexedToken[];
  windows: readonly { a: number; b: number }[];
}) {
  return tokens.map((t, k) => {
    if (t.type === 'space') return <React.Fragment key={k}>{t.text}</React.Fragment>;
    if (t.type === 'break') return <br key={k} />;
    return (
      <span key={k} className="aui-fx-g">
        {t.units.map((u) => (
          <span
            key={u.i}
            className="aui-fx-u aui-fx-sr-ink"
            style={
              {
                '--a': windows[u.i]?.a.toFixed(4),
                '--b': windows[u.i]?.b.toFixed(4),
              } as React.CSSProperties
            }
          >
            {u.text}
          </span>
        ))}
      </span>
    );
  });
}

/**
 * 滚动点亮文字 — a paragraph whose words light from dim to full gold-ink as it scrolls
 * through the viewport, in reading order; the word at the lit front rises a hair and
 * flares a brighter gold for a moment before it settles. Scroll-linked and reversible.
 *
 * Short texts (see `driver`), where the browser has view timelines: the paragraph names
 * one (`view-timeline-name`) and each unit runs one CSS animation on it (opacity, colour
 * and rise), its range a slice of the paragraph's; nothing runs while the page is still.
 * (One animation per unit on the unit itself measured cheapest among the CSS options: a
 * shared animated custom property restyles every descendant each frame, and a second
 * flare layer per unit doubles the work.) Long texts, and browsers without view
 * timelines: one passive scroll listener (on a frame, while on screen) writes the same
 * curve to the few units whose state changed, from positions cached on resize and
 * IntersectionObserver callbacks; no layout is read while scrolling. Split units are `aria-hidden`; the text is read once. Paused off screen;
 * reduced motion shows it fully lit.
 */
export const ScrollRevealText = React.forwardRef<HTMLElement, ScrollRevealTextProps>(
  (
    {
      as = 'p',
      start = 85,
      end = 45,
      dimOpacity = 0.16,
      unit = 'word',
      color,
      highlightColor,
      front = 3,
      rise = 0.08,
      driver = 'auto',
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const { text, tokens, count } = useSplit(children, unit);
    const gate = useMotionGate(rootRef);
    const windows = React.useMemo(() => revealWindows(count, front), [count, front]);
    const dim = clamp(dimOpacity, 0, 1);
    const [supported] = React.useState(hasViewTimeline);
    const native =
      driver === 'css'
        ? supported
        : driver === 'script'
          ? false
          : supported && count <= CSS_UNIT_LIMIT;

    // ---- view timeline: only the range is set here (on resize) ----
    React.useLayoutEffect(() => {
      const root = rootRef.current;
      if (!native || gate.reduced || !root) return;
      let key = '';
      const place = () => {
        const r = revealRange(start, end, window.innerHeight, root.offsetHeight);
        const k = `${r.from.toFixed(2)}|${r.to.toFixed(2)}`;
        if (k === key) return;
        key = k;
        root.style.setProperty('--fx-from', r.from.toFixed(2));
        root.style.setProperty('--fx-to', r.to.toFixed(2));
      };
      let ro: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(place);
        ro.observe(root);
      } else place();
      window.addEventListener('resize', place);
      return () => {
        ro?.disconnect();
        window.removeEventListener('resize', place);
      };
    }, [native, gate.reduced, rootRef, start, end]);

    // ---- fallback: the same curve, written to the units that changed ----
    React.useEffect(() => {
      const root = rootRef.current;
      if (native || gate.reduced || !root || !gate.running) return;
      const units = Array.from(root.querySelectorAll<HTMLElement>('.aui-fx-sr-ink'));
      // last written state per unit, quantised (k to 1/500, flare to 1/100)
      const last = new Int32Array(units.length).fill(-1);
      let top = 0,
        h = 0,
        frame = 0;
      const progress = () => {
        frame = 0;
        const vh = window.innerHeight;
        const y = window.scrollY;
        // the top at start% → 0, the bottom at end% → 1
        const a = top - (clamp(start, 0, 100) / 100) * vh;
        const b = top + h - (clamp(end, 0, 100) / 100) * vh;
        const p = b > a ? clamp((y - a) / (b - a), 0, 1) : y >= a ? 1 : 0;
        units.forEach((u, i) => {
          const w = windows[i];
          if (!w) return;
          const { k, flare } = unitLight(p, w);
          const key = Math.round(k * 500) * 101 + Math.round(flare * 100);
          if (key === last[i]) return;
          last[i] = key;
          u.style.opacity = (dim + (1 - dim) * Math.min(1, k / 0.6)).toFixed(3);
          u.style.transform = `translateY(${(rise * (1 - Math.min(1, k / 0.6))).toFixed(3)}em)`;
          u.style.color =
            flare > 0.01
              ? `color-mix(in srgb, var(--fx-sr-hl, var(--aui-fx-sr-hl)) ${Math.round(flare * 100)}%, currentColor)`
              : '';
        });
      };
      const onScroll = () => {
        if (!frame) frame = requestAnimationFrame(progress);
      };
      const cache = (rect: DOMRectReadOnly) => {
        top = rect.top + window.scrollY;
        h = rect.height;
        onScroll();
      };
      // positions come with the observer's entries (no layout read of ours)
      const io =
        typeof IntersectionObserver !== 'undefined'
          ? new IntersectionObserver((entries) => {
              const e = entries[entries.length - 1];
              if (e) cache(e.boundingClientRect);
            })
          : undefined;
      io?.observe(root);
      const ro =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(() => cache(root.getBoundingClientRect()))
          : undefined;
      ro?.observe(root);
      if (!io && !ro) cache(root.getBoundingClientRect());
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      return () => {
        io?.disconnect();
        ro?.disconnect();
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        if (frame) cancelAnimationFrame(frame);
      };
    }, [native, gate.reduced, gate.running, rootRef, start, end, windows, dim, rise]);

    return (
      <EnterRoot
        ref={ref}
        as={as}
        fx="aui-fx-sreveal"
        text={text}
        data-native={native && !gate.reduced ? '' : undefined}
        data-reduced={gate.reduced ? '' : undefined}
        data-paused={!gate.running ? '' : undefined}
        style={vars(
          {
            '--fx-color': color,
            '--fx-sr-hl': highlightColor,
            '--fx-dim': dim,
            '--fx-rise': `${rise}em`,
          },
          style,
        )}
        {...props}
      >
        <span className="aui-fx-split" aria-hidden="true">
          <Words tokens={tokens} windows={windows} />
        </span>
      </EnterRoot>
    );
  },
);
ScrollRevealText.displayName = 'ScrollRevealText';
