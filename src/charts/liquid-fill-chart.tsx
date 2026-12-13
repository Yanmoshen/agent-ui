/*
 * LiquidFillChart: a share as liquid in a round (or rounded-rect) vessel, with two layered
 * waves and the percentage in the middle; where the liquid covers the text it turns light.
 *
 * Everything moves by transform: each wave is an HTML layer whose top edge is a repeating
 * wave (a CSS mask tile) and which slides sideways one wavelength in a loop; the level is
 * a translateY of the waves' wrapper. The light copy of the text rides inside the front
 * wave, masked by it, and is moved back by the opposite transforms so it stays in place.
 * No layout and no script per frame. The waves pause when the chart is off screen, the
 * tab is hidden or the motion gate says stop (reduced motion, `animate={false}`).
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { useMotionGate } from '../effects/use-motion-gate';
import { makeFormat } from './core/data';
import { formatPercent } from './core/format';
import { ChartContainer, type PlotContext } from './core/frame';
import { PolarHover } from './core/polar-hover';
import { safeId } from './core/svg';
import { useTween } from './core/tween';
import type { ChartFrameProps } from './core/types';

export interface LiquidFillChartProps extends Omit<ChartFrameProps, 'legend'> {
  /** The value; shown as a share of `max`. */
  value: number;
  /** The full vessel. Default 1 (value is a ratio). */
  max?: number;
  /** Small line under the number, such as 预算使用. */
  label?: React.ReactNode;
  /** Vessel shape. Default 'circle'. */
  shape?: 'circle' | 'rect';
  /** Corner radius of the rect vessel, px. Default 18. */
  rectRadius?: number;
  /** Width / height of the rect vessel. Default 1.5. */
  rectAspect?: number;
  /** Wave height (crest to mean level) and wavelength as a share of the vessel width. */
  waveAmplitude?: number;
  waveLength?: number;
  /** Seconds per wavelength: front and back wave. Default 3.6 / 5.8. */
  waveDuration?: number;
  backWaveDuration?: number;
  /** Back wave's opacity and its phase shift (share of a wavelength). Default 0.42 / 0.45. */
  backWaveOpacity?: number;
  backWavePhase?: number;
  /** Rim width and the gap between rim and vessel, px. Default 2 / 4. */
  rimWidth?: number;
  rimGap?: number;
  /** Digits of the percentage. Default 0. */
  digits?: number;
  /** Size of the percentage, px. Default: from the vessel size. */
  fontSize?: number;
  /** How long the liquid takes to rise on entry and to move to a new level, ms. Default 1400 / 900. */
  riseMs?: number;
}

/** A tile of one wavelength `p` (px) whose top edge is a wave of amplitude `a` (px). */
export function waveMask(p: number, a: number) {
  const h = a * 2;
  const d = `M0 ${a}Q${p / 4} ${-a} ${p / 2} ${a}T${p} ${a}V${h + 1}H0Z`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${p}' height='${h}' viewBox='0 0 ${p} ${h}' preserveAspectRatio='none'><path d='${d}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function LiquidFillChart(props: LiquidFillChartProps) {
  const {
    value,
    title,
    description,
    card = true,
    height = 220,
    width,
    loading,
    error,
    onRetry,
    emptyText,
    animate = true,
    playKey,
    className,
    style,
  } = props;
  return (
    <ChartContainer
      kind="liquid"
      title={title}
      description={description}
      card={card}
      height={height}
      width={width}
      loading={loading}
      error={error}
      onRetry={onRetry}
      empty={!Number.isFinite(value)}
      emptyText={emptyText}
      animate={animate}
      playKey={playKey}
      className={className}
      style={style}
    >
      {(ctx) => <LiquidPlot {...props} ctx={ctx} />}
    </ChartContainer>
  );
}

function LiquidPlot({
  ctx,
  value,
  max = 1,
  label,
  shape = 'circle',
  rectRadius = 18,
  rectAspect = 1.5,
  waveAmplitude = 0.035,
  waveLength = 0.9,
  waveDuration = 3.6,
  backWaveDuration = 5.8,
  backWaveOpacity = 0.42,
  backWavePhase = 0.45,
  rimWidth = 2,
  rimGap = 4,
  digits = 0,
  fontSize,
  riseMs = 1400,
  valueFormat,
  animate = true,
  tooltip = true,
  updateMs = 900,
  ariaLabel,
  title,
  onActiveChange,
}: LiquidFillChartProps & { ctx: PlotContext }) {
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const rootRef = React.useRef<HTMLDivElement>(null);
  const gate = useMotionGate(rootRef, animate);
  const format = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);
  const ratio = max > 0 && Number.isFinite(value) ? Math.max(0, Math.min(1, value / max)) : 0;
  const shownRatio = useTween(ratio, updateMs, motion);

  // the vessel
  const outer = rimWidth + rimGap;
  const H = Math.max(
    20,
    Math.min(height, shape === 'rect' ? (width - 2) / rectAspect : width) - 2 * outer - 4,
  );
  const W = shape === 'rect' ? H * rectAspect : H;
  const left = (width - W) / 2;
  const top = (height - H) / 2;
  const radius = shape === 'rect' ? Math.min(rectRadius, H / 2) : H / 2;
  const A = Math.max(1.5, H * waveAmplitude);
  const P = Math.max(24, Math.round(W * waveLength));
  // level: the liquid's mean surface, from the vessel top (px); empty sits below the bottom
  const level = H * (1 - ratio);
  const empty = H + A * 2;
  const fs = fontSize ?? Math.max(14, Math.min(40, H * 0.2));
  const text = formatPercent(shownRatio, digits);

  const geom = React.useRef({ left, top, W, H });
  React.useLayoutEffect(() => {
    geom.current = { left, top, W, H };
  });
  const hit = React.useCallback((x: number, y: number) => {
    const g = geom.current;
    return x >= g.left && x <= g.left + g.W && y >= g.top && y <= g.top + g.H ? 0 : -1;
  }, []);
  const anchor = React.useCallback((): readonly [number, number] => {
    const g = geom.current;
    return [g.left + g.W / 2, g.top + g.H * 0.3];
  }, []);
  const panel = (
    <>
      <span className="aui-chart-tip-title">
        {typeof label === 'string' ? label : typeof title === 'string' ? title : '占比'}
      </span>
      <span className="aui-chart-tip-row">
        <span
          className="aui-chart-swatch"
          style={{ '--c': 'var(--aui-chart-1)' } as React.CSSProperties}
        />
        <i>占比</i>
        <em>{formatPercent(ratio, Math.max(1, digits))}</em>
      </span>
      {max !== 1 ? (
        <span className="aui-chart-tip-row">
          <i>数值</i>
          <em>
            {format(value)} / {format(max)}
          </em>
        </span>
      ) : null}
    </>
  );
  const summary =
    ariaLabel ??
    `${typeof title === 'string' ? `${title}，` : ''}水球图，${typeof label === 'string' ? `${label} ` : ''}${formatPercent(ratio, Math.max(1, digits))}${max !== 1 ? `（${format(value)} / ${format(max)}）` : ''}。`;

  const mask = waveMask(P, A);
  const waveStyle = (dur: number, phaseShift: number): React.CSSProperties =>
    ({
      top: -A,
      width: W + P,
      height: H + A * 2,
      WebkitMaskImage: `${mask}, linear-gradient(#000, #000)`,
      maskImage: `${mask}, linear-gradient(#000, #000)`,
      WebkitMaskSize: `${P}px ${A * 2}px, 100% 100%`,
      maskSize: `${P}px ${A * 2}px, 100% 100%`,
      WebkitMaskPosition: `${-phaseShift * P}px 0, 0 ${A * 2 - 0.5}px`,
      maskPosition: `${-phaseShift * P}px 0, 0 ${A * 2 - 0.5}px`,
      WebkitMaskRepeat: 'repeat-x, no-repeat',
      maskRepeat: 'repeat-x, no-repeat',
      '--p': `${P}px`,
      '--wave': `${dur}s`,
    }) as React.CSSProperties;
  const label2 = label ? <span className="aui-chart-liquid-label">{label}</span> : null;

  return (
    <>
      <div
        ref={rootRef}
        className="aui-chart-surface aui-chart-polar"
        role="img"
        aria-label={summary}
        data-wave={gate.running && motion ? 'run' : 'pause'}
        style={
          {
            '--rise': `${riseMs}ms`,
            '--move': `${updateMs}ms`,
            '--dur': `${riseMs}ms`,
            '--delay': '120ms',
            '--after': `${Math.round(riseMs * 0.35)}ms`,
          } as React.CSSProperties
        }
      >
        <svg className="aui-chart-axes" width={width} height={height} aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-rim`} x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" style={{ stopColor: 'var(--aui-chart-foil-0)' }} />
              <stop offset=".35" style={{ stopColor: 'var(--aui-chart-foil-1)' }} />
              <stop offset=".6" style={{ stopColor: 'var(--aui-chart-foil-2)' }} />
              <stop offset="1" style={{ stopColor: 'var(--aui-chart-foil-4)' }} />
            </linearGradient>
          </defs>
          <rect
            className="aui-chart-liquid-rim"
            x={left - outer + rimWidth / 2}
            y={top - outer + rimWidth / 2}
            width={W + 2 * outer - rimWidth}
            height={H + 2 * outer - rimWidth}
            rx={radius + outer - rimWidth / 2}
            stroke={`url(#${id}-rim)`}
            strokeWidth={rimWidth}
          />
        </svg>
        <div
          className={cn('aui-chart-liquid', shape === 'rect' && 'is-rect')}
          aria-hidden="true"
          style={{ left, top, width: W, height: H, borderRadius: radius }}
        >
          <span className="aui-chart-liquid-text" style={{ fontSize: fs }}>
            <span className="aui-chart-center-value">{text}</span>
            {label2}
          </span>
          <span
            className="aui-chart-liquid-level aui-chart-anim"
            style={
              {
                transform: `translate3d(0,${level.toFixed(2)}px,0)`,
                '--empty': `${empty}px`,
              } as React.CSSProperties
            }
          >
            <span
              className="aui-chart-wave is-back"
              style={{ ...waveStyle(backWaveDuration, backWavePhase), opacity: backWaveOpacity }}
            />
            <span className="aui-chart-wave is-front" style={waveStyle(waveDuration, 0)}>
              {/* the light copy of the text, held in place against the wave's motion */}
              <span
                className="aui-chart-liquid-hold aui-chart-anim"
                style={
                  {
                    top: A,
                    transform: `translate3d(0,${(-level).toFixed(2)}px,0)`,
                    '--empty': `${-empty}px`,
                  } as React.CSSProperties
                }
              >
                <span className="aui-chart-liquid-holdx" style={{ width: W, height: H }}>
                  <span className="aui-chart-liquid-text is-inv" style={{ fontSize: fs }}>
                    <span className="aui-chart-center-value">{text}</span>
                    {label2}
                  </span>
                </span>
              </span>
            </span>
          </span>
        </div>
      </div>
      <PolarHover
        width={width}
        height={height}
        hit={hit}
        count={1}
        anchor={anchor}
        panels={[panel]}
        tooltip={tooltip}
        label={`${typeof title === 'string' ? title : '水球图'}：${formatPercent(ratio, Math.max(1, digits))}`}
        onActiveChange={onActiveChange}
      />
    </>
  );
}
