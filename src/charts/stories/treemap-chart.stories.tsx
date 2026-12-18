import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  nextSeed,
  productRevenue,
  range,
} from '../../showcase/chart-kit';
import { TreemapChart, type TreemapChartProps } from '../treemap-chart';

const initial = productRevenue(1);

const meta = {
  title: 'Charts/TreemapChart',
  component: TreemapChart,
  parameters: {
    docs: {
      description: {
        component:
          '矩形树图：基于 d3-hierarchy squarify，带嵌套分组标题栏，空间不足时自动隐藏单元格标签。点击任意分组平滑缩放下钻，顶部面包屑或 Backspace 键逐级返回。',
      },
    },
  },
  args: {
    data: initial,
    title: '产品线年度收入构成',
    description: '万元',
    tile: 'squarify',
    ratio: 1.618,
    paddingOuter: 4,
    paddingInner: 3,
    paddingTop: 22,
    cornerRadius: 4,
    minLabelWidth: 44,
    minLabelHeight: 24,
    minValueHeight: 40,
    drilldown: true,
    breadcrumb: true,
    foil: true,
    height: 330,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    tile: { control: 'inline-radio', options: ['squarify', 'binary', 'slice', 'dice'] },
    focusPath: { control: false },
    onFocusPathChange: { control: false },
    ratio: range(1, 3, 0.1),
    paddingOuter: range(0, 12, 1),
    paddingInner: range(0, 10, 1),
    paddingTop: range(14, 34, 2),
    cornerRadius: range(0, 10, 1),
    minLabelWidth: range(20, 100, 4),
    minLabelHeight: range(14, 60, 2),
    minValueHeight: range(24, 80, 2),
    enterMs: range(0, 2000, 50),
  },
  render: (args) => (
    <ChartPlayground
      initial={initial}
      next={() => productRevenue(nextSeed())}
      hint="点击任意板块下钻细分品类，点击右上角面包屑返回上级。"
    >
      {(tree, playKey) => <TreemapChart {...args} data={tree} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<TreemapChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Pre-drilled view and binary tiling comparison. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <TreemapChart
            title="智能终端 · 默认聚焦二级"
            description="万元"
            data={productRevenue(1)}
            focusPath={['智能终端']}
            height={280}
          />
          <TreemapChart
            title="云与软件 · Binary 布局"
            description="万元"
            data={productRevenue(5)}
            tile="binary"
            height={280}
          />
        </>
      )}
    </ChartExamples>
  ),
};
