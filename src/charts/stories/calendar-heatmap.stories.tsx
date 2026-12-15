import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  dailyActive,
  nextSeed,
  range,
} from '../../showcase/chart-kit';
import { CalendarHeatmap, type CalendarHeatmapProps } from '../calendar-heatmap';

const data = dailyActive();
const CUTS = [3000, 5000, 7000, 9000];

const meta = {
  title: 'Charts/CalendarHeatmap',
  component: CalendarHeatmap,
  parameters: {
    docs: {
      description: {
        component:
          '热力日历：一天一格。年视图像 GitHub 那样按周从左到右、周一到周日从上到下，月份之间有细线；月视图是挂历，格子里写日期和数值。颜色分固定的几档（宣纸到金箔），没有数据的日子是空格。入场沿对角线扫过；悬停或方向键给出日期、星期和数值。',
      },
    },
  },
  args: {
    data,
    dateKey: '日期',
    valueKey: '活跃用户',
    title: '每日活跃用户',
    description: '2026 年',
    view: 'year',
    year: 2026,
    thresholds: CUTS,
    cellSize: 16,
    cellGap: 3,
    cellRadius: 3.5,
    weekStart: 1,
    months: true,
    monthLines: true,
    sweepMs: 1200,
    sweepDelay: 80,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    height: { control: false },
    thresholds: { control: 'object' },
    view: { control: 'inline-radio', options: ['year', 'month'] },
    weekStart: { control: 'inline-radio', options: [1, 0] },
    weekdays: { control: 'inline-radio', options: ['all', 'alternate', false] },
    year: range(2025, 2027, 1),
    month: range(1, 12, 1),
    levels: range(2, 9, 1),
    cellSize: range(6, 60, 1),
    cellGap: range(0, 10, 0.5),
    cellRadius: range(0, 12, 0.5),
    sweepMs: range(0, 4000, 50),
    sweepDelay: range(0, 2000, 10),
  },
  render: (args) => (
    <ChartPlayground initial={data} next={() => dailyActive(2026, nextSeed())} columns={1}>
      {(rows, playKey) => <CalendarHeatmap {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<CalendarHeatmapProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** One month as a wall calendar, a half year, the weeks starting on Sunday with four levels. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <CalendarHeatmap
            title="11 月每日活跃 · 月视图"
            data={data}
            dateKey="日期"
            valueKey="活跃用户"
            view="month"
            year={2026}
            month={11}
            thresholds={CUTS}
          />
          <CalendarHeatmap
            title="下半年 · 周日开头，四档"
            data={data}
            dateKey="日期"
            valueKey="活跃用户"
            start="2026-07-01"
            end="2026-12-31"
            weekStart={0}
            levels={4}
          />
        </>
      )}
    </ChartExamples>
  ),
};
