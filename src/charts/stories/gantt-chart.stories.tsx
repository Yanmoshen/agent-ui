import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  nextSeed,
  projectSchedule,
  range,
} from '../../showcase/chart-kit';
import { GanttChart, type GanttChartProps } from '../gantt-chart';

const initial = projectSchedule(1);

const meta = {
  title: 'Charts/GanttChart',
  component: GanttChart,
  parameters: {
    docs: {
      description: {
        component:
          '甘特图：任务起止条带分组标题，已完成进度以金箔填充，前置依赖画为平滑曲线箭头，里程碑以菱形标出，带“今天”标线与中文日/周/月时间轴，长周期可横向滚动。悬停任务时高亮当前任务及其关联依赖链，不触发 SVG 重排。',
      },
    },
  },
  args: {
    data: initial,
    title: 'v2.4 版本项目排期',
    description: '2026 春季迭代',
    zoom: 'week',
    zoomControl: true,
    today: '2026-04-12',
    todayLabel: '今天',
    rowHeight: 34,
    groupHeaderHeight: 26,
    barHeight: 18,
    barRadius: 4,
    labelWidth: 136,
    headerHeight: 44,
    milestoneSize: 7,
    showDependencies: true,
    showProgress: true,
    showLabels: true,
    foil: true,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    zoom: { control: 'inline-radio', options: ['day', 'week', 'month'] },
    today: { control: 'text' },
    onZoomChange: { control: false },
    onTaskSelect: { control: false },
    dayWidth: range(4, 48, 1),
    rowHeight: range(24, 52, 2),
    groupHeaderHeight: range(20, 40, 2),
    barHeight: range(10, 30, 1),
    barRadius: range(0, 12, 1),
    labelWidth: range(88, 220, 4),
    headerHeight: range(34, 60, 2),
    milestoneSize: range(4, 12, 1),
    enterMs: range(0, 2000, 50),
    enterStagger: range(0, 120, 4),
  },
  render: (args) => (
    <ChartPlayground
      initial={initial}
      next={() => projectSchedule(nextSeed())}
      columns={1}
      hint="右上角切换日 / 周 / 月粒度；悬停任务查看前后置依赖链，长周期可横向滚动。"
    >
      {(rows, playKey) => <GanttChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<GanttChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Day zoom with horizontal scroll, and a compact ungrouped launch plan. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <GanttChart
            title="春季大促筹备 · 日粒度横向滚动"
            description="4 月排期"
            zoom="day"
            today="2026-04-08"
            data={[
              {
                id: 'plan',
                name: '活动方案定稿',
                group: '策划',
                start: '2026-04-01',
                end: '2026-04-05',
                progress: 1,
              },
              {
                id: 'design',
                name: '主会场视觉设计',
                group: '策划',
                start: '2026-04-04',
                end: '2026-04-11',
                progress: 0.8,
                dependencies: ['plan'],
              },
              {
                id: 'dev',
                name: '会场页与发券开发',
                group: '研发',
                start: '2026-04-08',
                end: '2026-04-18',
                progress: 0.45,
                dependencies: ['design'],
              },
              {
                id: 'stress',
                name: '峰值压测与演练',
                group: '研发',
                start: '2026-04-17',
                end: '2026-04-22',
                progress: 0.1,
                dependencies: ['dev'],
              },
              {
                id: 'launch',
                name: '大促开售',
                group: '研发',
                start: '2026-04-24',
                milestone: true,
                dependencies: ['stress'],
              },
            ]}
          />
          <GanttChart
            title="年度里程碑 · 月粒度"
            description="2026 全年"
            zoom="month"
            today="2026-05-20"
            data={[
              {
                id: 'q1',
                name: '核心底座重构',
                start: '2026-01-10',
                end: '2026-03-28',
                progress: 1,
              },
              {
                id: 'q2',
                name: '开放平台一期',
                start: '2026-03-20',
                end: '2026-06-30',
                progress: 0.65,
                dependencies: ['q1'],
              },
              {
                id: 'm_mid',
                name: '年中客户大会',
                start: '2026-07-05',
                milestone: true,
                dependencies: ['q2'],
              },
              {
                id: 'q3',
                name: '国际化多区部署',
                start: '2026-07-10',
                end: '2026-10-15',
                progress: 0.2,
                dependencies: ['m_mid'],
              },
              {
                id: 'q4',
                name: '商业化全面上线',
                start: '2026-10-01',
                end: '2026-12-18',
                progress: 0,
                dependencies: ['q3'],
              },
            ]}
          />
        </>
      )}
    </ChartExamples>
  ),
};
