import * as React from 'react';
import { cn } from '../../lib/cn';
import { textOf } from '../entrance/split';
import type { TextEffectElement } from '../text/shared';
import { lineBoxes, markerBands, pathD, penStroke, shareTime, type MarkerBand } from './geometry';
import { canAnimate } from '../transform/motion';
import { playTracks, type Track } from './player';
import {
  StrokeArt,
  clearInline,
  geoKey,
  relRects,
  useKeyed,
  useLatest,
  useRootRef,
  useStrokeMeasure,
  useStrokePlay,
  vars,
  type StrokeOneShotProps,
} from './shared';

export interface HighlighterProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'color'>, StrokeOneShotProps {
  /** The element to render. Default `span` (inline, so it wraps with the text). */
  as?: TextEffectElement;
  /** Marker colour. Default the theme's translucent gold. */
  color?: string;
  /** 0–1 opacity of the ink. Default the theme's (0.5 light, 0.34 dark). */
  opacity?: number;
  /** Largest tilt of a sweep, degrees. Default 1.2. */
  angleJitter?: number;
  /** ms for the whole highlight, every line included. Default 900. */
  duration?: number;
  /** ms before it starts. Default 0. */
  delay?: number;
  /** Space around the text, em: one number, or `[x, y]`. Default `[0.16, 0.02]`. */
  padding?: number | readonly [number, number];
  /** A line longer than this (em) takes two overlapping sweeps. Default 16. */
  maxSweep?: number;
  /** Seed of the rough edges: the same seed draws the same marks. Default 1. */
  seed?: number;
}

interface Geo {
  bands: MarkerBand[];
  /** Sweep keyframes per band (0–1 time → 0–1 reveal), from a hand speed curve. */
  frames: { t: number; s: number }[][];
}

/**
 * 荧光笔划过 — a translucent gold marker sweeps behind inline text, line by line. The marks
 * have rough felt edges and slanted ends, tilt slightly, show the felt's grain and pool a
 * little darker where the marker starts and stops; where two sweeps overlap the ink is
 * darker. The text is untouched and stays on top; the marks are an `aria-hidden` SVG
 * behind it, revealed with `clip-path`.
 */
export const Highlighter = React.forwardRef<HTMLElement, HighlighterProps>(
  (
    {
      as,
      color,
      opacity,
      angleJitter = 1.2,
      duration = 900,
      delay = 0,
      padding = [0.16, 0.02],
      maxSweep = 16,
      seed = 1,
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
    const contentRef = React.useRef<HTMLSpanElement>(null);
    const artRef = React.useRef<SVGSVGElement>(null);
    const [geo, setGeo, geoId] = useKeyed<Geo | null>(null);
    const [px, py] = typeof padding === 'number' ? [padding, padding] : padding;

    const measure = () => {
      const c = contentRef.current,
        art = artRef.current,
        root = rootRef.current;
      if (!c || !art || !root) return;
      const fs = parseFloat(getComputedStyle(root).fontSize) || 16;
      const lines = lineBoxes(relRects(c, art));
      const padded = lines.map((l) => ({
        x: l.x - px * fs,
        y: l.y - py * fs,
        w: l.w + px * fs * 2,
        h: l.h + py * fs * 2,
      }));
      const bands = markerBands(padded, angleJitter, seed, maxSweep * fs);
      const frames = bands.map(
        (b, i) =>
          penStroke(
            [
              [b.x0, 0],
              [b.x1, 0],
            ],
            { width: fs * 0.3, seed: seed + i, linger: 0.7, pressure: 0 },
          ).frames,
      );
      setGeo(
        `${geoKey(padded.flatMap((l) => [l.x, l.y, l.w, l.h]))}|${angleJitter}|${seed}|${maxSweep}`,
        bands.length ? { bands, frames } : null,
      );
    };
    useStrokeMeasure(rootRef, measure, [px, py, angleJitter, maxSweep, seed, textOf(children)]);

    const times = React.useMemo(
      () =>
        geo
          ? shareTime(
              geo.bands.map((b) => b.x1 - b.x0),
              Math.max(1, duration),
              Math.min(110, duration * 0.08),
            )
          : [],
      [geo, duration],
    );
    const timing = useLatest({ times, delay });

    const prepare = (): Track[] => {
      const sweeps = artRef.current?.querySelectorAll<SVGGElement>('.aui-fx-hl-sweep') ?? [];
      const out: Track[] = [];
      const { times: t, delay: d } = timing.current;
      geo?.bands.forEach((_, i) => {
        const el = sweeps[i],
          tm = t[i],
          fr = geo.frames[i];
        if (!el || !tm || !fr) return;
        const clip = (s: number) => `inset(-30% ${((1 - s) * 100).toFixed(2)}% -30% -2%)`;
        el.style.clipPath = clip(0);
        out.push({
          el,
          start: Math.max(0, d) + tm.start,
          duration: tm.duration,
          keyframes: fr.map((f) => ({ offset: f.t, clipPath: clip(f.s) })),
        });
      });
      return out;
    };
    const play = (done: () => void) => {
      if (!canAnimate(artRef.current)) return null;
      const p = playTracks(prepare(), done);
      return () => p.cancel();
    };
    const finalize = () => clearInline(artRef.current, '.aui-fx-hl-sweep');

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

    const art = React.useMemo(
      () =>
        geo
          ? geo.bands.map((b, i) => (
              <g key={i} transform={`rotate(${b.angle.toFixed(2)} ${b.cx} ${b.cy})`}>
                <g className="aui-fx-hl-sweep">
                  <path className="aui-fx-hl-ink" d={pathD(b.outline, true)} />
                  {b.streaks.map((s, j) => (
                    <path key={j} className="aui-fx-hl-grain" d={pathD(s)} />
                  ))}
                  {b.pools.map((p, j) => (
                    <ellipse
                      key={j}
                      className="aui-fx-hl-pool"
                      cx={p.x}
                      cy={p.y}
                      rx={p.rx}
                      ry={p.ry}
                    />
                  ))}
                </g>
              </g>
            ))
          : null,
      [geo],
    );

    const Comp = (as ?? 'span') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-st aui-fx-hl', className)}
        data-state={state}
        style={vars({ '--fx-marker': color, '--fx-marker-a': opacity }, style)}
        {...hover}
        {...props}
      >
        <span ref={contentRef} className="aui-fx-st-content">
          {children}
        </span>
        <StrokeArt ref={artRef} className="aui-fx-st-pin">
          {art}
        </StrokeArt>
      </Comp>
    );
  },
);
Highlighter.displayName = 'Highlighter';
