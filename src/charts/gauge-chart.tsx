/*
 * GaugeChart: one value on an arc track. The progress arc is gold foil with a soft glow
 * (or takes the colour of the threshold band the value falls in); a thin band outside the
 * track shows the thresholds as coloured segments; ticks and their numbers sit inside.
 * With `needle` a slim needle on a hub points at the value; without it the value sits in
 * the middle of the arc.
 *
 * Entrance: the progress arc sweeps from the start angle to the value (a conic mask) while
 * the needle turns there by a transform. A new value eases the arc, the needle and the
 * number from the old one (one rAF loop for the update's length, then stops).
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { makeFormat } from './core/data';
import { tickFormatter } from './core/format';
import { ChartContainer, type PlotContext } from './core/frame';
import { arcBounds, arcPath, deg, gaugeAngle, polarPoint, rad, toPolar } from './core/polar';
import { PolarHover } from './core/polar-hover';
import { ChartDefs, labelWidth, safeId } from './core/svg';
import { useTween } from './core/tween';
import type { ChartFrameProps } from './core/types';

export interface GaugeThreshold {
  /** Upper end of this band (the last band runs to `max`). */
  value: number;
  /** CSS colour of the band. */
  color: string;
  /** Name of the band (tooltip, summary), such as 达标. */
  label?: string;
}

export interface GaugeChartProps extends Omit<ChartFrameProps, 'legend'> {
  /** The value shown. */
  value: number;
  /** Ends of the scale. Default 0 / 100. */
  min?: number;
  max?: number;
  /** Small line under the number, such as 完成率. */
  label?: React.ReactNode;
  /** Where the arc starts and ends, degrees clockwise from 12 o'clock. Default -120 / 120. */
  startAngle?: number;
  endAngle?: number;
  /** Track thickness, px. Default 12. */
  thickness?: number;
  /** Rounding of the arc ends, px. Default: half the thickness (round). */
  cornerRadius?: number;
  /** Bands by value, coloured segments outside the track. */
  thresholds?: readonly GaugeThreshold[];
  /** Threshold band width and its gap to the track, px. Default 4 / 5. */
  thresholdWidth?: number;
  thresholdGap?: number;
  /** Progress colour: gold foil, or the colour of the band the value is in. Default 'foil'. */
  progressColor?: 'foil' | 'threshold';
  /** Major tick intervals and minor ticks per interval. Default 5 / 4. */
  splitNumber?: number;
  minorTicks?: number;
  /** Major / minor tick length and their inset from the track, px. Default 7 / 4 / 6. */
  tickLength?: number;
  minorTickLength?: number;
  tickInset?: number;
  /** Numbers at the major ticks. Default true. */
  tickLabels?: boolean;
  /** Tick number size, px. Default 10. */
  tickFontSize?: number;
  /** Draw the needle. Default true. */
  needle?: boolean;
  /** Needle length as a share of the radius, its width and the hub radius, px. Default 0.7 / 5 / 6. */
  needleLength?: number;
  needleWidth?: number;
  hubRadius?: number;
  /** Size of the value, px. Default: from the radius. */
  valueFontSize?: number;
  /** Soft glow under the progress arc and its blur, px. Default true / 4. */
  glow?: boolean;
  glowBlur?: number;
  /** Sweep length and delay on entry, ms. Default 1100 / 150. */
  sweepMs?: number;
  sweepDelay?: number;
}

export function GaugeChart(props: GaugeChartProps) {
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
      kind="gauge"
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
      {(ctx) => <GaugePlot {...props} ctx={ctx} />}
    </ChartContainer>
  );
}

/** The band holding `v` (bands end at their `value`, the last runs to max). */
export function thresholdAt(v: number, thresholds: readonly GaugeThreshold[]) {
  const sorted = [...thresholds].sort((a, b) => a.value - b.value);
  return sorted.find((t) => v <= t.value) ?? sorted[sorted.length - 1];
}

function GaugePlot({
  ctx,
  value,
  min = 0,
  max = 100,
  label,
  startAngle = -120,
  endAngle = 120,
  thickness = 12,
  cornerRadius,
  thresholds,
  thresholdWidth = 4,
  thresholdGap = 5,
  progressColor = 'foil',
  splitNumber = 5,
  minorTicks = 4,
  tickLength = 7,
  minorTickLength = 4,
  tickInset = 6,
  tickLabels = true,
  tickFontSize = 10,
  needle = true,
  needleLength = 0.7,
  needleWidth = 5,
  hubRadius = 6,
  valueFontSize,
  glow = true,
  glowBlur = 4,
  sweepMs = 1100,
  sweepDelay = 150,
  valueFormat,
  tooltip = true,
  updateMs = 900,
  ariaLabel,
  title,
  onActiveChange,
}: GaugeChartProps & { ctx: PlotContext }) {
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const format = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);
  const a0 = rad(startAngle);
  const a1 = rad(Math.max(startAngle + 10, Math.min(startAngle + 360, endAngle)));
  const shown = useTween(Number.isFinite(value) ? value : min, updateMs, motion);

  // size: the arc, the band outside it, and room under the centre for the number
  const outer = thickness / 2 + (thresholds?.length ? thresholdGap + thresholdWidth : 0) + 2;
  const b = arcBounds(a0, a1, 1);
  const bottomUnits = Math.max(b.bottom, needle ? 0.58 : 0.34);
  const pad = 6;
  const R = Math.max(
    20,
    Math.min(
      (width - 2 * pad - 2 * outer) / (b.right - b.left),
      (height - 2 * pad - outer) / (bottomUnits - b.top),
    ),
  );
  const cx = width / 2 - (R * (b.left + b.right)) / 2;
  const cy =
    pad +
    outer -
    b.top * R +
    Math.max(0, (height - 2 * pad - outer - R * (bottomUnits - b.top)) / 2);
  const r0 = R - thickness / 2;
  const r1 = R + thickness / 2;
  const corner = cornerRadius ?? thickness / 2;
  const angle = gaugeAngle(shown, min, max, a0, a1);
  const finalAngle = gaugeAngle(value, min, max, a0, a1);
  const band = thresholds?.length ? thresholdAt(value, thresholds) : undefined;
  const progressFill = progressColor === 'threshold' && band ? band.color : `url(#${id}-foil)`;

  // ticks
  const split = Math.max(1, Math.round(splitNumber));
  const majors = Array.from({ length: split + 1 }, (_, k) => min + ((max - min) * k) / split);
  // ticks keep the unit but pick their own digits (a fixed `digits` is for the value)
  const tickFmt =
    typeof valueFormat === 'function'
      ? valueFormat
      : tickFormatter(majors, { ...valueFormat, digits: undefined });
  const tickR = r0 - tickInset;
  const ticks: { d: string; major: boolean }[] = [];
  const minor = Math.max(0, Math.round(minorTicks));
  for (let k = 0; k <= split * (minor + 1); k++) {
    const major = k % (minor + 1) === 0;
    const a = a0 + ((a1 - a0) * k) / (split * (minor + 1));
    const [xa, ya] = polarPoint(cx, cy, tickR, a);
    const [xb, yb] = polarPoint(cx, cy, tickR - (major ? tickLength : minorTickLength), a);
    ticks.push({
      d: `M${xa.toFixed(2)} ${ya.toFixed(2)}L${xb.toFixed(2)} ${yb.toFixed(2)}`,
      major,
    });
  }

  // threshold segments
  const segs = React.useMemo(() => {
    if (!thresholds?.length) return [];
    const sorted = [...thresholds].sort((p, q) => p.value - q.value);
    let from = min;
    return sorted.map((t, i) => {
      const to = i === sorted.length - 1 ? max : Math.min(max, t.value);
      const s = { from, to, color: t.color, label: t.label };
      from = to;
      return s;
    });
  }, [thresholds, min, max]);
  const tb0 = r1 + thresholdGap;

  const fontSize = valueFontSize ?? Math.max(16, Math.min(32, R * 0.27));
  const valueY = needle ? cy + R * 0.34 : cy + (b.bottom > 0.3 ? 0 : -R * 0.12);

  const geom = React.useRef({ cx, cy, r: r1 + 6, finalAngle });
  React.useLayoutEffect(() => {
    geom.current = { cx, cy, r: r1 + 6, finalAngle };
  });
  const hit = React.useCallback((x: number, y: number) => {
    const g = geom.current;
    return toPolar(x, y, g.cx, g.cy).radius <= g.r ? 0 : -1;
  }, []);
  const anchor = React.useCallback((): readonly [number, number] => {
    const g = geom.current;
    return polarPoint(g.cx, g.cy, g.r - 6, g.finalAngle);
  }, []);
  const panel = (
    <>
      <span className="aui-chart-tip-title">
        {typeof label === 'string' ? label : typeof title === 'string' ? title : '当前值'}
      </span>
      <span className="aui-chart-tip-row">
        <span
          className="aui-chart-swatch"
          style={{ '--c': band?.color ?? 'var(--aui-chart-1)' } as React.CSSProperties}
        />
        <i>当前值</i>
        <em>{format(value)}</em>
      </span>
      {band?.label ? (
        <span className="aui-chart-tip-row">
          <i>区间</i>
          <em>{band.label}</em>
        </span>
      ) : null}
      <span className="aui-chart-tip-row">
        <i>范围</i>
        <em>
          {format(min)} – {format(max)}
        </em>
      </span>
    </>
  );

  const summary =
    ariaLabel ??
    `${typeof title === 'string' ? `${title}，` : ''}仪表盘，${typeof label === 'string' ? `${label} ` : ''}${format(value)}（范围 ${format(min)} 至 ${format(max)}${band?.label ? `，${band.label}` : ''}）。`;
  const spanDeg = deg(finalAngle - a0);

  return (
    <>
      <div
        className="aui-chart-surface aui-chart-polar"
        role="img"
        aria-label={summary}
        style={
          {
            '--dur': `${sweepMs}ms`,
            '--delay': `${sweepDelay}ms`,
            '--stagger': '0ms',
            '--after': `${sweepDelay + sweepMs * 0.5}ms`,
          } as React.CSSProperties
        }
      >
        <svg className="aui-chart-axes" width={width} height={height} aria-hidden="true">
          <ChartDefs id={id} width={width} height={height} glowBlur={glowBlur} />
          <g transform={`translate(${cx} ${cy})`}>
            <path className="aui-chart-track" d={arcPath(r0, r1, a0, a1, 0, corner)} />
            {segs.map((s, i) => (
              <path
                key={i}
                d={arcPath(
                  tb0,
                  tb0 + thresholdWidth,
                  gaugeAngle(s.from, min, max, a0, a1),
                  gaugeAngle(s.to, min, max, a0, a1),
                  1.5,
                  thresholdWidth / 2,
                )}
                fill={s.color}
                opacity={0.85}
              />
            ))}
          </g>
          <g className="aui-chart-ax">
            {ticks.map((t, i) => (
              <path key={i} className={cn('aui-chart-tick', t.major && 'is-major')} d={t.d} />
            ))}
            {tickLabels
              ? majors.map((v, k) => {
                  const a = a0 + ((a1 - a0) * k) / split;
                  // centred just inside the tick ends: half the label's width and height in from them
                  const text = tickFmt(v);
                  const half = labelWidth([text], tickFontSize) / 2;
                  const inset =
                    tickLength +
                    4 +
                    half * Math.abs(Math.sin(a)) +
                    tickFontSize * 0.55 * Math.abs(Math.cos(a));
                  const [x, y] = polarPoint(cx, cy, tickR - inset, a);
                  return (
                    <text
                      key={k}
                      x={x}
                      y={y}
                      dy="0.34em"
                      textAnchor="middle"
                      style={{ fontSize: tickFontSize }}
                    >
                      {text}
                    </text>
                  );
                })
              : null}
          </g>
        </svg>
        <svg
          className="aui-chart-slice aui-chart-sweep aui-chart-anim"
          width={width}
          height={height}
          aria-hidden="true"
          style={
            {
              '--i': 0,
              '--a0': `${startAngle}deg`,
              '--span': `${Math.max(0.5, spanDeg).toFixed(2)}deg`,
              '--cx': `${cx}px`,
              '--cy': `${cy}px`,
            } as React.CSSProperties
          }
        >
          <g transform={`translate(${cx} ${cy})`}>
            {glow && angle - a0 > 0.01 ? (
              <path
                d={arcPath(r0, r1, a0, angle, 0, corner)}
                fill={progressFill}
                opacity={0.45}
                filter={`url(#${id}-glow)`}
              />
            ) : null}
            {angle - a0 > 0.005 ? (
              <path d={arcPath(r0, r1, a0, angle, 0, corner)} fill={progressFill} />
            ) : null}
          </g>
        </svg>
        {needle ? (
          <span
            className="aui-chart-needle"
            aria-hidden="true"
            style={{ left: cx, top: cy, transform: `rotate(${deg(angle).toFixed(2)}deg)` }}
          >
            <span
              className="aui-chart-needle-in aui-chart-anim"
              style={
                {
                  '--from': `${(startAngle - deg(finalAngle)).toFixed(2)}deg`,
                } as React.CSSProperties
              }
            >
              <svg
                width={hubRadius * 2 + 8}
                height={R * needleLength + hubRadius + 8}
                style={{ left: -(hubRadius + 4), top: -(R * needleLength) - 2 }}
              >
                <g transform={`translate(${hubRadius + 4} ${R * needleLength + 2})`}>
                  <path
                    className="aui-chart-needle-body"
                    d={`M${-needleWidth / 2} 0L${-0.6} ${-R * needleLength}Q0 ${-R * needleLength - 1.6} 0.6 ${-R * needleLength}L${needleWidth / 2} 0Z`}
                  />
                  <circle className="aui-chart-hub" r={hubRadius} fill={`url(#${id}-foil)`} />
                  <circle className="aui-chart-hub-dot" r={Math.max(1.2, hubRadius * 0.36)} />
                </g>
              </svg>
            </span>
          </span>
        ) : null}
        <div
          className="aui-chart-gauge-value aui-chart-lfade aui-chart-anim"
          aria-hidden="true"
          style={{ left: cx, top: valueY }}
        >
          <span className="aui-chart-center-value" style={{ fontSize }}>
            {format(Math.round(shown * 100) / 100)}
          </span>
          {label ? <span className="aui-chart-center-label">{label}</span> : null}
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
        label={`${typeof title === 'string' ? title : '仪表盘'}：${format(value)}`}
        onActiveChange={onActiveChange}
      />
    </>
  );
}
