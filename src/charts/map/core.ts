/*
 * Core geography, normalization, region matching, projection, 2D hit-testing, zoom/pan clamping,
 * and curved arc geometry for MapChart. All functions are pure and tree-shakeable inside the
 * `agent-ui/charts/map` sub-entry.
 */
import {
  geoConicEqualArea,
  geoEqualEarth,
  geoMercator,
  geoNaturalEarth1,
  geoPath,
  type GeoProjection,
} from 'd3-geo';
import type { Feature, FeatureCollection, Geometry, Position } from 'geojson';
import { feature as topoFeature } from 'topojson-client';
import { toNumber } from '../core/data';
import type {
  MapDataset,
  MapDatum,
  MapInput,
  MapProjectionName,
  NormalizedRegion,
  TopoJsonTopology,
} from './types';

/* ---------- TopoJSON / GeoJSON normalization ---------- */

const topoCache = new WeakMap<TopoJsonTopology, Map<string, FeatureCollection>>();

function isTopology(x: unknown): x is TopoJsonTopology {
  return (
    !!x && typeof x === 'object' && (x as { type?: unknown }).type === 'Topology' && 'objects' in x
  );
}

function isFeatureCollection(x: unknown): x is FeatureCollection {
  return (
    !!x &&
    typeof x === 'object' &&
    (x as { type?: unknown }).type === 'FeatureCollection' &&
    Array.isArray((x as { features?: unknown }).features)
  );
}

function isMapDataset(x: unknown): x is MapDataset {
  return (
    !!x &&
    typeof x === 'object' &&
    typeof (x as { id?: unknown }).id === 'string' &&
    ('topology' in x || 'geojson' in x)
  );
}

function decodeTopology(topo: TopoJsonTopology, objectName?: string): FeatureCollection {
  const keys = Object.keys(topo.objects);
  const key =
    objectName && topo.objects[objectName]
      ? objectName
      : (keys.find((k) => topo.objects[k]?.type === 'GeometryCollection') ?? keys[0]);
  if (!key) return { type: 'FeatureCollection', features: [] };

  let map = topoCache.get(topo);
  if (!map) {
    map = new Map();
    topoCache.set(topo, map);
  }
  const cached = map.get(key);
  if (cached) return cached;

  const obj = topo.objects[key]!;
  const decoded = topoFeature(
    topo as unknown as Parameters<typeof topoFeature>[0],
    obj as unknown as Parameters<typeof topoFeature>[1],
  ) as unknown as Feature | FeatureCollection;
  const fc: FeatureCollection =
    decoded.type === 'FeatureCollection'
      ? decoded
      : { type: 'FeatureCollection', features: [decoded] };
  map.set(key, fc);
  return fc;
}

const CN_SUFFIX_RE = /(?:维吾尔自治区|壮族自治区|回族自治区|自治区|特别行政区|省|市)$/;

/** Strips standard Chinese provincial administrative suffixes for forgiving matching. */
export function stripChineseSuffix(name: string): string {
  const s = name.trim();
  const stripped = s.replace(CN_SUFFIX_RE, '');
  return stripped || s;
}

export interface NormalizedMap {
  id: string;
  name: string;
  regions: NormalizedRegion[];
  dataset: MapDataset | null;
}

/**
 * Normalizes any supported map input (`MapDataset`, GeoJSON `FeatureCollection`, or TopoJSON
 * `Topology`) into a clean list of regions with Chinese/English display names and canonical IDs.
 */
export function normalizeMap(
  input: MapInput,
  options?: { exclude?: readonly string[]; objectName?: string },
): NormalizedMap {
  let dataset: MapDataset | null = null;
  let fc: FeatureCollection;

  if (isMapDataset(input)) {
    dataset = input;
    if (input.topology)
      fc = decodeTopology(input.topology, options?.objectName ?? input.objectName);
    else if (input.geojson) fc = input.geojson;
    else fc = { type: 'FeatureCollection', features: [] };
  } else if (isTopology(input)) {
    fc = decodeTopology(input, options?.objectName);
  } else if (isFeatureCollection(input)) {
    fc = input;
  } else {
    fc = { type: 'FeatureCollection', features: [] };
  }

  const excludeList = options?.exclude ?? dataset?.defaultExclude ?? [];
  const excluded = new Set(excludeList.map((s) => String(s).trim().toLowerCase()));
  const namesZh = dataset?.namesZh;
  const shortNames = dataset?.shortNames;

  const regions: NormalizedRegion[] = [];
  for (let i = 0; i < fc.features.length; i++) {
    const f = fc.features[i];
    if (!f || !f.geometry) continue;
    const props = (f.properties ?? {}) as Record<string, unknown>;
    const rawAdcode = props.adcode ?? props['区划码'];
    const adcode =
      rawAdcode != null && String(rawAdcode).trim() ? String(rawAdcode).trim() : undefined;
    const rawName =
      typeof props['地名'] === 'string' && props['地名']
        ? props['地名']
        : typeof props.name === 'string' && props.name
          ? props.name
          : typeof props.NAME === 'string' && props.NAME
            ? props.NAME
            : '';
    const rawId =
      f.id != null && String(f.id).trim() ? String(f.id).trim() : (adcode ?? rawName ?? String(i));
    const id = rawId || String(i);

    if (excluded.has(id.toLowerCase()) || (rawName && excluded.has(rawName.toLowerCase())))
      continue;

    const enName =
      typeof props.en === 'string' && props.en
        ? props.en
        : rawName && /^[\x20-\x7e]+$/.test(rawName)
          ? rawName
          : undefined;
    const zhName = namesZh?.[id] ?? (rawName ? namesZh?.[rawName] : undefined);
    const displayName = zhName || rawName || id;
    const shortName =
      shortNames?.[id] ?? (zhName ? stripChineseSuffix(zhName) : stripChineseSuffix(displayName));

    regions.push({
      index: regions.length,
      id,
      name: displayName,
      shortName,
      enName,
      adcode,
      feature: f as Feature<Geometry>,
    });
  }

  return {
    id: dataset?.id ?? 'custom',
    name: dataset?.name ?? '地图',
    regions,
    dataset,
  };
}

/* ---------- region matching & data binding ---------- */

export interface RegionIndex {
  byKey: Map<string, NormalizedRegion>;
  aliases: Readonly<Record<string, string>>;
}

function normKey(s: string): string {
  return s.trim().toLowerCase();
}

/** Builds a fast lookup index supporting adcode, ISO code, full/short Chinese name, and English name. */
export function buildRegionIndex(
  regions: readonly NormalizedRegion[],
  dataset?: MapDataset | null,
): RegionIndex {
  const byKey = new Map<string, NormalizedRegion>();
  const aliases = dataset?.aliases ?? {};
  const set = (k: string | undefined, r: NormalizedRegion) => {
    if (!k) return;
    const nk = normKey(k);
    if (nk && !byKey.has(nk)) byKey.set(nk, r);
  };

  for (const r of regions) {
    set(r.id, r);
    // Also index unpadded numeric ID (e.g. '036' -> '36')
    if (/^\d+$/.test(r.id)) set(String(Number(r.id)), r);
    set(r.adcode, r);
    set(r.name, r);
    set(r.shortName, r);
    set(stripChineseSuffix(r.name), r);
    set(r.enName, r);
    const props = (r.feature.properties ?? {}) as Record<string, unknown>;
    if (typeof props.name === 'string') set(props.name, r);
    if (typeof props.iso_a2 === 'string') set(props.iso_a2, r);
    if (typeof props.iso_a3 === 'string') set(props.iso_a3, r);
  }
  for (const [alias, canonical] of Object.entries(aliases)) {
    const target = byKey.get(normKey(canonical));
    if (target) set(alias, target);
  }
  return { byKey, aliases };
}

/** Finds a region by adcode, ISO code, Chinese name (with or without suffix), or English name. */
export function matchRegion(
  index: RegionIndex,
  rawKey: string | number | null | undefined,
): NormalizedRegion | undefined {
  if (rawKey == null) return undefined;
  const s = String(rawKey).trim();
  if (!s) return undefined;
  const nk = s.toLowerCase();
  const direct = index.byKey.get(nk);
  if (direct) return direct;
  const alias = index.aliases[nk];
  if (alias) {
    const viaAlias = index.byKey.get(normKey(alias));
    if (viaAlias) return viaAlias;
  }
  const stripped = stripChineseSuffix(s).toLowerCase();
  if (stripped !== nk) {
    const viaStripped = index.byKey.get(stripped);
    if (viaStripped) return viaStripped;
  }
  return undefined;
}

export interface BoundRegionData {
  values: number[];
  datums: (MapDatum | undefined)[];
  matchedCount: number;
}

const DEFAULT_KEY_FIELDS = ['id', 'adcode', 'code', 'name', 'region'] as const;

/** Binds user rows to normalized regions by matching region identifiers. */
export function bindRegionData(
  regions: readonly NormalizedRegion[],
  data: readonly MapDatum[] | undefined,
  index: RegionIndex,
  regionKey?: string,
  valueKey = 'value',
): BoundRegionData {
  const values = new Array<number>(regions.length).fill(NaN);
  const datums = new Array<MapDatum | undefined>(regions.length).fill(undefined);
  if (!data?.length) return { values, datums, matchedCount: 0 };

  let matchedCount = 0;
  for (const row of data) {
    let region: NormalizedRegion | undefined;
    if (regionKey) {
      const k = row[regionKey];
      region = matchRegion(index, typeof k === 'string' || typeof k === 'number' ? k : undefined);
    } else {
      for (const field of DEFAULT_KEY_FIELDS) {
        const k = row[field];
        if (typeof k === 'string' || typeof k === 'number') {
          region = matchRegion(index, k);
          if (region) break;
        }
      }
    }
    if (!region) continue;
    const v = toNumber(row[valueKey]);
    if (datums[region.index] === undefined) matchedCount++;
    values[region.index] = v;
    datums[region.index] = row;
  }
  return { values, datums, matchedCount };
}

/* ---------- projection & 2D geometry ---------- */

/** Builds a fitted `d3-geo` projection for the viewport. */
export function createProjection(
  preset: MapProjectionName | GeoProjection,
  width: number,
  height: number,
  regions: readonly NormalizedRegion[],
  options?: {
    dataset?: MapDataset | null;
    padding?: number;
  },
): GeoProjection {
  if (typeof preset === 'function') return preset;

  const pad = Math.max(0, options?.padding ?? 14);
  const resolved: Exclude<MapProjectionName, 'auto'> =
    preset === 'auto'
      ? options?.dataset?.projection && options.dataset.projection !== 'auto'
        ? options.dataset.projection
        : 'naturalEarth1'
      : preset;

  let proj: GeoProjection;
  switch (resolved) {
    case 'conicChina':
      proj = geoConicEqualArea().parallels([25, 47]).rotate([-105, 0]);
      break;
    case 'mercator':
      proj = geoMercator();
      break;
    case 'equalEarth':
      proj = geoEqualEarth();
      break;
    case 'naturalEarth1':
    default:
      proj = geoNaturalEarth1();
      break;
  }

  const extent: [[number, number], [number, number]] = [
    [pad, pad],
    [Math.max(pad + 10, width - pad), Math.max(pad + 10, height - pad)],
  ];

  const fb = options?.dataset?.fitBounds;
  if (fb) {
    const [[x0, y0], [x1, y1]] = fb;
    // Sample perimeter points along the bounding box so conic projections fit tightly
    const ring: Position[] = [];
    const steps = 12;
    for (let i = 0; i <= steps; i++) ring.push([x0 + ((x1 - x0) * i) / steps, y0]);
    for (let i = 1; i <= steps; i++) ring.push([x1, y0 + ((y1 - y0) * i) / steps]);
    for (let i = 1; i <= steps; i++) ring.push([x1 - ((x1 - x0) * i) / steps, y1]);
    for (let i = 1; i <= steps; i++) ring.push([x0, y1 - ((y1 - y0) * i) / steps]);
    proj.fitExtent(extent, {
      type: 'Feature',
      properties: {},
      geometry: { type: 'MultiPoint', coordinates: ring },
    });
  } else if (regions.length > 0) {
    proj.fitExtent(extent, {
      type: 'FeatureCollection',
      features: regions.map((r) => r.feature),
    });
  }

  return proj;
}

export interface ProjectedRegion {
  index: number;
  id: string;
  name: string;
  shortName: string;
  d: string;
  centroid: readonly [number, number];
  bounds: readonly [number, number, number, number];
  area: number;
  /** Projected 2D polygon rings `[ring0, ring1, ...]` where each ring is flat `[x0, y0, x1, y1, ...]`. */
  rings: readonly Float64Array[];
}

function polygonArea2D(ring: Float64Array): number {
  let a = 0;
  const n = ring.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    a += ring[i]! * ring[j + 1]! - ring[j]! * ring[i + 1]!;
  }
  return Math.abs(a) / 2;
}

function polygonCentroid2D(ring: Float64Array): [number, number] {
  let cx = 0;
  let cy = 0;
  let a = 0;
  const n = ring.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    const x0 = ring[i]!;
    const y0 = ring[i + 1]!;
    const x1 = ring[j]!;
    const y1 = ring[j + 1]!;
    const cross = x0 * y1 - x1 * y0;
    a += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  if (Math.abs(a) < 1e-6) {
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < n; i += 2) {
      sx += ring[i]!;
      sy += ring[i + 1]!;
    }
    const pts = Math.max(1, n / 2);
    return [sx / pts, sy / pts];
  }
  return [cx / (3 * a), cy / (3 * a)];
}

/** Projects all regions to SVG path strings, bounds, centroids, and 2D rings for fast hit-testing. */
export function projectRegions(
  regions: readonly NormalizedRegion[],
  projection: GeoProjection,
): ProjectedRegion[] {
  const pathGen = geoPath(projection).digits(1);
  const out: ProjectedRegion[] = [];

  for (const r of regions) {
    const d = pathGen(r.feature) ?? '';
    const rings: Float64Array[] = [];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let totalArea = 0;
    let largestArea = -1;
    let bestRing: Float64Array | null = null;

    const addPolyRings = (polyCoords: Position[][]) => {
      for (let ri = 0; ri < polyCoords.length; ri++) {
        const raw = polyCoords[ri]!;
        const pts: number[] = [];
        for (let i = 0; i < raw.length; i++) {
          const p = projection([raw[i]![0]!, raw[i]![1]!]);
          if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
          pts.push(p[0], p[1]);
          if (p[0] < minX) minX = p[0];
          if (p[0] > maxX) maxX = p[0];
          if (p[1] < minY) minY = p[1];
          if (p[1] > maxY) maxY = p[1];
        }
        if (pts.length < 6) continue;
        const arr = Float64Array.from(pts);
        rings.push(arr);
        if (ri === 0) {
          const area = polygonArea2D(arr);
          totalArea += area;
          if (area > largestArea) {
            largestArea = area;
            bestRing = arr;
          }
        }
      }
    };

    const g = r.feature.geometry;
    if (g.type === 'Polygon') addPolyRings(g.coordinates);
    else if (g.type === 'MultiPolygon') {
      for (const poly of g.coordinates) addPolyRings(poly);
    }

    const centroid: [number, number] = bestRing
      ? polygonCentroid2D(bestRing)
      : (() => {
          const c = pathGen.centroid(r.feature);
          return Number.isFinite(c[0]) && Number.isFinite(c[1]) ? [c[0], c[1]] : [0, 0];
        })();

    out.push({
      index: r.index,
      id: r.id,
      name: r.name,
      shortName: r.shortName,
      d,
      centroid,
      bounds: Number.isFinite(minX) ? [minX, minY, maxX, maxY] : [0, 0, 0, 0],
      area: totalArea,
      rings,
    });
  }

  return out;
}

/* ---------- 2D point-in-polygon hit testing ---------- */

function pointInRing(x: number, y: number, ring: Float64Array): boolean {
  let inside = false;
  const n = ring.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
    const xi = ring[i]!;
    const yi = ring[i + 1]!;
    const xj = ring[j]!;
    const yj = ring[j + 1]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Finds the projected region containing `(mx, my)` in map-space.
 * When multiple regions overlap (e.g. enclaves like Beijing inside Hebei or Lesotho inside South
 * Africa), returns the region with the smallest area so enclaves remain clickable.
 */
export function hitRegion2D(projected: readonly ProjectedRegion[], mx: number, my: number): number {
  let best = -1;
  let bestArea = Infinity;
  for (let i = 0; i < projected.length; i++) {
    const r = projected[i]!;
    const [x0, y0, x1, y1] = r.bounds;
    if (mx < x0 || mx > x1 || my < y0 || my > y1) continue;
    let inside = false;
    for (let k = 0; k < r.rings.length; k++) {
      if (pointInRing(mx, my, r.rings[k]!)) inside = !inside;
    }
    if (inside && r.area < bestArea) {
      bestArea = r.area;
      best = i;
    }
  }
  return best;
}

/* ---------- zoom & pan transform clamping ---------- */

export interface MapTransform {
  tx: number;
  ty: number;
  scale: number;
}

/** Clamps zoom scale and pan offsets so the map always remains anchored inside the viewport. */
export function clampMapTransform(
  tx: number,
  ty: number,
  scale: number,
  width: number,
  height: number,
  minZoom = 1,
  maxZoom = 6,
): MapTransform {
  const lo = Math.max(0.5, minZoom);
  const hi = Math.max(lo, maxZoom);
  const k = Math.max(lo, Math.min(hi, scale));
  if (Math.abs(k - 1) < 1e-4 && lo >= 1) {
    return { tx: 0, ty: 0, scale: 1 };
  }
  // Allow modest overscroll margin proportional to viewport so edge regions can be centred
  const marginX = width * 0.25;
  const marginY = height * 0.25;
  const minTx = Math.min(0, width - width * k) - marginX;
  const maxTx = Math.max(0, width - width * k) + marginX;
  const minTy = Math.min(0, height - height * k) - marginY;
  const maxTy = Math.max(0, height - height * k) + marginY;
  return {
    tx: Math.max(minTx, Math.min(maxTx, tx)),
    ty: Math.max(minTy, Math.min(maxTy, ty)),
    scale: k,
  };
}

/** Zooms around screen point `(cx, cy)` by `factor`, preserving the map point under the cursor. */
export function zoomMapAt(
  current: MapTransform,
  factor: number,
  cx: number,
  cy: number,
  width: number,
  height: number,
  minZoom = 1,
  maxZoom = 6,
): MapTransform {
  const lo = Math.max(0.5, minZoom);
  const hi = Math.max(lo, maxZoom);
  const nextScale = Math.max(lo, Math.min(hi, current.scale * factor));
  if (nextScale === current.scale) return current;
  const ratio = nextScale / current.scale;
  const tx = cx - (cx - current.tx) * ratio;
  const ty = cy - (cy - current.ty) * ratio;
  return clampMapTransform(tx, ty, nextScale, width, height, lo, hi);
}

/* ---------- curved route / arc path geometry ---------- */

export interface RouteArc {
  d: string;
  cx: number;
  cy: number;
  length: number;
}

/**
 * Builds a graceful quadratic Bézier arc between two projected coordinates.
 * Positive curvature arches gently toward the top of the screen for horizontal links.
 */
export function routeArcPath(
  from: readonly [number, number],
  to: readonly [number, number],
  curvature = 0.22,
): RouteArc {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-3) {
    return { d: `M${x1.toFixed(1)} ${y1.toFixed(1)}`, cx: x1, cy: y1, length: 0 };
  }
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  // Perpendicular unit vector pointing upward (negative y) whenever possible
  let nx = -dy / dist;
  let ny = dx / dist;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const offset = dist * curvature;
  const cx = mx + nx * offset;
  const cy = my + ny * offset;
  // Approximate quadratic arc length
  const chord = dist;
  const poly = Math.hypot(cx - x1, cy - y1) + Math.hypot(x2 - cx, y2 - cy);
  const length = (chord + poly) / 2;
  return {
    d: `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    cx,
    cy,
    length,
  };
}
