import type { Meta, StoryObj } from '@storybook/react-vite';
import { Sparkles } from 'lucide-react';
import { Tag } from './tag';

const variants = ['gold', 'running', 'success', 'warning', 'danger', 'info', 'neutral'] as const;
const labels: Record<(typeof variants)[number], string> = {
  gold: '推荐',
  running: '运行中',
  success: '成功',
  warning: '额度提醒',
  danger: '失败',
  info: '新功能',
  neutral: '排队中',
};

const meta = {
  title: 'Components/Tag',
  component: Tag,
  args: { children: '运行中', variant: 'running' },
  argTypes: { variant: { control: 'select', options: variants } },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Overview: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {variants.map((v) => (
          <Tag key={v} variant={v} dot>
            {labels[v]}
          </Tag>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {variants.map((v) => (
          <Tag key={v} variant={v}>
            {labels[v]}
          </Tag>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Tag variant="gold">
          <Sparkles />
          Pro
        </Tag>
        <Tag variant="neutral">草稿</Tag>
        <Tag variant="running">读取第 4/6 份文档</Tag>
      </div>
    </div>
  ),
};

export const Running: Story = { args: { variant: 'running', children: '运行中' } };
