import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  characterNetwork,
  largeNetwork,
  nextSeed,
  range,
} from '../../showcase/chart-kit';
import { NetworkGraph, type NetworkGraphProps } from '../network-graph';

const initial = characterNetwork(1);
const large = largeNetwork(500, 1000, 99);

const meta = {
  title: 'Charts/NetworkGraph',
  component: NetworkGraph,
  parameters: {
    docs: {
      description: {
        component:
          '关系网络图：基于 d3-force 力导向布局，按权重映射节点半径、按分组着色，支持拖拽节点、画布平移与滚轮缩放，悬停节点高亮全部邻接关系。模拟分片运行在帧预算之外，冷却后和离屏时完全停止。',
      },
    },
  },
  args: {
    data: initial,
    title: '项目核心协作关系网络',
    description: '20 人 · 39 条协作',
    linkDistance: 58,
    chargeStrength: -150,
    collisionPadding: 3,
    linkOpacity: 0.42,
    showLabels: 'auto',
    labelFontSize: 11,
    draggable: true,
    zoom: true,
    foil: true,
    height: 360,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    showLabels: { control: 'inline-radio', options: ['auto', true, false] },
    nodeRadius: { control: false },
    linkWidth: { control: false },
    onNodeSelect: { control: false },
    linkDistance: range(20, 140, 4),
    chargeStrength: range(-400, -20, 10),
    collisionPadding: range(0, 12, 0.5),
    linkOpacity: range(0.1, 0.9, 0.04),
    labelFontSize: range(8, 16, 0.5),
    cooldownAlpha: range(0.005, 0.08, 0.005),
    enterMs: range(0, 1500, 50),
  },
  render: (args) => (
    <ChartPlayground
      initial={initial}
      next={() => characterNetwork(nextSeed())}
      hint="拖拽任意节点调整位置，拖空白平移、滚轮缩放；点击图例筛选分组。"
    >
      {(net, playKey) => <NetworkGraph {...args} data={net} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<NetworkGraphProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Microservice dependency topology without labels noise. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <NetworkGraph
            title="核心微服务调用拓扑"
            description="调用频次加权"
            data={{
              nodes: [
                { id: 'gw', name: 'API 网关', group: '入口层', weight: 30 },
                { id: 'auth', name: '鉴权中心', group: '入口层', weight: 22 },
                { id: 'order', name: '订单服务', group: '业务域', weight: 26 },
                { id: 'pay', name: '支付清算', group: '业务域', weight: 24 },
                { id: 'inv', name: '库存中心', group: '业务域', weight: 20 },
                { id: 'msg', name: '消息总线', group: '基础设施', weight: 25 },
                { id: 'search', name: '检索引擎', group: '基础设施', weight: 18 },
                { id: 'cache', name: '分布式缓存', group: '基础设施', weight: 24 },
                { id: 'db', name: '主数据库', group: '存储层', weight: 28 },
                { id: 'dw', name: '实时数仓', group: '存储层', weight: 19 },
              ],
              links: [
                { source: 'gw', target: 'auth', weight: 5 },
                { source: 'gw', target: 'order', weight: 5 },
                { source: 'gw', target: 'search', weight: 3 },
                { source: 'order', target: 'pay', weight: 4 },
                { source: 'order', target: 'inv', weight: 4 },
                { source: 'order', target: 'msg', weight: 3 },
                { source: 'order', target: 'db', weight: 5 },
                { source: 'pay', target: 'db', weight: 4 },
                { source: 'pay', target: 'msg', weight: 3 },
                { source: 'inv', target: 'cache', weight: 4 },
                { source: 'inv', target: 'db', weight: 3 },
                { source: 'auth', target: 'cache', weight: 5 },
                { source: 'msg', target: 'dw', weight: 4 },
                { source: 'search', target: 'dw', weight: 2 },
              ],
            }}
            height={300}
          />
          <NetworkGraph
            title="知识专题关联 · 紧凑图谱"
            data={characterNetwork(19)}
            linkDistance={44}
            chargeStrength={-110}
            showLabels={false}
            height={300}
          />
        </>
      )}
    </ChartExamples>
  ),
};

/** 500 nodes / 1,000 links stress story: chunked off-frame settling and smooth node dragging. */
export const LargeData: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartPlayground
      initial={large}
      next={() => largeNetwork(500, 1000, nextSeed())}
      hint="500 个节点 / 1,000 条连线：分片力模拟不阻塞主线程，冷却及离屏后完全停止。"
    >
      {(net, playKey) => (
        <NetworkGraph
          title="全域服务与业务实体图谱 · 压测"
          description="500 节点 · 1,000 连线"
          data={net}
          height={380}
          playKey={playKey}
        />
      )}
    </ChartPlayground>
  ),
};
