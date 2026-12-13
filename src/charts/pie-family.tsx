/*
 * The shared plot behind PieChart, DonutChart and RoseChart. Each slice is an annular
 * sector (d3-shape arc) with a thin gap to its neighbours and rounded corners; the first
 * slice is gold foil with a soft glow, the rest take the muted palette.
 *
 * Every slice sits in its own small SVG layer, so hover can lift one slice outward and dim
 * the others with transforms and opacity on those layers alone (no SVG relayout). On entry
 * each slice sweeps in from its start angle (a conic mask driven by a registered custom
 * property), one after another. Data updates and legend toggles tween the slices' angles
 * (arc tween), so the remaining slices close up over the space a hidden one leaves.
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { makeFormat, useHiddenSeries } from './core/data';
import { formatPercent } from './core/format';
import { ChartContainer, type LegendItem, type PlotContext } from './core/frame';
import {
  arcBounds,
  arcPath,
  deg,
  equalAngles,
  layoutLabels,
  mergeSmall,
  pieAngles,
  polarPoint,
  rad,
  roseRadius,
  spanAt,
  toPolar,
  type ArcSpan,
  type PieItem,
} from './core/polar';
import { PolarHover } from './core/polar-hover';
import { ChartDefs, labelWidth, safeId } from './core/svg';
import { seriesColor } from './core/theme';
import { useTween } from './core/tween';
import type { ChartFrameProps, Datum } from './core/types';

/** What the centre (and `centerContent`) gets for the hovered slice. */
export interface PieActive {
  index: number;
  name: string;
  value: number;
  /** Share of the visible total, 0–1. */
  share: number;
}

export type PieLabelContent = 'percent' | 'value' | 'name' | 'name-percent' | 'name-value';

export interface PieStyleProps {
  /** Field holding each slice's name. Default `name`. */
  nameKey?: string;
  /** Field holding each slice's value. Default `value`. */
  valueKey?: string;
  /** Slice colours in data order. Default: the palette (the first in gold foil). */
  colors?: readonly string[];
  /** Hole size as a share of the radius (0 = pie). */
  innerRadius?: number;
  /** Outer radius as a share of the room available (0.4–1). Default 1. */
  outerRadius?: number;
  /** Where the slices start and end, degrees clockwise from 12 o'clock. Default 0 / 360. */
  startAngle?: number;
  endAngle?: number;
  /** Gap between neighbouring slices, px. */
  gap?: number;
  /** Corner rounding of each slice, px. */
  cornerRadius?: number;
  /** Order of the slices. Default 'none' (data order). */
  sort?: 'none' | 'desc' | 'asc';
  /** Slices below this share of the total (0–1) merge into one 其他 slice. 0 = off. */
  otherThreshold?: number;
  /** Name of the merged slice. Default 其他. */
  otherName?: string;
  /** Labels: outside with leader lines, inside the slice, or none. */
  labels?: 'outside' | 'inside' | 'none';
  /** What a label says. Default 'name-percent'. */
  labelContent?: PieLabelContent;
  /** Label text size, px. Default 11.5. */
  labelFontSize?: number;
  /** Leader line: length out from the slice, then the horizontal reach beyond it, px. */
  labelLine?: number;
  labelReach?: number;
  /** Least distance between two outside labels' centres, px. Default 17. */
  labelGap?: number;
  /** No label on slices below this share (0–1). Default 0. */
  labelMinShare?: number;
  /** Digits after the point in percentages. Default 1. */
  percentDigits?: number;
  /** Name of the value in the tooltip. Default 数值. */
  valueName?: string;
  /** First slice in gold foil, with a soft glow under it. Default true / true. */
  foil?: boolean;
  glow?: boolean;
  /** Glow blur (px) and opacity. Default 5 / 0.4. */
  glowBlur?: number;
  glowOpacity?: number;
  /** How far the hovered slice moves out, px. Default 6. */
  hoverLift?: number;
  /** Opacity of the other slices while one is hovered. Default 0.42. */
  dimOpacity?: number;
  /** Decorative rings: a gold hairline inside the hole, a faint one around the outside. */
  rings?: boolean;
  /** Sweep length, first delay and per-slice stagger, ms. Default 900 / 100 / 70. */
  sweepMs?: number;
  sweepDelay?: number;
  stagger?: number;
}

export interface CenterProps {
  /** Show the centre (donut): the total, or the hovered slice. Default true with a hole. */
  center?: boolean;
  /** Small line above the total. Default 合计. */
  centerLabel?: React.ReactNode;
  /** Size of the centre number, px. Default: from the hole size. */
  centerFontSize?: number;
  /** Custom centre: called for the resting state (null) and for every slice. */
  centerContent?: (active: PieActive | null, total: number) => React.ReactNode;
}

export interface RoseStyleProps {
  /** Petal radius grows with the value ('radius') or its area does ('area'). Default 'area'. */
  roseMode?: 'area' | 'radius';
  /** Dashed guide circles behind the petals. Default 3 (0 = none). */
  roseRings?: number;
}

export type PieFamilyProps = ChartFrameProps &
  PieStyleProps &
  CenterProps &
  RoseStyleProps & {
    /** One row per slice. */
    data: readonly Datum[];
  };

export interface PieMode {
  kind: 'pie' | 'donut' | 'rose';
  label: string;
  defaults: Required<
    Pick<PieStyleProps, 'innerRadius' | 'gap' | 'cornerRadius' | 'labels' | 'otherThreshold'>
  > & {
    labelContent: PieLabelContent;
  };
}

const num = (v: unknown) =>
  typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;

export function PieFamily(props: PieFamilyProps & { mode: PieMode }) {
  const {
    data,
    nameKey = 'name',
    valueKey = 'value',
    colors,
    sort = 'none',
    otherThreshold = props.mode.defaults.otherThreshold,
    otherName = '其他',
    title,
    description,
    card = true,
    height = 260,
    width,
    legend = true,
    loading,
    error,
    onRetry,
    emptyText,
    dataTable = false,
    animate = true,
    playKey,
    className,
    style,
    valueFormat,
    percentDigits = 1,
    mode,
  } = props;
  const format = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);
  const items = React.useMemo(() => {
    let list: PieItem[] = data.map((d, i) => ({
      key: String(d[nameKey] ?? i),
      name: String(d[nameKey] ?? i),
      value: num(d[valueKey]),
      color: colors?.[i] ?? seriesColor(i),
    }));
    if (sort !== 'none')
      list = [...list].sort((a, b) =>
        sort === 'desc' ? (b.value || 0) - (a.value || 0) : (a.value || 0) - (b.value || 0),
      );
    return mergeSmall(list, otherThreshold, otherName).map((it) =>
      it.members ? { ...it, color: 'var(--aui-chart-other)' } : it,
    );
  }, [data, nameKey, valueKey, colors, sort, otherThreshold, otherName]);
  const keys = React.useMemo(() => items.map((it) => it.key), [items]);
  const [hidden, toggle] = useHiddenSeries(keys);
  const total = items.reduce(
    (a, it) => a + (!hidden.has(it.key) && it.value > 0 ? it.value : 0),
    0,
  );
  const legendItems: LegendItem[] | null = legend
    ? items.map((it) => ({
        key: it.key,
        name: it.name,
        color: it.color!,
        shape: 'block',
        hidden: hidden.has(it.key),
      }))
    : null;
  const pct = React.useCallback(
    (v: number) => formatPercent(total > 0 ? v / total : 0, percentDigits),
    [total, percentDigits],
  );
  const table = dataTable
    ? {
        caption: typeof title === 'string' ? title : mode.label,
        columns: ['名称', props.valueName ?? '数值', '占比'],
        rows: items.map((it) => [it.name, format(it.value), pct(it.value)]),
      }
    : null;
  return (
    <ChartContainer
      kind={mode.kind}
      title={title}
      description={description}
      card={card}
      height={height}
      width={width}
      loading={loading}
      error={error}
      onRetry={onRetry}
      empty={!items.some((it) => it.value > 0)}
      emptyText={emptyText}
      legend={legendItems}
      onToggleSeries={toggle}
      table={table}
      animate={animate}
      playKey={playKey}
      className={className}
      style={style}
    >
      {(ctx) => (
        <PiePlot
          {...props}
          ctx={ctx}
          items={items}
          hidden={hidden}
          total={total}
          format={format}
          pct={pct}
        />
      )}
    </ChartContainer>
  );
}

function labelText(content: PieLabelContent, name: string, value: string, percent: string) {
  switch (content) {
    case 'percent':
      return { main: percent };
    case 'value':
      return { main: value };
    case 'name':
      return { main: name };
    case 'name-value':
      return { lead: name, main: value };
    default:
      return { lead: name, main: percent };
  }
}

function PiePlot(
  props: PieFamilyProps & {
    mode: PieMode;
    ctx: PlotContext;
    items: readonly PieItem[];
    hidden: ReadonlySet<string>;
    total: number;
    format: (v: number) => string;
    pct: (v: number) => string;
  },
) {
  const { ctx, items, hidden, total, format, pct, mode } = props;
  const D = mode.defaults;
  const {
    innerRadius = D.innerRadius,
    outerRadius = 1,
    startAngle = 0,
    endAngle = 360,
    gap = D.gap,
    cornerRadius = D.cornerRadius,
    labels = D.labels,
    labelContent = D.labelContent,
    labelFontSize = 11.5,
    labelLine = 14,
    labelReach = 14,
    labelGap = 17,
    labelMinShare = 0,
    valueName = '数值',
    foil = true,
    glow = true,
    glowBlur = 5,
    glowOpacity = 0.4,
    hoverLift = 6,
    dimOpacity = 0.42,
    rings = true,
    sweepMs = 900,
    sweepDelay = 100,
    stagger = 70,
    roseMode = 'area',
    roseRings = 3,
    center = innerRadius > 0 && mode.kind !== 'rose',
    centerLabel = '合计',
    centerFontSize,
    centerContent,
    tooltip = true,
    updateMs = 600,
    ariaLabel,
    title,
    onActiveChange,
  } = props;
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const rose = mode.kind === 'rose';
  const n = items.length;
  const a0 = rad(startAngle);
  const sweep = Math.max(0.01, Math.min(360, endAngle - startAngle)) * (Math.PI / 180);

  // what eases: each slice's angles, and (rose) its radius as a share of the largest
  const target = React.useMemo(() => {
    const w = items.map((it) => (hidden.has(it.key) ? 0 : 1));
    const spans = rose
      ? equalAngles(n, { start: a0, sweep, weights: w })
      : pieAngles(
          items.map((it) => it.value),
          { start: a0, sweep, weights: w },
        );
    const max = Math.max(0, ...items.filter((_, i) => w[i]).map((it) => it.value || 0));
    return {
      a0: spans.map((s) => s.a0),
      a1: spans.map((s) => s.a1),
      t: items.map((it) => (rose ? (max > 0 ? Math.max(0, it.value || 0) / max : 0) : 1)),
    };
  }, [items, hidden, rose, n, a0, sweep]);
  const shown = useTween(target, updateMs, motion);
  // the eased angles; a slice the update just added (the count changed) starts closed
  const spans: ArcSpan[] = items.map((_, i) => {
    const s0 = shown.a0[i];
    const s1 = shown.a1[i];
    const at = target.a0[i] ?? 0;
    return s0 === undefined || s1 === undefined ? { a0: at, a1: at } : { a0: s0, a1: s1 };
  });

  // room: outside labels take the sides, the hover lift a little all round
  const texts = items.map((it) => {
    const t = labelText(labelContent, it.name, format(it.value), pct(it.value));
    return `${t.lead ?? ''} ${t.main}`;
  });
  const outside = labels === 'outside';
  const side = outside ? labelWidth(texts, labelFontSize) + labelLine + labelReach + 8 : 0;
  const pad = hoverLift + 4 + (outside ? labelFontSize * 0.6 : 0);
  const b = arcBounds(a0, a0 + sweep, 1);
  const availW = Math.max(20, width - 2 * Math.max(side, pad));
  const availH = Math.max(20, height - 2 * pad);
  const R0 = Math.max(16, Math.min(availW / (b.right - b.left), availH / (b.bottom - b.top)));
  const R = R0 * Math.max(0.4, Math.min(1, outerRadius));
  const cx = width / 2 - (R * (b.left + b.right)) / 2;
  const cy = height / 2 - (R * (b.top + b.bottom)) / 2;
  const r0 = R * Math.max(0, Math.min(0.95, innerRadius));
  // each slice layer covers only the circle and its glow, not the whole chart (less to paint)
  const box = Math.ceil(2 * (R + glowBlur * 3 + 2));
  const radiusOf = (i: number) =>
    rose ? roseRadius(shown.t[i] ?? 0, 1, r0 + (R - r0) * 0.16, R, roseMode) : R;

  // outside labels, placed from the eased angles (cheap: one pass per side)
  const visible = (i: number) => spans[i]!.a1 - spans[i]!.a0 > 1e-3;
  const labelled = items
    .map((it, i) => ({ it, i }))
    .filter(
      ({ it, i }) =>
        visible(i) &&
        !hidden.has(it.key) &&
        (total > 0 ? Math.max(0, it.value) / total : 0) >= labelMinShare,
    );
  const placed = outside
    ? layoutLabels(
        labelled.map(({ i }) => ({ angle: (spans[i]!.a0 + spans[i]!.a1) / 2, r: radiusOf(i) })),
        {
          cx,
          cy,
          radius: R,
          out: labelLine,
          reach: R + labelLine + labelReach,
          gap: labelGap,
          top: labelFontSize,
          bottom: height - 4,
        },
      )
    : [];

  // geometry for the hover handlers (read at event time)
  const geom = React.useRef({ spans, cx, cy, r0, radiusOf, hoverLift, dimOpacity });
  React.useLayoutEffect(() => {
    geom.current = { spans, cx, cy, r0, radiusOf, hoverLift, dimOpacity };
  });
  const sliceRefs = React.useRef<(SVGSVGElement | null)[]>([]);
  const centerRef = React.useRef<HTMLDivElement>(null);

  const onActive = React.useCallback((i: number) => {
    const g = geom.current;
    sliceRefs.current.forEach((el, j) => {
      if (!el) return;
      if (i < 0 || j === i) el.style.opacity = '';
      else el.style.opacity = String(g.dimOpacity);
      if (j === i) {
        const s = g.spans[j]!;
        const m = (s.a0 + s.a1) / 2;
        el.style.transform = `translate3d(${(Math.sin(m) * g.hoverLift).toFixed(2)}px,${(-Math.cos(m) * g.hoverLift).toFixed(2)}px,0)`;
      } else el.style.transform = '';
    });
    const list = centerRef.current?.children;
    if (list) {
      for (let k = 0; k < list.length; k++)
        list[k]!.classList.toggle('is-on', i < 0 ? k === list.length - 1 : k === i);
    }
  }, []);
  const hit = React.useCallback((x: number, y: number) => {
    const g = geom.current;
    const p = toPolar(x, y, g.cx, g.cy);
    const i = spanAt(p.angle, g.spans);
    if (i < 0) return -1;
    return p.radius >= g.r0 - 2 && p.radius <= g.radiusOf(i) + g.hoverLift + 2 ? i : -1;
  }, []);
  const anchor = React.useCallback((i: number) => {
    const g = geom.current;
    const s = g.spans[i]!;
    return polarPoint(g.cx, g.cy, (g.r0 + g.radiusOf(i)) / 2, (s.a0 + s.a1) / 2);
  }, []);
  const enabled = React.useCallback(
    (i: number) => !hidden.has(items[i]?.key ?? ''),
    [hidden, items],
  );

  const panels = React.useMemo(
    () =>
      items.map((it) => (
        <>
          <span className="aui-chart-tip-title">
            <span className="aui-chart-swatch" style={{ '--c': it.color } as React.CSSProperties} />
            {it.name}
          </span>
          <span className="aui-chart-tip-row">
            <i>{valueName}</i>
            <em>{format(it.value)}</em>
          </span>
          <span className="aui-chart-tip-row">
            <i>占比</i>
            <em>{pct(it.value)}</em>
          </span>
          {it.members ? (
            <span className="aui-chart-tip-members">
              {it.members.slice(0, 6).map((m) => (
                <span key={m.key} className="aui-chart-tip-row">
                  <i>{m.name}</i>
                  <em>{format(m.value)}</em>
                </span>
              ))}
              {it.members.length > 6 ? (
                <span className="aui-chart-tip-row">
                  <i>等 {it.members.length} 项</i>
                </span>
              ) : null}
            </span>
          ) : null}
        </>
      )),
    [items, format, pct, valueName],
  );

  const centerPanels = React.useMemo(() => {
    if (!center) return null;
    const holeFont = centerFontSize ?? Math.max(14, Math.min(28, r0 * 0.36));
    const body = (a: PieActive | null) =>
      centerContent ? (
        centerContent(a, total)
      ) : (
        <>
          <span className="aui-chart-center-label">{a ? a.name : centerLabel}</span>
          <span className="aui-chart-center-value" style={{ fontSize: holeFont }}>
            {format(a ? a.value : total)}
          </span>
          {a ? <span className="aui-chart-center-sub">{formatPercent(a.share, 1)}</span> : null}
        </>
      );
    return [
      ...items.map((it, i) =>
        body({ index: i, name: it.name, value: it.value, share: total > 0 ? it.value / total : 0 }),
      ),
      body(null),
    ];
  }, [center, centerContent, centerFontSize, centerLabel, items, total, format, r0]);

  const summary =
    ariaLabel ??
    `${typeof title === 'string' ? `${title}，` : ''}${mode.label}，共 ${n} 项${total > 0 ? `，合计 ${format(total)}` : ''}：${items
      .filter((it) => !hidden.has(it.key))
      .slice(0, 12)
      .map((it) => `${it.name} ${pct(it.value)}（${format(it.value)}）`)
      .join('、')}。`;

  const fontStyle = { fontSize: labelFontSize };
  const gold = (i: number) => i === 0 && foil;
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
            '--stagger': `${stagger}ms`,
            '--after': `${sweepDelay + sweepMs * 0.6 + stagger * n}ms`,
          } as React.CSSProperties
        }
      >
        <svg className="aui-chart-axes" width={width} height={height} aria-hidden="true">
          <ChartDefs id={id} width={width} height={height} glowBlur={glowBlur} />
          {rings && rose && roseRings > 0
            ? Array.from({ length: roseRings }, (_, k) => (
                <circle
                  key={k}
                  className="aui-chart-gridline is-round"
                  cx={cx}
                  cy={cy}
                  r={r0 + ((R - r0) * (k + 1)) / roseRings}
                  strokeDasharray="2 4"
                />
              ))
            : null}
          {rings && !rose ? (
            <circle className="aui-chart-gridline is-round" cx={cx} cy={cy} r={R + hoverLift} />
          ) : null}
          {rings && r0 > 12 ? (
            <circle
              className="aui-chart-ring-in"
              cx={cx}
              cy={cy}
              r={r0 - 5}
              stroke={`url(#${id}-foil)`}
            />
          ) : null}
        </svg>
        {items.map((it, i) => {
          const s = spans[i]!;
          const r1 = radiusOf(i);
          const d = arcPath(r0, r1, s.a0, s.a1, gap, cornerRadius);
          const t = target;
          return (
            <svg
              key={it.key}
              ref={(el) => {
                sliceRefs.current[i] = el;
              }}
              className="aui-chart-slice aui-chart-sweep aui-chart-anim"
              width={box}
              height={box}
              aria-hidden="true"
              style={
                {
                  left: cx - box / 2,
                  top: cy - box / 2,
                  '--i': i,
                  '--a0': `${deg(t.a0[i] ?? 0).toFixed(2)}deg`,
                  '--span': `${deg((t.a1[i] ?? 0) - (t.a0[i] ?? 0)).toFixed(2)}deg`,
                  '--cx': `${box / 2}px`,
                  '--cy': `${box / 2}px`,
                } as React.CSSProperties
              }
            >
              <g transform={`translate(${box / 2} ${box / 2})`}>
                {gold(i) && glow && d ? (
                  <path
                    d={d}
                    fill={`url(#${id}-foil)`}
                    opacity={glowOpacity}
                    filter={`url(#${id}-glow)`}
                  />
                ) : null}
                {d ? <path d={d} fill={gold(i) ? `url(#${id}-foil)` : it.color} /> : null}
              </g>
            </svg>
          );
        })}
        {labels !== 'none' ? (
          <svg
            className="aui-chart-plabels aui-chart-lfade aui-chart-anim"
            width={width}
            height={height}
            aria-hidden="true"
          >
            {outside
              ? placed.map((p) => {
                  const { it } = labelled[p.index]!;
                  const t = labelText(labelContent, it.name, format(it.value), pct(it.value));
                  return (
                    <g key={it.key}>
                      <polyline
                        className="aui-chart-leader"
                        points={p.points
                          .map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`)
                          .join(' ')}
                        style={{ stroke: it.color }}
                      />
                      <circle
                        className="aui-chart-leader-dot"
                        cx={p.points[0]![0]}
                        cy={p.points[0]![1]}
                        r={1.8}
                        style={{ fill: it.color }}
                      />
                      <text
                        className="aui-chart-plabel"
                        x={p.x}
                        y={p.y}
                        dy="0.34em"
                        textAnchor={p.side === 'right' ? 'start' : 'end'}
                        style={fontStyle}
                      >
                        {t.lead ? <tspan className="is-lead">{t.lead} </tspan> : null}
                        <tspan className="is-main">{t.main}</tspan>
                      </text>
                    </g>
                  );
                })
              : labelled.map(({ it, i }) => {
                  const s = spans[i]!;
                  if (s.a1 - s.a0 < 0.22) return null;
                  const m = (s.a0 + s.a1) / 2;
                  const rr = r0 > 0 ? (r0 + radiusOf(i)) / 2 : radiusOf(i) * 0.64;
                  const [x, y] = polarPoint(cx, cy, rr, m);
                  const t = labelText(labelContent, it.name, format(it.value), pct(it.value));
                  return (
                    <text
                      key={it.key}
                      className={cn('aui-chart-plabel is-in', gold(i) && 'is-gold')}
                      x={x}
                      y={y}
                      dy="0.34em"
                      textAnchor="middle"
                      style={fontStyle}
                    >
                      {t.main}
                    </text>
                  );
                })}
          </svg>
        ) : null}
        {centerPanels ? (
          <div
            ref={centerRef}
            className="aui-chart-center aui-chart-lfade aui-chart-anim"
            aria-hidden="true"
            style={{ left: cx, top: cy, width: Math.max(10, r0 * 1.6) }}
          >
            {centerPanels.map((p, k) => (
              <span
                key={k}
                className={cn('aui-chart-center-panel', k === centerPanels.length - 1 && 'is-on')}
              >
                {p}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <PolarHover
        width={width}
        height={height}
        hit={hit}
        count={n}
        anchor={anchor}
        enabled={enabled}
        panels={panels}
        tooltip={tooltip}
        label={`${typeof title === 'string' ? title : mode.label}：用方向键逐个查看各项`}
        onActive={onActive}
        onActiveChange={onActiveChange}
      />
    </>
  );
}
