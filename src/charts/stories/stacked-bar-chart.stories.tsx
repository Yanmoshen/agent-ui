import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  CHANNELS,
  CHANNEL_SERIES,
  ChartExamples,
  ChartPlayground,
  REGIONS,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { StackedBarChart, type StackedBarChartProps } from '../stacked-bar-chart';

const SERIES3 = CHANNEL_SERIES.slice(0, 3);

const meta = {
  title: 'Charts/StackedBarChart',
  component: StackedBarChart,
  parameters: {
    docs: {
      description: {
        component:
          '堆叠柱状图：一个类别一根柱子，各系列分段叠起来，段与段之间留一道细缝，最上面一段圆角并带细高光；normalize 切换 100% 模式看占比。悬停压暗其他柱子，提示框标题是“季度 · 合计”。',
      },
    },
  },
  args: {
    data: CHANNELS,
    x: '季度',
    series: SERIES3,
    title: '各季度渠道销售',
    description: '万元',
    normalize: false,
    height: 240,
    barRadius: 4,
    segmentGap: 1.2,
    bandPadding: 0.46,
    maxBarWidth: 56,
    sheen: true,
    sheenOpacity: 0.35,
    riseMs: 750,
    riseDelay: 120,
    stagger: 90,
    overshoot: 1.04,
    dim: true,
    valueLabels: false,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    normalize: { control: 'boolean' },
    barRadius: range(0, 16, 0.5),
    segmentGap: range(0, 6, 0.2),
    bandPadding: range(0, 0.9, 0.02),
    maxBarWidth: range(4, 120, 1),
    sheenOpacity: range(0, 1, 0.05),
    riseMs: range(0, 3000, 50),
    riseDelay: range(0, 2000, 10),
    stagger: range(0, 400, 5),
    overshoot: range(1, 1.3, 0.01),
  },
  render: (args) => (
    <ChartPlayground
      initial={CHANNELS}
      next={(d) => jitter(d)}
      hint="打开 normalize 看 100% 模式。"
    >
      {(rows, playKey) => <StackedBarChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<StackedBarChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Four channels with totals on top, the same in 100%, regions this year vs last. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <StackedBarChart
            title="渠道销售 · 柱顶合计"
            description="万元"
            data={CHANNELS}
            x="季度"
            series={CHANNEL_SERIES}
            valueLabels
          />
          <StackedBarChart
            title="渠道占比 · 100%"
            data={CHANNELS}
            x="季度"
            series={CHANNEL_SERIES}
            normalize
          />
          <StackedBarChart
            title="各地区两年营收"
            description="万元"
            data={REGIONS}
            x="地区"
            series={[
              { key: '去年', color: 'var(--aui-chart-5)' },
              { key: '营收', name: '今年', color: 'var(--aui-chart-1)' },
            ]}
            valueFormat={{ abbreviate: 'auto' }}
          />
        </>
      )}
    </ChartExamples>
  ),
};
