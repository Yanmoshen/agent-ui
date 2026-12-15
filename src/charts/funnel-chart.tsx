/*
 * FunnelChart: stages that narrow towards the next one, the first in gold foil, with the
 * conversion rate on a small bracket between each pair. Drawn in one pair of axes — along
 * the flow (`main`) and across it (`cross`) — so the horizontal form is the same code turned.
 * The stages pour out one after another, each from the edge it shares with the last.
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { makeFormat, toNumber } from './core/data';
import { formatPercent } from './core/format';
import { ChartContainer, type PlotContext } from './core/frame';
import { HoverLayer, TooltipBody, type HoverGeometry } from './core/hover';
import { funnelSteps, type FunnelStep } from './core/stats';
import { ChartDefs, inkOn, labelWidth, safeId } from './core/svg';
import { seriesColor } from './core/theme';
import { useTween } from './core/tween';
import { frameProps, textTitle, type ChartFrameProps, type Datum } from './core/types';

export interface FunnelChartProps extends ChartFrameProps {
  /** One row per stage, in order. */
  data: readonly Datum[];
  nameKey?: string;
  valueKey?: string;
  /** Field with a stage's own colour. Default `color`. */
  colorKey?: string;
  /** Flow from left to right instead of down. Default false. */
  horizontal?: boolean;
  /** Curved or straight sides. Default `curve`. */
  sides?: 'curve' | 'straight';
  /** Gap between the stages and their corner radius, px. Default 4 / 4. */
  stageGap?: number;
  stageRadius?: number;
  /** Narrowest a stage is drawn, px. Default 14. */
  minWidth?: number;
  /** Width of the last stage's far end, as a share of its near end. Default 0.72. */
  taper?: number;
  /** Gold foil first stage. Default true. */
  foil?: boolean;
  /** Soft light under the first stage. Default true. */
  glow?: boolean;
  glowOpacity?: number;
  glowBlur?: number;

  /** Stage names beside (or above) the funnel. Default true. */
  names?: boolean;
  /** Share of the first stage under each name. Default true. */
  shares?: boolean;
  /** Numbers on the stages. Default true. */
  valueLabels?: boolean;
  /** Conversion rates between the stages. Default true. */
  rates?: boolean;
  nameFontSize?: number;
  labelFontSize?: number;
  rateFontSize?: number;

  /** Length of one stage's pour, first delay, and delay from one to the next, ms. Default 520 / 100 / 170. */
  riseMs?: number;
  riseDelay?: number;
  stagger?: number;
  dim?: boolean;
}

const r1 = (v: number) => Math.round(v * 10) / 10;

/**
 * 漏斗图. Stages by value with the conversion rate between them, curved or straight sides,
 * downwards or from left to right; the first stage is gold foil.
 */
export function FunnelChart(props: FunnelChartProps) {
  const {
    data,
    nameKey = 'name',
    valueKey = 'value',
    colorKey = 'color',
    horizontal = false,
    title,
    legend = false,
  } = props;
  const model = React.useMemo(
    () => ({
      names: data.map((d) => String(d[nameKey] ?? '')),
      colors: data.map((d, i) => (typeof d[colorKey] === 'string' ? d[colorKey] : seriesColor(i))),
      own: data.map((d) => typeof d[colorKey] === 'string'),
      steps: funnelSteps(data.map((d) => toNumber(d[valueKey]))),
    }),
    [data, nameKey, valueKey, colorKey],
  );
  const format = React.useMemo(() => makeFormat(props.valueFormat), [props.valueFormat]);
  const table = props.dataTable
    ? {
        caption: textTitle(title) ?? '漏斗图',
        columns: ['', '数值', '较上一步', '总转化'],
        rows: model.steps.map((s, i) => [
          model.names[i]!,
          format(s.value),
          formatPercent(s.rate),
          formatPercent(s.overall),
        ]),
      }
    : null;
  return (
    <ChartContainer
      {...frameProps(props)}
      kind="funnel"
      height={props.height ?? (horizontal ? 240 : Math.max(180, data.length * 54))}
      empty={!model.steps.some((s) => s.value > 0)}
      table={table}
      legend={
        legend
          ? model.names.map((name, i) => ({
              key: String(i),
              name,
              color: model.colors[i]!,
              shape: 'block' as const,
            }))
          : null
      }
    >
      {(ctx) => <FunnelPlot {...props} ctx={ctx} model={model} format={format} />}
    </ChartContainer>
  );
}

function FunnelPlot({
  ctx,
  model,
  format,
  horizontal: H = false,
  sides = 'curve',
  stageGap = 4,
  stageRadius = 4,
  minWidth = 14,
  taper = 0.72,
  foil = true,
  glow = true,
  glowOpacity = 0.35,
  glowBlur = 6,
  names: showNames = true,
  shares = true,
  valueLabels = true,
  rates = true,
  nameFontSize = 12.5,
  labelFontSize = 13,
  rateFontSize = 11.5,
  riseMs = 520,
  riseDelay = 100,
  stagger = 170,
  dim = true,
  tooltip = true,
  updateMs = 600,
  ariaLabel,
  title,
  onActiveChange,
}: FunnelChartProps & {
  ctx: PlotContext;
  model: { names: string[]; colors: string[]; own: boolean[]; steps: FunnelStep[] };
  format: (v: number) => string;
}) {
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const { names, colors, own, steps } = model;
  const n = steps.length;
  const target = React.useMemo(() => {
    const max = Math.max(1e-12, ...steps.map((s) => s.value));
    return steps.map((s) => s.value / max);
  }, [steps]);
  const shown = useTween(target, updateMs, motion);

  // room for the names before the funnel (above, when horizontal) and the rates after it
  const nameRoom = showNames
    ? H
      ? nameFontSize + (shares ? 22 : 8)
      : Math.max(labelWidth(names, nameFontSize), shares ? 58 : 0) + 16
    : 4;
  const rateRoom = rates && n > 1 ? (H ? 34 : labelWidth(['100%'], rateFontSize) + 40) : 4;
  const L = H ? 4 : nameRoom;
  const T = H ? nameRoom : 4;
  const pw = Math.max(20, width - (H ? 8 : nameRoom + rateRoom));
  const ph = Math.max(20, height - (H ? nameRoom + rateRoom : 8));
  const main = H ? pw : ph;
  const cross = H ? ph : pw;
  const size = (main - stageGap * (n - 1)) / Math.max(1, n);
  const starts = steps.map((_, i) => i * (size + stageGap));
  const half = (v: number) => Math.max(minWidth, v * cross) / 2;
  const mid = cross / 2;
  /** A point along (m) and across (c) the flow, in surface space. */
  const P = (m: number, c: number) =>
    H ? `${r1(L + m)} ${r1(T + c)}` : `${r1(L + c)} ${r1(T + m)}`;
  const inset = Math.min(stageRadius, size / 2 - 1) / 2;

  const shapes = steps.map((_, i) => {
    const a = Math.max(1, half(shown[i] ?? 0) - inset);
    const next = i < n - 1 ? half(shown[i + 1] ?? 0) : half((shown[i] ?? 0) * taper);
    const b = Math.max(1, Math.min(half(shown[i] ?? 0), next) - inset);
    const m0 = starts[i]! + inset;
    const m1 = starts[i]! + size - inset;
    const q = (m0 + m1) / 2;
    const d =
      sides === 'curve'
        ? `M${P(m0, mid - a)}C${P(q, mid - a)} ${P(q, mid - b)} ${P(m1, mid - b)}L${P(m1, mid + b)}C${P(q, mid + b)} ${P(q, mid + a)} ${P(m0, mid + a)}Z`
        : `M${P(m0, mid - a)}L${P(m1, mid - b)}L${P(m1, mid + b)}L${P(m0, mid + a)}Z`;
    return { d, waist: a + b };
  });
  // text fits by the final sizes, so it does not jump sides while values ease
  const waists = target.map((v, i) => {
    const a = half(v);
    return a + Math.min(a, i < n - 1 ? half(target[i + 1]!) : half(v * taper));
  });
  const gold = (i: number) => i === 0 && foil && !own[i];

  const panels = React.useMemo(
    () =>
      steps.map((s, i) => (
        <TooltipBody
          key={i}
          title={names[i]}
          rows={[
            { key: 'v', name: '数值', color: colors[i], shape: 'block', value: format(s.value) },
            ...(i > 0
              ? [
                  { key: 'r', name: `较${names[i - 1]}`, value: formatPercent(s.rate) },
                  { key: 'o', name: '总转化', value: formatPercent(s.overall) },
                  { key: 'l', name: '流失', value: format(s.lost) },
                ]
              : []),
          ]}
        />
      )),
    [steps, names, colors, format],
  );
  const box = H
    ? { left: L, top: 0, width: pw, height: T + ph }
    : { left: 0, top: T, width: L + pw, height: ph };
  const hover: HoverGeometry = {
    width,
    height,
    plot: box,
    orientation: H ? 'x' : 'y',
    positions: starts.map((s) => s + size / 2),
    edges: [0, ...starts.slice(1).map((s) => s - stageGap / 2), main],
    band: dim ? 1 : 0,
    crosshair: false,
    markers: [],
    anchor: waists.map((w) => (H ? T + mid - w / 2 : L + mid + w / 2)),
  };
  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    const list = steps.map((s, i) =>
      i
        ? `${names[i]} ${format(s.value)}（${formatPercent(s.rate)}）`
        : `${names[i]} ${format(s.value)}`,
    );
    return (
      `${textTitle(title) ? `${textTitle(title)}，` : ''}漏斗图，共 ${n} 步：${list.join('、')}。` +
      `总转化率 ${formatPercent(steps[n - 1]?.overall ?? NaN)}。`
    );
  }, [ariaLabel, title, steps, names, n, format]);

  const after = (i: number, part = 0.7) =>
    ({
      '--after': `${Math.round(riseDelay + i * stagger + riseMs * part)}ms`,
    }) as React.CSSProperties;

  return (
    <>
      <div className="aui-chart-surface" role="img" aria-label={summary}>
        <svg className="aui-chart-axes" width={width} height={height} aria-hidden="true">
          <ChartDefs id={id} width={width} height={height} glowBlur={glowBlur} />
          <defs>
            {colors.map((c, i) => (
              <linearGradient
                key={i}
                id={`${id}-st-${i}`}
                x1="0"
                x2={H ? 1 : 0}
                y1="0"
                y2={H ? 0 : 1}
              >
                <stop offset="0" style={{ stopColor: `color-mix(in oklab, ${c} 84%, #fff)` }} />
                <stop offset=".5" style={{ stopColor: c }} />
                <stop offset="1" style={{ stopColor: `color-mix(in oklab, ${c} 94%, #000)` }} />
              </linearGradient>
            ))}
          </defs>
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
              '--over': 1,
            } as React.CSSProperties
          }
        >
          {glow && gold(0) && shapes[0] ? (
            <path
              className="aui-chart-lfade aui-chart-anim"
              d={shapes[0].d}
              fill="var(--aui-chart-foil-1)"
              opacity={glowOpacity}
              filter={`url(#${id}-glow)`}
              style={after(0)}
            />
          ) : null}
          {steps.map((s, i) => {
            const start = starts[i]!;
            const fill = gold(i) ? `url(#${id}-${H ? 'foil' : 'foilv'})` : `url(#${id}-st-${i})`;
            const text = format(s.value);
            const tw = labelWidth([text], labelFontSize);
            const inside = H
              ? tw + 8 <= size && waists[i]! >= labelFontSize + 8
              : tw + 20 <= waists[i]! && size >= labelFontSize + 4;
            const c = H ? L + start + size / 2 : L + mid;
            const y = H ? T + mid : T + start + size / 2;
            const name = names[i]!;
            const two = shares && (H || size > nameFontSize + 16);
            return (
              <React.Fragment key={i}>
                <path
                  className={cn('aui-chart-col aui-chart-anim', H && 'is-h')}
                  d={shapes[i]!.d}
                  fill={fill}
                  stroke={fill}
                  strokeWidth={inset * 2}
                  strokeLinejoin="round"
                  style={
                    {
                      '--i': i,
                      transformOrigin: H ? `${r1(L + start)}px 0px` : `0px ${r1(T + start)}px`,
                    } as React.CSSProperties
                  }
                />
                {valueLabels ? (
                  <text
                    className={cn(
                      'aui-chart-lfade aui-chart-anim',
                      inside ? 'aui-chart-inlabel' : 'aui-chart-value',
                    )}
                    data-ink={inside ? inkOn(colors[i]!, gold(i)) : undefined}
                    x={inside || H ? c : c + waists[i]! / 2 + 8}
                    y={inside || !H ? y : y - waists[i]! / 2 - 6}
                    dy={inside || !H ? '0.35em' : undefined}
                    textAnchor={inside || H ? 'middle' : 'start'}
                    style={{ fontSize: labelFontSize, ...after(i) }}
                  >
                    {text}
                  </text>
                ) : null}
                {showNames ? (
                  <g className="aui-chart-lfade aui-chart-anim" style={after(i, 0.3)}>
                    <text
                      className="aui-chart-rowname"
                      x={H ? c : 2}
                      y={H ? nameFontSize : y + (two ? -nameFontSize * 0.2 : nameFontSize * 0.35)}
                      textAnchor={H ? 'middle' : 'start'}
                      style={{ fontSize: nameFontSize }}
                    >
                      {name}
                    </text>
                    {two ? (
                      <text
                        className="aui-chart-rownote"
                        x={H ? c : 2}
                        y={H ? nameFontSize * 2 + 2 : y + nameFontSize * 1.05}
                        textAnchor={H ? 'middle' : 'start'}
                        style={{ fontSize: nameFontSize - 1.5 }}
                      >
                        {i ? `占首步 ${formatPercent(s.overall)}` : '起点'}
                      </text>
                    ) : null}
                  </g>
                ) : null}
                {rates && i > 0 ? (
                  <Rate
                    horizontal={H}
                    from={(H ? L : T) + starts[i - 1]! + size / 2 + 5}
                    to={(H ? L : T) + start + size / 2 - 5}
                    at={H ? T + ph + 9 : L + pw + 10}
                    text={formatPercent(s.rate)}
                    fontSize={rateFontSize}
                    style={after(i, 0.6)}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </svg>
      </div>
      <HoverLayer
        geometry={hover}
        panels={panels}
        tooltip={tooltip}
        label={`${textTitle(title) ?? '漏斗图'}：用方向键逐步查看数据`}
        onActiveChange={onActiveChange}
      />
    </>
  );
}

/** A bracket from one stage to the next with the conversion rate at its middle. */
function Rate({
  horizontal: H,
  from,
  to,
  at,
  text,
  fontSize,
  style,
}: {
  horizontal: boolean;
  from: number;
  to: number;
  at: number;
  text: string;
  fontSize: number;
  style: React.CSSProperties;
}) {
  const q = 6;
  const a = r1(from);
  const b = r1(to);
  const mid = (from + to) / 2;
  const d = H
    ? `M${a} ${at - q}V${at}H${b}V${at - q + 1}M${b - 3} ${at - 2.5}L${b} ${at - q}L${b + 3} ${at - 2.5}`
    : `M${at - q} ${a}H${at}V${b}H${at - q + 1}M${at - 2.5} ${b - 3}L${at - q} ${b}L${at - 2.5} ${b + 3}`;
  return (
    <g className="aui-chart-lfade aui-chart-anim" style={style}>
      <path className="aui-chart-bracket" d={d} />
      <text
        className="aui-chart-rate"
        x={H ? mid : at + 7}
        y={H ? at + fontSize + 4 : mid}
        dy={H ? undefined : '0.35em'}
        textAnchor={H ? 'middle' : 'start'}
        style={{ fontSize }}
      >
        {text}
      </text>
    </g>
  );
}
