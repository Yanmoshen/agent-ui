import * as React from 'react';
import { cn } from '../../lib/cn';

/*
 * StatusGlyph — a text-free, animated wine-glass status mark.
 *
 * Shapes, gradients and timings come from the approved prototype
 * (agent-ui-wine-status). Every gradient, clipPath and mask id is made unique
 * per instance with React.useId, so any number of glyphs can share a page.
 * The keyframes live in src/styles/theme.css under the `aui-glyph-` prefix.
 */

export const statusGlyphStatuses = [
  'running',
  'queued',
  'success',
  'error',
  'warning',
  'info',
  'draft',
  'featured',
] as const;

export type StatusGlyphStatus = (typeof statusGlyphStatuses)[number];

/** Default accessible names; pass `label` to localise or add detail. */
export const statusGlyphLabels: Record<StatusGlyphStatus, string> = {
  running: 'Running',
  queued: 'Queued',
  success: 'Success',
  error: 'Error',
  warning: 'Warning',
  info: 'Info',
  draft: 'Draft',
  featured: 'Featured',
};

/** Below this size (px) the fine details are dropped and the glass is drawn a little larger. */
export const STATUS_GLYPH_FINE_MIN_SIZE = 32;

export interface StatusGlyphProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  status: StatusGlyphStatus;
  /** Rendered size in px (the glyph is square). Defaults to 20. */
  size?: number;
  /** Accessible name. Defaults to an English name per status. */
  label?: string;
  /** Show the name as a tooltip on hover. On by default. */
  tooltip?: boolean;
}

/* ------------------------------------------------------------------ */
/* ids                                                                  */
/* ------------------------------------------------------------------ */

type DefKey =
  | 'foil'
  | 'champ'
  | 'champTall'
  | 'redwine'
  | 'whisky'
  | 'pale'
  | 'bottle'
  | 'bowl'
  | 'bowlUp'
  | 'shards';

interface Ctx {
  /** Element id for a def, unique to this instance. */
  id: (name: string) => string;
  /** `url(#…)` reference for a def. */
  url: (name: string) => string;
  /** Whether fine details are drawn (size >= 32px). */
  fine: boolean;
}

/* ------------------------------------------------------------------ */
/* shared geometry                                                      */
/* ------------------------------------------------------------------ */

const GLASS = 'var(--color-glass)';
const GLASS_FILL = 'var(--color-glass-fill)';
const BOWL = 'M13 6C13 19 17.5 27 24 27C30.5 27 35 19 35 6';
const BOWL_CLIP = 'M13.6 6.4C13.6 19 17.8 26.4 24 26.4C30.2 26.4 34.4 19 34.4 6.4Z';
const HIGHLIGHT = 'M16.2 9.5C16.4 16 18 21 20.4 23.6';
const WHITE_HI = 'rgba(255,255,255,.75)';

const f2 = (n: number) => n.toFixed(2);
/** Four-point sparkle centred on (cx, cy) with radius s. */
const star = (cx: number, cy: number, s: number) =>
  `M${cx} ${cy - s}c${f2(s * 0.15)} ${f2(s * 0.85)} ${f2(s * 0.5)} ${f2(s * 0.85)} ${s} ${s}` +
  `c${f2(-s * 0.5)} ${f2(s * 0.15)} ${f2(-s * 0.85)} ${f2(s * 0.5)} ${-s} ${s}` +
  `c${f2(-s * 0.15)} ${f2(-s * 0.85)} ${f2(-s * 0.5)} ${f2(-s * 0.85)} ${-s} ${-s}` +
  `c${f2(s * 0.5)} ${f2(-s * 0.15)} ${f2(s * 0.85)} ${f2(-s * 0.5)} ${s} ${-s}z`;

const origin = (x: number, y: number): React.CSSProperties => ({
  transformOrigin: `${x}px ${y}px`,
});
const delay = (s: number): React.CSSProperties => ({ animationDelay: `${s}s` });

function Defs({ keys, ctx }: { keys: DefKey[]; ctx: Ctx }) {
  const { id, url } = ctx;
  const has = (k: DefKey) => keys.includes(k);
  const vgrad = (name: string, stops: [number, string][]) => (
    <linearGradient id={id(name)} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </linearGradient>
  );
  return (
    <defs>
      {has('foil') ? (
        <linearGradient id={id('foil')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F9E3A3" />
          <stop offset=".3" stopColor="#E8BC55" />
          <stop offset=".52" stopColor="#C99426" />
          <stop offset=".74" stopColor="#E6B64F" />
          <stop offset="1" stopColor="#F7E09E" />
        </linearGradient>
      ) : null}
      {has('champ')
        ? vgrad('champ', [
            [0, '#FBE6A2'],
            [1, '#DDA93C'],
          ])
        : null}
      {has('champTall')
        ? vgrad('champTall', [
            [0, '#FBE6A2'],
            [0.45, '#DDA93C'],
            [1, '#DDA93C'],
          ])
        : null}
      {has('redwine')
        ? vgrad('redwine', [
            [0, '#B12E40'],
            [1, '#650F1E'],
          ])
        : null}
      {has('whisky')
        ? vgrad('whisky', [
            [0, '#F7BC72'],
            [1, '#C4621C'],
          ])
        : null}
      {has('pale')
        ? vgrad('pale', [
            [0, '#F8F0D0'],
            [1, '#E7D394'],
          ])
        : null}
      {has('bottle') && ctx.fine ? (
        <>
          <linearGradient
            id={id('btlGlass')}
            gradientUnits="userSpaceOnUse"
            x1="-4.3"
            y1="0"
            x2="4.3"
            y2="0"
          >
            <stop offset="0" stopColor="#0D2014" />
            <stop offset=".2" stopColor="#2B5737" />
            <stop offset=".33" stopColor="#4E8A5D" />
            <stop offset=".45" stopColor="#2A5436" />
            <stop offset=".78" stopColor="#14301E" />
            <stop offset="1" stopColor="#07130B" />
          </linearGradient>
          <linearGradient
            id={id('btlFoil')}
            gradientUnits="userSpaceOnUse"
            x1="-2"
            y1="0"
            x2="2"
            y2="0"
          >
            <stop offset="0" stopColor="#9A6A12" />
            <stop offset=".28" stopColor="#F3D58A" />
            <stop offset=".45" stopColor="#FFF3C9" />
            <stop offset=".62" stopColor="#DCA63E" />
            <stop offset="1" stopColor="#875A0D" />
          </linearGradient>
          <linearGradient
            id={id('btlFade')}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="15.5"
            x2="0"
            y2="23.5"
          >
            <stop offset="0" stopColor="#fff" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
          <mask
            id={id('btlMask')}
            maskUnits="userSpaceOnUse"
            maskContentUnits="userSpaceOnUse"
            x="-8"
            y="-4"
            width="16"
            height="42"
          >
            <rect x="-8" y="-4" width="16" height="42" fill={url('btlFade')} />
          </mask>
        </>
      ) : null}
      {has('bowl') ? (
        <clipPath id={id('bowl')}>
          <path d={BOWL_CLIP} />
        </clipPath>
      ) : null}
      {has('bowlUp') ? (
        <clipPath id={id('bowlUp')}>
          <path d="M13.6 -40H34.4V6.4C34.4 19 30.2 26.4 24 26.4C17.8 26.4 13.6 19 13.6 6.4Z" />
        </clipPath>
      ) : null}
      {has('shards') ? (
        <>
          <clipPath id={id('shardL')}>
            <path d="M8 -2H19.2L19 4L21 10L18.5 15L21.5 20L20 30H8Z" />
          </clipPath>
          <clipPath id={id('shardR')}>
            <path d="M28 -2H40V30H28.5L27 19L30 14L26.5 9L28 4Z" />
          </clipPath>
          <clipPath id={id('shardT')}>
            <path d="M19.2 -2H28L28 4L26.5 9L30 14L25 16L22 13.5L18.5 15L21 10L19 4Z" />
          </clipPath>
          <clipPath id={id('shardB')}>
            <path d="M18.5 15L22 13.5L25 16L30 14L27 19L28.5 30H20L21.5 20Z" />
          </clipPath>
        </>
      ) : null}
    </defs>
  );
}

/* ------------------------------------------------------------------ */
/* glass parts                                                          */
/* ------------------------------------------------------------------ */

const GlassBack = () => <path d={BOWL} fill={GLASS_FILL} />;

function GlassFront({
  stroke = GLASS,
  rim = stroke,
  rimWidth = 1,
  dashed = false,
}: {
  stroke?: string;
  rim?: string;
  rimWidth?: number;
  dashed?: boolean;
}) {
  const dash = dashed ? '2 1.6' : undefined;
  return (
    <>
      <path d={BOWL} fill="none" stroke={stroke} strokeWidth={1.2} strokeDasharray={dash} />
      <ellipse
        cx={24}
        cy={6}
        rx={11}
        ry={1.5}
        fill="none"
        stroke={rim}
        strokeWidth={rimWidth}
        strokeDasharray={dash}
      />
      <path
        d="M24 27V39.4"
        stroke={stroke}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeDasharray={dash}
      />
      <ellipse
        cx={24}
        cy={40.4}
        rx={7.5}
        ry={1.5}
        fill={GLASS_FILL}
        stroke={stroke}
        strokeWidth={1.1}
        strokeDasharray={dash}
      />
      {dashed ? null : (
        <path d={HIGHLIGHT} fill="none" stroke={WHITE_HI} strokeWidth={1.1} strokeLinecap="round" />
      )}
    </>
  );
}

function Liquid({ ctx, level, fill }: { ctx: Ctx; level: number; fill: string }) {
  return (
    <g clipPath={ctx.url('bowl')}>
      <rect x={12} y={level} width={24} height={28 - level} fill={ctx.url(fill)} />
      <ellipse cx={24} cy={level} rx={12} ry={1} fill="rgba(255,255,255,.35)" />
    </g>
  );
}

const CHAMPAGNE_BUBBLES: [number, number, number][] = [
  [21, 24.5, 0],
  [25.6, 25, 0.7],
  [23, 23, 1.3],
  [27.2, 22, 0.35],
  [19.6, 20, 1.7],
];

function Bubbles({ ctx }: { ctx: Ctx }) {
  return (
    <g clipPath={ctx.url('bowl')}>
      {CHAMPAGNE_BUBBLES.map(([x, y, d]) => (
        <circle
          key={`${x}-${y}`}
          className="aui-glyph-bubble"
          style={delay(d)}
          cx={x}
          cy={y}
          r={0.7}
          fill="rgba(255,255,255,.9)"
        />
      ))}
    </g>
  );
}

/** Champagne bottle, mouth at (mx, my) pointing down-left; it fades out towards the upper right. */
function Bottle({ ctx, mx, my }: { ctx: Ctx; mx: number; my: number }) {
  if (!ctx.fine) return null;
  const { url } = ctx;
  return (
    <g data-fine="">
      <g transform={`translate(${mx} ${my}) rotate(-125) scale(.9)`}>
        <g mask={url('btlMask')}>
          {/* body glass */}
          <path
            d="M-1.75 1.2V10.6C-1.75 13.4 -4.3 14.2 -4.3 17.6V34H4.3V17.6C4.3 14.2 1.75 13.4 1.75 10.6V1.2Z"
            fill={url('btlGlass')}
          />
          <path d="M3.5 17.8V33" stroke="rgba(0,0,0,.28)" strokeWidth={0.7} />
          <path
            d="M-1.05 11.3C-1.1 13.4 -2.9 14.3 -3.35 16.6V33"
            fill="none"
            stroke="rgba(255,255,255,.5)"
            strokeWidth={0.6}
            strokeLinecap="round"
          />
          <path
            d="M1.25 11.6C1.5 12.8 2.9 13.6 3.4 15.4"
            fill="none"
            stroke="rgba(255,255,255,.18)"
            strokeWidth={0.45}
            strokeLinecap="round"
          />
          {/* label: cream paper, gold frame, gold star */}
          <rect x={-3.95} y={19} width={7.9} height={10} rx={0.5} fill="#F3E7C8" />
          <rect
            x={-3.4}
            y={19.55}
            width={6.8}
            height={8.9}
            rx={0.3}
            fill="none"
            stroke="#C99426"
            strokeWidth={0.3}
          />
          <path d={star(0, 21.9, 0.95)} fill="#B8862A" />
          <rect x={-2.2} y={23.8} width={4.4} height={0.5} rx={0.25} fill="rgba(110,75,15,.5)" />
          <rect x={-3.95} y={19} width={1.2} height={10} fill="rgba(255,255,255,.35)" />
          {/* torn foil capsule: jagged edge, creases, embossed seal */}
          <path
            d="M-1.95 2.7L-1.35 1.9L-.75 2.6L-.1 1.8L.55 2.55L1.2 1.85L1.95 2.6V9.5H-1.95Z"
            fill={url('btlFoil')}
          />
          <path
            d="M-1.3 3.4l.8 1.2M.3 3.2l.9 1.1M-1.5 7l.7 1.1M.6 7.3l.8 1.1"
            stroke="rgba(110,70,0,.55)"
            strokeWidth={0.22}
            strokeLinecap="round"
          />
          <path
            d="M-1.1 3.2l.8 1.2M.5 3l.9 1.1M-1.3 6.8l.7 1.1M.8 7.1l.8 1.1"
            stroke="rgba(255,250,225,.8)"
            strokeWidth={0.2}
            strokeLinecap="round"
          />
          <circle
            cx={0}
            cy={5.55}
            r={1.05}
            fill="none"
            stroke="rgba(255,250,225,.75)"
            strokeWidth={0.25}
            transform="translate(.12 .12)"
          />
          <circle
            cx={0}
            cy={5.55}
            r={1.05}
            fill="none"
            stroke="rgba(110,70,0,.6)"
            strokeWidth={0.25}
          />
          {/* neck label */}
          <rect x={-2.05} y={9.3} width={4.1} height={1.7} fill="#F3E7C8" />
          <path d="M-2.05 9.3H2.05M-2.05 11H2.05" stroke="#C99426" strokeWidth={0.35} />
          <circle cx={0} cy={10.15} r={0.42} fill="#B8862A" />
          {/* mouth: thick glass lip and dark opening */}
          <rect x={-2.05} y={-0.1} width={4.1} height={1.6} rx={0.6} fill={url('btlGlass')} />
          <path
            d="M-1.4 .35H1.1"
            stroke="rgba(255,255,255,.55)"
            strokeWidth={0.35}
            strokeLinecap="round"
          />
          <ellipse cx={0} cy={-0.1} rx={1.35} ry={0.42} fill="#06100A" />
        </g>
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* states                                                               */
/* ------------------------------------------------------------------ */

const RUN_FIZZ: [number, number, number][] = [
  [25, 9, 0],
  [27.6, 10, 0.5],
  [29.4, 8.6, 1],
  [26.2, 11, 1.3],
  [23.6, 10.4, 0.8],
];

/** The glass tilts towards the bottle and straightens as it fills; the surface stays level. */
function Running({ ctx }: { ctx: Ctx }) {
  const { url } = ctx;
  return (
    <g transform="translate(0 3)">
      <Bottle ctx={ctx} mx={32.8} my={-1.2} />
      <g className="aui-glyph-tilt">
        <GlassBack />
        <g clipPath={url('bowlUp')}>
          <g className="aui-glyph-untilt">
            <g className="aui-glyph-stream">
              <path
                className="aui-glyph-flow"
                d="M32.4 -0.7Q31 5 30.8 28"
                fill="none"
                stroke="#EBC463"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeDasharray="2.6 1.4"
              />
            </g>
          </g>
        </g>
        <g clipPath={url('bowl')}>
          <g className="aui-glyph-untilt">
            <g className="aui-glyph-pour">
              <rect x={-10} y={0} width={68} height={40} fill={url('champTall')} />
              <rect x={-10} y={-0.5} width={68} height={1} fill="rgba(255,255,255,.5)" />
              {RUN_FIZZ.map(([x, y, d]) => (
                <circle
                  key={`${x}-${y}`}
                  className="aui-glyph-fizz-sm"
                  style={delay(d)}
                  cx={x}
                  cy={y}
                  r={0.75}
                  fill="rgba(255,255,255,.9)"
                />
              ))}
            </g>
          </g>
        </g>
        <GlassFront />
      </g>
    </g>
  );
}

/** A drop forms at the bottle mouth and falls into the empty glass. */
function Queued({ ctx }: { ctx: Ctx }) {
  return (
    <>
      <GlassBack />
      <GlassFront />
      <Bottle ctx={ctx} mx={29.2} my={2.2} />
      <circle
        className="aui-glyph-drop"
        style={origin(28.6, 4.2)}
        cx={28.6}
        cy={4.2}
        r={1.5}
        fill="#E8BC55"
      />
      {ctx.fine ? (
        <ellipse
          data-fine=""
          className="aui-glyph-splash"
          cx={28.6}
          cy={25.4}
          rx={2}
          ry={0.55}
          fill="none"
          stroke="#E8BC55"
          strokeWidth={0.6}
        />
      ) : null}
    </>
  );
}

/** A full champagne glass that clinks, with a gold sparkle. */
function Success({ ctx }: { ctx: Ctx }) {
  return (
    <>
      <g className="aui-glyph-clink">
        <GlassBack />
        <Liquid ctx={ctx} level={9} fill="champ" />
        <Bubbles ctx={ctx} />
        <GlassFront />
      </g>
      <path className="aui-glyph-clink-spark" d={star(10, 4, 3)} fill={ctx.url('foil')} />
    </>
  );
}

const CRACKS = [
  'M19 4.6L21 10L18.5 15L21.5 20L20.2 26.4',
  'M28 4.6L26.5 9L30 14L27 19L28.2 26.2',
  'M18.5 15L22 13.5L25 16L30 14',
];
const SPLASH: [number, number][] = [
  [-9, -3],
  [-6, 5],
  [8, -4],
  [9, 4],
  [1, -9],
];

/** Red cracks grow, the glass shakes and shatters, the wine drains into a puddle. */
function ErrorGlass({ ctx }: { ctx: Ctx }) {
  const { url } = ctx;
  const bowlPart = (
    <>
      <GlassBack />
      <path d={BOWL} fill="none" stroke={GLASS} strokeWidth={1.2} />
      <ellipse cx={24} cy={6} rx={11} ry={1.5} fill="none" stroke={GLASS} strokeWidth={1} />
      <path d={HIGHLIGHT} fill="none" stroke={WHITE_HI} strokeWidth={1.1} strokeLinecap="round" />
    </>
  );
  const shard = (side: 'l' | 'r' | 't' | 'b', clip: string) => (
    <g className={`aui-glyph-shard-${side}`}>
      <g clipPath={url(clip)}>{bowlPart}</g>
    </g>
  );
  return (
    <>
      <ellipse
        className="aui-glyph-puddle"
        cx={24}
        cy={41.2}
        rx={11}
        ry={1.8}
        fill="#8E1E2C"
        opacity={0.85}
      />
      <path d="M24 27V39.4" stroke={GLASS} strokeWidth={1.4} strokeLinecap="round" />
      <ellipse
        cx={24}
        cy={40.4}
        rx={7.5}
        ry={1.5}
        fill={GLASS_FILL}
        stroke={GLASS}
        strokeWidth={1.1}
      />
      <g className="aui-glyph-shake">
        {shard('l', 'shardL')}
        {shard('r', 'shardR')}
        {shard('t', 'shardT')}
        {shard('b', 'shardB')}
        <g clipPath={url('bowl')}>
          <g className="aui-glyph-wine-out">
            <rect x={12} y={13} width={24} height={15} fill={url('redwine')} />
            <ellipse cx={24} cy={13} rx={12} ry={1} fill="rgba(255,255,255,.25)" />
          </g>
        </g>
        {CRACKS.map((d) => (
          <path
            key={d}
            className="aui-glyph-crack"
            pathLength={100}
            strokeDasharray={100}
            d={d}
            fill="none"
            stroke="var(--aui-glyph-danger)"
            strokeWidth={0.9}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
      </g>
      {ctx.fine ? (
        <g data-fine="">
          {SPLASH.map(([dx, dy]) => (
            <circle
              key={`${dx}-${dy}`}
              className="aui-glyph-splash-out"
              style={
                { '--dx': `${dx}px`, '--dy': `${dy}px`, ...origin(24, 18) } as React.CSSProperties
              }
              cx={24}
              cy={18}
              r={1.1}
              fill="#9E2233"
              opacity={0}
            />
          ))}
        </g>
      ) : null}
    </>
  );
}

const WARN_FIZZ: [number, number, number, number][] = [
  [17.5, 24, 0, 1.1],
  [21, 25.5, 0.3, 1.4],
  [24.5, 24, 0.6, 1],
  [27.8, 25.2, 0.15, 1.5],
  [30.6, 21.5, 0.45, 1.1],
  [20, 19, 0.8, 1.2],
  [26, 18.5, 0.25, 1],
  [31.6, 15, 0.55, 1.3],
  [16.4, 15, 0.7, 1.1],
  [23, 14, 0.95, 1.2],
];
const WARN_BURSTS: [number, number, number][] = [
  [17.4, 7.6, 0],
  [22.2, 7.4, 0.3],
  [27, 7.5, 0.6],
  [31.2, 7.7, 0.15],
];
const WARN_RINGS: [number, number, number, number][] = [
  [18.5, 3, 0, 1.2],
  [24.5, 2, 0.45, 1.4],
  [30, 3.2, 0.9, 1.1],
  [21.5, 0, 0.7, 1],
];

/** Whisky to the brim: big bubbles rise and burst, rings float above, a drop runs down. */
function Warning({ ctx }: { ctx: Ctx }) {
  return (
    <>
      <GlassBack />
      <g clipPath={ctx.url('bowl')}>
        <g className="aui-glyph-slosh">
          <rect x={8} y={7.4} width={32} height={24} fill={ctx.url('whisky')} />
          <rect x={8} y={7} width={32} height={0.8} fill="rgba(255,255,255,.45)" />
        </g>
        {WARN_FIZZ.map(([x, y, d, r]) => (
          <circle
            key={`${x}-${y}`}
            className="aui-glyph-fizz"
            style={delay(d)}
            cx={x}
            cy={y}
            r={r}
            fill="rgba(255,255,255,.3)"
            stroke="rgba(255,255,255,.95)"
            strokeWidth={0.55}
          />
        ))}
      </g>
      <GlassFront />
      {ctx.fine ? (
        <g data-fine="">
          {WARN_BURSTS.map(([x, y, d]) => (
            <circle
              key={`${x}-${y}`}
              className="aui-glyph-burst"
              style={{ ...origin(x, y), ...delay(d) }}
              cx={x}
              cy={y}
              r={1.2}
              fill="none"
              stroke="rgba(255,255,255,.95)"
              strokeWidth={0.5}
            />
          ))}
          {WARN_RINGS.map(([x, y, d, r]) => (
            <circle
              key={`${x}-${y}`}
              className="aui-glyph-popup"
              style={{ ...origin(x, y), ...delay(d) }}
              cx={x}
              cy={y}
              r={r}
              fill="rgba(255,255,255,.25)"
              stroke="var(--aui-glyph-warning)"
              strokeWidth={0.65}
            />
          ))}
        </g>
      ) : null}
      <circle className="aui-glyph-overflow" cx={35} cy={8} r={1.15} fill="#E08A3C" />
    </>
  );
}

/** Pale wine; a spoon taps the rim and blue sound arcs ring out. */
function Info({ ctx }: { ctx: Ctx }) {
  const arc = 'var(--aui-glyph-info)';
  return (
    <>
      <GlassBack />
      <Liquid ctx={ctx} level={15} fill="pale" />
      <GlassFront />
      {ctx.fine ? (
        <g data-fine="" className="aui-glyph-spoon">
          <path
            d="M46 -3L37.2 4.4"
            stroke="var(--color-silver)"
            strokeWidth={1.4}
            strokeLinecap="round"
          />
          <ellipse
            cx={36.4}
            cy={5}
            rx={1.9}
            ry={1.1}
            transform="rotate(-40 36.4 5)"
            fill="var(--color-silver)"
          />
        </g>
      ) : null}
      <g className="aui-glyph-tap">
        <path
          className="aui-glyph-tap-fade"
          d="M9.2 2.6A4.6 4.6 0 0 0 9.2 9.4"
          fill="none"
          stroke={arc}
          strokeWidth={1.3}
          strokeLinecap="round"
        />
        <path
          className="aui-glyph-tap-fade"
          d="M6.4 0.6A8 8 0 0 0 6.4 11.4"
          fill="none"
          stroke={arc}
          strokeOpacity={0.6}
          strokeWidth={1.3}
          strokeLinecap="round"
        />
      </g>
    </>
  );
}

/** A dashed empty-glass sketch. */
function Draft() {
  const gray = 'var(--aui-glyph-draft)';
  return (
    <>
      <GlassFront stroke={gray} dashed />
      <path d="M16.4 15.5H31.6" stroke={gray} strokeWidth={0.9} strokeDasharray="1.4 1.4" />
    </>
  );
}

/** Gold-foil-rim champagne with a fast glint and twinkles. */
function Featured({ ctx }: { ctx: Ctx }) {
  const { url } = ctx;
  return (
    <>
      <GlassBack />
      <Liquid ctx={ctx} level={8.5} fill="champ" />
      <Bubbles ctx={ctx} />
      <g clipPath={url('bowl')}>
        <g className="aui-glyph-glint">
          <rect
            x={6}
            y={0}
            width={5}
            height={30}
            fill="rgba(255,255,255,.55)"
            transform="skewX(-22)"
          />
        </g>
      </g>
      <GlassFront rim={url('foil')} rimWidth={1.9} />
      <path
        className="aui-glyph-twinkle"
        style={origin(39, 10)}
        d={star(39, 10, 3.6)}
        fill={url('foil')}
      />
      {ctx.fine ? (
        <path
          data-fine=""
          className="aui-glyph-twinkle"
          style={{ ...origin(9.5, 15), ...delay(0.55) }}
          d={star(9.5, 15, 2.4)}
          fill={url('foil')}
        />
      ) : null}
    </>
  );
}

const STATES: Record<
  StatusGlyphStatus,
  { defs: DefKey[]; Draw: (props: { ctx: Ctx }) => React.ReactElement }
> = {
  running: { defs: ['champTall', 'bowl', 'bowlUp', 'bottle'], Draw: Running },
  queued: { defs: ['bottle'], Draw: Queued },
  success: { defs: ['champ', 'foil', 'bowl'], Draw: Success },
  error: { defs: ['redwine', 'bowl', 'shards'], Draw: ErrorGlass },
  warning: { defs: ['whisky', 'bowl'], Draw: Warning },
  info: { defs: ['pale', 'bowl'], Draw: Info },
  draft: { defs: [], Draw: Draft },
  featured: { defs: ['champ', 'foil', 'bowl'], Draw: Featured },
};

/* ------------------------------------------------------------------ */
/* component                                                            */
/* ------------------------------------------------------------------ */

/**
 * A text-free animated status mark drawn as a wine glass. The name is exposed to
 * assistive tech (and shown as a hover tooltip), never as visible text.
 */
export const StatusGlyph = React.forwardRef<HTMLSpanElement, StatusGlyphProps>(
  ({ status, size = 20, label, tooltip = true, className, style, ...props }, ref) => {
    const uid = React.useId().replace(/[^\w-]/g, '');
    const name = label ?? statusGlyphLabels[status];
    const fine = size >= STATUS_GLYPH_FINE_MIN_SIZE;
    const ctx: Ctx = {
      id: (n) => `aui-glyph${uid}-${n}`,
      url: (n) => `url(#aui-glyph${uid}-${n})`,
      fine,
    };
    const { defs, Draw } = STATES[status];
    return (
      <span
        ref={ref}
        role="img"
        aria-label={name}
        data-slot="status-glyph"
        data-status={status}
        data-size={fine ? 'md' : 'sm'}
        data-tooltip={tooltip ? name : undefined}
        className={cn('aui-glyph', className)}
        style={{ width: size, height: size, ...style }}
        {...props}
      >
        <svg
          viewBox="0 0 48 48"
          width={size}
          height={size}
          aria-hidden="true"
          focusable="false"
          overflow="visible"
        >
          <Defs keys={defs} ctx={ctx} />
          {/* Small glyphs drop the fine details and draw the glass 12% larger. */}
          <g transform={fine ? undefined : 'matrix(1.12 0 0 1.12 -2.88 -2.88)'}>
            <Draw ctx={ctx} />
          </g>
        </svg>
      </span>
    );
  },
);
StatusGlyph.displayName = 'StatusGlyph';
