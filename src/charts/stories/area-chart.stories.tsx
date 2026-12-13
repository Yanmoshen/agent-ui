import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  DAILY,
  DAY_LABELS,
  MONTHLY,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { AreaChart, type AreaChartProps } from '../area-chart';

const data = MONTHLY.map(({ 月份, 营收, 成本 }) => ({ 月份, 营收, 成本 }));

const meta = {
  title: 'Charts/AreaChart',
  component: AreaChart,
  parameters: {
    docs: {
      description: {
        component:
          '面积图：每条线下面一层同色渐隐的面积，第一条是金箔线加金色面积和柔光。入场时连同面积一起从左往右展开；悬停有十字线、圆环和提示框，图例可以开关某个系列。',
      },
    },
  },
  args: {
    data,
    x: '月份',
    series: [{ key: '营收' }, { key: '成本' }],
    title: '月度营收与成本',
    description: '万元',
    curve: 'smooth',
    markers: 'none',
    height: 240,
    areaOpacity: 0.32,
    strokeWidth: 1.8,
    primaryWidth: 2.6,
    glow: true,
    foil: true,
    drawMs: 1100,
    stagger: 90,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    curve: { control: 'inline-radio', options: ['smooth', 'straight', 'step'] },
    markers: { control: 'inline-radio', options: ['none', 'end', 'all'] },
    areaOpacity: range(0, 1, 0.02),
    strokeWidth: range(0.5, 6, 0.1),
    primaryWidth: range(0.5, 6, 0.1),
    drawMs: range(0, 4000, 50),
    stagger: range(0, 600, 10),
  },
  render: (args) => (
    <ChartPlayground initial={data} next={(d) => jitter(d)}>
      {(rows, playKey) => <AreaChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<AreaChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Daily actives, a single small area, three series in straight lines. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <AreaChart
            title="近两周日活"
            description="万人"
            data={DAILY.map((v, i) => ({ 日期: DAY_LABELS[i]!.replace('12月', ''), 日活: v }))}
            x="日期"
            series={[{ key: '日活' }]}
            markers="end"
          />
          <AreaChart
            title="营收、成本、利润 · 直线"
            description="万元"
            data={MONTHLY}
            x="月份"
            series={[{ key: '营收' }, { key: '成本' }, { key: '利润' }]}
            curve="straight"
            areaOpacity={0.24}
          />
          <AreaChart
            title="小卡片 · 无坐标网格"
            data={MONTHLY}
            x="月份"
            series={[{ key: '利润' }]}
            grid={false}
            height={150}
            markers="end"
          />
        </>
      )}
    </ChartExamples>
  ),
};
