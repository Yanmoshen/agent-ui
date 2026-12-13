/*
 * The interaction layer of the round charts: a focusable hit area over the plot, the
 * kraft-paper tooltip and a polite live region, like the cartesian HoverLayer, but the
 * active item comes from a hit test in polar space (angle and radius) the chart supplies.
 *
 * As there, nothing renders while the pointer moves: every tooltip body is rendered once
 * and hover only switches which one is visible and moves it by a transform; the chart's own
 * highlight (a slice lifted, the others dimmed, a veil rotated, rings moved) runs in
 * `onActive`, which writes transforms and opacity straight to the DOM.
 */
import * as React from 'react';

export interface PolarHoverProps {
  /** Size of the chart surface. */
  width: number;
  height: number;
  /** Item under the surface point (x, y), or -1. Read at pointer time (latest render). */
  hit: (x: number, y: number) => number;
  /** Items the keyboard walks through. */
  count: number;
  /** Where the tooltip points for item i when chosen from the keyboard (surface space). */
  anchor: (i: number) => readonly [number, number];
  /** Item i can be chosen (hidden slices are skipped by the keyboard). Default all. */
  enabled?: (i: number) => boolean;
  /** Pre-rendered tooltip bodies, one per item. */
  panels: readonly React.ReactNode[];
  /** Accessible name of the focusable plot. */
  label: string;
  tooltip?: boolean;
  /** Distance between pointer and tooltip, px. Default 12. */
  tooltipOffset?: number;
  /** The chart's own highlight for item i (-1: none). Called on change only. */
  onActive?: (i: number, prev: number) => void;
  /** The user's callback. */
  onActiveChange?: (index: number) => void;
}

interface Live {
  active: number;
  px: number;
  py: number;
  keyboard: boolean;
  sizes: ({ w: number; h: number } | undefined)[];
}

export function PolarHover({
  width,
  height,
  hit,
  count,
  anchor,
  enabled,
  panels,
  label,
  tooltip = true,
  tooltipOffset = 12,
  onActive,
  onActiveChange,
}: PolarHoverProps) {
  const tipRef = React.useRef<HTMLSpanElement>(null);
  const panelsRef = React.useRef<HTMLSpanElement>(null);
  const liveRef = React.useRef<HTMLSpanElement>(null);
  const live = React.useRef<Live>({ active: -1, px: 0, py: 0, keyboard: false, sizes: [] });
  // the latest render's callbacks and size, read from the event handlers
  const cur = React.useRef({
    hit,
    anchor,
    enabled,
    onActive,
    onActiveChange,
    width,
    height,
    count,
  });
  React.useLayoutEffect(() => {
    cur.current = { hit, anchor, enabled, onActive, onActiveChange, width, height, count };
  });

  const place = React.useCallback(
    (i: number) => {
      const tip = tipRef.current;
      if (!tip) return;
      const L = live.current;
      const c = cur.current;
      let size = L.sizes[i];
      if (!size) {
        const el = panelsRef.current?.children[i] as HTMLElement | undefined;
        if (el) size = L.sizes[i] = { w: el.offsetWidth, h: el.offsetHeight };
      }
      size ??= { w: 120, h: 60 };
      const [ax, ay] = L.keyboard ? c.anchor(i) : [L.px, L.py];
      const off = tooltipOffset;
      let x = ax + off;
      if (x + size.w > c.width - 2) x = ax - off - size.w;
      x = Math.max(2, Math.min(x, c.width - size.w - 2));
      let y = ay - size.h - off + 2;
      if (y < 2) y = ay + off;
      tip.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
    },
    [tooltipOffset],
  );

  const show = React.useCallback(
    (i: number) => {
      const L = live.current;
      const was = L.active;
      if (was !== i) {
        L.active = i;
        const list = panelsRef.current?.children;
        if (list) {
          (list[was] as HTMLElement | undefined)?.classList.remove('is-on');
          (list[i] as HTMLElement | undefined)?.classList.add('is-on');
        }
        cur.current.onActive?.(i, was);
        cur.current.onActiveChange?.(i);
        if (L.keyboard && liveRef.current) {
          const src = list?.[i] as HTMLElement | undefined;
          if (src) liveRef.current.textContent = src.textContent ?? '';
        }
        if (was < 0) tipRef.current?.classList.add('is-on');
      }
      place(i);
    },
    [place],
  );

  const hide = React.useCallback(() => {
    const L = live.current;
    if (L.active < 0) return;
    (panelsRef.current?.children[L.active] as HTMLElement | undefined)?.classList.remove('is-on');
    const was = L.active;
    L.active = -1;
    tipRef.current?.classList.remove('is-on');
    cur.current.onActive?.(-1, was);
    cur.current.onActiveChange?.(-1);
  }, []);

  // new tooltip contents: measure again on next show; a hidden or removed item drops hover
  React.useLayoutEffect(() => {
    live.current.sizes = [];
    const a = live.current.active;
    if (a >= 0 && (a >= count || (enabled && !enabled(a)))) hide();
  }, [panels, count, enabled, hide]);

  const onPointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    const L = live.current;
    L.keyboard = false;
    L.px = e.nativeEvent.offsetX;
    L.py = e.nativeEvent.offsetY;
    const i = cur.current.hit(L.px, L.py);
    if (i >= 0) show(i);
    else hide();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLSpanElement>) => {
    const { count: n, enabled: ok } = cur.current;
    if (!n) return;
    const L = live.current;
    const usable = (i: number) => !ok || ok(i);
    const step = (from: number, dir: 1 | -1) => {
      for (let k = 1; k <= n; k++) {
        const i = (((from + dir * k) % n) + n) % n;
        if (usable(i)) return i;
      }
      return -1;
    };
    let next = -2;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown')
      next = step(L.active < 0 ? -1 : L.active, 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp')
      next = step(L.active < 0 ? n : L.active, -1);
    else if (e.key === 'Home') next = step(-1, 1);
    else if (e.key === 'End') next = step(n, -1);
    else if (e.key === 'Escape') {
      if (L.active >= 0) {
        e.preventDefault();
        hide();
      }
      return;
    }
    if (next === -2) return;
    e.preventDefault();
    L.keyboard = true;
    if (next >= 0 && next !== L.active) show(next);
  };

  return (
    <>
      {tooltip ? (
        <span ref={tipRef} className="aui-chart-tip" aria-hidden="true">
          <span ref={panelsRef} className="aui-chart-tip-in">
            {panels.map((p, i) => (
              <span key={i} className="aui-chart-tip-panel">
                {p}
              </span>
            ))}
          </span>
        </span>
      ) : null}
      <span
        className="aui-chart-hit"
        tabIndex={0}
        role="group"
        aria-label={label}
        aria-roledescription="图表"
        style={{ left: 0, top: 0, width, height }}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerMove}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') hide();
        }}
        onKeyDown={onKeyDown}
        onBlur={hide}
      />
      <span ref={liveRef} className="aui-chart-sr" aria-live="polite" />
    </>
  );
}
