import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { eIn, eIO, eOut, lerp, mulberry, seg, star4 } from '../lib/timeline';
import { context2d, dprCap } from '../particles/engine';
import { useStoryPlayer, type Scene } from './player';
import { clear, el, FONT, grad, KAI, queueBuild, setAttr, useIds, type Ids } from './svg';

/** Handle for GoldStamp's `actionRef`. */
export interface GoldStampActions {
  /** Stamp (again). */
  play(): void;
  /** Draw moment `ms` of the stamping and stop there (tests, stills). */
  seek(ms: number): void;
}

export type GoldStampPlacement =
  'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center';

export interface GoldStampProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The paper being stamped (a certificate, an invitation…). */
  children?: React.ReactNode;
  /** Text around the ring. Default `AGENT UI · 精选认证 · 2026`. */
  ringText?: string;
  /** One or two characters in the centre. Default 金. */
  centerText?: string;
  /** Hot-foil gold or cinnabar red. Default gold. */
  ink?: 'gold' | 'cinnabar';
  /** How hard it lands: shake, shockwave, flakes, 1–10. Default 6. */
  force?: number;
  /** Where the imprint goes on the paper. Default bottom-right. */
  placement?: GoldStampPlacement;
  /** Imprint diameter in px. Default 130. */
  size?: number;
  /** Stamp when first on screen. Off: only on `playKey` / `actionRef.play()`. Default true. */
  autoPlay?: boolean;
  /** Change to stamp again. */
  playKey?: React.Key;
  /** Receives `{ play, seek }`. */
  actionRef?: React.Ref<GoldStampActions>;
  /** Called when the stamp has lifted and the sheen has passed (at once under reduced motion). */
  onComplete?: () => void;
}

/** Half the side of the overlay box around the imprint centre, in imprint units. */
const R = 210;
const END = 2200;

interface Tool {
  layers: [SVGGElement, number][];
}

/** The brass stamp seen from straight above (the sample's drawStamp). */
function drawStamp(s: SVGSVGElement, u: Ids): Tool {
  clear(s);
  const d = el('defs', {}, s);
  grad(
    d,
    u('brass'),
    { cx: 0.38, cy: 0.34, r: 0.75 },
    [
      [0, '#FFF1C4'],
      [0.25, '#E8BC55'],
      [0.6, '#C99426'],
      [0.85, '#8F6410'],
      [1, '#5A3E08'],
    ],
    'radialGradient',
  );
  grad(d, u('trim'), { x1: 0, y1: 0, x2: 1, y2: 1 }, [
    [0, '#FBEBB8'],
    [0.45, '#C99426'],
    [1, '#4E3506'],
  ]);
  grad(
    d,
    u('wood'),
    { cx: 0.35, cy: 0.3, r: 0.8 },
    [
      [0, '#E2A86C'],
      [0.45, '#8A5A2E'],
      [1, '#3A220C'],
    ],
    'radialGradient',
  );
  grad(
    d,
    u('tsh'),
    {},
    [
      [0, '#1E1204', 0.55],
      [0.7, '#1E1204', 0.18],
      [1, '#1E1204', 0],
    ],
    'radialGradient',
  );
  const base = el('g', {}, s),
    neck = el('g', {}, s),
    knob = el('g', {}, s);
  el('circle', { r: 68, fill: `url(#${u('trim')})` }, base);
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI) / 36,
      c = Math.cos(a),
      n = Math.sin(a);
    el(
      'path',
      {
        d: `M${(c * 64.5).toFixed(2)} ${(n * 64.5).toFixed(2)} L${(c * 67.5).toFixed(2)} ${(n * 67.5).toFixed(2)}`,
        stroke: 'rgba(60,40,5,.32)',
        'stroke-width': 0.9,
      },
      base,
    );
  }
  el('circle', { r: 64, fill: `url(#${u('brass')})` }, base);
  el('circle', { r: 56, fill: 'none', stroke: 'rgba(60,40,5,.38)', 'stroke-width': 1.3 }, base);
  el(
    'circle',
    {
      r: 56,
      cx: 0.8,
      cy: 0.9,
      fill: 'none',
      stroke: 'rgba(255,240,200,.5)',
      'stroke-width': 0.7,
    },
    base,
  );
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    el(
      'path',
      {
        d: star4(+(Math.cos(a) * 60).toFixed(2), +(Math.sin(a) * 60).toFixed(2), 1.7),
        fill: 'rgba(255,240,200,.75)',
      },
      base,
    );
  }
  el(
    'ellipse',
    {
      cx: -24,
      cy: -30,
      rx: 26,
      ry: 9,
      fill: '#fff',
      opacity: 0.32,
      transform: 'rotate(-40 -24 -30)',
    },
    base,
  );
  el('circle', { r: 36, cx: 5, cy: 6, fill: `url(#${u('tsh')})` }, neck);
  el('circle', { r: 30, fill: `url(#${u('trim')})` }, neck);
  el('circle', { r: 26, fill: `url(#${u('brass')})` }, neck);
  el('circle', { r: 26, fill: 'none', stroke: 'rgba(60,40,5,.35)', 'stroke-width': 1 }, neck);
  el('circle', { r: 31, cx: 6, cy: 7, fill: `url(#${u('tsh')})` }, knob);
  el('circle', { r: 24, fill: `url(#${u('wood')})` }, knob);
  [6, 11, 16, 20].forEach((r, i) =>
    el(
      'circle',
      {
        r,
        cx: i * 0.5 - 1,
        cy: i * 0.4 - 0.8,
        fill: 'none',
        stroke: 'rgba(40,20,5,.18)',
        'stroke-width': 0.7,
      },
      knob,
    ),
  );
  el(
    'ellipse',
    {
      cx: -8,
      cy: -9,
      rx: 8,
      ry: 4.5,
      fill: 'rgba(255,240,215,.45)',
      transform: 'rotate(-40 -8 -9)',
    },
    knob,
  );
  // orientation mark: keeps the seal upright
  el(
    'circle',
    {
      cx: 0,
      cy: -19,
      r: 2.4,
      fill: `url(#${u('brass')})`,
      stroke: 'rgba(60,40,5,.4)',
      'stroke-width': 0.5,
    },
    knob,
  );
  return {
    layers: [
      [base, 0],
      [neck, 0.1],
      [knob, 0.2],
    ],
  };
}

interface Built {
  /** Imprint centre relative to the root's centre, in imprint units (perspective offset). */
  ox: number;
  oy: number;
  sheen: SVGRectElement;
  shadow: SVGEllipseElement;
  streaks: SVGPathElement;
  waves: SVGCircleElement[];
  flakes: {
    an: number;
    v: number;
    x0: number;
    y0: number;
    w: number;
    h: number;
    ph: number;
    spin: number;
    life: number;
    dust: boolean;
  }[];
}

/** Builds the imprint and the overlay (the sample's ST.build); centre at (0, 0). */
function buildStamp(
  imp: SVGSVGElement,
  fx: SVGSVGElement,
  u: Ids,
  ringText: string,
  centerText: string,
  gold: boolean,
  F: number,
  ox: number,
  oy: number,
): Built {
  clear(imp);
  const d = el('defs', {}, imp);
  grad(
    d,
    u('sfoil'),
    { x1: 0, y1: 0, x2: 1, y2: 1 },
    gold
      ? [
          [0, '#F7DE9A'],
          [0.35, '#D9A23A'],
          [0.65, '#B9861E'],
          [1, '#8F6410'],
        ]
      : [
          [0, '#E0583F'],
          [1, '#A42A18'],
        ],
  );
  grad(d, u('ssheen'), { gradientUnits: 'userSpaceOnUse', x1: -30, x2: 30, y1: 0, y2: 0 }, [
    [0, '#FFF8E0', 0],
    [0.5, '#FFF8E0', 0.9],
    [1, '#FFF8E0', 0],
  ]);
  let f = el('filter', { id: u('worn'), x: 0, y: 0, width: '100%', height: '100%' }, d);
  el(
    'feTurbulence',
    {
      type: 'fractalNoise',
      baseFrequency: '.6',
      numOctaves: 2,
      seed: Math.round(Math.random() * 99),
      result: 'n',
    },
    f,
  );
  el(
    'feColorMatrix',
    {
      in: 'n',
      type: 'matrix',
      values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.6',
      result: 'm',
    },
    f,
  );
  el('feComposite', { in: 'SourceGraphic', in2: 'm', operator: 'in' }, f);
  f = el('filter', { id: u('slight'), x: '-5%', y: '-5%', width: '110%', height: '110%' }, d);
  el('feGaussianBlur', { in: 'SourceAlpha', stdDeviation: 0.9, result: 'b' }, f);
  const sp = el(
    'feSpecularLighting',
    {
      in: 'b',
      surfaceScale: -2.6,
      specularConstant: gold ? 1.1 : 0.5,
      specularExponent: 20,
      'lighting-color': '#FFF3CC',
      result: 'sp',
    },
    f,
  );
  el('feDistantLight', { azimuth: 225, elevation: 45 }, sp);
  el('feComposite', { in: 'sp', in2: 'SourceAlpha', operator: 'in', result: 'spi' }, f);
  el(
    'feComposite',
    { in: 'SourceGraphic', in2: 'spi', operator: 'arithmetic', k1: 0, k2: 1, k3: 0.8, k4: 0 },
    f,
  );
  el(
    'path',
    {
      id: u('ringp'),
      d: `M${65 + 45 * Math.cos(2.007)} ${65 + 45 * Math.sin(2.007)} A45 45 0 1 1 ${65 + 45 * Math.cos(1.134)} ${65 + 45 * Math.sin(1.134)}`,
    },
    d,
  );
  const core = el('g', { id: u('coreg') }, d);
  el('circle', { cx: 65, cy: 65, r: 61, fill: 'none', 'stroke-width': 4.5 }, core);
  el(
    'circle',
    {
      cx: 65,
      cy: 65,
      r: 57.5,
      fill: 'none',
      'stroke-width': 1.8,
      'stroke-dasharray': '0.01 4.2',
      'stroke-linecap': 'round',
    },
    core,
  );
  el('circle', { cx: 65, cy: 65, r: 54, fill: 'none', 'stroke-width': 1.2 }, core);
  el('circle', { cx: 65, cy: 65, r: 35, fill: 'none', 'stroke-width': 1.3 }, core);
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24,
      r1 = i % 2 ? 28 : 26,
      c = Math.cos(a),
      s = Math.sin(a);
    el(
      'path',
      {
        d: `M${(65 + c * r1).toFixed(2)} ${(65 + s * r1).toFixed(2)} L${(65 + c * 32.5).toFixed(2)} ${(65 + s * 32.5).toFixed(2)}`,
        'stroke-width': 0.9,
        opacity: 0.75,
      },
      core,
    );
  }
  const rt = el(
    'text',
    {
      'font-size': 10.5,
      'font-weight': 700,
      'font-family': FONT,
      stroke: 'none',
      'letter-spacing': 1,
    },
    core,
  );
  el(
    'textPath',
    { href: `#${u('ringp')}`, textLength: 238, lengthAdjust: 'spacingAndGlyphs' },
    rt,
  ).textContent = ringText;
  el('path', { d: star4(65, 110, 5), stroke: 'none' }, core);
  el('circle', { cx: 65, cy: 65, r: 21, stroke: 'none', 'fill-opacity': 0 }, core);
  const ct = el(
    'text',
    {
      x: 65,
      y: 77,
      'text-anchor': 'middle',
      'font-size': 34,
      'font-weight': 900,
      'font-family': KAI,
      stroke: 'none',
    },
    core,
  );
  ct.textContent = centerText;
  const lit = el('g', { filter: `url(#${u('slight')})` }, imp);
  const paint = el(
    'g',
    {
      filter: `url(#${u('worn')})`,
      fill: `url(#${u('sfoil')})`,
      stroke: `url(#${u('sfoil')})`,
    },
    lit,
  );
  el('use', { href: `#${u('coreg')}` }, paint);
  const m = el(
    'mask',
    { id: u('sm'), maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 130, height: 130 },
    d,
  );
  el('use', { href: `#${u('coreg')}` }, el('g', { fill: '#fff', stroke: '#fff' }, m));
  const sheen = el(
    'rect',
    {
      x: -30,
      y: -10,
      width: 60,
      height: 150,
      fill: `url(#${u('ssheen')})`,
      mask: `url(#${u('sm')})`,
      opacity: 0,
    },
    imp,
  );
  // overlay: shadow, motion streaks, shockwaves
  clear(fx);
  const od = el('defs', {}, fx);
  grad(
    od,
    u('sh'),
    {},
    [
      [0, '#28190A', 0.5],
      [1, '#28190A', 0],
    ],
    'radialGradient',
  );
  const shadow = el('ellipse', { fill: `url(#${u('sh')})` }, fx);
  const streaks = el(
    'path',
    {
      stroke: 'rgba(201,148,38,.55)',
      'stroke-width': 1.6,
      'stroke-linecap': 'round',
      fill: 'none',
    },
    fx,
  );
  const waves = [0, 1].map(() =>
    el('circle', { cx: 0, cy: 0, r: 0, fill: 'none', stroke: '#E8BC55' }, fx),
  );
  const Rn = mulberry(Math.round(Math.random() * 1e6));
  const flakes = [...Array(Math.round(12 + F * 4.5))].map(() => {
    const an = Rn() * Math.PI * 2;
    const v = (90 + Rn() * 170) * (0.55 + F / 12);
    return {
      an,
      v,
      x0: Math.cos(an) * 66,
      y0: Math.sin(an) * 66,
      w: 2.5 + Rn() * 4.5,
      h: 1.5 + Rn() * 3,
      ph: Rn() * 6,
      spin: 4 + Rn() * 9,
      life: 0.8 + Rn() * 0.6,
      dust: Rn() < 0.45,
    };
  });
  return { ox, oy, sheen, shadow, streaks, waves, flakes };
}

interface Parts {
  tool: Tool;
  stampEl: SVGSVGElement;
  imp: SVGSVGElement;
  paper: HTMLElement;
  press: HTMLElement;
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  dpr: number;
  k: number;
}

/** Draws moment `tm` (the sample's ST.render), in imprint units around the centre. */
function renderStamp(S: Built, P: Parts, F: number, gold: boolean, tm: number) {
  // camera looks straight down: the stamp falls from near the lens (big), aims, presses, then rises straight back up
  let hgt: number,
    op = 1;
  if (tm < 520) {
    hgt = lerp(1, 0.28, eOut(seg(tm, 0, 520)));
    op = seg(tm, 0, 180);
  } else if (tm < 600) hgt = lerp(0.28, 0.3, eIO(seg(tm, 520, 600)));
  else if (tm < 690) hgt = lerp(0.3, 0, eIn(seg(tm, 600, 690)));
  else if (tm < 1000) hgt = 0;
  else {
    hgt = lerp(0, 1, eIO(seg(tm, 1000, 1500)));
    op = 1 - seg(tm, 1200, 1480);
  }
  const squash = Math.sin(Math.PI * seg(tm, 690, 830)) * 0.008 * F;
  for (const [g, z] of P.tool.layers) {
    const sc = 1 / (1 - 0.5 * hgt - 0.9 * z),
      kk = (sc - 1) * 0.35;
    setAttr(
      g,
      'transform',
      `translate(${(S.ox * kk).toFixed(2)} ${(S.oy * kk).toFixed(2)}) scale(${(sc * (1 - squash)).toFixed(4)})`,
    );
  }
  P.stampEl.style.opacity = tm > 1480 ? '0' : op.toFixed(3);
  // light from the upper left: the higher the stamp, the further its shadow slides to the lower right
  const sh = S.shadow,
    sr = 70 * (1 + hgt * 0.3);
  setAttr(sh, 'cx', (3 + hgt * 75).toFixed(1));
  setAttr(sh, 'cy', (4 + hgt * 85).toFixed(1));
  setAttr(sh, 'rx', sr.toFixed(1));
  setAttr(sh, 'ry', sr.toFixed(1));
  setAttr(sh, 'opacity', (tm > 1480 ? 0 : (0.95 - 0.6 * hgt) * op).toFixed(2));
  setAttr(S.streaks, 'd', '');
  S.waves.forEach((w, i) => {
    const k = seg(tm, 690 + i * 70, 1180 + i * 70);
    setAttr(w, 'r', (66 + (54 + F * 6) * eOut(k)).toFixed(1));
    setAttr(w, 'stroke-width', (3 * (1 - k)).toFixed(2));
    setAttr(w, 'opacity', k > 0 && k < 1 ? (0.7 * (1 - k)).toFixed(2) : '0');
  });
  const shk = seg(tm, 690, 900),
    a = (0.4 + F * 0.18) * (1 - shk);
  P.paper.style.transform =
    shk > 0 && shk < 1
      ? `translate(${(Math.sin(shk * 42) * a).toFixed(2)}px, ${(Math.cos(shk * 35) * a).toFixed(2)}px) scale(${(1 - 0.008 * (1 - shk)).toFixed(4)})`
      : '';
  P.press.style.opacity = (eOut(seg(tm, 690, 820)) * 0.9).toFixed(2);
  P.imp.style.opacity = tm >= 690 ? '1' : '0';
  const sk = seg(tm, 1400, 2100);
  setAttr(S.sheen, 'opacity', sk > 0 && sk < 1 ? '1' : '0');
  setAttr(S.sheen, 'x', (lerp(-40, 140, eIO(sk)) - 30).toFixed(1));
  setAttr(S.sheen, 'transform', 'rotate(-25 65 65)');
  // foil flakes: closed-form drag + gravity so any moment can be drawn
  const c = P.ctx;
  if (c) {
    const D = P.dpr * P.k;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, P.cv.width, P.cv.height);
    c.setTransform(D, 0, 0, D, R * D, R * D);
    const at = (tm - 690) / 1000;
    if (at > 0 && at < 1.6)
      for (const p of S.flakes) {
        if (at > p.life) continue;
        // seen from above: flakes skid outward over the paper, no fall
        const kd = p.dust ? 5 : 3.2,
          e = (1 - Math.exp(-kd * at)) / kd;
        const x = p.x0 + Math.cos(p.an) * p.v * e,
          yy = p.y0 + Math.sin(p.an) * p.v * e;
        const al = 1 - seg(at, p.life * 0.6, p.life);
        if (p.dust) {
          c.globalAlpha = al;
          c.fillStyle = gold ? '#F3D58A' : '#E8BC55';
          c.beginPath();
          c.arc(x, yy, 1.1, 0, 6.283);
          c.fill();
          continue;
        }
        const flip = Math.cos(p.ph + at * p.spin * 2),
          rot = p.ph + at * p.spin;
        c.globalAlpha = al;
        c.save();
        c.translate(x, yy);
        c.rotate(rot);
        c.scale(1, Math.max(0.12, Math.abs(flip)));
        c.fillStyle =
          flip > 0.8 ? '#FFF7DA' : ['#E8BC55', '#D9A23A', '#F3D58A'][((p.ph * 10) | 0) % 3]!;
        c.beginPath();
        c.moveTo(-p.w, -p.h);
        c.lineTo(p.w, -p.h * 0.5);
        c.lineTo(p.w * 0.7, p.h);
        c.lineTo(-p.w * 0.8, p.h * 0.7);
        c.closePath();
        c.fill();
        c.restore();
      }
    c.globalAlpha = 1;
  }
  return tm < END;
}

/**
 * 烫金盖章 — wraps the paper and stamps it, seen from straight above: a brass stamp with a
 * wooden knob falls from near the camera, growing closer while its shadow tightens, presses
 * down (the paper jolts, a gold shockwave spreads, foil flakes skid outward), lifts straight
 * up and leaves an upright, debossed, metallic, slightly worn imprint, then a sheen sweeps
 * it. Place it with `placement`; stamp with `playKey` or `actionRef.play()`. Pauses off
 * screen; under reduced motion the imprint is simply there. The imprint's words are given
 * to screen readers once it is stamped; the drawing is decorative.
 */
export const GoldStamp = React.forwardRef<HTMLDivElement, GoldStampProps>(
  (
    {
      children,
      ringText = 'AGENT UI · 精选认证 · 2026',
      centerText = '金',
      ink = 'gold',
      force = 6,
      placement = 'bottom-right',
      size = 130,
      autoPlay = true,
      playKey,
      actionRef,
      onComplete,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const root = React.useRef<HTMLDivElement | null>(null);
    const paperRef = React.useRef<HTMLDivElement | null>(null);
    const pressRef = React.useRef<HTMLDivElement | null>(null);
    const impRef = React.useRef<SVGSVGElement | null>(null);
    const fxRef = React.useRef<SVGSVGElement | null>(null);
    const cvRef = React.useRef<HTMLCanvasElement | null>(null);
    const toolRef = React.useRef<SVGSVGElement | null>(null);
    const composed = useComposedRefs<HTMLDivElement | null>(root, ref);
    const u = useIds();
    const [stamped, setStamped] = React.useState(false);
    const cfg = React.useRef({ force, gold: ink !== 'cinnabar' });
    const built = React.useRef<Built | null>(null);
    const parts = React.useRef<Parts | null>(null);
    const [scene] = React.useState<Scene>(() => ({
      render: (tm) =>
        built.current && parts.current
          ? renderStamp(built.current, parts.current, cfg.current.force, cfg.current.gold, tm)
          : false,
      end: () => END,
    }));
    const { player } = useStoryPlayer(root, scene, onComplete);
    React.useLayoutEffect(() => {
      cfg.current = { force, gold: ink !== 'cinnabar' };
    });

    const k = size / 130;
    const build = React.useCallback(() => {
      const r = root.current,
        imp = impRef.current,
        fx = fxRef.current,
        cv = cvRef.current,
        tool = toolRef.current,
        paper = paperRef.current,
        press = pressRef.current;
      if (!r || !imp || !fx || !cv || !tool || !paper || !press) return;
      if (!parts.current || parts.current.stampEl !== tool) {
        const dpr = dprCap();
        cv.width = Math.round(2 * R * k * dpr);
        cv.height = Math.round(2 * R * k * dpr);
        parts.current = {
          tool: drawStamp(tool, u),
          stampEl: tool,
          imp,
          paper,
          press,
          cv,
          ctx: context2d(cv),
          dpr,
          k,
        };
      }
      // perspective centre: the middle of the paper
      const rr = r.getBoundingClientRect(),
        ir = imp.getBoundingClientRect();
      const ox = (ir.left + ir.width / 2 - (rr.left + rr.width / 2)) / k,
        oy = (ir.top + ir.height / 2 - (rr.top + rr.height / 2)) / k;
      built.current = buildStamp(
        imp,
        fx,
        u,
        ringText,
        centerText,
        cfg.current.gold,
        cfg.current.force,
        ox,
        oy,
      );
      setStamped(true);
      player.play();
    }, [player, u, k, ringText, centerText]);
    // the build runs in a task of its own (several stamps replayed together take turns)
    const queued = React.useRef(() => {});
    const play = React.useCallback(() => {
      queued.current();
      queued.current = queueBuild(build);
    }, [build]);
    React.useEffect(() => () => queued.current(), []);

    const first = React.useRef(true);
    React.useEffect(() => {
      const auto = first.current;
      first.current = false;
      if (auto && !autoPlay) return;
      play();
      // replays on playKey, and on a new look (text, ink, force, size)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [playKey, play, ink, force]);
    React.useEffect(() => () => player.stop(), [player]);

    React.useImperativeHandle(actionRef, () => ({ play, seek: (ms: number) => player.seek(ms) }), [
      play,
      player,
    ]);

    const sideStyle = {
      ...style,
      '--aui-fx-stamp-size': `${size}px`,
      '--aui-fx-stamp-box': `${2 * R * k}px`,
      '--aui-fx-stamp-tool': `${300 * k}px`,
    } as React.CSSProperties;
    return (
      <div
        ref={composed}
        className={cn('aui-fx aui-fx-stamp', className)}
        data-placement={placement}
        style={sideStyle}
        {...props}
      >
        <div ref={paperRef} className="aui-fx-stamp-paper">
          {children}
          <div ref={pressRef} className="aui-fx-stamp-press" aria-hidden="true" />
          <svg
            ref={impRef}
            className="aui-fx-stamp-imprint"
            viewBox="0 0 130 130"
            aria-hidden="true"
          />
          {stamped ? (
            <span className="aui-fx-sr">
              {centerText} · {ringText}
            </span>
          ) : null}
        </div>
        <div className="aui-fx-stamp-anchor" aria-hidden="true">
          <svg ref={fxRef} className="aui-fx-stamp-fx" viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} />
          <canvas ref={cvRef} className="aui-fx-stamp-fx" />
          <svg ref={toolRef} className="aui-fx-stamp-tool" viewBox="-150 -150 300 300" />
        </div>
      </div>
    );
  },
);
GoldStamp.displayName = 'GoldStamp';
