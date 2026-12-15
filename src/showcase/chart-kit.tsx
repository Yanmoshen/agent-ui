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
