import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  budgetFlow,
  nextSeed,
  range,
} from '../../showcase/chart-kit';
import { SankeyChart, type SankeyChartProps } from '../sankey-chart';

const initial = budgetFlow(1);

const meta = {
  title: 'Charts/SankeyChart',
  component: SankeyChart,
  parameters: {
    docs: {
      description: {
        component:
          '桑基图：基于 d3-sankey，流带默认从来源色渐变到去向色，节点标签自动分列左右两侧，悬停节点或流带时高亮整条上下游路径并柔化其余部分（画布叠加，零重排）。数据变化时节点与流带平滑过渡。',
      },
    },
  },
  args: {
    data: initial,
    title: '年度营收与预算流向',
    description: '万元',
    nodeWidth: 14,
    nodePadding: 14,
    nodeRadius: 3,
    align: 'justify',
    linkColorMode: 'gradient',
    linkOpacity: 0.44,
    highlightOpacity: 0.84,
    showValues: true,
    labelFontSize: 11.5,
    foil: true,
    height: 330,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    align: { control: 'inline-radio', options: ['justify', 'left', 'right', 'center'] },
    linkColorMode: { control: 'inline-radio', options: ['gradient', 'source', 'target'] },
    nodeWidth: range(6, 28, 1),
    nodePadding: range(4, 32, 2),
    nodeRadius: range(0, 8, 1),
    iterations: range(4, 32, 2),
    linkOpacity: range(0.15, 0.85, 0.04),
    highlightOpacity: range(0.4, 1, 0.04),
    labelFontSize: range(9, 15, 0.5),
    enterMs: range(0, 2000, 50),
  },
  render: (args) => (
    <ChartPlayground
      initial={initial}
      next={() => budgetFlow(nextSeed())}
      hint="悬停任意节点追踪上下游完整流向；悬停单条流带查看占比明细。"
    >
      {(flow, playKey) => <SankeyChart {...args} data={flow} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<SankeyChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** User traffic journey and source-coloured link mode. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <SankeyChart
            title="访客来源与转化去向"
            description="万人次"
            data={{
              nodes: [
                { id: 'search', name: '搜索引擎' },
                { id: 'social', name: '内容社区' },
                { id: 'direct', name: '直接访问' },
                { id: 'home', name: '首页着陆' },
                { id: 'detail', name: '商品详情' },
                { id: 'pay', name: '成交转化' },
                { id: 'leave', name: '跳出流失' },
              ],
              links: [
                { source: 'search', target: 'home', value: 42 },
                { source: 'search', target: 'detail', value: 36 },
                { source: 'social', target: 'detail', value: 48 },
                { source: 'direct', target: 'home', value: 28 },
                { source: 'home', target: 'detail', value: 44 },
                { source: 'home', target: 'leave', value: 26 },
                { source: 'detail', target: 'pay', value: 52 },
                { source: 'detail', target: 'leave', value: 76 },
              ],
            }}
            height={280}
          />
          <SankeyChart
            title="能源消耗流向 · 来源着色"
            description="千瓦时"
            linkColorMode="source"
            align="left"
            data={{
              nodes: [
                { id: 'pv', name: '光伏发电' },
                { id: 'grid', name: '市政电网' },
                { id: 'dc', name: '算力机房' },
                { id: 'hvac', name: '暖通空调' },
                { id: 'office', name: '办公照明' },
              ],
              links: [
                { source: 'pv', target: 'dc', value: 320 },
                { source: 'pv', target: 'office', value: 95 },
                { source: 'grid', target: 'dc', value: 480 },
                { source: 'grid', target: 'hvac', value: 210 },
                { source: 'grid', target: 'office', value: 80 },
              ],
            }}
            height={280}
          />
        </>
      )}
    </ChartExamples>
  ),
};
