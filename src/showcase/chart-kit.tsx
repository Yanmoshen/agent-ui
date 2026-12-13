/*
 * Story helpers for the charts (phase 5; not part of the library): realistic Chinese
 * business data (营收、成本、利润、渠道、地区, 月份 / 季度), a random update, and the
 * Playground frame — 重播 and 随机更新数据 buttons over a light and a dark stage. The perf
 * script clicks `[data-fx-replay]` and `[data-chart-update]`.
 */
import { Shuffle } from 'lucide-react';
import * as React from 'react';
import { Button } from '../components/button/button';
import { ReplayButton } from './effects-kit';
import { Stage } from './story-kit';

export const MONTHS = Array.from({ length: 12 }, (_, i) => `${i + 1}月`);

/** 月度营收、成本、利润（万元）, from the approved style sample. */
export const MONTHLY = MONTHS.map((月份, i) => ({
  月份,
  营收: [42, 48, 45, 56, 61, 58, 66, 72, 69, 78, 84, 91][i]!,
  成本: [30, 33, 32, 36, 39, 38, 41, 44, 43, 47, 49, 52][i]!,
  利润: [12, 15, 13, 20, 22, 20, 25, 28, 26, 31, 35, 39][i]!,
}));
export const PROFIT_SERIES = [{ key: '营收' }, { key: '成本' }, { key: '利润' }] as const;

/** 各季度渠道销售（万元）. */
export const QUARTERS = ['2025 Q1', 'Q2', 'Q3', 'Q4', '2026 Q1', 'Q2'];
export const CHANNELS = QUARTERS.map((季度, i) => ({
  季度,
  线上: [18, 22, 25, 28, 31, 35][i]!,
  门店: [12, 13, 15, 14, 16, 17][i]!,
  批发: [8, 9, 9, 11, 12, 13][i]!,
  分销: [5, 6, 7, 7, 8, 10][i]!,
}));
export const CHANNEL_SERIES = [
  { key: '线上' },
  { key: '门店' },
  { key: '批发' },
  { key: '分销' },
] as const;

/** 各地区营收（万元）. */
export const REGIONS = [
  { 地区: '华东', 营收: 3420, 去年: 2980 },
  { 地区: '华南', 营收: 2410, 去年: 2260 },
  { 地区: '华北', 营收: 1830, 去年: 1910 },
  { 地区: '西南', 营收: 1390, 去年: 1120 },
  { 地区: '华中', 营收: 1160, 去年: 1010 },
  { 地区: '西北', 营收: 640, 去年: 590 },
  { 地区: '东北', 营收: 520, 去年: 610 },
];

/** 月度营收（万元）和毛利率. */
export const MARGIN = MONTHS.map((月份, i) => ({
  月份,
  营收: MONTHLY[i]!.营收,
  成本: MONTHLY[i]!.成本,
  毛利率: Math.round((1 - MONTHLY[i]!.成本 / MONTHLY[i]!.营收) * 1000) / 1000,
}));

/** 近 14 天日活（万）. */
export const DAILY = [8.2, 8.6, 8.1, 9.4, 9.9, 11.2, 10.8, 9.6, 10.1, 10.9, 11.6, 12.8, 13.4, 12.9];
export const DAY_LABELS = DAILY.map((_, i) => `12月${i + 1}日`);

/** Every number in `rows` (except the `keep` fields) moved by up to ±`amount`, never below 0. */
export function jitter<T extends Record<string, unknown>>(
  rows: readonly T[],
  amount = 0.22,
  keep: readonly string[] = [],
): T[] {
  return rows.map((r) => {
    const out: Record<string, unknown> = { ...r };
    for (const [k, v] of Object.entries(r)) {
      if (typeof v !== 'number' || keep.includes(k)) continue;
      const f = 1 + (Math.random() * 2 - 1) * amount;
      const n = v * f;
      out[k] = Math.abs(v) < 1 ? Math.round(n * 1000) / 1000 : Math.round(n * 10) / 10;
    }
    return out as T;
  });
}

/** A random walk of `n` points (the 5,000-point line). */
export function walk(n: number, start = 120, seed = 7) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const t0 = new Date(2026, 0, 1).getTime();
  let v = start;
  return Array.from({ length: n }, (_, i) => {
    v = Math.max(20, v + (rnd() - 0.48) * 6 + Math.sin(i / 90) * 0.8);
    return { 时间: new Date(t0 + i * 36e5), 访问量: Math.round(v * 10) / 10 };
  });
}

/** 重播 and 随机更新数据 above the light and dark stages. */
export function ChartPlayground<T>({
  initial,
  next,
  children,
  hint,
  columns = 2,
}: {
  initial: T;
  next: (data: T) => T;
  children: (data: T, playKey: number, theme: 'light' | 'dark') => React.ReactNode;
  hint?: React.ReactNode;
  columns?: 1 | 2;
}) {
  const [data, setData] = React.useState(initial);
  const [playKey, setPlayKey] = React.useState(0);
  return (
    <div className="flex flex-col gap-[12px]">
      <div className="flex flex-wrap items-center gap-[8px]">
        <ReplayButton onClick={() => setPlayKey((k) => k + 1)} />
        <Button variant="soft" size="sm" data-chart-update="" onClick={() => setData(next)}>
          <Shuffle />
          随机更新数据
        </Button>
        {hint ? <span className="text-[12px] text-fg-muted">{hint}</span> : null}
      </div>
      <div
        className={
          columns === 2
            ? 'grid grid-cols-[repeat(auto-fit,minmax(min(440px,100%),1fr))] gap-[16px]'
            : 'grid gap-[16px]'
        }
      >
        {(['light', 'dark'] as const).map((t) => (
          <Stage key={t} theme={t} className="px-[16px] pb-[18px]">
            {children(data, playKey, t)}
          </Stage>
        ))}
      </div>
    </div>
  );
}

/** Light and dark stages for the Examples stories. */
export function ChartExamples({ children }: { children: () => React.ReactNode }) {
  return (
    <div className="grid gap-[16px]">
      {(['light', 'dark'] as const).map((t) => (
        <Stage key={t} theme={t} className="px-[16px] pb-[18px]">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-[16px]">
            {children()}
          </div>
        </Stage>
      ))}
    </div>
  );
}

/** Shared Controls for the chart Playgrounds. */
export const baseArgTypes = {
  data: { control: false },
  series: { control: false },
  x: { control: false },
  playKey: { control: false },
  onActiveChange: { control: false },
  onRetry: { control: false },
  xFormat: { control: false },
  valueFormat: { control: false },
  margin: { control: false },
  style: { control: false },
  className: { control: false },
  width: { control: false },
  height: { control: { type: 'range', min: 140, max: 480, step: 10 } },
  tickCount: { control: { type: 'range', min: 2, max: 10, step: 1 } },
  axisFontSize: { control: { type: 'range', min: 8, max: 16, step: 0.5 } },
  updateMs: { control: { type: 'range', min: 0, max: 2000, step: 50 } },
  tooltipPrerenderLimit: { control: { type: 'range', min: 0, max: 200, step: 10 } },
  error: { control: 'text' },
  emptyText: { control: 'text' },
  title: { control: 'text' },
  description: { control: 'text' },
} as const;

export const range = (min: number, max: number, step = 1) =>
  ({ control: { type: 'range', min, max, step } }) as const;

/** A KPI tile: label, number, change and a trend. */
export function Kpi({
  label,
  value,
  delta,
  children,
}: {
  label: string;
  value: string;
  delta: string;
  children: React.ReactNode;
}) {
  const up = !delta.startsWith('-');
  return (
    <div className="aui-chart-card flex min-w-[200px] items-end justify-between gap-[14px] text-[var(--aui-chart-ink)]">
      <div className="flex flex-col gap-[2px]">
        <span className="text-[12px] text-[var(--aui-chart-sub)]">{label}</span>
        <span className="text-[22px] font-[650] tabular-nums">{value}</span>
        <span className={up ? 'text-[12px] text-success' : 'text-[12px] text-danger'}>
          {up ? '▲' : '▼'} {delta.replace('-', '')}
        </span>
      </div>
      {children}
    </div>
  );
}

/* ---------- phase 5 · batch 2: round and share charts ---------- */

/** 渠道销售占比（万元）: two small channels merge into 其他 at 3%. */
export const CHANNEL_SHARE = [
  { name: '线上直营', value: 3860 },
  { name: '天猫旗舰店', value: 2140 },
  { name: '京东自营', value: 1520 },
  { name: '线下门店', value: 1280 },
  { name: '抖音直播', value: 760 },
  { name: '拼多多', value: 240 },
  { name: '企业团购', value: 120 },
  { name: '小程序', value: 80 },
];

/** 产品构成（万元）. */
export const PRODUCT_MIX = [
  { 品类: '护肤', 销售额: 4210 },
  { 品类: '彩妆', 销售额: 2680 },
  { 品类: '香氛', 销售额: 1350 },
  { 品类: '个护', 销售额: 980 },
  { 品类: '礼盒', 销售额: 620 },
];

/** 地区销售（万元）, from REGIONS. */
export const REGION_SHARE = REGIONS.map((r) => ({ name: r.地区, value: r.营收 }));

/** 城市门店营收（万元）, largest first: the rose. */
export const CITY_SALES = [
  { 城市: '上海', 营收: 980 },
  { 城市: '北京', 营收: 860 },
  { 城市: '深圳', 营收: 720 },
  { 城市: '广州', 营收: 610 },
  { 城市: '杭州', 营收: 540 },
  { 城市: '成都', 营收: 470 },
  { 城市: '武汉', 营收: 380 },
  { 城市: '南京', 营收: 330 },
  { 城市: '西安', 营收: 260 },
  { 城市: '重庆', 营收: 230 },
];

/** 客户满意度（分）by dimension: 本季度、上季度、行业均值. */
export const SATISFACTION = [
  { 维度: '产品质量', 本季度: 92, 上季度: 86, 行业均值: 80 },
  { 维度: '物流时效', 本季度: 85, 上季度: 78, 行业均值: 82 },
  { 维度: '客服响应', 本季度: 88, 上季度: 80, 行业均值: 76 },
  { 维度: '价格满意', 本季度: 74, 上季度: 72, 行业均值: 78 },
  { 维度: '包装体验', 本季度: 90, 上季度: 84, 行业均值: 75 },
  { 维度: '售后保障', 本季度: 82, 上季度: 75, 行业均值: 79 },
];
export const SATISFACTION_SERIES = [
  { key: '本季度' },
  { key: '上季度' },
  { key: '行业均值' },
] as const;

/** 月度订单（千单）by channel: the polar bars. */
export const MONTHLY_ORDERS = MONTHS.map((月份, i) => ({
  月份,
  线上: [32, 28, 35, 38, 42, 46, 44, 48, 52, 58, 72, 86][i]!,
  门店: [18, 16, 20, 21, 22, 24, 23, 22, 25, 27, 30, 36][i]!,
  批发: [9, 8, 10, 11, 12, 12, 11, 12, 13, 14, 16, 19][i]!,
}));
export const ORDER_SERIES = [{ key: '线上' }, { key: '门店' }, { key: '批发' }] as const;

/** 完成率 thresholds: behind, close, reached. */
export const GAUGE_BANDS = [
  { value: 60, color: 'var(--aui-chart-3)', label: '落后' },
  { value: 85, color: 'var(--aui-chart-5)', label: '接近目标' },
  { value: 100, color: 'var(--aui-chart-2)', label: '达标' },
];

/** A random number between `min` and `max`, rounded to `digits`. */
export const randomBetween = (min: number, max: number, digits = 1) =>
  Math.round((min + Math.random() * (max - min)) * 10 ** digits) / 10 ** digits;
