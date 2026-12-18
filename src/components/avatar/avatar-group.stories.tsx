import type { Meta, StoryObj } from '@storybook/react-vite';
import { Themes } from '../../showcase/story-kit';
import { Avatar } from './avatar';
import { AvatarGroup, type AvatarGroupItem } from './avatar-group';

const MEMBERS: AvatarGroupItem[] = [
  { id: '1', name: '林清和', tone: 'gold', ring: 'gold' },
  { id: '2', name: '周以安', tone: 'sage' },
  { id: '3', name: '沈知微', tone: 'wine' },
  { id: '4', name: '陈默', tone: 'ink' },
  { id: '5', name: '顾南枝', tone: 'kraft' },
  { id: '6', name: '陆星辰', tone: 'sage' },
  { id: '7', name: '许嘉宁', tone: 'wine' },
];

const meta = {
  title: 'Data Display/AvatarGroup',
  component: AvatarGroup,
  args: {
    max: 4,
    size: 'md',
    shape: 'circle',
    overlap: 10,
    hoverLift: true,
    showOverflowTooltip: true,
  },
  argTypes: {
    size: { control: 'select', options: ['xs', 'sm', 'md', 'lg', 'xl'] },
    shape: { control: 'inline-radio', options: ['circle', 'rounded'] },
    max: { control: { type: 'number', min: 1, max: 7 } },
    overlap: { control: { type: 'number', min: 2, max: 20 } },
  },
} satisfies Meta<typeof AvatarGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-3 py-2">
          <p className="m-0 text-xs text-fg-muted">
            悬停任意头像轻微浮起，悬停或聚焦 +N 徽章查看其余成员名单
          </p>
          <AvatarGroup {...args} items={MEMBERS} />
        </div>
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4 rounded-control bg-surface p-3.5 shadow-elev-1">
            <div>
              <div className="text-[13.5px] font-semibold">金箔设计系统 · 核心小组</div>
              <div className="text-xs text-fg-muted">7 位协作者 · 悬停 +3 查看隐藏成员</div>
            </div>
            <AvatarGroup items={MEMBERS} max={4} size="md" />
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <div className="mb-1.5 text-xs text-fg-muted">紧凑小尺寸（总计 18 人）</div>
              <AvatarGroup items={MEMBERS} max={3} total={18} size="sm" />
            </div>
            <div>
              <div className="mb-1.5 text-xs text-fg-muted">圆角方形组合</div>
              <AvatarGroup max={3} size="lg" shape="rounded" overlap={12}>
                <Avatar name="林清和" tone="gold" />
                <Avatar name="周以安" tone="ink" />
                <Avatar name="沈知微" tone="wine" />
                <Avatar name="陈默" tone="sage" />
                <Avatar name="顾南枝" tone="kraft" />
              </AvatarGroup>
            </div>
          </div>
        </div>
      )}
    </Themes>
  ),
};
