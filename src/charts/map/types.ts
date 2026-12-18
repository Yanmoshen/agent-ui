import type { Feature, FeatureCollection, Geometry } from 'geojson';

/** Minimal structural TopoJSON Topology shape (avoids requiring `@types/topojson-specification`). */
export interface TopoJsonTopology {
  type: 'Topology';
  objects: Record<string, { type: string; [key: string]: unknown }>;
  arcs: unknown[];
  transform?: { scale: [number, number]; translate: [number, number] };
  bbox?: number[];
}

export type MapProjectionName = 'auto' | 'conicChina' | 'naturalEarth1' | 'mercator' | 'equalEarth';

export interface MapInsetSpec {
  /** Inset caption (e.g. '南海诸岛'). */
  label: string;
  /** Geographic bounds `[[minLon, minLat], [maxLon, maxLat]]` fitted inside the inset frame. */
  bounds: readonly [readonly [number, number], readonly [number, number]];
  /** Optional dashed polyline segments in `[lon, lat]` (e.g. South China Sea nine-dash line). */
  dashes?: readonly (readonly [readonly [number, number], readonly [number, number]])[];
  /** Primary region id associated with the inset (e.g. Hainan `'460000'`). */
  regionId?: string;
}

export interface MapDataset {
  /** Stable dataset identifier (e.g. `'china'`, `'world'`). */
  id: string;
  /** Human-readable Chinese/English map title. */
  name: string;
  /** Quantized TopoJSON Topology (decoded on demand via `topojson-client`). */
  topology?: TopoJsonTopology;
  /** Standard GeoJSON FeatureCollection (alternative to `topology`). */
  geojson?: FeatureCollection;
  /** Object key inside `topology.objects` when `topology` has multiple objects. */
  objectName?: string;
  /** Recommended projection preset. */
  projection?: MapProjectionName;
  /** Bounds `[[minLon, minLat], [maxLon, maxLat]]` used to fit the main viewport. */
  fitBounds?: readonly [readonly [number, number], readonly [number, number]];
  /** Optional inset frame (e.g. South China Sea / 南海诸岛 for China). */
  inset?: MapInsetSpec;
  /** Chinese display name map keyed by canonical feature id or English name. */
  namesZh?: Readonly<Record<string, string>>;
  /** Concise display name map (e.g. `'440000' -> '广东'`). */
  shortNames?: Readonly<Record<string, string>>;
  /** Lookup aliases mapped to canonical feature id (ISO codes, short names, English names). */
  aliases?: Readonly<Record<string, string>>;
  /** Feature ids excluded by default (e.g. Antarctica `'010'` on world maps). */
  defaultExclude?: readonly string[];
}

export type MapInput = MapDataset | FeatureCollection | TopoJsonTopology;

export interface MapDatum {
  /** Region identifier: adcode, ISO code, Chinese name, or English name. */
  id?: string;
  name?: string;
  value?: number | null;
  [key: string]: unknown;
}

export interface MapMarker {
  /** Unique identifier (defaults to `name` + index). */
  id?: string;
  /** Display name (e.g. `'上海'`, `'新加坡'`). */
  name: string;
  /** Geographic coordinates `[longitude, latitude]`. */
  coordinates: readonly [number, number];
  /** Optional numeric value scaling marker radius. */
  value?: number;
  /** Optional group/category shown in the tooltip. */
  group?: string;
  /** Optional custom colour (defaults to gold foil). */
  color?: string;
  /** Optional custom metadata. */
  meta?: Record<string, unknown>;
}

export interface MapRoute {
  /** Unique identifier. */
  id?: string;
  /** Origin coordinates `[longitude, latitude]`. */
  from: readonly [number, number];
  /** Destination coordinates `[longitude, latitude]`. */
  to: readonly [number, number];
  /** Origin display label. */
  fromName?: string;
  /** Destination display label. */
  toName?: string;
  /** Optional flow/volume value scaling stroke width. */
  value?: number;
  /** Optional stroke colour (defaults to gold foil gradient). */
  color?: string;
  /** Curvature ratio (0 = straight line, positive bends counter-clockwise). */
  curvature?: number;
}

export interface MapRegionInfo {
  id: string;
  name: string;
  shortName: string;
  enName?: string;
  adcode?: string;
  value: number;
  datum?: MapDatum;
}

export interface NormalizedRegion {
  index: number;
  id: string;
  name: string;
  shortName: string;
  enName?: string;
  adcode?: string;
  feature: Feature<Geometry>;
}
