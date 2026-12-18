/*
 * MapChart (地图图表): choropleth, scatter/bubble markers, and curved hub routes on China
 * provincial, World country-level, or custom GeoJSON/TopoJSON datasets.
 *
 * Performance architecture (4× CPU throttle, zero long tasks, zero hover/zoom layout):
 * - Base map paths live in a GPU-composited transform stage (`translate3d` + `scale`), so wheel
 *   zoom and drag pan write a single CSS transform without React re-renders or DOM layout.
 * - Hover and selection highlights render on an `InkLayer` canvas using cached `Path2D` shapes,
 *   leaving the base SVG untouched during pointer sweeps.
 * - Data updates tween region ramp positions via a single rAF loop that updates `style.fill`
 *   only on changed `<path>` nodes and stops completely when finished.
 * - Optional marker pulse animations use compositor-only `transform`/`opacity` CSS keyframes and
 *   pause automatically when off screen (`useOnScreen`) or under `prefers-reduced-motion`.
 */
import * as React from 'react';
import { geoMercator, geoPath, type GeoProjection } from 'd3-geo';
import { makeFormat } from '../core/data';
import { ChartContainer, type PlotContext } from '../core/frame';
import { HitHover, type HitControl } from '../core/hit-hover';
import { TooltipBody } from '../core/hover';
import { InkLayer, type InkHandle } from '../core/ink';
import { rampAt, rampColor, rampDomain, rampGradient } from '../core/ramp';
import { useOnScreen, useWheel, wheelPx } from '../core/schedule';
import { ChartDefs } from '../core/svg';
import { easeInOut } from '../core/tween';
import { frameProps, textTitle, type ChartFrameProps } from '../core/types';
import {
  bindRegionData,
  buildRegionIndex,
  clampMapTransform,
  createProjection,
  hitRegion2D,
  matchRegion,
  normalizeMap,
  projectRegions,
  routeArcPath,
  zoomMapAt,
  type MapTransform,
  type NormalizedMap,
  type ProjectedRegion,
  type RegionIndex,
} from './core';
import type {
  MapDatum,
  MapInput,
  MapMarker,
  MapProjectionName,
  MapRegionInfo,
  MapRoute,
} from './types';

export interface MapChartProps extends ChartFrameProps {
  /** Map dataset (`chinaMap`, `worldMap`, GeoJSON FeatureCollection, or TopoJSON Topology). */
  map: MapInput;
  /** Choropleth regional data. */
  data?: readonly MapDatum[];
  /** Field in `data` used to match regions (default auto-checks `id`, `adcode`, `code`, `name`, `region`). */
  regionKey?: string;
  /** Field in `data` holding the numeric value. Default `'value'`. */
  valueKey?: string;
  /** Metric label shown in tooltips. Default `'数值'`. */
  valueName?: string;
  /** Label shown when a region has no value. Default `'暂无数据'`. */
  noDataText?: string;

  /** Fixed `[min, max]` for the sequential gold colour scale so colours stay stable across updates. */
  domain?: readonly [number, number];
  /** Custom sequential colour stops (low to high). Default: paper-to-gold ramp `--aui-chart-seq-0..5`. */
  colors?: readonly string[];
  /** Fill colour for regions with no data. Default `'var(--aui-chart-seq-empty)'`. */
  emptyColor?: string;
  /** Region border colour and width, px. Default `'var(--aui-chart-ring)'` / `0.75`. */
  borderColor?: string;
  borderWidth?: number;
  /** Gold hover/selected rim width, px. Default `1.6` / `2`. */
  hoverBorderWidth?: number;
  selectedBorderWidth?: number;

  /** Projection preset or custom `d3-geo` projection. Default `'auto'`. */
  projection?: MapProjectionName | GeoProjection;
  /** Padding inside the map viewport when fitting geometry, px. Default `14`. */
  padding?: number;
  /** Feature ids to omit (defaults to dataset's `defaultExclude`, e.g. Antarctica on world map). */
  exclude?: readonly string[];
  /** Show the inset box when the dataset provides one (e.g. South China Sea inset). Default `true`. */
  showInset?: boolean;
  /** Show subtle region labels on larger regions. Default `false`. */
  showLabels?: boolean;
  /** Region label font size, px. Default `10`. */
  labelFontSize?: number;

  /** Optional point/bubble markers at `[lon, lat]` coordinates. */
  markers?: readonly MapMarker[];
  /** Marker radius range `[min, max]` in px when scaled by `value`. Default `[4.5, 13]`. */
  markerRadius?: readonly [number, number];
  /** Show subtle pulse rings around markers (pauses off screen & under reduced motion). Default `false`. */
  markerPulse?: boolean;
  /** Pulse cycle duration, ms. Default `2200`. */
  markerPulseMs?: number;
  /** Number of pulse ripples per entrance/replay, or `'infinite'` for continuous beacons. Default `2`. */
  markerPulseCount?: number | 'infinite';
  /** Show labels next to markers. Default `true` when `markers.length <= 16`. */
  showMarkerLabels?: boolean;

  /** Optional curved hub/connection routes between `[lon, lat]` coordinates. */
  routes?: readonly MapRoute[];
  /** Route stroke width range `[min, max]` in px. Default `[1.4, 3.2]`. */
  routeWidth?: readonly [number, number];
  /** Default quadratic arc curvature ratio. Default `0.22`. */
  routeCurvature?: number;
  /** Route base opacity. Default `0.86`. */
  routeOpacity?: number;
  /** Route entrance curtain draw duration, ms. Default `950`. */
  routeDrawMs?: number;

  /** Enable wheel zoom, pointer drag pan, and compact zoom controls. Default `true`. */
  zoomable?: boolean;
  /** Minimum and maximum zoom scale. Default `1` / `6`. */
  minZoom?: number;
  maxZoom?: number;
  /** Zoom step multiplier per button click or wheel notch. Default `1.35`. */
  zoomStep?: number;
  /** Show compact `+` / `−` / `重置` buttons in top-right corner when `zoomable`. Default `true`. */
  showZoomControls?: boolean;

  /** Controlled selected region id/name. */
  selectedRegion?: string | null;
  /** Uncontrolled initial selected region id/name. */
  defaultSelectedRegion?: string | null;
  /** Called when a region is clicked or activated with Enter. */
  onRegionClick?: (region: MapRegionInfo | null) => void;
  /** Called when a marker is clicked or activated with Enter. */
  onMarkerClick?: (marker: MapMarker, index: number) => void;

  /** Width of the continuous colour-bar legend, px. Default `140`. */
  legendWidth?: number;
  /** Entrance sweep duration and delay, ms. Default `900` / `60`. */
  enterMs?: number;
  enterDelay?: number;
  /** Up to this many hit items every tooltip is pre-rendered; above, one is filled dynamically. Default `60`. */
  tooltipPrerenderLimit?: number;
}

const DEFAULT_MARKER_RADIUS = [4.5, 13] as const;
const DEFAULT_ROUTE_WIDTH = [1.4, 3.2] as const;
const IDENTITY_TRANSFORM: MapTransform = { tx: 0, ty: 0, scale: 1 };

const r2 = (v: number) => Math.round(v * 100) / 100;
const r4 = (v: number) => Math.round(v * 10000) / 10000;

const RegionTipPanel = React.memo(function RegionTipPanel({
  title,
  valueName,
  color,
  text,
}: {
  title: string;
  valueName: string;
  color: string;
  text: string;
}) {
  return (
    <TooltipBody
      title={title}
      rows={[{ key: 'v', name: valueName, color, shape: 'block', value: text }]}
    />
  );
});

interface ProjectedMarker {
  index: number;
  marker: MapMarker;
  x: number;
  y: number;
  r: number;
  color: string;
}

interface ProjectedRoute {
  index: number;
  route: MapRoute;
  d: string;
  width: number;
  color?: string;
}

interface ProjectedInset {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  regionIndex: number;
  regionPaths: { index: number; d: string }[];
  dashPaths: string[];
}

export function MapChart(props: MapChartProps) {
  const {
    map,
    data,
    regionKey,
    valueKey = 'value',
    valueName = '数值',
    noDataText = '暂无数据',
    domain: domainProp,
    colors,
    emptyColor = 'var(--aui-chart-seq-empty)',
    exclude,
    markers,
    routes,
    height = 380,
    legend = true,
    legendWidth = 140,
    selectedRegion: selectedProp,
    defaultSelectedRegion = null,
    onRegionClick,
    title,
    ariaLabel,
    dataTable = false,
  } = props;

  const format = React.useMemo(() => makeFormat(props.valueFormat), [props.valueFormat]);

  const normalized = React.useMemo<NormalizedMap>(
    () => normalizeMap(map, exclude !== undefined ? { exclude } : undefined),
    [map, exclude],
  );
  const regionIndex = React.useMemo<RegionIndex>(
    () => buildRegionIndex(normalized.regions, normalized.dataset),
    [normalized],
  );
  const bound = React.useMemo(
    () => bindRegionData(normalized.regions, data, regionIndex, regionKey, valueKey),
    [normalized.regions, data, regionIndex, regionKey, valueKey],
  );

  const d0 = domainProp?.[0];
  const d1 = domainProp?.[1];
  const domain = React.useMemo(
    () => rampDomain(bound.values, d0 !== undefined && d1 !== undefined ? [d0, d1] : undefined),
    [bound.values, d0, d1],
  );
  const hasValues = React.useMemo(() => bound.values.some(Number.isFinite), [bound.values]);

  // Controlled / uncontrolled region selection
  const [innerSelected, setInnerSelected] = React.useState<string | null>(defaultSelectedRegion);
  const activeSelectedRaw = selectedProp !== undefined ? selectedProp : innerSelected;
  const selectedIndex = React.useMemo(() => {
    if (!activeSelectedRaw) return -1;
    return matchRegion(regionIndex, activeSelectedRaw)?.index ?? -1;
  }, [regionIndex, activeSelectedRaw]);

  const handleSelectRegion = React.useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= normalized.regions.length) {
        if (selectedProp === undefined) setInnerSelected(null);
        onRegionClick?.(null);
        return;
      }
      const r = normalized.regions[idx]!;
      const next = selectedIndex === idx ? null : r.id;
      if (selectedProp === undefined) setInnerSelected(next);
      onRegionClick?.(
        next === null
          ? null
          : {
              id: r.id,
              name: r.name,
              shortName: r.shortName,
              enName: r.enName,
              adcode: r.adcode,
              value: bound.values[idx] ?? NaN,
              datum: bound.datums[idx],
            },
      );
    },
    [normalized.regions, selectedProp, selectedIndex, onRegionClick, bound.values, bound.datums],
  );

  const markRef = React.useRef<HTMLSpanElement>(null);

  const titleText = textTitle(title);
  const markerCount = markers?.length ?? 0;
  const routeCount = routes?.length ?? 0;
  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    let hi = -1;
    let lo = -1;
    for (let i = 0; i < bound.values.length; i++) {
      const v = bound.values[i]!;
      if (!Number.isFinite(v)) continue;
      if (hi < 0 || v > bound.values[hi]!) hi = i;
      if (lo < 0 || v < bound.values[lo]!) lo = i;
    }
    const parts: string[] = [
      `${titleText ? `${titleText}，` : ''}${normalized.name}，共 ${normalized.regions.length} 个区域`,
    ];
    if (hi >= 0 && lo >= 0) {
      parts.push(
        `最高 ${format(bound.values[hi]!)}（${normalized.regions[hi]!.name}），最低 ${format(bound.values[lo]!)}（${normalized.regions[lo]!.name}）`,
      );
    }
    if (markerCount) parts.push(`${markerCount} 个标记点`);
    if (routeCount) parts.push(`${routeCount} 条连线`);
    return `${parts.join('，')}。`;
  }, [ariaLabel, titleText, normalized, bound.values, format, markerCount, routeCount]);

  const table = React.useMemo(() => {
    if (!dataTable || !normalized.regions.length) return null;
    return {
      caption: titleText ?? normalized.name,
      columns: ['区域', valueName],
      rows: normalized.regions.map((r) => {
        const v = bound.values[r.index]!;
        return [r.name, Number.isFinite(v) ? format(v) : noDataText];
      }),
    };
  }, [dataTable, normalized, titleText, valueName, bound.values, format, noDataText]);

  const legendExtra =
    legend && hasValues ? (
      <span className="aui-chart-legend-extra">
        <span>{format(domain[0])}</span>
        <span
          className="aui-chart-rampbar"
          style={{ width: legendWidth, background: rampGradient(colors) }}
        >
          <span ref={markRef} className="aui-chart-rampmark" />
        </span>
        <span>{format(domain[1])}</span>
        {bound.matchedCount < normalized.regions.length ? (
          <span className="aui-chart-map-nodata-key">
            <i style={{ background: emptyColor }} />
            {noDataText}
          </span>
        ) : null}
      </span>
    ) : null;

  return (
    <ChartContainer
      {...frameProps(props)}
      kind="map"
      height={height}
      empty={normalized.regions.length === 0}
      legendExtra={legendExtra}
      table={table}
    >
      {(ctx) => (
        <MapPlot
          {...props}
          ctx={ctx}
          normalized={normalized}
          values={bound.values}
          domain={domain}
          format={format}
          summary={summary}
          selectedIndex={selectedIndex}
          onSelectRegion={handleSelectRegion}
          markRef={markRef}
        />
      )}
    </ChartContainer>
  );
}

interface MapPlotProps extends MapChartProps {
  ctx: PlotContext;
  normalized: NormalizedMap;
  values: readonly number[];
  domain: readonly [number, number];
  format: (v: number) => string;
  summary: string;
  selectedIndex: number;
  onSelectRegion: (index: number) => void;
  markRef: React.RefObject<HTMLSpanElement | null>;
}

const MapPlot = React.memo(function MapPlot({
  ctx,
  normalized,
  values,
  domain,
  format,
  summary,
  selectedIndex,
  onSelectRegion,
  markRef,
  valueName = '数值',
  noDataText = '暂无数据',
  colors,
  emptyColor = 'var(--aui-chart-seq-empty)',
  borderColor = 'var(--aui-chart-ring)',
  borderWidth = 0.75,
  hoverBorderWidth = 1.6,
  selectedBorderWidth = 2.0,
  projection: projectionProp = 'auto',
  padding = 14,
  showInset = true,
  showLabels = false,
  labelFontSize = 10,
  markers,
  markerRadius = DEFAULT_MARKER_RADIUS,
  markerPulse = false,
  markerPulseMs = 2200,
  markerPulseCount = 2,
  showMarkerLabels,
  routes,
  routeWidth = DEFAULT_ROUTE_WIDTH,
  routeCurvature = 0.22,
  routeOpacity = 0.86,
  routeDrawMs = 950,
  zoomable = true,
  minZoom = 1,
  maxZoom = 6,
  zoomStep = 1.35,
  showZoomControls = true,
  onMarkerClick,
  legendWidth = 140,
  enterMs = 900,
  enterDelay = 60,
  updateMs = 600,
  tooltip = true,
  tooltipPrerenderLimit = 60,
  title,
  onActiveChange,
}: MapPlotProps) {
  const { width, height, motion } = ctx;
  const uid = React.useId().replace(/:/g, '');

  const surfaceRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const regionsGRef = React.useRef<SVGGElement>(null);
  const insetRegionRef = React.useRef<SVGGElement>(null);
  const resetBtnRef = React.useRef<HTMLButtonElement>(null);
  const hoverInkRef = React.useRef<InkHandle>(null);
  const hitCtrl = React.useRef<HitControl>(null);

  const onScreenRef = React.useRef(true);
  useOnScreen(surfaceRef, (visible) => {
    onScreenRef.current = visible;
    const el = surfaceRef.current;
    if (el) {
      if (visible) el.removeAttribute('data-offscreen');
      else el.setAttribute('data-offscreen', 'true');
    }
  });
  React.useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncVis = () => {
      const el = surfaceRef.current;
      if (!el) return;
      if (document.visibilityState === 'hidden' || !onScreenRef.current)
        el.setAttribute('data-offscreen', 'true');
      else el.removeAttribute('data-offscreen');
    };
    document.addEventListener('visibilitychange', syncVis);
    return () => document.removeEventListener('visibilitychange', syncVis);
  }, []);

  // Projection & projected regions
  const proj = React.useMemo(
    () =>
      createProjection(projectionProp, width, height, normalized.regions, {
        dataset: normalized.dataset,
        padding,
      }),
    [projectionProp, width, height, normalized, padding],
  );

  const projected = React.useMemo<ProjectedRegion[]>(
    () => projectRegions(normalized.regions, proj),
    [normalized.regions, proj],
  );

  // Cache Path2D for zero-allocation hover/selection painting on InkLayer
  const path2Ds = React.useMemo(() => {
    if (typeof Path2D === 'undefined') return null;
    return projected.map((r) => (r.d ? new Path2D(r.d) : null));
  }, [projected]);

  // Projected markers (stabilize tuple elements so inline arrays don't recompute)
  const mr0 = markerRadius[0];
  const mr1 = markerRadius[1];
  const projectedMarkers = React.useMemo<ProjectedMarker[]>(() => {
    if (!markers?.length) return [];
    let minV = Infinity;
    let maxV = -Infinity;
    for (const m of markers) {
      if (typeof m.value === 'number' && Number.isFinite(m.value)) {
        if (m.value < minV) minV = m.value;
        if (m.value > maxV) maxV = m.value;
      }
    }
    const hasRange = Number.isFinite(minV) && Number.isFinite(maxV) && maxV > minV;
    const out: ProjectedMarker[] = [];
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i]!;
      const pt = proj([m.coordinates[0], m.coordinates[1]]);
      if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) continue;
      let r = mr0 + (mr1 - mr0) * 0.25;
      if (typeof m.value === 'number' && Number.isFinite(m.value)) {
        const t = hasRange ? Math.max(0, (m.value - minV) / (maxV - minV)) : 0.5;
        r = mr0 + Math.sqrt(t) * (mr1 - mr0);
      }
      out.push({
        index: i,
        marker: m,
        x: r2(pt[0]),
        y: r2(pt[1]),
        r: r2(r),
        color: m.color ?? 'var(--aui-chart-1)',
      });
    }
    return out;
  }, [markers, proj, mr0, mr1]);

  // Projected curved routes (stabilize tuple elements)
  const rw0 = routeWidth[0];
  const rw1 = routeWidth[1];
  const projectedRoutes = React.useMemo<ProjectedRoute[]>(() => {
    if (!routes?.length) return [];
    let minV = Infinity;
    let maxV = -Infinity;
    for (const rt of routes) {
      if (typeof rt.value === 'number' && Number.isFinite(rt.value)) {
        if (rt.value < minV) minV = rt.value;
        if (rt.value > maxV) maxV = rt.value;
      }
    }
    const hasRange = Number.isFinite(minV) && Number.isFinite(maxV) && maxV > minV;
    const out: ProjectedRoute[] = [];
    for (let i = 0; i < routes.length; i++) {
      const rt = routes[i]!;
      const p0 = proj([rt.from[0], rt.from[1]]);
      const p1 = proj([rt.to[0], rt.to[1]]);
      if (!p0 || !p1 || !Number.isFinite(p0[0]) || !Number.isFinite(p1[0])) continue;
      const arc = routeArcPath(p0, p1, rt.curvature ?? routeCurvature);
      if (arc.length < 1) continue;
      let w = rw0;
      if (typeof rt.value === 'number' && Number.isFinite(rt.value)) {
        const t = hasRange ? Math.max(0, (rt.value - minV) / (maxV - minV)) : 0.5;
        w = rw0 + t * (rw1 - rw0);
      }
      out.push({
        index: i,
        route: rt,
        d: arc.d,
        width: r2(w),
        color: rt.color,
      });
    }
    return out;
  }, [routes, proj, rw0, rw1, routeCurvature]);

  // Optional South China Sea / Nanhai inset projection
  const inset = React.useMemo<ProjectedInset | null>(() => {
    const spec = normalized.dataset?.inset;
    if (!showInset || !spec || width < 240 || height < 170) return null;
    const iw = Math.round(Math.max(54, Math.min(82, width * 0.135)));
    const ih = Math.round(Math.min(height * 0.34, iw * 1.32));
    const ix = width - iw - 10;
    const iy = height - ih - 10;
    const [[x0, y0], [x1, y1]] = spec.bounds;
    const insetProj = geoMercator().fitExtent(
      [
        [4, 4],
        [iw - 4, ih - 16],
      ],
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'MultiPoint',
          coordinates: [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
          ],
        },
      },
    );
    const pg = geoPath(insetProj).digits(1);
    const regionIndex = spec.regionId
      ? normalized.regions.findIndex((r) => r.id === spec.regionId)
      : -1;
    // Render only features overlapping inset bounds (Guangdong, Guangxi, Hainan, Fujian, Taiwan, HK, Macao)
    const regionPaths: { index: number; d: string }[] = [];
    for (const r of normalized.regions) {
      const b = projected[r.index]?.bounds;
      if (!b) continue;
      // Include provinces whose geographic feature is near southern China
      if (
        r.id === '460000' ||
        r.id === '440000' ||
        r.id === '450000' ||
        r.id === '350000' ||
        r.id === '710000' ||
        r.id === '810000' ||
        r.id === '820000'
      ) {
        const d = pg(r.feature);
        if (d) regionPaths.push({ index: r.index, d });
      }
    }
    const dashPaths: string[] = [];
    if (spec.dashes) {
      for (const [a, b] of spec.dashes) {
        const pa = insetProj([a[0], a[1]]);
        const pb = insetProj([b[0], b[1]]);
        if (pa && pb) {
          dashPaths.push(
            `M${pa[0].toFixed(1)} ${pa[1].toFixed(1)}L${pb[0].toFixed(1)} ${pb[1].toFixed(1)}`,
          );
        }
      }
    }
    return { x: ix, y: iy, w: iw, h: ih, label: spec.label, regionIndex, regionPaths, dashPaths };
  }, [normalized, showInset, width, height, projected]);

  // Normalized ramp targets (0..1 or NaN)
  const target = React.useMemo(
    () => values.map((v) => (Number.isFinite(v) ? rampAt(v, domain) : NaN)),
    [values, domain],
  );

  // Direct DOM color tween: zero React re-renders during data update; stops cleanly when done
  const shownRef = React.useRef<number[]>(target);
  const tweenRafRef = React.useRef(0);
  const fillFor = React.useCallback(
    (t: number, quantize = false) =>
      Number.isFinite(t) ? rampColor(quantize ? Math.round(t * 60) / 60 : t, colors) : emptyColor,
    [colors, emptyColor],
  );

  const applyFillsToDom = React.useCallback(
    (arr: readonly number[], quantize: boolean, prev?: readonly number[]) => {
      const g = regionsGRef.current;
      if (g) {
        const children = g.children;
        const len = Math.min(children.length, arr.length);
        for (let i = 0; i < len; i++) {
          const cur = arr[i]!;
          if (prev && prev[i] === cur && !(Number.isNaN(prev[i]!) !== Number.isNaN(cur))) continue;
          const el = children[i] as SVGPathElement | undefined;
          if (el) el.style.fill = fillFor(cur, quantize);
        }
      }
      const ig = insetRegionRef.current;
      if (ig && inset) {
        const children = ig.children;
        for (let k = 0; k < inset.regionPaths.length; k++) {
          const rIdx = inset.regionPaths[k]!.index;
          const el = children[k] as SVGPathElement | undefined;
          if (el) el.style.fill = fillFor(arr[rIdx] ?? NaN, quantize);
        }
      }
    },
    [fillFor, inset],
  );

  React.useLayoutEffect(() => {
    cancelAnimationFrame(tweenRafRef.current);
    tweenRafRef.current = 0;
    const from = shownRef.current;
    const sameLen = from.length === target.length;
    let changed = !sameLen;
    if (!changed) {
      for (let i = 0; i < target.length; i++) {
        const a = from[i]!;
        const b = target[i]!;
        if (a !== b && !(Number.isNaN(a) && Number.isNaN(b))) {
          changed = true;
          break;
        }
      }
    }
    if (!changed) {
      applyFillsToDom(target, false);
      return;
    }
    if (
      !motion ||
      updateMs <= 0 ||
      !sameLen ||
      typeof requestAnimationFrame === 'undefined' ||
      !onScreenRef.current
    ) {
      shownRef.current = target;
      applyFillsToDom(target, false);
      return;
    }

    const start = from.slice();
    const t0 = performance.now();
    const cur = start.slice();
    let prev = start.slice();

    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / updateMs);
      const e = easeInOut(u);
      for (let i = 0; i < target.length; i++) {
        const a = start[i]!;
        const b = target[i]!;
        if (Number.isFinite(a) && Number.isFinite(b)) cur[i] = a + (b - a) * e;
        else if (Number.isFinite(b)) cur[i] = b * e;
        else cur[i] = NaN;
      }
      if (u >= 1 || !onScreenRef.current) {
        tweenRafRef.current = 0;
        shownRef.current = target;
        applyFillsToDom(target, false);
        return;
      }
      shownRef.current = cur;
      applyFillsToDom(cur, true, prev);
      prev = cur.slice();
      tweenRafRef.current = requestAnimationFrame(step);
    };
    tweenRafRef.current = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(tweenRafRef.current);
      tweenRafRef.current = 0;
    };
  }, [target, motion, updateMs, applyFillsToDom]);

  // Pan & zoom transform (imperative GPU transform — zero React re-renders or DOM layout during drag/wheel)
  const viewRef = React.useRef<MapTransform>(IDENTITY_TRANSFORM);
  const viewRafRef = React.useRef(0);
  const viewKey = `${normalized.id}:${width}x${height}`;
  const activeRef = React.useRef(-1);
  const selectedRef = React.useRef(selectedIndex);
  React.useLayoutEffect(() => {
    selectedRef.current = selectedIndex;
  });

  // Paint hovered and/or selected highlight on InkLayer (zero SVG mutation)
  const paintOverlay = React.useCallback(() => {
    const hoverIdx = activeRef.current;
    const selIdx = selectedRef.current;
    const regCount = projected.length;
    const hoverIsRegion = hoverIdx >= 0 && hoverIdx < regCount;
    const hoverIsMarker = hoverIdx >= regCount && hoverIdx < regCount + projectedMarkers.length;
    const hasSelected = selIdx >= 0 && selIdx < regCount;

    if (!hoverIsRegion && !hoverIsMarker && !hasSelected) {
      hoverInkRef.current?.paint(null);
      return;
    }

    const { tx, ty, scale } = viewRef.current;
    hoverInkRef.current?.paint((p) => {
      const { ctx: c } = p;
      c.save();
      c.translate(tx, ty);
      c.scale(scale, scale);

      const drawRegion = (idx: number, isSelected: boolean) => {
        const path = path2Ds?.[idx];
        if (!path) return;
        const r = projected[idx]!;
        const [x0, y0, x1, y1] = r.bounds;
        c.save();
        // Warm gold highlight wash
        c.fillStyle = p.color('var(--aui-chart-foil-1)');
        c.globalAlpha = isSelected ? 0.18 : 0.14;
        c.fill(path);
        // Crisp gold-foil rim
        c.globalAlpha = 1;
        c.lineJoin = 'round';
        c.lineCap = 'round';
        c.strokeStyle = p.foil(x0, y0, x1, y1);
        c.lineWidth = (isSelected ? selectedBorderWidth : hoverBorderWidth) / Math.sqrt(scale);
        c.stroke(path);
        c.restore();
      };

      if (hasSelected) drawRegion(selIdx, true);
      if (hoverIsRegion && hoverIdx !== selIdx) drawRegion(hoverIdx, false);

      if (hoverIsMarker) {
        const pm = projectedMarkers[hoverIdx - regCount]!;
        c.save();
        c.beginPath();
        c.arc(pm.x, pm.y, (pm.r + 5) / Math.sqrt(scale), 0, Math.PI * 2);
        c.fillStyle = p.color(pm.color);
        c.globalAlpha = 0.22;
        c.fill();
        c.beginPath();
        c.arc(pm.x, pm.y, (pm.r + 2) / Math.sqrt(scale), 0, Math.PI * 2);
        c.globalAlpha = 1;
        c.strokeStyle = p.color('var(--aui-chart-ink)');
        c.lineWidth = 1.6 / Math.sqrt(scale);
        c.stroke();
        c.restore();
      }

      c.restore();
    });
  }, [projected, projectedMarkers, path2Ds, hoverBorderWidth, selectedBorderWidth]);

  // Repaint overlay whenever selection or projection changes
  React.useLayoutEffect(() => {
    paintOverlay();
  }, [paintOverlay, selectedIndex]);

  const syncResetBtn = (zoomed: boolean) => {
    const btn = resetBtnRef.current;
    if (!btn) return;
    btn.setAttribute('aria-disabled', zoomed ? 'false' : 'true');
    btn.classList.toggle('is-active', zoomed);
  };

  const applyView = React.useCallback(
    (next: MapTransform) => {
      viewRef.current = next;
      const zoomed =
        Math.abs(next.scale - 1) > 1e-3 || Math.abs(next.tx) > 0.5 || Math.abs(next.ty) > 0.5;
      syncResetBtn(zoomed);
      if (viewRafRef.current) return;
      const commit = () => {
        viewRafRef.current = 0;
        const v = viewRef.current;
        if (stageRef.current) {
          stageRef.current.style.transform = `translate3d(${r2(v.tx)}px,${r2(v.ty)}px,0) scale(${r4(v.scale)})`;
        }
        paintOverlay();
      };
      if (typeof requestAnimationFrame === 'undefined') commit();
      else viewRafRef.current = requestAnimationFrame(commit);
    },
    [paintOverlay],
  );

  React.useEffect(() => {
    return () => {
      cancelAnimationFrame(viewRafRef.current);
      viewRafRef.current = 0;
    };
  }, []);

  // Reset DOM transform when map or viewport size changes
  React.useLayoutEffect(() => {
    viewRef.current = IDENTITY_TRANSFORM;
    if (stageRef.current) stageRef.current.style.transform = 'translate3d(0px,0px,0) scale(1)';
    syncResetBtn(false);
  }, [viewKey]);

  // Wheel zoom
  useWheel(
    surfaceRef,
    zoomable
      ? (e, x, y) => {
          const dy = wheelPx(e);
          if (Math.abs(dy) < 0.5) return false;
          const factor = dy < 0 ? Math.pow(zoomStep, 0.55) : Math.pow(zoomStep, -0.55);
          const cur = viewRef.current;
          const next = zoomMapAt(cur, factor, x, y, width, height, minZoom, maxZoom);
          if (next.scale === cur.scale && next.tx === cur.tx && next.ty === cur.ty) return false;
          applyView(next);
          hitCtrl.current?.refresh();
          return true;
        }
      : null,
  );

  // Drag pan
  const dragOriginRef = React.useRef<MapTransform | null>(null);
  const onDrag = React.useCallback(
    (
      phase: 'move' | 'end' | 'cancel',
      from: readonly [number, number],
      to: readonly [number, number],
    ) => {
      if (!zoomable) return;
      if (phase === 'move') {
        if (!dragOriginRef.current) dragOriginRef.current = { ...viewRef.current };
        const base = dragOriginRef.current;
        const next = clampMapTransform(
          base.tx + (to[0] - from[0]),
          base.ty + (to[1] - from[1]),
          base.scale,
          width,
          height,
          minZoom,
          maxZoom,
        );
        applyView(next);
      } else {
        dragOriginRef.current = null;
      }
    },
    [zoomable, width, height, minZoom, maxZoom, applyView],
  );

  const zoomBy = (factor: number) => {
    const next = zoomMapAt(
      viewRef.current,
      factor,
      width / 2,
      height / 2,
      width,
      height,
      minZoom,
      maxZoom,
    );
    applyView(next);
  };
  const resetZoom = () => applyView(IDENTITY_TRANSFORM);

  // Hit testing (regions: 0 .. regCount-1, markers: regCount .. regCount+markerCount-1)
  const totalItems = projected.length + projectedMarkers.length;
  const nowRef = React.useRef({
    projected,
    projectedMarkers,
    inset,
    target,
    legendWidth,
  });
  React.useLayoutEffect(() => {
    nowRef.current = { projected, projectedMarkers, inset, target, legendWidth };
  });

  const hit = React.useCallback((px: number, py: number) => {
    const g = nowRef.current;
    // Check inset frame first (fixed in viewport coordinates)
    if (g.inset && g.inset.regionIndex >= 0) {
      const { x, y, w, h, regionIndex } = g.inset;
      if (px >= x && px <= x + w && py >= y && py <= y + h) return regionIndex;
    }
    const { tx, ty, scale } = viewRef.current;
    const mx = (px - tx) / scale;
    const my = (py - ty) / scale;
    // Markers take priority over underlying region
    const regCount = g.projected.length;
    for (let i = g.projectedMarkers.length - 1; i >= 0; i--) {
      const m = g.projectedMarkers[i]!;
      const hitR = Math.max(m.r + 3, 7) / Math.sqrt(scale);
      if (Math.hypot(mx - m.x, my - m.y) <= hitR) return regCount + i;
    }
    return hitRegion2D(g.projected, mx, my);
  }, []);

  const anchor = React.useCallback((i: number): [number, number] => {
    const g = nowRef.current;
    const { tx, ty, scale } = viewRef.current;
    const regCount = g.projected.length;
    if (i >= regCount) {
      const m = g.projectedMarkers[i - regCount];
      if (!m) return [0, 0];
      return [m.x * scale + tx, m.y * scale + ty];
    }
    const r = g.projected[i];
    if (!r) return [0, 0];
    return [r.centroid[0] * scale + tx, r.centroid[1] * scale + ty];
  }, []);

  const onActive = React.useCallback(
    (i: number) => {
      activeRef.current = i;
      paintOverlay();
      const mark = markRef.current;
      if (mark) {
        const g = nowRef.current;
        const t = i >= 0 && i < g.target.length ? g.target[i]! : NaN;
        const on = Number.isFinite(t);
        mark.classList.toggle('is-on', on);
        if (on) mark.style.transform = `translate3d(${r2(t * g.legendWidth)}px,0,0)`;
      }
    },
    [paintOverlay, markRef],
  );

  const onSelect = React.useCallback(
    (i: number) => {
      const regCount = nowRef.current.projected.length;
      if (i >= regCount) {
        const pm = nowRef.current.projectedMarkers[i - regCount];
        if (pm) onMarkerClick?.(pm.marker, pm.index);
        return;
      }
      onSelectRegion(i);
    },
    [onSelectRegion, onMarkerClick],
  );

  // Tooltips: when pre-rendering all panels (≤ limit), roll data-update text changes out in small
  // slices of 10 panels so Chrome never lays out dozens of hidden tooltips in the same frame as
  // the colour tween (eliminating long tasks at 4× CPU throttle while keeping 0 sweep layouts).
  const prerenderTips = totalItems <= tooltipPrerenderLimit;
  const [tipSnap, setTipSnap] = React.useState(() => ({ values, domain }));
  React.useEffect(() => {
    if (!prerenderTips) return;
    if (!motion || values.length <= 10) {
      const id = setTimeout(() => setTipSnap({ values, domain }), 0);
      return () => clearTimeout(id);
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cursor = 0;
    const step = () => {
      const end = Math.min(values.length, cursor + 10);
      setTipSnap((prev) => {
        const nextVals =
          prev.values.length === values.length ? prev.values.slice() : values.slice();
        for (let i = cursor; i < end; i++) nextVals[i] = values[i]!;
        return { values: nextVals, domain };
      });
      cursor = end;
      if (cursor < values.length) timer = setTimeout(step, 32);
    };
    timer = setTimeout(step, 48);
    return () => clearTimeout(timer);
  }, [values, domain, prerenderTips, motion]);

  const tipValues = prerenderTips ? tipSnap.values : values;
  const tipDomain = prerenderTips ? tipSnap.domain : domain;

  const markerPanels = React.useMemo(
    () =>
      projectedMarkers.map((pm) => {
        const m = pm.marker;
        const rows = [];
        if (m.group) {
          rows.push({
            key: 'g',
            name: '类别',
            color: pm.color,
            shape: 'block' as const,
            value: m.group,
          });
        }
        if (typeof m.value === 'number' && Number.isFinite(m.value)) {
          rows.push({
            key: 'v',
            name: valueName,
            color: pm.color,
            shape: 'block' as const,
            value: format(m.value),
          });
        }
        return <TooltipBody title={m.name} rows={rows} />;
      }),
    [projectedMarkers, valueName, format],
  );

  const panelFor = React.useCallback(
    (i: number) => {
      const regCount = projected.length;
      if (i >= regCount) return markerPanels[i - regCount] ?? null;
      const r = normalized.regions[i];
      if (!r) return null;
      const v = tipValues[i]!;
      const finite = Number.isFinite(v);
      return (
        <RegionTipPanel
          title={selectedIndex === i ? `${r.name} · 已选` : r.name}
          valueName={valueName}
          color={finite ? rampColor(rampAt(v, tipDomain), colors) : emptyColor}
          text={finite ? format(v) : noDataText}
        />
      );
    },
    [
      projected.length,
      markerPanels,
      normalized.regions,
      tipValues,
      selectedIndex,
      valueName,
      tipDomain,
      colors,
      emptyColor,
      format,
      noDataText,
    ],
  );

  const panels = React.useMemo(
    () => (prerenderTips ? Array.from({ length: totalItems }, (_, i) => panelFor(i)) : null),
    [prerenderTips, totalItems, panelFor],
  );

  const markerLabelsOn = showMarkerLabels ?? projectedMarkers.length <= 16;

  // Memoize static geometry layers so choropleth data updates never reconcile SVG geometry
  const baseMapLayer = React.useMemo(
    () => (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <g
          ref={regionsGRef}
          className="aui-chart-map-regions"
          stroke={borderColor}
          strokeWidth={borderWidth}
          strokeLinejoin="round"
        >
          {projected.map((r) => (
            <path key={r.id} d={r.d} style={{ fill: emptyColor }} />
          ))}
        </g>

        {showLabels ? (
          <g className="aui-chart-map-labels">
            {projected.map((r) =>
              r.area >= 420 ? (
                <text
                  key={r.id}
                  x={r2(r.centroid[0])}
                  y={r2(r.centroid[1])}
                  dy="0.35em"
                  textAnchor="middle"
                  style={{ fontSize: labelFontSize }}
                >
                  {r.shortName}
                </text>
              ) : null,
            )}
          </g>
        ) : null}
      </svg>
    ),
    [width, height, borderColor, borderWidth, projected, emptyColor, showLabels, labelFontSize],
  );

  const routesLayer = React.useMemo(
    () =>
      projectedRoutes.length > 0 ? (
        <div
          className="aui-chart-curtain aui-chart-anim"
          style={
            {
              '--dur': `${routeDrawMs}ms`,
              '--delay': `${enterDelay + 220}ms`,
            } as React.CSSProperties
          }
        >
          <div
            className="aui-chart-curtain-in aui-chart-anim"
            style={
              {
                '--dur': `${routeDrawMs}ms`,
                '--delay': `${enterDelay + 220}ms`,
              } as React.CSSProperties
            }
          >
            <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
              <ChartDefs id={`${uid}-rt`} width={width} height={height} />
              <g className="aui-chart-map-routes" fill="none" strokeLinecap="round">
                {projectedRoutes.map((rt, idx) => (
                  <React.Fragment key={rt.route.id ?? idx}>
                    <path
                      d={rt.d}
                      className="aui-chart-map-arc-glow"
                      stroke={rt.color ?? `url(#${uid}-rt-foil)`}
                      strokeWidth={rt.width * 2.4}
                    />
                    <path
                      d={rt.d}
                      className="aui-chart-map-arc"
                      stroke={rt.color ?? `url(#${uid}-rt-foil)`}
                      strokeWidth={rt.width}
                      strokeOpacity={routeOpacity}
                    />
                  </React.Fragment>
                ))}
              </g>
            </svg>
          </div>
        </div>
      ) : null,
    [projectedRoutes, routeDrawMs, enterDelay, width, height, uid, routeOpacity],
  );

  const markersLayer = React.useMemo(
    () =>
      projectedMarkers.length > 0 ? (
        <div
          className="aui-chart-fade aui-chart-anim"
          style={
            {
              '--dur': '480ms',
              '--delay': `${enterDelay + 340}ms`,
            } as React.CSSProperties
          }
        >
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
            <ChartDefs id={`${uid}-mk`} width={width} height={height} />
            <g className="aui-chart-map-markers">
              {projectedMarkers.map((pm, idx) => (
                <g
                  key={pm.marker.id ?? `${pm.marker.name}-${idx}`}
                  className="aui-chart-map-marker"
                  transform={`translate(${pm.x},${pm.y})`}
                >
                  <circle r={pm.r + 3} fill={pm.color} fillOpacity={0.18} />
                  <circle
                    r={pm.r}
                    fill={pm.marker.color ?? `url(#${uid}-mk-foil)`}
                    stroke="var(--aui-chart-ring)"
                    strokeWidth={1.4}
                  />
                  {markerLabelsOn ? (
                    <text
                      className="aui-chart-map-mlabel"
                      x={pm.r + 4}
                      y={0}
                      dy="0.35em"
                      style={{ fontSize: labelFontSize }}
                    >
                      {pm.marker.name}
                    </text>
                  ) : null}
                </g>
              ))}
            </g>
          </svg>
        </div>
      ) : null,
    [projectedMarkers, enterDelay, width, height, uid, markerLabelsOn, labelFontSize],
  );

  const pulsesLayer = React.useMemo(
    () =>
      markerPulse && projectedMarkers.length > 0 ? (
        <span className="aui-chart-map-pulses" aria-hidden="true">
          {projectedMarkers.map((pm, idx) => (
            <span
              key={pm.marker.id ?? `${pm.marker.name}-${idx}`}
              className="aui-chart-map-pulse"
              style={
                {
                  left: pm.x,
                  top: pm.y,
                  width: (pm.r + 2) * 2,
                  height: (pm.r + 2) * 2,
                  '--c': pm.color,
                  '--pulse-dur': `${markerPulseMs}ms`,
                  '--pulse-delay': `${enterDelay + 420 + (idx % 5) * 180}ms`,
                  '--pulse-count': markerPulseCount,
                } as React.CSSProperties
              }
            />
          ))}
        </span>
      ) : null,
    [markerPulse, projectedMarkers, markerPulseMs, enterDelay, markerPulseCount],
  );

  const insetLayer = React.useMemo(
    () =>
      inset ? (
        <svg
          className="aui-chart-map-inset"
          width={inset.w}
          height={inset.h}
          viewBox={`0 0 ${inset.w} ${inset.h}`}
          style={{ left: inset.x, top: inset.y }}
          aria-hidden="true"
        >
          <rect
            className="aui-chart-map-inset-bg"
            x={0.5}
            y={0.5}
            width={inset.w - 1}
            height={inset.h - 1}
            rx={5}
          />
          <clipPath id={`${uid}-inset`}>
            <rect x={1} y={1} width={inset.w - 2} height={inset.h - 2} rx={4} />
          </clipPath>
          <g clipPath={`url(#${uid}-inset)`}>
            <g ref={insetRegionRef} stroke={borderColor} strokeWidth={0.5} strokeLinejoin="round">
              {inset.regionPaths.map((rp) => (
                <path key={rp.index} d={rp.d} style={{ fill: emptyColor }} />
              ))}
            </g>
            {inset.dashPaths.length > 0 ? (
              <path className="aui-chart-map-nanhai-dash" d={inset.dashPaths.join('')} />
            ) : null}
            <text
              className="aui-chart-map-inset-label"
              x={inset.w / 2}
              y={inset.h - 5}
              textAnchor="middle"
            >
              {inset.label}
            </text>
          </g>
        </svg>
      ) : null,
    [inset, uid, borderColor, emptyColor],
  );

  // Apply initial/latest fills immediately whenever the memoized base/inset SVG mounts or rebuilds
  React.useLayoutEffect(() => {
    applyFillsToDom(shownRef.current, false);
  }, [baseMapLayer, insetLayer, applyFillsToDom]);

  return (
    <div
      ref={surfaceRef}
      className="aui-chart-surface aui-chart-map"
      role="img"
      aria-label={summary}
    >
      <div className="aui-chart-map-clip" style={{ width, height }}>
        <div
          ref={stageRef}
          className="aui-chart-map-stage"
          style={{ width, height, transform: 'translate3d(0px,0px,0) scale(1)' }}
        >
          <div
            className="aui-chart-diag aui-chart-anim"
            style={
              {
                left: 0,
                top: 0,
                width,
                height,
                '--dur': `${enterMs}ms`,
                '--delay': `${enterDelay}ms`,
              } as React.CSSProperties
            }
          >
            {baseMapLayer}
          </div>
          {routesLayer}
          {markersLayer}
          {pulsesLayer}
        </div>
        {insetLayer}
      </div>

      <InkLayer
        ref={hoverInkRef}
        width={width}
        height={height}
        className="aui-chart-map-overlay"
        onStale={paintOverlay}
      />

      <HitHover
        width={width}
        height={height}
        hit={hit}
        count={totalItems}
        anchor={anchor}
        panels={panels}
        renderPanel={panelFor}
        onDrag={zoomable ? onDrag : undefined}
        touchAction={zoomable ? 'none' : 'pan-y'}
        onSelect={onSelect}
        control={hitCtrl}
        clampTip
        onActive={onActive}
        onActiveChange={onActiveChange}
        tooltip={tooltip}
        label={`${textTitle(title) ?? normalized.name}：用方向键查看区域数据，回车选中`}
      />

      {zoomable && showZoomControls ? (
        <div className="aui-chart-map-controls" role="group" aria-label="地图缩放控制">
          <button
            type="button"
            className="aui-chart-map-ctrl"
            aria-label="放大地图"
            title="放大"
            onClick={() => zoomBy(zoomStep)}
          >
            +
          </button>
          <button
            type="button"
            className="aui-chart-map-ctrl"
            aria-label="缩小地图"
            title="缩小"
            onClick={() => zoomBy(1 / zoomStep)}
          >
            −
          </button>
          <button
            ref={resetBtnRef}
            type="button"
            className="aui-chart-map-ctrl is-reset"
            aria-label="重置视图"
            aria-disabled="true"
            title="重置视图"
            onClick={resetZoom}
          >
            重置
          </button>
        </div>
      ) : null}
    </div>
  );
});
