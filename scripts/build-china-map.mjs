#!/usr/bin/env node
/*
 * Generates src/charts/map/data/china-provinces.json from the `cn-atlas` devDependency
 * (which derives from ruiduobao/shengshixian.com 2023 edition, ISC license).
 *
 * Steps:
 *  1. Extract only the 34 provincial-level administrative divisions (23 provinces including
 *     台湾省, 5 autonomous regions, 4 municipalities, 2 SARs).
 *  2. Drop tiny coastal micro-islets while preserving all primary landmasses, Hong Kong,
 *     Macau, Taiwan, Hainan Island, and representative South China Sea (南海诸岛) islands.
 *  3. Merge consecutive arcs that only split at prefecture-level 2-degree junctions.
 *  4. Simplify each remaining arc with Douglas-Peucker (keeping endpoints fixed so shared
 *     provincial borders remain 100% topologically watertight with zero gaps/overlaps).
 *  5. Re-quantize to a 10,000 × 10,000 integer grid with delta encoding (~39 KB raw / ~13 KB gzip).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcPath = join(root, 'node_modules/cn-atlas/cn-atlas.json');
const outPath = join(root, 'src/charts/map/data/china-provinces.json');

const cn = JSON.parse(readFileSync(srcPath, 'utf8'));
const {
  scale: [sx, sy],
  translate: [tx, ty],
} = cn.transform;

function decodeArc(arc) {
  const pts = [];
  let x = 0;
  let y = 0;
  for (const [dx, dy] of arc) {
    x += dx;
    y += dy;
    pts.push([x * sx + tx, y * sy + ty]);
  }
  return pts;
}

function dp(pts, eps) {
  if (pts.length <= 2) return pts;
  const eps2 = eps * eps;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [x1, y1] = pts[a];
    const [x2, y2] = pts[b];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    let maxD = 0;
    let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      let d2;
      if (len2 === 0) {
        d2 = (px - x1) ** 2 + (py - y1) ** 2;
      } else {
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        d2 = (px - (x1 + t * dx)) ** 2 + (py - (y1 + t * dy)) ** 2;
      }
      if (d2 > maxD) {
        maxD = d2;
        idx = i;
      }
    }
    if (maxD > eps2 && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  const out = [];
  for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i]);
  return out;
}

function ringArea(pts) {
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

const decodedArcs = cn.arcs.map(decodeArc);
function ringPoints(ring) {
  const pts = [];
  for (const idx of ring) {
    const a = idx < 0 ? [...decodedArcs[~idx]].reverse() : decodedArcs[idx];
    for (let i = pts.length ? 1 : 0; i < a.length; i++) pts.push(a[i]);
  }
  return pts;
}

// 1. Filter tiny micro-islets while keeping primary landmasses, SARs, Taiwan, and key Nanhai islands
const geoms = cn.objects.provinces.geometries.map((g) => {
  const id = String(g.properties.id);
  const isSmallSAR = id === '810000' || id === '820000';
  const minArea = isSmallSAR ? 0.001 : 0.015;
  const polys = g.type === 'Polygon' ? [g.arcs] : g.arcs;
  const scored = polys.map((poly) => {
    const pts = ringPoints(poly[0]);
    return { poly, area: ringArea(pts), minLat: Math.min(...pts.map((p) => p[1])) };
  });
  const maxArea = Math.max(...scored.map((s) => s.area));
  // For Hainan, keep Hainan Island plus the largest Nanhai islands so the inset is richly populated
  const kept = scored
    .filter((s) => s.area >= minArea || s.area === maxArea || (id === '460000' && s.area >= 0.004))
    .map((s) => s.poly);
  return {
    id,
    properties: {
      name: g.properties['地名'],
      adcode: id,
      en: g.properties.name,
    },
    polys: kept,
  };
});

// 2. Find true provincial junctions (vertices touching != 2 arcs or arcs with differing ring counts)
const used = new Set();
for (const g of geoms) {
  for (const poly of g.polys) {
    for (const ring of poly) {
      for (const idx of ring) used.add(idx < 0 ? ~idx : idx);
    }
  }
}

const keyOf = (p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
const arcUseCount = new Map();
for (const a of used) arcUseCount.set(a, 0);
for (const g of geoms) {
  for (const poly of g.polys) {
    for (const ring of poly) {
      for (const idx of ring) {
        const a = idx < 0 ? ~idx : idx;
        arcUseCount.set(a, arcUseCount.get(a) + 1);
      }
    }
  }
}

const vArcs = new Map();
for (const a of used) {
  const pts = decodedArcs[a];
  const k0 = keyOf(pts[0]);
  const k1 = keyOf(pts[pts.length - 1]);
  if (k0 === k1) continue;
  if (!vArcs.has(k0)) vArcs.set(k0, []);
  if (!vArcs.has(k1)) vArcs.set(k1, []);
  vArcs.get(k0).push(a);
  vArcs.get(k1).push(a);
}

const junction = new Set();
for (const [k, list] of vArcs) {
  if (list.length !== 2) junction.add(k);
  else if (arcUseCount.get(list[0]) !== arcUseCount.get(list[1])) junction.add(k);
}

// 3. Re-extract merged arcs by walking every ring and splitting only at provincial junctions
const mergedArcMap = new Map();
const mergedArcs = [];
function registerArc(pts) {
  const sig = (arr) =>
    `${keyOf(arr[0])}|${keyOf(arr[arr.length >> 1])}|${keyOf(arr[arr.length - 1])}|${arr.length}`;
  const kFwd = sig(pts);
  if (mergedArcMap.has(kFwd)) return mergedArcMap.get(kFwd);
  const rev = [...pts].reverse();
  const kRev = sig(rev);
  if (mergedArcMap.has(kRev)) return ~mergedArcMap.get(kRev);
  const id = mergedArcs.length;
  mergedArcs.push(pts);
  mergedArcMap.set(kFwd, id);
  return id;
}

const newGeoms = geoms.map((g) => {
  const newPolys = g.polys.map((poly) =>
    poly.map((ring) => {
      const segs = ring.map((idx) => {
        const raw = decodedArcs[idx < 0 ? ~idx : idx];
        return idx < 0 ? [...raw].reverse() : [...raw];
      });
      const start = segs.findIndex((s) => junction.has(keyOf(s[0])));
      if (start === -1) {
        const pts = [];
        for (const s of segs) for (let i = pts.length ? 1 : 0; i < s.length; i++) pts.push(s[i]);
        return [registerArc(pts)];
      }
      const ordered = [...segs.slice(start), ...segs.slice(0, start)];
      const outRing = [];
      let cur = [...ordered[0]];
      for (let i = 1; i < ordered.length; i++) {
        if (junction.has(keyOf(cur[cur.length - 1]))) {
          outRing.push(registerArc(cur));
          cur = [...ordered[i]];
        } else {
          for (let j = 1; j < ordered[i].length; j++) cur.push(ordered[i][j]);
        }
      }
      outRing.push(registerArc(cur));
      return outRing;
    }),
  );
  return {
    type: newPolys.length === 1 ? 'Polygon' : 'MultiPolygon',
    id: g.id,
    properties: g.properties,
    arcs: newPolys.length === 1 ? newPolys[0] : newPolys,
  };
});

// 4. Topology-preserving Douglas-Peucker simplification
const simpArcs = mergedArcs.map((pts) => {
  const isLoop = keyOf(pts[0]) === keyOf(pts[pts.length - 1]);
  if (isLoop) {
    let far = 1;
    let maxD = -1;
    for (let k = 1; k < pts.length - 1; k++) {
      const d = (pts[k][0] - pts[0][0]) ** 2 + (pts[k][1] - pts[0][1]) ** 2;
      if (d > maxD) {
        maxD = d;
        far = k;
      }
    }
    const eps = maxD < 0.05 ? 0.008 : 0.036;
    const h1 = dp(pts.slice(0, far + 1), eps);
    const h2 = dp(pts.slice(far), eps);
    const merged = [...h1, ...h2.slice(1)];
    return merged.length >= 4 ? merged : pts;
  }
  return dp(pts, 0.036);
});

// 5. Quantize & delta-encode to 10,000 × 10,000 grid
let minX = Infinity;
let minY = Infinity;
let maxX = -Infinity;
let maxY = -Infinity;
for (const a of simpArcs) {
  for (const [x, y] of a) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
}
const Q = 10000;
const qsx = (maxX - minX) / (Q - 1);
const qsy = (maxY - minY) / (Q - 1);
const qArcs = simpArcs.map((a) => {
  const out = [];
  let px = 0;
  let py = 0;
  for (let i = 0; i < a.length; i++) {
    const qx = Math.round((a[i][0] - minX) / qsx);
    const qy = Math.round((a[i][1] - minY) / qsy);
    if (i === 0) {
      out.push([qx, qy]);
      px = qx;
      py = qy;
    } else if (qx !== px || qy !== py) {
      out.push([qx - px, qy - py]);
      px = qx;
      py = qy;
    }
  }
  if (out.length < 2) out.push([0, 0]);
  return out;
});

const topo = {
  type: 'Topology',
  transform: { scale: [qsx, qsy], translate: [minX, minY] },
  arcs: qArcs,
  objects: {
    provinces: {
      type: 'GeometryCollection',
      geometries: newGeoms,
    },
  },
};

mkdirSync(dirname(outPath), { recursive: true });
const json = JSON.stringify(topo);
writeFileSync(outPath, `${json}\n`);
console.log(
  `china-provinces.json: ${newGeoms.length} provinces, ${qArcs.length} arcs, ` +
    `${(json.length / 1024).toFixed(1)} KB raw, ${(gzipSync(json).length / 1024).toFixed(1)} KB gzip`,
);
