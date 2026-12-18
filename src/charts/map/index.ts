/*
 * agent-ui/charts/map — Dedicated tree-shakeable entry for MapChart and geographic helpers.
 * Import geodata from `agent-ui/charts/map/china` or `agent-ui/charts/map/world` (or pass any
 * custom GeoJSON FeatureCollection / TopoJSON Topology directly via the `map` prop).
 */
export { MapChart, type MapChartProps } from './map-chart';
export {
  bindRegionData,
  buildRegionIndex,
  clampMapTransform,
  createProjection,
  hitRegion2D,
  matchRegion,
  normalizeMap,
  projectRegions,
  routeArcPath,
  stripChineseSuffix,
  zoomMapAt,
  type BoundRegionData,
  type MapTransform,
  type NormalizedMap,
  type ProjectedRegion,
  type RegionIndex,
  type RouteArc,
} from './core';
export type {
  MapDataset,
  MapDatum,
  MapInput,
  MapInsetSpec,
  MapMarker,
  MapProjectionName,
  MapRegionInfo,
  MapRoute,
  NormalizedRegion,
  TopoJsonTopology,
} from './types';
