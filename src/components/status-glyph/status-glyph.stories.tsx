import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Card, CardDescription, CardHeader, CardTitle } from '../card/card';
import { StatusGlyph, statusGlyphStatuses, type StatusGlyphStatus } from './status-glyph';

const meta = {
  title: 'Components/StatusGlyph',
  component: StatusGlyph,
  args: { status: 'running', size: 56, tooltip: true },
  argTypes: {
    status: { control: 'select', options: statusGlyphStatuses },
    size: { control: { type: 'range', min: 16, max: 200, step: 2 } },
  },
} satisfies Meta<typeof StatusGlyph>;

export default meta;
type Story = StoryObj<typeof meta>;

const zh: Record<StatusGlyphStatus, string> = {
  running: '运行中',
  queued: '排队中',
  success: '成功',
  error: '失败',
  warning: '提醒',
  info: '新消息',
  draft: '草稿',
  featured: '推荐',
};

/** A fixed-theme stage, so light and dark can sit side by side. */
function Stage({
  theme,
  className,
  children,
}: {
  theme: 'light' | 'dark';
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        theme === 'dark' ? 'dark' : 'light',
        'flex min-w-0 flex-col gap-4 rounded-card bg-page p-5 text-fg shadow-[inset_0_0_0_1px_var(--color-hair)]',
        className,
      )}
    >
      <span className="text-[11px] text-fg-faint">{theme === 'dark' ? '暗色' : '亮色'}</span>
      {children}
    </div>
  );
}

export const Playground: Story = {
  args: { label: '运行中' },
  render: (args) => (
    <div className="p-10">
      <StatusGlyph {...args} />
    </div>
  ),
};

/** All eight states at 20, 56, 84 and 170 px. Below 32 px the fine details are dropped. */
export const Sizes: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="flex flex-col gap-4 p-4">
      {(['light', 'dark'] as const).map((theme) => (
        <Stage key={theme} theme={theme}>
          {[20, 56, 84, 170].map((size) => (
            <div key={size} className="flex flex-col gap-2">
              <span className="text-[11px] text-fg-muted nums">{size}px</span>
              <div
                className="flex flex-wrap items-end gap-x-2"
                style={{ rowGap: size * 0.35 + 12, paddingTop: size >= 84 ? size * 0.3 : 6 }}
              >
                {statusGlyphStatuses.map((status) => (
                  <div
                    key={status}
                    className="flex flex-col items-center gap-1.5"
                    style={{ width: Math.max(size * 1.3, 72) }}
                  >
                    <StatusGlyph status={status} size={size} label={zh[status]} />
                    <span className="text-[11px] font-[550] text-fg-muted">{zh[status]}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </Stage>
      ))}
    </div>
  ),
};

const rows: { status: StatusGlyphStatus; title: string; sub: string; time: string }[] = [
  {
    status: 'running',
    title: '整理本周会议纪要',
    sub: '周报助手 · 读取第 4/6 份文档',
    time: '刚刚',
  },
  {
    status: 'success',
    title: '回复客户邮件草稿',
    sub: '客服助手 · 3 封草稿待确认',
    time: '15 分钟前',
  },
  { status: 'error', title: '同步知识库到向量库', sub: '同步器 · 连接超时', time: '1 小时前' },
  {
    status: 'queued',
    title: '生成月度数据报表',
    sub: '数据分析师 · 排在第 2 位',
    time: '20 分钟前',
  },
  {
    status: 'warning',
    title: '清理过期的会话记录',
    sub: '运维助手 · 存储快满了',
    time: '2 小时前',
  },
  { status: 'info', title: '新版本说明', sub: '系统 · 有 2 条更新', time: '昨天' },
  { status: 'draft', title: '新建智能体「翻译官」', sub: '未发布', time: '3 天前' },
];

function TaskRows() {
  return (
    <div className="flex flex-col rounded-[10px] bg-surface shadow-elev-1">
      {rows.map((r, i) => (
        <div
          key={r.title}
          className={cn(
            'flex items-center gap-2.5 px-3 py-[9px]',
            i > 0 && 'shadow-[inset_0_1px_0_var(--color-hair)]',
          )}
        >
          <StatusGlyph status={r.status} label={zh[r.status]} />
          <div className="min-w-0 flex-1">
            <b className="block truncate text-[13px] font-[550]">{r.title}</b>
            <small className="block truncate text-xs text-fg-muted">{r.sub}</small>
          </div>
          <time className="text-xs whitespace-nowrap text-fg-faint">{r.time}</time>
        </div>
      ))}
    </div>
  );
}

/** 20 px glyphs in a task list. Hover a glyph to see its name. */
export const ListRows: Story = {
  render: () => (
    <div className="grid max-w-4xl grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-3 pt-6">
      <Stage theme="light">
        <TaskRows />
      </Stage>
      <Stage theme="dark">
        <TaskRows />
      </Stage>
    </div>
  ),
};

function Plans() {
  const plans = [
    { name: '快速', desc: '日常问答，响应最快', featured: false },
    { name: '均衡', desc: '多数任务的推荐选择', featured: true },
    { name: '深度', desc: '复杂推理，长文档', featured: false },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col rounded-[10px] bg-surface shadow-elev-1">
        {plans.map((p, i) => (
          <div
            key={p.name}
            className={cn(
              'flex items-center gap-2.5 px-3 py-2.5',
              i > 0 && 'shadow-[inset_0_1px_0_var(--color-hair)]',
            )}
          >
            <div className="min-w-0 flex-1">
              <b className="inline-flex items-center gap-1.5 text-[13px] font-[550]">
                {p.name}
                {p.featured ? <StatusGlyph status="featured" label="推荐" /> : null}
              </b>
              <small className="block text-xs text-fg-muted">{p.desc}</small>
            </div>
            {p.featured ? <Check className="size-4 text-ink" /> : null}
          </div>
        ))}
      </div>
      <Card className="max-w-xs">
        <CardHeader className="mb-1">
          <CardTitle>团队版</CardTitle>
          <StatusGlyph status="featured" size={28} label="Pro" />
        </CardHeader>
        <CardDescription>无限智能体，共享知识库。</CardDescription>
      </Card>
    </div>
  );
}

/** `featured` stands in for "推荐" / "Pro" badges. */
export const FeaturedBadge: Story = {
  render: () => (
    <div className="grid max-w-3xl grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-3 pt-6">
      <Stage theme="light">
        <Plans />
      </Stage>
      <Stage theme="dark">
        <Plans />
      </Stage>
    </div>
  ),
};
