/*
 * The interaction layer over a chart: crosshair, gold ring markers, the dimming veil for
 * bars, and the kraft-paper tooltip; keyboard arrows move the active point.
 *
 * Everything here is HTML laid over the SVG and moved with transforms only, written
 * straight to the DOM from the pointer handler (no React render per move): Chrome lays an
 * SVG out again on any style change inside it, so the marks themselves never change while
 * hovering. The nearest point comes from a binary search over the points' x positions, so
 * one listener on one hit area serves any number of points. Up to `prerenderLimit` points
 * every tooltip is rendered once and hover only switches which one is visible (no layout
 * while hovering); above that one tooltip is filled per point (one small layout per change).
 */
import * as React from 'react';
import { cn } from '../../lib/cn';
import { bandIndex, nearestIndex } from './scales';

export interface HoverMarker {
  color: string;
  /** Plot-space y of each point (NaN: no marker there). */
  ys: readonly number[];
  hidden?: boolean;
}

export interface HoverGeometry {
  /** Size of the whole chart surface. */
  width: number;
  height: number;
  /** The plot rectangle inside the surface. */
  plot: { left: number; top: number; width: number; height: number };
  /** Points run along x (columns, lines) or along y (horizontal bars). */
  orientation: 'x' | 'y';
  /** Plot-space position of each point along the orientation axis, ascending. */
  positions: readonly number[];
  /** Width of the highlighted band (bars); 0 for no veil. */
  band: number;
  /**
   * Edges of adjoining bands of any width (histogram bins, funnel stages), ascending, one
   * more than there are points. The active point is then the band under the pointer, and the
   * veil (if `band` > 0) opens over exactly that band.
   */
  edges?: readonly number[];
  /** Draw the vertical (or horizontal) dashed crosshair. */
  crosshair: boolean;
  markers: readonly HoverMarker[];
  /** Plot-space cross-axis position the tooltip points at, per point. */
  anchor: readonly number[];
}

export interface HoverLayerProps {
  geometry: HoverGeometry;
  /** Pre-rendered tooltip bodies, one per point (small data). */
  panels?: readonly React.ReactNode[] | null;
  /** Tooltip body for one point (large data). */
  renderPanel?: (index: number) => React.ReactNode;
  /** Accessible name of the focusable plot. */
  label: string;
  tooltip?: boolean;
  /** Ring radius, halo radius, ring stroke (px). */
  ringRadius?: number;
  haloRadius?: number;
  ringWidth?: number;
  /** Distance between pointer / point and the tooltip, px. */
  tooltipOffset?: number;
  onActiveChange?: (index: number) => void;
}

interface Live {
  active: number;
  px: number;
  py: number;
  keyboard: boolean;
  sizes: { w: number; h: number }[];
  dynSize: { w: number; h: number } | null;
  ringShown: boolean[];
}

export function HoverLayer({
  geometry,
  panels,
  renderPanel,
  label,
  tooltip = true,
  ringRadius = 3.6,
  haloRadius = 7,
  ringWidth = 1.8,
  tooltipOffset = 12,
  onActiveChange,
}: HoverLayerProps) {
  const g = geometry;
  const hoverRef = React.useRef<HTMLSpanElement>(null);
  const crossRef = React.useRef<HTMLSpanElement>(null);
  const veilARef = React.useRef<HTMLSpanElement>(null);
  const veilBRef = React.useRef<HTMLSpanElement>(null);
  const ringsRef = React.useRef<HTMLSpanElement>(null);
  const tipRef = React.useRef<HTMLSpanElement>(null);
  const panelsRef = React.useRef<HTMLSpanElement>(null);
  const liveRef = React.useRef<HTMLSpanElement>(null);
  const geomRef = React.useRef(g);
  const live = React.useRef<Live>({
    active: -1,
    px: 0,
    py: 0,
    keyboard: false,
    sizes: [],
    dynSize: null,
    ringShown: [],
  });
  const [dynIndex, setDynIndex] = React.useState(-1);
  const prerender = !!panels;
  const cbRef = React.useRef(onActiveChange);
  React.useEffect(() => {
    cbRef.current = onActiveChange;
  });

  /** Writes every moving part for point `i`; no reads except cached sizes. */
  const place = React.useCallback(
    (i: number) => {
      const geo = geomRef.current;
      const L = live.current;
      const { plot, orientation: o } = geo;
      const pos = geo.positions[i] ?? 0;
      const cx = o === 'x' ? pos : (geo.anchor[i] ?? 0);
      const cy = o === 'x' ? (geo.anchor[i] ?? 0) : pos;
      if (crossRef.current) {
        crossRef.current.style.transform =
          o === 'x' ? `translate3d(${pos}px,0,0)` : `translate3d(0,${pos}px,0)`;
      }
      if (geo.band > 0 && veilARef.current && veilBRef.current) {
        const full = o === 'x' ? plot.width : plot.height;
        const from = geo.edges ? (geo.edges[i] ?? 0) : pos - geo.band / 2;
        const to = geo.edges ? (geo.edges[i + 1] ?? full) : pos + geo.band / 2;
        const a = Math.max(0, from) / Math.max(1, full);
        const b = Math.max(0, full - to) / Math.max(1, full);
        const axis = o === 'x' ? 'X' : 'Y';
        veilARef.current.style.transform = `scale${axis}(${a})`;
        veilBRef.current.style.transform = `scale${axis}(${b})`;
      }
      const rings = ringsRef.current?.children;
      if (rings) {
        geo.markers.forEach((m, s) => {
          const el = rings[s] as HTMLElement | undefined;
          if (!el) return;
          const y = m.ys[i] ?? NaN;
          const show = !m.hidden && Number.isFinite(y);
          if (show) el.style.transform = `translate3d(${pos}px,${y}px,0)`;
          if (L.ringShown[s] !== show) {
            L.ringShown[s] = show;
            el.style.opacity = show ? '' : '0';
          }
        });
      }
      // tooltip: beside the pointer (or the point, from the keyboard), flipped at the edges
      const tip = tipRef.current;
      if (!tip) return;
      let size = prerender ? L.sizes[i] : L.dynSize;
      if (!size && prerender) {
        const el = panelsRef.current?.children[i] as HTMLElement | undefined;
        if (el) size = L.sizes[i] = { w: el.offsetWidth, h: el.offsetHeight };
      }
      size ??= { w: 120, h: 60 };
      const off = tooltipOffset;
      const ax = plot.left + (o === 'x' && !L.keyboard ? L.px : cx);
      const ay = plot.top + (o === 'y' && !L.keyboard ? L.py : cy);
      let x = ax + off;
      if (x + size.w > geo.width - 2) x = ax - off - size.w;
      x = Math.max(2, Math.min(x, geo.width - size.w - 2));
      let y = ay - size.h - off + 2;
      if (y < 2) y = ay + off;
      tip.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
    },
    [prerender, tooltipOffset],
  );

  const show = React.useCallback(
    (i: number) => {
      const L = live.current;
      const was = L.active;
      L.active = i;
      if (was !== i) {
        if (prerender) {
          const list = panelsRef.current?.children;
          if (list) {
            (list[was] as HTMLElement | undefined)?.classList.remove('is-on');
            (list[i] as HTMLElement | undefined)?.classList.add('is-on');
          }
        } else {
          setDynIndex(i);
        }
        cbRef.current?.(i);
        if (L.keyboard && liveRef.current) {
          const src = prerender
            ? (panelsRef.current?.children[i] as HTMLElement | undefined)
            : null;
          if (src) liveRef.current.textContent = src.textContent ?? '';
        }
      }
      if (was < 0) {
        hoverRef.current?.classList.add('is-active');
        tipRef.current?.classList.add('is-on');
      }
      place(i);
    },
    [place, prerender],
  );

  const hide = React.useCallback(() => {
    const L = live.current;
    if (L.active < 0) return;
    if (prerender) {
      (panelsRef.current?.children[L.active] as HTMLElement | undefined)?.classList.remove('is-on');
    }
    L.active = -1;
    hoverRef.current?.classList.remove('is-active');
    tipRef.current?.classList.remove('is-on');
    cbRef.current?.(-1);
  }, [prerender]);

  // geometry follows every render (resize, data tween); a visible tooltip follows it
  React.useLayoutEffect(() => {
    geomRef.current = g;
    if (live.current.active >= 0) {
      const n = g.positions.length;
      if (live.current.active >= n) hide();
      else place(live.current.active);
    }
  });

  // pre-rendered tooltips: forget their sizes when their content changes; each one is
  // measured the first time it shows (the page is laid out by then, so it costs no layout)
  React.useLayoutEffect(() => {
    live.current.sizes = [];
  }, [panels]);

  // filled tooltip: measure after the new content rendered, then place it
  React.useLayoutEffect(() => {
    if (prerender || dynIndex < 0) return;
    const el = panelsRef.current?.firstElementChild as HTMLElement | null;
    if (!el) return;
    live.current.dynSize = { w: el.offsetWidth, h: el.offsetHeight };
    if (live.current.keyboard && liveRef.current) liveRef.current.textContent = el.textContent;
    if (live.current.active >= 0) place(live.current.active);
  }, [dynIndex, prerender, place]);

  const onPointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    const L = live.current;
    L.keyboard = false;
    L.px = e.nativeEvent.offsetX;
    L.py = e.nativeEvent.offsetY;
    const geo = geomRef.current;
    const at = geo.orientation === 'x' ? L.px : L.py;
    const i = geo.edges ? bandIndex(geo.edges, at) : nearestIndex(geo.positions, at);
    if (i >= 0) show(i);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLSpanElement>) => {
    const n = geomRef.current.positions.length;
    if (!n) return;
    const L = live.current;
    const cur = L.active;
    let next = -2;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown')
      next = cur < 0 ? 0 : Math.min(n - 1, cur + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp')
      next = cur < 0 ? n - 1 : Math.max(0, cur - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    else if (e.key === 'PageDown') next = Math.min(n - 1, Math.max(0, cur) + Math.ceil(n / 10));
    else if (e.key === 'PageUp') next = Math.max(0, cur - Math.ceil(n / 10));
    else if (e.key === 'Escape') {
      if (cur >= 0) {
        e.preventDefault();
        hide();
      }
      return;
    }
    if (next === -2) return;
    e.preventDefault();
    L.keyboard = true;
    if (next !== cur) show(next);
  };

  const { plot } = g;
  const vertical = g.orientation === 'x';
  return (
    <>
      <span
        ref={hoverRef}
        className="aui-chart-hover"
        aria-hidden="true"
        style={{ left: plot.left, top: plot.top, width: plot.width, height: plot.height }}
      >
        {g.band > 0 ? (
          <>
            <span
              ref={veilARef}
              className={cn('aui-chart-veil', vertical ? 'is-start-x' : 'is-start-y')}
            />
            <span
              ref={veilBRef}
              className={cn('aui-chart-veil', vertical ? 'is-end-x' : 'is-end-y')}
            />
          </>
        ) : null}
        {g.crosshair ? (
          <span ref={crossRef} className={cn('aui-chart-cross', !vertical && 'is-y')} />
        ) : null}
        <span ref={ringsRef}>
          {g.markers.map((m, s) => (
            <span
              key={s}
              className="aui-chart-ring"
              style={
                {
                  '--c': m.color,
                  '--r': `${ringRadius}px`,
                  '--halo': `${haloRadius}px`,
                  '--rw': `${ringWidth}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </span>
      </span>
      {tooltip ? (
        <span ref={tipRef} className="aui-chart-tip" aria-hidden="true">
          <span ref={panelsRef} className="aui-chart-tip-in">
            {prerender ? (
              panels!.map((p, i) => (
                <span key={i} className="aui-chart-tip-panel">
                  {p}
                </span>
              ))
            ) : dynIndex >= 0 && renderPanel ? (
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
        style={{ left: plot.left, top: plot.top, width: plot.width, height: plot.height }}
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

/** One tooltip body: a title and rows of swatch, name and value. */
export function TooltipBody({
  title,
  rows,
}: {
  title: React.ReactNode;
  rows: readonly {
    key: string;
    name: string;
    /** Swatch colour; none for a plain row. */
    color?: string;
    shape?: 'line' | 'block';
    value: string;
  }[];
}) {
  return (
    <>
      <span className="aui-chart-tip-title">{title}</span>
      {rows.map((r) => (
        <span key={r.key} className="aui-chart-tip-row">
          {r.color ? (
            <span
              className={cn('aui-chart-swatch', r.shape === 'line' && 'is-line')}
              style={{ '--c': r.color } as React.CSSProperties}
            />
          ) : null}
          <i>{r.name}</i>
          <em>{r.value}</em>
        </span>
      ))}
    </>
  );
}
