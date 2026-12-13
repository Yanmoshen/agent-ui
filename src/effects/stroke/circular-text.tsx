import * as React from 'react';
import { cn } from '../../lib/cn';
import { useMotionGate } from '../use-motion-gate';
import { canvasDpr, readPalette } from './canvas';
import { useRootRef, useStrokeIds, vars } from './shared';

export type CircularDirection = 'cw' | 'ccw';

export interface CircularTextProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'color' | 'children'
> {
  /** The text laid round the circle. */
  text: string;
  /** Radius of the text's centre line, px. Default 64. */
  radius?: number;
  /** Where the text starts, degrees clockwise from the top. Default 0. */
  startAngle?: number;
  /** Extra space between letters, em. Default 0.16. */
  letterSpacing?: number;
  /** Spread the letters evenly round the whole circle (letterSpacing is then ignored). Default false. */
  fit?: boolean;
  /** `cw`: reads clockwise, letters standing outward; `ccw`: reads anticlockwise, letters standing inward. Default `cw`. */
  direction?: CircularDirection;
  /** Turning speed, degrees per second; negative turns the other way; 0 stays still. Default 10. */
  rotateSpeed?: number;
  /** Font size, px. Default 14. */
  fontSize?: number;
  /** Font weight. Default 650. */
  fontWeight?: number;
  /** A custom path for the text (SVG path data in the `viewBox`'s units) instead of the circle. */
  path?: string;
  /** The viewBox for a custom `path`, e.g. `"0 0 200 120"`. Default: the circle's box. */
  viewBox?: string;
  /** Thin foil rings inside and outside the text. Default true. */
  rings?: boolean;
  /** A flat colour instead of the gold foil. */
  color?: string;
  /** Change this value to restart the turn from the start angle. */
  playKey?: React.Key;
  /** The centre: an icon, a monogram, a number. */
  children?: React.ReactNode;
}

/** Path data for a full circle starting at `deg` (0 = top, clockwise), in either direction. */
export function circlePath(cx: number, cy: number, r: number, deg: number, dir: CircularDirection) {
  const a = (deg * Math.PI) / 180;
  const p = (t: number) =>
    `${(cx + r * Math.sin(t)).toFixed(3)} ${(cy - r * Math.cos(t)).toFixed(3)}`;
  const sweep = dir === 'cw' ? 1 : 0;
  const half = dir === 'cw' ? Math.PI : -Math.PI;
  return `M${p(a)}A${r} ${r} 0 1 ${sweep} ${p(a + half)}A${r} ${r} 0 1 ${sweep} ${p(a)}`;
}

/* The foil: fixed on screen, the light upper left (the SVG gradient's stops). */
const FOIL: [number, 's1' | 's2' | 's3' | 's4'][] = [
  [0, 's3'],
  [0.22, 's1'],
  [0.34, 's2'],
  [0.46, 's1'],
  [0.7, 's3'],
  [0.86, 's4'],
  [1, 's3'],
];

interface Sprite {
  /** White glyphs (and rings): the shape the foil fills. */
  glyphs: HTMLCanvasElement;
  /** The glyphs in the shade colour, for the drop under them. */
  shade: HTMLCanvasElement;
  w: number;
  h: number;
  dpr: number;
}

/**
 * Renders the laid-out SVG text into two sprites once (glyph positions and rotations read
 * from the SVG, so the canvas letters sit exactly where the SVG puts them).
 */
function buildSprite(
  textEl: SVGTextElement,
  w: number,
  h: number,
  rings: { cx: number; cy: number; r: number[]; width: number } | null,
  shadeColor: string,
): Sprite | null {
  const dpr = canvasDpr();
  const make = () => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * dpr));
    c.height = Math.max(1, Math.ceil(h * dpr));
    return c;
  };
  const glyphs = make(),
    shade = make();
  const g = glyphs.getContext('2d'),
    s = shade.getContext('2d');
  if (!g || !s || typeof textEl.getNumberOfChars !== 'function') return null;
  const cs = getComputedStyle(textEl);
  const text = textEl.textContent ?? '';
  for (const ctx of [g, s]) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
  }
  const n = textEl.getNumberOfChars();
  for (let i = 0; i < n; i++) {
    const code = text.charCodeAt(i);
    const pair = code >= 0xd800 && code <= 0xdbff;
    const ch = text.slice(i, pair ? i + 2 : i + 1);
    let p: DOMPointReadOnly, rot: number;
    try {
      p = textEl.getStartPositionOfChar(i);
      rot = textEl.getRotationOfChar(i);
    } catch {
      continue; // past the end of the path: not drawn
    }
    if (ch.trim())
      for (const ctx of [g, s]) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((rot * Math.PI) / 180);
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      }
    if (pair) i++;
  }
  if (rings) {
    g.strokeStyle = '#fff';
    g.lineWidth = rings.width;
    for (const r of rings.r) {
      g.beginPath();
      g.arc(rings.cx, rings.cy, r, 0, Math.PI * 2);
      g.stroke();
    }
  }
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = shadeColor;
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.fillRect(0, 0, shade.width, shade.height);
  return { glyphs, shade, w, h, dpr };
}

/**
 * 环形路径文字 — text laid round a circle (or any path), with a slot in the middle for an
 * icon or a monogram, optionally turning slowly. The gold foil does not turn with the text:
 * the light stays where it is and the letters pass through it, so they seem to catch it as
 * they go. The text is read once by screen readers; the drawing is `aria-hidden`.
 *
 * Still, it is plain SVG. Turning, the letters are drawn once into a sprite and a canvas
 * turns it under the fixed foil (in Chrome an SVG transform lays the SVG out on every
 * frame); the loop pauses off-screen, in hidden tabs and under reduced motion.
 */
export const CircularText = React.forwardRef<HTMLDivElement, CircularTextProps>(
  (
    {
      text,
      radius = 64,
      startAngle = 0,
      letterSpacing = 0.16,
      fit = false,
      direction = 'cw',
      rotateSpeed = 10,
      fontSize = 14,
      fontWeight = 650,
      path,
      viewBox,
      rings = true,
      color,
      playKey,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const textRef = React.useRef<SVGTextElement>(null);
    const u = useStrokeIds();
    const turning = rotateSpeed !== 0;
    const gate = useMotionGate(rootRef, turning);
    const [sprite, setSprite] = React.useState<Sprite | null>(null);
    const angle = React.useRef(0);

    const r = Math.max(4, radius);
    const pad = fontSize * 1.1 + 2;
    const size = Math.ceil((r + pad) * 2);
    const c = size / 2;
    const vb = path ? (viewBox ?? `0 0 ${size} ${size}`) : `0 0 ${size} ${size}`;
    const [, , vbw = size, vbh = size] = vb.split(/[\s,]+/).map(Number);
    const d = path ?? circlePath(c, c, r, startAngle, direction);
    const circ = 2 * Math.PI * r;
    const ringW = Math.max(0.6, fontSize * 0.06);
    const ringR = rings && !path ? [r + fontSize * 0.95, r - fontSize * 0.95] : [];
    const shadeY = Math.max(0.6, fontSize * 0.06);

    // the sprite: built when turning, from the laid-out SVG text (and again when fonts load)
    const config = `${text}|${d}|${fontSize}|${fontWeight}|${letterSpacing}|${fit}|${ringR.join()}|${vbw}x${vbh}`;
    React.useLayoutEffect(() => {
      if (!turning) {
        setSprite(null);
        return;
      }
      let live = true;
      const build = () => {
        const t = textRef.current,
          root = rootRef.current;
        if (!live || !t || !root) return;
        const shadeColor =
          getComputedStyle(root).getPropertyValue('--aui-fx-st-shade').trim() || 'rgba(0,0,0,.3)';
        setSprite(
          buildSprite(
            t,
            vbw,
            vbh,
            ringR.length ? { cx: c, cy: c, r: ringR, width: ringW } : null,
            shadeColor,
          ),
        );
      };
      build();
      document.fonts?.ready.then(build);
      return () => {
        live = false;
      };
      // config names everything the sprite depends on
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [turning, config, rootRef]);

    // a new playKey starts the turn from the start angle again
    React.useEffect(() => {
      angle.current = 0;
    }, [playKey]);

    // the turn: one frame loop while running; a paused turn keeps its angle
    React.useEffect(() => {
      const canvas = canvasRef.current,
        root = rootRef.current;
      const ctx = canvas?.getContext?.('2d');
      if (!sprite || !canvas || !ctx || !root) return;
      const { dpr } = sprite;
      if (canvas.width !== sprite.glyphs.width) canvas.width = sprite.glyphs.width;
      if (canvas.height !== sprite.glyphs.height) canvas.height = sprite.glyphs.height;
      let foil: CanvasGradient | string = color ?? '';
      const readFoil = () => {
        if (color) return;
        const pal = readPalette(root);
        const g = ctx.createLinearGradient(0, 0, vbw, vbh);
        const at = { s1: pal.stops[1]!, s2: pal.stops[2]!, s3: pal.stops[3]!, s4: pal.stops[4]! };
        for (const [o, k] of FOIL) g.addColorStop(o, at[k]);
        foil = g;
      };
      readFoil();
      const draw = () => {
        const a = (angle.current * Math.PI) / 180;
        const cx = vbw / 2,
          cy = vbh / 2;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const spin = (img: HTMLCanvasElement, dy: number) => {
          ctx.save();
          ctx.translate(cx, cy + dy);
          ctx.rotate(a);
          ctx.translate(-cx, -cy);
          ctx.drawImage(img, 0, 0, sprite.w, sprite.h);
          ctx.restore();
        };
        spin(sprite.glyphs, 0);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = foil;
        ctx.fillRect(0, 0, vbw, vbh);
        ctx.globalCompositeOperation = 'destination-over';
        spin(sprite.shade, shadeY);
        ctx.globalCompositeOperation = 'source-over';
      };
      draw();
      // the theme can change under it (a class on <html>): read the foil again
      const mo =
        typeof MutationObserver === 'undefined'
          ? undefined
          : new MutationObserver(() => {
              readFoil();
              draw();
            });
      mo?.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });
      if (!gate.running) return () => mo?.disconnect();
      let raf = 0,
        last = -1;
      const frame = (now: number) => {
        if (last >= 0) angle.current = (angle.current + (rotateSpeed * (now - last)) / 1000) % 360;
        last = now;
        draw();
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      return () => {
        cancelAnimationFrame(raf);
        mo?.disconnect();
      };
    }, [sprite, gate.running, rotateSpeed, color, vbw, vbh, shadeY, rootRef]);

    const textEl = (cls: string, ref?: React.Ref<SVGTextElement>) => (
      <text
        ref={ref}
        className={cls}
        fontSize={fontSize}
        fontWeight={fontWeight}
        dominantBaseline="central"
        style={fit ? undefined : { letterSpacing: `${letterSpacing}em` }}
      >
        <textPath
          href={`#${u('path')}`}
          {...(fit && !path
            ? { textLength: circ * 0.985, lengthAdjust: 'spacing' as const }
            : undefined)}
        >
          {text}
        </textPath>
      </text>
    );

    return (
      <div
        ref={ref as React.Ref<HTMLDivElement>}
        className={cn('aui-fx aui-fx-st aui-fx-ct', className)}
        style={vars(
          {
            '--fx-ct-w': `${path ? vbw : size}px`,
            '--fx-ct-h': `${path ? vbh : size}px`,
          },
          style,
        )}
        data-turning={sprite ? '' : undefined}
        data-paused={turning && !gate.running ? '' : undefined}
        {...props}
      >
        <span className="aui-fx-sr">{text}</span>
        <svg className="aui-fx-ct-svg" viewBox={vb} aria-hidden="true" focusable="false">
          <defs>
            <path id={u('path')} d={d} />
            {/* fixed in screen space: the light stays upper left while the letters pass */}
            <linearGradient
              id={u('foil')}
              gradientUnits="userSpaceOnUse"
              x1={0}
              y1={0}
              x2={vbw}
              y2={vbh}
            >
              {FOIL.map(([o, k]) => (
                <stop key={o} offset={o} className={`aui-fx-st-${k}`} />
              ))}
            </linearGradient>
            <mask id={u('mask')} maskUnits="userSpaceOnUse" x={0} y={0} width={vbw} height={vbh}>
              <g fill="#fff">{textEl('aui-fx-ct-m')}</g>
              {ringR.length ? (
                <g fill="none" stroke="#fff" strokeWidth={ringW}>
                  {ringR.map((rr) => (
                    <circle key={rr} cx={c} cy={c} r={rr} />
                  ))}
                </g>
              ) : null}
            </mask>
          </defs>
          <g transform={`translate(0 ${shadeY})`}>{textEl('aui-fx-ct-s', textRef)}</g>
          <rect
            className="aui-fx-ct-foil"
            x={0}
            y={0}
            width={vbw}
            height={vbh}
            fill={color ?? `url(#${u('foil')})`}
            mask={`url(#${u('mask')})`}
          />
        </svg>
        {turning ? (
          <canvas ref={canvasRef} className="aui-fx-ct-canvas" aria-hidden="true" />
        ) : null}
        {children != null ? <div className="aui-fx-ct-center">{children}</div> : null}
      </div>
    );
  },
);
CircularText.displayName = 'CircularText';
