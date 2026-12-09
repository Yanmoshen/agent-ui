import type { Meta, StoryObj } from '@storybook/react-vite';
import { LayoutGrid, List } from 'lucide-react';
import { useState } from 'react';
import { SegmentedControl, SegmentedControlItem } from './segmented-control';

const meta = {
  title: 'Components/SegmentedControl',
  component: SegmentedControl,
  args: { defaultValue: 'all', 'aria-label': '任务筛选' },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <SegmentedControl {...args}>
      <SegmentedControlItem value="all">全部</SegmentedControlItem>
      <SegmentedControlItem value="run">运行中</SegmentedControlItem>
      <SegmentedControlItem value="ok">已完成</SegmentedControlItem>
      <SegmentedControlItem value="fail">失败</SegmentedControlItem>
    </SegmentedControl>
  ),
};

export const Overview: Story = {
  render: function Render() {
    const [depth, setDepth] = useState('balanced');
    return (
      <div className="flex max-w-sm flex-col items-start gap-5">
        <SegmentedControl aria-label="任务筛选" defaultValue="all">
          <SegmentedControlItem value="all">全部</SegmentedControlItem>
          <SegmentedControlItem value="run">运行中</SegmentedControlItem>
          <SegmentedControlItem value="ok">已完成</SegmentedControlItem>
          <SegmentedControlItem value="fail">失败</SegmentedControlItem>
        </SegmentedControl>
        <div className="flex flex-col gap-1.5 self-stretch">
          <span className="text-xs font-[550]">思考深度（fullWidth，受控：{depth}）</span>
          <SegmentedControl aria-label="思考深度" fullWidth value={depth} onValueChange={setDepth}>
            <SegmentedControlItem value="fast">快速</SegmentedControlItem>
            <SegmentedControlItem value="balanced">均衡</SegmentedControlItem>
            <SegmentedControlItem value="deep">深度</SegmentedControlItem>
          </SegmentedControl>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {(['sm', 'md', 'lg'] as const).map((size) => (
            <SegmentedControl key={size} aria-label={`尺寸 ${size}`} size={size} defaultValue="a">
              <SegmentedControlItem value="a">{size}</SegmentedControlItem>
              <SegmentedControlItem value="b">选项</SegmentedControlItem>
            </SegmentedControl>
          ))}
        </div>
        <SegmentedControl aria-label="视图" defaultValue="grid">
          <SegmentedControlItem value="grid" aria-label="网格">
            <LayoutGrid />
          </SegmentedControlItem>
          <SegmentedControlItem value="list" aria-label="列表">
            <List />
          </SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl aria-label="带禁用项" defaultValue="a">
          <SegmentedControlItem value="a">可用</SegmentedControlItem>
          <SegmentedControlItem value="b" disabled>
            禁用
          </SegmentedControlItem>
          <SegmentedControlItem value="c">可用</SegmentedControlItem>
        </SegmentedControl>
      </div>
    );
  },
};
