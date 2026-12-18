import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  nextSeed,
  orgStructure,
  productRevenue,
  range,
} from '../../showcase/chart-kit';
import { SunburstChart, type SunburstChartProps } from '../sunburst-chart';

const initial = orgStructure(1);

const meta = {
  title: 'Charts/SunburstChart',
  component: SunburstChart,
  parameters: {
    docs: {
      description: {
        component:
          '旭日图：基于 d3-hierarchy partition，多层同心圆环呈现层级占比。点击含子级的扇区平滑插值放大该分支，中心区域展示当前层级与占比，点击中心圆或面包屑返回上级。',
      },
    },
  },
  args: {
    data: initial,
    title: '组织与部门人员构成',
    description: '人',
    innerRadiusRatio: 0.3,
    padGap: 1.4,
    ringGap: 2,
    cornerRadius: 3,
    maxDepth: 3,
    minLabelAngle: 0.16,
    minLabelThickness: 22,
    drilldown: true,
    breadcrumb: true,
    foil: true,
    height: 340,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    focusPath: { control: false },
    onFocusPathChange: { control: false },
    innerRadiusRatio: range(0.18, 0.48, 0.02),
    padGap: range(0, 5, 0.2),
    ringGap: range(0, 8, 0.5),
    cornerRadius: range(0, 8, 0.5),
    maxDepth: range(1, 5, 1),
    minLabelAngle: range(0.05, 0.5, 0.02),
    minLabelThickness: range(12, 44, 2),
    enterMs: range(0, 2000, 50),
  },
  render: (args) => (
    <ChartPlayground
      initial={initial}
      next={() => orgStructure(nextSeed())}
      hint="点击内环或中环扇区放大下钻，点击中心圆或面包屑返回上级。"
    >
      {(tree, playKey) => <SunburstChart {...args} data={tree} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<SunburstChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Two-ring budget overview and pre-focused engineering division. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <SunburstChart
            title="研发中心 · 细分团队"
            description="人"
            data={orgStructure(1)}
            focusPath={['研发中心']}
            maxDepth={2}
            height={300}
          />
          <SunburstChart
            title="产品线收入构成 · 两环视图"
            description="万元"
            data={productRevenue(3)}
            maxDepth={2}
            height={300}
          />
        </>
      )}
    </ChartExamples>
  ),
};
