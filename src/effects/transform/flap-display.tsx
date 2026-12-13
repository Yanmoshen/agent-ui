import * as React from 'react';
import { graphemes } from '../entrance/split';
import { useMotionGate } from '../use-motion-gate';
import { canAnimate, cubicBezier } from './motion';
import {
  TfRoot,
  clampNum,
  useLatest,
  useReplay,
  useRootRef,
  vars,
  type TransformBaseProps,
} from './shared';

/** Built-in flap character sets; each starts with the blank flap. */
export const FLAP_CHARSETS = {
  digits: ' 0123456789',
  alpha: ' ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  alnum: ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  board: ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:-/',
} as const;
export type FlapCharset = keyof typeof FLAP_CHARSETS;
/** `gold-on-dark`: charcoal flaps with foil characters; `dark-on-gold`: foil flaps, ink characters. */
export type FlapCellStyle = 'gold-on-dark' | 'dark-on-gold';

export interface FlapDisplayProps extends TransformBaseProps {
  /** The text shown; a new value flips every changed cell to it. */
  value: string;
  /** The flaps each cell carries, in order: a built-in set or your own string. Default `board`. */
  charset?: FlapCharset | string;
  /** Number of cells; the value is padded with blanks. Default the value's length. */
  length?: number;
  /** Side the value sits on when shorter than `length`. Default `left`. */
  align?: 'left' | 'right';
  /** Upper-case the value (the built-in sets are upper case). Default true. */
  uppercase?: boolean;
  /** ms per intermediate flip. Default 72. */
  flipDuration?: number;
  /** ms the last flap takes to bounce and settle after it lands. Default 300. */
  landDuration?: number;
  /** Degrees the last flap bounces back up when it lands. 0: none. Default 14. */
  bounce?: number;
  /** ms between one cell starting and the next, left to right. Default 45. */
  stagger?: number;
  /** At most this many flips per cell (a long walk keeps its last flips). Default 12. */
  maxFlips?: number;
  /** Cell width, em. Default 0.8. */
  cellWidth?: number;
  /** Cell height, em. Default 1.24. */
  cellHeight?: number;
  /** Character size inside a cell, em. Default 0.78. */
  glyphSize?: number;
  /** Gap between cells, em. Default 0.07. */
  gap?: number;
  /** Corner radius of a cell, em. Default 0.1. */
  radius?: number;
  /** Cell colours. Default `gold-on-dark`. */
  cellStyle?: FlapCellStyle;
  /** A soft click per flip (Web Audio, generated). Default false. */
  sound?: boolean;
  /** 0–1: click volume. Default 0.22. */
  volume?: number;
  /** Flip from blank on mount. Off: start on `value`. Default true. */
  animateOnMount?: boolean;
  /** Called when every cell has landed. */
  onComplete?: () => void;
}

/**
 * The flaps a cell shows on its way from `from` to `to`, ending with `to`. A split-flap
 * cell only turns forward, so this walks the charset from the flap after `from`,
 * wrapping round; a `from` outside the set starts at the set's first flap, and a `to`
 * outside it falls in one flip. `maxFlips` keeps the last flips of a long walk.
 */
export function flapSequence(
  from: string,
  to: string,
  chars: readonly string[],
  maxFlips = Infinity,
): string[] {
  if (from === to) return [];
  const j = chars.indexOf(to);
  if (j < 0) return [to];
  const i = chars.indexOf(from);
  const out: string[] = [];
  for (let k = i < 0 ? 0 : i + 1; ; k++) {
    const c = chars[k % chars.length]!;
    out.push(c);
    if (k % chars.length === j) break;
  }
  const max = Math.max(1, Math.floor(maxFlips));
  return out.length > max ? out.slice(-max) : out;
}

/** The cells of `value`: graphemes, upper-cased if asked, padded to `length`. */
export function flapCells(
  value: string,
  length?: number,
  align: 'left' | 'right' = 'left',
  uppercase = true,
): string[] {
  const g = graphemes(uppercase ? value.toUpperCase() : value);
  const n = Math.max(g.length, length ?? 0);
  const pad = Array<string>(n - g.length).fill(' ');
  return align === 'right' ? [...pad, ...g] : [...g, ...pad];
}

function playClick(
  ctxRef: { ctx: AudioContext | null; buf: AudioBuffer | null },
  n: number,
  volume: number,
) {
  try {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = (ctxRef.ctx ??= new AC());
    if (ctx.state === 'suspended') void ctx.resume();
    if (!ctxRef.buf) {
      const len = Math.floor(ctx.sampleRate * 0.03);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
      ctxRef.buf = buf;
    }
    const src = ctx.createBufferSource();
    src.buffer = ctxRef.buf;
    src.playbackRate.value = 0.85 + Math.random() * 0.3;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 2200 + Math.random() * 900;
    band.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.value = clampNum(volume, 0, 1) * Math.min(1, 0.45 + 0.08 * n);
    src.connect(band).connect(gain).connect(ctx.destination);
    src.start();
  } catch {
    /* no audio */
  }
}

interface CellRun {
  /** index of the cell */
  i: number;
  /** the flaps it shows: its old character, each one it passes, the new one */
  seq: string[];
  /** ms after the board starts that its first flip starts */
  at: number;
  /** flips heard so far (for the click) */
  heard: number;
  /** drawn as finished (its canvas area cleared, the board below shows through) */
  gone: boolean;
  /** drawn waiting for its turn */
  still: boolean;
}

/**
 * Where the cells sit and how they look, read from the board when a run starts: every
 * cell has the same size, so the tiles' paths and gradients are made once, in a cell's
 * own coordinates.
 */
interface Board {
  w: number;
  h: number;
  dpr: number;
  /** cells' top-left corners */
  at: { x: number; y: number }[];
  cw: number;
  ch: number;
  font: string;
  /** baseline of a glyph from the top of its cell */
  base: number;
  ink: [string, string];
  /** paths of the upper and lower halves */
  path: [Path2D, Path2D];
  tile: [CanvasGradient, CanvasGradient];
  shade: [CanvasGradient, CanvasGradient];
  glint: CanvasGradient;
  edge: string;
  hinge: [string, string];
}

/** A colour custom property, or `fb`. */
const colour = (cs: CSSStyleDeclaration, name: string, fb: string) =>
  cs.getPropertyValue(name).trim() || fb;

function readBoard(root: HTMLElement, row: HTMLElement, ctx: CanvasRenderingContext2D): Board {
  const cs = getComputedStyle(root);
  const cells = Array.from(row.querySelectorAll<HTMLElement>('.aui-fx-flap-cell'));
  const first = cells[0];
  const strip = row.querySelector<HTMLElement>('.aui-fx-flap-strip');
  const ss = strip ? getComputedStyle(strip) : cs;
  const top = row.querySelector<HTMLElement>('.aui-fx-flap-top');
  const cw = first?.offsetWidth ?? 0;
  const ch = first?.offsetHeight ?? 0;
  const font = `${ss.fontStyle} ${ss.fontWeight} ${ss.fontSize} ${ss.fontFamily}`;
  ctx.font = font;
  const m = ctx.measureText('H');
  const asc = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
  const desc = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
  const mid = ch / 2;
  const r = Math.min(parseFloat(top ? getComputedStyle(top).borderTopLeftRadius : '') || 0, mid);
  const upper = new Path2D();
  upper.roundRect(0, 0, cw, mid, [r, r, 0, 0]);
  const lower = new Path2D();
  lower.roundRect(0, mid, cw, mid, [0, 0, r, r]);
  const ramp = (y0: number, y1: number, stops: [number, string][]) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    for (const [o, c] of stops) g.addColorStop(o, c);
    return g;
  };
  const shade = colour(cs, '--fx-shade', 'rgba(0,0,0,0.82)');
  const clear = 'rgba(0,0,0,0)';
  return {
    w: row.offsetWidth,
    h: row.offsetHeight,
    dpr: Math.min(3, window.devicePixelRatio || 1),
    at: cells.map((c) => ({ x: c.offsetLeft, y: c.offsetTop })),
    cw,
    ch,
    font,
    base: (ch - (asc + desc)) / 2 + asc,
    ink: [colour(cs, '--fx-ink-top', '#f9df94'), colour(cs, '--fx-ink-bot', '#dba648')],
    path: [upper, lower],
    tile: [
      ramp(0, mid, [
        [0, colour(cs, '--fx-tile-top-a', '#37322a')],
        [1, colour(cs, '--fx-tile-top-b', '#27231d')],
      ]),
      ramp(mid, ch, [
        [0, colour(cs, '--fx-tile-bot-a', '#1f1c17')],
        [1, colour(cs, '--fx-tile-bot-b', '#161410')],
      ]),
    ],
    // shade gathers toward the hinge on the upper half, the free edge on the lower
    shade: [
      ramp(0, mid, [
        [0, clear],
        [1, shade],
      ]),
      ramp(mid, ch, [
        [0, shade],
        [1, clear],
      ]),
    ],
    glint: ramp(0, mid, [
      [0, colour(cs, '--fx-glint', 'rgba(255,238,190,0.4)')],
      [0.7, clear],
    ]),
    edge: colour(cs, '--fx-tile-edge', 'rgba(255,255,255,0.07)'),
    hinge: [colour(cs, '--fx-hinge', 'rgba(0,0,0,0.78)'), colour(cs, '--fx-hinge-hi', clear)],
  };
}

const gravity = cubicBezier(0.55, 0, 0.95, 0.6);
const landing = cubicBezier(0.3, 0.4, 0.6, 1);
const easeIn = cubicBezier(0.42, 0, 1, 1);
const settleOut = cubicBezier(0.2, 0.7, 0.4, 1);
const fallBack = cubicBezier(0.6, 0, 0.9, 0.5);

/** The landed flap's lift, degrees, at `u` (0–1) of its bounce: up, down, a little up, rest. */
function bounceAt(u: number, b: number) {
  const seg = (a: number, z: number, from: number, to: number, ease: (x: number) => number) =>
    from + (to - from) * ease((u - a) / (z - a));
  if (u >= 1 || u <= 0) return 0;
  if (u < 0.32) return seg(0, 0.32, 0, b, settleOut);
  if (u < 0.62) return seg(0.32, 0.62, b, 0, fallBack);
  if (u < 0.78) return seg(0.62, 0.78, 0, b * 0.22, settleOut);
  return seg(0.78, 1, b * 0.22, 0, easeIn);
}

/**
 * One half of a cell (the context at the cell's corner): its tile and the matching half
 * of `ch`, folded `deg` degrees about the hinge (drawn as the half's foreshortening), with
 * `dark` (0–1) of shade over it and `lit` (0–1) of glint.
 */
function half(
  ctx: CanvasRenderingContext2D,
  b: Board,
  upper: boolean,
  ch: string,
  deg = 0,
  dark = 0,
  lit = 0,
) {
  const mid = b.ch / 2;
  const scale = Math.cos((deg * Math.PI) / 180);
  if (scale <= 0.002) return;
  const k = upper ? 0 : 1;
  ctx.save();
  if (scale < 1) {
    ctx.translate(0, mid);
    ctx.scale(1, scale);
    ctx.translate(0, -mid);
  }
  ctx.fillStyle = b.tile[k];
  ctx.fill(b.path[k]);
  if (upper) {
    ctx.fillStyle = b.edge;
    ctx.fillRect(0, 0, b.cw, 1);
  }
  if (ch.trim()) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, upper ? 0 : mid, b.cw, mid);
    ctx.clip();
    ctx.fillStyle = b.ink[k];
    ctx.fillText(ch, b.cw / 2, b.base);
    ctx.restore();
  }
  if (dark > 0.005) {
    ctx.globalAlpha = Math.min(1, dark);
    ctx.fillStyle = b.shade[k];
    ctx.fill(b.path[k]);
  }
  if (lit > 0.005 && upper) {
    ctx.globalAlpha = Math.min(1, lit);
    ctx.fillStyle = b.glint;
    ctx.fill(b.path[k]);
  }
  ctx.restore();
}

/** The seam between the halves: a dark line, a lit lip under it, a pin at each end. */
function hinge(ctx: CanvasRenderingContext2D, b: Board) {
  const mid = Math.round(b.ch / 2);
  ctx.fillStyle = b.hinge[1];
  ctx.fillRect(0, mid, b.cw, 1);
  ctx.fillStyle = b.hinge[0];
  ctx.fillRect(0, mid - 1, b.cw, 1);
  const pw = Math.max(1, b.ch * 0.04);
  const ph = Math.max(2, b.ch * 0.11);
  ctx.fillRect(-pw * 0.3, mid - ph / 2, pw, ph);
  ctx.fillRect(b.cw - pw * 0.7, mid - ph / 2, pw, ph);
}

/**
 * 机场翻牌 — a split-flap board. Each cell turns its upper flap down through the
 * characters between the old and the new one: the falling flap catches the light as it
 * tips and darkens as it turns away, the half it uncovers comes out of shadow, and the
 * last flap lands with a small bounce on its hinge. Cells start one after another, left
 * to right; an optional soft click per flip. The board itself is plain DOM that shows the
 * value at rest; while it turns, the moving flaps are drawn on a canvas laid over it (one
 * frame loop, no layout, no style work), so a long board stays cheap. Off-screen, in
 * hidden tabs and under reduced motion the board shows the new value at once.
 */
export const FlapDisplay = React.forwardRef<HTMLElement, FlapDisplayProps>(
  (
    {
      value,
      charset = 'board',
      length,
      align = 'left',
      uppercase = true,
      flipDuration = 72,
      landDuration = 300,
      bounce = 14,
      stagger = 45,
      maxFlips = 12,
      cellWidth = 0.8,
      cellHeight = 1.24,
      glyphSize = 0.78,
      gap = 0.07,
      radius = 0.1,
      cellStyle = 'gold-on-dark',
      sound = false,
      volume = 0.22,
      animateOnMount = true,
      onComplete,
      playKey,
      actionRef,
      style,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const gate = useMotionGate(rootRef, true);
    const { run } = useReplay(playKey, actionRef);
    const target = React.useMemo(
      () => flapCells(value, length, align, uppercase),
      [value, length, align, uppercase],
    );
    const set = charset in FLAP_CHARSETS ? FLAP_CHARSETS[charset as FlapCharset] : charset;
    const chars = React.useMemo(() => {
      const base = graphemes(set);
      if (base[0] !== ' ') base.unshift(' ');
      return [...new Set(base)];
    }, [set]);

    const canvas = React.useRef<HTMLCanvasElement>(null);
    const runs = React.useRef<CellRun[]>([]);
    const board = React.useRef<Board | null>(null);
    /** the character each cell shows at rest */
    const shown = React.useRef<string[]>([]);
    const frame = React.useRef(0);
    const t0 = React.useRef(0);
    const last = React.useRef<{ run: number } | null>(null);
    const audio = React.useRef<{ ctx: AudioContext | null; buf: AudioBuffer | null }>({
      ctx: null,
      buf: null,
    });
    const done = useLatest(onComplete);
    const opts = useLatest({
      flipDuration,
      landDuration,
      bounce,
      stagger,
      maxFlips,
      sound,
      volume,
      animateOnMount,
      chars,
      running: gate.running,
      reduced: gate.reduced,
    });

    /** Stops the run: the canvas is cleared and the board below shows the value. */
    const finishAll = React.useCallback(() => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      const any = runs.current.some((r) => !r.gone);
      runs.current = [];
      const cv = canvas.current;
      if (cv && board.current) cv.getContext('2d')?.clearRect(0, 0, cv.width, cv.height);
      return any;
    }, []);

    const draw = React.useCallback(
      (now: number) => {
        const cv = canvas.current;
        const b = board.current;
        const ctx = cv?.getContext('2d');
        if (!cv || !b || !ctx) return;
        const o = opts.current;
        const fd = Math.max(16, o.flipDuration);
        const ld = Math.max(0, o.landDuration);
        const t = now - t0.current;
        let live = 0;
        let flips = 0;
        ctx.font = b.font;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        for (const r of runs.current) {
          if (r.gone) continue;
          const c = b.at[r.i];
          if (!c) continue;
          const n = r.seq.length - 1;
          const u = t - r.at;
          // a cell that has landed and settled leaves the board below to show
          // (drawn in the cell's own coordinates)
          ctx.setTransform(b.dpr, 0, 0, b.dpr, b.dpr * c.x, b.dpr * c.y);
          if (u >= n * fd + ld) {
            ctx.clearRect(-2, -2, b.cw + 4, b.ch + 4);
            r.gone = true;
            continue;
          }
          live++;
          // a cell waiting its turn shows its old character, drawn once
          if (u < 0 && r.still) continue;
          r.still = u < 0;
          ctx.clearRect(-2, -2, b.cw + 4, b.ch + 4);
          if (u < 0) {
            half(ctx, b, true, r.seq[0]!);
            half(ctx, b, false, r.seq[0]!);
          } else if (u < n * fd) {
            const k = Math.floor(u / fd);
            const p = (u - k * fd) / fd;
            const cur = r.seq[k]!;
            const next = r.seq[k + 1]!;
            // behind the flaps: the next character's top, coming out of shadow, and the
            // current one's bottom
            half(ctx, b, true, next, 0, p < 0.5 ? 0.5 - 0.76 * p : 0.12 * (2 - 2 * p));
            half(ctx, b, false, cur);
            if (p < 0.5) {
              // the upper flap falls under gravity, glinting as it tips, darkening as it turns
              const q = p / 0.5;
              const lit = p < 0.16 ? p / 0.16 : p < 0.42 ? 1 - (p - 0.16) / 0.26 : 0;
              half(ctx, b, true, cur, 90 * gravity(q), 0.7 * easeIn(q), 0.75 * lit);
            } else {
              // the lower flap swings down and comes out of its shadow as it lands
              const q = landing((p - 0.5) / 0.5);
              half(ctx, b, false, next, 90 * (1 - q), 0.6 * (1 - q));
            }
            const heard = Math.min(n, k + 1);
            flips += heard - r.heard;
            r.heard = heard;
          } else {
            const last = r.seq[n]!;
            half(ctx, b, true, last);
            // the last flap bounces on its hinge, then rests
            const lift = o.bounce > 0 && ld > 0 ? bounceAt((u - n * fd) / ld, o.bounce) : 0;
            // what the lifted flap uncovers: the backs of the flaps behind it, in shadow
            if (lift > 0) half(ctx, b, false, ' ', 0, 0.9);
            half(ctx, b, false, last, lift, lift / 60);
          }
          hinge(ctx, b);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (flips && o.sound) playClick(audio.current, flips, o.volume);
        if (live) frame.current = requestAnimationFrame(draw);
        else {
          frame.current = 0;
          runs.current = [];
          ctx.clearRect(0, 0, cv.width, cv.height);
          done.current?.();
        }
      },
      [opts, done],
    );

    // a new value (or a replay): every changed cell gets the flaps it will pass and a turn
    // on the stagger; the board below already shows the new value
    React.useLayoutEffect(() => {
      const root = rootRef.current;
      if (!root) return;
      const o = opts.current;
      const first = last.current === null;
      const replay = !first && last.current!.run !== run;
      last.current = { run };
      const restart = replay || (first && o.animateOnMount);
      finishAll();
      const animate =
        !o.reduced &&
        o.running &&
        (!first || o.animateOnMount) &&
        // a browser that animates also draws (a test DOM does neither)
        canAnimate(root) &&
        !!canvas.current?.getContext('2d');
      let rank = 0;
      const list: CellRun[] = [];
      target.forEach((to, i) => {
        const from = restart ? ' ' : (shown.current[i] ?? to);
        shown.current[i] = to;
        if (!animate) return;
        const seq = flapSequence(from, to, o.chars, o.maxFlips);
        if (!seq.length) return;
        list.push({
          i,
          seq: [from, ...seq],
          at: rank++ * Math.max(0, o.stagger),
          heard: 0,
          gone: false,
          still: false,
        });
      });
      shown.current.length = target.length;
      if (!list.length) {
        if (!first || restart) queueMicrotask(() => done.current?.());
        return;
      }
      runs.current = list;
      // the first frame reads the board (its layout is done by then) and draws the run
      frame.current = requestAnimationFrame((now) => {
        const cv = canvas.current;
        const row = cv?.parentElement;
        const ctx = cv?.getContext('2d');
        if (!cv || !row || !ctx) return;
        const b = readBoard(root, row, ctx);
        board.current = b;
        const w = Math.round(b.w * b.dpr);
        const h = Math.round(b.h * b.dpr);
        if (cv.width !== w) cv.width = w;
        if (cv.height !== h) cv.height = h;
        t0.current = now;
        draw(now);
      });
    }, [target, run, rootRef, opts, finishAll, draw, done]);

    // leaving the screen lands every cell at once
    React.useEffect(() => {
      if (!gate.running && finishAll()) done.current?.();
    }, [gate.running, finishAll, done]);

    React.useEffect(
      () => () => {
        cancelAnimationFrame(frame.current);
        void audio.current.ctx?.close();
      },
      [],
    );

    // the board at rest: plain cells with the value
    const visual = React.useMemo(
      () => (
        <span className="aui-fx-flap-row" aria-hidden="true">
          {target.map((ch, i) => (
            <span key={i} className="aui-fx-flap-cell">
              <span className="aui-fx-flap-face aui-fx-flap-top">
                <span className="aui-fx-flap-strip">{ch}</span>
              </span>
              <span className="aui-fx-flap-face aui-fx-flap-bot">
                <span className="aui-fx-flap-strip">{ch}</span>
              </span>
              <i className="aui-fx-flap-hinge" />
            </span>
          ))}
          <canvas ref={canvas} className="aui-fx-flap-canvas" />
        </span>
      ),
      [target],
    );

    return (
      <TfRoot
        ref={ref}
        fx="aui-fx-flap"
        text={value}
        data-cell={cellStyle}
        style={vars(
          {
            '--fx-cw': cellWidth,
            '--fx-ch': cellHeight,
            '--fx-glyph': glyphSize,
            '--fx-gap': `${gap}em`,
            '--fx-radius': `${radius}em`,
          },
          style,
        )}
        {...props}
      >
        {visual}
      </TfRoot>
    );
  },
);
FlapDisplay.displayName = 'FlapDisplay';
