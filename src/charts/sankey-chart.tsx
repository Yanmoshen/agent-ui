/*
 * SankeyChart (桑基图): flow diagram on d3-sankey, links coloured with a source-to-target
 * gradient, left/right node labels, curtain entrance, keyed tween on data updates, and
 * zero-layout hover path highlighting on an InkLayer canvas.
 */
import * as React from 'react';
import { makeFormat } from './core/data';
import { formatPercent } from './core/format';
import { ChartContainer, type LegendItem } from './core/frame';
import { HitHover } from './core/hit-hover';
import { TooltipBody } from './core/hover';
import { haloText, InkLayer, type InkHandle } from './core/ink';
import { useKeyedTween, type KeyedItem } from './core/keyed';
import {
  computeSankey,
  sankeyConnected,
  sankeyHit,
  sankeyLinkPath,
  type SankeyAlign,
  type SankeyData,
  type SankeyLayoutLink,
  type SankeyLayoutNode,
} from './core/sankey';
import { ChartDefs, roundRect, safeId } from './core/svg';
import { frameProps, textTitle, type ChartFrameProps } from './core/types';

export type { SankeyAlign, SankeyData, SankeyLinkInput, SankeyNodeInput } from './core/sankey';

export interface SankeyChartProps extends ChartFrameProps {
  /** Nodes and directed weighted links (`{ nodes, links }`). */
  data: SankeyData;
  /** Node bar width, px. Default 14. */
  nodeWidth?: number;
  /** Vertical gap between nodes in a column, px. Default 14. */
  nodePadding?: number;
  /** Node corner radius, px. Default 3. */
  nodeRadius?: number;
  /** Column alignment: `'justify'` | `'left'` | `'right'` | `'center'`. Default `'justify'`. */
  align?: SankeyAlign;
  /** Relaxation iterations. Default 16. */
  iterations?: number;
  /** Link colour mode: source-to-target `'gradient'` (default), `'source'`, or `'target'`. */
  linkColorMode?: 'gradient' | 'source' | 'target';
  /** Base opacity of link ribbons. Default 0.44. */
  linkOpacity?: number;
  /** Opacity of highlighted path ribbons on hover. Default 0.84. */
  highlightOpacity?: number;
  /** Show formatted values next to node names. Default true. */
  showValues?: boolean;
  /** Node label font size, px. Default 11.5. */
  labelFontSize?: number;
  /** Use gold foil for the primary (index 0) node / category. Default true. */
  foil?: boolean;
  /** Pre-render tooltips up to this many items (nodes + links). Default 60. */
  tooltipPrerenderLimit?: number;
  /** Curtain entrance duration, ms. Default 850. */
  enterMs?: number;
  /** Horizontal / vertical inset around the diagram, px. */
  padX?: number;
  padY?: number;
}

export function SankeyChart(props: SankeyChartProps) {
  const {
    data,
    nodeWidth = 14,
    nodePadding = 14,
    nodeRadius = 3,
    align = 'justify',
    iterations = 16,
    linkColorMode = 'gradient',
    linkOpacity = 0.44,
    highlightOpacity = 0.84,
    showValues = true,
    labelFontSize = 11.5,
    foil = true,
    height = 320,
    legend,
    tooltip = true,
    tooltipPrerenderLimit = 60,
    valueFormat,
    updateMs = 560,
    enterMs = 850,
    padX = 8,
    padY = 10,
    ariaLabel,
    dataTable = false,
    onActiveChange,
  } = props;

  const uid = safeId(React.useId());
  const fmt = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);

  const probe = React.useMemo(
    () =>
      computeSankey(data, 560, height, {
        nodeWidth,
        nodePadding,
        align,
        iterations,
        padX,
        padY,
      }),
    [data, height, nodeWidth, nodePadding, align, iterations, padX, padY],
  );

  const legendItems: LegendItem[] | null = React.useMemo(() => {
    if (legend === false || !probe) return null;
    const seen = new Set<string>();
    const items: LegendItem[] = [];
    for (const n of probe.nodes) {
      if (!n.category || seen.has(n.category)) continue;
      seen.add(n.category);
      items.push({ key: n.category, name: n.category, color: n.color, shape: 'block' });
    }
    if (items.length < 2 && legend !== true) return null;
    return items.length ? items : null;
  }, [legend, probe]);

  const titleText = textTitle(props.title);
  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    if (!probe) return `${titleText ? `${titleText}，` : ''}桑基图，暂无数据。`;
    const topLink = [...probe.links].sort((a, b) => b.value - a.value)[0];
    return `${titleText ? `${titleText}，` : ''}桑基图，共 ${probe.nodes.length} 个节点、${probe.links.length} 条流向，总流量 ${fmt(probe.total)}${topLink ? `，最大单条流向为 ${topLink.sourceName} 至 ${topLink.targetName}（${fmt(topLink.value)}）` : ''}。`;
  }, [ariaLabel, probe, titleText, fmt]);

  const table = React.useMemo(() => {
    if (!dataTable || !probe) return null;
    return {
      caption: titleText ?? '桑基图流向数据',
      columns: ['来源', '去向', '流量', '占总流量'],
      rows: probe.links.map((l) => [
        l.sourceName,
        l.targetName,
        fmt(l.value),
        probe.total > 0 ? formatPercent(l.value / probe.total) : '—',
      ]),
    };
  }, [dataTable, probe, titleText, fmt]);

  return (
    <ChartContainer
      {...frameProps(props)}
      kind="sankey"
      height={height}
      empty={!probe}
      legend={legendItems}
      table={table}
    >
      {(ctx) => (
        <SankeyPlot
          uid={uid}
          data={data}
          nodeWidth={nodeWidth}
          nodePadding={nodePadding}
          nodeRadius={nodeRadius}
          align={align}
          iterations={iterations}
          linkColorMode={linkColorMode}
          linkOpacity={linkOpacity}
          highlightOpacity={highlightOpacity}
          showValues={showValues}
          labelFontSize={labelFontSize}
          foil={foil}
          tooltip={tooltip}
          tooltipPrerenderLimit={tooltipPrerenderLimit}
          fmt={fmt}
          updateMs={updateMs}
          enterMs={enterMs}
          padX={padX}
          padY={padY}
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

interface SankeyPlotProps {
  uid: string;
  data: SankeyData;
  nodeWidth: number;
  nodePadding: number;
  nodeRadius: number;
  align: SankeyAlign;
  iterations: number;
  linkColorMode: 'gradient' | 'source' | 'target';
  linkOpacity: number;
  highlightOpacity: number;
  showValues: boolean;
  labelFontSize: number;
  foil: boolean;
  tooltip: boolean;
  tooltipPrerenderLimit: number;
  fmt: (v: number) => string;
  updateMs: number;
  enterMs: number;
  padX: number;
  padY: number;
  width: number;
  height: number;
  motion: boolean;
  summary: string;
  onActiveChange?: (index: number) => void;
}

function SankeyPlot({
  uid,
  data,
  nodeWidth,
  nodePadding,
  nodeRadius,
  align,
  iterations,
  linkColorMode,
  linkOpacity,
  highlightOpacity,
  showValues,
  labelFontSize,
  foil,
  tooltip,
  tooltipPrerenderLimit,
  fmt,
  updateMs,
  enterMs,
  padX,
  padY,
  width,
  height,
  motion,
  summary,
  onActiveChange,
}: SankeyPlotProps) {
  const layout = React.useMemo(
    () =>
      computeSankey(data, width, height, {
        nodeWidth,
        nodePadding,
        align,
        iterations,
        padX,
        padY,
      }),
    [data, width, height, nodeWidth, nodePadding, align, iterations, padX, padY],
  );

  // Keyed tweens for nodes and links so data updates flow smoothly
  const nodeTargets = React.useMemo<KeyedItem<SankeyLayoutNode>[]>(
    () =>
      layout ? layout.nodes.map((n) => ({ id: n.id, v: [n.x0, n.y0, n.x1, n.y1], meta: n })) : [],
    [layout],
  );
  const linkTargets = React.useMemo<KeyedItem<SankeyLayoutLink>[]>(
    () =>
      layout
        ? layout.links.map((l) => ({ id: l.id, v: [l.x0, l.y0, l.x1, l.y1, l.width], meta: l }))
        : [],
    [layout],
  );
  const shownNodes = useKeyedTween(nodeTargets, updateMs, motion);
  const shownLinks = useKeyedTween(linkTargets, updateMs, motion);

  const dimRef = React.useRef<HTMLDivElement>(null);
  const inkRef = React.useRef<InkHandle>(null);
  const activeRef = React.useRef(-1);

  const nodeCount = layout?.nodes.length ?? 0;
  const linkCount = layout?.links.length ?? 0;
  const totalCount = nodeCount + linkCount;

  const paintActive = React.useCallback(
    (idx: number) => {
      activeRef.current = idx;
      if (!layout || idx < 0 || idx >= totalCount) {
        dimRef.current?.classList.remove('is-dim');
        inkRef.current?.paint(null);
        return;
      }
      dimRef.current?.classList.add('is-dim');
      const hitItem =
        idx < nodeCount
          ? ({ kind: 'node', index: idx } as const)
          : ({ kind: 'link', index: idx - nodeCount } as const);
      const conn = sankeyConnected(layout.links, hitItem);

      inkRef.current?.paint((p) => {
        const { ctx } = p;
        // Highlight connected links with source-to-target gradients
        for (const li of conn.links) {
          const l = layout.links[li]!;
          const c0 = p.color(l.sourceColor);
          const c1 = p.color(l.targetColor);
          ctx.save();
          ctx.globalAlpha = highlightOpacity;
          ctx.lineWidth = Math.max(1.5, l.width);
          ctx.lineCap = 'butt';
          if (linkColorMode === 'gradient') {
            const g = ctx.createLinearGradient(l.x0, l.y0, l.x1, l.y1);
            g.addColorStop(0, c0);
            g.addColorStop(1, c1);
            ctx.strokeStyle = g;
          } else {
            ctx.strokeStyle = linkColorMode === 'target' ? c1 : c0;
          }
          const xm = (l.x0 + l.x1) / 2;
          ctx.beginPath();
          ctx.moveTo(l.x0, l.y0);
          ctx.bezierCurveTo(xm, l.y0, xm, l.y1, l.x1, l.y1);
          ctx.stroke();
          ctx.restore();
        }

        // Highlight connected nodes & their labels
        for (const ni of conn.nodes) {
          const n = layout.nodes[ni]!;
          const isMain = hitItem.kind === 'node' && hitItem.index === ni;
          const nw = Math.max(1, n.x1 - n.x0);
          const nh = Math.max(1, n.y1 - n.y0);
          const path = new Path2D(roundRect(n.x0, n.y0, nw, nh, nodeRadius));
          ctx.save();
          ctx.fillStyle = foil && n.gold ? p.foil(n.x0, n.y0, n.x0, n.y1) : p.color(n.color);
          ctx.fill(path);
          if (isMain) {
            ctx.lineWidth = 1.8;
            ctx.strokeStyle = p.color('var(--aui-chart-ink)');
            ctx.stroke(path);
          }
          const onLeft = (n.x0 + n.x1) / 2 >= width / 2;
          const lx = onLeft ? n.x0 - 8 : n.x1 + 8;
          const ly = (n.y0 + n.y1) / 2;
          ctx.font = `600 ${labelFontSize}px ${p.family}`;
          ctx.textAlign = onLeft ? 'end' : 'start';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = p.color('var(--aui-chart-ink)');
          haloText(p, showValues ? `${n.name} ${fmt(n.value)}` : n.name, lx, ly, 3.5);
          ctx.restore();
        }
      });
    },
    [
      layout,
      totalCount,
      nodeCount,
      highlightOpacity,
      linkColorMode,
      nodeRadius,
      foil,
      width,
      labelFontSize,
      showValues,
      fmt,
    ],
  );

  const renderTip = React.useCallback(
    (i: number) => {
      if (!layout) return null;
      if (i < layout.nodes.length) {
        const n = layout.nodes[i]!;
        const inSum = layout.links
          .filter((l) => l.targetIndex === i)
          .reduce((a, b) => a + b.value, 0);
        const outSum = layout.links
          .filter((l) => l.sourceIndex === i)
          .reduce((a, b) => a + b.value, 0);
        const rows = [
          {
            key: 'val',
            name: '总流量',
            color: n.color,
            shape: 'block' as const,
            value: fmt(n.value),
          },
          ...(layout.total > 0
            ? [{ key: 'share', name: '占总计', value: formatPercent(n.value / layout.total) }]
            : []),
          ...(inSum > 0 ? [{ key: 'in', name: '流入', value: fmt(inSum) }] : []),
          ...(outSum > 0 ? [{ key: 'out', name: '流出', value: fmt(outSum) }] : []),
        ];
        return <TooltipBody title={n.name} rows={rows} />;
      }
      const l = layout.links[i - layout.nodes.length];
      if (!l) return null;
      const src = layout.nodes[l.sourceIndex];
      const rows = [
        {
          key: 'val',
          name: '流量',
          color: l.sourceColor,
          shape: 'line' as const,
          value: fmt(l.value),
        },
        ...(src && src.value > 0
          ? [{ key: 'sr', name: `占${src.name}`, value: formatPercent(l.value / src.value) }]
          : []),
        ...(layout.total > 0
          ? [{ key: 'tot', name: '占总流量', value: formatPercent(l.value / layout.total) }]
          : []),
        ...(l.note ? [{ key: 'note', name: '说明', value: l.note }] : []),
      ];
      return <TooltipBody title={`${l.sourceName} → ${l.targetName}`} rows={rows} />;
    },
    [layout, fmt],
  );

  const prerender = tooltip && totalCount <= tooltipPrerenderLimit;
  const panels = React.useMemo(
    () => (prerender ? Array.from({ length: totalCount }, (_, i) => renderTip(i)) : null),
    [prerender, totalCount, renderTip],
  );

  const hit = React.useCallback(
    (x: number, y: number) => {
      if (!layout) return -1;
      const h = sankeyHit(x, y, layout.nodes, layout.links);
      if (!h) return -1;
      return h.kind === 'node' ? h.index : layout.nodes.length + h.index;
    },
    [layout],
  );

  const anchor = React.useCallback(
    (i: number): readonly [number, number] => {
      if (!layout) return [0, 0];
      if (i < layout.nodes.length) {
        const n = layout.nodes[i]!;
        return [(n.x0 + n.x1) / 2, (n.y0 + n.y1) / 2];
      }
      const l = layout.links[i - layout.nodes.length];
      if (!l) return [0, 0];
      return [(l.x0 + l.x1) / 2, (l.y0 + l.y1) / 2];
    },
    [layout],
  );

  if (!layout) return null;

  return (
    <div className="aui-chart-surface" role="img" aria-label={summary}>
      <div ref={dimRef} className="aui-chart-dim">
        {/* Curtain reveal left-to-right */}
        <span
          className="aui-chart-curtain aui-chart-anim"
          style={{ '--dur': `${enterMs}ms`, '--delay': '0ms' } as React.CSSProperties}
        >
          <span
            className="aui-chart-curtain-in aui-chart-anim"
            style={{ '--dur': `${enterMs}ms`, '--delay': '0ms' } as React.CSSProperties}
          >
            <svg className="aui-chart-marks" width={width} height={height} aria-hidden="true">
              <ChartDefs id={uid} width={width} height={height} />
              {linkColorMode === 'gradient' ? (
                <defs>
                  {shownLinks.map((s, i) => {
                    const [x0, y0, x1, y1] = s.v;
                    return (
                      <linearGradient
                        key={`lg${i}`}
                        id={`${uid}-sl-${i}`}
                        gradientUnits="userSpaceOnUse"
                        x1={x0}
                        y1={y0}
                        x2={x1}
                        y2={y1}
                      >
                        <stop offset="0%" style={{ stopColor: s.meta.sourceColor }} />
                        <stop offset="100%" style={{ stopColor: s.meta.targetColor }} />
                      </linearGradient>
                    );
                  })}
                </defs>
              ) : null}

              {/* Links */}
              <g fill="none">
                {shownLinks.map((s, i) => {
                  const [x0, y0, x1, y1, w] = s.v;
                  const stroke =
                    linkColorMode === 'gradient'
                      ? `url(#${uid}-sl-${i})`
                      : linkColorMode === 'target'
                        ? s.meta.targetColor
                        : s.meta.sourceColor;
                  return (
                    <path
                      key={s.id}
                      d={sankeyLinkPath(x0!, y0!, x1!, y1!)}
                      stroke={stroke}
                      strokeWidth={Math.max(1, w!)}
                      strokeOpacity={linkOpacity * s.a}
                    />
                  );
                })}
              </g>

              {/* Nodes */}
              <g>
                {shownNodes.map((s) => {
                  const [x0, y0, x1, y1] = s.v;
                  const nw = Math.max(1, x1! - x0!);
                  const nh = Math.max(1, y1! - y0!);
                  return (
                    <g key={s.id} opacity={s.a}>
                      <path
                        d={roundRect(x0!, y0!, nw, nh, nodeRadius)}
                        fill={foil && s.meta.gold ? `url(#${uid}-foilv)` : s.meta.color}
                      />
                      {nh > 8 ? (
                        <rect
                          x={x0! + 1.5}
                          y={y0! + 1}
                          width={Math.max(0, nw - 3)}
                          height={2}
                          rx={1}
                          className="aui-chart-sheen"
                          opacity={0.28}
                        />
                      ) : null}
                    </g>
                  );
                })}
              </g>
            </svg>
          </span>
        </span>

        {/* Node labels (left/right placement with halo, fade in) */}
        <svg
          className="aui-chart-marks aui-chart-lfade aui-chart-anim"
          width={width}
          height={height}
          aria-hidden="true"
          style={{ '--after': '420ms' } as React.CSSProperties}
        >
          {shownNodes.map((s) => {
            const [x0, y0, x1, y1] = s.v;
            const nh = y1! - y0!;
            if (nh < 9) return null;
            const onLeft = (x0! + x1!) / 2 >= width / 2;
            const lx = onLeft ? x0! - 8 : x1! + 8;
            const ly = (y0! + y1!) / 2;
            return (
              <text
                key={`lbl-${s.id}`}
                className="aui-chart-sankey-label aui-chart-halo"
                x={lx}
                y={ly}
                dy="0.34em"
                textAnchor={onLeft ? 'end' : 'start'}
                opacity={s.a}
                style={{ fontSize: labelFontSize }}
              >
                {s.meta.name}
                {showValues ? (
                  <tspan className="aui-chart-sankey-val" dx={5}>
                    {fmt(s.meta.value)}
                  </tspan>
                ) : null}
              </text>
            );
          })}
        </svg>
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
        count={totalCount}
        anchor={anchor}
        panels={panels}
        renderPanel={prerender ? undefined : renderTip}
        label={summary}
        tooltip={tooltip}
        clampTip
        onActive={paintActive}
        onActiveChange={onActiveChange}
      />
    </div>
  );
}
