/*
 * CalendarHeatmap: one cell per day, coloured by level. The year view runs weeks left to
 * right with 周一 … 周日 down (like GitHub's graph), a hairline between the months; the month
 * view is a wall calendar with the day and its value in each cell. Like the heatmap, cells
 * appear in one diagonal sweep and hover moves a ring by a transform.
 */
import * as React from 'react';
import { calendarLayout, dayKey, monthLabels, toDay, type CalendarLayout } from './core/calendar';
import { makeFormat, toNumber } from './core/data';
import { ChartContainer, type PlotContext } from './core/frame';
import { HitHover } from './core/hit-hover';
import { TooltipBody } from './core/hover';
import { levelOf, levelThresholds, rampColor, rampInk } from './core/ramp';
import { labelWidth } from './core/svg';
import { sameTree, useTween } from './core/tween';
import { frameProps, textTitle, type ChartFrameProps, type Datum } from './core/types';

export interface CalendarHeatmapProps extends ChartFrameProps {
  /** One row per day; days without a row are empty, several rows for one day add up. */
  data: readonly Datum[];
  /** Field holding the date (Date, timestamp or `YYYY-MM-DD`) and the value. Default `date`, `value`. */
  dateKey?: string;
  valueKey?: string;
  /** Name of the value in the tooltip. Default: `valueKey`. */
  valueName?: string;

  /** `year`: weeks across, weekdays down. `month`: a wall calendar of one month. Default `year`. */
  view?: 'year' | 'month';
  /** Which year (and month, 1–12) to show. Default: the range of the data (its last month). */
  year?: number;
  month?: number;
  /** Or any range of days. */
  start?: Date | string;
  end?: Date | string;
  /** First day of the week: 1 Monday, 0 Sunday. Default 1. */
  weekStart?: 0 | 1;

  /** Number of colour levels. Default 5. */
  levels?: number;
  /** Values where level 2, 3 … begin (overrides `levels`). Default: round steps up to the largest value. */
  thresholds?: readonly number[];
  /** Own colours, one per level, low to high. */
  colors?: readonly string[];

  /** Largest cell, px; cells shrink to fit the width. Default 16 (month view: row height 44). */
  cellSize?: number;
  cellGap?: number;
  /** Corner radius. Default 3.5 (month view 6). */
  cellRadius?: number;
  /** Weekday names: every one, every other one, or none. Default: every one where they fit. */
  weekdays?: 'all' | 'alternate' | false;
  /** Month names above the year view. Default true. */
  months?: boolean;
  /** Hairline between months (year view). Default true. */
  monthLines?: boolean;
  axisFontSize?: number;
  /** Values in the month view's cells. Default true. */
  valueLabels?: boolean;

  /** Length of the diagonal sweep and its delay, ms. Default 1200 / 80. */
  sweepMs?: number;
  sweepDelay?: number;
  /** Up to this many days every tooltip is rendered once; above, one is filled per day. Default 62. */
  tooltipPrerenderLimit?: number;
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const HEAD = 18;
const r2 = (v: number) => Math.round(v * 100) / 100;

/** First and last day to show. */
function rangeOf(
  p: Pick<CalendarHeatmapProps, 'view' | 'year' | 'month' | 'start' | 'end'>,
  days: readonly (Date | null)[],
): [Date, Date] | null {
  let lo: Date | null = null;
  let hi: Date | null = null;
  for (const d of days) {
    if (!d) continue;
    if (!lo || d < lo) lo = d;
    if (!hi || d > hi) hi = d;
  }
  if (p.start !== undefined || p.end !== undefined) {
    const a = toDay(p.start) ?? lo;
    const b = toDay(p.end) ?? hi;
    return a && b && a <= b ? [a, b] : null;
  }
  if (p.view === 'month' || p.month !== undefined) {
    const y = p.year ?? hi?.getFullYear();
    const m = p.month !== undefined ? p.month - 1 : hi?.getMonth();
    if (y === undefined || m === undefined) return null;
    return [new Date(y, m, 1), new Date(y, m + 1, 0)];
  }
  if (p.year !== undefined) return [new Date(p.year, 0, 1), new Date(p.year, 11, 31)];
  return lo && hi ? [lo, hi] : null;
}

/** Place of a level on the ramp: level 1 already reads as gold, the top level is its end. */
const levelAt = (k: number, levels: number) =>
  levels <= 1 ? 1 : 0.16 + (Math.max(0, k - 1) / (levels - 1)) * 0.84;

/** Colour of a (possibly fractional, while easing) level. */
function levelColor(k: number, levels: number, colors?: readonly string[]): string {
  if (k <= 0) return 'var(--aui-chart-seq-empty)';
  if (k >= 1)
    return colors?.length
      ? colors[Math.min(colors.length - 1, Math.round(k) - 1)]!
      : rampColor(levelAt(k, levels));
  return `color-mix(in oklab, ${levelColor(1, levels, colors)} ${Math.round(k * 100)}%, var(--aui-chart-seq-empty))`;
}

/**
 * 热力日历. Daily values over a year (weeks across, 周一 to 周日 down) or one month as a wall
 * calendar, in a few fixed colour levels; hover or the arrow keys give the date and value.
 */
export function CalendarHeatmap(props: CalendarHeatmapProps) {
  const {
    data,
    dateKey = 'date',
    valueKey = 'value',
    view = 'year',
    year,
    month,
    start,
    end,
    weekStart = 1,
    title,
    legend = true,
    colors,
    axisFontSize = 10.5,
    cellSize = view === 'month' ? 44 : 16,
  } = props;
  const s = start instanceof Date ? start.getTime() : start;
  const e = end instanceof Date ? end.getTime() : end;
  const model = React.useMemo(() => {
    const dates = data.map((d) => toDay(d[dateKey]));
    const range = rangeOf(
      {
        view,
        year,
        month,
        start: typeof s === 'number' ? new Date(s) : s,
        end: typeof e === 'number' ? new Date(e) : e,
      },
      dates,
    );
    if (!range) return null;
    const sums = new Map<number, number>();
    dates.forEach((d, i) => {
      const v = toNumber(data[i]![valueKey]);
      if (!d || !Number.isFinite(v)) return;
      const k = dayKey(d);
      sums.set(k, (sums.get(k) ?? 0) + v);
    });
    const layout = calendarLayout(range[0], range[1], { view, weekStart });
    return { layout, values: layout.days.map((d) => sums.get(d.key) ?? NaN) };
  }, [data, dateKey, valueKey, view, year, month, s, e, weekStart]);
  const format = React.useMemo(() => makeFormat(props.valueFormat), [props.valueFormat]);
  const given = props.thresholds?.join(',');
  const levelCount = colors?.length ?? props.levels ?? 5;
  const cuts = React.useMemo(() => {
    if (given !== undefined) return given === '' ? [] : given.split(',').map(Number);
    const max = Math.max(0, ...(model?.values.filter(Number.isFinite) ?? []));
    return levelThresholds(max, levelCount);
  }, [given, model, levelCount]);
  const levels = cuts.length + 1;
  const left =
    view === 'year' && props.weekdays !== false ? labelWidth(['周一'], axisFontSize) + 8 : 0;
  const head = view === 'month' ? HEAD + 2 : props.months === false ? 2 : HEAD;
  const cols = model?.layout.cols ?? 1;
  const rows = model?.layout.rows ?? 1;
  const pitch = (w: number) => {
    const gap = props.cellGap ?? (view === 'month' ? 5 : 3);
    return view === 'month'
      ? { x: (w - left) / 7, y: cellSize + gap, gap }
      : (() => {
          const p = Math.min(cellSize + gap, (w - left) / cols);
          return { x: p, y: p, gap: Math.min(gap, p * 0.28) };
        })();
  };
  const rangeText = (k: number) =>
    k === 1
      ? cuts.length
        ? `低于 ${format(cuts[0]!)}`
        : '有数据'
      : k === levels
        ? `${format(cuts[k - 2]!)} 及以上`
        : `${format(cuts[k - 2]!)} – ${format(cuts[k - 1]!)}`;
  const table =
    props.dataTable && model
      ? {
          caption: textTitle(title) ?? '热力日历',
          columns: ['', props.valueName ?? valueKey],
          rows: model.layout.days.map((d, i) => [longDate(d.date), format(model.values[i]!)]),
        }
      : null;
  return (
    <ChartContainer
      {...frameProps(props)}
      kind="calendar"
      height={props.height ?? ((w) => head + rows * pitch(w).y + 2)}
      empty={!model || !model.values.some(Number.isFinite)}
      table={table}
      legendExtra={
        legend ? (
          <span className="aui-chart-legend-extra is-levels">
            <span>少</span>
            <i
              className="aui-chart-levelkey"
              style={{ background: levelColor(0, levels, colors) }}
              title="无"
            />
            {Array.from({ length: levels }, (_, k) => (
              <i
                key={k}
                className="aui-chart-levelkey"
                style={{ background: levelColor(k + 1, levels, colors) }}
                title={rangeText(k + 1)}
              />
            ))}
            <span>多</span>
          </span>
        ) : null
      }
    >
      {(ctx) =>
        model ? (
          <CalendarPlot
            {...props}
            ctx={ctx}
            layout={model.layout}
            values={model.values}
            cuts={cuts}
            format={format}
            pitch={pitch(ctx.width)}
            left={left}
            head={head}
          />
        ) : null
      }
    </ChartContainer>
  );
}

const longDate = (d: Date) =>
  `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${WEEKDAYS[d.getDay()]}`;

const Day = React.memo(function Day({
  x,
  y,
  w,
  h,
  r,
  fill,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  fill: string;
}) {
  return <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />;
});

function CalendarPlot({
  ctx,
  layout,
  values,
  cuts,
  format,
  pitch,
  left,
  head,
  view = 'year',
  weekStart = 1,
  colors,
  cellRadius,
  weekdays,
  months = true,
  monthLines = true,
  axisFontSize = 10.5,
  valueLabels = true,
  valueKey = 'value',
  valueName,
  sweepMs = 1200,
  sweepDelay = 80,
  tooltip = true,
  tooltipPrerenderLimit = 62,
  updateMs = 600,
  ariaLabel,
  title,
  onActiveChange,
}: CalendarHeatmapProps & {
  ctx: PlotContext;
  layout: CalendarLayout;
  values: number[];
  cuts: number[];
  format: (v: number) => string;
  pitch: { x: number; y: number; gap: number };
  left: number;
  head: number;
}) {
  const { width, height, motion } = ctx;
  const { days } = layout;
  const n = days.length;
  const isMonth = view === 'month';
  const levels = cuts.length + 1;
  const target = React.useMemo(() => values.map((v) => levelOf(v, cuts)), [values, cuts]);
  const shown = useTween(target, updateMs, motion);
  const moving = !sameTree(shown, target);
  const cw = r2(pitch.x - pitch.gap);
  const ch = r2(pitch.y - pitch.gap);
  const radius = cellRadius ?? (isMonth ? 6 : Math.min(3.5, cw * 0.28));
  const W = layout.cols * pitch.x;
  const H = layout.rows * pitch.y;

  /** Day at each grid cell. */
  const cells = React.useMemo(() => {
    const at = new Map<number, number>();
    days.forEach((d, i) => at.set(d.row * 1000 + d.col, i));
    return at;
  }, [days]);
  const hoverRef = React.useRef<HTMLSpanElement>(null);
  const ringRef = React.useRef<HTMLSpanElement>(null);
  const now = React.useRef({ pitch, left, head, days, cells });
  React.useLayoutEffect(() => {
    now.current = { pitch, left, head, days, cells };
  });
  const hit = React.useCallback((x: number, y: number) => {
    const g = now.current;
    const c = Math.floor((x - g.left) / g.pitch.x);
    const r = Math.floor((y - g.head) / g.pitch.y);
    return c < 0 || r < 0 ? -1 : (g.cells.get(r * 1000 + c) ?? -1);
  }, []);
  const anchor = React.useCallback((i: number): [number, number] => {
    const g = now.current;
    const d = g.days[i]!;
    return [g.left + (d.col + 0.5) * g.pitch.x, g.head + (d.row + 0.5) * g.pitch.y];
  }, []);
  const onStep = React.useCallback(
    (i: number, key: string) => {
      const last = now.current.days.length - 1;
      const across = isMonth ? 1 : 7;
      const down = isMonth ? 7 : 1;
      const by = { ArrowRight: across, ArrowLeft: -across, ArrowDown: down, ArrowUp: -down }[key];
      if (by === undefined) return undefined;
      if (i < 0) return by > 0 ? 0 : last;
      const next = i + by;
      return next < 0 || next > last ? i : next;
    },
    [isMonth],
  );
  const onActive = React.useCallback((i: number) => {
    const el = hoverRef.current;
    if (i < 0) {
      el?.classList.remove('is-active');
      return;
    }
    const g = now.current;
    const d = g.days[i]!;
    if (ringRef.current)
      ringRef.current.style.transform = `translate3d(${r2(d.col * g.pitch.x)}px,${r2(d.row * g.pitch.y)}px,0)`;
    el?.classList.add('is-active');
  }, []);

  const name = valueName ?? valueKey;
  const panelFor = React.useCallback(
    (i: number) => {
      const v = values[i]!;
      return (
        <TooltipBody
          title={longDate(days[i]!.date)}
          rows={[
            {
              key: 'v',
              name,
              color: levelColor(target[i]!, levels, colors),
              shape: 'block',
              value: Number.isFinite(v) ? format(v) : '无数据',
            },
          ]}
        />
      );
    },
    [values, days, name, target, levels, colors, format],
  );
  const panels = React.useMemo(
    () => (n <= tooltipPrerenderLimit ? Array.from({ length: n }, (_, i) => panelFor(i)) : null),
    [n, tooltipPrerenderLimit, panelFor],
  );

  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    let hi = -1;
    let sum = 0;
    let count = 0;
    values.forEach((v, i) => {
      if (!Number.isFinite(v)) return;
      sum += v;
      count++;
      if (hi < 0 || v > values[hi]!) hi = i;
    });
    return (
      `${textTitle(title) ? `${textTitle(title)}，` : ''}热力日历，${longDate(days[0]!.date)} 至 ${longDate(days[n - 1]!.date)}，` +
      `${count} 天有数据，日均 ${format(Math.round((sum / Math.max(1, count)) * 100) / 100)}，最高 ${format(values[hi] ?? NaN)}（${hi >= 0 ? longDate(days[hi]!.date) : '—'}）。`
    );
  }, [ariaLabel, title, values, days, n, format]);

  // a year of squares, kept as they are when only the entrance is replayed
  const { x: px, y: py } = pitch;
  const squares = React.useMemo(
    () =>
      days.map((d, i) => {
        const k = shown[i] ?? 0;
        return (
          <Day
            key={d.key}
            x={r2(d.col * px)}
            y={r2(d.row * py)}
            w={cw}
            h={ch}
            r={radius}
            fill={levelColor(moving ? Math.round(k * 5) / 5 : k, levels, colors)}
          />
        );
      }),
    [days, shown, moving, px, py, cw, ch, radius, levels, colors],
  );

  const names = Array.from({ length: 7 }, (_, i) => WEEKDAYS[(i + weekStart) % 7]!);
  const alternate =
    weekdays === 'alternate' || (weekdays === undefined && pitch.y < axisFontSize + 2.5);
  const multiYear = days[0]!.date.getFullYear() !== days[n - 1]!.date.getFullYear();
  const fs = { fontSize: axisFontSize };
  const g2 = pitch.gap / 2;
  const borders =
    !isMonth && monthLines && pitch.x >= 7
      ? layout.months
          .slice(1)
          .map((m) => {
            const x = r2(m.col * pitch.x - g2);
            const y = r2(m.row * pitch.y - g2);
            return `M${x} ${r2(H - g2)}V${y}${m.row > 0 ? `H${r2(x + pitch.x)}V${r2(-g2)}` : ''}`;
          })
          .join('')
      : '';

  return (
    <>
      <div className="aui-chart-surface" role="img" aria-label={summary}>
        <svg className="aui-chart-axes" width={width} height={height} aria-hidden="true">
          <g className="aui-chart-ax">
            {isMonth
              ? names.map((s, i) => (
                  <text
                    key={s}
                    x={left + i * pitch.x + cw / 2}
                    y={axisFontSize + 1}
                    textAnchor="middle"
                    style={fs}
                  >
                    {s}
                  </text>
                ))
              : weekdays === false
                ? null
                : names.map((s, i) =>
                    alternate && i % 2 ? null : (
                      <text
                        key={s}
                        x={left - 6}
                        y={head + i * pitch.y + ch / 2}
                        dy="0.35em"
                        textAnchor="end"
                        style={fs}
                      >
                        {s}
                      </text>
                    ),
                  )}
            {!isMonth && months
              ? monthLabels(layout.months).map((m) => (
                  <text
                    key={`${m.year}-${m.month}`}
                    x={left + (m.col + (m.row > 0 && m !== layout.months[0] ? 1 : 0)) * pitch.x}
                    y={axisFontSize}
                    style={fs}
                  >
                    {multiYear && m.month === 0 ? `${m.year}年` : `${m.month + 1}月`}
                  </text>
                ))
              : null}
          </g>
        </svg>
        <div
          className="aui-chart-diag aui-chart-anim"
          style={
            {
              left,
              top: head,
              width: W,
              height: H,
              '--dur': `${sweepMs}ms`,
              '--delay': `${sweepDelay}ms`,
            } as React.CSSProperties
          }
        >
          <svg width={W} height={H}>
            {squares}
            {borders ? <path className="aui-chart-monthline" d={borders} /> : null}
            {isMonth
              ? days.map((d, i) => {
                  const k = target[i]!;
                  const ink =
                    k > 0 && !colors ? rampInk(levelAt(k, levels)) : 'var(--aui-chart-sub)';
                  const s = valueLabels && Number.isFinite(values[i]!) ? format(values[i]!) : '';
                  const fits = s && ch >= 34 && labelWidth([s], axisFontSize + 1) <= cw - 10;
                  return (
                    <g key={d.key} className="aui-chart-daytext" fill={ink}>
                      <text
                        x={r2(d.col * pitch.x + 6)}
                        y={r2(d.row * pitch.y + axisFontSize + 4)}
                        style={fs}
                      >
                        {d.date.getDate()}
                      </text>
                      {fits ? (
                        <text
                          className="is-value"
                          x={r2(d.col * pitch.x + cw - 6)}
                          y={r2(d.row * pitch.y + ch - 7)}
                          textAnchor="end"
                          style={{ fontSize: axisFontSize + 1 }}
                        >
                          {s}
                        </text>
                      ) : null}
                    </g>
                  );
                })
              : null}
          </svg>
        </div>
      </div>
      <span
        ref={hoverRef}
        className="aui-chart-hover"
        aria-hidden="true"
        style={{ left, top: head, width: W, height: H }}
      >
        <span
          ref={ringRef}
          className="aui-chart-cellring"
          style={{ width: cw, height: ch, borderRadius: radius }}
        />
      </span>
      <HitHover
        width={width}
        height={height}
        hit={hit}
        count={n}
        anchor={anchor}
        panels={panels}
        renderPanel={panelFor}
        onStep={onStep}
        onActive={onActive}
        onActiveChange={onActiveChange}
        tooltip={tooltip}
        label={`${textTitle(title) ?? '热力日历'}：用方向键逐日查看数据`}
      />
    </>
  );
}
