import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { Skeleton } from './skeleton';

const meta = {
  title: 'Components/Skeleton',
  component: Skeleton,
  args: { width: 240, height: 14 },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

const card = 'rounded-[12px] bg-surface p-[14px] shadow-elev-1 dark:bg-surface-tint';

function ProfileSkeleton() {
  return (
    <div className={card}>
      <div className="flex items-center gap-[10px]">
        <Skeleton.Circle size={40} />
        <div className="flex-1">
          <Skeleton.Text width="46%" delay={50} />
          <Skeleton.Text width="64%" delay={80} style={{ height: 10 }} />
        </div>
      </div>
      <Skeleton.Text lines={2} delay={120} className="my-[10px]" />
      <Skeleton height={96} radius={9} delay={200} />
      <div className="mt-[10px] flex gap-[14px]">
        <Skeleton.Text width={64} delay={260} />
        <Skeleton.Text width={64} delay={280} />
      </div>
    </div>
  );
}

function Profile() {
  return (
    <div className={card}>
      <div className="flex items-center gap-[10px]">
        <span className="grid size-10 flex-none place-items-center rounded-full bg-foil font-bold text-on-gold shadow-btn">
          林
        </span>
        <div>
          <b className="block text-[13.5px] leading-5">林小满</b>
          <span className="block text-[12px] leading-[18px] text-fg-muted">产品设计师 · 杭州</span>
        </div>
      </div>
      <p className="my-[10px] text-[12.5px] leading-5 text-fg-muted">
        喜欢做有质感的界面，最近在整理一套金色主题的组件，欢迎来看看。
      </p>
      <div className="h-24 overflow-hidden rounded-[9px] bg-linear-to-b from-[#f4e2b8] via-[#e9c984] to-[#cfa25a] dark:from-[#3a2f1a] dark:via-[#5a4521] dark:to-[#7a5a24]">
        <svg
          viewBox="0 0 300 96"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="block size-full"
        >
          <circle cx="232" cy="30" r="12" fill="#FFF6DA" opacity=".9" />
          <path
            d="M0 96 L70 44 L118 78 L170 34 L240 86 L300 58 L300 96 Z"
            fill="#B9861E"
            opacity=".55"
          />
          <path
            d="M0 96 L52 70 L104 88 L168 60 L224 92 L300 74 L300 96 Z"
            fill="#8F6410"
            opacity=".55"
          />
        </svg>
      </div>
      <div className="mt-[10px] flex gap-[14px] text-[12px] leading-[18px] text-fg-muted">
        <span>
          <b className="mr-[3px] text-fg">128</b>作品
        </span>
        <span>
          <b className="mr-[3px] text-fg">2.4k</b>关注
        </span>
      </div>
    </div>
  );
}

function Demo() {
  const [loaded, setLoaded] = useState(false);
  const [note, setNote] = useState('');
  const box = useRef<HTMLDivElement>(null);
  return (
    <Cell
      n="08"
      title="骨架屏"
      en="Skeleton"
      hint="骨架和真内容叠在同一格里，尺寸一模一样，加载完淡入替换，卡片高度一点都不变。光带一行一行斜着扫过去。"
    >
      <Skeleton.Swap
        ref={box}
        loaded={loaded}
        skeleton={<ProfileSkeleton />}
        data-testid="skeleton-swap"
      >
        <Profile />
      </Skeleton.Swap>
      <div className="mt-[10px] flex items-center gap-2">
        <Button
          size="sm"
          variant="soft"
          onClick={() => {
            setLoaded(!loaded);
            setNote(`卡片高度：${box.current?.offsetHeight ?? 0}px（切换前后一样）`);
          }}
        >
          {loaded ? '重新加载' : '加载完成'}
        </Button>
        <span className="text-[12px] text-fg-muted nums">{note}</span>
      </div>
    </Cell>
  );
}

export const Playground: Story = {};

/** Prototype card 08: the skeleton and the profile share one box and cross-fade. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

export const Primitives: Story = {
  render: () => (
    <div className="flex max-w-[320px] flex-col gap-3">
      <Skeleton height={14} />
      <Skeleton.Text lines={3} />
      <div className="flex items-center gap-3">
        <Skeleton.Circle size={32} />
        <Skeleton.Circle size={40} delay={60} />
        <Skeleton width={80} height={28} radius={8} delay={120} />
      </div>
    </div>
  ),
};
