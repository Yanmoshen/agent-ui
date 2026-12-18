import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { Shuffle } from 'lucide-react';
import { Button } from '../../components/button/button';
import { ReplayButton } from '../../showcase/effects-kit';
import {
  AD_CHANNELS,
  CHANNEL_SHARE,
  CHINA_HUB_MARKERS,
  CHINA_HUB_ROUTES,
  CITY_SALES,
  GAUGE_BANDS,
  MONTHLY_ORDERS,
  ORDER_SERIES,
  PRODUCT_MIX,
  SATISFACTION,
  SATISFACTION_SERIES,
  CHANNELS,
  CHANNEL_SERIES,
  DAILY,
  DAY_LABELS,
  KPI_ROWS,
  Kpi,
  MARGIN,
  MONTHLY,
  PROFIT_BRIDGE,
  PROFIT_SERIES,
  REGIONS,
  SHOP_FUNNEL,
  budgetFlow,
  characterNetwork,
  chinaProvinceSales,
  dailyActive,
  footfall,
  hotWords,
  jitter,
  nextFunnel,
  nextKpis,
  nextSeed,
  orderValues,
  orgStructure,
  productRevenue,
  projectSchedule,
  randomBetween,
  stockCandles,
  storeRepeat,
  storeSales,
  worldRevenue,
} from '../../showcase/chart-kit';
import { formatPercent } from '../core/format';
import { MapChart } from '../map';
import { chinaMap } from '../map/china';
import { worldMap } from '../map/world';
import {
  AreaChart,
  BarChart,
  BoxPlotChart,
  BubbleChart,
  BulletChart,
  CalendarHeatmap,
  CandlestickChart,
  ComboChart,
  DonutChart,
  FunnelChart,
  GanttChart,
  GaugeChart,
  HeatmapChart,
  HistogramChart,
  HorizontalBarChart,
  LineChart,
  LiquidFillChart,
  NetworkGraph,
  PieChart,
  PolarBarChart,
  RadarChart,
  RoseChart,
  SankeyChart,
  ScatterChart,
  SparkBar,
  Sparkline,
  StackedAreaChart,
  StackedBarChart,
  SunburstChart,
  TreemapChart,
  WaterfallChart,
  WordCloud,
} from '../index';

const meta = {
  title: 'Charts/Overview',
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '三十三种图表放在一张经营看板上：指标卡里的迷你趋势线和迷你柱状，折线、柱线组合、堆叠柱状、横向条形、面积、百分比堆叠面积和分组柱状；“占比与达成”一栏是环形、饼图、玫瑰图、雷达、极坐标柱状、仪表盘和水球图；“分布与流程”一栏是热力日历、散点、气泡、漏斗、瀑布、子弹、热力图、箱线和直方图；“复杂与层级”一栏是甘特、K 线、桑基、矩形树图、旭日、关系网络和词云；“地理分布”一栏是中国省级与世界国家级地图图表。用工具栏切换亮色/暗色；“随机更新数据”看所有图表从旧值平滑过渡到新值。',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const pct = (v: number) => formatPercent(v, 0);
const traffic = MONTHLY.map((r, i) => ({
  月份: r.月份,
  搜索: 32 + i * 2 + (i % 3),
  社交: 18 + i * 1.6,
  直接访问: 22 + (i % 4) * 2,
}));

const INITIAL = {
  monthly: MONTHLY,
  margin: MARGIN,
  channels: CHANNELS,
  regions: REGIONS,
  daily: DAILY,
  traffic,
  share: CHANNEL_SHARE,
  product: PRODUCT_MIX,
  city: CITY_SALES.slice(0, 8),
  satisfaction: SATISFACTION,
  orders: MONTHLY_ORDERS,
  done: 78.4,
  budget: 0.62,
  daily365: dailyActive(),
  stores: storeRepeat(),
  ads: AD_CHANNELS,
  funnel: SHOP_FUNNEL,
  bridge: PROFIT_BRIDGE,
  kpis: KPI_ROWS,
  flow: footfall(),
  sales: storeSales(),
  orderValues: orderValues(),
  schedule: projectSchedule(),
  candles: stockCandles(56, 11),
  budgetSankey: budgetFlow(),
  revenueTree: productRevenue(),
  orgTree: orgStructure(),
  network: characterNetwork(),
  words: hotWords(),
  chinaSales: chinaProvinceSales(),
  worldRev: worldRevenue(),
};

function randomize(d: typeof INITIAL): typeof INITIAL {
  return {
    monthly: jitter(d.monthly),
    margin: jitter(d.margin, 0.18, ['毛利率']).map((r) => ({
      ...r,
      毛利率: Math.round((1 - r.成本 / r.营收) * 1000) / 1000,
    })),
    channels: jitter(d.channels),
    regions: jitter(d.regions, 0.3),
    daily: d.daily.map((v) => Math.round(v * (0.8 + Math.random() * 0.4) * 10) / 10),
    traffic: jitter(d.traffic),
    share: jitter(d.share, 0.35),
    product: jitter(d.product, 0.3),
    city: jitter(d.city, 0.3),
    satisfaction: jitter(d.satisfaction, 0.1).map((r) => ({
      ...r,
      本季度: Math.min(100, r.本季度),
      上季度: Math.min(100, r.上季度),
      行业均值: Math.min(100, r.行业均值),
    })),
    orders: jitter(d.orders, 0.25),
    done: randomBetween(40, 100),
    budget: randomBetween(0.15, 0.95, 2),
    daily365: dailyActive(2026, nextSeed()),
    stores: storeRepeat(nextSeed()),
    ads: jitter(AD_CHANNELS, 0.24),
    funnel: nextFunnel(d.funnel),
    bridge: jitter(PROFIT_BRIDGE, 0.45),
    kpis: nextKpis(d.kpis),
    flow: footfall(nextSeed()),
    sales: storeSales(nextSeed()),
    orderValues: orderValues(1200, nextSeed()),
    schedule: projectSchedule(nextSeed()),
    candles: stockCandles(56, nextSeed()),
    budgetSankey: budgetFlow(nextSeed()),
    revenueTree: productRevenue(nextSeed()),
    orgTree: orgStructure(nextSeed()),
    network: characterNetwork(nextSeed()),
    words: hotWords(nextSeed()),
    chinaSales: chinaProvinceSales(nextSeed()),
    worldRev: worldRevenue(nextSeed()),
  };
}

function Dashboard() {
  const [playKey, setPlayKey] = React.useState(0);
  const [d, setD] = React.useState(INITIAL);
  const last = d.monthly[d.monthly.length - 1]!;
  return (
    <div className="flex flex-col gap-[16px] bg-page p-[24px] text-fg">
      <div className="flex flex-wrap items-center gap-[10px]">
        <h2 className="m-0 mr-auto text-[20px] font-[650]">
          经营看板{' '}
          <span className="ml-[8px] text-[13px] font-[400] text-fg-muted">2026 年 · 万元</span>
        </h2>
        <ReplayButton onClick={() => setPlayKey((k) => k + 1)} />
        <Button variant="soft" size="sm" data-chart-update="" onClick={() => setD(randomize(d))}>
          <Shuffle />
          随机更新数据
        </Button>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[16px]">
        <Kpi label="本月营收" value={`${last.营收}万`} delta="+8.3%">
          <Sparkline
            data={d.monthly.map((r) => r.营收)}
            labels={d.monthly.map((r) => r.月份)}
            name="营收"
            width={110}
            height={40}
            playKey={playKey}
          />
        </Kpi>
        <Kpi label="本月利润" value={`${last.利润}万`} delta="+11.4%">
          <Sparkline
            data={d.monthly.map((r) => r.利润)}
            labels={d.monthly.map((r) => r.月份)}
            name="利润"
            color="var(--aui-chart-2)"
            minMax
            width={110}
            height={40}
            playKey={playKey}
          />
        </Kpi>
        <Kpi label="日活跃用户" value={`${d.daily[d.daily.length - 1]}万`} delta="+4.1%">
          <SparkBar
            data={d.daily}
            labels={DAY_LABELS}
            name="日活（万）"
            width={110}
            height={40}
            playKey={playKey}
          />
        </Kpi>
        <Kpi label="退货率" value="2.4%" delta="-0.6%">
          <SparkBar
            data={[3.4, 3.1, 3.3, 3.0, 2.8, 2.9, 2.6, 2.4]}
            name="退货率（%）"
            color="var(--aui-chart-3)"
            highlight="last"
            width={110}
            height={40}
            playKey={playKey}
          />
        </Kpi>
      </div>
      <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-[1.3fr_1fr]">
        <LineChart
          title="月度营收、成本、利润"
          description="万元"
          data={d.monthly}
          x="月份"
          series={PROFIT_SERIES}
          playKey={playKey}
          height={260}
        />
        <ComboChart
          title="营收、成本与毛利率"
          description="万元 / %"
          data={d.margin}
          x="月份"
          series={[
            { key: '营收', type: 'bar' },
            { key: '成本', type: 'bar' },
            { key: '毛利率', type: 'line' },
          ]}
          rightFormat={pct}
          playKey={playKey}
          height={260}
        />
      </div>
      <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2 xl:grid-cols-3">
        <StackedBarChart
          title="各季度渠道销售"
          description="万元"
          data={d.channels}
          x="季度"
          series={CHANNEL_SERIES}
          playKey={playKey}
        />
        <HorizontalBarChart
          title="各地区营收排行"
          description="万元"
          data={d.regions}
          x="地区"
          series={[{ key: '营收' }]}
          sort="desc"
          playKey={playKey}
          height={240}
        />
        <BarChart
          title="渠道销售对比"
          description="万元"
          data={d.channels}
          x="季度"
          series={CHANNEL_SERIES.slice(0, 3)}
          playKey={playKey}
        />
        <AreaChart
          title="营收与成本"
          description="万元"
          data={d.monthly}
          x="月份"
          series={[{ key: '营收' }, { key: '成本' }]}
          playKey={playKey}
        />
        <StackedAreaChart
          title="流量来源占比"
          data={d.traffic}
          x="月份"
          series={[{ key: '搜索' }, { key: '社交' }, { key: '直接访问' }]}
          normalize
          playKey={playKey}
        />
        <StackedAreaChart
          title="流量来源"
          description="万次"
          data={d.traffic}
          x="月份"
          series={[{ key: '搜索' }, { key: '社交' }, { key: '直接访问' }]}
          playKey={playKey}
        />
      </div>
      <h3 className="m-0 mt-[4px] text-[15px] font-[600]">占比与达成</h3>
      <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2 xl:grid-cols-4">
        <DonutChart
          title="渠道销售占比"
          description="万元"
          data={d.share}
          otherThreshold={0.03}
          playKey={playKey}
        />
        <GaugeChart
          title="销售目标完成率"
          value={d.done}
          label="年度目标完成率"
          thresholds={GAUGE_BANDS}
          valueFormat={{ suffix: '%', digits: 1 }}
          playKey={playKey}
          height={250}
        />
        <LiquidFillChart
          title="年度预算执行"
          value={d.budget}
          label="预算使用"
          playKey={playKey}
          height={250}
        />
        <RadarChart
          title="客户满意度"
          description="分"
          data={d.satisfaction}
          x="维度"
          series={SATISFACTION_SERIES.slice(0, 2)}
          max={100}
          playKey={playKey}
          height={250}
        />
      </div>
      <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2 xl:grid-cols-3">
        <PieChart
          title="产品构成"
          description="万元"
          data={d.product}
          nameKey="品类"
          valueKey="销售额"
          playKey={playKey}
        />
        <RoseChart
          title="城市门店营收"
          description="万元"
          data={d.city}
          nameKey="城市"
          valueKey="营收"
          labelContent="name"
          playKey={playKey}
          height={280}
        />
        <PolarBarChart
          title="月度订单 · 渠道堆叠"
          description="千单"
          data={d.orders}
          x="月份"
          series={ORDER_SERIES}
          stacked
          playKey={playKey}
          height={280}
        />
      </div>
      <h3 className="m-0 mt-[4px] text-[15px] font-[600]">分布与流程</h3>
      <CalendarHeatmap
        title="每日活跃用户"
        description="2026 年"
        data={d.daily365}
        dateKey="日期"
        valueKey="活跃用户"
        year={2026}
        thresholds={[3000, 5000, 7000, 9000]}
        playKey={playKey}
      />
      <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-2">
        <ScatterChart
          title="门店客单价与会员复购率"
          data={d.stores}
          x="客单价"
          y="复购率"
          groupKey="城市级别"
          labelKey="门店"
          xTitle="客单价（元）"
          yTitle="复购率（%）"
          trend="each"
          playKey={playKey}
          height={300}
        />
        <BubbleChart
          title="投放渠道效率"
          data={d.ads}
          x="获客成本"
          y="转化率"
          size="成交额"
          groupKey="类型"
          labelKey="渠道"
          xTitle="获客成本（元）"
          yTitle="转化率（%）"
          sizeTitle="成交额（万元）"
          playKey={playKey}
          height={300}
        />
      </div>
      <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2 xl:grid-cols-3">
        <FunnelChart
          title="购买转化漏斗"
          description="近 30 天 · 人"
          data={d.funnel}
          playKey={playKey}
          height={280}
        />
        <WaterfallChart
          title="净利润变动"
          description="万元"
          data={d.bridge}
          finalTotal="2026 利润"
          playKey={playKey}
          height={280}
        />
        <BulletChart title="季度 KPI 完成度" data={d.kpis} playKey={playKey} height={280} />
        <HeatmapChart
          title="门店客流 · 星期与时段"
          description="人次"
          data={d.flow}
          x="时段"
          y="星期"
          valueKey="客流"
          domain={[0, 600]}
          playKey={playKey}
          height={250}
        />
        <BoxPlotChart
          title="门店日销售额分布"
          description="万元"
          data={d.sales}
          x="城市"
          series={[{ key: '日销售额' }]}
          playKey={playKey}
          height={250}
        />
        <HistogramChart
          title="订单客单价分布"
          data={d.orderValues}
          valueName="客单价（元）"
          countName="订单数"
          bins={20}
          density
          reference="median"
          playKey={playKey}
          height={250}
        />
      </div>
      <h3 className="m-0 mt-[4px] text-[15px] font-[600]">复杂与层级</h3>
      <GanttChart
        title="v2.4 版本项目排期"
        description="2026 春季迭代"
        data={d.schedule}
        today="2026-04-12"
        playKey={playKey}
      />
      <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-2">
        <CandlestickChart
          title="金箔科技 · 日 K 线"
          description="元 / 股"
          data={d.candles}
          playKey={playKey}
          height={310}
        />
        <SankeyChart
          title="年度营收与预算流向"
          description="万元"
          data={d.budgetSankey}
          playKey={playKey}
          height={310}
        />
        <TreemapChart
          title="产品线年度收入构成"
          description="万元"
          data={d.revenueTree}
          playKey={playKey}
          height={310}
        />
        <SunburstChart
          title="组织与部门人员构成"
          description="人"
          data={d.orgTree}
          playKey={playKey}
          height={310}
        />
        <NetworkGraph
          title="项目核心协作关系网络"
          description="20 人 · 39 条协作"
          data={d.network}
          playKey={playKey}
          height={330}
        />
        <WordCloud
          title="行业年度技术热词"
          description="讨论热度指数"
          data={d.words}
          playKey={playKey}
          height={330}
        />
      </div>
      <h3 className="m-0 mt-[4px] text-[15px] font-[600]">地理分布</h3>
      <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-2">
        <MapChart
          title="全国各省年度销售额与枢纽网络"
          description="万元 · 中国省级地图"
          map={chinaMap}
          data={d.chinaSales}
          valueName="销售额"
          valueFormat={{ suffix: ' 万' }}
          domain={[0, 2200]}
          markers={CHINA_HUB_MARKERS}
          routes={CHINA_HUB_ROUTES}
          playKey={playKey}
          height={360}
        />
        <MapChart
          title="全球区域业务营收分布"
          description="万美元 · 世界地图"
          map={worldMap}
          data={d.worldRev}
          valueName="营收"
          valueFormat={{ prefix: '$', suffix: ' 万' }}
          domain={[0, 5500]}
          playKey={playKey}
          height={360}
        />
      </div>
    </div>
  );
}

export const Overview: Story = {
  render: () => <Dashboard />,
};
