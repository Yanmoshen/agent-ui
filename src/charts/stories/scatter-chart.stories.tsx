import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  nextSeed,
  orderCloud,
  range,
  storeRepeat,
} from '../../showcase/chart-kit';
import { ScatterChart, type ScatterChartProps } from '../scatter-chart';

const data = storeRepeat();
const cloud = orderCloud();

const meta = {
  title: 'Charts/ScatterChart',
  component: ScatterChart,
  parameters: {
    docs: {
      description: {
        component:
          '散点图：两个数值轴，每行数据一个点，按字段分成多个系列，各有颜色和形状（圆、菱形、三角、方、十字），第一个系列是金箔。点从左到右依次弹入。悬停用四叉树在二维里找最近的点，只有一个监听，一万个点也顺滑；方向键从左到右逐点查看。可以加趋势线（标 R²），也可以开启框选放大。',
      },
    },
  },
  args: {
    data,
    x: '客单价',
    y: '复购率',
    groupKey: '城市级别',
    labelKey: '门店',
    title: '门店客单价与会员复购率',
    xTitle: '客单价（元）',
    yTitle: '复购率（%）',
    height: 300,
    pointRadius: 4.6,
    pointOpacity: 0.9,
    rimWidth: 1,
    foil: true,
    glow: true,
    glowOpacity: 0.4,
    glowBlur: 3,
    trend: 'each',
    trendWidth: 1.8,
    trendDash: '6 5',
    trendLabel: true,
    trendMs: 900,
    brush: true,
    crosshair: true,
    hoverRadius: 36,
    popMs: 460,
    popDelay: 120,
    popSpread: 620,
    overshoot: 1.22,
    axisTitles: true,
    grid: true,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    trend: { control: 'inline-radio', options: [false, 'each', 'all'] },
    pointRadius: range(1.5, 12, 0.1),
    pointOpacity: range(0.1, 1, 0.05),
    rimWidth: range(0, 4, 0.1),
    glowOpacity: range(0, 1, 0.05),
    glowBlur: range(0, 12, 0.5),
    trendWidth: range(0.5, 5, 0.1),
    trendMs: range(0, 3000, 50),
    hoverRadius: range(4, 200, 2),
    popMs: range(0, 2000, 20),
    popDelay: range(0, 2000, 10),
    popSpread: range(0, 3000, 20),
    overshoot: range(1, 1.8, 0.02),
    popLimit: range(0, 2000, 50),
    xTickCount: range(2, 12, 1),
  },
  render: (args) => (
    <ChartPlayground
      initial={data}
      next={() => storeRepeat(nextSeed())}
      hint="拖出一个矩形放大，点“还原”缩回；聚焦后按 ← → 逐点查看。"
    >
      {(rows, playKey) => <ScatterChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<ScatterChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** One series with an overall trend, small solid points without a rim, own symbols. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <ScatterChart
            title="广告投入与新增客户 · 总趋势"
            data={Array.from({ length: 36 }, (_, i) => ({
              投入: 8 + i * 1.7,
              新增: Math.round(60 + i * 9.5 + Math.sin(i * 2.3) * 42),
            }))}
            x="投入"
            y="新增"
            xTitle="投入（万元）"
            yTitle="新增客户"
            trend="all"
            height={260}
          />
          <ScatterChart
            title="门店面积与坪效 · 自定义符号"
            data={storeRepeat(77).map((r, i) => ({
              ...r,
              面积: 80 + ((i * 37) % 260),
              坪效: Math.round(60 + r.客单价 * 0.35 - ((i * 37) % 260) * 0.08),
            }))}
            x="面积"
            y="坪效"
            groupKey="城市级别"
            labelKey="门店"
            xTitle="面积（㎡）"
            yTitle="坪效（元/㎡）"
            series={[
              { key: '一线城市', symbol: 'diamond' },
              { key: '新一线', symbol: 'circle', color: 'var(--aui-chart-4)' },
              { key: '二线城市', symbol: 'cross', color: 'var(--aui-chart-6)' },
            ]}
            pointRadius={4}
            height={260}
          />
        </>
      )}
    </ChartExamples>
  ),
};

/** 10,000 points: a dozen paths, the nearest point from a quadtree. */
export const LargeData: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartPlayground
      initial={cloud}
      next={() => orderCloud(10_000, nextSeed())}
      hint="10,000 个点：合并成少量路径，分层淡入；悬停用四叉树找最近的点。"
    >
      {(rows, playKey) => (
        <ScatterChart
          title="停留时长与订单金额"
          description="10,000 单"
          data={rows}
          x="停留时长"
          y="订单金额"
          groupKey="渠道"
          xTitle="停留时长（分钟）"
          yTitle="订单金额（元）"
          pointRadius={1.7}
          trend="each"
          brush
          height={320}
          playKey={playKey}
        />
      )}
    </ChartPlayground>
  ),
};
