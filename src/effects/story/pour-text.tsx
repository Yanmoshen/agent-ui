import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { circ, eIn, eIO, eOut, eSine, hash, lerp, mulberry, seg } from '../lib/timeline';
import { context2d, dprCap } from '../particles/engine';
import { useStoryPlayer, type Scene } from './player';
import {
  columnOf,
  domeAt,
  glassRuns,
  liquidAt,
  liquidIn,
  strokeEdge,
  topOf,
  type Run,
} from './pour-geometry';
import { clear, el, FONT, fontsReady, grad, queueBuild, setAttr, useIds, type Ids } from './svg';

/** Wine colours, light → deep: highlight, top, middle, deep, bottom. */
export type WineColors = readonly [string, string, string, string, string];

export const WINES = {
  champagne: ['#FFF7DC', '#F8E4A8', '#EDC765', '#D9A23A', '#A87A1A'],
  rose: ['#FFEDE6', '#F9CBBB', '#EFA08C', '#D4735F', '#9E4636'],
  amber: ['#FFEEC6', '#F6CD7E', '#E2A242', '#B9711C', '#7A460A'],
} as const satisfies Record<string, WineColors>;

/** Handle for PourText's `actionRef`. */
export interface PourTextActions {
  /** Pour again from an empty glass. */
  replay(): void;
  /** Draw moment `ms` of the pour and stop there (tests, stills). */
  seek(ms: number): void;
}

export interface PourTextProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The text poured into (best with 1–6 characters). Default 干杯. */
  text?: string;
  /** Wine preset. Default champagne. */
  wine?: keyof typeof WINES;
  /** Custom wine colours (overrides `wine`), light → deep, five of them. */
  colors?: WineColors;
  /** Time to fill, tenths of a second, 12–60. Default 30 (3 s). */
  duration?: number;
  /** Bubble chains rising from the bottom, 0–40. Default 26. */
  bubbles?: number;
  /** Slosh of the surface and the stream, 0–12. Default 6. */
  slosh?: number;
  /** Foam head, 0–30. Default 18. */
  foam?: number;
  /** Paint the stage behind the glass (a soft glow and a floor line). Default true. */
  backdrop?: boolean;
  /** Change to pour again. */
  playKey?: React.Key;
  /** Receives `{ replay, seek }`. */
  actionRef?: React.Ref<PourTextActions>;
  /** Called when the glass is full and the foam has settled (at once under reduced motion). */
  onComplete?: () => void;
}

interface Cfg {
  duration: number;
  slosh: number;
}

interface Built {
  liq: (x: number, s: number) => number | null;
  dome: (x: number) => number;
  top0: (number | null)[];
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  chains: { x: number; yb: number; int: number; v: number; ph: number }[];
  body: SVGPathElement;
  lcp: SVGPathElement;
  caus: { e: SVGEllipseElement; ph: number; sp: number; fy: number }[];
  bub: SVGPathElement;
  bubh: SVGPathElement;
  men: SVGPathElement;
  men2: SVGPathElement;
  churn: { e: SVGCircleElement; dx: number; dy: number; r: number; ph: number }[];
  band: SVGPathElement;
  /** The foam band's columns (every 2 units) and what is fixed about each. */
  bandCols: { x: number; col: Run[] | undefined; w: number; t0: number | null; dm: number }[];
  /** x, depth, radius, pop time; t0 / dm: its column's top and dome factor (fixed) */
  foam: {
    x: number;
    dz: number;
    r: number;
    pop: number;
    t0: number | null;
    dm: number;
    col: Run[] | undefined;
  }[];
  foamL: FoamLayer;
  popG: SVGPathElement;
  drops: SVGPathElement;
  droph: SVGPathElement;
  stream: SVGPathElement;
  streamh: SVGPathElement;
  bottle: SVGGElement;
  sx: number;
  lip: { x: number; y: number };
}

/** The text's measurements and glass geometry, from the first half of the sample's P.build. */
interface Measured {
  txt: string;
  T: Record<string, string | number>;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  top0: (number | null)[];
  dome: (x: number) => number;
  liq: (x: number, s: number) => number | null;
  runs: Run[][];
  R: () => number;
  chains: Built['chains'];
  sx: number;
}

/** The size of the effect's box in CSS px (kept by a ResizeObserver in the component). */
interface FoamView {
  w: number;
  h: number;
}

/**
 * The foam bubbles' canvas. The sample draws ~150 circles with a radial gradient in a group
 * clipped to the glyphs; rewriting r/cx/cy on all of them every frame cost more than a
 * frame's budget with two instances on screen. Here each bubble is the same circle,
 * pre-rendered once per size as a sprite (same gradient, same stroke), drawn onto one
 * canvas that sits between the back and the front SVG (so the layer order is the sample's)
 * and is clipped with the same three glyph copies as the sample's clip path.
 */
interface FoamLayer {
  cv: HTMLCanvasElement;
  g: CanvasRenderingContext2D | null;
  mask: HTMLCanvasElement;
  view: FoamView;
  /** The region it covers, in viewBox units. */
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  font: string;
  txt: string;
  /** The box size it was laid out for, and device px per viewBox unit. */
  w: number;
  h: number;
  s: number;
  /** Every bubble size in one image: bucket i (radius i/2 device px) at x cells[2i], size cells[2i+1]. */
  atlas: CanvasImageSource | null;
  cells: number[];
  drew: boolean;
  /** The device-px box the last drawing covers (only that is cleared and clipped). */
  box: [number, number, number, number];
  /** This frame's and the last drawn frame's bubbles, 4 numbers each, and how many. */
  next: Float64Array;
  prev: Float64Array;
  prevN: number;
}

const BASE = 272;

function foamLayer(
  cv: HTMLCanvasElement,
  view: FoamView,
  count: number,
  M: Measured,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
): FoamLayer {
  cv.width = 0;
  cv.height = 0;
  return {
    cv,
    g: context2d(cv),
    mask: document.createElement('canvas'),
    view,
    rx: x0 - 10,
    ry: y0 - 30,
    rw: x1 - x0 + 20,
    rh: y1 - y0 + 40,
    font: `900 ${M.T['font-size']}px ${FONT}`,
    txt: M.txt,
    w: -1,
    h: -1,
    s: 0,
    atlas: null,
    cells: [],
    drew: false,
    box: [0, 0, 0, 0],
    next: new Float64Array(count * 4),
    prev: new Float64Array(count * 4),
    prevN: -1,
  };
}

/** Sizes the canvas to the box (the SVG letterboxes the 640×320 viewBox, centred). */
function fitFoam(L: FoamLayer): boolean {
  const { w, h } = L.view;
  if (w === L.w && h === L.h) return L.s > 0 && L.g !== null;
  L.w = w;
  L.h = h;
  if (typeof ImageBitmap !== 'undefined' && L.atlas instanceof ImageBitmap) L.atlas.close();
  L.atlas = null;
  L.drew = false;
  L.box = [0, 0, 0, 0];
  L.prevN = -1;
  const k = Math.min(w / 640, h / 320),
    dpr = dprCap();
  const st = L.cv.style;
  st.left = `${(w - 640 * k) / 2 + L.rx * k}px`;
  st.top = `${(h - 320 * k) / 2 + L.ry * k}px`;
  st.width = `${L.rw * k}px`;
  st.height = `${L.rh * k}px`;
  L.cv.width = L.mask.width = Math.max(0, Math.round(L.rw * k * dpr));
  L.cv.height = L.mask.height = Math.max(0, Math.round(L.rh * k * dpr));
  L.s = L.cv.width / L.rw;
  const mg = context2d(L.mask);
  if (!mg || !L.s) return false;
  // the sample's foam clip: the glyphs, and copies 15 and 8 units higher
  mg.setTransform(L.s, 0, 0, L.s, -L.rx * L.s, -L.ry * L.s);
  mg.font = L.font;
  mg.textAlign = 'center';
  for (const dy of [0, -15, -8]) mg.fillText(L.txt, 320, BASE + dy);
  foamAtlas(L);
  // allocate the canvas and upload the sprites now, not on the first foam frame
  if (L.g && L.atlas) {
    L.g.drawImage(L.atlas, 0, 0);
    L.g.clearRect(0, 0, L.cv.width, L.cv.height);
  }
  return L.g !== null;
}

/** The largest foam bubble radius in units (1.5 + 2.6 + 2, see buildPour). */
const FOAM_R = 6.1;

/**
 * Every foam bubble size, in half device px steps, drawn once into one image: the sample's
 * circle with its radial gradient (objectBoundingBox cx .36, cy .32, r .75) and its 0.5-unit
 * rgba(196,150,52,.3) stroke. As an ImageBitmap (once ready) it is the cheapest drawImage
 * source; a canvas per sprite cost a snapshot per draw.
 */
function foamAtlas(L: FoamLayer) {
  const sw = 0.5 * L.s,
    n = Math.ceil(FOAM_R * L.s * 2) + 1,
    cells: number[] = [0, 0];
  let x = 0,
    hMax = 0;
  for (let i = 1; i <= n; i++) {
    const size = Math.ceil(2 * (i / 2 + sw / 2 + 1));
    cells.push(x, size);
    x += size + 2;
    hMax = Math.max(hMax, size);
  }
  const c = document.createElement('canvas');
  c.width = x;
  c.height = hMax;
  const g = context2d(c);
  if (!g) return;
  for (let i = 1; i <= n; i++) {
    const b = i / 2,
      m = cells[2 * i + 1]! / 2,
      cx = cells[2 * i]! + m,
      gx = cx - 0.28 * b,
      gy = m - 0.36 * b,
      gr = g.createRadialGradient(gx, gy, 0, gx, gy, 1.5 * b);
    gr.addColorStop(0, '#FFFFFF');
    gr.addColorStop(0.55, '#FFF7E4');
    gr.addColorStop(1, '#EBD39C');
    g.beginPath();
    g.arc(cx, m, b, 0, Math.PI * 2);
    g.fillStyle = gr;
    g.fill();
    g.lineWidth = sw;
    g.strokeStyle = 'rgba(196,150,52,.3)';
    g.stroke();
  }
  L.atlas = c;
  L.cells = cells;
  if (typeof createImageBitmap === 'function')
    createImageBitmap(c).then(
      (bm) => {
        if (L.atlas !== c) return bm.close();
        L.atlas = bm;
        // upload it now (outside any frame), not on the first foam frame
        if (L.g && !L.drew) {
          L.g.drawImage(bm, 0, 0);
          L.g.clearRect(0, 0, L.cv.width, L.cv.height);
        }
      },
      () => {},
    );
}

/** True when this frame's foam list equals the last drawn one; otherwise keeps it as the last. */
function sameFoam(L: FoamLayer, n: number): boolean {
  const a = L.next,
    b = L.prev;
  if (n === L.prevN) {
    let j = 0;
    while (j < n && a[j] === b[j]) j++;
    if (j === n) return true;
  }
  L.next = b;
  L.prev = a;
  L.prevN = n;
  return false;
}

/**
 * Measures the text and works out the glass geometry (no drawing). Split from the build so
 * each half runs in a task of its own (see queueBuild).
 */
function measurePour(svg: SVGSVGElement, text: string, bubbles: number): Measured | null {
  const txt = text || '干杯';
  let fs = 170;
  const probe = el(
    'text',
    {
      x: 320,
      y: 0,
      'font-size': fs,
      'font-weight': 900,
      'font-family': FONT,
      'text-anchor': 'middle',
    },
    svg,
  );
  probe.textContent = txt;
  const pw = typeof probe.getBBox === 'function' ? probe.getBBox().width : 0;
  probe.remove();
  if (pw > 560) fs = Math.floor((fs * 560) / pw);
  const T = {
    x: 320,
    y: BASE,
    'font-size': fs,
    'font-weight': 900,
    'font-family': FONT,
    'text-anchor': 'middle',
  };
  // exact ink box + nucleation points from a canvas copy of the text
  const cv = document.createElement('canvas');
  cv.width = 640;
  cv.height = 320;
  const g2 = context2d(cv, { willReadFrequently: true });
  if (!g2) return null;
  g2.font = `900 ${fs}px ${FONT}`;
  g2.textAlign = 'center';
  g2.fillText(txt, 320, BASE);
  const D = g2.getImageData(0, 0, 640, 320).data,
    A = (x: number, y: number) => D[(y * 640 + x) * 4 + 3]!;
  let x0 = 640,
    x1 = 0,
    y0 = 320,
    y1 = 0;
  for (let y = 0; y < 320; y += 2)
    for (let x = 0; x < 640; x += 2)
      if (A(x, y) > 120) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  if (x1 <= x0) return null;
  // vertical runs of glass per column: foam must sit on the liquid that is actually inside a letter
  const runs: Run[][] = glassRuns(A, 640, 320);
  // how far each column is from the end of its top stroke: the foam crown rounds off toward stroke ends
  const top0 = topOf(runs),
    edge = strokeEdge(top0);
  const dome = (x: number) => domeAt(edge, x);
  const liq = (x: number, s: number) => liquidAt(runs, x, s);
  const R = mulberry(11),
    cand: { x: number; yb: number; k: number }[] = [];
  for (let x = x0 + 4; x < x1 - 4; x += 4) {
    let yb = -1;
    for (let y = Math.min(318, y1 + 2); y > y0; y--)
      if (A(x, y) > 170) {
        yb = y;
        break;
      }
    if (yb < 0) continue;
    let run = 0;
    for (let y = yb; y > y0 && A(x, y) > 170; y--) run++;
    if (run > 24) cand.push({ x, yb, k: R() });
  }
  cand.sort((a, b) => a.k - b.k);
  const chains: Built['chains'] = [],
    want = Math.round(bubbles / 4);
  for (const c of cand)
    if (chains.length < want && chains.every((o) => Math.abs(o.x - c.x) > 13))
      chains.push({ x: c.x, yb: c.yb - 3, int: 120 + R() * 170, v: 46 + R() * 34, ph: R() * 400 });
  // pour into the tallest solid column near the left third, so the stream lands on glass, not a gap
  let sx = lerp(x0, x1, 0.3),
    best = 0;
  for (let x = Math.round(lerp(x0, x1, 0.2)); x < lerp(x0, x1, 0.45); x += 2) {
    let run = 0;
    for (let y = y1; y > y0; y--) if (A(x, y) > 170) run++;
    if (run > best) {
      best = run;
      sx = x;
    }
  }
  return { txt, T, x0, x1, y0, y1, top0, dome, liq, runs, R, chains, sx };
}

/** Builds the glass letters, the wine, the foam and the bottle (the sample's P.build). */
function buildPour(
  svg: SVGSVGElement,
  front: SVGSVGElement,
  foamCv: HTMLCanvasElement,
  view: FoamView,
  u: Ids,
  M: Measured,
  C: WineColors,
  foamAmount: number,
): Built {
  clear(svg);
  clear(front);
  const { txt, T, x0, x1, y0, y1, top0, dome, liq, runs, R, chains, sx } = M;
  const mk = (p: Element, extra: Record<string, string | number> = {}) => {
    const e = el('text', { ...T, ...extra }, p);
    e.textContent = txt;
    return e;
  };
  const defs = el('defs', {}, svg);
  grad(defs, u('liq'), { gradientUnits: 'userSpaceOnUse', x1: 0, y1: y0, x2: 0, y2: y1 }, [
    [0, C[1]],
    [0.32, C[2]],
    [0.75, C[3]],
    [1, C[4]],
  ]);
  grad(
    defs,
    u('caus'),
    {},
    [
      [0, '#FFFBEA', 0.5],
      [1, '#FFFBEA', 0],
    ],
    'radialGradient',
  );
  grad(
    defs,
    u('foam'),
    { cx: 0.36, cy: 0.32, r: 0.75 },
    [
      [0, '#FFFFFF'],
      [0.55, '#FFF7E4'],
      [1, '#EBD39C'],
    ],
    'radialGradient',
  );
  grad(defs, u('rim'), { gradientUnits: 'userSpaceOnUse', x1: x0, y1: y0, x2: x1, y2: y1 }, [
    [0, '#fff', 0.95],
    [0.45, '#fff', 0.3],
    [1, '#fff', 0],
  ]);
  grad(defs, u('glassb'), {}, [
    [0, '#06130C'],
    [0.28, '#1C4430'],
    [0.4, '#4A8C6A'],
    [0.48, '#1F4C35'],
    [0.8, '#0E271A'],
    [1, '#040B07'],
  ]);
  grad(defs, u('foil'), {}, [
    [0, '#6E4C0C'],
    [0.26, '#D9A23A'],
    [0.4, '#FFF1C4'],
    [0.54, '#E8BC55'],
    [0.8, '#A87A1A'],
    [1, '#4E3506'],
  ]);
  mk(el('clipPath', { id: u('clip') }, defs));
  const fc = el('clipPath', { id: u('fclip') }, defs);
  mk(fc);
  mk(fc, { transform: 'translate(0 -15)' });
  mk(fc, { transform: 'translate(0 -8)' });
  const lcp = el('path', {}, el('clipPath', { id: u('lclip') }, defs));
  // floor reflection + glass letters
  mk(svg, { class: 'aui-fx-pour-glass' });
  const LG = el('g', { 'clip-path': `url(#${u('clip')})` }, svg);
  const body = el('path', { fill: `url(#${u('liq')})` }, LG);
  const CG = el('g', { 'clip-path': `url(#${u('lclip')})` }, LG);
  const caus = [...Array(9)].map(() => ({
    e: el('ellipse', { rx: 22 + R() * 34, ry: 6 + R() * 7, fill: `url(#${u('caus')})` }, CG),
    ph: R() * 600,
    sp: 14 + R() * 26,
    fy: R(),
  }));
  const bub = el(
    'path',
    { fill: 'rgba(255,253,240,.2)', stroke: 'rgba(255,255,255,.72)', 'stroke-width': 0.55 },
    CG,
  );
  const bubh = el('path', { fill: '#fff', opacity: 0.85 }, CG);
  const men2 = el(
    'path',
    { fill: 'none', stroke: C[4], 'stroke-opacity': 0.3, 'stroke-width': 3 },
    LG,
  );
  const men = el(
    'path',
    { fill: 'none', stroke: '#FFFDF2', 'stroke-width': 1.7, 'stroke-linecap': 'round' },
    LG,
  );
  const churn = [...Array(11)].map(() => ({
    e: el('circle', { fill: `url(#${u('foam')})`, r: 0 }, LG),
    dx: (R() - 0.5) * 26,
    dy: -R() * 4,
    r: 1.8 + R() * 3.4,
    ph: R() * 6,
  }));
  grad(defs, u('fband'), { x1: 0, y1: 0, x2: 0, y2: 1 }, [
    [0, '#FFFFFF'],
    [0.55, '#FFF8E6'],
    [1, C[1]],
  ]);
  const FG = el('g', { 'clip-path': `url(#${u('fclip')})` }, svg);
  const band = el('path', { fill: `url(#${u('fband')})` }, FG);
  // the foam bubbles (the sample's ~150 gradient circles in FG) are drawn on one canvas
  // between this SVG and the front one, clipped to the same glyph shapes (see FoamLayer)
  const foam = [...Array(Math.round(foamAmount * 8))]
    .map(() => {
      const dz = R();
      return {
        x: lerp(x0, x1, R()),
        dz,
        r: 1.5 + R() * 2.6 + dz * 2,
        pop: R(),
      };
    })
    .map((f) => ({
      ...f,
      t0: top0[Math.round(f.x)] ?? null,
      dm: dome(f.x),
      col: runs[columnOf(runs, f.x)],
    }));
  const bandCols: Built['bandCols'] = [];
  for (let x = x0 - 4; x <= x1 + 4; x += 2)
    bandCols.push({
      x,
      col: runs[columnOf(runs, x)],
      w: 0.1 * Math.sin(x * 0.53 + 1),
      t0: top0[Math.round(x)] ?? null,
      dm: dome(x),
    });
  const foamL = foamLayer(foamCv, view, foam.length, M, x0, x1, y0, y1);
  // everything above the foam goes into the front SVG (same viewBox, stacked on top)
  const popG = el(
    'path',
    { fill: 'none', stroke: 'rgba(255,255,255,.9)', 'stroke-width': 0.7 },
    front,
  );
  // glass reflections on top of the wine
  const HG = el('g', { 'clip-path': `url(#${u('clip')})` }, front);
  (
    [
      [0.1, 10, 0.2],
      [0.17, 3, 0.16],
      [0.6, 18, 0.11],
      [0.69, 4, 0.16],
    ] as const
  ).forEach(([f, w, o]) => {
    const x = lerp(x0, x1, f);
    el(
      'rect',
      {
        x,
        y: y0 - 60,
        width: w,
        height: y1 - y0 + 120,
        fill: '#fff',
        opacity: o,
        transform: `rotate(16 ${x} ${(y0 + y1) / 2})`,
      },
      HG,
    );
  });
  mk(front, { fill: 'none', stroke: `url(#${u('rim')})`, 'stroke-width': 1.6 });
  const drops = el('path', { fill: C[2] }, front),
    droph = el('path', { fill: '#FFFBEA' }, front);
  const stream = el(
    'path',
    {
      fill: 'none',
      stroke: C[2],
      'stroke-width': 5.4,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    },
    front,
  );
  const streamh = el(
    'path',
    { fill: 'none', stroke: C[0], 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: 0.9 },
    front,
  );
  // champagne bottle, drawn upright with the lip at 0,0
  const bottle = el('g', {}, front);
  el(
    'path',
    {
      d: 'M-13 74 C-13 96 -37 108 -37 148 L-37 470 L37 470 L37 148 C37 108 13 96 13 74 Z',
      fill: `url(#${u('glassb')})`,
    },
    bottle,
  );
  el(
    'path',
    {
      d: 'M-26 142 C-28 200 -28 330 -27 460',
      fill: 'none',
      stroke: '#fff',
      'stroke-opacity': 0.3,
      'stroke-width': 5,
      'stroke-linecap': 'round',
    },
    bottle,
  );
  el(
    'path',
    {
      d: 'M25 152 C27 210 27 330 26 460',
      fill: 'none',
      stroke: '#fff',
      'stroke-opacity': 0.1,
      'stroke-width': 2,
    },
    bottle,
  );
  el('rect', { x: -37, y: 214, width: 74, height: 88, fill: `url(#${u('foil')})` }, bottle);
  el('rect', { x: -37, y: 219, width: 74, height: 1.4, fill: '#4E3506', opacity: 0.55 }, bottle);
  el('rect', { x: -37, y: 296, width: 74, height: 1.4, fill: '#4E3506', opacity: 0.55 }, bottle);
  el(
    'text',
    {
      x: 0,
      y: 266,
      'text-anchor': 'middle',
      'font-family': 'Georgia, serif',
      'font-size': 20,
      'font-weight': 700,
      fill: '#3E2A05',
      'letter-spacing': 1,
    },
    bottle,
  ).textContent = 'AU';
  el(
    'path',
    {
      d: 'M-11 1 L11 1 L13 70 L17 92 L11 84 L6 96 L0 86 L-6 97 L-11 85 L-17 92 L-13 70 Z',
      fill: `url(#${u('foil')})`,
    },
    bottle,
  );
  for (let i = 0; i < 8; i++) {
    const x = -9 + i * 2.6;
    el(
      'path',
      {
        d: `M${x} 6 l${(R() - 0.5) * 3} 26 l${(R() - 0.5) * 3} 26 l${(R() - 0.5) * 2} 18`,
        fill: 'none',
        stroke: i % 2 ? 'rgba(255,240,200,.45)' : 'rgba(80,52,6,.4)',
        'stroke-width': 0.7,
      },
      bottle,
    );
  }
  el(
    'rect',
    { x: -13.5, y: -4, width: 27, height: 9, rx: 3.5, fill: `url(#${u('foil')})` },
    bottle,
  );
  el(
    'rect',
    { x: -12, y: -3.3, width: 24, height: 2.2, rx: 1.1, fill: '#fff', opacity: 0.55 },
    bottle,
  );
  el('ellipse', { cx: 0, cy: -4, rx: 9, ry: 2.2, fill: '#2a1c05' }, bottle);
  return {
    liq,
    dome,
    top0,
    x0,
    x1,
    y0,
    y1,
    chains,
    body,
    lcp,
    caus,
    bub,
    bubh,
    men,
    men2,
    churn,
    band,
    bandCols,
    foam,
    foamL,
    popG,
    drops,
    droph,
    stream,
    streamh,
    bottle,
    sx,
    lip: { x: sx + 22, y: 64 },
  };
}

const endOf = (cfg: Cfg) => cfg.duration * 100 + 5200;

/** Draws moment `tm` of the pour (the sample's P.render). */
function renderPour(S: Built, cfg: Cfg, tm: number) {
  const t = tm / 1000,
    Dp = cfg.duration * 100,
    T0 = 760,
    Te = T0 + Dp,
    ampK = cfg.slosh / 6;
  const L = eSine(seg(tm, T0, Te));
  const span = S.y1 + 6 - (S.y0 - 5),
    sY = S.y1 + 6 - L * span;
  const act = seg(tm, T0, T0 + 300) * (1 - seg(tm, Te, Te + 1600));
  const amp = (1.1 + 3.3 * act) * ampK;
  const imp = (tm < T0 ? 0 : tm < Te ? 2.4 : 2.4 * Math.exp(-(tm - Te) / 380)) * ampK,
    ix = S.sx;
  const surf = (x: number) => {
    let y = amp * (Math.sin(0.045 * x - 2.6 * t) * 0.6 + Math.sin(0.086 * x + 3.4 * t + 1.1) * 0.4);
    // the splash ripple, until it has decayed below 1e-4 units
    if (imp > 1e-4) {
      const d = x - ix;
      y += imp * Math.exp((-d * d) / 1800) * Math.sin(0.32 * Math.abs(d) - 14 * t);
    }
    return y;
  };
  // surface, body, meniscus
  const pts: [number, number][] = [];
  for (let x = S.x0 - 14; x <= S.x1 + 14; x += 6) pts.push([x, sY + surf(x)]);
  const on = L > 0.002;
  // paths to 0.1 unit (the sample writes 0.01: the same shape, half the string to parse)
  const line = 'M' + pts.map((p) => p[0] + ' ' + p[1].toFixed(1)).join(' L');
  const bodyD = line + ` L${S.x1 + 14} ${S.y1 + 30} L${S.x0 - 14} ${S.y1 + 30} Z`;
  setAttr(S.body, 'd', on ? bodyD : '');
  setAttr(S.lcp, 'd', on ? bodyD : 'M0 0Z');
  setAttr(
    S.men,
    'd',
    on ? 'M' + pts.map((p) => p[0] + ' ' + (p[1] + 1).toFixed(1)).join(' L') : '',
  );
  setAttr(
    S.men2,
    'd',
    on ? 'M' + pts.map((p) => p[0] + ' ' + (p[1] + 4).toFixed(1)).join(' L') : '',
  );
  // caustic light drifting through the wine
  for (const c of S.caus) {
    setAttr(c.e, 'cx', (S.x0 - 50 + ((c.ph + t * c.sp) % (S.x1 - S.x0 + 100))).toFixed(1));
    setAttr(c.e, 'cy', (lerp(sY + 12, S.y1, c.fy) + Math.sin(t * 1.3 + c.ph) * 3).toFixed(1));
  }
  // bubble chains, born only once the wine covers their nucleation point
  let bd = '',
    bh = '';
  for (const c of S.chains) {
    const need = (S.y1 + 6 - (c.yb - 4)) / span;
    if (need >= 1) continue;
    const cover = need <= 0 ? T0 : T0 + (Dp * Math.acos(1 - 2 * need)) / Math.PI;
    if (tm < cover) continue;
    const k0 = Math.max(Math.ceil((cover - c.ph) / c.int), Math.floor((tm - 3400 - c.ph) / c.int)),
      k1 = Math.floor((tm - c.ph) / c.int);
    for (let k = k0; k <= k1; k++) {
      const hh = hash(k + c.x * 7);
      if (hh < 0.25) continue;
      const a = (tm - c.ph - k * c.int - hh * c.int * 0.55) / 1000;
      if (a < 0) continue;
      const y = c.yb - (c.v * a + 20 * a * a),
        r = (0.5 + Math.min(1.6, a * 1.4)) * (0.55 + 0.6 * hh);
      const x = c.x + Math.sin(a * 7 + k * 1.7) * 1.3 * Math.min(1, a * 2) + (hh - 0.5) * 3.2;
      if (y < sY + surf(x) + r + 0.6) continue;
      bd += circ(x, y, r);
      bh += circ(x - r * 0.35, y - r * 0.38, r * 0.26);
    }
  }
  setAttr(S.bub, 'd', bd);
  setAttr(S.bubh, 'd', bh);
  // churn where the stream hits
  const churnK = tm > 860 && tm < Te ? 1 : 1 - seg(tm, Te, Te + 320);
  for (const c of S.churn) {
    const r = tm > 860 ? c.r * churnK * (0.8 + 0.2 * Math.sin(t * 22 + c.ph)) : 0;
    setAttr(c.e, 'r', Math.max(0, r).toFixed(2));
    if (r > 0) {
      setAttr(c.e, 'cx', (ix + c.dx + Math.sin(t * 17 + c.ph) * 1.6).toFixed(1));
      setAttr(c.e, 'cy', (sY + surf(ix + c.dx) + c.dy + Math.cos(t * 13 + c.ph) * 1.2).toFixed(1));
    }
  }
  // splash droplets
  let dd = '',
    dh = '';
  if (tm > 860 && tm < Te + 450) {
    const j1 = Math.floor((Math.min(tm, Te) - 860) / 55),
      j0 = Math.max(0, Math.floor((tm - 860 - 450) / 55));
    for (let j = j0; j <= j1; j++) {
      const b = 860 + j * 55,
        a = (tm - b) / 1000;
      if (a <= 0 || a > 0.45) continue;
      const rr = mulberry(j * 7 + 3),
        ang = -Math.PI / 2 + (rr() - 0.5) * 2.3,
        sp = (70 + rr() * 120) * Math.max(0.4, ampK);
      const x = ix + Math.cos(ang) * sp * a,
        y = sY - 2 + Math.sin(ang) * sp * a + 540 * a * a;
      if (a > 0.05 && y > sY + surf(x) + 1) continue;
      const r = (1 + rr() * 1.5) * (1 - a * 1.2);
      if (r <= 0.2) continue;
      dd += circ(x, y, r);
      dh += circ(x - r * 0.3, y - r * 0.35, r * 0.3);
    }
  }
  setAttr(S.drops, 'd', dd);
  setAttr(S.droph, 'd', dh);
  // bottle: slides in, tilts to pour, tips further as it empties, then leaves
  const enter = eOut(seg(tm, 0, 720)),
    exit = eIO(seg(tm, Te + 60, Te + 900));
  let ang =
    lerp(-30, -108, eIO(seg(tm, 100, 760))) - 12 * seg(tm, T0, Te) + Math.sin(t * 6) * 0.7 * act;
  ang = lerp(ang, -40, exit);
  const bx = S.lip.x + lerp(270, 0, enter) + 300 * exit,
    by = S.lip.y + lerp(-230, 0, enter) - 240 * exit;
  setAttr(
    S.bottle,
    'transform',
    `translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${ang.toFixed(2)}) scale(.62)`,
  );
  setAttr(S.bottle, 'opacity', tm >= Te + 900 ? '0' : '1');
  // the stream: falls from the lip, wobbles, thins and detaches at the end
  if (tm > 700 && tm < Te + 260) {
    const head = eIn(seg(tm, 700, 860)),
      tail = eIn(seg(tm, Te, Te + 260));
    const P0 = [bx, by + 1],
      Cc = [bx - 12, by + 16],
      P2 = [ix, sY + surf(ix)];
    let d = '',
      d2 = '';
    for (let i = 0; i <= 16; i++) {
      const uu = lerp(tail, head, i / 16),
        m = 1 - uu;
      const qx = m * m * P0[0]! + 2 * m * uu * Cc[0]! + uu * uu * P2[0]!,
        qy = m * m * P0[1]! + 2 * m * uu * Cc[1]! + uu * uu * P2[1]!;
      const wob = Math.sin(uu * 15 - t * 26) * 1 * uu * ampK;
      d += (i ? ' L' : 'M') + (qx + wob).toFixed(1) + ' ' + qy.toFixed(1);
      d2 += (i ? ' L' : 'M') + (qx + wob - 1.3).toFixed(1) + ' ' + qy.toFixed(1);
    }
    setAttr(S.stream, 'd', d);
    setAttr(S.streamh, 'd', d2);
    setAttr(S.stream, 'stroke-width', (5.6 - 1.6 * tail - 0.6 * seg(tm, T0, Te)).toFixed(2));
  } else {
    setAttr(S.stream, 'd', '');
    setAttr(S.streamh, 'd', '');
  }
  // foam head: builds near the top, overflows the letters, then bubbles pop one by one
  let H = 15 * seg(L, 0.72, 1) + 13 * eOut(seg(tm, Te - 200, Te + 380));
  if (tm > Te + 500) H = lerp(H, 5, eSine(seg(tm, Te + 500, Te + 3300)));
  if (H > 0.6) {
    let top = '',
      bot = '';
    for (const c of S.bandCols) {
      const x = c.x,
        s = sY + surf(x),
        lt = liquidIn(c.col, s),
        b = lt == null ? s : lt,
        th =
          lt == null
            ? 0
            : H * (0.62 + 0.2 * Math.sin(x * 0.19 + t * 0.8) + c.w) * (lt === c.t0 ? c.dm : 1);
      top += (top ? ' L' : 'M') + x + ' ' + (b - th).toFixed(1);
      bot = ' L' + x + ' ' + (b + (lt == null ? 0 : 3)).toFixed(1) + bot;
    }
    setAttr(S.band, 'd', top + bot + 'Z');
  } else setAttr(S.band, 'd', '');
  let pops = '';
  // foam bubbles: this frame's list first (bucket, x, y, size in device px), drawn only
  // when it differs from the last frame's (a settled foam stays as it is)
  const FL = S.foamL,
    ok = fitFoam(FL) && FL.atlas !== null,
    list = FL.next;
  let n = 0;
  for (const f of S.foam) {
    const popT = Te + 500 + f.pop * 2700;
    let sc = 1;
    const lt = liquidIn(f.col, sY + surf(f.x));
    if (f.dz > 0.28 && tm > popT) {
      sc = 1 - seg(tm, popT, popT + 130);
      const pa = seg(tm, popT, popT + 220);
      if (lt != null && pa > 0 && pa < 1) pops += circ(f.x, lt - f.dz * H, f.r * (1 + pa * 1.2));
    }
    const dk = lt != null && lt === f.t0 ? f.dm : 1;
    const r = H > 0.6 && lt != null ? f.r * sc * Math.min(1, H / 6 + 0.25) * (0.35 + 0.65 * dk) : 0;
    if (ok && r > 0 && lt != null) {
      // the sample's r (2 decimals) and cx, cy (1 decimal), in device px on the canvas
      const rpx = (Math.round(r * 100) / 100) * FL.s,
        i = Math.min(FL.cells.length / 2 - 1, Math.max(1, Math.round(rpx * 2))),
        k = rpx / (i / 2),
        d = FL.cells[2 * i + 1]! * k;
      const cx = (Math.round(f.x * 10) / 10 - FL.rx) * FL.s,
        cy = (Math.round((lt - f.dz * H * dk - f.r * 0.15 + 1) * 10) / 10 - FL.ry) * FL.s;
      list[n++] = i;
      list[n++] = cx - d / 2;
      list[n++] = cy - d / 2;
      list[n++] = d;
    }
  }
  const g = ok ? FL.g : null;
  if (g && !sameFoam(FL, n)) {
    const box = FL.box;
    if (FL.drew) g.clearRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
    FL.drew = n > 0;
    if (n) {
      box[0] = box[1] = Infinity;
      box[2] = box[3] = -Infinity;
      const atlas = FL.atlas!;
      for (let j = 0; j < n; j += 4) {
        const i = list[j]!,
          dx = list[j + 1]!,
          dy = list[j + 2]!,
          d = list[j + 3]!,
          size = FL.cells[2 * i + 1]!;
        g.drawImage(atlas, FL.cells[2 * i]!, 0, size, size, dx, dy, d, d);
        if (dx < box[0]) box[0] = dx;
        if (dy < box[1]) box[1] = dy;
        if (dx + d > box[2]) box[2] = dx + d;
        if (dy + d > box[3]) box[3] = dy + d;
      }
      // whole device px around what was drawn: the next change clears only this
      box[0] = Math.max(0, Math.floor(box[0]));
      box[1] = Math.max(0, Math.floor(box[1]));
      box[2] = Math.min(FL.cv.width, Math.ceil(box[2]));
      box[3] = Math.min(FL.cv.height, Math.ceil(box[3]));
      const [bx, by] = box,
        bw = box[2] - bx,
        bh = box[3] - by;
      // clip to the glyphs, as the sample's foam clip path does (within that box only)
      g.save();
      g.beginPath();
      g.rect(bx, by, bw, bh);
      g.clip();
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(FL.mask, bx, by, bw, bh, bx, by, bw, bh);
      g.restore();
    }
  }
  setAttr(S.popG, 'd', pops);
  return true;
}

/**
 * 酒液灌字 — a champagne bottle slides in and pours into glass letters: the stream sways,
 * droplets splash where it lands, the surface ripples with highlights and caustics, chains
 * of fine bubbles rise from the bottom, and near the top a foam head builds that hugs each
 * stroke's own top, overflows a little, then settles as bubbles pop one by one. The wine
 * keeps gently moving while on screen. Replay with `playKey` or `actionRef.replay()`.
 * Pauses off screen and in a hidden tab; under reduced motion the full glass shows at once.
 * The text is the SVG's accessible name; everything drawn is decorative.
 */
export const PourText = React.forwardRef<HTMLDivElement, PourTextProps>(
  (
    {
      text = '干杯',
      wine = 'champagne',
      colors,
      duration = 30,
      bubbles = 26,
      slosh = 6,
      foam = 18,
      backdrop = true,
      playKey,
      actionRef,
      onComplete,
      className,
      ...props
    },
    ref,
  ) => {
    const root = React.useRef<HTMLDivElement | null>(null);
    const svgRef = React.useRef<SVGSVGElement | null>(null);
    const frontRef = React.useRef<SVGSVGElement | null>(null);
    const foamRef = React.useRef<HTMLCanvasElement | null>(null);
    const [view] = React.useState<FoamView>(() => ({ w: 0, h: 0 }));
    const composed = useComposedRefs<HTMLDivElement | null>(root, ref);
    const u = useIds();
    const cfg = React.useRef<Cfg>({ duration, slosh });
    const built = React.useRef<Built | null>(null);
    const [scene] = React.useState<Scene>(() => ({
      render: (tm) => (built.current ? renderPour(built.current, cfg.current, tm) : false),
      end: () => endOf(cfg.current),
    }));
    const { player } = useStoryPlayer(root, scene, onComplete);
    React.useLayoutEffect(() => {
      cfg.current = { duration, slosh };
    });
    // the foam canvas follows the box (no layout reads while drawing)
    React.useEffect(() => {
      const r = root.current;
      if (!r || typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(([e]) => {
        if (!e) return;
        view.w = e.contentRect.width;
        view.h = e.contentRect.height;
        // a scene that is not running (reduced motion, seeked) redraws at the new size
        if (built.current && !player.playing) player.seek(player.t);
      });
      ro.observe(r);
      return () => ro.disconnect();
    }, [view, player]);

    const C = colors ?? WINES[wine] ?? WINES.champagne;
    const colorKey = C.join(',');
    React.useEffect(() => {
      const svg = svgRef.current,
        front = frontRef.current,
        foamCv = foamRef.current;
      if (!svg || !front || !foamCv) return;
      let live = true,
        cancel = () => {};
      void fontsReady().then(() => {
        if (!live) return;
        // measure, then build: two tasks
        cancel = queueBuild(() => {
          const m = measurePour(svg, text, bubbles);
          if (!m) {
            built.current = null;
            clear(svg);
            clear(front);
            foamCv.width = 0;
            player.play();
            return;
          }
          cancel = queueBuild(() => {
            built.current = buildPour(
              svg,
              front,
              foamCv,
              view,
              u,
              m,
              colorKey.split(',') as unknown as WineColors,
              foam,
            );
            player.play();
          });
        });
      });
      return () => {
        live = false;
        cancel();
        player.stop();
      };
    }, [player, view, u, text, colorKey, bubbles, foam, playKey]);

    React.useImperativeHandle(
      actionRef,
      () => ({ replay: () => player.play(), seek: (ms: number) => player.seek(ms) }),
      [player],
    );

    return (
      <div
        ref={composed}
        className={cn('aui-fx aui-fx-pour', className)}
        data-backdrop={backdrop ? '' : undefined}
        {...props}
      >
        <svg ref={svgRef} viewBox="0 0 640 320" role="img" aria-label={text || '干杯'} />
        <canvas ref={foamRef} className="aui-fx-pour-foam" aria-hidden="true" />
        <svg ref={frontRef} viewBox="0 0 640 320" aria-hidden="true" focusable="false" />
      </div>
    );
  },
);
PourText.displayName = 'PourText';
