/*
 * SunburstChart (旭日图): d3-hierarchy radial partition with click-to-zoom arc tweening,
 * centre level readout (click centre to step back up), breadcrumb navigation, radial sweep
 * entrance and zero-layout InkLayer hover highlight.
 */
import * as React from 'react';
import { makeFormat } from './core/data';
import { formatPercent } from './core/format';
import { ChartContainer, type LegendItem } from './core/frame';
import { layoutSunburst, type HierarchyDatum, type SunburstArc } from './core/hierarchy';
import { HitHover, type HitControl } from './core/hit-hover';
import { TooltipBody } from './core/hover';
import { InkLayer, type InkHandle } from './core/ink';
import { useKeyedTween, type KeyedItem, type KeyedMotion } from './core/keyed';
import { arcPath, inSpan, polarPoint, TAU, toPolar } from './core/polar';
import { ChartDefs, inkOn, safeId } from './core/svg';
import { frameProps, textTitle, type ChartFrameProps } from './core/types';

export interface SunburstChartProps extends ChartFrameProps {
  /** Hierarchical tree (`{ name, children, value }`). */
  data: HierarchyDatum;
  /** Inner centre circle radius as a fraction of outer radius. Default 0.3. */
  innerRadiusRatio?: number;
  /** Linear gap between sibling arcs, px. Default 1.4. */
  padGap?: number;
  /** Radial gap between concentric rings, px. Default 2. */
  ringGap?: number;
  /** Arc corner radius, px. Default 3. */
  cornerRadius?: number;
  /** Maximum number of concentric rings shown from the current root. Default 3. */
  maxDepth?: number;
  /** Minimum arc angle (radians) to draw an inline label. Default 0.16. */
  minLabelAngle?: number;
  /** Minimum ring thickness (px) to draw an inline label. Default 22. */
  minLabelThickness?: number;
  /** Allow clicking a ring with children to zoom in, and clicking centre to zoom out. Default true. */
  drilldown?: boolean;
  /** Show the breadcrumb bar in the card header. Default true. */
  breadcrumb?: boolean;
  /** Controlled drill-down path. */
  focusPath?: readonly string[];
  /** Called when the drill-down path changes. */
  onFocusPathChange?: (path: readonly string[]) => void;
  /** Use gold foil for the primary (index 0) ring branch. Default true. */
  foil?: boolean;
  /** Pre-render tooltips up to this many arcs. Default 60. */
  tooltipPrerenderLimit?: number;
  /** Conic sweep entrance duration, ms. Default 900. */
  enterMs?: number;
}

export function SunburstChart(props: SunburstChartProps) {
  const {
    data,
    innerRadiusRatio = 0.3,
    padGap = 1.4,
    ringGap = 2,
    cornerRadius = 3,
    maxDepth = 3,
    minLabelAngle = 0.16,
    minLabelThickness = 22,
    drilldown = true,
    breadcrumb = true,
    focusPath: focusProp,
    onFocusPathChange,
    foil = true,
    height = 320,
    legend,
    tooltip = true,
    tooltipPrerenderLimit = 60,
    valueFormat,
    updateMs = 520,
    enterMs = 900,
    ariaLabel,
    dataTable = false,
    onActiveChange,
  } = props;

  const [innerPath, setInnerPath] = React.useState<readonly string[]>(focusProp ?? []);
  const [lastFocusProp, setLastFocusProp] = React.useState(focusProp);
  if (focusProp !== lastFocusProp) {
    setLastFocusProp(focusProp);
    if (focusProp !== undefined) setInnerPath(focusProp);
  }
  const focusPath = onFocusPathChange && focusProp !== undefined ? focusProp : innerPath;

  const setFocus = React.useCallback(
    (next: readonly string[]) => {
      setInnerPath(next);
      onFocusPathChange?.(next);
    },
    [onFocusPathChange],
  );

  const uid = safeId(React.useId());
  const fmt = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);

  const probe = React.useMemo(
    () => layoutSunburst(data, focusPath, 40, 140, { maxDepth, ringGap }),
    [data, focusPath, maxDepth, ringGap],
  );

  const legendItems: LegendItem[] | null = React.useMemo(() => {
    if (legend === false || !probe) return null;
    const ring1 = probe.arcs.filter((a) => a.ring === 1);
    if (ring1.length < 2 && legend !== true) return null;
    return ring1.slice(0, 8).map((a) => ({
      key: a.id,
      name: a.name,
      color: a.color,
      shape: 'block',
    }));
  }, [legend, probe]);

  const titleText = textTitle(props.title);
  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    if (!probe) return `${titleText ? `${titleText}，` : ''}旭日图，暂无数据。`;
    const top = probe.arcs.find((a) => a.ring === 1);
    return `${titleText ? `${titleText}，` : ''}旭日图，当前层级 ${probe.focusName}，总计 ${fmt(probe.focusTotal)}，共 ${probe.arcs.length} 个扇区${top ? `，最大分支为 ${top.name}（${formatPercent(top.share)}）` : ''}。`;
  }, [ariaLabel, probe, titleText, fmt]);

  const table = React.useMemo(() => {
    if (!dataTable || !probe) return null;
    return {
      caption: titleText ?? '旭日图数据',
      columns: ['名称', '层级', '数值', '当前占比', '总占比'],
      rows: probe.arcs.map((a) => [
        a.name,
        `第 ${a.ring} 环`,
        fmt(a.value),
        formatPercent(a.share),
        formatPercent(a.rootShare),
      ]),
    };
  }, [dataTable, probe, titleText, fmt]);

  const crumbs = probe?.breadcrumb ?? [];
  const toolbar =
    breadcrumb && crumbs.length > 0 ? (
      <nav className="aui-chart-crumbs" aria-label="层级路径">
        {crumbs.map((c, i) => {
          const isLast = i === crumbs.length - 1;
          return (
            <React.Fragment key={c.id}>
              {i > 0 ? (
                <span className="aui-chart-crumb-sep" aria-hidden="true">
                  /
                </span>
              ) : null}
              <button
                type="button"
                className="aui-chart-crumb"
                aria-current={isLast ? 'location' : undefined}
                disabled={isLast}
                onClick={() => !isLast && setFocus(c.path)}
              >
                {c.name}
              </button>
            </React.Fragment>
          );
        })}
      </nav>
    ) : undefined;

  return (
    <ChartContainer
      {...frameProps(props)}
      kind="sunburst"
      height={height}
      empty={!probe}
      toolbar={toolbar}
      legend={legendItems}
      table={table}
    >
      {(ctx) => (
        <SunburstPlot
          uid={uid}
          data={data}
          focusPath={focusPath}
          onFocusChange={setFocus}
          innerRadiusRatio={innerRadiusRatio}
          padGap={padGap}
          ringGap={ringGap}
          cornerRadius={cornerRadius}
          maxDepth={maxDepth}
          minLabelAngle={minLabelAngle}
          minLabelThickness={minLabelThickness}
          drilldown={drilldown}
          foil={foil}
          tooltip={tooltip}
          tooltipPrerenderLimit={tooltipPrerenderLimit}
          fmt={fmt}
          updateMs={updateMs}
          enterMs={enterMs}
          width={ctx.width}
          height={ctx.height}
          motion={ctx.motion}
          summary={summary}
          onActiveChange={onActiveChange}
        />
      )}
    </ChartContainer>
  );
}

interface SunburstPlotProps {
  uid: string;
  data: HierarchyDatum;
  focusPath: readonly string[];
  onFocusChange: (next: readonly string[]) => void;
  innerRadiusRatio: number;
  padGap: number;
  ringGap: number;
  cornerRadius: number;
  maxDepth: number;
  minLabelAngle: number;
  minLabelThickness: number;
  drilldown: boolean;
  foil: boolean;
  tooltip: boolean;
  tooltipPrerenderLimit: number;
  fmt: (v: number) => string;
  updateMs: number;
  enterMs: number;
  width: number;
  height: number;
  motion: boolean;
  summary: string;
  onActiveChange?: (index: number) => void;
}

function SunburstPlot({
  uid,
  data,
  focusPath,
  onFocusChange,
  innerRadiusRatio,
  padGap,
  ringGap,
  cornerRadius,
  maxDepth,
  minLabelAngle,
  minLabelThickness,
  drilldown,
  foil,
  tooltip,
  tooltipPrerenderLimit,
  fmt,
  updateMs,
  enterMs,
  width,
  height,
  motion,
  summary,
  onActiveChange,
}: SunburstPlotProps) {
  const cx = width / 2;
  const cy = height / 2;
  const outerR = Math.max(36, Math.min(width, height) / 2 - 10);
  const innerR = Math.max(22, outerR * innerRadiusRatio);

  const layout = React.useMemo(
    () => layoutSunburst(data, focusPath, innerR, outerR, { maxDepth, ringGap }),
    [data, focusPath, innerR, outerR, maxDepth, ringGap],
  );

  // Keyed arc tween: [a0, a1, r0, r1] (cleared on fresh data)
  const motionRef = React.useRef<KeyedMotion | null>(null);
  React.useEffect(() => {
    motionRef.current = null;
  }, [data]);
  const arcTargets = React.useMemo<KeyedItem<SunburstArc>[]>(
    () =>
      layout ? layout.arcs.map((a) => ({ id: a.id, v: [a.a0, a.a1, a.r0, a.r1], meta: a })) : [],
    [layout],
  );
  const shownArcs = useKeyedTween(arcTargets, updateMs, motion, motionRef);

  const dimRef = React.useRef<HTMLDivElement>(null);
  const inkRef = React.useRef<InkHandle>(null);
  const hitCtrl = React.useRef<HitControl>(null);
  const activeRef = React.useRef(-1);

  const arcs = React.useMemo(() => layout?.arcs ?? [], [layout]);

  const paintActive = React.useCallback(
    (idx: number) => {
      activeRef.current = idx;
      if (!layout || idx < 0 || idx >= layout.arcs.length) {
        dimRef.current?.classList.remove('is-dim');
        inkRef.current?.paint(null);
        return;
      }
      dimRef.current?.classList.add('is-dim');
      const target = layout.arcs[idx]!;
      // Highlight the hovered arc plus its visible ancestors in the ring hierarchy
      const trail = layout.arcs.filter(
        (a) =>
          a.id === target.id ||
          (a.path.length < target.path.length && a.path.every((seg, k) => target.path[k] === seg)),
      );
      inkRef.current?.paint((p) => {
        const { ctx } = p;
        ctx.save();
        ctx.translate(cx, cy);
        for (const a of trail) {
          const isMain = a.id === target.id;
          const d = arcPath(a.r0, a.r1 + (isMain ? 2.5 : 0), a.a0, a.a1, padGap, cornerRadius);
          if (!d) continue;
          const path = new Path2D(d);
          ctx.fillStyle =
            foil && a.gold ? p.foil(-outerR, -outerR, outerR, outerR) : p.color(a.color);
          ctx.fill(path);
          if (isMain) {
            ctx.lineWidth = 1.8;
            ctx.strokeStyle = p.color('var(--aui-chart-ink)');
            ctx.stroke(path);
          }
        }
        ctx.restore();
      });
    },
    [layout, cx, cy, padGap, cornerRadius, foil, outerR],
  );

  const renderTip = React.useCallback(
    (i: number) => {
      const a = arcs[i];
      if (!a) return null;
      const rows = [
        { key: 'val', name: '数值', color: a.color, shape: 'block' as const, value: fmt(a.value) },
        { key: 'sh', name: '当前占比', value: formatPercent(a.share) },
        ...(layout && layout.focusPath.length > 0
          ? [{ key: 'rsh', name: '占总计', value: formatPercent(a.rootShare) }]
          : []),
        ...(a.note ? [{ key: 'note', name: '说明', value: a.note }] : []),
        ...(drilldown && a.hasChildren
          ? [{ key: 'hint', name: '交互', value: '点击放大该层级' }]
          : []),
      ];
      return <TooltipBody title={a.path.join(' / ') || a.name} rows={rows} />;
    },
    [arcs, fmt, layout, drilldown],
  );

  const prerender = tooltip && arcs.length <= tooltipPrerenderLimit;
  const panels = React.useMemo(
    () => (prerender ? arcs.map((_, i) => renderTip(i)) : null),
    [prerender, arcs, renderTip],
  );

  const hit = React.useCallback(
    (x: number, y: number) => {
      if (!layout) return -1;
      const { angle, radius } = toPolar(x, y, cx, cy);
      if (radius < innerR || radius > outerR + 3) return -1;
      for (let i = 0; i < layout.arcs.length; i++) {
        const a = layout.arcs[i]!;
        if (radius >= a.r0 && radius <= a.r1 && inSpan(angle, a)) return i;
      }
      return -1;
    },
    [layout, cx, cy, innerR, outerR],
  );

  const anchor = React.useCallback(
    (i: number): readonly [number, number] => {
      const a = arcs[i];
      if (!a) return [cx, cy];
      const [px, py] = polarPoint(cx, cy, (a.r0 + a.r1) / 2, (a.a0 + a.a1) / 2);
      return [px, py];
    },
    [arcs, cx, cy],
  );

  const onSelect = React.useCallback(
    (i: number, at: readonly [number, number]) => {
      if (!drilldown || !layout) return;
      // Clicking the centre circle zooms back up one level
      const { radius } = toPolar(at[0], at[1], cx, cy);
      if (i < 0 && radius < innerR && layout.focusPath.length > 0) {
        motionRef.current = {
          enter: (v) => [v[0]!, v[1]!, innerR, innerR],
          exit: (v) => [v[0]!, v[1]!, outerR, outerR],
        };
        hitCtrl.current?.hide();
        onFocusChange(layout.focusPath.slice(0, -1));
        return;
      }
      const a = layout.arcs[i];
      if (!a || !a.hasChildren) return;
      const midA = (a.a0 + a.a1) / 2;
      motionRef.current = {
        enter: (v) => [
          a.a0 + (v[0]! / TAU) * (a.a1 - a.a0),
          a.a0 + (v[1]! / TAU) * (a.a1 - a.a0),
          outerR,
          outerR,
        ],
        exit: (v) => [midA, midA, v[2]!, v[3]!],
      };
      hitCtrl.current?.hide();
      onFocusChange(a.path);
    },
    [drilldown, layout, cx, cy, innerR, outerR, onFocusChange],
  );

  const onStep = React.useCallback(
    (_i: number, key: string) => {
      if (key === 'Backspace' && drilldown && layout && layout.focusPath.length > 0) {
        motionRef.current = null;
        hitCtrl.current?.hide();
        onFocusChange(layout.focusPath.slice(0, -1));
        return -1;
      }
      return undefined;
    },
    [drilldown, layout, onFocusChange],
  );

  if (!layout) return null;

  const centerW = Math.max(44, innerR * 1.75);
  const valSize = Math.max(13, Math.min(20, Math.round(innerR * 0.36)));

  return (
    <div className="aui-chart-surface" role="img" aria-label={summary}>
      <div ref={dimRef} className="aui-chart-dim">
        <div
          className="aui-chart-sweep aui-chart-anim"
          style={
            {
              position: 'absolute',
              inset: 0,
              '--cx': `${cx}px`,
              '--cy': `${cy}px`,
              '--a0': '0deg',
              '--span': '360deg',
              '--dur': `${enterMs}ms`,
              '--delay': '60ms',
            } as React.CSSProperties
          }
        >
          <svg className="aui-chart-marks" width={width} height={height} aria-hidden="true">
            <ChartDefs id={uid} width={width} height={height} />
            <g transform={`translate(${cx},${cy})`}>
              {shownArcs.map((s) => {
                const [a0, a1, r0, r1] = s.v;
                const d = arcPath(r0!, r1!, a0!, a1!, padGap, cornerRadius);
                if (!d) return null;
                const useGold = foil && s.meta.gold;
                const fill = useGold ? `url(#${uid}-foil)` : s.meta.color;
                return <path key={s.id} d={d} fill={fill} opacity={s.a} />;
              })}
            </g>
          </svg>
        </div>

        {/* Inline arc labels */}
        <svg
          className="aui-chart-marks aui-chart-lfade aui-chart-anim"
          width={width}
          height={height}
          aria-hidden="true"
          style={{ '--after': '480ms' } as React.CSSProperties}
        >
          {shownArcs.map((s) => {
            const [a0, a1, r0, r1] = s.v;
            const span = a1! - a0!;
            const thick = r1! - r0!;
            const midR = (r0! + r1!) / 2;
            const arcLen = span * midR;
            if (span < minLabelAngle || thick < minLabelThickness || arcLen < 24) return null;
            const midA = (a0! + a1!) / 2;
            const [lx, ly] = polarPoint(cx, cy, midR, midA);
            const deg = (midA * 180) / Math.PI;
            const upright = deg > 90 && deg < 270 ? deg - 180 : deg;
            const useGold = foil && s.meta.gold;
            const ink = inkOn(s.meta.color, useGold);
            const maxChars = Math.max(2, Math.floor((arcLen - 6) / 11));
            const label =
              s.meta.name.length > maxChars
                ? `${s.meta.name.slice(0, maxChars - 1)}…`
                : s.meta.name;
            return (
              <text
                key={`lbl-${s.id}`}
                className="aui-chart-inlabel"
                data-ink={ink}
                x={lx}
                y={ly}
                dy="0.34em"
                textAnchor="middle"
                transform={`rotate(${upright.toFixed(1)},${lx.toFixed(1)},${ly.toFixed(1)})`}
                opacity={s.a}
                style={{ fontSize: s.meta.ring === 1 ? 11 : 10 }}
              >
                {label}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Centre current-level readout */}
      <div
        className="aui-chart-center aui-chart-lfade aui-chart-anim"
        style={
          {
            left: cx,
            top: cy,
            width: centerW,
            '--after': '360ms',
          } as React.CSSProperties
        }
        aria-hidden="true"
      >
        <span className="aui-chart-center-panel is-on">
          <span className="aui-chart-center-label">{layout.focusName}</span>
          <span className="aui-chart-center-value" style={{ fontSize: valSize }}>
            {fmt(layout.focusTotal)}
          </span>
          {layout.focusPath.length > 0 ? (
            <span className="aui-chart-center-sub">{formatPercent(layout.focusShare)}</span>
          ) : null}
          {drilldown && layout.focusPath.length > 0 ? (
            <span className="aui-chart-sunburst-hint">点击返回上级</span>
          ) : null}
        </span>
      </div>

      <InkLayer
        ref={inkRef}
        width={width}
        height={height}
        onStale={() => paintActive(activeRef.current)}
      />

      <HitHover
        width={width}
        height={height}
        hit={hit}
        count={arcs.length}
        anchor={anchor}
        panels={panels}
        renderPanel={prerender ? undefined : renderTip}
        control={hitCtrl}
        label={summary}
        tooltip={tooltip}
        clampTip
        onActive={paintActive}
        onActiveChange={onActiveChange}
        onSelect={onSelect}
        onStep={onStep}
      />
    </div>
  );
}
