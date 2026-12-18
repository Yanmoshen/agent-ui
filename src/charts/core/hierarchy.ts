/*
 * Hierarchy data shaping for TreemapChart and SunburstChart (d3-hierarchy): stable path IDs,
 * branch-inherited palette colours, drill-down focus resolution, breadcrumb generation,
 * squarify treemap layout and radial partition sunburst layout.
 */
import {
  hierarchy,
  partition,
  treemap,
  treemapBinary,
  treemapDice,
  treemapSlice,
  treemapSquarify,
  type HierarchyNode,
  type HierarchyRectangularNode,
} from 'd3-hierarchy';
import { TAU } from './polar';
import { seriesColor } from './theme';

export interface HierarchyDatum {
  id?: string;
  name: string;
  value?: number;
  color?: string;
  note?: string;
  children?: readonly HierarchyDatum[];
}

export interface TaggedDatum extends HierarchyDatum {
  /** Stable path segments from root (root is `[]`, first child is `['手机']`). */
  _path: string[];
  _id: string;
  _branch: number;
  _color: string;
  _gold: boolean;
  _children?: TaggedDatum[];
}

export interface BreadcrumbItem {
  id: string;
  path: readonly string[];
  name: string;
  value: number;
}

export type TreemapTile = 'squarify' | 'binary' | 'slice' | 'dice';

export interface TreemapBox {
  id: string;
  path: readonly string[];
  name: string;
  parentName: string;
  value: number;
  share: number;
  rootShare: number;
  depth: number;
  isGroup: boolean;
  hasChildren: boolean;
  color: string;
  gold: boolean;
  note?: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface TreemapLayout {
  rootTotal: number;
  focusTotal: number;
  focusPath: readonly string[];
  breadcrumb: BreadcrumbItem[];
  groups: TreemapBox[];
  leaves: TreemapBox[];
  /** All interactive items (leaves first, plus clickable group headers). */
  items: TreemapBox[];
}

export interface SunburstArc {
  id: string;
  path: readonly string[];
  name: string;
  parentName: string;
  value: number;
  share: number;
  rootShare: number;
  /** Depth relative to the current focused root (1 = innermost visible ring). */
  ring: number;
  hasChildren: boolean;
  color: string;
  gold: boolean;
  note?: string;
  a0: number;
  a1: number;
  r0: number;
  r1: number;
}

export interface SunburstLayout {
  rootTotal: number;
  focusName: string;
  focusTotal: number;
  focusShare: number;
  focusPath: readonly string[];
  breadcrumb: BreadcrumbItem[];
  arcs: SunburstArc[];
  rings: number;
}

/** Tags every node with a unique path ID and top-level branch colour. */
export function buildHierarchy(data: HierarchyDatum): HierarchyNode<TaggedDatum> {
  const tag = (
    node: HierarchyDatum,
    parentPath: string[],
    depth: number,
    branch: number,
    inheritedColor?: string,
    siblingIndex = 0,
  ): TaggedDatum => {
    const key = node.id ?? `${node.name}${siblingIndex > 0 ? `#${siblingIndex}` : ''}`;
    const path = depth === 0 ? [] : [...parentPath, key];
    const id = depth === 0 ? '__root' : path.join('/');
    const b = depth === 1 ? branch : depth === 0 ? -1 : branch;
    const color = node.color ?? inheritedColor ?? (b >= 0 ? seriesColor(b) : 'var(--aui-chart-1)');
    const gold = !node.color && !inheritedColor && b === 0;
    // Deduplicate sibling names cleanly
    const nameCounts = new Map<string, number>();
    const children = node.children?.map((ch, i) => {
      const base = ch.id ?? ch.name;
      const seen = nameCounts.get(base) ?? 0;
      nameCounts.set(base, seen + 1);
      return tag(ch, path, depth + 1, depth === 0 ? i : b, depth === 0 ? undefined : color, seen);
    });
    return {
      ...node,
      _path: path,
      _id: id,
      _branch: b,
      _color: color,
      _gold: gold,
      _children: children,
    };
  };

  const tagged = tag(data, [], 0, 0);
  return hierarchy<TaggedDatum>(tagged, (d) => d._children)
    .sum((d) => (d._children?.length ? 0 : Math.max(0, Number(d.value) || 0)))
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
}

/** Resolves a drill-down path against the hierarchy, falling back to the deepest valid ancestor. */
export function resolveFocus(
  root: HierarchyNode<TaggedDatum>,
  focusPath: readonly string[],
): HierarchyNode<TaggedDatum> {
  let cur = root;
  for (const seg of focusPath) {
    const next = cur.children?.find((c) => c.data._path[c.data._path.length - 1] === seg);
    if (!next || !next.children?.length) break;
    cur = next;
  }
  return cur;
}

/** Builds the breadcrumb trail from root down to `focus`. */
export function breadcrumbFor(focus: HierarchyNode<TaggedDatum>): BreadcrumbItem[] {
  return focus
    .ancestors()
    .reverse()
    .map((n) => ({
      id: n.data._id,
      path: n.data._path,
      name: n.data.name,
      value: n.value ?? 0,
    }));
}

const tileOf = (tile: TreemapTile, ratio: number) =>
  tile === 'binary'
    ? treemapBinary
    : tile === 'slice'
      ? treemapSlice
      : tile === 'dice'
        ? treemapDice
        : treemapSquarify.ratio(ratio);

/** Computes a squarified (or other tiled) treemap rooted at `focusPath`. */
export function layoutTreemap(
  data: HierarchyDatum,
  focusPath: readonly string[],
  width: number,
  height: number,
  opts: {
    tile?: TreemapTile;
    ratio?: number;
    paddingOuter?: number;
    paddingInner?: number;
    paddingTop?: number;
  } = {},
): TreemapLayout | null {
  const {
    tile = 'squarify',
    ratio = 1.618,
    paddingOuter = 4,
    paddingInner = 3,
    paddingTop = 22,
  } = opts;
  if (width <= 8 || height <= 8) return null;

  const fullRoot = buildHierarchy(data);
  const rootTotal = fullRoot.value ?? 0;
  if (!(rootTotal > 0)) return null;

  const focusNode = resolveFocus(fullRoot, focusPath);
  const focusTotal = focusNode.value ?? 0;
  if (!(focusTotal > 0)) return null;

  const breadcrumb = breadcrumbFor(focusNode);

  // Build a fresh subtree copy rooted at focusNode so d3 treemap lays out [0..width] × [0..height]
  const sub = hierarchy<TaggedDatum>(focusNode.data, (d) => d._children)
    .sum((d) => (d._children?.length ? 0 : Math.max(0, Number(d.value) || 0)))
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

  const layout = treemap<TaggedDatum>()
    .size([width, height])
    .tile(tileOf(tile, ratio))
    .paddingOuter(paddingOuter)
    .paddingInner(paddingInner)
    .paddingTop((n) => (n.depth === 0 ? 0 : n.children?.length ? paddingTop : 0))
    .round(true)(sub);

  const groups: TreemapBox[] = [];
  const leaves: TreemapBox[] = [];

  const toBox = (n: HierarchyRectangularNode<TaggedDatum>, isGroup: boolean): TreemapBox => {
    const val = n.value ?? 0;
    return {
      id: n.data._id,
      path: n.data._path,
      name: n.data.name,
      parentName: n.parent?.data.name ?? focusNode.data.name,
      value: val,
      share: focusTotal > 0 ? val / focusTotal : 0,
      rootShare: rootTotal > 0 ? val / rootTotal : 0,
      depth: n.depth,
      isGroup,
      hasChildren: !!n.data._children?.length,
      color: n.data._color,
      gold: n.data._gold,
      note: n.data.note,
      x0: n.x0,
      y0: n.y0,
      x1: n.x1,
      y1: n.y1,
    };
  };

  for (const n of layout.descendants()) {
    if (n.depth === 0) continue;
    if ((n.value ?? 0) <= 0) continue;
    if (n.children?.length) {
      groups.push(toBox(n, true));
    } else {
      leaves.push(toBox(n, false));
    }
  }

  // Leaves are the primary interactive cells; group headers are also hoverable/clickable
  const items = [...leaves, ...groups];
  return {
    rootTotal,
    focusTotal,
    focusPath: focusNode.data._path,
    breadcrumb,
    groups,
    leaves,
    items,
  };
}

/** Computes a radial partition (sunburst) layout rooted at `focusPath`. */
export function layoutSunburst(
  data: HierarchyDatum,
  focusPath: readonly string[],
  innerRadius: number,
  outerRadius: number,
  opts: { maxDepth?: number; ringGap?: number } = {},
): SunburstLayout | null {
  const { maxDepth = 3, ringGap = 2 } = opts;
  if (!(outerRadius > innerRadius + 4)) return null;

  const fullRoot = buildHierarchy(data);
  const rootTotal = fullRoot.value ?? 0;
  if (!(rootTotal > 0)) return null;

  const focusNode = resolveFocus(fullRoot, focusPath);
  const focusTotal = focusNode.value ?? 0;
  if (!(focusTotal > 0)) return null;

  const breadcrumb = breadcrumbFor(focusNode);
  const sub = hierarchy<TaggedDatum>(focusNode.data, (d) => d._children)
    .sum((d) => (d._children?.length ? 0 : Math.max(0, Number(d.value) || 0)))
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

  const parted = partition<TaggedDatum>().size([TAU, 1])(sub);
  const actualDepth = Math.min(maxDepth, Math.max(1, sub.height));
  const bandSpan =
    (outerRadius - innerRadius - ringGap * Math.max(0, actualDepth - 1)) / actualDepth;

  const arcs: SunburstArc[] = [];
  for (const n of parted.descendants()) {
    if (n.depth === 0 || n.depth > actualDepth) continue;
    const val = n.value ?? 0;
    if (!(val > 0) || !(n.x1 - n.x0 > 1e-4)) continue;
    const ring = n.depth;
    const r0 = innerRadius + (ring - 1) * (bandSpan + ringGap);
    const r1 = r0 + bandSpan;
    // Soften colour subtly by ring depth so nested rings distinguish cleanly
    const baseColor = n.data._color;
    const color =
      ring === 1
        ? baseColor
        : ring === 2
          ? `color-mix(in oklab, ${baseColor} 78%, var(--aui-chart-ring))`
          : `color-mix(in oklab, ${baseColor} 60%, var(--aui-chart-ring))`;
    arcs.push({
      id: n.data._id,
      path: n.data._path,
      name: n.data.name,
      parentName: n.parent?.data.name ?? focusNode.data.name,
      value: val,
      share: focusTotal > 0 ? val / focusTotal : 0,
      rootShare: rootTotal > 0 ? val / rootTotal : 0,
      ring,
      hasChildren: !!n.data._children?.length,
      color,
      gold: n.data._gold && ring === 1,
      note: n.data.note,
      a0: n.x0,
      a1: n.x1,
      r0,
      r1,
    });
  }

  return {
    rootTotal,
    focusName: focusNode.data.name,
    focusTotal,
    focusShare: rootTotal > 0 ? focusTotal / rootTotal : 0,
    focusPath: focusNode.data._path,
    breadcrumb,
    arcs,
    rings: actualDepth,
  };
}
