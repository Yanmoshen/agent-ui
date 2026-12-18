import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check, Flag, Rocket, Sparkles } from 'lucide-react';
import { Themes } from '../../showcase/story-kit';
import { Timeline, type TimelineItemData } from './timeline';

const RELEASE_ITEMS: TimelineItemData[] = [
  {
    key: 'v1',
    timestamp: '2026-01-18',
    title: '核心设计令牌与基础组件冻结',
    content: '确立金箔质感、暖牛皮纸暗色表面、无边框按钮层级与 8px 统一圆角体系。',
    status: 'completed',
    icon: <Flag />,
  },
  {
    key: 'v2',
    timestamp: '2026-02-24',
    title: '动效与图表体系正式上线',
    content: '发布 33 种数据图表与 60+ 动效组件，全量通过 4× CPU 零长任务性能验收。',
    status: 'completed',
    icon: <Sparkles />,
  },
  {
    key: 'v3',
    timestamp: '2026-04-12',
    title: '第五阶段数据展示组件发布',
    content: '上线虚拟列表、统计数值、时间线、折叠面板与活动倒计时等 10 个核心组件。',
    status: 'active',
    icon: <Rocket />,
  },
  {
    key: 'v4',
    timestamp: '2026-05-06（规划中）',
    title: '高级表格、看板与灯箱画廊',
    content: '完善 DataTable、Tree、Kanban、Lightbox 与二维码水印等进阶数据组件。',
    status: 'upcoming',
  },
];

const meta = {
  title: 'Data Display/Timeline',
  component: Timeline,
  args: {
    orientation: 'vertical',
    mode: 'left',
    pending: '持续收集设计团队验收反馈…',
    reverse: false,
  },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    mode: { control: 'inline-radio', options: ['left', 'right', 'alternate'] },
  },
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <div className="rounded-control bg-surface p-4 shadow-elev-1">
          <Timeline {...args} items={RELEASE_ITEMS} />
        </div>
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-6">
          <div className="rounded-control bg-surface p-4 shadow-elev-1">
            <p className="m-0 mb-4 text-xs font-semibold text-fg-muted">
              交替布局 · 产品发布时间线
            </p>
            <Timeline mode="alternate" items={RELEASE_ITEMS} />
          </div>

          <div className="rounded-control bg-surface p-4 shadow-elev-1">
            <p className="m-0 mb-4 text-xs font-semibold text-fg-muted">横向里程碑</p>
            <Timeline
              orientation="horizontal"
              items={[
                {
                  timestamp: 'Q1',
                  title: '需求立项',
                  content: '完成原型评审',
                  status: 'completed',
                  icon: <Check />,
                },
                {
                  timestamp: 'Q2',
                  title: '核心研发',
                  content: '组件与单测交付',
                  status: 'completed',
                  icon: <Check />,
                },
                {
                  timestamp: 'Q3',
                  title: '灰度验证',
                  content: '接入 3 条核心业务线',
                  status: 'active',
                },
                {
                  timestamp: 'Q4',
                  title: '全面推广',
                  content: '开源文档与主题工具',
                  status: 'upcoming',
                },
              ]}
            />
          </div>
        </div>
      )}
    </Themes>
  ),
};
