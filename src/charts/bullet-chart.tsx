/*
 * BulletChart: one KPI per row (or column): qualitative bands in muted tones, the measure as
 * a foil gold bar and the target as a short ink mark. Each row has its own scale and unit, so
 * 营收 and 毛利率 sit side by side. The bands fade in, the bars grow, then the marks settle.
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { makeFormat, toNumber } from './core/data';
import { formatPercent, tickFormatter } from './core/format';
import { ChartContainer, type LegendItem, type PlotContext } from './core/frame';
import { HoverLayer, TooltipBody, type HoverGeometry } from './core/hover';
import { valueDomain, valueTicks } from './core/scales';
import { barPath, ChartDefs, labelWidth, roundRect, safeId } from './core/svg';
import { useTween } from './core/tween';
import { frameProps, textTitle, type ChartFrameProps, type Datum } from './core/types';

export interface BulletChartProps extends ChartFrameProps {
  /** One row per KPI. */
  data: readonly Datum[];
  /** Fields: name, small note under it, value, target, unit (after numbers), band ends, scale end. */
  nameKey?: string;
  noteKey?: string;
  valueKey?: string;
  targetKey?: string;
  unitKey?: string;
  /** Upper ends of the bands, ascending (an array of numbers). Default field `ranges`. */
  rangesKey?: string;
  /** End of the row's scale. Default: the last band, or a round number above the data. */
  maxKey?: string;
  /** Names of the bands, low to high. Default 待改进 / 合格 / 优秀. */
  rangeNames?: readonly string[];
  /** Names of the bar and the mark. Default 实际 / 目标. */
  valueName?: string;
  targetName?: string;

  /** Bars stand up, one column per KPI. Default false. */
  vertical?: boolean;
  /** Space per row (default 56) or column (default: shared), px. */
  rowHeight?: number;
  /** Thickness of the bands, px, and of the bar and the mark as shares of it. Default 22 / 0.4 / 0.72. */
  bandSize?: number;
  measureSize?: number;
  targetSize?: number;
  /** Thickness of the target mark, px. Default 3. */
  targetWidth?: number;
  radius?: number;
  /** Bar colour. Default: gold foil. */
  color?: string;
  /** Base colour the bands are toned from. Default: the palette's sand. */
  bandColor?: string;
  glow?: boolean;
  glowOpacity?: number;
  glowBlur?: number;

  /** Scale ticks on each row. Default true. */
  ticks?: boolean;
  tickCount?: number;
  /** The value and how much of the target it reaches, beside each row. Default true. */
  valueLabels?: boolean;
  axisFontSize?: number;
  nameFontSize?: number;
  labelFontSize?: number;

  riseMs?: number;
  riseDelay?: number;
  stagger?: number;
  overshoot?: number;
  dim?: boolean;
}

interface Row {
  name: string;
  note: string;
  unit: string;
  value: number;
  target: number;
  ranges: number[];
  max: number;
}

const NAMES = ['待改进', '合格', '优秀'];
const r1 = (v: number) => Math.round(v * 10) / 10;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Band a value falls in: 0 … bands - 1. */
export function bandAt(value: number, ranges: readonly number[]): number {
  const i = ranges.findIndex((r) => value < r);
  return i < 0 ? ranges.length - 1 : i;
}

/**
 * 子弹图. Measures against a target over qualitative bands, several KPIs at once, lying or
 * standing. Every row has its own scale and unit.
 */
export function BulletChart(props: BulletChartProps) {
  const {
    data,
    nameKey = 'name',
    noteKey = 'note',
    valueKey = 'value',
    targetKey = 'target',
    unitKey = 'unit',
    rangesKey = 'ranges',
    maxKey = 'max',
    rangeNames = NAMES,
    valueName = '实际',
    targetName = '目标',
    bandColor = 'var(--aui-chart-5)',
    color,
    vertical = false,
    rowHeight = 56,
    legend = true,
    title,
  } = props;
  const rows = React.useMemo<Row[]>(
    () =>
      data.map((d) => {
        const value = toNumber(d[valueKey]);
        const target = toNumber(d[targetKey]);
        const list = d[rangesKey];
        const given = (Array.isArray(list) ? list.map(Number) : [])
          .filter(Number.isFinite)
          .sort((a, b) => a - b);
        const top = Math.max(0, ...[value, target].filter(Number.isFinite));
        const last = given[given.length - 1] ?? 0;
        const own = toNumber(d[maxKey]);
        const max = own > 0 ? own : last >= top && last > 0 ? last : valueDomain([[top, last]])[1];
        return {
          name: String(d[nameKey] ?? ''),
          note: String(d[noteKey] ?? ''),
          unit: String(d[unitKey] ?? ''),
          value,
          target,
          ranges: given.length ? given : [max * 0.6, max * 0.85, max],
          max,
        };
      }),
    [data, nameKey, noteKey, valueKey, targetKey, unitKey, rangesKey, maxKey],
  );
  const format = React.useMemo(() => makeFormat(props.valueFormat), [props.valueFormat]);
  const bands = Math.max(0, ...rows.map((r) => r.ranges.length));
  const items: LegendItem[] | null = legend
    ? [
        { key: 'v', name: valueName, color: color ?? 'var(--aui-chart-1)', shape: 'block' },
        { key: 't', name: targetName, color: 'var(--aui-chart-ink)', shape: 'line' },
        ...Array.from({ length: bands }, (_, k) => ({
          key: `b${k}`,
          name: rangeNames[k] ?? `第 ${k + 1} 档`,
          color: toneOf(k, bands, bandColor),
          shape: 'block' as const,
        })),
      ]
    : null;
  const table = props.dataTable
    ? {
        caption: textTitle(title) ?? '子弹图',
        columns: ['', valueName, targetName, '达成率'],
        rows: rows.map((r) => [
          r.name,
          format(r.value) + r.unit,
          format(r.target) + r.unit,
          formatPercent(r.value / r.target),
        ]),
      }
    : null;
  return (
    <ChartContainer
      {...frameProps(props)}
      kind="bullet"
      height={props.height ?? (vertical ? 280 : Math.max(56, rows.length * rowHeight))}
      empty={!rows.some((r) => Number.isFinite(r.value))}
      legend={items}
      table={table}
    >
      {(ctx) => <BulletPlot {...props} ctx={ctx} rows={rows} format={format} bands={bands} />}
    </ChartContainer>
  );
}

/** Tone of band k: the lowest is the darkest. */
const toneOf = (k: number, bands: number, color: string) =>
  `color-mix(in oklab, ${color} ${Math.round(bands <= 1 ? 34 : 64 - (k / (bands - 1)) * 44)}%, var(--aui-chart-ring))`;

function BulletPlot({
  ctx,
  rows,
  format,
  bands,
  rangeNames = NAMES,
  valueName = '实际',
  targetName = '目标',
  vertical: V = false,
  bandSize = 22,
  measureSize = 0.4,
  targetSize = 0.72,
  targetWidth = 3,
  radius = 4,
  color,
  bandColor = 'var(--aui-chart-5)',
  glow = true,
  glowOpacity = 0.32,
  glowBlur = 3.5,
  ticks = true,
  tickCount = 4,
  valueLabels = true,
  axisFontSize = 10,
  nameFontSize = 12.5,
  labelFontSize = 13,
  riseMs = 780,
  riseDelay = 220,
  stagger = 110,
  overshoot = 1.02,
  dim = true,
  tooltip = true,
  updateMs = 600,
  valueFormat,
  ariaLabel,
  title,
  onActiveChange,
}: BulletChartProps & {
  ctx: PlotContext;
  rows: Row[];
  format: (v: number) => string;
  bands: number;
}) {
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const n = rows.length;
  const target = React.useMemo(
    () => ({
      v: rows.map((r) => clamp01(r.value / r.max)),
      t: rows.map((r) => clamp01(r.target / r.max)),
      r: rows.map((r) => r.ranges.map((x) => clamp01(x / r.max))),
    }),
    [rows],
  );
  const shown = useTween(target, updateMs, motion);

  const texts = rows.map((r) => ({
    value: format(r.value) + r.unit,
    rate: Number.isFinite(r.value / r.target) ? `达成 ${formatPercent(r.value / r.target, 0)}` : '',
  }));
  const nameW =
    Math.max(
      labelWidth(
        rows.map((r) => r.name),
        nameFontSize,
      ),
      labelWidth(
        rows.map((r) => r.note),
        axisFontSize + 0.5,
      ),
    ) + 16;
  const valueW = valueLabels
    ? Math.max(
        labelWidth(
          texts.map((t) => t.value),
          labelFontSize,
        ),
        labelWidth(
          texts.map((t) => t.rate),
          axisFontSize + 0.5,
        ),
      ) + 14
    : 10;
  // along the bar: from `from` for `len` px; across: the centre of each row
  const step = V ? width / Math.max(1, n) : height / Math.max(1, n);
  const tickRoom = ticks ? axisFontSize + 7 : 0;
  const footer = nameFontSize + (valueLabels ? labelFontSize + 8 : 0) + 8;
  const from = V ? height - footer : nameW;
  const len = Math.max(20, V ? height - footer - 10 : width - nameW - valueW);
  const thick = Math.min(bandSize, step * 0.6);
  const centre = (i: number) =>
    V ? step * (i + 0.5) + (ticks ? 8 : 0) : step * (i + 0.5) - tickRoom / 2;
  /** Pixel of a 0–1 position along the bar. */
  const px = (p: number) => (V ? from - p * len : from + p * len);
  /** A bar from the origin to p, `size` thick, its far end rounded. */
  const bar = (i: number, p: number, size: number, round: 'far' | 'both' | 'near') => {
    const c = centre(i);
    const l = p * len;
    if (round === 'both')
      return V
        ? roundRect(c - size / 2, from - l, size, l, radius)
        : roundRect(from, c - size / 2, l, size, radius);
    return V
      ? barPath(c - size / 2, from - l, size, l, radius, round === 'far' ? 'top' : 'bottom')
      : barPath(from, c - size / 2, l, size, radius, round === 'far' ? 'right' : 'left');
  };

  const panels = React.useMemo(
    () =>
      rows.map((r, i) => {
        const band = bandAt(r.value, r.ranges);
        const rate = r.value / r.target;
        return (
          <TooltipBody
            key={i}
            title={r.note ? `${r.name} · ${r.note}` : r.name}
            rows={[
              {
                key: 'v',
                name: valueName,
                color: color ?? 'var(--aui-chart-1)',
                shape: 'block',
                value: format(r.value) + r.unit,
              },
              ...(Number.isFinite(r.target)
                ? [
                    {
                      key: 't',
                      name: targetName,
                      color: 'var(--aui-chart-ink)',
                      shape: 'line' as const,
                      value: format(r.target) + r.unit,
                    },
                    { key: 'p', name: '达成率', value: formatPercent(rate) },
                  ]
                : []),
              {
                key: 'b',
                name: '所处区间',
                color: toneOf(band, r.ranges.length, bandColor),
                shape: 'block' as const,
                value: rangeNames[band] ?? `第 ${band + 1} 档`,
              },
            ]}
          />
        );
      }),
    [rows, format, color, bandColor, valueName, targetName, rangeNames],
  );
  const hover: HoverGeometry = {
    width,
    height,
    plot: { left: 0, top: 0, width, height },
    orientation: V ? 'x' : 'y',
    positions: rows.map((_, i) => step * (i + 0.5)),
    edges: Array.from({ length: n + 1 }, (_, i) => step * i),
    band: dim ? 1 : 0,
    crosshair: false,
    markers: [],
    anchor: target.v.map((v) => (Number.isFinite(v) ? px(v) : from)),
  };
  const summary = React.useMemo(
    () =>
      ariaLabel ??
      `${textTitle(title) ? `${textTitle(title)}，` : ''}子弹图，共 ${n} 项。${rows
        .map(
          (r) =>
            `${r.name} ${format(r.value)}${r.unit}，${targetName} ${format(r.target)}${r.unit}（${formatPercent(r.value / r.target)}）`,
        )
        .join('；')}。`,
    [ariaLabel, title, rows, n, format, targetName],
  );
  const glowPath =
    glow && !color
      ? rows
          .map((_, i) => bar(i, Math.max(0, shown.v[i] ?? 0) || 0, thick * measureSize, 'far'))
          .join('')
      : '';
  const settled = (i: number) => Math.round(riseDelay + i * stagger + riseMs * 0.75);

  return (
    <>
      <div className="aui-chart-surface" role="img" aria-label={summary}>
        <svg className="aui-chart-axes" width={width} height={height} aria-hidden="true">
          <ChartDefs id={id} width={width} height={height} glowBlur={glowBlur} />
          <g className="aui-chart-ax">
            {rows.map((r, i) => {
              const c = centre(i);
              const tv = valueTicks([0, r.max], tickCount);
              const tf =
                typeof valueFormat === 'function' ? valueFormat : tickFormatter(tv, valueFormat);
              return (
                <React.Fragment key={i}>
                  {V ? (
                    <text
                      className="aui-chart-rowname"
                      x={c}
                      y={from + nameFontSize + 6}
                      textAnchor="middle"
                      style={{ fontSize: nameFontSize }}
                    >
                      {r.name}
                    </text>
                  ) : (
                    <>
                      <text
                        className="aui-chart-rowname"
                        x={2}
                        y={c + (r.note ? -1.5 : nameFontSize * 0.35)}
                        style={{ fontSize: nameFontSize }}
                      >
                        {r.name}
                      </text>
                      {r.note ? (
                        <text
                          className="aui-chart-rownote"
                          x={2}
                          y={c + axisFontSize + 2.5}
                          style={{ fontSize: axisFontSize + 0.5 }}
                        >
                          {r.note}
                        </text>
                      ) : null}
                    </>
                  )}
                  {ticks
                    ? tv.map((t, j) => {
                        const p = r1(px(t / r.max));
                        const e = thick / 2;
                        return (
                          <React.Fragment key={j}>
                            <path
                              className="aui-chart-tick"
                              d={V ? `M${r1(c - e - 4)} ${p}h3` : `M${p} ${r1(c + e + 1)}v3`}
                            />
                            <text
                              x={V ? c - e - 7 : p}
                              y={V ? p : c + e + 5 + axisFontSize}
                              dy={V ? '0.34em' : undefined}
                              textAnchor={V ? 'end' : 'middle'}
                              style={{ fontSize: axisFontSize }}
                            >
                              {tf(t)}
                            </text>
                          </React.Fragment>
                        );
                      })
                    : null}
                </React.Fragment>
              );
            })}
          </g>
        </svg>
        <svg
          className="aui-chart-marks"
          width={width}
          height={height}
          style={
            {
              '--dur': `${riseMs}ms`,
              '--delay': `${riseDelay}ms`,
              '--stagger': `${stagger}ms`,
              '--over': overshoot,
            } as React.CSSProperties
          }
        >
          <g
            className="aui-chart-lfade aui-chart-anim"
            style={{ '--after': '40ms' } as React.CSSProperties}
          >
            {rows.map((r, i) => (
              <React.Fragment key={i}>
                {r.ranges
                  .map((_, k) => (
                    <path
                      key={k}
                      d={bar(
                        i,
                        shown.r[i]?.[k] ?? 0,
                        thick,
                        k === r.ranges.length - 1 ? 'both' : 'near',
                      )}
                      fill={toneOf(k, Math.min(bands, r.ranges.length), bandColor)}
                    />
                  ))
                  .reverse()}
              </React.Fragment>
            ))}
          </g>
          {glowPath ? (
            <path
              className="aui-chart-lfade aui-chart-anim"
              d={glowPath}
              fill="var(--aui-chart-foil-2)"
              opacity={glowOpacity}
              filter={`url(#${id}-glow)`}
              style={{ '--after': `${settled(n - 1)}ms` } as React.CSSProperties}
            />
          ) : null}
          {rows.map((r, i) => {
            const c = centre(i);
            const v = shown.v[i] ?? NaN;
            const t = shown.t[i] ?? NaN;
            const size = thick * measureSize;
            const long = thick * targetSize;
            const reach = r.value / r.target;
            return (
              <React.Fragment key={i}>
                {Number.isFinite(v) ? (
                  <g
                    className={cn('aui-chart-col aui-chart-anim', !V && 'is-h')}
                    style={
                      {
                        '--i': i,
                        transformOrigin: V ? `0px ${from}px` : `${from}px 0px`,
                      } as React.CSSProperties
                    }
                  >
                    <path
                      d={bar(i, v, size, 'far')}
                      fill={color ?? `url(#${id}-${V ? 'foilv' : 'foil'})`}
                    />
                    {v * len > 8 ? (
                      <rect
                        className="aui-chart-sheen"
                        x={V ? c - size / 2 + 1.4 : from + 1}
                        y={V ? from - v * len + 3 : c - size / 2 + 1}
                        width={V ? 1.4 : v * len - 5}
                        height={V ? v * len - 4 : 1.4}
                        rx={0.7}
                        opacity={0.5}
                      />
                    ) : null}
                  </g>
                ) : null}
                <g
                  className="aui-chart-lfade aui-chart-anim"
                  style={{ '--after': `${settled(i)}ms` } as React.CSSProperties}
                >
                  {Number.isFinite(t) ? (
                    <rect
                      className="aui-chart-target"
                      x={V ? c - long / 2 : px(t) - targetWidth / 2}
                      y={V ? px(t) - targetWidth / 2 : c - long / 2}
                      width={V ? long : targetWidth}
                      height={V ? targetWidth : long}
                      rx={targetWidth / 2}
                    />
                  ) : null}
                  {valueLabels ? (
                    V ? (
                      <text
                        className="aui-chart-value"
                        x={c}
                        y={from + nameFontSize + labelFontSize + 11}
                        textAnchor="middle"
                        style={{ fontSize: labelFontSize }}
                      >
                        {texts[i]!.value}
                      </text>
                    ) : (
                      <>
                        <text
                          className="aui-chart-value"
                          x={width - 2}
                          y={c + (texts[i]!.rate ? -1.5 : labelFontSize * 0.35)}
                          textAnchor="end"
                          style={{ fontSize: labelFontSize }}
                        >
                          {texts[i]!.value}
                        </text>
                        <text
                          className="aui-chart-rownote"
                          data-reached={reach >= 1 ? '' : undefined}
                          x={width - 2}
                          y={c + axisFontSize + 2.5}
                          textAnchor="end"
                          style={{ fontSize: axisFontSize + 0.5 }}
                        >
                          {texts[i]!.rate}
                        </text>
                      </>
                    )
                  ) : null}
                </g>
              </React.Fragment>
            );
          })}
        </svg>
      </div>
      <HoverLayer
        geometry={hover}
        panels={panels}
        tooltip={tooltip}
        label={`${textTitle(title) ?? '子弹图'}：用方向键逐项查看数据`}
        onActiveChange={onActiveChange}
      />
    </>
  );
}
