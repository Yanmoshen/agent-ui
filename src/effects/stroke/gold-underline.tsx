import * as React from 'react';
import { cn } from '../../lib/cn';
import { textOf } from '../entrance/split';
import type { TextEffectElement } from '../text/shared';
import {
  lineBoxes,
  penStroke,
  shareTime,
  underlineLines,
  type PenStroke,
  type UnderlineStyle,
} from './geometry';
import {
  FoilGradient,
  PenPath,
  PlayCanvas,
  StrokeArt,
  clearCanvas,
  geoKey,
  playPens,
  relRects,
  strokesBox,
  useKeyed,
  useLatest,
  useRootRef,
  useStrokeIds,
  useStrokeMeasure,
  useStrokePlay,
  type StrokeOneShotProps,
} from './shared';

export interface GoldUnderlineProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'color'>, StrokeOneShotProps {
  /** The element to render. Default `span` (inline, so it wraps with the text). */
  as?: TextEffectElement;
  /** `straight`, `wobble` (a hand drawing it), `double` or `wave`. Default `wobble`. */
  variant?: UnderlineStyle;
  /** Line thickness, em. Default 0.07. */
  thickness?: number;
  /** Distance below the text's box, em (negative: closer). Default 0. */
  offset?: number;
  /** ms for the whole underline, every line included. Default 900. */
  duration?: number;
  /** ms before it starts. Default 0. */
  delay?: number;
  /** 0–1: how much the width swells where the pen slows. Default 0.5. */
  pressure?: number;
  /** 0–1: the bright glow of the pen tip. 0: none. Default 0.6. */
  penGlow?: number;
  /** Seed of the hand wobble: the same seed draws the same line. Default 1. */
  seed?: number;
  /** A flat colour instead of the theme's gold foil. */
  color?: string;
}

interface Geo {
  strokes: PenStroke[];
  fs: number;
}

/**
 * 金线下划线 — a gold pen line drawn under inline text. It follows the text across line
 * breaks: one line per line box, drawn in reading order, each swelling where the pen slows
 * and led by a bright tip. Styles: straight, a slight hand wobble, double or wave. The text
 * is untouched; the line is an `aria-hidden` SVG laid over it, measured on mount and on
 * resize.
 */
export const GoldUnderline = React.forwardRef<HTMLElement, GoldUnderlineProps>(
  (
    {
      as,
      variant = 'wobble',
      thickness = 0.07,
      offset = 0,
      duration = 900,
      delay = 0,
      pressure = 0.5,
      penGlow = 0.6,
      seed = 1,
      color,
      trigger,
      playKey,
      actionRef,
      onComplete,
      className,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const contentRef = React.useRef<HTMLSpanElement>(null);
    const artRef = React.useRef<SVGSVGElement>(null);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const u = useStrokeIds();
    const [geo, setGeo, geoId] = useKeyed<Geo | null>(null);

    const measure = () => {
      const c = contentRef.current,
        art = artRef.current,
        root = rootRef.current;
      if (!c || !art || !root) return;
      const fs = parseFloat(getComputedStyle(root).fontSize) || 16;
      const lines = lineBoxes(relRects(c, art));
      const W = Math.max(0.4, thickness * fs);
      const strokes: PenStroke[] = [];
      lines.forEach((l, i) => {
        const y = l.y + l.h + offset * fs + W * 0.5;
        underlineLines(l.x, l.x + l.w, y, variant, W, fs, seed * 37 + i).forEach((pts, j) =>
          strokes.push(
            penStroke(pts, {
              width: W,
              pressure,
              seed: seed * 101 + i * 7 + j,
              linger: 0.55,
              taper: 0.6,
            }),
          ),
        );
      });
      setGeo(
        `${geoKey(lines.flatMap((l) => [l.x, l.y, l.w, l.h]))}|${fs}|${variant}|${thickness}|${offset}|${pressure}|${seed}`,
        strokes.length ? { strokes, fs } : null,
      );
    };
    useStrokeMeasure(rootRef, measure, [
      variant,
      thickness,
      offset,
      pressure,
      seed,
      textOf(children),
    ]);

    const times = React.useMemo(
      () =>
        geo
          ? shareTime(
              geo.strokes.map((s) => s.duration),
              Math.max(1, duration),
              Math.min(120, duration * 0.08),
            )
          : [],
      [geo, duration],
    );
    const glow = Math.max(0, Math.min(1, penGlow));
    const box = React.useMemo(() => (geo ? strokesBox(geo.strokes, glow) : null), [geo, glow]);
    const foil = geo ? { x1: 0, y1: 0, x2: geo.fs * 2.4, y2: geo.fs * 0.6 } : null;
    const timing = useLatest({ times, delay, glow, color, box, foil });

    const play = (done: () => void) => {
      const t = timing.current;
      if (!geo || !t.box || !t.foil) return null;
      return playPens(
        canvasRef.current,
        rootRef.current,
        t.box,
        geo.strokes,
        t.times,
        {
          delay: t.delay,
          glow: t.glow,
          color: t.color,
          foil: t.foil,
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
      geometry: `${geoId}|${duration}|${delay}`,
      play,
      finalize,
    });

    const paint = color ?? `url(#${u('foil')})`;
    const art = React.useMemo(
      () =>
        geo ? (
          <>
            <defs>
              <FoilGradient id={u('foil')} x1={0} y1={0} x2={geo.fs * 2.4} y2={geo.fs * 0.6} />
            </defs>
            {geo.strokes.map((st, i) => (
              <PenPath key={i} st={st} fill={paint} />
            ))}
          </>
        ) : null,
      [geo, paint, u],
    );

    const Comp = (as ?? 'span') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-st aui-fx-st-cv aui-fx-ul', className)}
        data-state={state}
        {...hover}
        {...props}
      >
        <span ref={contentRef} className="aui-fx-st-content">
          {children}
        </span>
        <StrokeArt ref={artRef} className="aui-fx-st-pin">
          {art}
        </StrokeArt>
        <PlayCanvas ref={canvasRef} box={box} />
      </Comp>
    );
  },
);
GoldUnderline.displayName = 'GoldUnderline';
