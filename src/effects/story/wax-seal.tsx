import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import { eBack, eIn, eIO, eOut, eSine, lerp, mulberry, seg } from '../lib/timeline';
import { useStoryPlayer, type Scene } from './player';
import { clear, el, grad, setAttr, useIds, type Ids } from './svg';

/** Wax colours, light → dark: highlight, light, body, deep, shadow. */
export type WaxColors = readonly [string, string, string, string, string];

export const WAXES = {
  gold: ['#FFF2C8', '#F0CC6E', '#C99426', '#8F6410', '#5A3E08'],
  wine: ['#F2B4B4', '#C2414C', '#8E1F2B', '#5E1119', '#3A0A10'],
  green: ['#CDE3C4', '#4F8F66', '#2C5E41', '#183D29', '#0D2418'],
} as const satisfies Record<string, WaxColors>;

export interface WaxSealProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** The letter inside (see the `aui-fx-seal-*` classes for the sample's letter styles). */
  children?: React.ReactNode;
  /** Open (controlled). */
  open?: boolean;
  /** Open at first (uncontrolled). Default false. */
  defaultOpen?: boolean;
  /** Called when the seal is clicked to open it (and when `open` should change). */
  onOpenChange?: (open: boolean) => void;
  /** Wax preset. Default gold. */
  wax?: keyof typeof WAXES;
  /** Custom wax colours (overrides `wax`), light → dark, five of them. */
  colors?: WaxColors;
  /** The letter pressed into the wax. Default A. */
  monogram?: string;
  /** Accessible name of the seal button that opens the envelope. Default 拆封. */
  openLabel?: string;
  /** Called when an open or seal sequence has finished. */
  onComplete?: (open: boolean) => void;
}

const CRACK: readonly (readonly [number, number])[] = [
  [1.5, -36],
  [-3, -24],
  [3.5, -12],
  [-2.5, 0],
  [4, 11],
  [-2, 22],
  [2, 36],
];

/** The wax blob outline: a wobbly circle with a few drips (the sample's blobPath). */
export function blobPath(R: number, wob: number, t: number) {
  if (R <= 0.1) return '';
  const N = 44,
    pts: [number, number][] = [],
    drip = (th: number, c: number, w: number, a: number) => {
      const d = Math.atan2(Math.sin(th - c), Math.cos(th - c));
      return a * Math.exp((-d * d) / w);
    };
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2;
    let r =
      1 +
      0.05 * Math.sin(3 * th + 0.7) +
      0.04 * Math.sin(5 * th + 2.1) +
      0.022 * Math.sin(9 * th + 0.3);
    r += wob * (0.07 * Math.sin(4 * th + t * 15) + 0.05 * Math.sin(7 * th - t * 11));
    r += drip(th, 1.05, 0.01, 0.2) + drip(th, 2.35, 0.006, 0.12) + drip(th, -0.4, 0.004, 0.07);
    pts.push([Math.cos(th) * r * R, Math.sin(th) * r * R]);
  }
  let d = `M${pts[0]![0].toFixed(2)} ${pts[0]![1].toFixed(2)}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N]!,
      p1 = pts[i]!,
      p2 = pts[(i + 1) % N]!,
      p3 = pts[(i + 2) % N]!;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(2)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(2)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d + 'Z';
}

interface Built {
  glow: SVGCircleElement;
  all: SVGGElement;
  shadow: SVGPathElement;
  blob: SVGPathElement;
  rim: SVGPathElement;
  emb: SVGGElement;
  mono: SVGTextElement;
  monoHi: SVGTextElement;
  crack: SVGPathElement;
  crackHi: SVGPathElement;
  halves: SVGGElement[];
  halfWrap: SVGGElement[];
  crumbs: {
    e: SVGPathElement;
    x: number;
    y: number;
    vx: number;
    vy: number;
    spin: number;
  }[];
  steam: { e: SVGPathElement; x: number; ph: number }[];
  stick: SVGGElement;
  flame: SVGPathElement;
  drop: SVGEllipseElement;
  tool: SVGGElement;
}

/** Builds the wax, its halves and crumbs, and the tools (the sample's SE.build). */
function buildSeal(s: SVGSVGElement, tl: SVGSVGElement, u: Ids, C: WaxColors, mono: string): Built {
  const R = mulberry(3);
  clear(s);
  const d = el('defs', {}, s);
  grad(
    d,
    u('wax'),
    { cx: 0.38, cy: 0.32, r: 0.78 },
    [
      [0, C[0]],
      [0.3, C[1]],
      [0.65, C[2]],
      [0.9, C[3]],
      [1, C[4]],
    ],
    'radialGradient',
  );
  grad(
    d,
    u('gloss'),
    {},
    [
      [0, '#fff', 0.85],
      [1, '#fff', 0],
    ],
    'radialGradient',
  );
  grad(
    d,
    u('hot'),
    {},
    [
      [0, '#FFB347', 0.6],
      [1, '#FF8A1F', 0],
    ],
    'radialGradient',
  );
  const left = [...CRACK.map((p) => p.join(',')), '-60,40', '-60,-40'].join(' '),
    right = [...CRACK.map((p) => p.join(',')), '60,40', '60,-40'].join(' ');
  el('polygon', { points: left }, el('clipPath', { id: u('l') }, d));
  el('polygon', { points: right }, el('clipPath', { id: u('r') }, d));
  const glow = el('circle', { r: 48, fill: `url(#${u('hot')})`, opacity: 0 }, s);
  const all = el('g', { id: u('all') }, s);
  const shadow = el('path', { fill: 'rgba(40,25,5,.28)', transform: 'translate(1.5 2.5)' }, all);
  const blob = el('path', { fill: `url(#${u('wax')})` }, all);
  const rim = el(
    'path',
    { fill: 'none', stroke: C[4], 'stroke-opacity': 0.35, 'stroke-width': 1.2 },
    all,
  );
  const emb = el('g', {}, all);
  el(
    'circle',
    { r: 20, fill: 'none', stroke: C[4], 'stroke-opacity': 0.55, 'stroke-width': 2.6 },
    emb,
  );
  el(
    'circle',
    {
      r: 20,
      fill: 'none',
      stroke: '#fff',
      'stroke-opacity': 0.32,
      'stroke-width': 1,
      transform: 'translate(.8 .9)',
    },
    emb,
  );
  el(
    'circle',
    {
      r: 24,
      fill: 'none',
      stroke: C[4],
      'stroke-opacity': 0.4,
      'stroke-width': 1.6,
      'stroke-dasharray': '.01 3.3',
      'stroke-linecap': 'round',
    },
    emb,
  );
  for (let i = 0; i < 8; i++)
    el(
      'path',
      {
        d: `M0 -16 Q3 -11 0 -7 Q-3 -11 0 -16Z`,
        fill: C[4],
        'fill-opacity': 0.22,
        transform: `rotate(${i * 45})`,
      },
      emb,
    );
  const serif = "Georgia,'Times New Roman',serif";
  const monoHi = el(
    'text',
    {
      x: 0.8,
      y: 9.2,
      'text-anchor': 'middle',
      'font-family': serif,
      'font-size': 24,
      'font-weight': 700,
      fill: '#fff',
      'fill-opacity': 0.42,
    },
    emb,
  );
  const monoT = el(
    'text',
    {
      x: 0,
      y: 8.2,
      'text-anchor': 'middle',
      'font-family': serif,
      'font-size': 24,
      'font-weight': 700,
      fill: C[4],
      'fill-opacity': 0.85,
    },
    emb,
  );
  monoHi.textContent = monoT.textContent = mono || 'A';
  el(
    'ellipse',
    {
      cx: -12,
      cy: -14,
      rx: 11,
      ry: 5.5,
      fill: `url(#${u('gloss')})`,
      transform: 'rotate(-32 -12 -14)',
    },
    all,
  );
  el(
    'ellipse',
    {
      cx: 14,
      cy: 16,
      rx: 4,
      ry: 2,
      fill: `url(#${u('gloss')})`,
      opacity: 0.5,
      transform: 'rotate(-32 14 16)',
    },
    all,
  );
  const crackD = 'M' + CRACK.map((p) => p.join(' ')).join(' L');
  const crack = el(
    'path',
    {
      d: crackD,
      fill: 'none',
      stroke: '#1E1204',
      'stroke-width': 1.5,
      pathLength: 1,
      'stroke-dasharray': '1 1',
      'stroke-dashoffset': 1,
      'stroke-linejoin': 'round',
    },
    all,
  );
  const crackHi = el(
    'path',
    {
      d: crackD,
      fill: 'none',
      stroke: '#fff',
      'stroke-opacity': 0.35,
      'stroke-width': 0.7,
      transform: 'translate(.9 0)',
      pathLength: 1,
      'stroke-dasharray': '1 1',
      'stroke-dashoffset': 1,
    },
    all,
  );
  const halves = ['l', 'r'].map((id) =>
    el('g', { 'clip-path': `url(#${u(id)})`, opacity: 0 }, el('g', {}, s)),
  );
  halves.forEach((h) => el('use', { href: `#${u('all')}` }, h));
  const halfWrap = halves.map((h) => h.parentNode as SVGGElement);
  const crumbs = [...Array(10)].map(() => ({
    e: el(
      'path',
      {
        d: `M0 -1.6 L1.8 -.4 L1.1 1.7 L-1.4 1.3 L-1.8 -.8Z`,
        fill: C[2 + ((R() * 2) | 0)]!,
        opacity: 0,
      },
      s,
    ),
    x: (R() - 0.5) * 12,
    y: -20 + R() * 40,
    vx: (R() - 0.5) * 70,
    vy: -20 - R() * 50,
    spin: (R() - 0.5) * 900,
  }));
  // tools: steam, wax stick with flame, the drop, and the brass seal
  clear(tl);
  const td = el('defs', {}, tl);
  grad(td, u('stick'), {}, [
    [0, C[3]],
    [0.35, C[1]],
    [0.5, C[0]],
    [0.7, C[2]],
    [1, C[4]],
  ]);
  grad(td, u('flame'), { x1: 0, y1: 1, x2: 0, y2: 0 }, [
    [0, '#3D7BFF', 0.8],
    [0.18, '#FFE9A0'],
    [0.6, '#FFB347'],
    [1, '#FF7A1A', 0],
  ]);
  grad(td, u('brass'), {}, [
    [0, '#5A3E08'],
    [0.22, '#C99426'],
    [0.4, '#FBEBB8'],
    [0.58, '#D9A23A'],
    [0.85, '#8F6410'],
    [1, '#4E3506'],
  ]);
  grad(td, u('wood'), {}, [
    [0, '#3E240E'],
    [0.3, '#8A5A2E'],
    [0.45, '#B98250'],
    [0.7, '#6E4420'],
    [1, '#2E1A08'],
  ]);
  const sf = el(
    'filter',
    { id: u('blur'), x: '-50%', y: '-50%', width: '200%', height: '200%' },
    td,
  );
  el('feGaussianBlur', { stdDeviation: 2.2 }, sf);
  const steam = [0, 1, 2].map((i) => ({
    e: el(
      'path',
      {
        fill: 'none',
        stroke: '#fff',
        'stroke-width': 3.2,
        'stroke-linecap': 'round',
        filter: `url(#${u('blur')})`,
        opacity: 0,
      },
      tl,
    ),
    x: (i - 1) * 11,
    ph: i * 2.1,
  }));
  const stick = el('g', {}, tl);
  el(
    'rect',
    { x: -5.5, y: -112, width: 11, height: 104, rx: 2.5, fill: `url(#${u('stick')})` },
    stick,
  );
  el('path', { d: 'M-5.5 -10 C-6 -2 -2 2 0 6 C2 2 6 -2 5.5 -10 Z', fill: C[2] }, stick);
  el('rect', { x: -4, y: -110, width: 2, height: 98, rx: 1, fill: '#fff', opacity: 0.3 }, stick);
  const flame = el(
    'path',
    { d: 'M0 -24 C-7 -12 -7 -2 0 4 C7 -2 7 -12 0 -24 Z', fill: `url(#${u('flame')})` },
    stick,
  );
  const drop = el('ellipse', { rx: 0, ry: 0, fill: `url(#${u('wax')})` }, tl);
  const tool = el('g', {}, tl);
  el('ellipse', { cx: 0, cy: -84, rx: 15, ry: 14, fill: `url(#${u('wood')})` }, tool);
  el(
    'path',
    {
      d: 'M-7 -72 C-6 -56 -9 -44 -10 -34 L10 -34 C9 -44 6 -56 7 -72 Z',
      fill: `url(#${u('wood')})`,
    },
    tool,
  );
  el('rect', { x: -15, y: -36, width: 30, height: 30, rx: 4, fill: `url(#${u('brass')})` }, tool);
  el('rect', { x: -14, y: -34, width: 28, height: 2, rx: 1, fill: 'rgba(255,255,255,.5)' }, tool);
  el('ellipse', { cx: 0, cy: -6, rx: 15, ry: 3.5, fill: '#6E4C0C' }, tool);
  return {
    glow,
    all,
    shadow,
    blob,
    rim,
    emb,
    mono: monoT,
    monoHi,
    crack,
    crackHi,
    halves,
    halfWrap,
    crumbs,
    steam,
    stick,
    flame,
    drop,
    tool,
  };
}

interface Dom {
  svg: SVGSVGElement;
  flap: HTMLElement;
  letter: HTMLElement;
}

const endOf = (mode: 'open' | 'close') => (mode === 'open' ? 2800 : 5000);

/** Draws moment `tm` of the open or seal sequence (the sample's SE.render). */
function renderSeal(SE: Built, D: Dom, mode: 'open' | 'close', tm: number) {
  const t = tm / 1000;
  let R = 31,
    wob = 0,
    hot = 0,
    emb = 1,
    sealOn = true,
    crack = 0;
  let flap: number, letterY: number;
  const hide = (e: Element, v: number | string = 0) => setAttr(e, 'opacity', String(v));
  SE.halfWrap.forEach((h) => setAttr(h, 'transform', ''));
  SE.halves.forEach((h) => hide(h));
  SE.crumbs.forEach((c) => hide(c.e));
  if (mode === 'open') {
    const wig = seg(tm, 0, 300);
    D.svg.style.transform =
      wig > 0 && wig < 1
        ? `rotate(${(8 * Math.sin(wig * Math.PI * 3) * (1 - wig)).toFixed(2)}deg)`
        : '';
    crack = eIn(seg(tm, 260, 560));
    const k = seg(tm, 560, 1180);
    if (k > 0) {
      sealOn = false;
      const fade = 1 - seg(tm, 950, 1180);
      SE.halves.forEach((h) => hide(h, fade));
      setAttr(
        SE.halfWrap[0]!,
        'transform',
        `translate(${(-20 * k).toFixed(1)} ${(150 * k * k).toFixed(1)}) rotate(${(-48 * k).toFixed(1)})`,
      );
      setAttr(
        SE.halfWrap[1]!,
        'transform',
        `translate(${(18 * k).toFixed(1)} ${(165 * k * k).toFixed(1)}) rotate(${(40 * k).toFixed(1)})`,
      );
      const a = (tm - 560) / 1000;
      SE.crumbs.forEach((c) => {
        const op = 1 - seg(a, 0.35, 0.7);
        if (op <= 0) return;
        hide(c.e, op.toFixed(2));
        setAttr(
          c.e,
          'transform',
          `translate(${(c.x + c.vx * a).toFixed(1)} ${(c.y + c.vy * a + 700 * a * a).toFixed(1)}) rotate(${(c.spin * a).toFixed(0)})`,
        );
      });
    }
    flap = 180 * eIO(seg(tm, 950, 1500));
    letterY = -124 * eBack(seg(tm, 1350, 2050));
    const sh = seg(tm, 2050, 2750);
    D.letter.style.setProperty(
      '--aui-fx-seal-sx',
      sh > 0 && sh < 1 ? lerp(-20, 120, eIO(sh)).toFixed(1) : '-40',
    );
  } else {
    D.svg.style.transform = '';
    letterY = -124 * (1 - eIO(seg(tm, 0, 480)));
    flap = 180 * (1 - eIO(seg(tm, 380, 920)));
    D.letter.style.setProperty('--aui-fx-seal-sx', '-40');
    // wax stick: in, drip, out
    const sin = eOut(seg(tm, 900, 1300)),
      sout = eIn(seg(tm, 2050, 2450));
    const sx = lerp(150, 9, sin) + 150 * sout,
      sy = lerp(-190, -66, sin) - 160 * sout,
      sa = lerp(48, 22, sin) + 20 * sout;
    setAttr(
      SE.stick,
      'transform',
      `translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${sa.toFixed(1)})`,
    );
    setAttr(SE.stick, 'opacity', tm > 880 && tm < 2450 ? '1' : '0');
    const fl = 1 + 0.12 * Math.sin(t * 31) + 0.08 * Math.sin(t * 47);
    setAttr(
      SE.flame,
      'transform',
      `scale(${(1 + 0.06 * Math.sin(t * 23)).toFixed(3)} ${fl.toFixed(3)})`,
    );
    // the drop forms at the tip, stretches, falls
    const ang = (sa * Math.PI) / 180,
      tipX = sx - Math.sin(ang) * 6,
      tipY = sy + Math.cos(ang) * 6;
    const form = eOut(seg(tm, 1300, 1660)),
      fall = eIn(seg(tm, 1660, 1860));
    if (tm > 1300 && tm < 1860) {
      const dy = lerp(tipY + 5 + form * 3, -3, fall);
      setAttr(SE.drop, 'cx', lerp(tipX, 0, fall).toFixed(1));
      setAttr(SE.drop, 'cy', dy.toFixed(1));
      setAttr(SE.drop, 'rx', (5.5 * form * (1 - fall * 0.25)).toFixed(2));
      setAttr(SE.drop, 'ry', (6.5 * form * (1 + fall * 0.5)).toFixed(2));
    } else {
      setAttr(SE.drop, 'rx', '0');
      setAttr(SE.drop, 'ry', '0');
    }
    // splat, press, cool
    const sp = seg(tm, 1860, 2400);
    sealOn = tm >= 1860;
    R = 31 * eBack(sp) * (1 + 0.05 * eOut(seg(tm, 2780, 2880)));
    wob = 1 - seg(tm, 1860, 2700);
    hot = 1 - eSine(seg(tm, 2700, 4900));
    emb = eOut(seg(tm, 2790, 2920));
    const dIn = eIO(seg(tm, 2420, 2760)),
      press = Math.sin(Math.PI * seg(tm, 2760, 2960)),
      lift = eIO(seg(tm, 2960, 3360));
    setAttr(
      SE.tool,
      'transform',
      `translate(0 ${(lerp(-120, 0, dIn) - 140 * lift).toFixed(1)}) scale(1 ${(1 - 0.05 * press).toFixed(3)})`,
    );
    setAttr(SE.tool, 'opacity', String(tm > 2420 && tm < 3360 ? 1 - seg(tm, 3200, 3360) : 0));
    SE.steam.forEach((s) => {
      const k = seg(tm, 1900, 4600),
        o = Math.sin(Math.PI * k) * 0.55 * hot;
      setAttr(s.e, 'opacity', o.toFixed(2));
      if (o > 0.01) {
        const y0 = -10 - ((t * 22 + s.ph * 9) % 18);
        setAttr(
          s.e,
          'd',
          `M${s.x} ${y0} C${s.x + 7 * Math.sin(t * 3 + s.ph)} ${y0 - 14} ${s.x - 7 * Math.sin(t * 2.4 + s.ph)} ${y0 - 26} ${s.x + 3 * Math.sin(t * 2 + s.ph)} ${y0 - 42}`,
        );
      }
    });
  }
  if (mode === 'open') {
    setAttr(SE.stick, 'opacity', '0');
    setAttr(SE.tool, 'opacity', '0');
    setAttr(SE.drop, 'rx', '0');
    setAttr(SE.drop, 'ry', '0');
    SE.steam.forEach((s) => hide(s.e));
  }
  const bp = blobPath(R, wob, t);
  setAttr(SE.blob, 'd', bp);
  setAttr(SE.rim, 'd', bp);
  setAttr(SE.shadow, 'd', bp);
  setAttr(SE.emb, 'opacity', emb.toFixed(2));
  setAttr(SE.crack, 'stroke-dashoffset', (1 - crack).toFixed(3));
  setAttr(SE.crackHi, 'stroke-dashoffset', (1 - crack).toFixed(3));
  setAttr(SE.all, 'opacity', sealOn ? '1' : '0');
  SE.all.style.filter =
    hot > 0.01
      ? `brightness(${(1 + 0.22 * hot).toFixed(3)}) saturate(${(1 + 0.15 * hot).toFixed(3)})`
      : '';
  setAttr(SE.glow, 'opacity', (hot * 0.6 * (sealOn ? 1 : 0)).toFixed(2));
  D.flap.style.transform = `rotateX(${flap.toFixed(2)}deg)`;
  D.flap.style.zIndex = flap > 90 ? '0' : '3';
  D.letter.style.transform = `translateY(${letterY.toFixed(1)}px)`;
  return tm < endOf(mode);
}

/**
 * 火漆封印 — an envelope sealed with wax. Opening (`open` → true): the seal shivers, a crack
 * runs down it, the two halves fall away with crumbs, the flap swings open onto its dark
 * gilded lining, the letter (your `children`) springs out and a sheen crosses its title.
 * Sealing (`open` → false): the letter slides back, the flap closes, a lit wax stick
 * reaches in and drips a hot bead that spreads and wobbles with steam rising, a brass seal
 * presses the monogram in and lifts, and the wax cools darker. Controlled with `open` and
 * `onOpenChange`; while sealed the wax is a button that asks to open. Pauses off screen;
 * under reduced motion each state shows at once. The letter is hidden from screen readers
 * and focus while sealed.
 */
export const WaxSeal = React.forwardRef<HTMLDivElement, WaxSealProps>(
  (
    {
      children,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      wax = 'gold',
      colors,
      monogram = 'A',
      openLabel = '拆封',
      onComplete,
      className,
      ...props
    },
    ref,
  ) => {
    const [open, setOpen] = useControllableState({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
    });
    const isOpen = !!open;
    const root = React.useRef<HTMLDivElement | null>(null);
    const sealRef = React.useRef<SVGSVGElement | null>(null);
    const toolsRef = React.useRef<SVGSVGElement | null>(null);
    const flapRef = React.useRef<HTMLDivElement | null>(null);
    const letterRef = React.useRef<HTMLDivElement | null>(null);
    const composed = useComposedRefs<HTMLDivElement | null>(root, ref);
    const u = useIds();
    const mode = React.useRef<'open' | 'close'>(isOpen ? 'open' : 'close');
    const built = React.useRef<Built | null>(null);
    const dom = React.useRef<Dom | null>(null);
    const done = React.useRef(onComplete);
    React.useLayoutEffect(() => {
      done.current = onComplete;
    });
    const [scene] = React.useState<Scene>(() => ({
      render: (tm) =>
        built.current && dom.current
          ? renderSeal(built.current, dom.current, mode.current, tm)
          : false,
      end: () => endOf(mode.current),
    }));
    const { player } = useStoryPlayer(root, scene, () => done.current?.(mode.current === 'open'));

    const C = colors ?? WAXES[wax] ?? WAXES.gold;
    const colorKey = C.join(',');
    // build (and rebuild on a new wax or monogram), drawing the current state
    React.useLayoutEffect(() => {
      const s = sealRef.current,
        tl = toolsRef.current,
        flap = flapRef.current,
        letter = letterRef.current;
      if (!s || !tl || !flap || !letter) return;
      built.current = buildSeal(s, tl, u, colorKey.split(',') as unknown as WaxColors, monogram);
      dom.current = { svg: s, flap, letter };
      if (!player.playing) player.seek(9000);
      else scene.render(player.t);
    }, [u, colorKey, monogram, player, scene]);

    // play the sequence when `open` changes (not on mount: the envelope starts at rest)
    const prev = React.useRef(isOpen);
    React.useLayoutEffect(() => {
      if (prev.current === isOpen) return;
      prev.current = isOpen;
      mode.current = isOpen ? 'open' : 'close';
      player.play();
    }, [isOpen, player]);

    return (
      <div ref={composed} className={cn('aui-fx aui-fx-seal', className)} {...props}>
        <div className="aui-fx-seal-env">
          <div className="aui-fx-seal-back" aria-hidden="true" />
          <div
            ref={letterRef}
            className="aui-fx-seal-letter"
            inert={!isOpen}
            aria-hidden={isOpen ? undefined : true}
          >
            {children}
          </div>
          <svg
            className="aui-fx-seal-front"
            viewBox="0 0 300 190"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={u('fl')} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#E7D7B4" />
                <stop offset="1" stopColor="#D9C59D" />
              </linearGradient>
              <linearGradient id={u('fr')} x1="1" y1="0" x2="0" y2="0">
                <stop offset="0" stopColor="#DCC9A1" />
                <stop offset="1" stopColor="#CFBA8F" />
              </linearGradient>
              <linearGradient id={u('fb')} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#E8D9B7" />
                <stop offset="1" stopColor="#D5C197" />
              </linearGradient>
            </defs>
            <path d="M0 0 L150 112 L0 190 Z" fill={`url(#${u('fl')})`} />
            <path d="M300 0 L150 112 L300 190 Z" fill={`url(#${u('fr')})`} />
            <path d="M0 190 L150 104 L300 190 Z" fill={`url(#${u('fb')})`} />
            <path
              d="M0 190 L150 104 L300 190"
              fill="none"
              stroke="rgba(255,255,255,.45)"
              strokeWidth="1"
            />
            <path
              d="M0 0 L150 112 M300 0 L150 112"
              fill="none"
              stroke="rgba(90,60,20,.16)"
              strokeWidth="1"
            />
            <path
              d="M2 188 L150 106 L298 188"
              fill="none"
              stroke="rgba(90,60,20,.12)"
              strokeWidth="3"
            />
          </svg>
          <div ref={flapRef} className="aui-fx-seal-flap" aria-hidden="true">
            <div className="aui-fx-seal-flap-out" />
            <div className="aui-fx-seal-flap-in" />
          </div>
          <svg
            ref={sealRef}
            className="aui-fx-seal-wax"
            viewBox="-60 -60 120 120"
            aria-hidden="true"
          />
          <svg
            ref={toolsRef}
            className="aui-fx-seal-tools"
            viewBox="-150 -230 300 300"
            aria-hidden="true"
          />
          {!isOpen ? (
            <button
              type="button"
              className="aui-fx-seal-button"
              aria-label={openLabel}
              onClick={() => setOpen(true)}
            />
          ) : null}
        </div>
      </div>
    );
  },
);
WaxSeal.displayName = 'WaxSeal';
