import * as React from 'react';
import { cn } from '../../lib/cn';
import { graphemes, textOf } from '../entrance/split';
import { getStrokes as defaultGetStrokes, type StrokeData } from '../strokes';
import type { TextEffectElement } from '../text/shared';
import { progressAt, tipFade, type CanvasJob } from './canvas';
import { penStroke, type Box, type PenFrame, type PenStroke, type Pt } from './geometry';
import {
  FoilGradient,
  PenPath,
  PlayCanvas,
  StrokeArt,
  clearCanvas,
  geoKey,
  playPens,
  strokesBox,
  useKeyed,
  useLatest,
  useRootRef,
  useStrokeIds,
  useStrokeMeasure,
  useStrokePlay,
  vars,
  type StrokeOneShotProps,
} from './shared';

export interface HandwriteTextProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'color' | 'children'>, StrokeOneShotProps {
  /** The element to render. Default `span`. */
  as?: TextEffectElement;
  /** The text: a string, or inline children whose text is used. */
  children?: React.ReactNode;
  /** Pen speed at full pace, em per second (it slows at turns and ends). Default 3. */
  speed?: number;
  /** ms the pen is lifted between strokes. Default 70. */
  strokeDelay?: number;
  /** ms between characters. Default 160. */
  charDelay?: number;
  /** ms before the first stroke. Default 0. */
  delay?: number;
  /** Pen width, em. Default 0.05. */
  penWidth?: number;
  /** 0–1: how much the width swells where the pen slows. Default 0.6. */
  pressure?: number;
  /** Fill the characters in gold once they are written. Default true. */
  fill?: boolean;
  /** ms the fill takes to come in. Default 700. */
  fillDuration?: number;
  /** 0–1: the bright glow of the pen tip. 0: none. Default 0.7. */
  penGlow?: number;
  /** A flat colour instead of the theme's gold foil. */
  color?: string;
  /**
   * Stroke-order data for one Chinese character (null: none). Default: the bundled data
   * (`agent-ui/effects/strokes`, the same chunks InkText loads). Characters without data,
   * Latin letters included, are traced along their outline instead.
   */
  getStrokes?: (char: string) => Promise<StrokeData | null> | StrokeData | null;
}

const CJK = /[⺀-鿿豈-﫿]/;

interface HanGlyph {
  kind: 'han';
  i: number;
  strokes: PenStroke[];
  /** Outline paths (1024 box, y up) and the transform that places them. */
  outlines: string[];
  transform: string;
}
interface OutlineGlyph {
  kind: 'outline';
  i: number;
  ch: string;
  x: number;
  y: number;
  /** Dash length that covers the longest contour (estimated from the advance). */
  dash: number;
  frames: PenFrame[];
  /** Nominal ms at 1 px/ms. */
  nominal: number;
}
type Glyph = HanGlyph | OutlineGlyph;

interface Geo {
  glyphs: Glyph[];
  w: number;
  h: number;
  fs: number;
  /** The root's font, for the canvas. */
  font: string;
  /** Matrix (a, b, c, d, e, f) of each Chinese glyph's outlines, for the canvas fill. */
  mats: Map<number, [number, number, number, number, number, number]>;
}

/** Resolves the stroke data for every distinct CJK character of `text`. */
function useStrokeData(
  text: string,
  getStrokes: HandwriteTextProps['getStrokes'] = defaultGetStrokes,
) {
  const [state, setState] = React.useState<{ text: string; map: Map<string, StrokeData | null> }>({
    text: '',
    map: new Map(),
  });
  React.useEffect(() => {
    let live = true;
    const chars = [...new Set(graphemes(text).filter((g) => CJK.test(g)))];
    Promise.all(
      chars.map(async (c) => {
        try {
          return [c, await getStrokes(c)] as const;
        } catch {
          return [c, null] as const;
        }
      }),
    ).then((pairs) => {
      if (live) setState({ text, map: new Map(pairs) });
    });
    return () => {
      live = false;
    };
  }, [text, getStrokes]);
  return state.text === text ? state.map : null;
}

/**
 * 手写描字 — the text is written stroke by stroke with a gold pen: Chinese characters in
 * their real stroke order (the bundled Make Me a Hanzi data that InkText uses, loaded per
 * chunk, no network), other characters traced round their outline in one pass. The line
 * swells where the pen slows, pools a little ink where it lands and turns, and a bright tip
 * leads it; afterwards the characters can fill in gold. The real text stays in place
 * (transparent, selectable, read once); the drawing is an `aria-hidden` SVG over it.
 */
export const HandwriteText = React.forwardRef<HTMLElement, HandwriteTextProps>(
  (
    {
      as,
      speed = 3,
      strokeDelay = 70,
      charDelay = 160,
      delay = 0,
      penWidth = 0.05,
      pressure = 0.6,
      fill = true,
      fillDuration = 700,
      penGlow = 0.7,
      color,
      getStrokes,
      trigger,
      playKey,
      actionRef,
      onComplete,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const textRef = React.useRef<HTMLSpanElement>(null);
    const probeRef = React.useRef<HTMLSpanElement>(null);
    const artRef = React.useRef<SVGSVGElement>(null);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const u = useStrokeIds();
    const text = textOf(children);
    const data = useStrokeData(text, getStrokes);
    const [geo, setGeo, geoId] = useKeyed<Geo | null>(null);

    const measure = () => {
      const node = textRef.current?.lastChild;
      const art = artRef.current ?? rootRef.current;
      const probe = probeRef.current;
      if (!data || !node || node.nodeType !== 3 || !art || !probe || !rootRef.current) return;
      const cs = getComputedStyle(rootRef.current);
      const fs = parseFloat(cs.fontSize) || 16;
      const lh = parseFloat(cs.lineHeight) || fs * 1.2;
      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const mats: Geo['mats'] = new Map();
      const o = (artRef.current ?? rootRef.current).getBoundingClientRect();
      const range = document.createRange();
      if (typeof range.getClientRects !== 'function') return; // no layout (jsdom)
      const W = Math.max(0.3, penWidth * fs);
      const gs = graphemes(text);
      const glyphs: Glyph[] = [];
      const base = probe.getBoundingClientRect().top - o.top;
      let at = 0,
        line0 = NaN;
      const nums: number[] = [fs, W, pressure];
      gs.forEach((g, i) => {
        const a = at;
        at += g.length;
        if (!g.trim()) return;
        range.setStart(node, a);
        range.setEnd(node, at);
        const r = range.getClientRects()[0];
        if (!r || r.width < 0.5) return;
        const x = r.left - o.left,
          y = r.top - o.top;
        // one baseline per line: the probe's on the first, a line-height further per line
        if (Number.isNaN(line0)) line0 = r.top - o.top + r.height / 2;
        const lineNo = Math.max(0, Math.round((y + r.height / 2 - line0) / lh));
        const baseline = base + lineNo * lh;
        nums.push(x, y);
        const d = data.get(g);
        if (d && d.medians.length) {
          const size = fs;
          const sc = size / 1024;
          const X = x + (r.width - size) / 2,
            Y = y + r.height / 2 - size / 2;
          const toPx = (p: readonly number[]): Pt => [X + p[0]! * sc, Y + (900 - p[1]!) * sc];
          mats.set(i, [sc, 0, 0, -sc, X, Y + 900 * sc]);
          glyphs.push({
            kind: 'han',
            i,
            strokes: d.medians.map((m, j) =>
              penStroke(m.map(toPx), { width: W, pressure, seed: i * 31 + j + 1 }),
            ),
            outlines: d.strokes,
            transform: `translate(${X} ${Y}) scale(${sc}) translate(0 900) scale(1 -1)`,
          });
        } else {
          // traced round the outline: one dash per contour, long enough for the longest
          const dash = Math.max(fs, 2.6 * (r.width + 0.7 * fs));
          const profile = penStroke(
            [
              [0, 0],
              [dash, 0],
            ],
            { width: W, pressure: 0, seed: i + 1 },
          );
          glyphs.push({
            kind: 'outline',
            i,
            ch: g,
            x,
            y: baseline,
            dash,
            frames: profile.frames,
            nominal: (r.width + 0.7 * fs) * 1.1,
          });
        }
      });
      setGeo(
        `${text}|${geoKey(nums)}|${data.size}`,
        glyphs.length ? { glyphs, w: o.width, h: o.height, fs, font, mats } : null,
      );
    };
    useStrokeMeasure(rootRef, measure, [data, text, penWidth, pressure]);

    // timing (ms): strokes one after another, a pause between characters, then the fill
    const pxPerMs = (Math.max(0.05, speed) * (geo?.fs ?? 16)) / 1000;
    const plan = React.useMemo(() => {
      if (!geo) return { items: [] as { g: Glyph; s: number; d: number; j: number }[], end: 0 };
      const items: { g: Glyph; s: number; d: number; j: number }[] = [];
      let t = Math.max(0, delay);
      geo.glyphs.forEach((g, k) => {
        if (k > 0) t += Math.max(0, charDelay);
        if (g.kind === 'han') {
          g.strokes.forEach((st, j) => {
            if (j > 0) t += Math.max(0, strokeDelay);
            const d = st.duration / pxPerMs;
            items.push({ g, s: t, d, j });
            t += d;
          });
        } else {
          const d = g.nominal / pxPerMs;
          items.push({ g, s: t, d, j: 0 });
          t += d;
        }
      });
      return { items, end: t };
    }, [geo, pxPerMs, delay, charDelay, strokeDelay]);

    const glow = Math.max(0, Math.min(1, penGlow));
    // the canvas covers the text box and every stroke (glow included)
    const box = React.useMemo<Box | null>(() => {
      if (!geo) return null;
      const pens = geo.glyphs.flatMap((g) => (g.kind === 'han' ? g.strokes : []));
      const m = geo.fs * 0.3;
      const t = { x: -m, y: -m, w: geo.w + m * 2, h: geo.h + m * 2 };
      if (!pens.length) return t;
      const p = strokesBox(pens, glow);
      const x = Math.min(t.x, p.x),
        y = Math.min(t.y, p.y);
      return {
        x,
        y,
        w: Math.max(t.x + t.w, p.x + p.w) - x,
        h: Math.max(t.y + t.h, p.y + p.h) - y,
      };
    }, [geo, glow]);
    const latest = useLatest({ plan, box, glow, color, fill, fillDuration, penWidth });

    const play = (done: () => void) => {
      const L = latest.current;
      const art = artRef.current;
      if (!geo || !L.box || !art) return null;
      const fs = geo.fs;
      const W = Math.max(0.3, L.penWidth * fs);
      const tip = Math.max(fs * L.penWidth * 2.4, 3);
      const pens: PenStroke[] = [];
      const times: { start: number; duration: number }[] = [];
      for (const it of L.plan.items)
        if (it.g.kind === 'han') {
          pens.push(it.g.strokes[it.j]!);
          times.push({ start: it.s, duration: it.d });
        }
      const outlines = new Map<number, Path2D[]>();
      const fillStart = L.plan.end + 80;
      const fillMs = Math.max(1, L.fillDuration);
      return playPens(
        canvasRef.current,
        rootRef.current,
        L.box,
        pens,
        times,
        {
          delay: 0,
          glow: L.glow,
          color: L.color,
          foil: { x1: 0, y1: 0, x2: fs * 1.1, y2: fs * 0.85 },
          end: L.fill ? fillStart + fillMs : L.plan.end,
          // Latin and other glyphs: traced round the outline, one dash per contour
          extra: (paint, pal) =>
            L.plan.items.flatMap((it): CanvasJob[] => {
              const g = it.g;
              if (g.kind !== 'outline') return [];
              const stroke = (ctx: CanvasRenderingContext2D, s: number | null) => {
                ctx.font = geo.font;
                ctx.lineWidth = W;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = paint;
                ctx.setLineDash(s === null ? [] : [g.dash, g.dash]);
                ctx.lineDashOffset = s === null ? 0 : g.dash * (1 - s);
                ctx.strokeText(g.ch, g.x, g.y);
                ctx.setLineDash([]);
              };
              return [
                {
                  start: it.s,
                  duration: it.d,
                  draw: (ctx, t) => stroke(ctx, progressAt(g.frames, t)),
                  done: (ctx) => stroke(ctx, null),
                  over: (ctx, t) => {
                    const f = tipFade(t, g.frames.length - 1);
                    if (f <= 0) return;
                    const s = progressAt(g.frames, t);
                    ctx.save();
                    ctx.font = geo.font;
                    ctx.lineCap = 'round';
                    ctx.setLineDash([tip, g.dash * 2]);
                    ctx.lineDashOffset = tip - g.dash * s;
                    if (L.glow > 0) {
                      ctx.globalAlpha = f * L.glow * 0.42;
                      ctx.strokeStyle = pal.glow;
                      ctx.lineWidth = W * (1.6 + L.glow * 2.4);
                      ctx.strokeText(g.ch, g.x, g.y);
                    }
                    ctx.globalAlpha = f;
                    ctx.strokeStyle = pal.tip;
                    ctx.lineWidth = Math.max(0.8, W * 0.6);
                    ctx.strokeText(g.ch, g.x, g.y);
                    ctx.restore();
                  },
                },
              ];
            }),
          // the fill comes in under the pen lines once everything is written
          under: L.fill
            ? (ctx, ms, paint) => {
                if (ms < fillStart) return;
                const k = Math.min(1, (ms - fillStart) / fillMs);
                ctx.save();
                ctx.globalAlpha = 1 - (1 - k) * (1 - k) * (1 - k);
                for (const g of geo.glyphs) {
                  if (g.kind === 'han') {
                    let ps = outlines.get(g.i);
                    if (!ps) outlines.set(g.i, (ps = g.outlines.map((d) => new Path2D(d))));
                    const m = geo.mats.get(g.i)!;
                    ctx.save();
                    ctx.transform(...m);
                    ctx.fillStyle = paint;
                    for (const p of ps) ctx.fill(p);
                    ctx.restore();
                  } else {
                    ctx.font = geo.font;
                    ctx.fillStyle = paint;
                    ctx.fillText(g.ch, g.x, g.y);
                  }
                }
                ctx.restore();
              }
            : undefined,
        },
        done,
      );
    };
    const finalize = () => clearCanvas(canvasRef.current);

    const { state, hover } = useStrokePlay({
      rootRef,
      artRef,
      trigger,
      playKey,
      actionRef,
      onComplete,
      ready: !!geo,
      geometry: `${geoId}|${speed}|${strokeDelay}|${charDelay}|${delay}|${fill}|${fillDuration}`,
      play,
      finalize,
    });

    const paint = color ?? `url(#${u('foil')})`;
    const art = React.useMemo(() => {
      if (!geo) return null;
      const fs = geo.fs;
      const W = Math.max(0.3, penWidth * fs);
      return (
        <>
          <defs>
            <FoilGradient id={u('foil')} x1={0} y1={0} x2={fs * 1.1} y2={fs * 0.85} />
          </defs>
          {fill ? (
            <g className="aui-fx-hw-fill" fill={paint}>
              {geo.glyphs.map((g) =>
                g.kind === 'han' ? (
                  <g key={g.i} transform={g.transform}>
                    {g.outlines.map((d, j) => (
                      <path key={j} d={d} />
                    ))}
                  </g>
                ) : (
                  <text key={g.i} x={g.x} y={g.y}>
                    {g.ch}
                  </text>
                ),
              )}
            </g>
          ) : null}
          {geo.glyphs.map((g) =>
            g.kind === 'han' ? (
              <g key={g.i} data-g={g.i}>
                {g.strokes.map((st, j) => (
                  <PenPath key={j} st={st} fill={paint} />
                ))}
              </g>
            ) : (
              <text
                key={g.i}
                className="aui-fx-hw-line"
                x={g.x}
                y={g.y}
                fill="none"
                stroke={paint}
                strokeWidth={W}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {g.ch}
              </text>
            ),
          )}
        </>
      );
    }, [geo, fill, paint, penWidth, u]);

    const Comp = (as ?? 'span') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-st aui-fx-st-cv aui-fx-hw', className)}
        data-state={state}
        style={vars({}, style)}
        {...hover}
        {...props}
      >
        <span ref={textRef} className="aui-fx-hw-text">
          <span ref={probeRef} className="aui-fx-hw-base" aria-hidden="true" />
          {text}
        </span>
        <StrokeArt ref={artRef} className="aui-fx-hw-art">
          {art}
        </StrokeArt>
        <PlayCanvas ref={canvasRef} box={box} />
      </Comp>
    );
  },
);
HandwriteText.displayName = 'HandwriteText';
