import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Themes } from '../../showcase/story-kit';
import { Avatar } from '../avatar/avatar';
import { Button } from '../button/button';
import { HoverCard, HoverCardBody, HoverCardContent, HoverCardTrigger } from './hover-card';

const MEMBERS = {
  lin: {
    name: '林清和',
    role: '首席交互设计师 · 设计系统负责人',
    handle: '@linqinghe',
    dept: '上海 · 体验设计中心',
    bio: '专注暖牛皮纸材质与烫金微光视觉语言，主导 agent-ui 第五阶段数据展示与图表规范。',
    projects: 34,
    reviews: 418,
  },
  zhou: {
    name: '周以安',
    role: '前端架构师 · 性能与无障碍',
    handle: '@zhouyian',
    dept: '北京 · 基础架构部',
    bio: '负责虚拟化表格、大树节点索引与 4× CPU 节流零长任务治理。',
    projects: 28,
    reviews: 612,
  },
};

function MemberCard({
  who,
  openDelay = 260,
  closeDelay = 220,
  surface = 'kraft',
  goldHairline = true,
  defaultOpen = false,
}: {
  who: keyof typeof MEMBERS;
  openDelay?: number;
  closeDelay?: number;
  surface?: 'kraft' | 'default';
  goldHairline?: boolean;
  defaultOpen?: boolean;
}) {
  const m = MEMBERS[who];
  const [followed, setFollowed] = useState(false);

  return (
    <HoverCard openDelay={openDelay} closeDelay={closeDelay} defaultOpen={defaultOpen}>
      <HoverCardTrigger href="#" onClick={(e) => e.preventDefault()}>
        @{m.name}
      </HoverCardTrigger>
      <HoverCardContent
        surface={surface}
        goldHairline={goldHairline}
        width={288}
        aria-label={`${m.name} 成员名片`}
      >
        <HoverCardBody className="pt-3.5">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <Avatar name={m.name} size="md" tone="gold" ring="gold" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-fg">{m.name}</div>
                <div className="font-aui-mono text-[11px] text-fg-faint">{m.handle}</div>
              </div>
            </div>
            <Button
              size="sm"
              variant={followed ? 'soft' : 'solid'}
              onClick={() => setFollowed((v) => !v)}
            >
              {followed ? '已关注' : '关注'}
            </Button>
          </div>
          <div className="mt-2.5 text-xs font-medium text-ink">{m.role}</div>
          <p className="mt-1.5 mb-3 text-xs leading-relaxed text-fg-muted">{m.bio}</p>
          <div className="flex items-center justify-between border-t border-hair pt-2.5 text-[11.5px] text-fg-muted">
            <span>{m.dept}</span>
            <span className="flex gap-3 nums">
              <span>
                <strong className="text-fg">{m.projects}</strong> 项目
              </span>
              <span>
                <strong className="text-fg">{m.reviews}</strong> 评审
              </span>
            </span>
          </div>
        </HoverCardBody>
      </HoverCardContent>
    </HoverCard>
  );
}

const meta = {
  title: 'Data Display/HoverCard',
  component: HoverCard,
  args: {
    openDelay: 260,
    closeDelay: 220,
  },
  argTypes: {
    openDelay: { control: { type: 'number', min: 0, max: 1000, step: 50 } },
    closeDelay: { control: { type: 'number', min: 0, max: 1000, step: 50 } },
  },
} satisfies Meta<typeof HoverCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <div className="rounded-control bg-surface p-5 shadow-elev-1">
          <p className="m-0 text-sm leading-7 text-fg-muted">
            本次数据展示批次由 <MemberCard who="lin" {...args} /> 主导视觉细节打磨，并由{' '}
            <MemberCard who="zhou" {...args} />{' '}
            完成核心数据结构与性能验证。悬停或键盘聚焦人名即可预览名片，鼠标移入卡片内可点击关注。
          </p>
        </div>
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-4">
          <div className="rounded-control bg-surface p-5 shadow-elev-1">
            <div className="mb-2 text-xs font-semibold text-fg-muted">
              成员悬停名片与项目文档预览
            </div>
            <p className="m-0 text-sm leading-7 text-fg-muted">
              相关设计稿已归档至{' '}
              <HoverCard openDelay={180} closeDelay={220}>
                <HoverCardTrigger href="#" onClick={(e) => e.preventDefault()}>
                  《Phase 5 数据展示规范 v2.4》
                </HoverCardTrigger>
                <HoverCardContent width={300}>
                  <HoverCardBody className="pt-3.5">
                    <div className="text-[11px] font-semibold tracking-wider text-ink">
                      DESIGN SPECIFICATION
                    </div>
                    <div className="mt-1 text-sm font-semibold text-fg">
                      Phase 5 · 20 个数据展示组件视觉基线
                    </div>
                    <p className="mt-1.5 mb-2.5 text-xs leading-relaxed text-fg-muted">
                      包含暖牛皮纸表面层级、烫金渐变高光、无边框按钮体系、8px
                      统一圆角与暗色模式对比度校验清单。
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-fg-faint nums">
                      <span>最近更新：2026-04-12</span>
                      <span>20 / 20 已交付</span>
                    </div>
                  </HoverCardBody>
                </HoverCardContent>
              </HoverCard>{' '}
              ，如有疑问可随时联系 <MemberCard who="lin" openDelay={180} />。
            </p>
          </div>
        </div>
      )}
    </Themes>
  ),
};
