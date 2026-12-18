/*
 * WordCloud (词云): Chinese/Latin word cloud with weight-scaled typography, horizontal plus
 * optional vertical words, gold foil for the top words, and hover value tooltips. Word
 * placement runs in short chunks (`runChunked`) on a 2px bit-packed occupancy grid so laying
 * out 200+ words never blocks the main thread; rendering paints onto an InkLayer canvas
 * (zero DOM layout on hover or update).
 */
import * as React from 'react';
import { createCloudLayout, type PlacedWord, type WordInput } from './core/cloud';
import { makeFormat, toNumber, useLateProps } from './core/data';
import { ChartContainer, type LegendItem } from './core/frame';
import { HitHover } from './core/hit-hover';
import { TooltipBody } from './core/hover';
import { InkLayer, type InkHandle } from './core/ink';
import { runChunked, useOnScreen } from './core/schedule';
import { frameProps, textTitle, type ChartFrameProps, type Datum } from './core/types';

export type { PlacedWord, WordInput } from './core/cloud';

export interface WordCloudProps extends ChartFrameProps {
  /** Word items (`{ text, value, category?, color?, note? }` or custom keys). */
  data: readonly (WordInput | Datum)[];
  /** Field holding the word text. Default `text`. */
  textKey?: string;
  /** Field holding the numeric weight. Default `value`. */
  valueKey?: string;
  /** Optional category field for colouring and legend. Default `category`. */
  categoryKey?: string;
  /** Min and max font size, px. Default `[13, 48]`. */
  fontSizeRange?: readonly [number, number];
  /** Min and max font weight. Default `[500, 700]`. */
  fontWeightRange?: readonly [number, number];
  /** Gap around each placed word, px. Default 4. */
  padding?: number;
  /** Fraction of non-top words placed vertically (0 = all horizontal). Default 0.2. */
  verticalRatio?: number;
  /** Number of highest-weight words painted in gold foil. Default 3. */
  topGoldCount?: number;
  /** Placement spiral: `'archimedean'` (default) or `'rectangular'`. */
  spiral?: 'archimedean' | 'rectangular';
  /** Deterministic PRNG seed for placement. Default 42. */
  seed?: number;
  /** Maximum words to attempt placing. Default 250. */
  maxWords?: number;
  /** Use gold foil for the top words. Default true. */
  foil?: boolean;
  /** Pre-render tooltips up to this many placed words. Default 60. */
  tooltipPrerenderLimit?: number;
  /** Entrance fade duration, ms. Default 560. */
  enterMs?: number;
  /** Called when a word is clicked or activated with Enter. */
  onWordSelect?: (word: WordInput) => void;
}

const DEFAULT_FONT_SIZE_RANGE = [13, 48] as const;
const DEFAULT_FONT_WEIGHT_RANGE = [500, 700] as const;

export function WordCloud(latestProps: WordCloudProps) {
  const props = useLateProps(latestProps, latestProps.data.length > 100);
  const {
    data,
    textKey = 'text',
    valueKey = 'value',
    categoryKey = 'category',
    fontSizeRange = DEFAULT_FONT_SIZE_RANGE,
    fontWeightRange = DEFAULT_FONT_WEIGHT_RANGE,
    padding = 4,
    verticalRatio = 0.2,
    topGoldCount = 3,
    spiral = 'archimedean',
    seed = 42,
    maxWords = 250,
    foil = true,
    height = 300,
    legend,
    tooltip = true,
    tooltipPrerenderLimit = 60,
    valueFormat,
    enterMs = 560,
    ariaLabel,
    dataTable = false,
    onActiveChange,
    onWordSelect,
  } = props;

  const fmt = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);

  const words = React.useMemo<WordInput[]>(() => {
    const out: WordInput[] = [];
    for (const raw of data) {
      const r = raw as Record<string, unknown>;
      const text = String(r[textKey] ?? '').trim();
      const value = toNumber(r[valueKey]);
      if (!text || !(Number.isFinite(value) && value > 0)) continue;
      out.push({
        text,
        value,
        category: typeof r[categoryKey] === 'string' ? (r[categoryKey] as string) : undefined,
        color: typeof r.color === 'string' ? r.color : undefined,
        note: typeof r.note === 'string' ? r.note : undefined,
      });
    }
    return out;
  }, [data, textKey, valueKey, categoryKey]);

  const legendItems: LegendItem[] | null = React.useMemo(() => {
    if (legend === false || words.length === 0) return null;
    const cats = new Map<string, string>();
    const sorted = [...words].sort((a, b) => b.value - a.value);
    const items: LegendItem[] = [];
    if (foil && topGoldCount > 0) {
      items.push({
        key: '__top',
        name: `核心热词 (Top ${topGoldCount})`,
        color: 'var(--aui-chart-1)',
        shape: 'block',
      });
    }
    let ci = 0;
    for (const w of sorted) {
      if (!w.category || cats.has(w.category)) continue;
      const color = `var(--aui-chart-${2 + (ci % 6)})`;
      cats.set(w.category, color);
      items.push({ key: w.category, name: w.category, color, shape: 'block' });
      ci++;
    }
    if (legend === undefined && cats.size < 2) return null;
    return items.length ? items : null;
  }, [legend, words, foil, topGoldCount]);

  const titleText = textTitle(props.title);
  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    if (words.length === 0) return `${titleText ? `${titleText}，` : ''}词云图，暂无数据。`;
    const top = [...words].sort((a, b) => b.value - a.value).slice(0, 3);
    return `${titleText ? `${titleText}，` : ''}词云图，共 ${words.length} 个词条，权重最高为 ${top.map((w) => `${w.text}（${fmt(w.value)}）`).join('、')}。`;
  }, [ariaLabel, words, titleText, fmt]);

  const table = React.useMemo(() => {
    if (!dataTable || words.length === 0) return null;
    const sorted = [...words].sort((a, b) => b.value - a.value);
    return {
      caption: titleText ?? '词云数据',
      columns: ['词语', '权重', '分类'],
      rows: sorted.map((w) => [w.text, fmt(w.value), w.category ?? '—']),
    };
  }, [dataTable, words, titleText, fmt]);

  return (
    <ChartContainer
      {...frameProps(props)}
      kind="wordcloud"
      height={height}
      empty={words.length === 0}
      legend={legendItems}
      table={table}
    >
      {(ctx) => (
        <WordCloudPlot
          words={words}
          fontSizeRange={fontSizeRange}
          fontWeightRange={fontWeightRange}
          padding={padding}
          verticalRatio={verticalRatio}
          topGoldCount={topGoldCount}
          spiral={spiral}
          seed={seed}
          maxWords={maxWords}
          foil={foil}
          tooltip={tooltip}
          tooltipPrerenderLimit={tooltipPrerenderLimit}
          fmt={fmt}
          enterMs={enterMs}
          width={ctx.width}
          height={ctx.height}
          summary={summary}
          onActiveChange={onActiveChange}
          onWordSelect={onWordSelect}
        />
      )}
    </ChartContainer>
  );
}

interface WordCloudPlotProps {
  words: readonly WordInput[];
  fontSizeRange: readonly [number, number];
  fontWeightRange: readonly [number, number];
  padding: number;
  verticalRatio: number;
  topGoldCount: number;
  spiral: 'archimedean' | 'rectangular';
  seed: number;
  maxWords: number;
  foil: boolean;
  tooltip: boolean;
  tooltipPrerenderLimit: number;
  fmt: (v: number) => string;
  enterMs: number;
  width: number;
  height: number;
  summary: string;
  onActiveChange?: (index: number) => void;
  onWordSelect?: (word: WordInput) => void;
}

function WordCloudPlot({
  words,
  fontSizeRange,
  fontWeightRange,
  padding,
  verticalRatio,
  topGoldCount,
  spiral,
  seed,
  maxWords,
  foil,
  tooltip,
  tooltipPrerenderLimit,
  fmt,
  enterMs,
  width,
  height,
  summary,
  onActiveChange,
  onWordSelect,
}: WordCloudPlotProps) {
  const surfaceRef = React.useRef<HTMLDivElement>(null);
  const inkRef = React.useRef<InkHandle>(null);
  const activeRef = React.useRef(-1);
  const onScreenRef = React.useRef(true);
  const stopRef = React.useRef<(() => void) | null>(null);
  const pendingRef = React.useRef<(() => void) | null>(null);

  // Small clouds (≤ 16 words) compute immediately; larger clouds run in 4ms chunks via runChunked
  const [placed, setPlaced] = React.useState<PlacedWord[]>(() => {
    if (words.length > 16) return [];
    const stepper = createCloudLayout(words, width, height, {
      fontSizeRange,
      fontWeightRange,
      padding,
      verticalRatio,
      topGoldCount: foil ? topGoldCount : 0,
      spiral,
      seed,
      maxWords,
    });
    while (!stepper.step()) {
      /* small set completes in < 1 ms */
    }
    return stepper.result();
  });

  const placedRef = React.useRef(placed);
  React.useLayoutEffect(() => {
    placedRef.current = placed;
  });

  React.useEffect(() => {
    stopRef.current?.();
    stopRef.current = null;
    pendingRef.current = null;

    const family =
      typeof window !== 'undefined' && surfaceRef.current
        ? getComputedStyle(surfaceRef.current).fontFamily || 'sans-serif'
        : 'sans-serif';

    const stepper = createCloudLayout(words, width, height, {
      fontSizeRange,
      fontWeightRange,
      padding,
      verticalRatio,
      topGoldCount: foil ? topGoldCount : 0,
      spiral,
      seed,
      family,
      maxWords,
    });

    if (words.length <= 16) {
      while (!stepper.step()) {
        /* tiny cloud */
      }
      setPlaced(stepper.result());
      return;
    }

    const run = () => {
      stopRef.current = runChunked(
        () => {
          if (!onScreenRef.current) return true;
          return stepper.step();
        },
        () => {
          stopRef.current = null;
          if (!onScreenRef.current) {
            pendingRef.current = run;
            return;
          }
          setPlaced([...stepper.result()]);
        },
        4,
      );
    };

    if (onScreenRef.current) run();
    else pendingRef.current = run;

    return () => {
      stopRef.current?.();
      stopRef.current = null;
      pendingRef.current = null;
    };
  }, [
    words,
    width,
    height,
    fontSizeRange,
    fontWeightRange,
    padding,
    verticalRatio,
    topGoldCount,
    spiral,
    seed,
    maxWords,
    foil,
  ]);

  useOnScreen(surfaceRef, (visible) => {
    onScreenRef.current = visible;
    if (!visible) {
      stopRef.current?.();
      stopRef.current = null;
    } else if (pendingRef.current) {
      const fn = pendingRef.current;
      pendingRef.current = null;
      fn();
    }
  });

  const paint = React.useCallback(() => {
    const list = placedRef.current;
    const active = activeRef.current;
    const hasHover = active >= 0 && active < list.length;

    inkRef.current?.paint((p) => {
      const { ctx } = p;
      const cInk = p.color('var(--aui-chart-ink)');
      const cDrop = p.color('var(--aui-chart-drop)');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < list.length; i++) {
        const w = list[i]!;
        const isMain = hasHover && i === active;
        const dim = hasHover && !isMain;

        ctx.save();
        ctx.translate(w.x, w.y);
        if (w.rotate === 90) ctx.rotate(-Math.PI / 2);
        if (isMain) ctx.scale(1.06, 1.06);

        ctx.font = `${w.fontWeight} ${w.fontSize}px ${p.family}`;
        ctx.globalAlpha = dim ? 0.2 : 1;

        const halfW = (w.rotate === 90 ? w.height : w.width) / 2;
        if (foil && w.gold) {
          ctx.fillStyle = p.foil(-halfW, -w.fontSize / 2, halfW, w.fontSize / 2);
          if (!dim) {
            ctx.shadowColor = cDrop;
            ctx.shadowBlur = isMain ? 8 : 4;
            ctx.shadowOffsetY = 1;
          }
        } else {
          ctx.fillStyle = p.color(w.color);
        }

        ctx.fillText(w.text, 0, 0);

        if (isMain) {
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;
          ctx.strokeStyle = cInk;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1.4;
          const uy = w.fontSize * 0.54;
          ctx.beginPath();
          ctx.moveTo(-halfW, uy);
          ctx.lineTo(halfW, uy);
          ctx.stroke();
        }
        ctx.restore();
      }
    });
  }, [foil]);

  React.useLayoutEffect(() => {
    paint();
  }, [placed, paint]);

  const renderTip = React.useCallback(
    (i: number) => {
      const w = placed[i];
      if (!w) return null;
      const rows = [
        { key: 'val', name: '权重', color: w.color, shape: 'block' as const, value: fmt(w.value) },
        { key: 'rank', name: '排名', value: `第 ${w.rank + 1} 名` },
        ...(w.category ? [{ key: 'cat', name: '分类', value: w.category }] : []),
        ...(w.note ? [{ key: 'note', name: '备注', value: w.note }] : []),
      ];
      return <TooltipBody title={w.text} rows={rows} />;
    },
    [placed, fmt],
  );

  const prerender = tooltip && placed.length <= tooltipPrerenderLimit;
  const panels = React.useMemo(
    () => (prerender ? placed.map((_, i) => renderTip(i)) : null),
    [prerender, placed, renderTip],
  );

  const hit = React.useCallback((x: number, y: number) => {
    const list = placedRef.current;
    for (let i = 0; i < list.length; i++) {
      const w = list[i]!;
      if (Math.abs(x - w.x) <= w.width / 2 + 2 && Math.abs(y - w.y) <= w.height / 2 + 2) {
        return i;
      }
    }
    return -1;
  }, []);

  const anchor = React.useCallback((i: number): readonly [number, number] => {
    const w = placedRef.current[i];
    return w ? [w.x, w.y] : [0, 0];
  }, []);

  return (
    <div
      ref={surfaceRef}
      className="aui-chart-surface"
      data-words={placed.length}
      role="img"
      aria-label={summary}
    >
      <span
        className="aui-chart-puff aui-chart-anim"
        style={
          {
            position: 'absolute',
            inset: 0,
            '--dur': `${enterMs}ms`,
            '--delay': '40ms',
          } as React.CSSProperties
        }
      >
        <InkLayer ref={inkRef} width={width} height={height} always onStale={paint} />
      </span>

      <HitHover
        width={width}
        height={height}
        hit={hit}
        count={placed.length}
        anchor={anchor}
        panels={panels}
        renderPanel={prerender ? undefined : renderTip}
        label={summary}
        tooltip={tooltip}
        clampTip
        onActive={(i) => {
          activeRef.current = i;
          paint();
        }}
        onActiveChange={onActiveChange}
        onSelect={(i) => {
          const w = placedRef.current[i];
          if (w && onWordSelect) {
            onWordSelect({
              text: w.text,
              value: w.value,
              category: w.category,
              color: w.color,
              note: w.note,
            });
          }
        }}
      />
    </div>
  );
}
