import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import {
  circ,
  clamp,
  eBack,
  eIn,
  eOut,
  eSine,
  hash,
  lerp,
  mulberry,
  seg,
  star4,
} from '../lib/timeline';
import { useStoryPlayer, type Scene } from './player';
import { clear, el, grad, setAttr, useIds, type Ids } from './svg';

export interface ChampagneProgressProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'children'
> {
  /** Progress, 0–100 (controlled). */
  value: number;
  /** Shown above the bar at the left, and the progress bar's accessible name. */
  label?: React.ReactNode;
  /** Shown instead of `label` once the bar is full. Default `label`. */
  completeLabel?: React.ReactNode;
  /** Bubble chains rising in the wine, 0–30. Default 16. */
  bubbles?: number;
  /** Slosh of the wine's front edge, 0–10. Default 6. */
  slosh?: number;
  /** Called once when the wine reaches 100% and the cork pops (at once under reduced motion). */
  onComplete?: () => void;
}

interface Cfg {
  target: number;
  bubbles: number;
  slosh: number;
  reduced: boolean;
}

interface Tick {
  p: number;
  x: number;
  lit: SVGPathElement;
  flashAt: number;
  star: SVGPathElement;
}

/** The bar's moving state (the sample's B). */
interface Bar {
  W: number;
  H: number;
  x: number;
  v: number;
  fullAt: number | null;
  last: number;
  prevX: number;
  shown: number;
  lcp: SVGPathElement;
  caus: { e: SVGEllipseElement; ph: number; sp: number; y: number }[];
  bub: SVGPathElement;
  bubh: SVGPathElement;
  froth: { e: SVGCircleElement; dx: number; y: number; r: number; ph: number }[];
  ticks: Tick[];
  drip: SVGPathElement;
  dripI: SVGPathElement;
  plumeE: SVGPathElement;
  plume: SVGPathElement;
  plumeB: SVGPathElement;
  plumeH: SVGPathElement;
  foamPts: { a: number; d: number; r: number; ph: number; del: number; ring: boolean }[];
  drips: { dx: number; len: number; del: number }[];
  cork: SVGGElement;
  sparks: SVGPathElement;
  chains: { x: number; int: number; v: number; ph: number }[];
}

/** Builds the glass trough at width W (the sample's B.build). */
function buildBar(svg: SVGSVGElement, u: Ids, W: number, H: number, x: number): Bar {
  const R = mulberry(5);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  clear(svg);
  const defs = el('defs', {}, svg);
  el('rect', { width: W, height: H, rx: 13 }, el('clipPath', { id: u('tube') }, defs));
  const lcp = el('path', {}, el('clipPath', { id: u('lc') }, defs));
  grad(defs, u('liq'), { gradientUnits: 'userSpaceOnUse', x1: 0, x2: W, y1: 0, y2: 0 }, [
    [0, '#F9E6AE'],
    [0.3, '#EDC765'],
    [0.6, '#D9A23A'],
    [0.82, '#B9861E'],
    [1, '#8F6410'],
  ]);
  grad(defs, u('vol'), { x1: 0, y1: 0, x2: 0, y2: 1 }, [
    [0, '#fff', 0.45],
    [0.25, '#fff', 0],
    [0.62, '#000', 0],
    [1, '#3a2500', 0.3],
  ]);
  grad(
    defs,
    u('caus'),
    {},
    [
      [0, '#FFFBEA', 0.55],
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
  grad(defs, u('cap'), { x1: 0, y1: 0, x2: 0, y2: 1 }, [
    [0, '#FBEBB8'],
    [0.28, '#D9A23A'],
    [0.55, '#7A5208'],
    [0.75, '#C99426'],
    [1, '#5A3E08'],
  ]);
  grad(defs, u('hl'), { x1: 0, y1: 0, x2: 0, y2: 1 }, [
    [0, '#fff', 0.85],
    [1, '#fff', 0],
  ]);
  grad(defs, u('cork'), { x1: 0, y1: 0, x2: 0, y2: 1 }, [
    [0, '#C9A06A'],
    [0.5, '#A47A45'],
    [1, '#6E4C28'],
  ]);
  const tube = el('g', { 'clip-path': `url(#${u('tube')})` }, svg);
  el('rect', { width: W, height: H, class: 'aui-fx-bar-back' }, tube);
  el('rect', { x: 0, y: 0, width: W, height: 5, fill: 'rgba(0,0,0,.08)' }, tube);
  const liq = el('g', { 'clip-path': `url(#${u('lc')})` }, tube);
  el('rect', { width: W, height: H, fill: `url(#${u('liq')})` }, liq);
  el('rect', { width: W, height: H, fill: `url(#${u('vol')})` }, liq);
  const caus = [0, 1, 2, 3].map(() => ({
    e: el('ellipse', { rx: 30 + R() * 30, ry: 4 + R() * 4, fill: `url(#${u('caus')})` }, liq),
    ph: R() * W,
    sp: 14 + R() * 18,
    y: 12 + R() * (H - 24),
  }));
  const bub = el(
    'path',
    { fill: 'rgba(255,253,240,.18)', stroke: 'rgba(255,255,255,.7)', 'stroke-width': 0.5 },
    liq,
  );
  const bubh = el('path', { fill: '#fff' }, liq);
  const froth = [...Array(24)].map(() => ({
    e: el(
      'circle',
      {
        fill: `url(#${u('foam')})`,
        stroke: 'rgba(190,140,40,.32)',
        'stroke-width': 0.5,
        r: 0,
      },
      tube,
    ),
    dx: -1 - R() * 12,
    y: 3 + R() * (H - 6),
    r: 1.4 + R() * 3.2,
    ph: R() * 6,
  }));
  const ticks: Tick[] = [0.25, 0.5, 0.75].map((p) => {
    const x = p * W,
      d = `M${x} 5 v6 M${x} ${H - 11} v6`;
    el(
      'path',
      { d, stroke: 'rgba(70,52,12,.3)', 'stroke-width': 1.2, 'stroke-linecap': 'round' },
      tube,
    );
    return {
      p,
      x,
      lit: el(
        'path',
        { d, stroke: '#FFF8DE', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: 0 },
        tube,
      ),
      flashAt: -1e9,
    } as Tick;
  });
  el(
    'rect',
    { x: 12, y: 3, width: W - 24, height: 9, rx: 4.5, fill: `url(#${u('hl')})`, opacity: 0.8 },
    tube,
  );
  el(
    'rect',
    { x: 16, y: H - 4.6, width: W - 32, height: 1.4, rx: 0.7, fill: '#fff', opacity: 0.4 },
    tube,
  );
  for (let i = 0; i < 18; i++) {
    const x = 16 + R() * (W - 32),
      y = 14 + R() * (H - 24),
      r = 0.6 + R() * 1.2;
    el('circle', { cx: x, cy: y + r * 0.5, r, fill: 'rgba(60,40,5,.12)' }, tube);
    el('circle', { cx: x, cy: y, r, fill: 'rgba(255,255,255,.55)' }, tube);
    el('circle', { cx: x - r * 0.3, cy: y - r * 0.35, r: r * 0.3, fill: '#fff' }, tube);
  }
  [0, W - 11].forEach((x, i) => {
    el('rect', { x, y: 0, width: 11, height: H, fill: `url(#${u('cap')})` }, tube);
    [3, 6.5].forEach((o) =>
      el('rect', { x: x + o, y: 0, width: 1, height: H, fill: 'rgba(255,248,220,.45)' }, tube),
    );
    el('rect', { x: i ? x : x + 10, y: 0, width: 1.2, height: H, fill: 'rgba(60,40,5,.35)' }, tube);
  });
  ticks.forEach(
    (k) => (k.star = el('path', { d: star4(0, 0, 10), fill: '#FFF8DE', opacity: 0 }, svg)),
  );
  // foam that gushes out of the bottle mouth (right end) when the cork pops, then settles into a small head with drips
  grad(defs, u('foam2'), { x1: 0, y1: 0, x2: 0, y2: 1 }, [
    [0, '#FFFFFF'],
    [0.6, '#FFF6DE'],
    [1, '#EFD9A0'],
  ]);
  const drip = el(
    'path',
    {
      fill: 'none',
      stroke: 'rgba(190,140,40,.38)',
      'stroke-width': 4.4,
      'stroke-linecap': 'round',
    },
    svg,
  );
  const dripI = el(
    'path',
    { fill: 'none', stroke: '#FFF4DA', 'stroke-width': 3.2, 'stroke-linecap': 'round' },
    svg,
  );
  const plumeE = el('path', { fill: 'rgba(190,140,40,.35)' }, svg);
  const plume = el('path', { fill: `url(#${u('foam2')})` }, svg);
  const plumeB = el(
    'path',
    { fill: 'none', stroke: 'rgba(190,140,40,.4)', 'stroke-width': 0.55 },
    svg,
  );
  const plumeH = el('path', { fill: '#fff' }, svg);
  const foamPts = [...Array(44)].map(() => ({
    a: lerp(-1.2, 0.45, R()),
    d: Math.sqrt(R()),
    r: 2.2 + R() * 3.8,
    ph: R() * 6,
    del: R() * 140,
    ring: R() < 0.6,
  }));
  const cork = el('g', {}, svg);
  el('rect', { x: -2, y: -8.5, width: 15, height: 17, rx: 4, fill: `url(#${u('cork')})` }, cork);
  for (let i = 0; i < 6; i++)
    el('circle', { cx: 1 + R() * 10, cy: -6 + R() * 12, r: 0.6, fill: 'rgba(60,35,10,.5)' }, cork);
  el('rect', { x: 9, y: -10, width: 10, height: 20, rx: 3.5, fill: `url(#${u('cap')})` }, cork);
  el(
    'path',
    { d: 'M9 -6 L3 0 L9 6 M14 -9 L14 9', stroke: '#7A5208', 'stroke-width': 0.9, fill: 'none' },
    cork,
  );
  const sparks = el(
    'path',
    { stroke: '#F3D58A', 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none' },
    svg,
  );
  const chains: Bar['chains'] = [];
  for (let cx = 18 + R() * 16; cx < W - 16; cx += 22 + R() * 24)
    chains.push({ x: cx, int: 170 + R() * 230, v: 15 + R() * 12, ph: R() * 600 });
  return {
    W,
    H,
    x,
    v: 0,
    fullAt: null,
    last: 0,
    prevX: x,
    shown: -1,
    lcp,
    caus,
    bub,
    bubh,
    froth,
    ticks,
    drip,
    dripI,
    plumeE,
    plume,
    plumeB,
    plumeH,
    foamPts,
    drips: [],
    cork,
    sparks,
    chains,
  };
}

/** Draws moment `tm` (the sample's B.render); `onFull` when the cork pops. */
function renderBar(
  B: Bar,
  cfg: Cfg,
  tm: number,
  onValue: (p: number) => void,
  onFull: (full: boolean) => void,
) {
  const dt = Math.min(0.05, Math.max(0, (tm - B.last) / 1000));
  B.last = tm;
  const target = cfg.target;
  if (cfg.reduced) {
    B.x = target;
    B.v = 0;
  } else {
    const a = 80 * (target - B.x) - 13 * B.v;
    B.v += a * dt;
    B.x = clamp(B.x + B.v * dt);
    if (B.x >= 1 && B.v > 0) B.v *= -0.25;
  }
  const W = B.W,
    H = B.H,
    t = tm / 1000,
    sl = cfg.slosh / 6,
    nb = cfg.bubbles / 16;
  const tilt =
    clamp(B.v * 46 * sl, -15, 15) +
    Math.sin(t * 9) * Math.min(3.5, Math.abs(B.v) * 25) * sl +
    Math.sin(t * 2.1) * 0.8 * sl;
  const fx = B.x * W;
  setAttr(
    B.lcp,
    'd',
    fx < 1
      ? 'M0 0Z'
      : `M0 0 L${(fx + tilt).toFixed(1)} 0 C${(fx + tilt * 1.6).toFixed(1)} ${H * 0.35} ${(fx - tilt * 1.6).toFixed(1)} ${H * 0.65} ${(fx - tilt).toFixed(1)} ${H} L0 ${H} Z`,
  );
  for (const c of B.caus) {
    setAttr(c.e, 'cx', (((c.ph + t * c.sp) % (W + 80)) - 40).toFixed(1));
    setAttr(c.e, 'cy', (c.y + Math.sin(t * 1.7 + c.ph) * 2).toFixed(1));
  }
  let bd = '',
    bh = '';
  B.chains.forEach((c, ci) => {
    if ((ci % 2 && nb < 0.5) || c.x > fx - 6 || nb === 0) return;
    const int = c.int / Math.max(0.4, nb),
      k1 = Math.floor((tm - c.ph) / int),
      k0 = k1 - Math.ceil(2600 / int);
    for (let k = k0; k <= k1; k++) {
      const hh = hash(k + ci * 97);
      if (hh < 0.3) continue;
      const a = (tm - c.ph - k * int - hh * int * 0.6) / 1000;
      if (a < 0) continue;
      const y = H - 5 - (c.v * a + 12 * a * a),
        r = (0.4 + Math.min(1.3, a * 1.2)) * (0.6 + 0.5 * hh);
      if (y < 5 + r) continue;
      const x = c.x + Math.sin(a * 8 + k) * 0.9 + (hh - 0.5) * 3;
      bd += circ(x, y, r);
      bh += circ(x - r * 0.3, y - r * 0.35, r * 0.28);
    }
  });
  setAttr(B.bub, 'd', bd);
  setAttr(B.bubh, 'd', bh);
  const vis = B.x > 0.01 ? clamp(0.3 + Math.abs(B.v) * 4) : 0;
  for (const f of B.froth) {
    const r = f.r * vis;
    setAttr(f.e, 'r', r.toFixed(2));
    if (r > 0) {
      setAttr(
        f.e,
        'cx',
        (
          fx -
          tilt * (1 - (2 * f.y) / H) +
          f.dx * (0.6 + vis * 0.6) +
          Math.sin(t * 7 + f.ph) * 0.6
        ).toFixed(1),
      );
      setAttr(f.e, 'cy', f.y.toFixed(1));
    }
  }
  for (const k of B.ticks) {
    if (B.prevX < k.p && B.x >= k.p) k.flashAt = tm;
    setAttr(k.lit, 'opacity', B.x >= k.p ? '0.95' : '0');
    const s = seg(tm, k.flashAt, k.flashAt + 560),
      sc = Math.sin(Math.PI * s);
    setAttr(k.star, 'opacity', s > 0 && s < 1 ? sc.toFixed(2) : '0');
    setAttr(
      k.star,
      'transform',
      `translate(${k.x} ${H / 2}) rotate(${(s * 90).toFixed(0)}) scale(${(sc * 1.1).toFixed(2)})`,
    );
  }
  if (target >= 1 && B.x > 0.995) {
    if (B.fullAt == null) {
      // under reduced motion the cork is already gone and the foam has settled
      B.fullAt = cfg.reduced ? tm - 3000 : tm;
      onFull(true);
    }
  } else if (target < 1 && B.fullAt != null) {
    B.fullAt = null;
    onFull(false);
  }
  const fa = B.fullAt == null ? -1 : (tm - B.fullAt) / 1000;
  if (fa < 0) {
    const back = target < 1 ? 1 : 0;
    setAttr(B.cork, 'transform', `translate(${W - 1} ${H / 2})`);
    setAttr(B.cork, 'opacity', String(back));
  } else {
    setAttr(
      B.cork,
      'transform',
      `translate(${(W - 1 + 120 * fa).toFixed(1)} ${(H / 2 - (170 * fa - 380 * fa * fa)).toFixed(1)}) rotate(${(950 * fa).toFixed(0)})`,
    );
    setAttr(B.cork, 'opacity', (1 - seg(fa, 0.45, 0.75)).toFixed(2));
  }
  let spk = '';
  if (fa >= 0 && fa < 0.42) {
    const k = fa / 0.42;
    for (let i = 0; i < 10; i++) {
      const an = ((-105 + i * 15) * Math.PI) / 180,
        r1 = 6 + 26 * k,
        r2 = 12 + 44 * eOut(k);
      spk += `M${(W + Math.cos(an) * r1).toFixed(1)} ${(H / 2 + Math.sin(an) * r1).toFixed(1)} L${(W + Math.cos(an) * r2).toFixed(1)} ${(H / 2 + Math.sin(an) * r2).toFixed(1)}`;
    }
    setAttr(B.sparks, 'opacity', (1 - k).toFixed(2));
  }
  setAttr(B.sparks, 'd', spk);
  let pe = '',
    pb = '',
    pr = '',
    ph = '',
    dr = '';
  if (fa >= 0) {
    const mx = W + 1,
      my = H / 2,
      settle = eSine(seg(fa, 0.8, 2.6));
    const L = lerp(30 * eOut(seg(fa, 0, 0.35)), 15, settle);
    for (const p of B.foamPts) {
      const g = eBack(seg(fa * 1000, p.del, p.del + 260));
      if (g <= 0) continue;
      const x = mx + 3 * p.d + Math.cos(p.a) * p.d * L,
        y = my + Math.sin(p.a) * p.d * L + p.d * p.d * 4 * settle + Math.sin(t * 3 + p.ph) * 0.35;
      const r = p.r * g * lerp(1, 0.86, settle) * (1 - 0.25 * p.d);
      if (r < 0.3) continue;
      pe += circ(x, y + 0.6, r * 1.2 + 0.7);
      pb += circ(x, y, r * 1.2);
      if (p.ring) {
        pr += circ(x, y, r * 0.8);
        ph += circ(x - r * 0.3, y - r * 0.36, r * 0.22);
      }
    }
    for (const d of B.drips) {
      const k = eIn(seg(fa, d.del, d.del + 1.1));
      if (k > 0) dr += `M${mx + d.dx} ${my + 5} L${mx + d.dx} ${(my + 5 + d.len * k).toFixed(1)}`;
    }
  }
  setAttr(B.plumeE, 'd', pe);
  setAttr(B.plume, 'd', pb);
  setAttr(B.plumeB, 'd', pr);
  setAttr(B.plumeH, 'd', ph);
  setAttr(B.drip, 'd', dr);
  setAttr(B.dripI, 'd', dr);
  const p = Math.round(B.x * 100);
  if (p !== B.shown) {
    B.shown = p;
    onValue(p);
  }
  B.prevX = B.x;
  return true;
}

/** Moves the rolling digit columns to `p` (the sample's setRoll). */
function setRoll(cols: HTMLElement[], p: number) {
  const h = p >= 100 ? 1 : 0,
    tens = p >= 10 ? Math.floor(p / 10) % 10 : -1,
    ones = p % 10;
  const put = (c: HTMLElement | undefined, idx: number, show: boolean | number) => {
    if (!c) return;
    (c.firstChild as HTMLElement).style.transform = `translateY(${-idx * 1.25}em)`;
    c.style.width = show ? '.62em' : '0';
  };
  put(cols[0], h, h);
  put(cols[1], tens < 0 ? 0 : tens + 1, tens >= 0 || h);
  put(cols[2], ones, true);
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * 香槟进度条 — a glass trough with gold metal caps; the wine deepens toward the right, its
 * front edge froths and sloshes with each change, chains of bubbles rise, the 25/50/75%
 * ticks flash as the wine passes, and at 100% the cork pops off the right end and a head
 * of foam gushes out and settles. The digits roll. A real `role="progressbar"` with
 * aria values follows `value`; the drawing and the digits are decorative. The wine keeps
 * moving while on screen and pauses off screen and in a hidden tab; under reduced motion
 * it jumps to each value.
 */
export const ChampagneProgress = React.forwardRef<HTMLDivElement, ChampagneProgressProps>(
  (
    {
      value,
      label,
      completeLabel,
      bubbles = 16,
      slosh = 6,
      onComplete,
      className,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
      ...props
    },
    ref,
  ) => {
    const root = React.useRef<HTMLDivElement | null>(null);
    const barRef = React.useRef<HTMLDivElement | null>(null);
    const svgRef = React.useRef<SVGSVGElement | null>(null);
    const rollRef = React.useRef<HTMLElement | null>(null);
    const composed = useComposedRefs<HTMLDivElement | null>(root, ref);
    const u = useIds();
    const labelId = u('label');
    const pct = clamp(Number.isFinite(value) ? value : 0, 0, 100);
    const cfg = React.useRef<Cfg>({ target: pct / 100, bubbles, slosh, reduced: false });
    const bar = React.useRef<Bar | null>(null);
    const [full, setFull] = React.useState(false);
    const done = React.useRef(onComplete);
    React.useLayoutEffect(() => {
      done.current = onComplete;
    });
    const [scene] = React.useState<Scene>(() => ({
      render: (tm) =>
        bar.current
          ? renderBar(
              bar.current,
              cfg.current,
              tm,
              (p) => {
                const cols = rollRef.current
                  ? ([...rollRef.current.querySelectorAll('.aui-fx-roll-col')] as HTMLElement[])
                  : [];
                setRoll(cols, p);
              },
              (f) => {
                setFull(f);
                if (f) done.current?.();
              },
            )
          : false,
      end: () => Infinity,
    }));
    const { player, reduced } = useStoryPlayer(root, scene);

    React.useLayoutEffect(() => {
      cfg.current = { target: pct / 100, bubbles, slosh, reduced };
      if (reduced) player.seek(player.t);
      else player.resume();
    }, [pct, bubbles, slosh, reduced, player]);

    // build at the bar's width, and again when it changes
    React.useLayoutEffect(() => {
      const b = barRef.current,
        svg = svgRef.current;
      if (!b || !svg) return;
      const build = () => {
        const W = b.clientWidth,
          H = b.clientHeight;
        if (!W || !H || bar.current?.W === W) return;
        const prev = bar.current;
        bar.current = buildBar(svg, u, W, H, prev ? prev.x : cfg.current.target);
        if (prev) {
          bar.current.fullAt = prev.fullAt;
          bar.current.shown = -1;
        }
        player.seek(player.t);
        if (!cfg.current.reduced) player.resume();
      };
      build();
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(build);
      ro.observe(b);
      return () => ro.disconnect();
    }, [player, u]);

    const shown = full && completeLabel !== undefined ? completeLabel : label;
    return (
      <div ref={composed} className={cn('aui-fx aui-fx-champagne', className)} {...props}>
        <div className="aui-fx-champagne-head">
          <span id={labelId}>{shown}</span>
          <b className="aui-fx-roll" ref={rollRef} aria-hidden="true">
            <span className="aui-fx-roll-col">
              <span className="aui-fx-roll-strip">
                <i>&nbsp;</i>
                <i>1</i>
              </span>
            </span>
            <span className="aui-fx-roll-col">
              <span className="aui-fx-roll-strip">
                <i>&nbsp;</i>
                {DIGITS.map((d) => (
                  <i key={d}>{d}</i>
                ))}
              </span>
            </span>
            <span className="aui-fx-roll-col">
              <span className="aui-fx-roll-strip">
                {DIGITS.map((d) => (
                  <i key={d}>{d}</i>
                ))}
              </span>
            </span>
            <span>%</span>
          </b>
        </div>
        <div
          ref={barRef}
          className="aui-fx-champagne-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
          aria-label={ariaLabel}
          aria-labelledby={
            ariaLabel ? ariaLabelledby : (ariaLabelledby ?? (label ? labelId : undefined))
          }
        >
          <svg ref={svgRef} aria-hidden="true" />
        </div>
      </div>
    );
  },
);
ChampagneProgress.displayName = 'ChampagneProgress';
