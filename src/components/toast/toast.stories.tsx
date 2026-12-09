import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../button/button';
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastIcon,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  type ToastVariant,
} from './toast';

const meta = {
  title: 'Components/Toast',
  component: Toast,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

const MSG: Record<ToastVariant, [string, string]> = {
  success: ['周报已发送', '三条要点已发到“产品组”群里'],
  error: ['同步失败', '知识库连接超时，30 秒后重试'],
  warning: ['存储快满了', '已用 92%，建议清理过期会话'],
  info: ['新消息', '客服助手有 3 封草稿等你确认'],
  default: ['智能体已保存', '「周报助手」的改动都存好了'],
};
const ORDER: ToastVariant[] = ['success', 'error', 'warning', 'info', 'default'];
const NAME: Record<ToastVariant, string> = {
  success: '成功',
  error: '失败',
  warning: '提醒',
  info: '新消息',
  default: '默认',
};

/** A fixed-theme stage with its own static viewport, so light and dark sit side by side. */
function Stage({
  theme,
  children,
  className,
}: {
  theme: 'light' | 'dark';
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        theme === 'dark' ? 'dark' : 'light',
        'flex min-w-0 flex-col gap-3 rounded-card bg-page p-4 text-fg shadow-[inset_0_0_0_1px_var(--color-hair)]',
        className,
      )}
    >
      <span className="text-[11px] text-fg-faint">{theme === 'dark' ? '暗色' : '亮色'}</span>
      {children}
    </div>
  );
}

function StaticToasts({ variants, run }: { variants: ToastVariant[]; run: number }) {
  return (
    <ToastProvider duration={Infinity}>
      <ToastViewport className="static max-w-none items-start p-0" label="通知 ({hotkey})" />
      {variants.map((v) => (
        <Toast key={`${v}-${run}`} defaultOpen variant={v}>
          <ToastIcon />
          <div className="min-w-0 flex-1">
            <ToastTitle>{MSG[v][0]}</ToastTitle>
            <ToastDescription>{MSG[v][1]}</ToastDescription>
          </div>
        </Toast>
      ))}
    </ToastProvider>
  );
}

/** Every status, light and dark. They write themselves on mount; "重放" plays it again. */
export const Overview: Story = {
  render: function Render() {
    const [run, setRun] = useState(0);
    return (
      <div className="flex flex-col gap-3">
        <div>
          <Button size="sm" variant="soft" onClick={() => setRun((r) => r + 1)}>
            重放
          </Button>
        </div>
        <div className="grid max-w-[720px] grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-3">
          <Stage theme="light">
            <StaticToasts variants={ORDER} run={run} />
          </Stage>
          <Stage theme="dark">
            <StaticToasts variants={ORDER} run={run} />
          </Stage>
        </div>
      </div>
    );
  },
};

interface Item {
  id: number;
  variant: ToastVariant;
  open: boolean;
}

function Launcher({ duration, long = false }: { duration?: number; long?: boolean }) {
  const [items, setItems] = useState<Item[]>([]);
  const push = (variant: ToastVariant) =>
    setItems((list) => [...list, { id: Date.now() + Math.random(), variant, open: true }]);
  const setOpen = (id: number, open: boolean) =>
    setItems((list) => list.map((t) => (t.id === id ? { ...t, open } : t)));
  return (
    <ToastProvider swipeDirection="right" duration={duration}>
      <div className="flex flex-wrap gap-2">
        {ORDER.map((v) => (
          <Button key={v} size="sm" variant="soft" onClick={() => push(v)}>
            {NAME[v]}
          </Button>
        ))}
      </div>
      {items.map((t) => (
        <Toast key={t.id} variant={t.variant} open={t.open} onOpenChange={(o) => setOpen(t.id, o)}>
          <ToastIcon />
          <div className="min-w-0 flex-1">
            <ToastTitle>
              {long ? '知识库同步完成，但有部分文档因为格式问题被跳过' : MSG[t.variant][0]}
            </ToastTitle>
            <ToastDescription>
              {long
                ? '共处理 128 篇文档，成功 121 篇，跳过 7 篇（PDF 扫描件无法识别文字）。可以在同步记录里查看被跳过的文件，转换格式后重新上传。'
                : MSG[t.variant][1]}
            </ToastDescription>
          </div>
          {t.variant === 'error' ? <ToastAction altText="重试同步">重试</ToastAction> : null}
          <ToastClose aria-label="关闭" />
        </Toast>
      ))}
      <ToastViewport label="通知 ({hotkey})" />
    </ToastProvider>
  );
}

/** Push several: they stack, and each writes, flourishes and dissolves on its own. */
export const Stacked: Story = { render: () => <Launcher /> };

/** Long title and body: the pen sweeps the measured text width, so it simply moves faster. */
export const LongText: Story = { render: () => <Launcher long /> };

/** `duration` on the provider (or per toast). Here 2.4s instead of the default 5.6s. */
export const CustomDuration: Story = { render: () => <Launcher duration={2400} /> };

/**
 * With reduced motion the text and icon appear at once, there is no dust and no shake,
 * and the exit is a short fade. This stage forces it with `data-aui-reduced-motion`;
 * in an app it follows the OS setting.
 */
export const ReducedMotion: Story = {
  render: () => (
    <div data-aui-reduced-motion="" className="grid max-w-[720px] gap-3 sm:grid-cols-2">
      <Stage theme="light">
        <StaticToasts variants={['success', 'error']} run={0} />
      </Stage>
      <Stage theme="dark">
        <StaticToasts variants={['warning', 'info']} run={0} />
      </Stage>
    </div>
  ),
};
