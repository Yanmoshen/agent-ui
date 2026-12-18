/*
 * Story helpers for the charts (phase 5; not part of the library): realistic Chinese
 * business data (营收、成本、利润、渠道、地区, 月份 / 季度), a random update, and the
 * Playground frame — 重播 and 随机更新数据 buttons over a light and a dark stage. The perf
 * script clicks `[data-fx-replay]` and `[data-chart-update]`.
 */
import { Shuffle } from 'lucide-react';
import * as React from 'react';
import type { WordInput } from '../charts/core/cloud';
import type { GanttTask } from '../charts/core/gantt';
import type { HierarchyDatum } from '../charts/core/hierarchy';
import type { NetworkData } from '../charts/core/network';
import type { SankeyData } from '../charts/core/sankey';
import type { MapDatum, MapMarker, MapRoute } from '../charts/map';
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

/* ---------- phase 5 · batch 3: distribution and flow charts ---------- */

/** A repeatable random source (0–1), so the stories open with the same data each time. */
export function seeded(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}
/** A normal deviate from a 0–1 source. */
const normal = (rnd: () => number) =>
  Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
const round = (v: number, digits = 1) => Math.round(v * 10 ** digits) / 10 ** digits;

const TIERS = [
  { tier: '一线城市', n: 30, spend: 268, spread: 46, base: 21 },
  { tier: '新一线', n: 34, spend: 206, spread: 40, base: 18 },
  { tier: '二线城市', n: 30, spend: 152, spread: 34, base: 14 },
];
const PLACES = ['万象城', '大悦城', '万达', '银泰', '来福士', '吾悦', '龙湖天街', '印象城'];

/** 门店客单价（元）与会员复购率（%）, by city tier. */
export function storeRepeat(seed = 11) {
  const rnd = seeded(seed);
  return TIERS.flatMap((t) =>
    Array.from({ length: t.n }, (_, i) => {
      const spend = Math.max(60, t.spend + normal(rnd) * t.spread);
      return {
        门店: `${PLACES[i % PLACES.length]}${Math.floor(i / PLACES.length) + 1}店`,
        城市级别: t.tier,
        客单价: Math.round(spend),
        复购率: round(
          Math.max(4, Math.min(58, t.base + (spend - t.spend) * 0.09 + 6 + normal(rnd) * 4.2)),
        ),
      };
    }),
  );
}

/** `n` orders: 停留时长（分钟）and 订单金额（元）, two channels (the 10,000-point scatter). */
export function orderCloud(n = 10_000, seed = 5) {
  const rnd = seeded(seed);
  return Array.from({ length: n }, (_, i) => {
    const app = i % 5 < 3;
    const stay = Math.exp((app ? 2.1 : 1.6) + normal(rnd) * 0.55);
    return {
      渠道: app ? 'App' : '小程序',
      停留时长: round(Math.min(45, stay), 2),
      订单金额: round(Math.max(5, (app ? 90 : 60) + stay * 6.5 + normal(rnd) * 42), 1),
    };
  });
}

/** 投放渠道: 获客成本（元）、转化率（%）and 成交额（万元）. */
export const AD_CHANNELS = [
  { 渠道: '抖音', 类型: '短视频', 获客成本: 86, 转化率: 3.4, 成交额: 1860 },
  { 渠道: '快手', 类型: '短视频', 获客成本: 62, 转化率: 2.7, 成交额: 740 },
  { 渠道: '视频号', 类型: '短视频', 获客成本: 74, 转化率: 4.1, 成交额: 620 },
  { 渠道: 'B站', 类型: '短视频', 获客成本: 118, 转化率: 2.2, 成交额: 310 },
  { 渠道: '百度', 类型: '搜索', 获客成本: 132, 转化率: 5.2, 成交额: 1180 },
  { 渠道: '360', 类型: '搜索', 获客成本: 96, 转化率: 4.4, 成交额: 260 },
  { 渠道: '淘宝直通车', 类型: '搜索', 获客成本: 104, 转化率: 6.3, 成交额: 1520 },
  { 渠道: '小红书', 类型: '社交', 获客成本: 92, 转化率: 5.6, 成交额: 980 },
  { 渠道: '朋友圈', 类型: '社交', 获客成本: 146, 转化率: 3.1, 成交额: 690 },
  { 渠道: '微博', 类型: '社交', 获客成本: 128, 转化率: 1.6, 成交额: 220 },
  { 渠道: '知乎', 类型: '社交', 获客成本: 110, 转化率: 3.7, 成交额: 180 },
];

export const WEEK = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

/** 门店客流（人次）by weekday and hour, 10:00–21:00. */
export function footfall(seed = 3) {
  const rnd = seeded(seed);
  return WEEK.flatMap((星期, d) =>
    Array.from({ length: 12 }, (_, h) => {
      const hour = h + 10;
      const lunch = Math.exp(-((hour - 12.5) ** 2) / 3);
      const night = Math.exp(-((hour - 19) ** 2) / 5);
      const day = d >= 5 ? 1.55 : d === 4 ? 1.2 : 0.9;
      const v = (60 + 120 * lunch + 210 * night + (d >= 5 ? 90 : 0)) * day * (0.86 + rnd() * 0.28);
      return { 星期, 时段: `${hour}时`, 客流: Math.round(v) };
    }),
  );
}

/** 每日活跃用户 for one year: weekends, a summer and an autumn peak, a few days without data. */
export function dailyActive(year = 2026, seed = 9) {
  const rnd = seeded(seed);
  const out: { 日期: string; 活跃用户: number }[] = [];
  for (let i = 0; ; i++) {
    const d = new Date(year, 0, 1 + i);
    if (d.getFullYear() !== year) break;
    if (i > 45 && i < 51) continue; // 春节停服维护
    const wave =
      1 + 0.35 * Math.sin((i / 365) * Math.PI * 2 - 1.2) + (i > 300 && i < 318 ? 0.7 : 0);
    const weekend = d.getDay() % 6 === 0 ? 1.28 : 1;
    const pad = (n: number) => String(n).padStart(2, '0');
    out.push({
      日期: `${year}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      活跃用户: Math.round(5200 * wave * weekend * (0.72 + rnd() * 0.5)),
    });
  }
  return out;
}

const normals = (rnd: () => number, n: number, mean: number, sd: number) =>
  Array.from({ length: n }, () => round(Math.max(0.5, mean + normal(rnd) * sd)));

/** 单店日销售额（万元）in seven cities: 60 raw values each, with a few outliers. */
export function storeSales(seed = 21) {
  const rnd = seeded(seed);
  return (
    [
      ['上海', 12.4, 2.6],
      ['北京', 11.6, 2.9],
      ['深圳', 10.8, 2.1],
      ['杭州', 8.9, 1.8],
      ['成都', 7.6, 2.2],
      ['武汉', 6.8, 1.4],
      ['西安', 5.4, 1.5],
    ] as const
  ).map(([城市, mean, sd]) => {
    const shift = 1 + (rnd() - 0.5) * 0.24;
    return {
      城市,
      日销售额: [
        ...normals(rnd, 58, mean * shift, sd),
        round(mean * shift + sd * (3.4 + rnd())),
        round(Math.max(0.5, mean * shift - sd * 3.2)),
      ],
    };
  });
}

/** 订单客单价（元）: a long right tail. */
export function orderValues(n = 1200, seed = 17) {
  const rnd = seeded(seed);
  const mu = 5 + (rnd() - 0.5) * 0.3;
  return Array.from({ length: n }, () =>
    Math.round(Math.min(620, Math.exp(mu + normal(rnd) * 0.42))),
  );
}

/** 电商转化漏斗（人）. */
export const SHOP_FUNNEL = [
  { name: '访问商品页', value: 48200 },
  { name: '加入购物车', value: 21700 },
  { name: '提交订单', value: 12900 },
  { name: '完成支付', value: 10350 },
  { name: '30 天复购', value: 3420 },
];
/** A funnel with new rates: every stage stays below the one before it. */
export const nextFunnel = (rows: typeof SHOP_FUNNEL) => {
  let last = 0;
  return rows.map((r, i) => {
    last = i
      ? Math.round(last * randomBetween(0.32, 0.86, 3))
      : Math.round(randomBetween(38e3, 56e3));
    return { ...r, value: last };
  });
};

/** 净利润变动（万元）: last year to this year. */
export const PROFIT_BRIDGE = [
  { name: '2025 利润', value: 320, total: true },
  { name: '销量增长', value: 148 },
  { name: '提价', value: 62 },
  { name: '原料成本', value: -74 },
  { name: '人工', value: -38 },
  { name: '营销投放', value: -56 },
  { name: '汇兑', value: 21 },
  { name: '税费', value: -33 },
];

/** 季度 KPI 完成度, each with its own unit. */
export const KPI_ROWS = [
  { name: '营收', note: '万元', value: 2710, target: 2500, ranges: [1800, 2400, 3000], unit: '万' },
  { name: '毛利率', note: '综合', value: 41.6, target: 45, ranges: [30, 42, 55], unit: '%' },
  {
    name: '新增客户',
    note: '企业客户',
    value: 186,
    target: 160,
    ranges: [100, 150, 220],
    unit: '家',
  },
  {
    name: '客户满意度',
    note: '满分 100',
    value: 88,
    target: 90,
    ranges: [70, 85, 100],
    unit: '分',
  },
  {
    name: '交付准时率',
    note: '近 90 天',
    value: 93.5,
    target: 95,
    ranges: [80, 92, 100],
    unit: '%',
  },
];
/** New KPI values inside each row's scale. */
export const nextKpis = (rows: typeof KPI_ROWS) =>
  rows.map((r) => {
    const end = r.ranges[r.ranges.length - 1]!;
    const v = end * (0.55 + Math.random() * 0.42);
    return { ...r, value: end > 200 ? Math.round(v) : round(v) };
  });

/** A seed for the next random data set. */
export const nextSeed = () => Math.floor(Math.random() * 1e6) + 1;

/* ---------- phase 5 · batch 4: complex charts ---------- */

const pad2 = (n: number) => String(n).padStart(2, '0');
const fmtIso = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** 项目排期（甘特图）: three groups, progress, curved dependencies and two milestones. */
export function projectSchedule(seed = 1): GanttTask[] {
  const rnd = seeded(seed);
  const shift = (iso: string, delta: number) => {
    const [y, m, d] = iso.split('-').map(Number);
    return fmtIso(new Date(y!, m! - 1, d! + delta));
  };
  const d1 = seed === 1 ? 0 : Math.round((rnd() - 0.5) * 6);
  const d2 = seed === 1 ? 0 : Math.round((rnd() - 0.5) * 6);
  const p = (base: number) =>
    seed === 1 ? base : Math.max(0.05, Math.min(1, round(base + (rnd() - 0.5) * 0.35, 2)));
  return [
    {
      id: 'req',
      name: '需求调研与指标梳理',
      group: '产品与设计',
      start: shift('2026-03-02', d1),
      end: shift('2026-03-14', d1),
      progress: 1,
    },
    {
      id: 'ux',
      name: '交互原型与视觉定稿',
      group: '产品与设计',
      start: shift('2026-03-11', d1),
      end: shift('2026-03-25', d1),
      progress: 1,
      dependencies: ['req'],
    },
    {
      id: 'm1',
      name: '方案评审通过',
      group: '产品与设计',
      start: shift('2026-03-26', d1),
      milestone: true,
      dependencies: ['ux'],
      note: '核心干系人签字',
    },
    {
      id: 'api',
      name: '数据接口与权限模型',
      group: '研发与联调',
      start: shift('2026-03-27', d1),
      end: shift('2026-04-14', d2),
      progress: p(0.86),
      dependencies: ['m1'],
    },
    {
      id: 'ui',
      name: '可视化组件与交互开发',
      group: '研发与联调',
      start: shift('2026-03-29', d1),
      end: shift('2026-04-20', d2),
      progress: p(0.72),
      dependencies: ['m1'],
    },
    {
      id: 'int',
      name: '前后端联调与性能优化',
      group: '研发与联调',
      start: shift('2026-04-15', d2),
      end: shift('2026-04-28', d2),
      progress: p(0.38),
      dependencies: ['api', 'ui'],
    },
    {
      id: 'qa',
      name: '全链路测试与压测',
      group: '测试与上线',
      start: shift('2026-04-25', d2),
      end: shift('2026-05-08', d2),
      progress: p(0.18),
      dependencies: ['int'],
    },
    {
      id: 'gray',
      name: '灰度放量与监控回归',
      group: '测试与上线',
      start: shift('2026-05-06', d2),
      end: shift('2026-05-15', d2),
      progress: p(0.05),
      dependencies: ['qa'],
    },
    {
      id: 'm2',
      name: '正式发版上线',
      group: '测试与上线',
      start: shift('2026-05-18', d2),
      milestone: true,
      dependencies: ['gray'],
      note: 'v2.4 全量发布',
    },
  ];
}

/** 股票日线（K 线图）: trading-day OHLCV random walk (skips weekends). */
export function stockCandles(count = 56, seed = 11) {
  const rnd = seeded(seed);
  const rows: {
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }[] = [];
  let price = 68 + (rnd() - 0.5) * 14;
  // Walk backwards from 2026-12-18 to collect `count` weekdays
  const dates: Date[] = [];
  for (
    let d = new Date(2026, 11, 18);
    dates.length < count;
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)
  ) {
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) dates.push(d);
  }
  dates.reverse();

  for (let i = 0; i < dates.length; i++) {
    const open = round(price * (1 + (rnd() - 0.5) * 0.012), 2);
    const drift = (rnd() - 0.485) * 0.042 + Math.sin(i / 18) * 0.004;
    const close = Math.max(8, round(open * (1 + drift), 2));
    const spread = Math.abs(close - open) + open * (0.004 + rnd() * 0.018);
    const high = round(Math.max(open, close) + spread * (0.3 + rnd() * 0.7), 2);
    const low = Math.max(4, round(Math.min(open, close) - spread * (0.3 + rnd() * 0.7), 2));
    const move = Math.abs(close - open) / Math.max(1, open);
    const volume = Math.round((120_000 + move * 4_800_000) * (0.6 + rnd() * 0.85));
    rows.push({ date: fmtIso(dates[i]!), open, high, low, close, volume });
    price = close;
  }
  return rows;
}

/** 预算流向（桑基图）: revenue sources → departmental budgets → cost breakdown (万元). */
export function budgetFlow(seed = 1): SankeyData {
  const rnd = seeded(seed);
  const v = (base: number) =>
    seed === 1 ? base : Math.max(20, Math.round(base * (0.72 + rnd() * 0.56)));
  const nodes = [
    { id: 'sales', name: '产品销售', category: '收入来源' },
    { id: 'cloud', name: '云订阅', category: '收入来源' },
    { id: 'ent', name: '企业服务', category: '收入来源' },
    { id: 'rd', name: '研发中心', category: '部门分配' },
    { id: 'mkt', name: '市场增长', category: '部门分配' },
    { id: 'ops', name: '交付与运营', category: '部门分配' },
    { id: 'profit', name: '经营结余', category: '留存利润' },
    { id: 'infra', name: '算力与基建', category: '支出明细' },
    { id: 'staff', name: '核心人力', category: '支出明细' },
    { id: 'ads', name: '品牌与投放', category: '支出明细' },
    { id: 'support', name: '客户成功', category: '支出明细' },
    { id: 'reserve', name: '战略储备', category: '留存利润' },
  ];
  const links = [
    { source: 'sales', target: 'rd', value: v(420) },
    { source: 'sales', target: 'mkt', value: v(260) },
    { source: 'sales', target: 'ops', value: v(180) },
    { source: 'sales', target: 'profit', value: v(160) },
    { source: 'cloud', target: 'rd', value: v(310) },
    { source: 'cloud', target: 'ops', value: v(140) },
    { source: 'cloud', target: 'profit', value: v(190) },
    { source: 'ent', target: 'ops', value: v(150) },
    { source: 'ent', target: 'mkt', value: v(90) },
    { source: 'ent', target: 'profit', value: v(85) },
    { source: 'rd', target: 'staff', value: v(460) },
    { source: 'rd', target: 'infra', value: v(270) },
    { source: 'mkt', target: 'ads', value: v(265) },
    { source: 'mkt', target: 'staff', value: v(85) },
    { source: 'ops', target: 'support', value: v(280) },
    { source: 'ops', target: 'infra', value: v(190) },
    { source: 'profit', target: 'reserve', value: v(435) },
  ];
  return { nodes, links };
}

function jitterTree(node: HierarchyDatum, rnd: () => number): HierarchyDatum {
  if (node.children?.length) {
    return { ...node, children: node.children.map((c) => jitterTree(c, rnd)) };
  }
  const base = node.value ?? 10;
  return { ...node, value: Math.max(10, Math.round(base * (0.68 + rnd() * 0.64))) };
}

/** 产品线收入（矩形树图，万元）: 3-level nested hierarchy for drill-down. */
export function productRevenue(seed = 1): HierarchyDatum {
  const base: HierarchyDatum = {
    name: '全部产品线',
    children: [
      {
        name: '智能终端',
        children: [
          {
            name: '旗舰系列',
            children: [
              { name: 'Pro 旗舰版', value: 1420 },
              { name: 'Ultra 典藏版', value: 960 },
              { name: '标准版', value: 740 },
            ],
          },
          {
            name: '穿戴与音频',
            children: [
              { name: '智能手表', value: 520 },
              { name: '降噪耳机', value: 410 },
              { name: '智能眼镜', value: 185 },
            ],
          },
        ],
      },
      {
        name: '云与软件',
        children: [
          {
            name: '企业套件',
            children: [
              { name: '协作文档', value: 680 },
              { name: '数据看板', value: 590 },
              { name: '流程自动化', value: 360 },
            ],
          },
          {
            name: 'AI 平台',
            children: [
              { name: '模型推理', value: 780 },
              { name: '知识库检索', value: 440 },
            ],
          },
        ],
      },
      {
        name: '生态配件',
        children: [
          { name: '磁吸快充', value: 310 },
          { name: '保护壳与表带', value: 245 },
          { name: '桌面扩展坞', value: 195 },
        ],
      },
      {
        name: '政企定制',
        children: [
          { name: '私有化部署', value: 540 },
          { name: '驻场运维', value: 260 },
          { name: '合规审计', value: 170 },
        ],
      },
    ],
  };
  return seed === 1 ? base : jitterTree(base, seeded(seed));
}

/** 组织/部门构成（旭日图，人数）: 3-level org hierarchy for ring zoom. */
export function orgStructure(seed = 1): HierarchyDatum {
  const base: HierarchyDatum = {
    name: '总公司',
    children: [
      {
        name: '研发中心',
        children: [
          {
            name: '基础架构',
            children: [
              { name: '云原生', value: 46 },
              { name: '数据平台', value: 38 },
              { name: '安全合规', value: 24 },
            ],
          },
          {
            name: '应用研发',
            children: [
              { name: '前端工程', value: 52 },
              { name: '客户端', value: 44 },
              { name: '后端服务', value: 68 },
            ],
          },
          {
            name: '算法与 AI',
            children: [
              { name: '模型训练', value: 34 },
              { name: '评测对齐', value: 22 },
            ],
          },
        ],
      },
      {
        name: '商业化',
        children: [
          {
            name: '大客户销售',
            children: [
              { name: '华东区', value: 36 },
              { name: '华北区', value: 28 },
              { name: '华南区', value: 26 },
            ],
          },
          {
            name: '市场增长',
            children: [
              { name: '品牌公关', value: 18 },
              { name: '渠道投放', value: 24 },
            ],
          },
        ],
      },
      {
        name: '产品设计',
        children: [
          { name: '核心产品', value: 32 },
          { name: '体验设计', value: 26 },
          { name: '用户研究', value: 14 },
        ],
      },
      {
        name: '运营支持',
        children: [
          { name: '客户成功', value: 42 },
          { name: '人力行政', value: 22 },
          { name: '财务法务', value: 18 },
        ],
      },
    ],
  };
  return seed === 1 ? base : jitterTree(base, seeded(seed));
}

/** 人物关系（关系网络图）: collaborative team/character network across 4 groups. */
export function characterNetwork(seed = 1): NetworkData {
  const rnd = seeded(seed);
  const w = (base: number) =>
    seed === 1 ? base : Math.max(3, Math.round(base * (0.7 + rnd() * 0.6)));
  const nodes = [
    { id: 'lin', name: '林致远', group: '核心决策', weight: w(28), note: '项目总负责人' },
    { id: 'su', name: '苏婉清', group: '核心决策', weight: w(24), note: '产品总监' },
    { id: 'chen', name: '陈景行', group: '核心决策', weight: w(22), note: '技术架构师' },
    { id: 'zhou', name: '周明轩', group: '产品研发', weight: w(18), note: '前端负责人' },
    { id: 'xu', name: '许嘉禾', group: '产品研发', weight: w(17), note: '视觉设计' },
    { id: 'he', name: '何思源', group: '产品研发', weight: w(16), note: '数据工程' },
    { id: 'luo', name: '罗知微', group: '产品研发', weight: w(15), note: '算法研发' },
    { id: 'tang', name: '唐沛然', group: '产品研发', weight: w(14), note: '测试架构' },
    { id: 'song', name: '宋清和', group: '产品研发', weight: w(13), note: '交互设计' },
    { id: 'wu', name: '吴承安', group: '产品研发', weight: w(12), note: '后端开发' },
    { id: 'shen', name: '沈若曦', group: '市场增长', weight: w(19), note: '增长负责人' },
    { id: 'gu', name: '顾北辰', group: '市场增长', weight: w(15), note: '渠道合作' },
    { id: 'ye', name: '叶青岚', group: '市场增长', weight: w(14), note: '品牌内容' },
    { id: 'han', name: '韩牧之', group: '市场增长', weight: w(13), note: '大客户销售' },
    { id: 'bai', name: '白露薇', group: '市场增长', weight: w(12), note: '用户运营' },
    { id: 'liang', name: '梁书白', group: '外部伙伴', weight: w(16), note: '云服务顾问' },
    { id: 'qiao', name: '乔木森', group: '外部伙伴', weight: w(14), note: '设计工作室' },
    { id: 'jiang', name: '江映雪', group: '外部伙伴', weight: w(13), note: '行业媒体' },
    { id: 'du', name: '杜衡之', group: '外部伙伴', weight: w(11), note: '合规审计' },
    { id: 'fang', name: '方见山', group: '外部伙伴', weight: w(11), note: '生态渠道' },
  ];
  const links = [
    { source: 'lin', target: 'su', weight: 5 },
    { source: 'lin', target: 'chen', weight: 5 },
    { source: 'lin', target: 'shen', weight: 4 },
    { source: 'lin', target: 'liang', weight: 3 },
    { source: 'lin', target: 'du', weight: 2 },
    { source: 'su', target: 'chen', weight: 4 },
    { source: 'su', target: 'xu', weight: 4 },
    { source: 'su', target: 'song', weight: 4 },
    { source: 'su', target: 'zhou', weight: 3 },
    { source: 'su', target: 'shen', weight: 3 },
    { source: 'su', target: 'qiao', weight: 2 },
    { source: 'chen', target: 'zhou', weight: 4 },
    { source: 'chen', target: 'he', weight: 4 },
    { source: 'chen', target: 'luo', weight: 4 },
    { source: 'chen', target: 'wu', weight: 3 },
    { source: 'chen', target: 'tang', weight: 3 },
    { source: 'chen', target: 'liang', weight: 4 },
    { source: 'zhou', target: 'xu', weight: 4 },
    { source: 'zhou', target: 'song', weight: 3 },
    { source: 'zhou', target: 'tang', weight: 3 },
    { source: 'zhou', target: 'wu', weight: 3 },
    { source: 'he', target: 'luo', weight: 4 },
    { source: 'he', target: 'wu', weight: 3 },
    { source: 'luo', target: 'tang', weight: 2 },
    { source: 'xu', target: 'song', weight: 4 },
    { source: 'xu', target: 'qiao', weight: 3 },
    { source: 'xu', target: 'ye', weight: 2 },
    { source: 'shen', target: 'gu', weight: 4 },
    { source: 'shen', target: 'ye', weight: 4 },
    { source: 'shen', target: 'han', weight: 4 },
    { source: 'shen', target: 'bai', weight: 3 },
    { source: 'shen', target: 'jiang', weight: 3 },
    { source: 'gu', target: 'han', weight: 3 },
    { source: 'gu', target: 'fang', weight: 4 },
    { source: 'ye', target: 'bai', weight: 3 },
    { source: 'ye', target: 'jiang', weight: 3 },
    { source: 'han', target: 'fang', weight: 3 },
    { source: 'han', target: 'du', weight: 2 },
    { source: 'bai', target: 'song', weight: 2 },
  ];
  return { nodes, links };
}

/** 500-node / 1,000-link clustered community network for the performance stress story. */
export function largeNetwork(nodeCount = 500, linkCount = 1000, seed = 99): NetworkData {
  const rnd = seeded(seed);
  const groups = ['核心域', '研发域', '数据域', '增长域', '运营域', '安全域', '生态域'];
  const gCount = groups.length;
  const nodes = Array.from({ length: nodeCount }, (_, i) => {
    const g = i % gCount;
    const isHub = i < gCount * 3;
    return {
      id: `n${i}`,
      name: isHub ? `${groups[g]}枢纽 ${i + 1}` : `节点 ${i + 1}`,
      group: groups[g]!,
      weight: isHub ? Math.round(18 + rnd() * 20) : Math.round(2 + rnd() * 10),
    };
  });
  const seen = new Set<string>();
  const links: { source: string; target: string; weight: number }[] = [];
  const addLink = (a: number, b: number) => {
    if (a === b) return false;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const key = `${lo}:${hi}`;
    if (seen.has(key)) return false;
    seen.add(key);
    links.push({ source: `n${lo}`, target: `n${hi}`, weight: 1 + Math.floor(rnd() * 3) });
    return true;
  };
  // Connect every node to a hub in its own group first so the graph is well-structured
  for (let i = gCount; i < nodeCount && links.length < linkCount; i++) {
    const hub = (i % gCount) + gCount * Math.floor(rnd() * 2);
    addLink(i, hub < nodeCount ? hub : i % gCount);
  }
  // Add intra-group and cross-group links up to linkCount
  let guard = 0;
  while (links.length < linkCount && guard++ < linkCount * 10) {
    const a = Math.floor(rnd() * nodeCount);
    const sameGroup = rnd() < 0.72;
    let b: number;
    if (sameGroup) {
      const g = a % gCount;
      const k = Math.floor(rnd() * Math.floor(nodeCount / gCount));
      b = Math.min(nodeCount - 1, k * gCount + g);
    } else {
      b = Math.floor(rnd() * nodeCount);
    }
    addLink(a, b);
  }
  return { nodes, links };
}

const BASE_HOT_WORDS: readonly [string, number, string][] = [
  ['智能体', 980, '人工智能'],
  ['多模态', 890, '人工智能'],
  ['数据可视化', 840, '产品体验'],
  ['大模型', 780, '人工智能'],
  ['实时数仓', 710, '数据基建'],
  ['知识图谱', 665, '数据基建'],
  ['流式推理', 640, '人工智能'],
  ['云原生', 610, '数据基建'],
  ['交互设计', 585, '产品体验'],
  ['低代码', 560, '工程效率'],
  ['算力调度', 540, '数据基建'],
  ['检索增强', 520, '人工智能'],
  ['零拷贝', 495, '工程效率'],
  ['增长飞轮', 475, '商业增长'],
  ['私有化部署', 460, '商业增长'],
  ['设计系统', 445, '产品体验'],
  ['精细运营', 430, '商业增长'],
  ['自动化测试', 415, '工程效率'],
  ['可观测性', 400, '数据基建'],
  ['隐私计算', 385, '安全合规'],
  ['组件化', 370, '工程效率'],
  ['用户留存', 355, '商业增长'],
  ['语义搜索', 340, '人工智能'],
  ['灰度发布', 325, '工程效率'],
  ['冷启动', 310, '商业增长'],
  ['指标体系', 298, '数据基建'],
  ['提示词工程', 286, '人工智能'],
  ['无障碍访问', 274, '产品体验'],
  ['响应速度', 262, '产品体验'],
  ['安全审计', 250, '安全合规'],
  ['弹性扩容', 238, '数据基建'],
  ['转化漏斗', 226, '商业增长'],
  ['暗色模式', 214, '产品体验'],
  ['微服务', 202, '工程效率'],
  ['权限治理', 190, '安全合规'],
  ['微前端', 178, '工程效率'],
  ['容灾备份', 166, '安全合规'],
  ['动态规划', 154, '工程效率'],
  ['客户成功', 142, '商业增长'],
  ['合规评测', 130, '安全合规'],
];

/** 热词（词云）: 40 realistic Chinese industry terms. */
export function hotWords(seed = 1): WordInput[] {
  const rnd = seeded(seed);
  return BASE_HOT_WORDS.map(([text, value, category]) => ({
    text,
    value: seed === 1 ? value : Math.max(60, Math.round(value * (0.65 + rnd() * 0.7))),
    category,
  }));
}

/** 200-word Chinese stress dataset for WordCloud performance testing. */
export function largeWordCloud(count = 200, seed = 73): WordInput[] {
  const rnd = seeded(seed);
  const prefixes = [
    '智能',
    '云端',
    '实时',
    '多维',
    '高效',
    '柔性',
    '全链路',
    '协同',
    '开放',
    '敏捷',
    '精准',
    '动态',
    '安全',
    '轻量',
    '全景',
  ];
  const stems = [
    '分析',
    '引擎',
    '调度',
    '编排',
    '洞察',
    '治理',
    '链路',
    '模型',
    '看板',
    '架构',
    '底座',
    '网关',
    '检索',
    '计算',
    '服务',
    '终端',
    '生态',
    '体验',
  ];
  const cats = ['人工智能', '数据基建', '工程效率', '产品体验', '商业增长', '安全合规'];
  const out: WordInput[] = BASE_HOT_WORDS.map(([text, value, category]) => ({
    text,
    value: Math.round(value * (0.85 + rnd() * 0.3)),
    category,
  }));
  const seen = new Set(out.map((w) => w.text));
  let p = 0;
  while (out.length < count && p < 2000) {
    const word = `${prefixes[p % prefixes.length]}${stems[Math.floor(p / prefixes.length) % stems.length]}`;
    p++;
    if (seen.has(word)) continue;
    seen.add(word);
    const decay = Math.max(
      24,
      Math.round(420 * Math.pow(0.985, out.length) * (0.75 + rnd() * 0.5)),
    );
    out.push({ text: word, value: decay, category: cats[out.length % cats.length]! });
  }
  return out;
}

/* ---------- batch 5: MapChart sample datasets ---------- */

const BASE_CHINA_SALES: readonly (readonly [string, number])[] = [
  ['广东', 1860],
  ['江苏', 1640],
  ['浙江', 1520],
  ['上海', 1480],
  ['北京', 1410],
  ['山东', 1180],
  ['四川', 1050],
  ['福建', 960],
  ['湖北', 910],
  ['河南', 870],
  ['湖南', 820],
  ['安徽', 760],
  ['重庆', 720],
  ['河北', 690],
  ['陕西', 640],
  ['天津', 610],
  ['辽宁', 580],
  ['江西', 540],
  ['广西', 490],
  ['云南', 460],
  ['山西', 430],
  ['贵州', 410],
  ['黑龙江', 380],
  ['吉林', 350],
  ['内蒙古', 340],
  ['新疆', 310],
  ['甘肃', 270],
  ['海南', 260],
  ['宁夏', 190],
  ['青海', 145],
  ['西藏', 110],
  ['香港', 780],
  ['台湾', 690],
  ['澳门', 240],
];

/** 各省年度销售额（万元）for China MapChart Playground & Overview. */
export function chinaProvinceSales(seed = 1): MapDatum[] {
  const rnd = seeded(seed);
  return BASE_CHINA_SALES.map(([name, value]) => ({
    name,
    value: seed === 1 ? value : Math.max(60, Math.round(value * (0.62 + rnd() * 0.72))),
  }));
}

const BASE_WORLD_REVENUE: readonly (readonly [string, number])[] = [
  ['CN', 4820],
  ['US', 4360],
  ['JP', 2140],
  ['DE', 1980],
  ['GB', 1760],
  ['FR', 1520],
  ['KR', 1460],
  ['AU', 1240],
  ['CA', 1180],
  ['IN', 1120],
  ['NL', 980],
  ['CH', 920],
  ['IT', 890],
  ['ES', 840],
  ['BR', 790],
  ['MX', 680],
  ['AE', 640],
  ['ID', 610],
  ['TH', 560],
  ['MY', 520],
  ['VN', 490],
  ['SE', 470],
  ['PL', 450],
  ['SA', 440],
  ['TR', 410],
  ['BE', 380],
  ['AT', 360],
  ['NO', 340],
  ['NZ', 310],
  ['IE', 295],
  ['ZA', 270],
  ['CL', 245],
  ['AR', 230],
  ['PH', 220],
  ['EG', 195],
  ['CO', 180],
  ['KZ', 165],
  ['PT', 160],
  ['FI', 155],
  ['DK', 150],
  ['CZ', 140],
  ['GR', 125],
  ['RU', 510],
];

/** 全球区域年度营收（万美元）for World MapChart story. */
export function worldRevenue(seed = 1): MapDatum[] {
  const rnd = seeded(seed);
  return BASE_WORLD_REVENUE.map(([id, value]) => ({
    id,
    value: seed === 1 ? value : Math.max(80, Math.round(value * (0.65 + rnd() * 0.7))),
  }));
}

/** 中国主要枢纽城市标记点（物流/航线网络）。 */
export const CHINA_HUB_MARKERS: readonly MapMarker[] = [
  { id: 'sh', name: '上海', coordinates: [121.47, 31.23], value: 980, group: '核心枢纽' },
  { id: 'bj', name: '北京', coordinates: [116.4, 39.9], value: 910, group: '核心枢纽' },
  { id: 'sz', name: '深圳', coordinates: [114.06, 22.54], value: 860, group: '核心枢纽' },
  { id: 'cd', name: '成都', coordinates: [104.07, 30.67], value: 640, group: '区域枢纽' },
  { id: 'wh', name: '武汉', coordinates: [114.3, 30.6], value: 580, group: '区域枢纽' },
  { id: 'xa', name: '西安', coordinates: [108.94, 34.26], value: 520, group: '区域枢纽' },
  { id: 'sy', name: '沈阳', coordinates: [123.43, 41.8], value: 410, group: '区域枢纽' },
  { id: 'km', name: '昆明', coordinates: [102.83, 24.88], value: 360, group: '节点城市' },
  { id: 'ur', name: '乌鲁木齐', coordinates: [87.62, 43.82], value: 290, group: '节点城市' },
];

/** 中国核心物流/航线连接弧线。 */
export const CHINA_HUB_ROUTES: readonly MapRoute[] = [
  {
    id: 'sh-bj',
    from: [121.47, 31.23],
    to: [116.4, 39.9],
    fromName: '上海',
    toName: '北京',
    value: 92,
  },
  {
    id: 'sh-sz',
    from: [121.47, 31.23],
    to: [114.06, 22.54],
    fromName: '上海',
    toName: '深圳',
    value: 88,
  },
  {
    id: 'bj-sz',
    from: [116.4, 39.9],
    to: [114.06, 22.54],
    fromName: '北京',
    toName: '深圳',
    value: 82,
  },
  {
    id: 'sh-cd',
    from: [121.47, 31.23],
    to: [104.07, 30.67],
    fromName: '上海',
    toName: '成都',
    value: 74,
  },
  {
    id: 'bj-cd',
    from: [116.4, 39.9],
    to: [104.07, 30.67],
    fromName: '北京',
    toName: '成都',
    value: 68,
  },
  {
    id: 'sz-cd',
    from: [114.06, 22.54],
    to: [104.07, 30.67],
    fromName: '深圳',
    toName: '成都',
    value: 64,
  },
  {
    id: 'sh-wh',
    from: [121.47, 31.23],
    to: [114.3, 30.6],
    fromName: '上海',
    toName: '武汉',
    value: 70,
  },
  {
    id: 'bj-xa',
    from: [116.4, 39.9],
    to: [108.94, 34.26],
    fromName: '北京',
    toName: '西安',
    value: 58,
  },
  {
    id: 'bj-sy',
    from: [116.4, 39.9],
    to: [123.43, 41.8],
    fromName: '北京',
    toName: '沈阳',
    value: 54,
  },
  {
    id: 'cd-km',
    from: [104.07, 30.67],
    to: [102.83, 24.88],
    fromName: '成都',
    toName: '昆明',
    value: 46,
  },
  {
    id: 'xa-ur',
    from: [108.94, 34.26],
    to: [87.62, 43.82],
    fromName: '西安',
    toName: '乌鲁木齐',
    value: 42,
  },
];
