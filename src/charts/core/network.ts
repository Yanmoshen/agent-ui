/*
 * NetworkGraph data normalization and force-directed simulation (d3-force).
 * Runs headless (`.stop()` called immediately) so the chart drives ticks in short slices
 * via `runChunked`, stops when cooled and pauses off screen.
 */
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import { seriesColor } from './theme';

export interface NetworkNodeInput {
  id: string;
  name?: string;
  group?: string;
  weight?: number;
  color?: string;
  note?: string;
}

export interface NetworkLinkInput {
  source: string;
  target: string;
  weight?: number;
  label?: string;
}

export interface NetworkData {
  nodes: readonly NetworkNodeInput[];
  links: readonly NetworkLinkInput[];
}

export interface SimNode extends SimulationNodeDatum {
  index: number;
  id: string;
  name: string;
  group: string;
  groupIndex: number;
  weight: number;
  radius: number;
  color: string;
  gold: boolean;
  note?: string;
  degree: number;
  x: number;
  y: number;
}

export interface SimLink extends SimulationLinkDatum<SimNode> {
  index: number;
  source: SimNode;
  target: SimNode;
  sourceIndex: number;
  targetIndex: number;
  weight: number;
  strokeWidth: number;
  label?: string;
}

export interface NetworkModel {
  nodes: SimNode[];
  links: SimLink[];
  groups: { name: string; color: string; count: number }[];
  /** Neighbour node indices per node index. */
  neighbors: Set<number>[];
  /** Incident link indices per node index. */
  incident: number[][];
}

export interface NetworkOptions {
  nodeRadius?: readonly [number, number];
  linkWidth?: readonly [number, number];
  linkDistance?: number;
  chargeStrength?: number;
  collisionPadding?: number;
  foil?: boolean;
}

/** Deterministic phyllotaxis initial placement so graphs settle cleanly and reproducibly. */
export function prepareNetwork(
  data: NetworkData,
  width: number,
  height: number,
  opts: NetworkOptions = {},
  prevPositions?: ReadonlyMap<string, readonly [number, number]>,
): NetworkModel | null {
  const { nodeRadius = [5.5, 16], linkWidth = [1, 3.2], foil = true } = opts;

  if (!data.nodes.length) return null;

  // Deduplicate nodes
  const idToIdx = new Map<string, number>();
  const rawNodes: NetworkNodeInput[] = [];
  for (const n of data.nodes) {
    if (!n.id || idToIdx.has(n.id)) continue;
    idToIdx.set(n.id, rawNodes.length);
    rawNodes.push(n);
  }
  if (!rawNodes.length) return null;

  // Count degrees and validate links
  const degrees = new Int32Array(rawNodes.length);
  const validLinks: { s: number; t: number; weight: number; label?: string }[] = [];
  for (const l of data.links) {
    const s = idToIdx.get(l.source);
    const t = idToIdx.get(l.target);
    if (s === undefined || t === undefined || s === t) continue;
    degrees[s]!++;
    degrees[t]!++;
    validLinks.push({
      s,
      t,
      weight: Number.isFinite(l.weight) && l.weight! > 0 ? l.weight! : 1,
      label: l.label,
    });
  }

  // Group palette assignment
  const groupMap = new Map<string, { index: number; color: string; count: number }>();
  const groups: { name: string; color: string; count: number }[] = [];
  const getGroup = (g: string | undefined) => {
    const name = g || '默认';
    let entry = groupMap.get(name);
    if (!entry) {
      const idx = groups.length;
      const color = seriesColor(idx);
      entry = { index: idx, color, count: 0 };
      groupMap.set(name, entry);
      groups.push({ name, color, count: 0 });
    }
    entry.count++;
    groups[entry.index]!.count = entry.count;
    return entry;
  };

  // Weight range (default weight = degree + 1)
  const weights = rawNodes.map((n, i) =>
    Number.isFinite(n.weight) && n.weight! > 0 ? n.weight! : Math.max(1, degrees[i]! + 1),
  );
  let minW = Infinity;
  let maxW = -Infinity;
  for (const w of weights) {
    if (w < minW) minW = w;
    if (w > maxW) maxW = w;
  }
  const spanW = maxW - minW;
  const [rMin, rMax] = nodeRadius;
  const scaleFactor = rawNodes.length > 120 ? Math.max(0.55, Math.sqrt(100 / rawNodes.length)) : 1;

  const cx = width / 2;
  const cy = height / 2;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const spread = Math.min(width, height) * 0.34;

  const nodes: SimNode[] = rawNodes.map((n, i) => {
    const grp = getGroup(n.group);
    const w = weights[i]!;
    const u = spanW > 0 ? Math.sqrt((w - minW) / spanW) : 0.5;
    const radius = (rMin + u * (rMax - rMin)) * scaleFactor;
    const prev = prevPositions?.get(n.id);
    const angle = i * golden;
    const dist = spread * Math.sqrt((i + 0.5) / rawNodes.length);
    return {
      index: i,
      id: n.id,
      name: n.name ?? n.id,
      group: n.group || '默认',
      groupIndex: grp.index,
      weight: w,
      radius,
      color: n.color ?? grp.color,
      gold: foil && !n.color && grp.index === 0,
      note: n.note,
      degree: degrees[i]!,
      x: prev ? prev[0] : cx + Math.cos(angle) * dist,
      y: prev ? prev[1] : cy + Math.sin(angle) * dist,
    };
  });

  // Link stroke width range
  let minLw = Infinity;
  let maxLw = -Infinity;
  for (const l of validLinks) {
    if (l.weight < minLw) minLw = l.weight;
    if (l.weight > maxLw) maxLw = l.weight;
  }
  const spanLw = maxLw - minLw;
  const [lwMin, lwMax] = linkWidth;

  const neighbors: Set<number>[] = Array.from({ length: nodes.length }, () => new Set<number>());
  const incident: number[][] = Array.from({ length: nodes.length }, () => []);

  const links: SimLink[] = validLinks.map((l, i) => {
    neighbors[l.s]!.add(l.t);
    neighbors[l.t]!.add(l.s);
    incident[l.s]!.push(i);
    incident[l.t]!.push(i);
    const u = spanLw > 0 ? (l.weight - minLw) / spanLw : 0;
    return {
      index: i,
      source: nodes[l.s]!,
      target: nodes[l.t]!,
      sourceIndex: l.s,
      targetIndex: l.t,
      weight: l.weight,
      strokeWidth: lwMin + u * (lwMax - lwMin),
      label: l.label,
    };
  });

  return { nodes, links, groups, neighbors, incident };
}

/** Creates a stopped d3-force simulation ready for chunked stepping. */
export function createNetworkSim(
  model: NetworkModel,
  width: number,
  height: number,
  opts: NetworkOptions = {},
  prevPositions?: ReadonlyMap<string, readonly [number, number]>,
): Simulation<SimNode, SimLink> {
  if (prevPositions && prevPositions.size > 0) {
    for (const node of model.nodes) {
      const saved = prevPositions.get(node.id);
      if (saved) {
        node.x = saved[0];
        node.y = saved[1];
      }
    }
  }
  const n = model.nodes.length;
  const large = n > 120;
  const linkDist = opts.linkDistance ?? (large ? 32 : 58);
  const charge = opts.chargeStrength ?? (large ? -48 : -150);
  const pad = opts.collisionPadding ?? (large ? 1.5 : 3);

  const sim = forceSimulation<SimNode>(model.nodes)
    .force('link', forceLink<SimNode, SimLink>(model.links).distance(linkDist).iterations(1))
    .force(
      'charge',
      forceManyBody<SimNode>()
        .strength(charge)
        .theta(large ? 1.1 : 0.85)
        .distanceMax(large ? Math.min(width, height) * 0.55 : Infinity),
    )
    .force('center', forceCenter(width / 2, height / 2))
    .force('x', forceX(width / 2).strength(large ? 0.09 : 0.055))
    .force('y', forceY(height / 2).strength(large ? 0.09 : 0.055))
    .alphaDecay(large ? 0.045 : 0.028)
    .velocityDecay(0.42);
  if (!large) {
    sim.force('collide', forceCollide<SimNode>((d) => d.radius + pad).iterations(1));
  }

  // Never let d3-force own a background rAF loop
  sim.stop();
  return sim;
}

/** Hit tests a surface point `(sx, sy)` against nodes under view transform `(tx, ty, scale)`. */
export function hitNetworkNode(
  sx: number,
  sy: number,
  nodes: readonly SimNode[],
  tx: number,
  ty: number,
  scale: number,
  pad = 4,
): number {
  const wx = (sx - tx) / scale;
  const wy = (sy - ty) / scale;
  const worldPad = pad / scale;
  let best = -1;
  let bestD2 = Infinity;
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]!;
    const r = n.radius + worldPad;
    const dx = n.x - wx;
    const dy = n.y - wy;
    const d2 = dx * dx + dy * dy;
    if (d2 <= r * r && d2 < bestD2) {
      bestD2 = d2;
      best = i;
    }
  }
  return best;
}
