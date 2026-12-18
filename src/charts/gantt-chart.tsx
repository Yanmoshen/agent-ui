/*
 * GanttChart: project schedule with grouped tasks, gold-foil progress fill, curved
 * dependency arrows, diamond milestones, today line, Chinese day/week/month zoom axis and
 * horizontal scrolling for long timelines. Hover paints the active task and its connected
 * dependencies onto an InkLayer canvas while dimming the SVG layer (zero layout).
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { formatDate, formatPercent } from './core/format';
import { ChartContainer, type LegendItem } from './core/frame';
import {
  dependencyPath,
  layoutGantt,
  type GanttBar,
  type GanttTask,
  type GanttZoom,
} from './core/gantt';
import { HitHover } from './core/hit-hover';
import { TooltipBody } from './core/hover';
import { InkLayer, type InkHandle } from './core/ink';
import { useKeyedTween, type KeyedItem } from './core/keyed';
import { ChartDefs, roundRect, safeId } from './core/svg';
import { frameProps, textTitle, type ChartFrameProps } from './core/types';

export type { GanttTask, GanttZoom } from './core/gantt';

export interface GanttChartProps extends Omit<ChartFrameProps, 'valueFormat'> {
  /** Tasks and milestones to plot. */
  data: readonly GanttTask[];
  /** Time axis zoom granularity: `'day'` (日), `'week'` (周) or `'month'` (月). Default `'week'`. */
  zoom?: GanttZoom;
  /** Called when the user switches zoom in the built-in toolbar. */
  onZoomChange?: (zoom: GanttZoom) => void;
  /** Show the built-in 日 / 周 / 月 zoom switcher in the card header. Default true. */
  zoomControl?: boolean;
  /** Show today vertical marker (true = current local date, false = hidden, or a specific date). Default true. */
  today?: Date | string | number | boolean;
  /** Label shown on the today marker badge. Default `今天`. */
  todayLabel?: string;
  /** Pixels per day override (defaults from `zoom`). */
  dayWidth?: number;
  /** Height of each task row, px. Default 34. */
  rowHeight?: number;
  /** Height of each group header row, px. Default 26. */
  groupHeaderHeight?: number;
  /** Task bar height, px. Default 18. */
  barHeight?: number;
  /** Task bar corner radius, px. Default 4. */
  barRadius?: number;
  /** Width of the pinned left task-name column, px. Default 136. */
  labelWidth?: number;
  /** Height of the two-tier Chinese time header, px. Default 44. */
  headerHeight?: number;
  /** Half-size of milestone diamonds, px. Default 7. */
  milestoneSize?: number;
  /** Draw curved dependency arrows between tasks. Default true. */
  showDependencies?: boolean;
  /** Fill completed portion of each task bar (in gold foil when `foil` is on). Default true. */
  showProgress?: boolean;
  /** Show concise progress / milestone labels next to bars. Default true. */
  showLabels?: boolean;
  /** Use gold foil for completed progress fills and milestones. Default true. */
  foil?: boolean;
  /** Pre-render tooltips up to this many tasks. Default 60. */
  tooltipPrerenderLimit?: number;
  /** Bar entrance duration, ms. Default 650. */
  enterMs?: number;
  /** Stagger between rows on entrance, ms. Default 28. */
  enterStagger?: number;
  /** Extra padding days on both ends of the timeline. */
  padDays?: number;
  /** Called when a task is clicked or activated with Enter. */
  onTaskSelect?: (task: GanttTask) => void;
}

const ZOOM_LABELS: readonly (readonly [GanttZoom, string])[] = [
  ['day', '日'],
  ['week', '周'],
  ['month', '月'],
];

const diamondPath = (cx: number, cy: number, r: number) =>
  `M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z`;

export function GanttChart(props: GanttChartProps) {
  const {
    data,
    zoom: zoomProp,
    onZoomChange,
    zoomControl = true,
    today = true,
    todayLabel = '今天',
    dayWidth,
    rowHeight = 34,
    groupHeaderHeight = 26,
    barHeight = 18,
    barRadius = 4,
    labelWidth = 136,
    headerHeight = 44,
    milestoneSize = 7,
    showDependencies = true,
    showProgress = true,
    showLabels = true,
    foil = true,
    tooltip = true,
    tooltipPrerenderLimit = 60,
    legend,
    height: heightProp,
    updateMs = 520,
    enterMs = 650,
    enterStagger = 28,
    padDays,
    ariaLabel,
    dataTable = false,
    onActiveChange,
    onTaskSelect,
  } = props;

  const [innerZoom, setInnerZoom] = React.useState<GanttZoom>(zoomProp ?? 'week');
  const [lastZoomProp, setLastZoomProp] = React.useState(zoomProp);
  if (zoomProp !== lastZoomProp) {
    setLastZoomProp(zoomProp);
    if (zoomProp !== undefined) setInnerZoom(zoomProp);
  }
  const zoom = onZoomChange && zoomProp !== undefined ? zoomProp : innerZoom;
  const pickZoom = (z: GanttZoom) => {
    setInnerZoom(z);
    onZoomChange?.(z);
  };

  const uid = safeId(React.useId());
  const baseLayout = React.useMemo(
    () =>
      layoutGantt(data, {
        zoom,
        dayWidth,
        minTimelineWidth: 420,
        rowHeight,
        groupHeaderHeight,
        barHeight,
        today,
        padDays,
      }),
    [data, zoom, dayWidth, rowHeight, groupHeaderHeight, barHeight, today, padDays],
  );

  const empty = !baseLayout || baseLayout.bars.length === 0;
  const computedHeight =
    heightProp ?? (baseLayout ? Math.max(200, baseLayout.contentHeight + headerHeight + 12) : 280);

  const legendItems: LegendItem[] | null = React.useMemo(() => {
    if (legend === false || !baseLayout) return null;
    const items: LegendItem[] = [];
    if (showProgress && foil) {
      items.push({
        key: '__done',
        name: '已完成进度',
        color: 'var(--aui-chart-1)',
        shape: 'block',
      });
    }
    for (const g of baseLayout.groups) {
      items.push({ key: g.name, name: g.name, color: g.color, shape: 'block' });
    }
    if (legend === undefined && items.length < 2) return null;
    return items;
  }, [legend, baseLayout, showProgress, foil]);

  const titleText = textTitle(props.title);
  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    if (!baseLayout) return `${titleText ? `${titleText}，` : ''}甘特图，暂无数据。`;
    const milestones = baseLayout.bars.filter((b) => b.milestone).length;
    const avg =
      baseLayout.bars.reduce((a, b) => a + b.progress, 0) / Math.max(1, baseLayout.bars.length);
    return `${titleText ? `${titleText}，` : ''}甘特图，共 ${baseLayout.bars.length} 项任务${milestones ? `（含 ${milestones} 个里程碑）` : ''}，周期 ${formatDate(baseLayout.start, 'day', true)} 至 ${formatDate(baseLayout.end, 'day', true)}，平均进度 ${formatPercent(avg, 0)}。`;
  }, [ariaLabel, baseLayout, titleText]);

  const table = React.useMemo(() => {
    if (!dataTable || !baseLayout) return null;
    return {
      caption: titleText ?? '甘特图数据',
      columns: ['任务', '分组', '开始', '结束', '工期', '进度'],
      rows: baseLayout.bars.map((b) => [
        b.name,
        b.group || '—',
        formatDate(b.start, 'day', true),
        formatDate(b.end, 'day', true),
        b.milestone ? '里程碑' : `${b.days}天`,
        formatPercent(b.progress, 0),
      ]),
    };
  }, [dataTable, baseLayout, titleText]);

  const toolbar = zoomControl ? (
    <div className="aui-chart-pills" role="group" aria-label="时间粒度">
      {ZOOM_LABELS.map(([z, label]) => (
        <button
          key={z}
          type="button"
          className="aui-chart-pill"
          aria-pressed={zoom === z}
          onClick={() => pickZoom(z)}
        >
          {label}
        </button>
      ))}
    </div>
  ) : undefined;

  return (
    <ChartContainer
      {...frameProps(props)}
      kind="gantt"
      height={computedHeight}
      empty={empty}
      toolbar={toolbar}
      legend={legendItems}
      table={table}
    >
      {(ctx) => (
        <GanttPlot
          uid={uid}
          tasks={data}
          zoom={zoom}
          dayWidth={dayWidth}
          rowHeight={rowHeight}
          groupHeaderHeight={groupHeaderHeight}
          barHeight={barHeight}
          barRadius={barRadius}
          labelWidth={Math.min(labelWidth, Math.max(88, Math.floor(ctx.width * 0.36)))}
          headerHeight={headerHeight}
          milestoneSize={milestoneSize}
          showDependencies={showDependencies}
          showProgress={showProgress}
          showLabels={showLabels}
          foil={foil}
          today={today}
          todayLabel={todayLabel}
          padDays={padDays}
          tooltip={tooltip}
          tooltipPrerenderLimit={tooltipPrerenderLimit}
          updateMs={updateMs}
          enterMs={enterMs}
          enterStagger={enterStagger}
          width={ctx.width}
          height={ctx.height}
          motion={ctx.motion}
          summary={summary}
          onActiveChange={onActiveChange}
          onTaskSelect={onTaskSelect}
        />
      )}
    </ChartContainer>
  );
}

interface GanttPlotProps {
  uid: string;
  tasks: readonly GanttTask[];
  zoom: GanttZoom;
  dayWidth?: number;
  rowHeight: number;
  groupHeaderHeight: number;
  barHeight: number;
  barRadius: number;
  labelWidth: number;
  headerHeight: number;
  milestoneSize: number;
  showDependencies: boolean;
  showProgress: boolean;
  showLabels: boolean;
  foil: boolean;
  today: Date | string | number | boolean;
  todayLabel: string;
  padDays?: number;
  tooltip: boolean;
  tooltipPrerenderLimit: number;
  updateMs: number;
  enterMs: number;
  enterStagger: number;
  width: number;
  height: number;
  motion: boolean;
  summary: string;
  onActiveChange?: (index: number) => void;
  onTaskSelect?: (task: GanttTask) => void;
}

function GanttPlot({
  uid,
  tasks,
  zoom,
  dayWidth,
  rowHeight,
  groupHeaderHeight,
  barHeight,
  barRadius,
  labelWidth,
  headerHeight,
  milestoneSize,
  showDependencies,
  showProgress,
  showLabels,
  foil,
  today,
  todayLabel,
  padDays,
  tooltip,
  tooltipPrerenderLimit,
  updateMs,
  enterMs,
  enterStagger,
  width,
  height,
  motion,
  summary,
  onActiveChange,
  onTaskSelect,
}: GanttPlotProps) {
  const viewW = Math.max(120, width - labelWidth);
  const layout = React.useMemo(
    () =>
      layoutGantt(tasks, {
        zoom,
        dayWidth,
        minTimelineWidth: viewW,
        rowHeight,
        groupHeaderHeight,
        barHeight,
        today,
        padDays,
      }),
    [tasks, zoom, dayWidth, viewW, rowHeight, groupHeaderHeight, barHeight, today, padDays],
  );

  // Keyed tween on [x, width, progress, barY] for smooth data updates
  const targetItems = React.useMemo<KeyedItem<GanttBar>[]>(
    () =>
      layout
        ? layout.bars.map((b) => ({
            id: b.id,
            v: [b.x, b.width, b.progress, b.barY],
            meta: b,
          }))
        : [],
    [layout],
  );
  const shown = useKeyedTween(targetItems, updateMs, motion);

  const sideRowsRef = React.useRef<HTMLDivElement>(null);
  const dimRef = React.useRef<HTMLDivElement>(null);
  const inkRef = React.useRef<InkHandle>(null);
  const activeRef = React.useRef(-1);

  const taskById = React.useMemo(() => {
    const m = new Map<string, GanttTask>();
    for (const t of tasks) m.set(t.id, t);
    return m;
  }, [tasks]);

  const bars = React.useMemo(() => layout?.bars ?? [], [layout]);
  const barById = React.useMemo(() => {
    const m = new Map<string, GanttBar>();
    for (const b of bars) m.set(b.id, b);
    return m;
  }, [bars]);

  const paintActive = React.useCallback(
    (idx: number) => {
      activeRef.current = idx;
      if (!layout || idx < 0 || idx >= layout.bars.length) {
        dimRef.current?.classList.remove('is-dim');
        inkRef.current?.paint(null);
        return;
      }
      dimRef.current?.classList.add('is-dim');
      const focused = layout.bars[idx]!;
      const relatedDeps = showDependencies
        ? layout.deps.filter((d) => d.fromIndex === idx || d.toIndex === idx)
        : [];
      const relatedBars = new Set<number>([idx]);
      for (const d of relatedDeps) {
        relatedBars.add(d.fromIndex);
        relatedBars.add(d.toIndex);
      }

      inkRef.current?.paint((p) => {
        const { ctx } = p;
        // Highlight connected dependency arrows
        if (relatedDeps.length) {
          ctx.save();
          ctx.strokeStyle = p.color('var(--aui-chart-1)');
          ctx.fillStyle = p.color('var(--aui-chart-1)');
          ctx.lineWidth = 1.7;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (const d of relatedDeps) {
            const path = new Path2D(d.path);
            ctx.save();
            ctx.translate(0, headerHeight);
            ctx.stroke(path);
            ctx.beginPath();
            ctx.moveTo(d.arrowX, d.arrowY);
            ctx.lineTo(d.arrowX - 5.5, d.arrowY - 3.2);
            ctx.lineTo(d.arrowX - 5.5, d.arrowY + 3.2);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        // Paint active and directly connected bars crisply
        for (const bi of relatedBars) {
          const b = layout.bars[bi]!;
          const isMain = bi === idx;
          const by = headerHeight + b.barY;
          ctx.save();
          if (b.milestone) {
            const cx = b.x;
            const cy = by + b.barHeight / 2;
            const r = milestoneSize + (isMain ? 1.5 : 0);
            ctx.beginPath();
            ctx.moveTo(cx, cy - r);
            ctx.lineTo(cx + r, cy);
            ctx.lineTo(cx, cy + r);
            ctx.lineTo(cx - r, cy);
            ctx.closePath();
            ctx.fillStyle = foil ? p.foil(cx - r, cy - r, cx + r, cy + r) : p.color(b.color);
            ctx.fill();
            ctx.lineWidth = isMain ? 2 : 1.2;
            ctx.strokeStyle = p.color(isMain ? 'var(--aui-chart-ink)' : 'var(--aui-chart-ring)');
            ctx.stroke();
          } else {
            const r = Math.min(barRadius, b.width / 2, b.barHeight / 2);
            const track = new Path2D(roundRect(b.x, by, b.width, b.barHeight, r));
            ctx.globalAlpha = isMain ? 0.34 : 0.24;
            ctx.fillStyle = p.color(b.color);
            ctx.fill(track);
            ctx.globalAlpha = 1;
            if (showProgress && b.progress > 0) {
              const pw = Math.max(4, b.width * b.progress);
              const pr = Math.min(r, pw / 2);
              const prog = new Path2D(roundRect(b.x, by, pw, b.barHeight, pr));
              ctx.fillStyle = foil ? p.foil(b.x, by, b.x + b.width, by) : p.color(b.color);
              ctx.fill(prog);
            } else {
              ctx.fillStyle = p.color(b.color);
              ctx.fill(track);
            }
            ctx.lineWidth = isMain ? 1.8 : 1;
            ctx.strokeStyle = p.color(isMain ? 'var(--aui-chart-ink)' : b.color);
            ctx.stroke(track);
          }
          ctx.restore();
        }
        // Subtle active row highlight tint
        ctx.save();
        ctx.fillStyle = p.color('var(--aui-chart-1)');
        ctx.globalAlpha = 0.06;
        ctx.fillRect(0, headerHeight + focused.y, p.width, focused.rowHeight);
        ctx.restore();
      });
    },
    [layout, showDependencies, headerHeight, milestoneSize, foil, barRadius, showProgress],
  );

  const renderTip = React.useCallback(
    (i: number) => {
      const b = bars[i];
      if (!b) return null;
      const depNames = b.dependencies
        .map((id) => barById.get(id)?.name ?? id)
        .filter(Boolean)
        .join('、');
      const rows = [
        ...(b.group
          ? [{ key: 'grp', name: '分组', color: b.color, shape: 'block' as const, value: b.group }]
          : []),
        {
          key: 'date',
          name: b.milestone ? '日期' : '周期',
          value: b.milestone
            ? formatDate(b.start, 'day', true)
            : `${formatDate(b.start, 'day')} – ${formatDate(b.end, 'day')}（${b.days}天）`,
        },
        ...(!b.milestone
          ? [
              {
                key: 'prog',
                name: '进度',
                color: foil ? 'var(--aui-chart-1)' : b.color,
                shape: 'block' as const,
                value: formatPercent(b.progress, 0),
              },
            ]
          : []),
        ...(depNames ? [{ key: 'dep', name: '前置任务', value: depNames }] : []),
        ...(b.note ? [{ key: 'note', name: '备注', value: b.note }] : []),
      ];
      return <TooltipBody title={b.name} rows={rows} />;
    },
    [bars, barById, foil],
  );

  const prerender = tooltip && bars.length <= tooltipPrerenderLimit;
  const panels = React.useMemo(
    () => (prerender ? bars.map((_, i) => renderTip(i)) : null),
    [prerender, bars, renderTip],
  );

  if (!layout) return null;

  const svgH = headerHeight + layout.contentHeight;
  const hit = (x: number, y: number) => {
    const ty = y - headerHeight;
    if (ty < 0) return -1;
    for (let i = 0; i < layout.bars.length; i++) {
      const b = layout.bars[i]!;
      if (ty >= b.y && ty <= b.y + b.rowHeight) {
        if (b.milestone) {
          if (Math.abs(x - b.x) <= milestoneSize + 18) return i;
        } else if (x >= b.x - 10 && x <= b.x + b.width + 24) {
          return i;
        }
        // Hovering anywhere on the task's row also activates it for effortless inspection
        return i;
      }
    }
    return -1;
  };
  const anchor = (i: number): readonly [number, number] => {
    const b = layout.bars[i];
    if (!b) return [0, 0];
    return [b.milestone ? b.x : b.x + b.width / 2, headerHeight + b.barY + b.barHeight / 2];
  };

  // Compute tweened dependency paths matching moving bars
  const shownById = new Map<
    string,
    { x: number; width: number; barY: number; milestone: boolean; barHeight: number }
  >();
  for (const s of shown) {
    shownById.set(s.id, {
      x: s.v[0]!,
      width: s.v[1]!,
      barY: s.v[3]!,
      milestone: s.meta.milestone,
      barHeight: s.meta.barHeight,
    });
  }

  return (
    <div className="aui-chart-gantt" role="img" aria-label={summary}>
      <div className="aui-chart-gantt-side" style={{ width: labelWidth, height }}>
        <div className="aui-chart-gantt-head" style={{ height: headerHeight }}>
          任务名称
        </div>
        <div
          className="aui-chart-gantt-rows"
          style={{ height: Math.max(0, height - headerHeight) }}
        >
          <div ref={sideRowsRef} style={{ position: 'relative', height: layout.contentHeight }}>
            {layout.rows.map((row) => (
              <div
                key={row.id}
                className={cn('aui-chart-gantt-row', row.kind === 'group' && 'is-group')}
                style={{ top: row.y, height: row.height }}
                title={row.label}
              >
                <span
                  className="aui-chart-gantt-row-dot"
                  style={{ '--c': row.color } as React.CSSProperties}
                />
                <span className="truncate">{row.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        className="aui-chart-gantt-scroll"
        style={{ height }}
        onScroll={(e) => {
          if (sideRowsRef.current) {
            sideRowsRef.current.style.transform = `translate3d(0,${-e.currentTarget.scrollTop}px,0)`;
          }
        }}
      >
        <div
          className="aui-chart-gantt-inner"
          style={{ width: layout.timelineWidth, height: Math.max(height, svgH) }}
        >
          {/* Time axis header & gridlines */}
          <svg
            className="aui-chart-axes"
            width={layout.timelineWidth}
            height={svgH}
            aria-hidden="true"
          >
            <ChartDefs id={uid} width={layout.timelineWidth} height={svgH} />
            {/* Weekend bands in day zoom */}
            {layout.bottomTicks.map((t, i) =>
              t.weekend ? (
                <rect
                  key={`wk${i}`}
                  x={t.x}
                  y={headerHeight}
                  width={t.width}
                  height={layout.contentHeight}
                  fill="var(--aui-chart-band)"
                />
              ) : null,
            )}
            {/* Group row bands */}
            {layout.rows.map((r) =>
              r.kind === 'group' ? (
                <rect
                  key={`gr${r.id}`}
                  x={0}
                  y={headerHeight + r.y}
                  width={layout.timelineWidth}
                  height={r.height}
                  fill="var(--aui-chart-band)"
                />
              ) : null,
            )}
            {/* Horizontal row dividers */}
            <g className="aui-chart-ax">
              <line
                className="aui-chart-gridline"
                x1={0}
                x2={layout.timelineWidth}
                y1={headerHeight}
                y2={headerHeight}
              />
              <line
                className="aui-chart-gridline"
                x1={0}
                x2={layout.timelineWidth}
                y1={headerHeight / 2}
                y2={headerHeight / 2}
              />
              {layout.rows.map((r) => (
                <line
                  key={`hl${r.id}`}
                  className="aui-chart-gridline"
                  x1={0}
                  x2={layout.timelineWidth}
                  y1={headerHeight + r.y + r.height}
                  y2={headerHeight + r.y + r.height}
                  strokeDasharray="2 4"
                />
              ))}
              {/* Vertical time gridlines */}
              {layout.bottomTicks.map((t, i) => (
                <line
                  key={`vl${i}`}
                  className="aui-chart-gridline"
                  x1={t.x}
                  x2={t.x}
                  y1={headerHeight / 2}
                  y2={svgH}
                  strokeDasharray="2 4"
                />
              ))}
              {/* Top tier labels */}
              {layout.topTicks.map((t, i) => (
                <g key={`tt${i}`}>
                  {i > 0 ? (
                    <line
                      className="aui-chart-gridline"
                      x1={t.x}
                      x2={t.x}
                      y1={0}
                      y2={headerHeight / 2}
                    />
                  ) : null}
                  {t.width >= 32 ? (
                    <text
                      x={t.x + 8}
                      y={headerHeight * 0.28}
                      dy="0.34em"
                      style={{ fontSize: 10.5, fontWeight: 600 }}
                    >
                      {t.label}
                    </text>
                  ) : null}
                </g>
              ))}
              {/* Bottom tier labels */}
              {layout.bottomTicks.map((t, i) =>
                t.label ? (
                  <text
                    key={`bt${i}`}
                    x={t.x + t.width / 2}
                    y={headerHeight * 0.76}
                    dy="0.34em"
                    textAnchor="middle"
                    style={{ fontSize: 10 }}
                  >
                    {t.label}
                  </text>
                ) : null,
              )}
            </g>
          </svg>

          {/* Marks layer (dims smoothly on hover) */}
          <div ref={dimRef} className="aui-chart-dim">
            <svg
              className="aui-chart-marks"
              width={layout.timelineWidth}
              height={svgH}
              aria-hidden="true"
            >
              {/* Dependency curved arrows */}
              {showDependencies && layout.deps.length > 0 ? (
                <g
                  className="aui-chart-lfade aui-chart-anim"
                  style={{ '--after': '360ms' } as React.CSSProperties}
                >
                  {layout.deps.map((d) => {
                    const fs = shownById.get(d.fromId);
                    const ts = shownById.get(d.toId);
                    const fromX = fs ? (fs.milestone ? fs.x + 8 : fs.x + fs.width) : 0;
                    const fromY = fs ? headerHeight + fs.barY + fs.barHeight / 2 : 0;
                    const toX = ts ? (ts.milestone ? ts.x - 8 : ts.x) : 0;
                    const toY = ts ? headerHeight + ts.barY + ts.barHeight / 2 : 0;
                    const path =
                      fs && ts ? dependencyPath(fromX, fromY, toX, toY, rowHeight) : d.path;
                    const ax = ts ? toX : d.arrowX;
                    const ay = ts ? toY : headerHeight + d.arrowY;
                    return (
                      <g key={d.id}>
                        <path className="aui-chart-gantt-dep" d={path} />
                        <path
                          d={`M${ax} ${ay}l-5 -2.8v5.6Z`}
                          fill="var(--aui-chart-axis)"
                          opacity={0.78}
                        />
                      </g>
                    );
                  })}
                </g>
              ) : null}

              {/* Task bars and milestones */}
              {shown.map((s, idx) => {
                const b = s.meta;
                const x = s.v[0]!;
                const w = Math.max(0, s.v[1]!);
                const prog = Math.max(0, Math.min(1, s.v[2]!));
                const by = headerHeight + s.v[3]!;
                const cy = by + b.barHeight / 2;
                const animStyle = {
                  '--i': idx,
                  '--dur': `${enterMs}ms`,
                  '--stagger': `${enterStagger}ms`,
                  '--delay': '60ms',
                  '--over': 1.02,
                  transformOrigin: `${x}px ${cy}px`,
                } as React.CSSProperties;

                if (b.milestone) {
                  return (
                    <g key={s.id} opacity={s.a}>
                      <g
                        className="aui-chart-dot aui-chart-anim"
                        style={
                          {
                            ...animStyle,
                            transformOrigin: `${x}px ${cy}px`,
                          } as React.CSSProperties
                        }
                      >
                        <path
                          d={diamondPath(x, cy, milestoneSize)}
                          fill={foil ? `url(#${uid}-foil)` : b.color}
                          stroke="var(--aui-chart-ring)"
                          strokeWidth={1.6}
                        />
                      </g>
                      {showLabels ? (
                        <text
                          className="aui-chart-gantt-bar-label aui-chart-halo aui-chart-lfade aui-chart-anim"
                          x={x + milestoneSize + 6}
                          y={cy}
                          dy="0.34em"
                          style={{ '--after': '380ms' } as React.CSSProperties}
                        >
                          {b.name}
                        </text>
                      ) : null}
                    </g>
                  );
                }

                const r = Math.min(barRadius, w / 2, b.barHeight / 2);
                const pw = showProgress ? Math.max(0, w * prog) : 0;
                const pr = Math.min(r, pw / 2);
                return (
                  <g key={s.id} opacity={s.a}>
                    <g className="aui-chart-col is-h aui-chart-anim" style={animStyle}>
                      <path
                        d={roundRect(x, by, w, b.barHeight, r)}
                        fill={b.color}
                        fillOpacity={showProgress ? 0.24 : 0.88}
                        stroke={b.color}
                        strokeOpacity={0.5}
                        strokeWidth={1}
                      />
                      {pw > 1 ? (
                        <path
                          d={roundRect(x, by, pw, b.barHeight, pr)}
                          fill={foil ? `url(#${uid}-foil)` : b.color}
                        />
                      ) : null}
                      {pw > 8 ? (
                        <rect
                          x={x + 2}
                          y={by + 1}
                          width={Math.max(0, pw - 4)}
                          height={2}
                          rx={1}
                          className="aui-chart-sheen"
                          opacity={0.32}
                        />
                      ) : null}
                    </g>
                    {showLabels ? (
                      <text
                        className="aui-chart-gantt-bar-label aui-chart-halo aui-chart-lfade aui-chart-anim"
                        x={x + w + 6}
                        y={cy}
                        dy="0.34em"
                        style={{ '--after': '420ms' } as React.CSSProperties}
                      >
                        {showProgress ? formatPercent(prog, 0) : b.name}
                      </text>
                    ) : null}
                  </g>
                );
              })}

              {/* Today vertical marker */}
              {layout.todayX !== null ? (
                <g
                  className="aui-chart-lfade aui-chart-anim"
                  style={{ '--after': '300ms' } as React.CSSProperties}
                >
                  <line
                    className="aui-chart-gantt-today"
                    x1={layout.todayX}
                    x2={layout.todayX}
                    y1={headerHeight}
                    y2={svgH}
                  />
                  <rect
                    x={layout.todayX - 18}
                    y={headerHeight - 16}
                    width={36}
                    height={15}
                    rx={4}
                    fill="var(--aui-chart-3)"
                  />
                  <text
                    x={layout.todayX}
                    y={headerHeight - 8.5}
                    dy="0.34em"
                    textAnchor="middle"
                    fill="#fffdf8"
                    style={{ fontSize: 9.5, fontWeight: 600 }}
                  >
                    {todayLabel}
                  </text>
                </g>
              ) : null}
            </svg>
          </div>

          <InkLayer
            ref={inkRef}
            width={layout.timelineWidth}
            height={svgH}
            onStale={() => paintActive(activeRef.current)}
          />

          <HitHover
            width={layout.timelineWidth}
            height={svgH}
            hit={hit}
            count={bars.length}
            anchor={anchor}
            panels={panels}
            renderPanel={prerender ? undefined : renderTip}
            label={summary}
            tooltip={tooltip}
            clampTip
            onActive={(i) => paintActive(i)}
            onActiveChange={onActiveChange}
            onSelect={(i) => {
              const b = bars[i];
              if (!b || !onTaskSelect) return;
              const orig = taskById.get(b.id);
              if (orig) onTaskSelect(orig);
            }}
          />
        </div>
      </div>
    </div>
  );
}
