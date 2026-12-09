import type { Meta, StoryObj } from '@storybook/react-vite';
import { Info, TriangleAlert, X } from 'lucide-react';
import { useState } from 'react';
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
} from './toast';

const meta = {
  title: 'Components/Toast',
  component: Toast,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Solid status disc: drop the foil gradient, bolder glyph. */
const statusIcon = 'bg-none [&_svg]:stroke-[2.5]';

/** Static, always-open toasts laid out in the page so every variant is visible at once. */
export const Overview: Story = {
  render: () => (
    <ToastProvider duration={Infinity}>
      <ToastViewport className="static max-w-none items-start p-0" label="通知 ({hotkey})" />
      <div className="flex flex-col items-start gap-3">
        <Toast open>
          <ToastIcon />
          <ToastTitle>智能体「周报助手」已保存</ToastTitle>
          <ToastAction altText="撤销保存">撤销</ToastAction>
        </Toast>
        <Toast open>
          <ToastIcon />
          <div className="flex min-w-0 flex-col">
            <ToastTitle>同步完成</ToastTitle>
            <ToastDescription>知识库新增 32 篇文档。</ToastDescription>
          </div>
          <ToastAction altText="查看文档">查看</ToastAction>
          <ToastClose aria-label="关闭" />
        </Toast>
        {/* The toast is dark glass in both themes, so status icons use the bright
            dark-theme tones as a solid disc with a dark glyph, like the gold check. */}
        <Toast open>
          <ToastIcon className={`${statusIcon} bg-[#f59a92] text-[#4a0e09]`}>
            <X />
          </ToastIcon>
          <ToastTitle>向量库连接超时</ToastTitle>
          <ToastAction altText="重试同步">重试</ToastAction>
          <ToastClose aria-label="关闭" />
        </Toast>
        <Toast open>
          <ToastIcon className={`${statusIcon} bg-[#f8a66b] text-[#4a2206]`}>
            <TriangleAlert />
          </ToastIcon>
          <ToastTitle>本月 Token 已用 60%</ToastTitle>
          <ToastAction altText="查看用量">查看用量</ToastAction>
        </Toast>
        <Toast open>
          <ToastIcon className={`${statusIcon} bg-[#8db4f5] text-[#0b2350]`}>
            <Info />
          </ToastIcon>
          <ToastTitle>“深度”模式现在支持更长的上下文</ToastTitle>
          <ToastAction altText="了解新模型">了解</ToastAction>
        </Toast>
        <Toast open>
          <ToastTitle>没有图标、没有按钮的简短提示</ToastTitle>
        </Toast>
      </div>
    </ToastProvider>
  ),
};

/** Click the button to show a toast in the bottom-right viewport. */
export const Interactive: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    const [count, setCount] = useState(0);
    return (
      <ToastProvider swipeDirection="right" duration={5000}>
        <Button
          onClick={() => {
            setOpen(false);
            window.setTimeout(() => {
              setCount((c) => c + 1);
              setOpen(true);
            }, 80);
          }}
        >
          保存智能体
        </Button>
        <Toast open={open} onOpenChange={setOpen}>
          <ToastIcon />
          <ToastTitle>智能体「周报助手」已保存（第 {count} 次）</ToastTitle>
          <ToastAction altText="撤销保存" onClick={() => setCount((c) => Math.max(0, c - 1))}>
            撤销
          </ToastAction>
          <ToastClose aria-label="关闭" />
        </Toast>
        <ToastViewport label="通知 ({hotkey})" />
      </ToastProvider>
    );
  },
};
