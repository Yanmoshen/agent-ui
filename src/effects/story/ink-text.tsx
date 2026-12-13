import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { clamp, eIn, eIO, eOut, eSine, invEIO, lerp, mulberry, seg } from '../lib/timeline';
import { getStrokes as defaultGetStrokes, type StrokeData } from '../strokes';
import { useStoryPlayer, type Scene } from './player';
import { clear, el, fontsReady, grad, KAI, queueBuild, setAttr, useIds, type Ids } from './svg';

/** Handle for InkText's `actionRef`. */
export interface InkTextActions {
  /** Write it again from a blank page. */
  replay(): void;
  /** Draw moment `ms` and stop there (tests, stills). */
  seek(ms: number): void;
}

export interface InkTextProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The characters to write (best with 1–4). Default 流金. */
  text?: string;
  /** Brush pace, 4 (quick) – 20 (slow). Default 9. */
  duration?: number;
  /** How far the ink bleeds into the paper, 0–20. Default 10. */
  bleed?: number;
  /** Gild the dried ink with gold leaf, then sweep a sheen across it. Default true. */
  gild?: boolean;
  /**
   * Stroke-order data for one character, or null to blot the whole glyph instead. Default:
   * the bundled data (`agent-ui/effects/strokes`), which loads only the chunk it needs.
   */
  getStrokes?: (char: string) => Promise<StrokeData | null> | StrokeData | null;
  /** Paint the paper behind the ink. Default true. */
  backdrop?: boolean;
  /** Change to write again. */
  playKey?: React.Key;
  /** Receives `{ replay, seek }`. */
  actionRef?: React.Ref<InkTextActions>;
  /** Called when the writing (and the gilding) has finished (at once under reduced motion). */
  onComplete?: () => void;
}

interface Cfg {
  gild: boolean;
  bleed: number;
}

type Pt = readonly [number, number];
type InkStroke =
  | { fb: true; c: SVGCircleElement; R: number; s: number; d: number; a: Pt; b: Pt }
  | {
      fb?: false;
      i: number;
      med: [number, number][];
      cum: number[];
      len: number;
      halo: SVGPathElement;
      ink: SVGPathElement;
      wet: SVGPathElement;
      s: number;
      d: number;
      lp?: string;
    };

interface Built {
  strokes: InkStroke[];
  toRoot: (i: number, p: Pt) => [number, number];
  brush: SVGGElement;
  hair: SVGGElement;
  shadow: SVGEllipseElement;
  wetL: SVGGElement;
  haloL: SVGGElement;
  leaf: SVGGElement;
  revealP: SVGPolygonElement;
  sheen: SVGRectElement;
  frag: SVGPathElement;
  fragG: SVGPathElement;
  frags: { x0: number; y0: number; w: number; h: number; ph: number; vx: number; spin: number }[];
  Tw: number;
  Tg: number;
  top: number;
  bot: number;
  sk: number;
  L: number;
  Rt: number;
}

/** Builds the ink, halo, wet shine, gold layer, brush and leaf (the sample's I.build). */
function buildInk(
  svg: SVGSVGElement,
  u: Ids,
  chars: string[],
  data: (StrokeData | null)[],
  bleedProp: number,
  gild: boolean,
  pace: number,
): Built {
  clear(svg);
  const n = chars.length,
    S = Math.min(150, 560 / (n * 1.05)),
    gap = S * 1.05,
    X0 = 320 - (n * gap) / 2 + (gap - S) / 2,
    yTop = (260 - S) / 2 - 2;
  const sc = S / 1024,
    cT = (i: number) =>
      `translate(${X0 + i * gap} ${yTop}) scale(${sc}) translate(0 900) scale(1 -1)`;
  const toRoot = (i: number, p: Pt): [number, number] => [
    X0 + i * gap + p[0] * sc,
    yTop + (900 - p[1]) * sc,
  ];
  const L = X0 - 10,
    Rt = X0 + (n - 1) * gap + S + 10,
    bleed = bleedProp / 10;
  const defs = el('defs', {}, svg);
  const fi = (id: string, pad = '-20%') =>
    el('filter', { id: u(id), x: pad, y: pad, width: '140%', height: '140%' }, defs);
  let f = fi('ink');
  el(
    'feTurbulence',
    { type: 'fractalNoise', baseFrequency: '.07', numOctaves: 3, seed: 5, result: 'n' },
    f,
  );
  el(
    'feDisplacementMap',
    {
      in: 'SourceGraphic',
      in2: 'n',
      scale: 2 + bleed * 2.2,
      xChannelSelector: 'R',
      yChannelSelector: 'G',
      result: 'r',
    },
    f,
  );
  el('feGaussianBlur', { in: 'r', stdDeviation: 0.45, result: 's' }, f);
  el('feMorphology', { in: 's', operator: 'erode', radius: 1.4, result: 'e' }, f);
  el('feComposite', { in: 's', in2: 'e', operator: 'out', result: 'ring' }, f);
  el('feFlood', { 'flood-color': '#000', 'flood-opacity': 0.55, result: 'k' }, f);
  el('feComposite', { in: 'k', in2: 'ring', operator: 'in', result: 'rk' }, f);
  const m = el('feMerge', {}, f);
  el('feMergeNode', { in: 's' }, m);
  el('feMergeNode', { in: 'rk' }, m);
  f = fi('halo', '-30%');
  el(
    'feTurbulence',
    { type: 'fractalNoise', baseFrequency: '.045', numOctaves: 2, seed: 9, result: 'n' },
    f,
  );
  el(
    'feDisplacementMap',
    {
      in: 'SourceGraphic',
      in2: 'n',
      scale: 6 + bleed * 7,
      xChannelSelector: 'R',
      yChannelSelector: 'G',
      result: 'r',
    },
    f,
  );
  el('feGaussianBlur', { in: 'r', stdDeviation: 1.8 + bleed * 1.2 }, f);
  f = fi('rough');
  el(
    'feTurbulence',
    { type: 'fractalNoise', baseFrequency: '.07', numOctaves: 3, seed: 5, result: 'n' },
    f,
  );
  el(
    'feDisplacementMap',
    {
      in: 'SourceGraphic',
      in2: 'n',
      scale: 2 + bleed * 2.2,
      xChannelSelector: 'R',
      yChannelSelector: 'G',
    },
    f,
  );
  f = fi('foil', '-5%');
  el('feGaussianBlur', { in: 'SourceAlpha', stdDeviation: 1.5, result: 'b' }, f);
  const sp = el(
    'feSpecularLighting',
    {
      in: 'b',
      surfaceScale: 3.2,
      specularConstant: 1.1,
      specularExponent: 22,
      'lighting-color': '#FFF3CC',
      result: 'sp',
    },
    f,
  );
  el('feDistantLight', { azimuth: 235, elevation: 40 }, sp);
  el('feComposite', { in: 'sp', in2: 'SourceAlpha', operator: 'in', result: 'spi' }, f);
  el(
    'feComposite',
    { in: 'SourceGraphic', in2: 'spi', operator: 'arithmetic', k1: 0, k2: 1, k3: 0.8, k4: 0 },
    f,
  );
  grad(defs, u('goldg'), { gradientUnits: 'userSpaceOnUse', x1: L, x2: Rt, y1: 0, y2: 0 }, [
    [0, '#F3D58A'],
    [0.3, '#E8BC55'],
    [0.6, '#D9A23A'],
    [0.82, '#B9861E'],
    [1, '#8F6410'],
  ]);
  grad(defs, u('leaf'), {}, [
    [0, '#B9861E'],
    [0.25, '#F3D58A'],
    [0.45, '#FFF4D0'],
    [0.62, '#E8BC55'],
    [1, '#B9861E'],
  ]);
  grad(defs, u('sheen'), { gradientUnits: 'userSpaceOnUse', x1: -70, x2: 70, y1: 0, y2: 0 }, [
    [0, '#FFF8E0', 0],
    [0.5, '#FFF8E0', 0.95],
    [1, '#FFF8E0', 0],
  ]);
  grad(defs, u('hair'), { x1: 0, y1: 1, x2: 0, y2: 0 }, [
    [0, '#0B0806'],
    [0.45, '#1E1610'],
    [1, '#6B5338'],
  ]);
  grad(defs, u('ferrule'), {}, [
    [0, '#6E4C0C'],
    [0.4, '#F3D58A'],
    [0.6, '#C99426'],
    [1, '#5A3E08'],
  ]);
  grad(defs, u('bamboo'), {}, [
    [0, '#A88A45'],
    [0.35, '#F1E2B0'],
    [0.6, '#D9C27F'],
    [1, '#93763A'],
  ]);
  // gold layer mask = the stroke shapes (roughened like the ink), revealed by the passing leaf
  const strokesMask = el(
    'mask',
    { id: u('strokes'), maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 640, height: 260 },
    defs,
  );
  const smG = el('g', { filter: `url(#${u('rough')})`, fill: '#fff' }, strokesMask);
  const reveal = el(
    'mask',
    { id: u('reveal'), maskUnits: 'userSpaceOnUse', x: -200, y: 0, width: 1100, height: 260 },
    defs,
  );
  const revealP = el('polygon', { fill: '#fff', points: '' }, reveal);
  const haloL = el('g', { filter: `url(#${u('halo')})`, opacity: 1 }, svg);
  const inkL = el('g', { filter: `url(#${u('ink')})` }, svg);
  const wetL = el('g', {}, svg);
  const goldW = el('g', { mask: `url(#${u('reveal')})`, opacity: gild ? 1 : 0 }, svg);
  el(
    'rect',
    {
      x: 0,
      y: 0,
      width: 640,
      height: 260,
      fill: `url(#${u('goldg')})`,
      mask: `url(#${u('strokes')})`,
    },
    el('g', { filter: `url(#${u('foil')})` }, goldW),
  );
  const sheen = el(
    'rect',
    {
      x: -70,
      y: 0,
      width: 140,
      height: 260,
      fill: `url(#${u('sheen')})`,
      mask: `url(#${u('strokes')})`,
      opacity: 0,
    },
    goldW,
  );
  const strokes: InkStroke[] = [],
    speed = pace / 9;
  let tt = 380;
  chars.forEach((ch, i) => {
    const d = data[i];
    const hG = el('g', { transform: cT(i) }, haloL),
      iG = el('g', { transform: cT(i) }, inkL),
      wG = el('g', { transform: cT(i) }, wetL),
      mG = el('g', { transform: cT(i) }, smG);
    if (!d) {
      // fallback: the whole glyph blots open from the centre
      const cx = X0 + i * gap + S / 2,
        cy = yTop + S / 2,
        t2 = {
          x: cx,
          y: yTop + S * 0.86,
          'font-size': S * 0.92,
          'font-family': KAI,
          'font-weight': 700,
          'text-anchor': 'middle',
        };
      const mk2 = el(
        'mask',
        { id: u('fb' + i), maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 640, height: 260 },
        defs,
      );
      const c = el(
        'circle',
        { cx: cx - S * 0.2, cy: cy - S * 0.2, r: 0, fill: '#fff' },
        el('g', { filter: `url(#${u('halo')})` }, mk2),
      );
      el('text', { ...t2, fill: '#2A2119', mask: `url(#${u('fb' + i)})` }, inkL).textContent = ch;
      el(
        'text',
        { ...t2, fill: '#3B2E21', opacity: 0.2, mask: `url(#${u('fb' + i)})` },
        haloL,
      ).textContent = ch;
      el('text', { ...t2, fill: '#fff' }, strokesMask).textContent = ch;
      const dur = 700 * speed;
      strokes.push({
        fb: true,
        c,
        R: S * 0.95,
        s: tt,
        d: dur,
        a: [cx - S * 0.3, cy - S * 0.3],
        b: [cx + S * 0.3, cy + S * 0.3],
      });
      tt += dur + 260;
      return;
    }
    d.medians.forEach((med, j) => {
      const id = u(`c${i}_${j}`);
      el('path', { d: d.strokes[j]! }, el('clipPath', { id }, defs));
      el('path', { d: d.strokes[j]! }, mG);
      const md = 'M' + med.map((p) => p.join(' ')).join(' L');
      let len = 0;
      const cum = [0];
      for (let k = 1; k < med.length; k++) {
        len += Math.hypot(med[k]![0] - med[k - 1]![0], med[k]![1] - med[k - 1]![1]);
        cum.push(len);
      }
      const dash = {
        pathLength: 1,
        'stroke-dasharray': '1 1',
        'stroke-dashoffset': 1,
        fill: 'none',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      };
      const halo = el(
        'path',
        { d: md, stroke: '#3B2E21', 'stroke-width': 120, opacity: 0.1, ...dash },
        hG,
      );
      const ink = el(
        'path',
        { d: md, stroke: '#2A2119', 'stroke-width': 200, 'clip-path': `url(#${id})`, ...dash },
        iG,
      );
      const wet = el(
        'path',
        {
          d: md,
          stroke: '#fff',
          'stroke-width': 44,
          opacity: 0.2,
          transform: 'translate(-14 16)',
          ...dash,
        },
        el('g', { 'clip-path': `url(#${id})` }, wG),
      );
      const dur = (70 + len * 0.22) * speed;
      strokes.push({ i, med, cum, len, halo, ink, wet, s: tt, d: dur });
      tt += dur * 0.92 + 55 * speed;
    });
    tt += 220 * speed;
  });
  // the brush
  const shadow = el('ellipse', { rx: 10, ry: 3.4, fill: 'rgba(40,28,10,.28)' }, svg);
  const brush = el('g', {}, svg),
    hair = el('g', {}, brush);
  el(
    'path',
    { d: 'M0 0 C-4 -8 -8.5 -22 -8 -40 L8 -40 C8.5 -22 4 -8 0 0 Z', fill: `url(#${u('hair')})` },
    hair,
  );
  el(
    'path',
    {
      d: 'M-2.5 -7 C-3.5 -17 -4.5 -29 -4 -38',
      stroke: 'rgba(255,255,255,.22)',
      'stroke-width': 1,
      fill: 'none',
    },
    hair,
  );
  el(
    'rect',
    { x: -8.5, y: -53, width: 17, height: 14, rx: 2, fill: `url(#${u('ferrule')})` },
    brush,
  );
  el(
    'rect',
    { x: -6.5, y: -178, width: 13, height: 127, rx: 4, fill: `url(#${u('bamboo')})` },
    brush,
  );
  [-102, -150].forEach((y) =>
    el('rect', { x: -7, y, width: 14, height: 3, rx: 1.5, fill: '#B89A55' }, brush),
  );
  el('rect', { x: -6.5, y: -180, width: 13, height: 6, rx: 3, fill: '#8F6410' }, brush);
  el(
    'circle',
    { cx: 0, cy: -186, r: 3.4, fill: 'none', stroke: '#8F6410', 'stroke-width': 1.4 },
    brush,
  );
  // the gold leaf sheet and its loose fragments
  const top = yTop - 22,
    bot = yTop + S + 22,
    W = 200,
    sk = 46;
  const edge: [number, number][] = [];
  const Rr = mulberry(21);
  for (let k = 0; k <= 8; k++)
    edge.push([lerp(-sk, 0, k / 8) + (k % 8 ? (Rr() - 0.5) * 9 : 0), lerp(bot, top, k / 8)]);
  const leafPts = [...edge, [W, top] as const, [W - sk, bot] as const]
    .map((p) => p.map((v) => v.toFixed(1)).join(','))
    .join(' ');
  const leaf = el('g', { opacity: 0 }, svg);
  el('polygon', { points: leafPts, fill: 'rgba(60,40,10,.18)', transform: 'translate(7 9)' }, leaf);
  el('polygon', { points: leafPts, fill: `url(#${u('leaf')})`, opacity: 0.95 }, leaf);
  for (let k = 0; k < 16; k++) {
    const x = Rr() * W * 0.9,
      y = lerp(top, bot, Rr());
    el(
      'path',
      {
        d: `M${x} ${y} l${8 + Rr() * 30} ${(Rr() - 0.5) * 10}`,
        stroke: Rr() > 0.5 ? 'rgba(255,250,230,.6)' : 'rgba(110,76,12,.3)',
        'stroke-width': 0.7,
        fill: 'none',
      },
      leaf,
    );
  }
  const frag = el('path', { fill: '#E8BC55' }, svg),
    fragG = el('path', { fill: '#FFF6D6' }, svg);
  const frags = [...Array(30)].map(() => ({
    x0: lerp(L, Rt, Rr()),
    y0: lerp(top + 10, bot - 10, Rr()),
    w: 3 + Rr() * 5,
    h: 2 + Rr() * 4,
    ph: Rr() * 6,
    vx: 10 + Rr() * 34,
    spin: 2 + Rr() * 5,
  }));
  const Tw = tt,
    Tg = Tw + 800;
  return {
    strokes,
    toRoot,
    brush,
    hair,
    shadow,
    wetL,
    haloL,
    leaf,
    revealP,
    sheen,
    frag,
    fragG,
    frags,
    Tw,
    Tg,
    top,
    bot,
    sk,
    L,
    Rt,
  };
}

const endOf = (I: Built | null) => (I ? I.Tg : 0) + 2800;

/** Draws moment `tm` (the sample's I.render). */
function renderInk(I: Built, cfg: Cfg, tm: number) {
  const st = I.strokes;
  const gilding = cfg.gild,
    bleed = cfg.bleed / 10;
  let tip: [number, number] | null = null,
    lift = 1;
  for (let k = 0; k < st.length; k++) {
    const s = st[k]!,
      p = clamp((tm - s.s) / s.d);
    if (s.fb) {
      setAttr(s.c, 'r', (s.R * eOut(p)).toFixed(1));
      if (p > 0 && p < 1) {
        tip = [lerp(s.a[0], s.b[0], p), lerp(s.a[1], s.b[1], p)];
        lift = 0;
      }
      continue;
    }
    const off = (1 - p).toFixed(4);
    if (s.lp !== off) {
      setAttr(s.ink, 'stroke-dashoffset', off);
      setAttr(s.wet, 'stroke-dashoffset', off);
      setAttr(s.halo, 'stroke-dashoffset', (1 - clamp((tm - s.s - 40) / s.d)).toFixed(4));
      s.lp = off;
    }
    setAttr(
      s.halo,
      'stroke-width',
      (120 + 120 * bleed * eOut(seg(tm, s.s, s.s + s.d + 1500))).toFixed(0),
    );
    if (p > 0 && p < 1) {
      const target = p * s.len;
      let q = 1;
      while (q < s.cum.length - 1 && s.cum[q]! < target) q++;
      const f = (target - s.cum[q - 1]!) / (s.cum[q]! - s.cum[q - 1]! || 1);
      tip = I.toRoot(s.i, [
        lerp(s.med[q - 1]![0], s.med[q]![0], f),
        lerp(s.med[q - 1]![1], s.med[q]![1], f),
      ]);
      lift = 0;
    }
  }
  // brush between strokes: lift, glide in an arc, land
  const start = (s: InkStroke) => (s.fb ? s.a : I.toRoot(s.i, s.med[0]!)),
    finish = (s: InkStroke) => (s.fb ? s.b : I.toRoot(s.i, s.med[s.med.length - 1]!));
  if (!tip && st.length) {
    const nextIdx = st.findIndex((s) => tm < s.s);
    if (nextIdx === 0) {
      const a = start(st[0]!),
        k = eOut(seg(tm, 0, 380));
      tip = [lerp(a[0] + 160, a[0], k), lerp(a[1] - 140, a[1], k) - 14 * Math.sin(Math.PI * k)];
      lift = 1 - k * 0.7;
    } else if (nextIdx > 0) {
      const pv = st[nextIdx - 1]!,
        nx = st[nextIdx]!,
        a = finish(pv),
        b = start(nx),
        k = eSine(seg(tm, pv.s + pv.d, nx.s));
      tip = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 16 * Math.sin(Math.PI * k)];
      lift = Math.sin(Math.PI * k);
    } else {
      const a = finish(st[st.length - 1]!),
        k = eIn(seg(tm, I.Tw - 120, I.Tw + 420));
      tip = [a[0] + 200 * k, a[1] - 190 * k];
      lift = 1;
    }
  }
  tip ??= [320, -200];
  setAttr(
    I.brush,
    'transform',
    `translate(${tip[0].toFixed(1)} ${(tip[1] - lift * 6).toFixed(1)}) rotate(${(16 + lift * 6).toFixed(1)})`,
  );
  setAttr(
    I.hair,
    'transform',
    `scale(${(1 + (1 - lift) * 0.08).toFixed(3)} ${(1 - (1 - lift) * 0.1).toFixed(3)})`,
  );
  setAttr(I.shadow, 'cx', (tip[0] + 6 + lift * 8).toFixed(1));
  setAttr(I.shadow, 'cy', (tip[1] + 3 + lift * 5).toFixed(1));
  setAttr(I.shadow, 'opacity', (tm > I.Tw + 300 ? 0 : 0.9 - lift * 0.55).toFixed(2));
  setAttr(I.shadow, 'rx', (8 + lift * 7).toFixed(1));
  // drying: the wet shine fades, the halo settles
  setAttr(I.wetL, 'opacity', (1 - seg(tm, I.Tw, I.Tw + 1000)).toFixed(3));
  // gilding
  if (gilding) {
    const g = eIO(seg(tm, I.Tg, I.Tg + 1500)),
      x = lerp(I.L - 240, I.Rt + 60, g);
    setAttr(I.leaf, 'opacity', g > 0 && g < 1 ? '1' : '0');
    setAttr(I.leaf, 'transform', `translate(${x.toFixed(1)} 0)`);
    const ex = g <= 0 ? -400 : g >= 1 ? 2000 : x + 4;
    setAttr(
      I.revealP,
      'points',
      `-200,${I.top - 20} ${ex},${I.top - 20} ${ex - I.sk - 6},${I.bot + 20} -200,${I.bot + 20}`,
    );
    setAttr(I.haloL, 'opacity', (1 - 0.5 * g).toFixed(3));
    let d1 = '',
      d2 = '';
    for (const fr of I.frags) {
      const gg = clamp((fr.x0 - (I.L - 240)) / (I.Rt + 60 - (I.L - 240))),
        b = I.Tg + 1500 * invEIO(gg),
        a = (tm - b) / 1000;
      if (a < 0 || a > 1.7) continue;
      const px = fr.x0 + fr.vx * a + 7 * Math.sin(4 * a + fr.ph),
        py = fr.y0 + 26 * a + 90 * a * a;
      const flip = Math.cos(fr.spin * a * 3 + fr.ph),
        rot = fr.ph + fr.spin * a,
        w = fr.w * Math.max(0.15, Math.abs(flip)),
        h = fr.h,
        c = Math.cos(rot),
        s = Math.sin(rot);
      const q = (
        [
          [-w, -h],
          [w, -h * 0.6],
          [w * 0.8, h],
          [-w * 0.7, h * 0.8],
        ] as const
      ).map(([uu, v]) => (px + uu * c - v * s).toFixed(1) + ' ' + (py + uu * s + v * c).toFixed(1));
      const path = 'M' + q.join(' L') + 'Z';
      if (a > 1.2 && ((a * 10) | 0) % 2) continue; // flicker out
      if (flip > 0.82) d2 += path;
      else d1 += path;
    }
    setAttr(I.frag, 'd', d1);
    setAttr(I.fragG, 'd', d2);
    const sh = seg(tm, I.Tg + 1500, I.Tg + 2500);
    setAttr(I.sheen, 'opacity', sh > 0 && sh < 1 ? '1' : '0');
    setAttr(I.sheen, 'x', (lerp(I.L - 80, I.Rt + 80, eIO(sh)) - 70).toFixed(1));
  } else {
    setAttr(I.leaf, 'opacity', '0');
    setAttr(I.revealP, 'points', '');
  }
  return tm < endOf(I);
}

/**
 * 墨迹晕开字 — a brush writes the characters in their real stroke order: ink is heavier where
 * the brush lands and darker at the edges, water bleeds a soft halo into the paper; the ink
 * dries, a sheet of gold leaf sweeps across and gilds it, loose flakes drift down, and a
 * last sheen passes over the gold. Stroke order for about 9,500 characters ships with the
 * library and loads per chunk; characters without data (rare ones, Latin) blot open whole.
 * Pauses off screen and in a hidden tab; under reduced motion the finished characters show
 * at once. The text is the SVG's accessible name; everything drawn is decorative.
 */
export const InkText = React.forwardRef<HTMLDivElement, InkTextProps>(
  (
    {
      text = '流金',
      duration = 9,
      bleed = 10,
      gild = true,
      getStrokes = defaultGetStrokes,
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
    const composed = useComposedRefs<HTMLDivElement | null>(root, ref);
    const u = useIds();
    const cfg = React.useRef<Cfg>({ gild, bleed });
    const built = React.useRef<Built | null>(null);
    const [scene] = React.useState<Scene>(() => ({
      render: (tm) => (built.current ? renderInk(built.current, cfg.current, tm) : false),
      end: () => endOf(built.current),
    }));
    const { player } = useStoryPlayer(root, scene, onComplete);
    React.useLayoutEffect(() => {
      cfg.current = { gild, bleed };
    });
    const loader = React.useRef(getStrokes);
    React.useLayoutEffect(() => {
      loader.current = getStrokes;
    });

    React.useEffect(() => {
      const svg = svgRef.current;
      if (!svg) return;
      let live = true,
        cancel = () => {};
      const chars = [...(text || '金')];
      void Promise.all([
        fontsReady(),
        Promise.all(
          chars.map((c) =>
            Promise.resolve()
              .then(() => loader.current(c))
              .catch(() => null),
          ),
        ),
      ]).then(([, data]) => {
        if (!live) return;
        cancel = queueBuild(() => {
          built.current = buildInk(svg, u, chars, data, bleed, gild, duration);
          player.play();
        });
      });
      return () => {
        live = false;
        cancel();
        player.stop();
      };
    }, [player, u, text, bleed, gild, duration, playKey]);

    React.useImperativeHandle(
      actionRef,
      () => ({ replay: () => player.play(), seek: (ms: number) => player.seek(ms) }),
      [player],
    );

    return (
      <div
        ref={composed}
        className={cn('aui-fx aui-fx-ink', className)}
        data-backdrop={backdrop ? '' : undefined}
        {...props}
      >
        <svg ref={svgRef} viewBox="0 0 640 260" role="img" aria-label={text || '金'} />
      </div>
    );
  },
);
InkText.displayName = 'InkText';
