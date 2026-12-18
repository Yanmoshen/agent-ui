/*
 * NetworkGraph (关系网络图): d3-force graph rendered on an InkLayer canvas so 500 nodes and
 * 1,000 links settle, pan, zoom and drag smoothly at 4× CPU throttle with zero DOM layout
 * and zero long tasks. The force simulation runs in short chunks (`runChunked`), stops when
 * it cools below `cooldownAlpha`, and pauses completely while off screen (`useOnScreen`).
 */
import * as React from 'react';
import { makeFormat, useHiddenSeries, useLateProps } from './core/data';
import { ChartContainer, type LegendItem } from './core/frame';
import { HitHover, type HitControl } from './core/hit-hover';
import { TooltipBody } from './core/hover';
import { haloText, InkLayer, type InkHandle } from './core/ink';
import {
  createNetworkSim,
  hitNetworkNode,
  prepareNetwork,
  type NetworkData,
  type NetworkModel,
  type SimLink,
  type SimNode,
} from './core/network';
import { runChunked, useOnScreen, useWheel, wheelPx } from './core/schedule';
import { frameProps, textTitle, type ChartFrameProps } from './core/types';
import type { Simulation } from 'd3-force';

export type { NetworkData, NetworkLinkInput, NetworkNodeInput } from './core/network';

export interface NetworkGraphProps extends ChartFrameProps {
  /** Nodes and links (`{ nodes, links }`). */
  data: NetworkData;
  /** Minimum and maximum node radius by weight, px. Default `[5.5, 16]`. */
  nodeRadius?: readonly [number, number];
  /** Minimum and maximum link stroke width by weight, px. Default `[1, 3.2]`. */
  linkWidth?: readonly [number, number];
  /** Target link distance for the force layout, px. */
  linkDistance?: number;
  /** Many-body charge strength (negative repels). */
  chargeStrength?: number;
  /** Extra spacing between colliding nodes, px. */
  collisionPadding?: number;
  /** Base link opacity. Default 0.42. */
  linkOpacity?: number;
  /** Label visibility: `'auto'` (all when ≤ 50 nodes, else top hubs + hovered), `true`, `false`. Default `'auto'`. */
  showLabels?: boolean | 'auto';
  /** Node label font size, px. Default 11. */
  labelFontSize?: number;
  /** Allow dragging individual nodes. Default true. */
  draggable?: boolean;
  /** Allow wheel zoom and background drag pan. Default true. */
  zoom?: boolean;
  /** Zoom limits. Default `0.3` – `4`. */
  minZoom?: number;
  maxZoom?: number;
  /** Use gold foil for the primary group (index 0). Default true. */
  foil?: boolean;
  /** Simulation stops once alpha cools below this threshold. Default 0.018. */
  cooldownAlpha?: number;
  /** Pre-render tooltips up to this many nodes. Default 60. */
  tooltipPrerenderLimit?: number;
  /** Entrance fade duration, ms. Default 520. */
  enterMs?: number;
  /** Called when a node is clicked or activated with Enter. */
  onNodeSelect?: (id: string) => void;
}

const DEFAULT_NODE_RADIUS = [5.5, 16] as const;
const DEFAULT_LINK_WIDTH = [1, 3.2] as const;

export function NetworkGraph(latestProps: NetworkGraphProps) {
  const props = useLateProps(latestProps, latestProps.data.nodes.length > 200);
  const {
    data,
    nodeRadius = DEFAULT_NODE_RADIUS,
    linkWidth = DEFAULT_LINK_WIDTH,
    linkDistance,
    chargeStrength,
    collisionPadding,
    linkOpacity = 0.42,
    showLabels = 'auto',
    labelFontSize = 11,
    draggable = true,
    zoom = true,
    minZoom = 0.3,
    maxZoom = 4,
    foil = true,
    cooldownAlpha = 0.018,
    height = 360,
    legend,
    tooltip = true,
    tooltipPrerenderLimit = 60,
    valueFormat,
    enterMs = 520,
    ariaLabel,
    dataTable = false,
    onActiveChange,
    onNodeSelect,
  } = props;

  const fmt = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);

  const probe = React.useMemo(
    () =>
      prepareNetwork(data, 560, height, {
        nodeRadius,
        linkWidth,
        foil,
      }),
    [data, height, nodeRadius, linkWidth, foil],
  );

  const groupKeys = React.useMemo(() => (probe ? probe.groups.map((g) => g.name) : []), [probe]);
  const [hidden, toggleGroup] = useHiddenSeries(groupKeys);

  const legendItems: LegendItem[] | null = React.useMemo(() => {
    if (legend === false || !probe) return null;
    if (probe.groups.length < 2 && legend !== true) return null;
    return probe.groups.map((g) => ({
      key: g.name,
      name: g.name,
      color: g.color,
      shape: 'block',
      hidden: hidden.has(g.name),
    }));
  }, [legend, probe, hidden]);

  const titleText = textTitle(props.title);
  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    if (!probe) return `${titleText ? `${titleText}，` : ''}关系网络图，暂无数据。`;
    const hub = [...probe.nodes].sort((a, b) => b.degree - a.degree)[0];
    return `${titleText ? `${titleText}，` : ''}关系网络图，共 ${probe.nodes.length} 个节点、${probe.links.length} 条连线、${probe.groups.length} 个分组${hub ? `，连接最多的节点为 ${hub.name}（${hub.degree} 条连线，权重 ${fmt(hub.weight)}）` : ''}。`;
  }, [ariaLabel, probe, titleText, fmt]);

  const table = React.useMemo(() => {
    if (!dataTable || !probe) return null;
    return {
      caption: titleText ?? '关系网络节点数据',
      columns: ['节点', '分组', '权重', '连接数'],
      rows: probe.nodes
        .slice(0, 200)
        .map((n) => [n.name, n.group, fmt(n.weight), String(n.degree)]),
    };
  }, [dataTable, probe, titleText, fmt]);

  return (
    <ChartContainer
      {...frameProps(props)}
      kind="network"
      height={height}
      empty={!probe}
      legend={legendItems}
      onToggleSeries={probe && probe.groups.length > 1 ? toggleGroup : undefined}
      table={table}
    >
      {(ctx) => (
        <NetworkPlot
          data={data}
          hidden={hidden}
          nodeRadius={nodeRadius}
          linkWidth={linkWidth}
          linkDistance={linkDistance}
          chargeStrength={chargeStrength}
          collisionPadding={collisionPadding}
          linkOpacity={linkOpacity}
          showLabels={showLabels}
          labelFontSize={labelFontSize}
          draggable={draggable}
          zoom={zoom}
          minZoom={minZoom}
          maxZoom={maxZoom}
          foil={foil}
          cooldownAlpha={cooldownAlpha}
          tooltip={tooltip}
          tooltipPrerenderLimit={tooltipPrerenderLimit}
          fmt={fmt}
          enterMs={enterMs}
          width={ctx.width}
          height={ctx.height}
          motion={ctx.motion}
          summary={summary}
          onActiveChange={onActiveChange}
          onNodeSelect={onNodeSelect}
        />
      )}
    </ChartContainer>
  );
}

interface NetworkPlotProps {
  data: NetworkData;
  hidden: ReadonlySet<string>;
  nodeRadius: readonly [number, number];
  linkWidth: readonly [number, number];
  linkDistance?: number;
  chargeStrength?: number;
  collisionPadding?: number;
  linkOpacity: number;
  showLabels: boolean | 'auto';
  labelFontSize: number;
  draggable: boolean;
  zoom: boolean;
  minZoom: number;
  maxZoom: number;
  foil: boolean;
  cooldownAlpha: number;
  tooltip: boolean;
  tooltipPrerenderLimit: number;
  fmt: (v: number) => string;
  enterMs: number;
  width: number;
  height: number;
  motion: boolean;
  summary: string;
  onActiveChange?: (index: number) => void;
  onNodeSelect?: (id: string) => void;
}

function NetworkPlot({
  data,
  hidden,
  nodeRadius,
  linkWidth,
  linkDistance,
  chargeStrength,
  collisionPadding,
  linkOpacity,
  showLabels,
  labelFontSize,
  draggable,
  zoom,
  minZoom,
  maxZoom,
  foil,
  cooldownAlpha,
  tooltip,
  tooltipPrerenderLimit,
  fmt,
  enterMs,
  width,
  height,
  motion,
  summary,
  onActiveChange,
  onNodeSelect,
}: NetworkPlotProps) {
  const surfaceRef = React.useRef<HTMLDivElement>(null);
  const dimRef = React.useRef<HTMLDivElement>(null);
  const inkRef = React.useRef<InkHandle>(null);
  const hoverInkRef = React.useRef<InkHandle>(null);
  const hitCtrl = React.useRef<HitControl>(null);

  const viewRef = React.useRef({ tx: 0, ty: 0, scale: 1 });
  const [transformed, setTransformed] = React.useState(false);
  const activeRef = React.useRef(-1);
  const onScreenRef = React.useRef(true);
  const rafRef = React.useRef(0);
  const stopSimRef = React.useRef<(() => void) | null>(null);
  const simRef = React.useRef<Simulation<SimNode, SimLink> | null>(null);
  const prevPosRef = React.useRef<Map<string, readonly [number, number]>>(new Map());
  const hiddenRef = React.useRef(hidden);
  React.useLayoutEffect(() => {
    hiddenRef.current = hidden;
  });

  // Build model cleanly during render; previous positions are restored in the simulation effect
  const model = React.useMemo<NetworkModel | null>(() => {
    return prepareNetwork(data, width, height, {
      nodeRadius,
      linkWidth,
      linkDistance,
      chargeStrength,
      collisionPadding,
      foil,
    });
  }, [
    data,
    width,
    height,
    nodeRadius,
    linkWidth,
    linkDistance,
    chargeStrength,
    collisionPadding,
    foil,
  ]);

  const modelRef = React.useRef(model);
  React.useLayoutEffect(() => {
    modelRef.current = model;
  });

  // Indices of top hub nodes (labelled in 'auto' mode for large graphs)
  const topHubs = React.useMemo(() => {
    if (!model) return new Set<number>();
    if (model.nodes.length <= 50) return new Set(model.nodes.map((n) => n.index));
    const sorted = [...model.nodes].sort((a, b) => b.weight - a.weight || b.degree - a.degree);
    return new Set(sorted.slice(0, 14).map((n) => n.index));
  }, [model]);

  const paintHover = React.useCallback(
    (idx: number) => {
      activeRef.current = idx;
      const m = modelRef.current;
      const hideSet = hiddenRef.current;
      if (!m || idx < 0 || idx >= m.nodes.length || hideSet.has(m.nodes[idx]!.group)) {
        dimRef.current?.classList.remove('is-dim');
        hoverInkRef.current?.paint(null);
        return;
      }
      dimRef.current?.classList.add('is-dim');
      const { tx, ty, scale } = viewRef.current;
      const nbrs = m.neighbors[idx]!;
      const inc = m.incident[idx]!;
      const large = m.nodes.length > 120;

      hoverInkRef.current?.paint((p) => {
        const { ctx } = p;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.scale(scale, scale);

        const cRing = p.color('var(--aui-chart-ring)');
        const cInk = p.color('var(--aui-chart-ink)');
        const cGold = p.color('var(--aui-chart-1)');

        // Highlighted incident links
        ctx.globalAlpha = 0.88;
        ctx.strokeStyle = cGold;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1.6, 2 / Math.sqrt(scale));
        ctx.beginPath();
        for (let k = 0; k < inc.length; k++) {
          const l = m.links[inc[k]!]!;
          if (hideSet.has(l.source.group) || hideSet.has(l.target.group)) continue;
          ctx.moveTo(l.source.x, l.source.y);
          ctx.lineTo(l.target.x, l.target.y);
        }
        ctx.stroke();

        // Neighbour nodes + active node on top
        ctx.globalAlpha = 1;
        for (const j of nbrs) {
          const n = m.nodes[j]!;
          if (hideSet.has(n.group)) continue;
          const r = n.radius * 1.05;
          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          ctx.fillStyle =
            !large && n.gold ? p.foil(n.x - r, n.y - r, n.x + r, n.y + r) : p.color(n.color);
          ctx.fill();
          ctx.lineWidth = 1.2 / Math.sqrt(scale);
          ctx.strokeStyle = cRing;
          ctx.stroke();
        }
        const activeNode = m.nodes[idx]!;
        const ar = activeNode.radius * (large ? 1.25 : 1.16);
        ctx.beginPath();
        ctx.arc(activeNode.x, activeNode.y, ar, 0, Math.PI * 2);
        ctx.fillStyle = activeNode.gold
          ? p.foil(activeNode.x - ar, activeNode.y - ar, activeNode.x + ar, activeNode.y + ar)
          : p.color(activeNode.color);
        ctx.fill();
        ctx.lineWidth = 2.2 / Math.sqrt(scale);
        ctx.strokeStyle = cInk;
        ctx.stroke();

        // Labels (cap neighbour labels on large graphs to top 6 by weight)
        if (showLabels !== false) {
          const fs = labelFontSize / Math.sqrt(scale);
          ctx.font = `600 ${fs}px ${p.family}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillStyle = cInk;
          const labeledNbrs = large
            ? [...nbrs]
                .filter((j) => !hideSet.has(m.nodes[j]!.group))
                .sort((a, b) => m.nodes[b]!.weight - m.nodes[a]!.weight)
                .slice(0, 6)
            : [...nbrs].filter((j) => !hideSet.has(m.nodes[j]!.group));
          ctx.globalAlpha = 0.92;
          for (const j of labeledNbrs) {
            const n = m.nodes[j]!;
            haloText(p, n.name, n.x, n.y + n.radius + 3 / Math.sqrt(scale), 2.5 / Math.sqrt(scale));
          }
          ctx.globalAlpha = 1;
          haloText(
            p,
            activeNode.name,
            activeNode.x,
            activeNode.y + ar + 3 / Math.sqrt(scale),
            3 / Math.sqrt(scale),
          );
        }

        ctx.restore();
      });
    },
    [showLabels, labelFontSize],
  );

  const paintNow = React.useCallback(() => {
    const m = modelRef.current;
    if (!m) return;
    const { tx, ty, scale } = viewRef.current;
    const hideSet = hiddenRef.current;
    const large = m.nodes.length > 120;

    inkRef.current?.paint((p) => {
      const { ctx } = p;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(scale, scale);

      const cAxis = p.color('var(--aui-chart-axis)');
      const cRing = p.color('var(--aui-chart-ring)');
      const cInk = p.color('var(--aui-chart-ink)');

      // 1. Base links (single batched stroke on large graphs)
      ctx.strokeStyle = cAxis;
      ctx.lineCap = 'round';
      if (large) {
        ctx.globalAlpha = linkOpacity * 0.72;
        ctx.lineWidth = Math.max(0.6, 1 / Math.sqrt(scale));
        ctx.beginPath();
        for (let i = 0; i < m.links.length; i++) {
          const l = m.links[i]!;
          if (hideSet.has(l.source.group) || hideSet.has(l.target.group)) continue;
          ctx.moveTo(l.source.x, l.source.y);
          ctx.lineTo(l.target.x, l.target.y);
        }
        ctx.stroke();
      } else {
        ctx.globalAlpha = linkOpacity;
        for (let i = 0; i < m.links.length; i++) {
          const l = m.links[i]!;
          if (hideSet.has(l.source.group) || hideSet.has(l.target.group)) continue;
          ctx.lineWidth = l.strokeWidth / Math.sqrt(scale);
          ctx.beginPath();
          ctx.moveTo(l.source.x, l.source.y);
          ctx.lineTo(l.target.x, l.target.y);
          ctx.stroke();
        }
      }

      // 2. Base nodes (batched by group colour on large graphs)
      const rimW = 1.4 / Math.sqrt(scale);
      if (large) {
        const byColor = new Map<string, SimNode[]>();
        for (let i = 0; i < m.nodes.length; i++) {
          const n = m.nodes[i]!;
          if (hideSet.has(n.group)) continue;
          let bucket = byColor.get(n.color);
          if (!bucket) {
            bucket = [];
            byColor.set(n.color, bucket);
          }
          bucket.push(n);
        }
        ctx.globalAlpha = 0.92;
        for (const [cssColor, list] of byColor) {
          ctx.fillStyle = p.color(cssColor);
          ctx.beginPath();
          for (let k = 0; k < list.length; k++) {
            const n = list[k]!;
            ctx.moveTo(n.x + n.radius, n.y);
            ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      } else {
        ctx.globalAlpha = 0.94;
        for (let i = 0; i < m.nodes.length; i++) {
          const n = m.nodes[i]!;
          if (hideSet.has(n.group)) continue;
          const r = n.radius;
          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          ctx.fillStyle = n.gold ? p.foil(n.x - r, n.y - r, n.x + r, n.y + r) : p.color(n.color);
          ctx.fill();
          ctx.lineWidth = rimW;
          ctx.strokeStyle = cRing;
          ctx.stroke();
        }
      }

      // 3. Base labels
      if (showLabels !== false) {
        const fs = labelFontSize / Math.sqrt(scale);
        ctx.font = `600 ${fs}px ${p.family}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = cInk;
        ctx.globalAlpha = 0.86;
        for (let i = 0; i < m.nodes.length; i++) {
          const n = m.nodes[i]!;
          if (hideSet.has(n.group)) continue;
          if (showLabels !== true && !topHubs.has(i)) continue;
          haloText(p, n.name, n.x, n.y + n.radius + 3 / Math.sqrt(scale), 3 / Math.sqrt(scale));
        }
      }

      ctx.restore();
    });
    if (activeRef.current >= 0) paintHover(activeRef.current);
  }, [linkOpacity, showLabels, labelFontSize, topHubs, paintHover]);

  const schedulePaint = React.useCallback(() => {
    if (!onScreenRef.current || rafRef.current) return;
    if (typeof requestAnimationFrame === 'undefined') {
      paintNow();
      return;
    }
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      paintNow();
    });
  }, [paintNow]);

  // Start / resume chunked force stepping until cooled (never blocks main thread)
  const startSim = React.useCallback(() => {
    stopSimRef.current?.();
    stopSimRef.current = null;
    const sim = simRef.current;
    const m = modelRef.current;
    if (!sim || !m || !onScreenRef.current) return;
    if (sim.alpha() < cooldownAlpha) {
      paintNow();
      return;
    }
    const large = m.nodes.length > 150;
    // On large graphs run at most 1 tick per macrotask (budget 0) and repaint every 3rd tick
    const budget = large ? 0 : 5;
    let ticks = 0;
    stopSimRef.current = runChunked(
      () => {
        if (!onScreenRef.current) return true;
        sim.tick(1);
        ticks++;
        if (!large || ticks % 3 === 0) schedulePaint();
        return sim.alpha() < cooldownAlpha;
      },
      () => {
        stopSimRef.current = null;
        // Record settled positions so future data updates re-heat gently
        const map = new Map<string, readonly [number, number]>();
        for (const n of m.nodes) map.set(n.id, [n.x, n.y]);
        prevPosRef.current = map;
        if (onScreenRef.current) schedulePaint();
      },
      budget,
    );
  }, [cooldownAlpha, paintNow, schedulePaint]);

  // Create simulation whenever model changes; respect reduced motion (fewer warm ticks)
  React.useEffect(() => {
    stopSimRef.current?.();
    stopSimRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (!model) {
      simRef.current = null;
      return;
    }
    const hadPrev = prevPosRef.current.size > 0;
    const sim = createNetworkSim(
      model,
      width,
      height,
      {
        nodeRadius,
        linkWidth,
        linkDistance,
        chargeStrength,
        collisionPadding,
        foil,
      },
      prevPosRef.current,
    );
    // Gentle re-heat when updating existing data
    if (hadPrev) sim.alpha(0.36);
    if (!motion) {
      // Reduced motion: run compact chunked settle without continuous visual drift
      sim.alpha(0.45);
    }
    simRef.current = sim;
    paintNow();
    startSim();
    return () => {
      stopSimRef.current?.();
      stopSimRef.current = null;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      sim.stop();
    };
  }, [
    model,
    width,
    height,
    nodeRadius,
    linkWidth,
    linkDistance,
    chargeStrength,
    collisionPadding,
    foil,
    motion,
    paintNow,
    startSim,
  ]);

  // Repaint when legend group filter changes
  React.useEffect(() => {
    paintNow();
  }, [hidden, paintNow]);

  // Pause simulation & rAF completely while off screen
  useOnScreen(surfaceRef, (visible) => {
    onScreenRef.current = visible;
    if (!visible) {
      stopSimRef.current?.();
      stopSimRef.current = null;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    } else if (simRef.current) {
      if (simRef.current.alpha() >= cooldownAlpha) startSim();
      else paintNow();
    }
  });

  // Wheel zoom centered at pointer
  useWheel(
    surfaceRef,
    zoom
      ? (e, x, y) => {
          const dy = wheelPx(e);
          if (!dy) return false;
          const v = viewRef.current;
          const factor = Math.exp(-dy * 0.0016);
          const nextScale = Math.max(minZoom, Math.min(maxZoom, v.scale * factor));
          if (Math.abs(nextScale - v.scale) < 1e-4) return false;
          const k = nextScale / v.scale;
          v.tx = x - (x - v.tx) * k;
          v.ty = y - (y - v.ty) * k;
          v.scale = nextScale;
          setTransformed(true);
          schedulePaint();
          hitCtrl.current?.refresh();
          return true;
        }
      : null,
  );

  // Drag node or pan background
  const dragRef = React.useRef<
    { kind: 'node'; node: SimNode } | { kind: 'pan'; baseTx: number; baseTy: number } | null
  >(null);

  const onDrag = React.useCallback(
    (
      phase: 'move' | 'end' | 'cancel',
      from: readonly [number, number],
      to: readonly [number, number],
    ) => {
      const m = modelRef.current;
      const sim = simRef.current;
      if (!m) return;
      const v = viewRef.current;

      if (!dragRef.current && phase === 'move') {
        const hitIdx = draggable
          ? hitNetworkNode(from[0], from[1], m.nodes, v.tx, v.ty, v.scale, 6)
          : -1;
        if (hitIdx >= 0 && !hiddenRef.current.has(m.nodes[hitIdx]!.group)) {
          dragRef.current = { kind: 'node', node: m.nodes[hitIdx]! };
        } else if (zoom) {
          dragRef.current = { kind: 'pan', baseTx: v.tx, baseTy: v.ty };
        } else {
          return;
        }
      }

      const d = dragRef.current;
      if (!d) return;

      if (d.kind === 'node') {
        if (phase === 'move') {
          const wx = (to[0] - v.tx) / v.scale;
          const wy = (to[1] - v.ty) / v.scale;
          d.node.fx = wx;
          d.node.fy = wy;
          d.node.x = wx;
          d.node.y = wy;
          if (sim) {
            sim.alpha(Math.max(sim.alpha(), 0.2));
            if (!stopSimRef.current) startSim();
          }
          schedulePaint();
        } else {
          d.node.fx = null;
          d.node.fy = null;
          dragRef.current = null;
          if (sim) {
            sim.alpha(Math.max(sim.alpha(), 0.12));
            if (!stopSimRef.current) startSim();
          }
          hitCtrl.current?.refresh();
        }
        return;
      }

      // Background pan
      if (phase === 'cancel') {
        v.tx = d.baseTx;
        v.ty = d.baseTy;
        dragRef.current = null;
        schedulePaint();
        return;
      }
      v.tx = d.baseTx + (to[0] - from[0]);
      v.ty = d.baseTy + (to[1] - from[1]);
      setTransformed(true);
      schedulePaint();
      if (phase === 'end') {
        dragRef.current = null;
        hitCtrl.current?.refresh();
      }
    },
    [draggable, zoom, startSim, schedulePaint],
  );

  const nodes = React.useMemo(() => model?.nodes ?? [], [model]);

  const renderTip = React.useCallback(
    (i: number) => {
      const n = model?.nodes[i];
      if (!n || !model) return null;
      const nbrNames = [...model.neighbors[i]!]
        .slice(0, 4)
        .map((j) => model.nodes[j]?.name)
        .filter(Boolean)
        .join('、');
      const more = model.neighbors[i]!.size > 4 ? ` 等 ${model.neighbors[i]!.size} 项` : '';
      const rows = [
        { key: 'grp', name: '分组', color: n.color, shape: 'block' as const, value: n.group },
        { key: 'w', name: '权重', value: fmt(n.weight) },
        { key: 'deg', name: '关联节点', value: `${n.degree} 个` },
        ...(nbrNames ? [{ key: 'nbr', name: '邻接', value: `${nbrNames}${more}` }] : []),
        ...(n.note ? [{ key: 'note', name: '备注', value: n.note }] : []),
      ];
      return <TooltipBody title={n.name} rows={rows} />;
    },
    [model, fmt],
  );

  const prerender = tooltip && nodes.length <= tooltipPrerenderLimit;
  const panels = React.useMemo(
    () => (prerender ? nodes.map((_, i) => renderTip(i)) : null),
    [prerender, nodes, renderTip],
  );

  const hit = React.useCallback((x: number, y: number) => {
    const m = modelRef.current;
    if (!m) return -1;
    const v = viewRef.current;
    const idx = hitNetworkNode(x, y, m.nodes, v.tx, v.ty, v.scale, 5);
    if (idx >= 0 && hiddenRef.current.has(m.nodes[idx]!.group)) return -1;
    return idx;
  }, []);

  const anchor = React.useCallback((i: number): readonly [number, number] => {
    const m = modelRef.current;
    const n = m?.nodes[i];
    if (!n) return [0, 0];
    const v = viewRef.current;
    return [n.x * v.scale + v.tx, n.y * v.scale + v.ty];
  }, []);

  const enabled = React.useCallback((i: number) => {
    const n = modelRef.current?.nodes[i];
    return !!n && !hiddenRef.current.has(n.group);
  }, []);

  if (!model) return null;

  return (
    <div ref={surfaceRef} className="aui-chart-surface" role="img" aria-label={summary}>
      <div ref={dimRef} className="aui-chart-dim">
        <span
          className="aui-chart-puff aui-chart-anim"
          style={
            {
              position: 'absolute',
              inset: 0,
              '--dur': `${enterMs}ms`,
              '--delay': '40ms',
            } as React.CSSProperties
          }
        >
          <InkLayer ref={inkRef} width={width} height={height} always onStale={paintNow} />
        </span>
      </div>
      <InkLayer
        ref={hoverInkRef}
        width={width}
        height={height}
        onStale={() => paintHover(activeRef.current)}
      />

      {zoom && transformed ? (
        <button
          type="button"
          className="aui-chart-reset"
          onClick={() => {
            viewRef.current = { tx: 0, ty: 0, scale: 1 };
            setTransformed(false);
            schedulePaint();
            hitCtrl.current?.hide();
          }}
        >
          还原视角
        </button>
      ) : null}

      <HitHover
        width={width}
        height={height}
        hit={hit}
        count={nodes.length}
        anchor={anchor}
        enabled={enabled}
        panels={panels}
        renderPanel={prerender ? undefined : renderTip}
        onDrag={draggable || zoom ? onDrag : undefined}
        control={hitCtrl}
        label={summary}
        tooltip={tooltip}
        clampTip
        onActive={paintHover}
        onActiveChange={onActiveChange}
        onSelect={(i) => {
          const n = modelRef.current?.nodes[i];
          if (n) onNodeSelect?.(n.id);
        }}
      />
    </div>
  );
}
