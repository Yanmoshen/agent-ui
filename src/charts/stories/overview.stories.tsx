import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { Shuffle } from 'lucide-react';
import { Button } from '../../components/button/button';
import { ReplayButton } from '../../showcase/effects-kit';
import {
  CHANNELS,
  CHANNEL_SERIES,
  DAILY,
  DAY_LABELS,
  Kpi,
  MARGIN,
  MONTHLY,
  PROFIT_SERIES,
  REGIONS,
  jitter,
} from '../../showcase/chart-kit';
import { formatPercent } from '../core/format';
import {
  AreaChart,
  BarChart,
  ComboChart,
  HorizontalBarChart,
  LineChart,
  SparkBar,
  Sparkline,
  StackedAreaChart,
  StackedBarChart,
} from '../index';

const meta = {
  title: 'Charts/Overview',
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '九种基础图表放在一张经营看板上：指标卡里的迷你趋势线和迷你柱状，折线、柱线组合、堆叠柱状、横向条形、面积、百分比堆叠面积和分组柱状。用工具栏切换亮色/暗色；“随机更新数据”看所有图表从旧值平滑过渡到新值。',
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
    </div>
  );
}

export const Overview: Story = {
  render: () => <Dashboard />,
};
