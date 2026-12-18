import type { FeatureCollection } from 'geojson';
import { describe, expect, it } from 'vitest';
import { rampAt, rampColor, rampDomain } from '../core/ramp';
import { chinaMap } from './china';
import {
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
} from './core';
import { lookupWorldNameZh, WORLD_NAMES_ZH, worldMap } from './world';

describe('MapChart TopoJSON and GeoJSON normalization', () => {
  it('normalizes chinaMap with all 34 provincial divisions including 台湾省, 香港, 澳门', () => {
    const m = normalizeMap(chinaMap);
    expect(m.id).toBe('china');
    expect(m.regions).toHaveLength(34);
    const ids = new Set(m.regions.map((r) => r.id));
    expect(ids.has('110000')).toBe(true); // 北京市
    expect(ids.has('440000')).toBe(true); // 广东省
    expect(ids.has('460000')).toBe(true); // 海南省
    expect(ids.has('710000')).toBe(true); // 台湾省
    expect(ids.has('810000')).toBe(true); // 香港特别行政区
    expect(ids.has('820000')).toBe(true); // 澳门特别行政区
    const tw = m.regions.find((r) => r.id === '710000')!;
    expect(tw.name).toBe('台湾省');
    expect(tw.shortName).toBe('台湾');
  });

  it('normalizes worldMap with Chinese names for every country and honours exclude', () => {
    const defaultWorld = normalizeMap(worldMap);
    // Antarctica ('010') excluded by default -> 176 countries
    expect(defaultWorld.regions).toHaveLength(176);
    expect(defaultWorld.regions.some((r) => r.id === '010')).toBe(false);

    const fullWorld = normalizeMap(worldMap, { exclude: [] });
    expect(fullWorld.regions).toHaveLength(177);
    expect(fullWorld.regions.some((r) => r.id === '010')).toBe(true);

    // Every feature has a Chinese name (no pure ASCII English fallback)
    for (const r of fullWorld.regions) {
      expect(WORLD_NAMES_ZH[r.id] ?? WORLD_NAMES_ZH[r.enName ?? '']).toBeTruthy();
      expect(r.name).not.toMatch(/^[A-Za-z .'-]+$/);
    }
  });

  it('normalizes custom GeoJSON FeatureCollection directly', () => {
    const custom: FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 'zone-a',
          properties: { name: '华东示范区' },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [118, 30],
                [122, 30],
                [122, 33],
                [118, 33],
                [118, 30],
              ],
            ],
          },
        },
        {
          type: 'Feature',
          properties: { adcode: 'zone-b', name: '华南示范区' },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [112, 22],
                [116, 22],
                [116, 25],
                [112, 25],
                [112, 22],
              ],
            ],
          },
        },
      ],
    };
    const m = normalizeMap(custom);
    expect(m.id).toBe('custom');
    expect(m.regions.map((r) => [r.id, r.name])).toEqual([
      ['zone-a', '华东示范区'],
      ['zone-b', '华南示范区'],
    ]);
  });
});

describe('region matching and Chinese name lookup', () => {
  it('matches China provinces by adcode, full name, short name, suffixless name, and English/ISO alias', () => {
    const m = normalizeMap(chinaMap);
    const idx = buildRegionIndex(m.regions, m.dataset);
    expect(matchRegion(idx, '440000')?.name).toBe('广东省');
    expect(matchRegion(idx, '广东省')?.id).toBe('440000');
    expect(matchRegion(idx, '广东')?.id).toBe('440000');
    expect(matchRegion(idx, 'Guangdong')?.id).toBe('440000');
    expect(matchRegion(idx, 'CN-GD')?.id).toBe('440000');
    expect(matchRegion(idx, '内蒙古')?.id).toBe('150000');
    expect(matchRegion(idx, '新疆')?.id).toBe('650000');
    expect(matchRegion(idx, '香港')?.id).toBe('810000');
    expect(matchRegion(idx, '台湾')?.id).toBe('710000');
    expect(stripChineseSuffix('广西壮族自治区')).toBe('广西');
    expect(stripChineseSuffix('澳门特别行政区')).toBe('澳门');
    expect(matchRegion(idx, '不存在的省')).toBeUndefined();
  });

  it('matches World countries by ISO numeric, unpadded numeric, alpha-2, alpha-3, Chinese, and English names', () => {
    const m = normalizeMap(worldMap);
    const idx = buildRegionIndex(m.regions, m.dataset);
    expect(matchRegion(idx, '156')?.name).toBe('中国');
    expect(matchRegion(idx, 'CN')?.id).toBe('156');
    expect(matchRegion(idx, 'CHN')?.id).toBe('156');
    expect(matchRegion(idx, '中国')?.id).toBe('156');
    expect(matchRegion(idx, 'US')?.name).toBe('美国');
    expect(matchRegion(idx, 'USA')?.id).toBe('840');
    expect(matchRegion(idx, 'United States')?.id).toBe('840');
    expect(matchRegion(idx, '36')?.name).toBe('澳大利亚'); // unpadded '036'
    expect(matchRegion(idx, 'UK')?.name).toBe('英国');
    expect(lookupWorldNameZh('JP')).toBe('日本');
    expect(lookupWorldNameZh('DEU')).toBe('德国');
    expect(lookupWorldNameZh('840')).toBe('美国');
    expect(lookupWorldNameZh('UNKNOWN')).toBeUndefined();
  });

  it('binds data rows onto region value arrays and counts matches', () => {
    const m = normalizeMap(chinaMap);
    const idx = buildRegionIndex(m.regions, m.dataset);
    const bound = bindRegionData(
      m.regions,
      [
        { name: '广东', value: 1200 },
        { id: '110000', value: 980 },
        { name: '火星', value: 500 },
      ],
      idx,
    );
    expect(bound.matchedCount).toBe(2);
    const gd = matchRegion(idx, '广东')!;
    const bj = matchRegion(idx, '北京')!;
    const qh = matchRegion(idx, '青海')!;
    expect(bound.values[gd.index]).toBe(1200);
    expect(bound.values[bj.index]).toBe(980);
    expect(bound.values[qh.index]).toBeNaN();
  });
});

describe('color scale domain, projection hit-test, zoom clamp and arc geometry', () => {
  it('computes fixed and automatic sequential ramp domains and colors', () => {
    expect(rampDomain([120, 860, NaN])).toEqual([0, 1000]);
    expect(rampDomain([120, 860], [0, 2000])).toEqual([0, 2000]);
    expect(rampAt(1000, [0, 2000])).toBe(0.5);
    expect(rampColor(0)).toBe('var(--aui-chart-seq-0)');
    expect(rampColor(1)).toBe('var(--aui-chart-seq-5)');
    expect(rampColor(0.5)).toContain('color-mix(in oklab');
  });

  it('hits enclave municipalities (Beijing inside Hebei) accurately in 2D projected space', () => {
    const m = normalizeMap(chinaMap);
    const proj = createProjection('conicChina', 600, 420, m.regions, { dataset: m.dataset });
    const projected = projectRegions(m.regions, proj);
    const bjPt = proj([116.4, 39.9])!;
    const hitIdx = hitRegion2D(projected, bjPt[0], bjPt[1]);
    expect(hitIdx).toBeGreaterThanOrEqual(0);
    expect(projected[hitIdx]!.id).toBe('110000');
    expect(hitRegion2D(projected, -50, -50)).toBe(-1);
  });

  it('clamps zoom scale and pan offsets and preserves focal point on zoomMapAt', () => {
    expect(clampMapTransform(50, -40, 0.5, 600, 400, 1, 6)).toEqual({ tx: 0, ty: 0, scale: 1 });
    const clampedMax = clampMapTransform(-9999, 9999, 12, 600, 400, 1, 6);
    expect(clampedMax.scale).toBe(6);
    expect(clampedMax.tx).toBeGreaterThanOrEqual(600 - 600 * 6 - 600 * 0.25);
    expect(clampedMax.ty).toBeLessThanOrEqual(400 * 0.25);

    const z = zoomMapAt({ tx: 0, ty: 0, scale: 1 }, 2, 300, 200, 600, 400, 1, 6);
    expect(z.scale).toBe(2);
    // Point (300, 200) in map space stays fixed at screen (300, 200): 300 * 2 + tx === 300
    expect(300 * z.scale + z.tx).toBeCloseTo(300, 4);
    expect(200 * z.scale + z.ty).toBeCloseTo(200, 4);
  });

  it('computes graceful upward quadratic Bézier arc paths between endpoints', () => {
    const arc = routeArcPath([100, 200], [300, 200], 0.25);
    expect(arc.d).toBe('M100.0 200.0Q200.0 150.0 300.0 200.0');
    expect(arc.cx).toBeCloseTo(200);
    expect(arc.cy).toBeCloseTo(150);
    expect(arc.length).toBeGreaterThan(200);

    // Same point collapses cleanly without NaN
    const zero = routeArcPath([50, 60], [50, 60]);
    expect(zero.length).toBe(0);
    expect(zero.d).toBe('M50.0 60.0');
  });
});
