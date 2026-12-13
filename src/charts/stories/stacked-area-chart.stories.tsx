import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  CHANNELS,
  CHANNEL_SERIES,
  ChartExamples,
  ChartPlayground,
  MONTHS,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { StackedAreaChart, type StackedAreaChartProps } from '../stacked-area-chart';

const traffic = MONTHS.map((月份, i) => ({
  月份,
  搜索: 32 + i * 2 + (i % 3),
  社交: 18 + i * 1.6,
  直接访问: 22 + (i % 4) * 2,
  广告: 10 + Math.round(Math.sin(i / 2) * 4 + 6),
}));
const SERIES = [{ key: '搜索' }, { key: '社交' }, { key: '直接访问' }, { key: '广告' }];

const meta = {
  title: 'Charts/StackedAreaChart',
  component: StackedAreaChart,
  parameters: {
    docs: {
      description: {
        component:
          '堆叠面积图：系列一层层叠起来，看总量和构成；normalize 切换成 100% 模式，看每个月各部分的占比。点图例隐藏一层时，上面的层平滑落下来补位；提示框标题带合计（100% 模式还显示占比）。',
      },
    },
  },
  args: {
    data: traffic,
    x: '月份',
    series: SERIES,
    title: '各渠道访问量',
    description: '万次',
    normalize: false,
    curve: 'smooth',
    height: 260,
    strokeWidth: 1.6,
    primaryWidth: 2.2,
    drawMs: 1100,
    stagger: 90,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    normalize: { control: 'boolean' },
    curve: { control: 'inline-radio', options: ['smooth', 'straight', 'step'] },
    strokeWidth: range(0.5, 6, 0.1),
    primaryWidth: range(0.5, 6, 0.1),
    drawMs: range(0, 4000, 50),
    stagger: range(0, 600, 10),
  },
  render: (args) => (
    <ChartPlayground initial={traffic} next={(d) => jitter(d)} hint="打开 normalize 看 100% 模式。">
      {(rows, playKey) => <StackedAreaChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<StackedAreaChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Channel sales stacked and in 100% mode. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <StackedAreaChart
            title="各季度渠道销售"
            description="万元"
            data={CHANNELS}
            x="季度"
            series={CHANNEL_SERIES}
          />
          <StackedAreaChart
            title="渠道占比 · 100%"
            data={CHANNELS}
            x="季度"
            series={CHANNEL_SERIES}
            normalize
            curve="straight"
          />
        </>
      )}
    </ChartExamples>
  ),
};
