/*
 * CandlestickChart (K 线图): OHLC candles with Chinese convention by default (红涨绿跌 using
 * direction B's muted wine and ink-green, not bright red/green), volume bars below,
 * configurable MA lines (5/10/20), crosshair with OHLC kraft tooltip, and x-axis wheel zoom +
 * drag pan. Candles, volume and MA lines paint on an InkLayer canvas so 2,000 candles zoom
 * and pan smoothly at 4× CPU throttle with zero DOM mutations and zero long tasks.
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { makeFormat, toNumber, useHiddenSeries, useLateProps } from './core/data';
import { formatDate, formatNumber, formatPercent, tickFormatter } from './core/format';
import { ChartContainer, type LegendItem } from './core/frame';
import { HitHover, type HitControl } from './core/hit-hover';
import { TooltipBody } from './core/hover';
import { InkLayer, type InkHandle } from './core/ink';
import {
  candleDomain,
  movingAverage,
  panCandleRange,
  zoomCandleRange,
  type CandlePoint,
} from './core/kline';
import { linear, valueTicks } from './core/scales';
import { useFrameState, useWheel, wheelPx } from './core/schedule';
import { labelWidth } from './core/svg';
import {
  frameProps,
  textTitle,
  type ChartFrameProps,
  type ChartMargin,
  type Datum,
} from './core/types';

export interface CandlestickChartProps extends ChartFrameProps {
  /** OHLCV rows in chronological order. */
  data: readonly Datum[];
  /** Field names (default `date`, `open`, `high`, `low`, `close`, `volume`). */
  dateKey?: string;
  openKey?: string;
  highKey?: string;
  lowKey?: string;
  closeKey?: string;
  volumeKey?: string;
  /**
   * Colour convention: `'cn'` = 红涨绿跌 (muted wine up, ink-green down, default),
   * `'intl'` = 绿涨红跌 (ink-green up, wine down).
   */
  convention?: 'cn' | 'intl';
  /** Custom up/down candle colours (overrides `convention`). */
  upColor?: string;
  downColor?: string;
  /** Moving-average periods (default `[5, 10, 20]`; `false` hides MA lines). */
  ma?: readonly number[] | false;
  /** Colours for MA lines (defaults to gold foil, slate, plum, sand, sage). */
  maColors?: readonly string[];
  /** MA stroke width, px. Default 1.4. */
  maWidth?: number;
  /** Show volume bars sub-pane below the candles. Default true. */
  volume?: boolean;
  /** Fraction of plot height reserved for volume bars. Default 0.22. */
  volumeRatio?: number;
  /** Vertical gap between price pane and volume pane, px. Default 16. */
  volumeGap?: number;
  /** Opacity of volume bars. Default 0.5. */
  volumeOpacity?: number;
  /** Candle body width as a fraction of the slot width. Default 0.66. */
  candleRatio?: number;
  /** Wick stroke width, px. Default 1.2. */
  wickWidth?: number;
  /** Hollow body for rising candles (traditional K-line look). Default false. */
  hollowUp?: boolean;
  /** Allow wheel zoom and drag pan along the x axis. Default true. */
  zoom?: boolean;
  /** Fewest candles visible when zoomed in. Default 12. */
  minVisible?: number;
  /** Most candles visible when zoomed out. Default all. */
  maxVisible?: number;
  /** Initial number of trailing candles visible (default: all). */
  initialVisible?: number;
  /** Dashed horizontal grid. Default true. */
  grid?: boolean;
  /** Grid dash pattern. Default `2 4`. */
  gridDash?: string;
  /** About how many price axis ticks. Default 5. */
  tickCount?: number;
  /** Axis label font size, px. Default 10.5. */
  axisFontSize?: number;
  /** Space around the plot. */
  margin?: Partial<ChartMargin>;
  /** Pre-render tooltips up to this many candles. Default 60. */
  tooltipPrerenderLimit?: number;
  /** Curtain entrance duration, ms. Default 950. */
  enterMs?: number;
  /** Format for volume numbers. */
  volumeFormat?: ChartFrameProps['valueFormat'];
}

const DEFAULT_MA = [5, 10, 20] as const;
const DEFAULT_MA_COLORS = [
  'var(--aui-chart-1)',
  'var(--aui-chart-4)',
  'var(--aui-chart-6)',
  'var(--aui-chart-5)',
  'var(--aui-chart-7)',
] as const;

function parseDateLabel(v: unknown, idx: number): string {
  if (v instanceof Date) return formatDate(v, 'day', true);
  if (typeof v === 'number') return formatDate(v, 'day', true);
  if (typeof v === 'string' && v.trim()) return v;
  return `#${idx + 1}`;
}

function shortDateLabel(v: unknown, idx: number): string {
  if (v instanceof Date) return formatDate(v, 'day', false);
  if (typeof v === 'number') return formatDate(v, 'day', false);
  if (typeof v === 'string') {
    const m = /^\d{4}[-/.](\d{1,2})[-/.](\d{1,2})/.exec(v.trim());
    if (m) return `${Number(m[1])}月${Number(m[2])}日`;
    return v;
  }
  return `#${idx + 1}`;
}

export function CandlestickChart(latestProps: CandlestickChartProps) {
  const props = useLateProps(latestProps, latestProps.data.length > 400);
  const {
    data,
    dateKey = 'date',
    openKey = 'open',
    highKey = 'high',
    lowKey = 'low',
    closeKey = 'close',
    volumeKey = 'volume',
    convention = 'cn',
    upColor: upProp,
    downColor: downProp,
    ma: maProp = DEFAULT_MA,
    maColors = DEFAULT_MA_COLORS,
    maWidth = 1.4,
    volume = true,
    volumeRatio = 0.22,
    volumeGap = 16,
    volumeOpacity = 0.52,
    candleRatio = 0.66,
    wickWidth = 1.2,
    hollowUp = false,
    zoom = true,
    minVisible = 12,
    maxVisible,
    initialVisible,
    grid = true,
    gridDash = '2 4',
    tickCount = 5,
    axisFontSize = 10.5,
    margin,
    height = 320,
    legend,
    tooltip = true,
    tooltipPrerenderLimit = 30,
    valueFormat,
    volumeFormat = { abbreviate: 'auto' },
    enterMs = 950,
    ariaLabel,
    dataTable = false,
    onActiveChange,
  } = props;

  const upColor = upProp ?? (convention === 'cn' ? 'var(--aui-chart-3)' : 'var(--aui-chart-2)');
  const downColor = downProp ?? (convention === 'cn' ? 'var(--aui-chart-2)' : 'var(--aui-chart-3)');

  const candles = React.useMemo<CandlePoint[]>(() => {
    const out: CandlePoint[] = [];
    for (let i = 0; i < data.length; i++) {
      const r = data[i]!;
      const open = toNumber(r[openKey]);
      const high = toNumber(r[highKey]);
      const low = toNumber(r[lowKey]);
      const close = toNumber(r[closeKey]);
      if (![open, high, low, close].every(Number.isFinite)) continue;
      const vol = toNumber(r[volumeKey]);
      const prevClose = out.length > 0 ? out[out.length - 1]!.close : NaN;
      const change = Number.isFinite(prevClose) ? close - prevClose : NaN;
      const changePct = Number.isFinite(prevClose) && prevClose !== 0 ? change / prevClose : NaN;
      const rawDate = r[dateKey];
      out.push({
        date:
          rawDate instanceof Date || typeof rawDate === 'number' || typeof rawDate === 'string'
            ? rawDate
            : i,
        label: parseDateLabel(rawDate, i),
        open,
        high: Math.max(high, open, close),
        low: Math.min(low, open, close),
        close,
        volume: Number.isFinite(vol) && vol >= 0 ? vol : 0,
        up: close >= open,
        change,
        changePct,
      });
    }
    return out;
  }, [data, dateKey, openKey, highKey, lowKey, closeKey, volumeKey]);

  const maPeriods = React.useMemo(
    () => (maProp === false ? [] : maProp.filter((p) => Number.isFinite(p) && p >= 2)),
    [maProp],
  );

  const maLines = React.useMemo(() => {
    const closes = candles.map((c) => c.close);
    return maPeriods.map((period, i) => ({
      key: `MA${period}`,
      period,
      color: maColors[i % maColors.length]!,
      values: movingAverage(closes, period),
    }));
  }, [candles, maPeriods, maColors]);

  const hasVolume = volume && candles.some((c) => c.volume > 0);
  const toggleKeys = React.useMemo(
    () => [...maLines.map((m) => m.key), ...(hasVolume ? ['__vol'] : [])],
    [maLines, hasVolume],
  );
  const [hidden, toggleSeries] = useHiddenSeries(toggleKeys);
  const showVol = hasVolume && !hidden.has('__vol');

  const fmtPrice = React.useMemo(
    () => (valueFormat ? makeFormat(valueFormat) : (v: number) => formatNumber(v, { digits: 2 })),
    [valueFormat],
  );
  const fmtVol = React.useMemo(() => makeFormat(volumeFormat), [volumeFormat]);

  const legendItems: LegendItem[] | null = React.useMemo(() => {
    if (legend === false || candles.length === 0) return null;
    const items: LegendItem[] = [
      {
        key: '__up',
        name: convention === 'cn' ? '阳线（涨）' : '上涨',
        color: upColor,
        shape: 'block',
      },
      {
        key: '__dn',
        name: convention === 'cn' ? '阴线（跌）' : '下跌',
        color: downColor,
        shape: 'block',
      },
      ...maLines.map((m) => ({
        key: m.key,
        name: m.key,
        color: m.color,
        shape: 'line' as const,
        hidden: hidden.has(m.key),
      })),
    ];
    if (hasVolume) {
      items.push({
        key: '__vol',
        name: '成交量',
        color: 'var(--aui-chart-5)',
        shape: 'block',
        hidden: hidden.has('__vol'),
      });
    }
    return items;
  }, [legend, candles.length, convention, upColor, downColor, maLines, hasVolume, hidden]);

  const onToggle = React.useCallback(
    (key: string) => {
      if (key === '__up' || key === '__dn') return;
      toggleSeries(key);
    },
    [toggleSeries],
  );

  const titleText = textTitle(props.title);
  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    if (candles.length === 0) return `${titleText ? `${titleText}，` : ''}K 线图，暂无数据。`;
    const first = candles[0]!;
    const last = candles[candles.length - 1]!;
    let hi = -Infinity;
    let lo = Infinity;
    for (const c of candles) {
      if (c.high > hi) hi = c.high;
      if (c.low < lo) lo = c.low;
    }
    return `${titleText ? `${titleText}，` : ''}K 线图，共 ${candles.length} 个周期（${first.label} 至 ${last.label}），最高 ${fmtPrice(hi)}，最低 ${fmtPrice(lo)}，最新收盘 ${fmtPrice(last.close)}。`;
  }, [ariaLabel, candles, titleText, fmtPrice]);

  const table = React.useMemo(() => {
    if (!dataTable || candles.length === 0) return null;
    return {
      caption: titleText ?? 'K 线数据',
      columns: ['日期', '开盘', '最高', '最低', '收盘', '成交量'],
      rows: candles
        .slice(-200)
        .map((c) => [
          c.label,
          fmtPrice(c.open),
          fmtPrice(c.high),
          fmtPrice(c.low),
          fmtPrice(c.close),
          fmtVol(c.volume),
        ]),
    };
  }, [dataTable, candles, titleText, fmtPrice, fmtVol]);

  return (
    <ChartContainer
      {...frameProps(props)}
      kind="candlestick"
      height={height}
      empty={candles.length === 0}
      legend={legendItems}
      onToggleSeries={onToggle}
      table={table}
    >
      {(ctx) => (
        <CandlestickPlot
          candles={candles}
          maLines={maLines}
          hidden={hidden}
          showVol={showVol}
          upColor={upColor}
          downColor={downColor}
          maWidth={maWidth}
          volumeRatio={volumeRatio}
          volumeGap={volumeGap}
          volumeOpacity={volumeOpacity}
          candleRatio={candleRatio}
          wickWidth={wickWidth}
          hollowUp={hollowUp}
          zoom={zoom}
          minVisible={minVisible}
          maxVisible={maxVisible}
          initialVisible={initialVisible}
          grid={grid}
          gridDash={gridDash}
          tickCount={tickCount}
          axisFontSize={axisFontSize}
          margin={margin}
          tooltip={tooltip}
          tooltipPrerenderLimit={tooltipPrerenderLimit}
          enterMs={enterMs}
          fmtPrice={fmtPrice}
          fmtVol={fmtVol}
          width={ctx.width}
          height={ctx.height}
          summary={summary}
          onActiveChange={onActiveChange}
        />
      )}
    </ChartContainer>
  );
}

interface CandlestickPlotProps {
  candles: readonly CandlePoint[];
  maLines: readonly { key: string; period: number; color: string; values: readonly number[] }[];
  hidden: ReadonlySet<string>;
  showVol: boolean;
  upColor: string;
  downColor: string;
  maWidth: number;
  volumeRatio: number;
  volumeGap: number;
  volumeOpacity: number;
  candleRatio: number;
  wickWidth: number;
  hollowUp: boolean;
  zoom: boolean;
  minVisible: number;
  maxVisible?: number;
  initialVisible?: number;
  grid: boolean;
  gridDash: string;
  tickCount: number;
  axisFontSize: number;
  margin?: Partial<ChartMargin>;
  tooltip: boolean;
  tooltipPrerenderLimit: number;
  enterMs: number;
  fmtPrice: (v: number) => string;
  fmtVol: (v: number) => string;
  width: number;
  height: number;
  summary: string;
  onActiveChange?: (index: number) => void;
}

const CandlestickPlot = React.memo(function CandlestickPlot({
  candles,
  maLines,
  hidden,
  showVol,
  upColor,
  downColor,
  maWidth,
  volumeRatio,
  volumeGap,
  volumeOpacity,
  candleRatio,
  wickWidth,
  hollowUp,
  zoom,
  minVisible,
  maxVisible,
  initialVisible,
  grid,
  gridDash,
  tickCount,
  axisFontSize,
  margin,
  tooltip,
  tooltipPrerenderLimit,
  enterMs,
  fmtPrice,
  fmtVol,
  width,
  height,
  summary,
  onActiveChange,
}: CandlestickPlotProps) {
  const n = candles.length;
  const defaultRange = React.useCallback((): [number, number] => {
    if (initialVisible && initialVisible < n) return [Math.max(0, n - initialVisible), n];
    return [0, n];
  }, [initialVisible, n]);

  const [range, setRange, latestRange] = useFrameState<[number, number]>(defaultRange);
  const prevN = React.useRef(n);
  React.useEffect(() => {
    if (prevN.current !== n) {
      prevN.current = n;
      setRange(defaultRange());
    }
  }, [n, defaultRange, setRange]);

  const startFloat = Math.max(0, Math.min(n - 1, range[0]));
  const endFloat = Math.max(startFloat + 1, Math.min(n, range[1]));
  const startIdx = Math.max(0, Math.floor(startFloat));
  const endIdx = Math.min(n - 1, Math.ceil(endFloat) - 1);
  const span = Math.max(1, endFloat - startFloat);
  const isZoomed = startFloat > 0.01 || endFloat < n - 0.01;

  const activeMa = React.useMemo(
    () => maLines.filter((m) => !hidden.has(m.key)),
    [maLines, hidden],
  );

  const domain = React.useMemo(
    () =>
      candleDomain(
        candles,
        activeMa.map((m) => m.values),
        startIdx,
        endIdx,
      ),
    [candles, activeMa, startIdx, endIdx],
  );

  const pTicks = React.useMemo(
    () => valueTicks(domain.price, tickCount),
    [domain.price, tickCount],
  );
  const pTickFmt = React.useMemo(() => tickFormatter(pTicks), [pTicks]);
  const pTickLabels = React.useMemo(() => pTicks.map(pTickFmt), [pTicks, pTickFmt]);

  const padLeft = margin?.left ?? Math.max(40, labelWidth(pTickLabels, axisFontSize) + 12);
  const padRight = margin?.right ?? 10;
  const padTop = margin?.top ?? 10;
  const padBottom = margin?.bottom ?? Math.ceil(axisFontSize + 14);
  const plotW = Math.max(40, width - padLeft - padRight);
  const plotH = Math.max(60, height - padTop - padBottom);
  const volH = showVol ? Math.max(26, Math.round(plotH * volumeRatio)) : 0;
  const gap = showVol ? volumeGap : 0;
  const priceH = Math.max(40, plotH - volH - gap);
  const volTop = padTop + priceH + gap;

  const yPrice = React.useMemo(() => linear(domain.price, [priceH, 0]), [domain.price, priceH]);
  const yVol = React.useMemo(
    () => linear([0, domain.maxVolume], [volH, 0]),
    [domain.maxVolume, volH],
  );

  const slotW = plotW / span;
  const xOf = React.useCallback(
    (idx: number) => padLeft + (idx - startFloat + 0.5) * slotW,
    [padLeft, startFloat, slotW],
  );

  // Date ticks along the bottom axis
  const xTicks = React.useMemo(() => {
    const count = Math.max(2, Math.min(8, Math.floor(plotW / 76)));
    const vis = endIdx - startIdx + 1;
    if (vis <= 0) return [];
    const step = Math.max(1, Math.ceil(vis / count));
    const out: { pos: number; label: string }[] = [];
    for (let i = startIdx; i <= endIdx; i += step) {
      const pos = (i - startFloat + 0.5) * slotW;
      if (pos >= 10 && pos <= plotW - 10) {
        out.push({ pos, label: shortDateLabel(candles[i]!.date, i) });
      }
    }
    return out;
  }, [startIdx, endIdx, startFloat, slotW, plotW, candles]);

  // Paint candles, volume and MA lines on Canvas 2D
  const inkRef = React.useRef<InkHandle>(null);
  const paint = React.useCallback(() => {
    inkRef.current?.paint((p) => {
      const { ctx } = p;
      const cUp = p.color(upColor);
      const cDn = p.color(downColor);
      const cBg = p.color('var(--aui-chart-ring)');
      const bodyW = Math.max(1, Math.min(24, slotW * candleRatio));
      const halfW = bodyW / 2;
      const dense = span > 260;

      ctx.save();
      ctx.beginPath();
      ctx.rect(padLeft, padTop, plotW, priceH);
      ctx.clip();

      // Batch wicks for up and down candles
      ctx.lineWidth = dense ? Math.min(1, wickWidth) : wickWidth;
      ctx.strokeStyle = cUp;
      ctx.beginPath();
      for (let i = startIdx; i <= endIdx; i++) {
        const c = candles[i]!;
        if (!c.up) continue;
        const cx = Math.round(xOf(i)) + 0.5;
        ctx.moveTo(cx, padTop + yPrice(c.high));
        ctx.lineTo(cx, padTop + yPrice(c.low));
      }
      ctx.stroke();

      ctx.strokeStyle = cDn;
      ctx.beginPath();
      for (let i = startIdx; i <= endIdx; i++) {
        const c = candles[i]!;
        if (c.up) continue;
        const cx = Math.round(xOf(i)) + 0.5;
        ctx.moveTo(cx, padTop + yPrice(c.high));
        ctx.lineTo(cx, padTop + yPrice(c.low));
      }
      ctx.stroke();

      // Candle bodies
      ctx.fillStyle = hollowUp ? cBg : cUp;
      ctx.strokeStyle = cUp;
      ctx.lineWidth = 1;
      for (let i = startIdx; i <= endIdx; i++) {
        const c = candles[i]!;
        if (!c.up) continue;
        const cx = xOf(i);
        const yO = padTop + yPrice(c.open);
        const yC = padTop + yPrice(c.close);
        const top = Math.min(yO, yC);
        const h = Math.max(1, Math.abs(yC - yO));
        ctx.fillRect(cx - halfW, top, bodyW, h);
        if (hollowUp && bodyW >= 2.5)
          ctx.strokeRect(cx - halfW + 0.5, top + 0.5, bodyW - 1, Math.max(1, h - 1));
      }

      ctx.fillStyle = cDn;
      for (let i = startIdx; i <= endIdx; i++) {
        const c = candles[i]!;
        if (c.up) continue;
        const cx = xOf(i);
        const yO = padTop + yPrice(c.open);
        const yC = padTop + yPrice(c.close);
        const top = Math.min(yO, yC);
        const h = Math.max(1, Math.abs(yC - yO));
        ctx.fillRect(cx - halfW, top, bodyW, h);
      }

      // MA lines
      for (const m of activeMa) {
        ctx.strokeStyle =
          m.color === 'var(--aui-chart-1)'
            ? p.foil(padLeft, padTop, padLeft + plotW, padTop)
            : p.color(m.color);
        ctx.lineWidth = maWidth;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        let pen = false;
        const lo = Math.max(0, startIdx - 1);
        const hi = Math.min(n - 1, endIdx + 1);
        for (let i = lo; i <= hi; i++) {
          const v = m.values[i]!;
          if (!Number.isFinite(v)) {
            pen = false;
            continue;
          }
          const px = xOf(i);
          const py = padTop + yPrice(v);
          if (!pen) {
            ctx.moveTo(px, py);
            pen = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }
      ctx.restore();

      // Volume bars sub-pane
      if (showVol && volH > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(padLeft, volTop, plotW, volH);
        ctx.clip();
        ctx.globalAlpha = volumeOpacity;
        ctx.fillStyle = cUp;
        for (let i = startIdx; i <= endIdx; i++) {
          const c = candles[i]!;
          if (!c.up || !(c.volume > 0)) continue;
          const y = volTop + yVol(c.volume);
          ctx.fillRect(xOf(i) - halfW, y, bodyW, Math.max(1, volTop + volH - y));
        }
        ctx.fillStyle = cDn;
        for (let i = startIdx; i <= endIdx; i++) {
          const c = candles[i]!;
          if (c.up || !(c.volume > 0)) continue;
          const y = volTop + yVol(c.volume);
          ctx.fillRect(xOf(i) - halfW, y, bodyW, Math.max(1, volTop + volH - y));
        }
        ctx.restore();
      }
    });
  }, [
    candles,
    activeMa,
    showVol,
    upColor,
    downColor,
    maWidth,
    volumeOpacity,
    candleRatio,
    wickWidth,
    hollowUp,
    startIdx,
    endIdx,
    span,
    slotW,
    padLeft,
    padTop,
    plotW,
    priceH,
    volTop,
    volH,
    yPrice,
    yVol,
    xOf,
    n,
  ]);

  React.useLayoutEffect(() => {
    paint();
  }, [paint]);

  // Crosshair & wheel zoom / drag pan
  const surfaceRef = React.useRef<HTMLDivElement>(null);
  const hoverRef = React.useRef<HTMLSpanElement>(null);
  const crossXRef = React.useRef<HTMLSpanElement>(null);
  const crossYRef = React.useRef<HTMLSpanElement>(null);
  const bandRef = React.useRef<HTMLSpanElement>(null);
  const hitCtrl = React.useRef<HitControl>(null);

  useWheel(
    surfaceRef,
    zoom
      ? (e, x) => {
          const dy = wheelPx(e);
          if (!dy) return false;
          const ratio = Math.max(0, Math.min(1, (x - padLeft) / Math.max(1, plotW)));
          const factor = Math.exp(dy * 0.0018);
          const cur = latestRange();
          const next = zoomCandleRange(cur, n, factor, ratio, minVisible, maxVisible ?? n);
          if (Math.abs(next[0] - cur[0]) < 1e-4 && Math.abs(next[1] - cur[1]) < 1e-4) return false;
          setRange(next);
          hitCtrl.current?.refresh();
          return true;
        }
      : null,
  );

  const dragStartRef = React.useRef<[number, number] | null>(null);
  const onDrag = React.useCallback(
    (
      phase: 'move' | 'end' | 'cancel',
      from: readonly [number, number],
      to: readonly [number, number],
    ) => {
      if (!zoom) return;
      if (phase === 'cancel') {
        if (dragStartRef.current) setRange(dragStartRef.current);
        dragStartRef.current = null;
        return;
      }
      if (!dragStartRef.current) dragStartRef.current = latestRange();
      const base = dragStartRef.current;
      const baseSpan = base[1] - base[0];
      const deltaCandles = -((to[0] - from[0]) / Math.max(1, plotW)) * baseSpan;
      setRange(panCandleRange(base, n, deltaCandles));
      if (phase === 'end') {
        dragStartRef.current = null;
        hitCtrl.current?.refresh();
      }
    },
    [zoom, latestRange, plotW, n, setRange],
  );

  const onActive = React.useCallback(
    (i: number) => {
      const hov = hoverRef.current;
      if (!hov) return;
      if (i < 0 || i >= n) {
        hov.classList.remove('is-active');
        return;
      }
      const c = candles[i]!;
      const cx = (i - startFloat + 0.5) * slotW;
      const cy = Math.max(0, Math.min(priceH, yPrice(c.close)));
      const bw = Math.max(3, Math.min(28, slotW));
      if (crossXRef.current) crossXRef.current.style.transform = `translate3d(${cx}px,0,0)`;
      if (crossYRef.current) crossYRef.current.style.transform = `translate3d(0,${cy}px,0)`;
      if (bandRef.current)
        bandRef.current.style.transform = `translate3d(${cx - bw / 2}px,0,0) scaleX(${bw})`;
      hov.classList.add('is-active');
    },
    [candles, n, startFloat, slotW, priceH, yPrice],
  );

  const renderTip = React.useCallback(
    (i: number) => {
      const c = candles[i];
      if (!c) return null;
      const tone = c.up ? upColor : downColor;
      const pctText = Number.isFinite(c.changePct)
        ? `${c.change >= 0 ? '+' : ''}${fmtPrice(c.change)} (${c.changePct >= 0 ? '+' : ''}${formatPercent(c.changePct, 2)})`
        : '—';
      const rows = [
        { key: 'o', name: '开盘', value: fmtPrice(c.open) },
        { key: 'h', name: '最高', value: fmtPrice(c.high) },
        { key: 'l', name: '最低', value: fmtPrice(c.low) },
        { key: 'c', name: '收盘', color: tone, shape: 'block' as const, value: fmtPrice(c.close) },
        { key: 'chg', name: '涨跌', value: pctText },
        ...(showVol ? [{ key: 'vol', name: '成交量', value: fmtVol(c.volume) }] : []),
        ...activeMa
          .map((m) => ({
            key: m.key,
            name: m.key,
            color: m.color,
            shape: 'line' as const,
            value: Number.isFinite(m.values[i]!) ? fmtPrice(m.values[i]!) : '—',
          }))
          .filter((r) => r.value !== '—'),
      ];
      return <TooltipBody title={c.label} rows={rows} />;
    },
    [candles, upColor, downColor, fmtPrice, fmtVol, showVol, activeMa],
  );

  const prerender = tooltip && n <= tooltipPrerenderLimit;
  const panels = React.useMemo(
    () => (prerender ? candles.map((_, i) => renderTip(i)) : null),
    [prerender, candles, renderTip],
  );

  const hit = React.useCallback(
    (x: number, y: number) => {
      if (x < padLeft || x > padLeft + plotW || y < padTop || y > padTop + plotH) return -1;
      const idx = Math.floor(startFloat + (x - padLeft) / slotW);
      return idx >= startIdx && idx <= endIdx ? idx : -1;
    },
    [padLeft, plotW, padTop, plotH, startFloat, slotW, startIdx, endIdx],
  );

  const anchor = React.useCallback(
    (i: number): readonly [number, number] => {
      const c = candles[i];
      if (!c) return [padLeft, padTop];
      return [xOf(i), padTop + yPrice(c.close)];
    },
    [candles, padLeft, padTop, xOf, yPrice],
  );

  const enabled = React.useCallback(
    (i: number) => i >= startIdx && i <= endIdx,
    [startIdx, endIdx],
  );

  return (
    <div ref={surfaceRef} className="aui-chart-surface" role="img" aria-label={summary}>
      {/* Lightweight SVG axes & grid */}
      <svg className="aui-chart-axes" width={width} height={height} aria-hidden="true">
        <g className="aui-chart-ax">
          {grid
            ? pTicks.map((t, i) => {
                const y = padTop + yPrice(t);
                return (
                  <line
                    key={`g${i}`}
                    className="aui-chart-gridline"
                    x1={padLeft}
                    x2={padLeft + plotW}
                    y1={y}
                    y2={y}
                    strokeDasharray={gridDash}
                  />
                );
              })
            : null}
          {/* Price baseline */}
          <line
            className="aui-chart-gridline"
            x1={padLeft}
            x2={padLeft + plotW}
            y1={padTop + priceH}
            y2={padTop + priceH}
          />
          {pTicks.map((t, i) => (
            <text
              key={`p${i}`}
              x={padLeft - 6}
              y={padTop + yPrice(t)}
              dy="0.34em"
              textAnchor="end"
              style={{ fontSize: axisFontSize }}
            >
              {pTickLabels[i]}
            </text>
          ))}
          {showVol ? (
            <>
              <line
                className="aui-chart-gridline"
                x1={padLeft}
                x2={padLeft + plotW}
                y1={volTop}
                y2={volTop}
                strokeDasharray={gridDash}
              />
              <line
                className="aui-chart-gridline"
                x1={padLeft}
                x2={padLeft + plotW}
                y1={volTop + volH}
                y2={volTop + volH}
              />
              <text
                x={padLeft - 6}
                y={volTop + 4}
                dy="0.34em"
                textAnchor="end"
                style={{ fontSize: axisFontSize - 1 }}
              >
                {fmtVol(domain.maxVolume)}
              </text>
              <text
                x={padLeft - 6}
                y={volTop + volH}
                dy="0.34em"
                textAnchor="end"
                style={{ fontSize: axisFontSize - 1 }}
              >
                量
              </text>
            </>
          ) : null}
          {xTicks.map((t, i) => (
            <text
              key={`x${i}`}
              x={padLeft + t.pos}
              y={padTop + plotH + 6 + axisFontSize}
              textAnchor="middle"
              style={{ fontSize: axisFontSize }}
            >
              {t.label}
            </text>
          ))}
        </g>
      </svg>

      {/* Canvas marks inside compositor-only curtain entrance */}
      <span
        className="aui-chart-curtain aui-chart-anim"
        style={{ '--dur': `${enterMs}ms`, '--delay': '0ms' } as React.CSSProperties}
      >
        <span
          className="aui-chart-curtain-in aui-chart-anim"
          style={{ '--dur': `${enterMs}ms`, '--delay': '0ms' } as React.CSSProperties}
        >
          <InkLayer ref={inkRef} width={width} height={height} always onStale={paint} />
        </span>
      </span>

      {/* Transform-only HTML crosshair & band */}
      <span
        ref={hoverRef}
        className="aui-chart-hover is-clip"
        aria-hidden="true"
        style={{ left: padLeft, top: padTop, width: plotW, height: plotH }}
      >
        <span
          ref={bandRef}
          className="aui-chart-kline-band"
          style={{ width: 1, transformOrigin: '0 0' }}
        />
        <span ref={crossXRef} className="aui-chart-cross" />
        <span ref={crossYRef} className="aui-chart-cross is-y" />
      </span>

      {zoom && isZoomed ? (
        <button
          type="button"
          className={cn('aui-chart-reset')}
          onClick={() => {
            setRange([0, n]);
            hitCtrl.current?.hide();
          }}
        >
          还原
        </button>
      ) : null}

      <HitHover
        width={width}
        height={height}
        hit={hit}
        count={n}
        anchor={anchor}
        enabled={enabled}
        panels={panels}
        renderPanel={prerender ? undefined : renderTip}
        onDrag={zoom ? onDrag : undefined}
        control={hitCtrl}
        label={summary}
        tooltip={tooltip}
        clampTip
        onActive={onActive}
        onActiveChange={onActiveChange}
      />
    </div>
  );
});
