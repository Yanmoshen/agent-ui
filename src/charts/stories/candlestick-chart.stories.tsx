import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  nextSeed,
  range,
  stockCandles,
} from '../../showcase/chart-kit';
import { CandlestickChart, type CandlestickChartProps } from '../candlestick-chart';

const initial = stockCandles(56, 11);
const large = stockCandles(2000, 31);

const meta = {
  title: 'Charts/CandlestickChart',
  component: CandlestickChart,
  parameters: {
    docs: {
      description: {
        component:
          'K 线图：OHLC 蜡烛图，默认中国惯例（红涨绿跌，采用柔和酒红与墨绿而非刺眼纯红绿），下方配成交量柱，叠加可配置均线（MA5/10/20，MA5 为金箔），十字线配牛皮纸 OHLC 提示框，支持 X 轴滚轮缩放与拖拽平移。蜡烛与均线绘于离屏画布，2,000 根 K 线缩放拖拽同样流畅。',
      },
    },
  },
  args: {
    data: initial,
    title: '金箔科技 · 日 K 线',
    description: '元 / 股',
    convention: 'cn',
    ma: [5, 10, 20],
    maWidth: 1.4,
    volume: true,
    volumeRatio: 0.22,
    volumeGap: 16,
    volumeOpacity: 0.52,
    candleRatio: 0.66,
    wickWidth: 1.2,
    hollowUp: false,
    zoom: true,
    minVisible: 12,
    height: 320,
    grid: true,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    convention: { control: 'inline-radio', options: ['cn', 'intl'] },
    ma: { control: false },
    maColors: { control: false },
    volumeFormat: { control: false },
    maWidth: range(0.6, 3.5, 0.2),
    volumeRatio: range(0.12, 0.4, 0.02),
    volumeGap: range(6, 32, 2),
    volumeOpacity: range(0.15, 1, 0.05),
    candleRatio: range(0.25, 0.92, 0.04),
    wickWidth: range(0.6, 3, 0.2),
    minVisible: range(6, 60, 2),
    enterMs: range(0, 2000, 50),
  },
  render: (args) => (
    <ChartPlayground
      initial={initial}
      next={() => stockCandles(56, nextSeed())}
      hint="在图表上滚动滚轮缩放周期、左右拖拽平移；点击图例开关 MA 均线与成交量。"
    >
      {(rows, playKey) => <CandlestickChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<CandlestickChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** International convention (green up / red down) and hollow rising candles without volume. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <CandlestickChart
            title="海外指数 · 绿涨红跌（国际惯例）"
            description="USD"
            data={stockCandles(48, 23)}
            convention="intl"
            ma={[5, 20]}
            height={280}
          />
          <CandlestickChart
            title="空心阳线 · 精简价格视图"
            description="无成交量"
            data={stockCandles(44, 37)}
            hollowUp
            volume={false}
            ma={[5, 10]}
            height={280}
          />
        </>
      )}
    </ChartExamples>
  ),
};

/** 2,000 candles stress test: smooth wheel zoom and drag pan on Canvas. */
export const LargeData: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartPlayground
      initial={large}
      next={() => stockCandles(2000, nextSeed())}
      hint="2,000 根日 K 线：滚轮缩放、拖拽平移均在画布上逐帧重绘，无长任务。"
    >
      {(rows, playKey) => (
        <CandlestickChart
          title="八年历史日线 · 压测"
          description="2,000 个交易日"
          data={rows}
          initialVisible={180}
          height={330}
          playKey={playKey}
        />
      )}
    </ChartPlayground>
  ),
};
