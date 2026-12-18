import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef } from 'react';
import { Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { VirtualList, type VirtualListHandle } from './virtual-list';

interface AuditLogRow {
  id: number;
  time: string;
  actor: string;
  module: string;
  level: 'INFO' | 'WARN' | 'AUDIT';
  message: string;
  detail?: string;
}

const ACTORS = ['林清和', '周以安', '沈知微', '陈默', '顾南枝', '陆星辰', '系统调度'];
const MODULES = ['订单中心', '结算引擎', '权限网关', '审计存储', '主题配置', '实时推送'];
const LEVELS: readonly AuditLogRow['level'][] = ['INFO', 'INFO', 'INFO', 'AUDIT', 'WARN'];
const ACTIONS = [
  '提交了版本发布审批单并生成快照校验值',
  '更新了华东区渠道佣金结算策略参数',
  '完成了季度核心指标缓存预热任务',
  '触发了异常请求限流保护并自动恢复',
  '导出了近 30 天合规操作审计明细报表',
  '同步了多端设计令牌与暗色主题配置',
];

const LOGS_10K: AuditLogRow[] = Array.from({ length: 10_000 }, (_, i) => {
  const sec = 59 - (i % 60);
  const min = 59 - (Math.floor(i / 60) % 60);
  const hr = (23 - (Math.floor(i / 3600) % 24) + 24) % 24;
  return {
    id: 100_000 - i,
    time: `2026-04-12 ${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`,
    actor: ACTORS[i % ACTORS.length]!,
    module: MODULES[i % MODULES.length]!,
    level: LEVELS[i % LEVELS.length]!,
    message: ACTIONS[i % ACTIONS.length]!,
    detail:
      i % 3 === 0
        ? `请求追踪号 trace_${(100000 + i).toString(16)} · 耗时 ${12 + (i % 85)}ms · 节点 cn-east-${(i % 4) + 1}，包含完整上下文参数摘要用于动态行高测量验证。`
        : undefined,
  };
});

const LEVEL_COLOR: Record<AuditLogRow['level'], string> = {
  INFO: 'bg-[var(--aui-dd-green-bg)] text-[var(--aui-dd-green)]',
  AUDIT: 'bg-[var(--aui-dd-gold-bg)] text-ink',
  WARN: 'bg-[var(--aui-dd-wine-bg)] text-[var(--aui-dd-wine)]',
};

const meta = {
  title: 'Data Display/VirtualList',
  component: VirtualList,
  args: {
    items: LOGS_10K,
    renderItem: () => null,
    height: 360,
    itemHeight: 48,
    overscan: 4,
    scrollbar: 'hover',
    bordered: true,
  },
  argTypes: {
    items: { table: { disable: true } },
    renderItem: { table: { disable: true } },
    scrollbar: { control: 'inline-radio', options: ['hover', 'scroll', 'always'] },
    overscan: { control: { type: 'number', min: 2, max: 20 } },
    height: { control: { type: 'number', min: 200, max: 600 } },
  },
} satisfies Meta<typeof VirtualList>;

export default meta;
type Story = StoryObj<typeof meta>;

function renderFixedLogRow(row: AuditLogRow, index: number) {
  return (
    <div className="flex h-full items-center gap-3 px-3.5 text-xs shadow-[inset_0_-1px_0_var(--color-hair)]">
      <span className="w-[48px] shrink-0 font-aui-mono text-[11px] text-fg-faint nums">
        #{index + 1}
      </span>
      <span
        className={`inline-flex w-[48px] shrink-0 justify-center rounded-[5px] py-0.5 font-aui-mono text-[10.5px] font-semibold ${LEVEL_COLOR[row.level]}`}
      >
        {row.level}
      </span>
      <span className="min-w-0 flex-1 truncate text-[12.5px] text-fg">
        <strong className="font-semibold">{row.actor}</strong> · [{row.module}] {row.message}
      </span>
      <span className="hidden shrink-0 font-aui-mono text-[11px] text-fg-faint nums sm:inline">
        {row.time.slice(11)}
      </span>
    </div>
  );
}

function FixedLogDemo(props: {
  height?: number | string;
  itemHeight?: number;
  overscan?: number;
  scrollbar?: 'hover' | 'scroll' | 'always';
  bordered?: boolean;
}) {
  const listRef = useRef<VirtualListHandle>(null);
  const statusRef = useRef<HTMLSpanElement>(null);

  const handleRangeChange = (r: { startIndex: number; endIndex: number }) => {
    if (statusRef.current) {
      statusRef.current.textContent = `10,000 条系统审计日志 · 当前渲染第 ${r.startIndex + 1}–${r.endIndex + 1} 条（${r.endIndex - r.startIndex + 1} 个 DOM 节点）`;
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
        <span ref={statusRef} className="mr-auto font-medium nums">
          10,000 条系统审计日志 · 当前渲染第 1–15 条（15 个 DOM 节点）
        </span>
        <Button
          size="sm"
          variant="soft"
          data-dd-jump-top=""
          onClick={() => listRef.current?.scrollToIndex(0, { align: 'start' })}
        >
          顶部
        </Button>
        <Button
          size="sm"
          variant="soft"
          data-dd-jump-mid=""
          onClick={() => listRef.current?.scrollToIndex(5000, { align: 'center' })}
        >
          第 5,000 条
        </Button>
        <Button
          size="sm"
          variant="soft"
          data-dd-jump-end=""
          onClick={() => listRef.current?.scrollToIndex(9999, { align: 'end' })}
        >
          底部
        </Button>
      </div>
      <VirtualList
        ref={listRef}
        items={LOGS_10K}
        height={props.height ?? 360}
        itemHeight={props.itemHeight ?? 48}
        overscan={props.overscan ?? 4}
        scrollbar={props.scrollbar ?? 'hover'}
        bordered={props.bordered ?? true}
        label="系统审计日志列表"
        onRangeChange={handleRangeChange}
        renderItem={renderFixedLogRow}
      />
    </div>
  );
}

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <FixedLogDemo
          height={args.height}
          itemHeight={args.itemHeight}
          overscan={args.overscan}
          scrollbar={args.scrollbar}
          bordered={args.bordered}
        />
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-3">
          <div className="text-xs font-semibold text-fg-muted">
            动态可变行高（ResizeObserver 自动测量缓存 · 10,000 条）
          </div>
          <VirtualList
            items={LOGS_10K}
            height={340}
            estimatedItemHeight={62}
            overscan={5}
            scrollbar="always"
            label="动态行高日志列表"
            getItemKey={(row) => row.id}
            renderItem={(row, index) => (
              <div className="flex flex-col gap-1 px-4 py-2.5 shadow-[inset_0_-1px_0_var(--color-hair)]">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-aui-mono text-[11px] text-fg-faint nums">#{index + 1}</span>
                  <span className="font-semibold text-fg">{row.actor}</span>
                  <span className="text-fg-muted">{row.module}</span>
                  <span className="ml-auto font-aui-mono text-[11px] text-fg-faint nums">
                    {row.time}
                  </span>
                </div>
                <div className="text-[12.5px] text-fg">{row.message}</div>
                {row.detail ? (
                  <div className="rounded-[6px] bg-surface-2 px-2.5 py-1.5 text-[11.5px] text-fg-muted">
                    {row.detail}
                  </div>
                ) : null}
              </div>
            )}
          />
        </div>
      )}
    </Themes>
  ),
};
