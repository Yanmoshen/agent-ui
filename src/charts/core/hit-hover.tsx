/*
 * The interaction layer for charts whose items are not along one axis (round charts,
 * scatter, bubbles, heatmaps, calendars): a focusable hit area over the plot, the
 * kraft-paper tooltip and a polite live region, like the cartesian HoverLayer, but the
 * active item comes from a hit test the chart supplies (polar, nearest point, grid cell).
 *
 * As there, nothing renders while the pointer moves: every tooltip body is rendered once
 * and hover only switches which one is visible and moves it by a transform; the chart's own
 * highlight (a slice lifted, the others dimmed, a veil, rings moved) runs in `onActive`,
 * which writes transforms and opacity straight to the DOM. For many items leave `panels`
 * out and give `renderPanel`: one tooltip is then filled per item (one small layout each).
 */
import * as React from 'react';

export interface HitHoverProps {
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
  panels?: readonly React.ReactNode[] | null;
  /** Tooltip body for one item (many items, no `panels`). */
  renderPanel?: (i: number) => React.ReactNode;
  /**
   * Keyboard moves other than along the item order (arrow keys in a grid): the next item for
   * `key` from item i (-1: none yet), or undefined for the default order.
   */
  onStep?: (i: number, key: string) => number | undefined;
  /**
   * A drag across the plot (brush to zoom), surface space. Hover is off while one runs; a
   * press that moves less than 4 px stays a click and never starts one.
   */
  onDrag?: (
    phase: 'move' | 'end' | 'cancel',
    from: readonly [number, number],
    to: readonly [number, number],
  ) => void;
  /** Drags start from touch too (the browser keeps vertical pans, see `touchAction`). */
  dragTouch?: boolean;
  /** CSS touch-action of the plot. Default `pan-y`. */
  touchAction?: string;
  /** A click (or Enter on the active item) at a surface point; i is -1 beside every item. */
  onSelect?: (i: number, at: readonly [number, number]) => void;
  /** Lets the chart drop the hover, or test again under a still pointer (after a zoom). */
  control?: React.Ref<HitControl>;
  /** Keep the tooltip inside the surface at the bottom too. */
  clampTip?: boolean;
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

export interface HitControl {
  hide: () => void;
  /** Runs the hit test again where the pointer is. */
  refresh: () => void;
}

interface Live {
  active: number;
  px: number;
  py: number;
  keyboard: boolean;
  sizes: ({ w: number; h: number } | undefined)[];
  dynSize: { w: number; h: number } | null;
  /** Where a press started, and whether it has become a drag. */
  down: readonly [number, number] | null;
  dragging: boolean;
  /** The last press became a drag, so the click that follows it is not one. */
  dragged: boolean;
  /** The pointer is over the plot. */
  inside: boolean;
}

export function HitHover({
  width,
  height,
  hit,
  count,
  anchor,
  enabled,
  panels,
  renderPanel,
  onStep,
  onDrag,
  dragTouch = false,
  touchAction,
  onSelect,
  control,
  clampTip = false,
  label,
  tooltip = true,
  tooltipOffset = 12,
  onActive,
  onActiveChange,
}: HitHoverProps) {
  const tipRef = React.useRef<HTMLSpanElement>(null);
  const panelsRef = React.useRef<HTMLSpanElement>(null);
  const liveRef = React.useRef<HTMLSpanElement>(null);
  const live = React.useRef<Live>({
    active: -1,
    px: 0,
    py: 0,
    keyboard: false,
    sizes: [],
    dynSize: null,
    down: null,
    dragging: false,
    dragged: false,
    inside: false,
  });
  const prerender = !!panels;
  const [dynIndex, setDynIndex] = React.useState(-1);
  // the latest render's callbacks and size, read from the event handlers
  const cur = React.useRef({
    hit,
    anchor,
    enabled,
    onActive,
    onActiveChange,
    onStep,
    onDrag,
    onSelect,
    width,
    height,
    count,
  });
  React.useLayoutEffect(() => {
    cur.current = {
      hit,
      anchor,
      enabled,
      onActive,
      onActiveChange,
      onStep,
      onDrag,
      onSelect,
      width,
      height,
      count,
    };
  });

  const place = React.useCallback(
    (i: number) => {
      const tip = tipRef.current;
      if (!tip) return;
      const L = live.current;
      const c = cur.current;
      let size = prerender ? L.sizes[i] : (L.dynSize ?? undefined);
      if (!size && prerender) {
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
      if (clampTip) y = Math.max(2, Math.min(y, c.height - size.h - 2));
      tip.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
    },
    [tooltipOffset, prerender, clampTip],
  );

  const show = React.useCallback(
    (i: number) => {
      const L = live.current;
      const was = L.active;
      if (was !== i) {
        L.active = i;
        const list = prerender ? panelsRef.current?.children : null;
        if (!prerender) setDynIndex(i);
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
    [place, prerender],
  );

  const hide = React.useCallback(() => {
    const L = live.current;
    if (L.active < 0) return;
    if (prerender)
      (panelsRef.current?.children[L.active] as HTMLElement | undefined)?.classList.remove('is-on');
    const was = L.active;
    L.active = -1;
    tipRef.current?.classList.remove('is-on');
    cur.current.onActive?.(-1, was);
    cur.current.onActiveChange?.(-1);
  }, [prerender]);

  React.useImperativeHandle(
    control,
    () => ({
      hide,
      refresh: () => {
        const L = live.current;
        if (L.dragging) return;
        if (L.keyboard) {
          if (L.active >= 0) place(L.active);
          return;
        }
        if (!L.inside) return;
        const i = cur.current.hit(L.px, L.py);
        if (i >= 0) show(i);
        else hide();
      },
    }),
    [hide, place, show],
  );

  // new tooltip contents: measure again on next show; a hidden or removed item drops hover
  React.useLayoutEffect(() => {
    live.current.sizes = [];
    const a = live.current.active;
    if (a >= 0 && (a >= count || (enabled && !enabled(a)))) hide();
  }, [panels, count, enabled, hide]);

  // filled tooltip: measure after the new content rendered, then place it
  React.useLayoutEffect(() => {
    if (prerender || dynIndex < 0) return;
    const el = panelsRef.current?.firstElementChild as HTMLElement | null;
    if (!el) return;
    const L = live.current;
    L.dynSize = { w: el.offsetWidth, h: el.offsetHeight };
    if (L.keyboard && liveRef.current) liveRef.current.textContent = el.textContent;
    if (L.active >= 0) place(L.active);
  }, [dynIndex, prerender, place]);

  const onPointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    const L = live.current;
    L.keyboard = false;
    L.inside = true;
    L.px = e.nativeEvent.offsetX;
    L.py = e.nativeEvent.offsetY;
    if (L.down && cur.current.onDrag) {
      if (!L.dragging && Math.hypot(L.px - L.down[0], L.py - L.down[1]) >= 4) {
        L.dragging = true;
        L.dragged = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        hide();
      }
      if (L.dragging) {
        cur.current.onDrag('move', L.down, [L.px, L.py]);
        return;
      }
    }
    const i = cur.current.hit(L.px, L.py);
    if (i >= 0) show(i);
    else hide();
  };

  const onPointerDown = (e: React.PointerEvent<HTMLSpanElement>) => {
    const L = live.current;
    L.dragged = false;
    if (cur.current.onDrag && e.button === 0 && (dragTouch || e.pointerType !== 'touch'))
      L.down = [e.nativeEvent.offsetX, e.nativeEvent.offsetY];
    onPointerMove(e);
  };
  const endDrag = (phase: 'end' | 'cancel') => {
    const L = live.current;
    if (L.dragging && L.down) cur.current.onDrag?.(phase, L.down, [L.px, L.py]);
    L.down = null;
    L.dragging = false;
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
    let next = e.key === 'Escape' ? -2 : (cur.current.onStep?.(L.active, e.key) ?? -2);
    if (next !== -2) {
      // the chart decided
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown')
      next = step(L.active < 0 ? -1 : L.active, 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp')
      next = step(L.active < 0 ? n : L.active, -1);
    else if (e.key === 'Home') next = step(-1, 1);
    else if (e.key === 'End') next = step(n, -1);
    else if (e.key === 'Escape') {
      if (L.dragging) {
        e.preventDefault();
        endDrag('cancel');
      } else if (L.active >= 0) {
        e.preventDefault();
        hide();
      }
      return;
    }
    if (next === -2) {
      if ((e.key === 'Enter' || e.key === ' ') && cur.current.onSelect && L.active >= 0) {
        e.preventDefault();
        cur.current.onSelect(L.active, cur.current.anchor(L.active));
      }
      return;
    }
    e.preventDefault();
    L.keyboard = true;
    if (next >= 0 && next !== L.active) show(next);
  };

  return (
    <>
      {tooltip ? (
        <span ref={tipRef} className="aui-chart-tip" aria-hidden="true">
          <span ref={panelsRef} className="aui-chart-tip-in">
            {panels ? (
              panels.map((p, i) => (
                <span key={i} className="aui-chart-tip-panel">
                  {p}
                </span>
              ))
            ) : dynIndex >= 0 && dynIndex < count && renderPanel ? (
              <span className="aui-chart-tip-panel is-on">{renderPanel(dynIndex)}</span>
            ) : null}
          </span>
        </span>
      ) : null}
      <span
        className="aui-chart-hit"
        tabIndex={0}
        role="group"
        aria-label={label}
        aria-roledescription="图表"
        style={{ left: 0, top: 0, width, height, touchAction }}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={() => endDrag('end')}
        onPointerCancel={() => endDrag('cancel')}
        onClick={(e) => {
          if (live.current.dragged || !cur.current.onSelect) return;
          const at = [e.nativeEvent.offsetX, e.nativeEvent.offsetY] as const;
          cur.current.onSelect(cur.current.hit(at[0], at[1]), at);
        }}
        onPointerLeave={(e) => {
          live.current.inside = false;
          if (e.pointerType !== 'touch' && !live.current.dragging) hide();
        }}
        onKeyDown={onKeyDown}
        onBlur={hide}
      />
      <span ref={liveRef} className="aui-chart-sr" aria-live="polite" />
    </>
  );
}
