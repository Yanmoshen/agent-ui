/*
 * TreemapChart (矩形树图): d3-hierarchy squarify treemap with nested group headers,
 * auto-hiding labels on small cells, click-to-drill-down with animated zoom (keyed tween),
 * breadcrumb back navigation and zero-layout InkLayer hover highlight.
 */
import * as React from 'react';
import { makeFormat } from './core/data';
import { formatPercent } from './core/format';
import { ChartContainer, type LegendItem } from './core/frame';
import {
  layoutTreemap,
  type HierarchyDatum,
  type TreemapBox,
  type TreemapTile,
} from './core/hierarchy';
import { HitHover, type HitControl } from './core/hit-hover';
import { TooltipBody } from './core/hover';
import { InkLayer, type InkHandle } from './core/ink';
import { useKeyedTween, type KeyedItem, type KeyedMotion } from './core/keyed';
import { ChartDefs, inkOn, roundRect, safeId } from './core/svg';
import { frameProps, textTitle, type ChartFrameProps } from './core/types';

export type { BreadcrumbItem, HierarchyDatum, TreemapTile } from './core/hierarchy';

export interface TreemapChartProps extends ChartFrameProps {
  /** Hierarchical tree (`{ name, children, value }`). */
  data: HierarchyDatum;
  /** Tiling algorithm: `'squarify'` (default), `'binary'`, `'slice'`, `'dice'`. */
  tile?: TreemapTile;
  /** Target aspect ratio for squarify. Default 1.618. */
  ratio?: number;
  /** Outer padding of nested group boxes, px. Default 4. */
  paddingOuter?: number;
  /** Gap between sibling boxes, px. Default 3. */
  paddingInner?: number;
  /** Header height reserved at the top of each group box, px. Default 22. */
  paddingTop?: number;
  /** Cell corner radius, px. Default 4. */
  cornerRadius?: number;
  /** Hide cell label when narrower than this, px. Default 44. */
  minLabelWidth?: number;
  /** Hide cell label when shorter than this, px. Default 24. */
  minLabelHeight?: number;
  /** Hide secondary value line when cell shorter than this, px. Default 40. */
  minValueHeight?: number;
  /** Allow clicking a group or leaf to drill down into that level. Default true. */
  drilldown?: boolean;
  /** Show the breadcrumb trail in the card header. Default true. */
  breadcrumb?: boolean;
  /** Controlled drill-down path (array of child keys from root). */
  focusPath?: readonly string[];
  /** Called when the drill-down path changes. */
  onFocusPathChange?: (path: readonly string[]) => void;
  /** Use gold foil on the top-ranked branch. Default true. */
  foil?: boolean;
  /** Pre-render tooltips up to this many cells. Default 60. */
  tooltipPrerenderLimit?: number;
  /** Diagonal entrance sweep duration, ms. Default 800. */
  enterMs?: number;
}

const trimText = (text: string, maxPx: number, fontSize: number) => {
  if (maxPx <= 12) return '';
  let w = 0;
  let i = 0;
  for (; i < text.length; i++) {
    const ch = text.charCodeAt(i) > 0x2e80 ? fontSize : fontSize * 0.58;
    if (w + ch > maxPx) break;
    w += ch;
  }
  if (i >= text.length) return text;
  if (i <= 1) return '';
  return `${text.slice(0, i - 1)}…`;
};

export function TreemapChart(props: TreemapChartProps) {
  const {
    data,
    tile = 'squarify',
    ratio = 1.618,
    paddingOuter = 4,
    paddingInner = 3,
    paddingTop = 22,
    cornerRadius = 4,
    minLabelWidth = 44,
    minLabelHeight = 24,
    minValueHeight = 40,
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
    updateMs = 460,
    enterMs = 800,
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
    () =>
      layoutTreemap(data, focusPath, 560, height, {
        tile,
        ratio,
        paddingOuter,
        paddingInner,
        paddingTop,
      }),
    [data, focusPath, height, tile, ratio, paddingOuter, paddingInner, paddingTop],
  );

  const legendItems: LegendItem[] | null = React.useMemo(() => {
    if (legend === false || !probe) return null;
    const topBranches = probe.groups.length
      ? probe.groups.filter((g) => g.depth === 1)
      : probe.leaves.slice(0, 7);
    if (topBranches.length < 2 && legend !== true) return null;
    return topBranches.map((b) => ({
      key: b.id,
      name: b.name,
      color: b.color,
      shape: 'block',
    }));
  }, [legend, probe]);

  const titleText = textTitle(props.title);
  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    if (!probe) return `${titleText ? `${titleText}，` : ''}矩形树图，暂无数据。`;
    const top = probe.leaves[0];
    return `${titleText ? `${titleText}，` : ''}矩形树图，当前层级 ${probe.breadcrumb.at(-1)?.name ?? ''}，共 ${probe.leaves.length} 项，总计 ${fmt(probe.focusTotal)}${top ? `，最大项为 ${top.name}（${fmt(top.value)}，${formatPercent(top.share)}）` : ''}。`;
  }, [ariaLabel, probe, titleText, fmt]);

  const table = React.useMemo(() => {
    if (!dataTable || !probe) return null;
    return {
      caption: titleText ?? '矩形树图数据',
      columns: ['名称', '上级', '数值', '当前占比', '总占比'],
      rows: probe.leaves.map((l) => [
        l.name,
        l.parentName,
        fmt(l.value),
        formatPercent(l.share),
        formatPercent(l.rootShare),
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
      kind="treemap"
      height={height}
      empty={!probe}
      toolbar={toolbar}
      legend={legendItems}
      table={table}
    >
      {(ctx) => (
        <TreemapPlot
          uid={uid}
          data={data}
          focusPath={focusPath}
          onFocusChange={setFocus}
          tile={tile}
          ratio={ratio}
          paddingOuter={paddingOuter}
          paddingInner={paddingInner}
          paddingTop={paddingTop}
          cornerRadius={cornerRadius}
          minLabelWidth={minLabelWidth}
          minLabelHeight={minLabelHeight}
          minValueHeight={minValueHeight}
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

interface TreemapPlotProps {
  uid: string;
  data: HierarchyDatum;
  focusPath: readonly string[];
  onFocusChange: (next: readonly string[]) => void;
  tile: TreemapTile;
  ratio: number;
  paddingOuter: number;
  paddingInner: number;
  paddingTop: number;
  cornerRadius: number;
  minLabelWidth: number;
  minLabelHeight: number;
  minValueHeight: number;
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

function TreemapPlot({
  uid,
  data,
  focusPath,
  onFocusChange,
  tile,
  ratio,
  paddingOuter,
  paddingInner,
  paddingTop,
  cornerRadius,
  minLabelWidth,
  minLabelHeight,
  minValueHeight,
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
}: TreemapPlotProps) {
  const layout = React.useMemo(
    () =>
      layoutTreemap(data, focusPath, width, height, {
        tile,
        ratio,
        paddingOuter,
        paddingInner,
        paddingTop,
      }),
    [data, focusPath, width, height, tile, ratio, paddingOuter, paddingInner, paddingTop],
  );

  // Zoom-aware enter/exit motion for drill-down transitions (cleared on fresh data)
  const motionRef = React.useRef<KeyedMotion | null>(null);
  React.useEffect(() => {
    motionRef.current = null;
  }, [data]);
  const groupTargets = React.useMemo<KeyedItem<TreemapBox>[]>(
    () =>
      layout ? layout.groups.map((g) => ({ id: g.id, v: [g.x0, g.y0, g.x1, g.y1], meta: g })) : [],
    [layout],
  );
  const leafTargets = React.useMemo<KeyedItem<TreemapBox>[]>(
    () =>
      layout ? layout.leaves.map((l) => ({ id: l.id, v: [l.x0, l.y0, l.x1, l.y1], meta: l })) : [],
    [layout],
  );
  const shownGroups = useKeyedTween(groupTargets, updateMs, motion, motionRef);
  const shownLeaves = useKeyedTween(leafTargets, updateMs, motion, motionRef);

  const inkRef = React.useRef<InkHandle>(null);
  const hitCtrl = React.useRef<HitControl>(null);
  const activeRef = React.useRef(-1);

  const items = React.useMemo(() => layout?.items ?? [], [layout]);

  const paintActive = React.useCallback(
    (idx: number) => {
      activeRef.current = idx;
      if (!layout || idx < 0 || idx >= layout.items.length) {
        inkRef.current?.paint(null);
        return;
      }
      const box = layout.items[idx]!;
      const bw = Math.max(1, box.x1 - box.x0);
      const bh = Math.max(1, box.y1 - box.y0);
      inkRef.current?.paint((p) => {
        const { ctx } = p;
        const r = Math.min(cornerRadius, bw / 2, bh / 2);
        const path = new Path2D(roundRect(box.x0 + 0.5, box.y0 + 0.5, bw - 1, bh - 1, r));
        ctx.save();
        ctx.fillStyle = p.color('var(--aui-chart-sheen)');
        ctx.globalAlpha = 0.14;
        ctx.fill(path);
        ctx.globalAlpha = 1;
        ctx.lineWidth = 2;
        ctx.strokeStyle = p.color('var(--aui-chart-ink)');
        ctx.stroke(path);
        ctx.restore();
      });
    },
    [layout, cornerRadius],
  );

  const renderTip = React.useCallback(
    (i: number) => {
      const b = items[i];
      if (!b) return null;
      const canDrill =
        drilldown && (b.isGroup || b.path.length > (layout?.focusPath.length ?? 0) + 1);
      const rows = [
        { key: 'val', name: '数值', color: b.color, shape: 'block' as const, value: fmt(b.value) },
        { key: 'sh', name: '当前占比', value: formatPercent(b.share) },
        ...(layout && layout.focusPath.length > 0
          ? [{ key: 'rsh', name: '占总计', value: formatPercent(b.rootShare) }]
          : []),
        ...(b.note ? [{ key: 'note', name: '说明', value: b.note }] : []),
        ...(canDrill ? [{ key: 'hint', name: '交互', value: '点击下钻' }] : []),
      ];
      return <TooltipBody title={b.path.join(' / ') || b.name} rows={rows} />;
    },
    [items, drilldown, layout, fmt],
  );

  const prerender = tooltip && items.length <= tooltipPrerenderLimit;
  const panels = React.useMemo(
    () => (prerender ? items.map((_, i) => renderTip(i)) : null),
    [prerender, items, renderTip],
  );

  // Hit test: leaves first, then group headers
  const hit = React.useCallback(
    (x: number, y: number) => {
      if (!layout) return -1;
      for (let i = 0; i < layout.leaves.length; i++) {
        const b = layout.leaves[i]!;
        if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return i;
      }
      for (let i = 0; i < layout.groups.length; i++) {
        const g = layout.groups[i]!;
        if (x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1) return layout.leaves.length + i;
      }
      return -1;
    },
    [layout],
  );

  const anchor = React.useCallback(
    (i: number): readonly [number, number] => {
      const b = items[i];
      if (!b) return [0, 0];
      return [(b.x0 + b.x1) / 2, b.isGroup ? b.y0 + paddingTop / 2 : (b.y0 + b.y1) / 2];
    },
    [items, paddingTop],
  );

  const onSelect = React.useCallback(
    (i: number) => {
      if (!drilldown || !layout || i < 0 || i >= layout.items.length) return;
      const b = layout.items[i]!;
      const curLen = layout.focusPath.length;
      let targetPath: readonly string[] | null = null;
      let targetBox: TreemapBox | undefined;
      if (b.isGroup && b.path.length > curLen) {
        targetPath = b.path;
        targetBox = b;
      } else if (!b.isGroup && b.path.length > curLen + 1) {
        // Drill into this leaf's direct group (1 level deeper than current focus)
        targetPath = b.path.slice(0, curLen + 1);
        targetBox = layout.groups.find((g) => g.path.join('/') === targetPath!.join('/'));
      }
      if (!targetPath) return;
      // Set zoom-in keyed motion from targetBox to full viewport
      if (targetBox) {
        const tx0 = targetBox.x0;
        const ty0 = targetBox.y0;
        const tw = Math.max(1, targetBox.x1 - targetBox.x0);
        const th = Math.max(1, targetBox.y1 - targetBox.y0);
        motionRef.current = {
          enter: (v) => [
            tx0 + (v[0]! / Math.max(1, width)) * tw,
            ty0 + (v[1]! / Math.max(1, height)) * th,
            tx0 + (v[2]! / Math.max(1, width)) * tw,
            ty0 + (v[3]! / Math.max(1, height)) * th,
          ],
          exit: (v) => {
            const cx = (v[0]! + v[2]!) / 2;
            const cy = (v[1]! + v[3]!) / 2;
            return [cx, cy, cx, cy];
          },
        };
      } else {
        motionRef.current = null;
      }
      hitCtrl.current?.hide();
      onFocusChange(targetPath);
    },
    [drilldown, layout, width, height, onFocusChange],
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

  return (
    <div className="aui-chart-surface" role="img" aria-label={summary}>
      <span
        className="aui-chart-diag aui-chart-anim"
        style={
          {
            left: 0,
            top: 0,
            width,
            height,
            '--dur': `${enterMs}ms`,
            '--delay': '60ms',
          } as React.CSSProperties
        }
      >
        <svg className="aui-chart-marks" width={width} height={height} aria-hidden="true">
          <ChartDefs id={uid} width={width} height={height} />
          {/* Nested group frames + headers */}
          {shownGroups.map((s) => {
            const [x0, y0, x1, y1] = s.v;
            const bw = Math.max(0, x1! - x0!);
            const bh = Math.max(0, y1! - y0!);
            if (bw < 2 || bh < 2) return null;
            const label = trimText(s.meta.name, bw - 14, 11);
            const showVal = bw > 110;
            return (
              <g key={s.id} opacity={s.a}>
                <path
                  className="aui-chart-treemap-group"
                  d={roundRect(x0!, y0!, bw, bh, cornerRadius + 1)}
                />
                <rect
                  x={x0! + 1}
                  y={y0! + 1}
                  width={3}
                  height={Math.min(bh - 2, paddingTop - 3)}
                  rx={1.5}
                  fill={s.meta.color}
                />
                {label && bh >= paddingTop ? (
                  <text
                    className="aui-chart-treemap-glabel"
                    x={x0! + 8}
                    y={y0! + paddingTop * 0.56}
                    dy="0.34em"
                  >
                    {label}
                    {showVal ? (
                      <tspan className="aui-chart-treemap-gval" dx={6}>
                        {fmt(s.meta.value)}
                      </tspan>
                    ) : null}
                  </text>
                ) : null}
              </g>
            );
          })}

          {/* Leaf cells */}
          {shownLeaves.map((s) => {
            const [x0, y0, x1, y1] = s.v;
            const bw = Math.max(0, x1! - x0!);
            const bh = Math.max(0, y1! - y0!);
            if (bw < 1 || bh < 1) return null;
            const useGold = foil && s.meta.gold;
            const fill = useGold ? `url(#${uid}-foilv)` : s.meta.color;
            const ink = inkOn(s.meta.color, useGold);
            const showLabel = bw >= minLabelWidth && bh >= minLabelHeight;
            const showVal = showLabel && bh >= minValueHeight;
            const nameText = showLabel ? trimText(s.meta.name, bw - 12, 11.5) : '';
            const valText = showVal ? trimText(fmt(s.meta.value), bw - 12, 10.5) : '';
            return (
              <g key={s.id} opacity={s.a}>
                <path d={roundRect(x0!, y0!, bw, bh, cornerRadius)} fill={fill} />
                {bw > 14 && bh > 12 ? (
                  <rect
                    x={x0! + 2}
                    y={y0! + 1}
                    width={Math.max(0, bw - 4)}
                    height={2}
                    rx={1}
                    className="aui-chart-sheen"
                    opacity={useGold ? 0.34 : 0.2}
                  />
                ) : null}
                {nameText ? (
                  <text
                    className="aui-chart-inlabel"
                    data-ink={ink}
                    x={x0! + 7}
                    y={y0! + (showVal ? 16 : Math.min(16, bh / 2))}
                    dy="0.34em"
                    style={{ fontSize: 11.5 }}
                  >
                    {nameText}
                  </text>
                ) : null}
                {valText ? (
                  <text
                    className="aui-chart-inlabel"
                    data-ink={ink}
                    x={x0! + 7}
                    y={y0! + 32}
                    dy="0.34em"
                    style={{ fontSize: 10.5 }}
                  >
                    <tspan className="is-sub">{valText}</tspan>
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </span>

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
        count={items.length}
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
