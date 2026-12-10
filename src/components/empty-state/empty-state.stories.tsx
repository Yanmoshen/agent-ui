import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { RefreshLineIcon } from '../../showcase/feedback-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control/segmented-control';
import { EmptyState, type EmptyIllustrationKind } from './empty-state';

const meta = {
  title: 'Components/EmptyState',
  component: EmptyState,
  args: {
    illustration: 'empty',
    title: '还没有项目',
    description: '新建一个项目，开始整理你的组件。',
    sparkle: true,
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

function Retry() {
  const [n, setN] = useState(0);
  return (
    <Button
      size="sm"
      variant="soft"
      icon={
        <span
          key={n}
          className={
            n ? 'inline-grid [animation:aui-fb-spin_.6s_var(--ease-smooth)]' : 'inline-grid'
          }
        >
          <RefreshLineIcon />
        </span>
      }
      onClick={() => setN(n + 1)}
    >
      重试
    </Button>
  );
}

const STATES: Record<
  EmptyIllustrationKind,
  { title: string; description: string; actions: React.ReactNode }
> = {
  empty: {
    title: '还没有项目',
    description: '新建一个项目，开始整理你的组件。',
    actions: (
      <>
        <Button size="sm">新建项目</Button>
        <Button size="sm" variant="ghost">
          导入
        </Button>
      </>
    ),
  },
  search: {
    title: '没有找到「金箔按钮」',
    description: '换个关键词试试，或者看看有没有打错字。',
    actions: (
      <Button size="sm" variant="soft">
        清除搜索
      </Button>
    ),
  },
  locked: {
    title: '你没有查看权限',
    description: '这个空间只对成员开放，可以向管理员申请。',
    actions: <Button size="sm">申请权限</Button>,
  },
  offline: {
    title: '网络断开了',
    description: '连上网络后会自动刷新，也可以手动重试。',
    actions: <Retry />,
  },
};

function Demo({ initial = 'empty' }: { initial?: EmptyIllustrationKind }) {
  const [kind, setKind] = useState<EmptyIllustrationKind>(initial);
  const s = STATES[kind];
  return (
    <Cell
      n="09"
      title="空状态"
      en="EmptyState"
      hint="线条小插画用烫金描边，切换时一笔一笔画出来；鼠标放上去插画会动：杯子歪一下、放大镜左右找、锁扣跳一下、云朵浮起来。"
    >
      <SegmentedControl
        aria-label="空状态类型"
        size="sm"
        value={kind}
        onValueChange={(v) => setKind(v as EmptyIllustrationKind)}
        className="mb-[14px]"
      >
        <SegmentedControlItem value="empty">没有数据</SegmentedControlItem>
        <SegmentedControlItem value="search">搜不到</SegmentedControlItem>
        <SegmentedControlItem value="locked">没有权限</SegmentedControlItem>
        <SegmentedControlItem value="offline">断网</SegmentedControlItem>
      </SegmentedControl>
      {/* a new key replays the draw-in */}
      <EmptyState key={kind} illustration={kind} {...s} />
    </Cell>
  );
}

export const Playground: Story = {};

/** Prototype card 09: four illustrations; hover each one to see it move. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** All four side by side. */
export const Illustrations: Story = {
  render: () => (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
      {(Object.keys(STATES) as EmptyIllustrationKind[]).map((k) => (
        <EmptyState
          key={k}
          illustration={k}
          title={STATES[k].title}
          description={STATES[k].description}
        />
      ))}
    </div>
  ),
};

/** `sparkle={false}`: nothing moves while idle. */
export const NoSparkle: Story = { args: { sparkle: false } };
