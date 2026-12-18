/*
 * Sankey diagram layout (d3-sankey), Bezier ribbon path builder, hit testing for nodes and
 * curved links, and upstream/downstream connected-path tracing for hover highlights.
 */
import {
  sankey as d3sankey,
  sankeyCenter,
  sankeyJustify,
  sankeyLeft,
  sankeyRight,
} from 'd3-sankey';
import { seriesColor } from './theme';

export type SankeyAlign = 'justify' | 'left' | 'right' | 'center';

export interface SankeyNodeInput {
  id: string;
  name?: string;
  color?: string;
  category?: string;
}

export interface SankeyLinkInput {
  source: string;
  target: string;
  value: number;
  note?: string;
}

export interface SankeyData {
  nodes: readonly SankeyNodeInput[];
  links: readonly SankeyLinkInput[];
}

export interface SankeyLayoutNode {
  index: number;
  id: string;
  name: string;
  category?: string;
  color: string;
  gold: boolean;
  value: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  depth: number;
  layer: number;
}

export interface SankeyLayoutLink {
  index: number;
  id: string;
  sourceIndex: number;
  targetIndex: number;
  sourceName: string;
  targetName: string;
  sourceColor: string;
  targetColor: string;
  value: number;
  note?: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  width: number;
}

export interface SankeyLayout {
  nodes: SankeyLayoutNode[];
  links: SankeyLayoutLink[];
  total: number;
  maxLayer: number;
}

export interface SankeyLayoutOptions {
  nodeWidth?: number;
  nodePadding?: number;
  align?: SankeyAlign;
  iterations?: number;
  padX?: number;
  padY?: number;
}

const alignOf = (a: SankeyAlign) =>
  a === 'left'
    ? sankeyLeft
    : a === 'right'
      ? sankeyRight
      : a === 'center'
        ? sankeyCenter
        : sankeyJustify;

/** Computes node boxes and link ribbons using `d3-sankey`. */
export function computeSankey(
  data: SankeyData,
  width: number,
  height: number,
  opts: SankeyLayoutOptions = {},
): SankeyLayout | null {
  const {
    nodeWidth = 14,
    nodePadding = 14,
    align = 'justify',
    iterations = 16,
    padX = 6,
    padY = 8,
  } = opts;

  if (!data.nodes.length || !data.links.length || width <= 20 || height <= 20) return null;

  // Deduplicate nodes and keep only links whose ends exist with positive finite value
  const seen = new Map<string, SankeyNodeInput>();
  const rawNodes: { id: string; input: SankeyNodeInput }[] = [];
  for (const n of data.nodes) {
    if (!n.id || seen.has(n.id)) continue;
    seen.set(n.id, n);
    rawNodes.push({ id: n.id, input: n });
  }
  const rawLinks: {
    source: string;
    target: string;
    value: number;
    note?: string;
  }[] = [];
  for (const l of data.links) {
    if (
      !seen.has(l.source) ||
      !seen.has(l.target) ||
      l.source === l.target ||
      !(Number.isFinite(l.value) && l.value > 0)
    )
      continue;
    rawLinks.push({ source: l.source, target: l.target, value: l.value, note: l.note });
  }
  if (rawLinks.length === 0) return null;

  // Assign deterministic palette colour by category (when given) or node index
  const catColor = new Map<string, number>();
  const colorIdxOf = (n: SankeyNodeInput, i: number) => {
    if (n.category) {
      let c = catColor.get(n.category);
      if (c === undefined) {
        c = catColor.size;
        catColor.set(n.category, c);
      }
      return c;
    }
    return i;
  };

  type N = { id: string; input: SankeyNodeInput };
  type L = { source: string; target: string; value: number; note?: string };

  const gen = d3sankey<N, L>()
    .nodeId((d) => d.id)
    .nodeAlign(alignOf(align))
    .nodeWidth(nodeWidth)
    .nodePadding(nodePadding)
    .iterations(iterations)
    .extent([
      [padX, padY],
      [Math.max(padX + nodeWidth + 4, width - padX), Math.max(padY + 10, height - padY)],
    ]);

  let graph: ReturnType<typeof gen>;
  try {
    graph = gen({
      nodes: rawNodes.map((n) => ({ ...n })),
      links: rawLinks.map((l) => ({ ...l })),
    });
  } catch {
    return null;
  }

  let maxLayer = 0;
  const nodes: SankeyLayoutNode[] = graph.nodes.map((n, i) => {
    const ci = colorIdxOf(n.input, i);
    const layer = (n as { layer?: number }).layer ?? n.depth ?? 0;
    if (layer > maxLayer) maxLayer = layer;
    return {
      index: i,
      id: n.id,
      name: n.input.name ?? n.id,
      category: n.input.category,
      color: n.input.color ?? seriesColor(ci),
      gold: !n.input.color && ci === 0,
      value: n.value ?? 0,
      x0: n.x0 ?? 0,
      y0: n.y0 ?? 0,
      x1: n.x1 ?? 0,
      y1: n.y1 ?? 0,
      depth: n.depth ?? 0,
      layer,
    };
  });

  const links: SankeyLayoutLink[] = graph.links.map((l, i) => {
    const s = l.source as (typeof graph.nodes)[number];
    const t = l.target as (typeof graph.nodes)[number];
    const si = s.index ?? 0;
    const ti = t.index ?? 0;
    const sn = nodes[si]!;
    const tn = nodes[ti]!;
    return {
      index: i,
      id: `${sn.id}->${tn.id}#${i}`,
      sourceIndex: si,
      targetIndex: ti,
      sourceName: sn.name,
      targetName: tn.name,
      sourceColor: sn.color,
      targetColor: tn.color,
      value: l.value,
      note: l.note,
      x0: sn.x1,
      y0: l.y0 ?? (sn.y0 + sn.y1) / 2,
      x1: tn.x0,
      y1: l.y1 ?? (tn.y0 + tn.y1) / 2,
      width: Math.max(1, l.width ?? 1),
    };
  });

  const total = nodes.filter((n) => n.layer === 0).reduce((a, b) => a + b.value, 0);

  return { nodes, links, total, maxLayer };
}

/** Smooth horizontal cubic Bezier centre line for a Sankey link (compatible with tweening). */
export function sankeyLinkPath(x0: number, y0: number, x1: number, y1: number): string {
  const xm = (x0 + x1) / 2;
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}C${xm.toFixed(1)} ${y0.toFixed(1)} ${xm.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

/** Evaluates y on a horizontal Sankey cubic Bezier at x in `[x0, x1]`. */
export function sankeyCurveY(x0: number, y0: number, x1: number, y1: number, x: number): number {
  const dx = x1 - x0;
  if (dx <= 0) return (y0 + y1) / 2;
  const u = Math.max(0, Math.min(1, (x - x0) / dx));
  // For symmetric horizontal handles (xm, y0) & (xm, y1), x(t) = x0 + dx * (3t² - 2t³) is close;
  // solve exact t via 3 Newton steps from u so hit testing matches the drawn ribbon closely.
  let t = u;
  for (let k = 0; k < 3; k++) {
    const omt = 1 - t;
    const bx = 3 * omt * omt * t * 0.5 + 3 * omt * t * t * 0.5 + t * t * t;
    const dbx = 1.5 * omt * omt + 3 * omt * t * 0 + 1.5 * t * t; // simplified: 1.5*(1 - 2t + 2t^2) + ...
    const d = 1.5 * (1 - 2 * t + 2 * t * t);
    t = Math.max(0, Math.min(1, t - (bx - u) / Math.max(0.05, d || dbx)));
  }
  const s = t * t * (3 - 2 * t);
  return y0 + (y1 - y0) * s;
}

export interface SankeyHit {
  kind: 'node' | 'link';
  index: number;
}

/** Hit tests nodes first (with 4px padding), then links by distance to the curve centre line. */
export function sankeyHit(
  x: number,
  y: number,
  nodes: readonly SankeyLayoutNode[],
  links: readonly SankeyLayoutLink[],
): SankeyHit | null {
  const pad = 4;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]!;
    if (x >= n.x0 - pad && x <= n.x1 + pad && y >= n.y0 - pad && y <= n.y1 + pad) {
      return { kind: 'node', index: i };
    }
  }
  let best = -1;
  let bestDist = Infinity;
  for (let i = 0; i < links.length; i++) {
    const l = links[i]!;
    if (x < l.x0 - 2 || x > l.x1 + 2) continue;
    const cy = sankeyCurveY(l.x0, l.y0, l.x1, l.y1, x);
    const dist = Math.abs(y - cy);
    const half = Math.max(5, l.width / 2 + 2);
    if (dist <= half && dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return best >= 0 ? { kind: 'link', index: best } : null;
}

/**
 * Returns the highlighted node and link index sets for a hovered node or link.
 * Hovering a node traces its full upstream and downstream flow paths; hovering a link
 * highlights that link and its source/target nodes.
 */
export function sankeyConnected(
  links: readonly SankeyLayoutLink[],
  hit: SankeyHit,
): { nodes: Set<number>; links: Set<number> } {
  const nodeSet = new Set<number>();
  const linkSet = new Set<number>();
  if (hit.kind === 'link') {
    const l = links[hit.index];
    if (l) {
      linkSet.add(hit.index);
      nodeSet.add(l.sourceIndex);
      nodeSet.add(l.targetIndex);
    }
    return { nodes: nodeSet, links: linkSet };
  }

  // BFS upstream and downstream from the hovered node
  nodeSet.add(hit.index);
  const up = [hit.index];
  const seenUp = new Set(up);
  while (up.length) {
    const cur = up.pop()!;
    for (let i = 0; i < links.length; i++) {
      const l = links[i]!;
      if (l.targetIndex === cur) {
        linkSet.add(i);
        nodeSet.add(l.sourceIndex);
        if (!seenUp.has(l.sourceIndex)) {
          seenUp.add(l.sourceIndex);
          up.push(l.sourceIndex);
        }
      }
    }
  }
  const down = [hit.index];
  const seenDown = new Set(down);
  while (down.length) {
    const cur = down.pop()!;
    for (let i = 0; i < links.length; i++) {
      const l = links[i]!;
      if (l.sourceIndex === cur) {
        linkSet.add(i);
        nodeSet.add(l.targetIndex);
        if (!seenDown.has(l.targetIndex)) {
          seenDown.add(l.targetIndex);
          down.push(l.targetIndex);
        }
      }
    }
  }
  return { nodes: nodeSet, links: linkSet };
}
