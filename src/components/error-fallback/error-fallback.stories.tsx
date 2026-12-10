import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { ErrorBoundary, ErrorFallback } from './error-fallback';

const meta = {
  title: 'Components/ErrorFallback',
  component: ErrorFallback,
  args: {
    title: '这一块没加载出来',
    description: '页面其他部分不受影响。',
    retryLabel: '重试',
    copyLabel: '复制错误信息',
    copiedLabel: '已复制',
    detailsLabel: '错误详情',
  },
} satisfies Meta<typeof ErrorFallback>;

export default meta;
type Story = StoryObj<typeof meta>;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const STACK = `TypeError: Cannot read properties of undefined (reading 'map')
    at VisitsChart (visits-chart.tsx:42:18)
    at renderWithHooks (react-dom.js:15486:18)
    at updateFunctionComponent (react-dom.js:19617:20)`;
const HS = [42, 58, 36, 74, 66, 88, 52, 94, 70, 60, 82, 98];

function VisitsChart({ broken }: { broken: boolean }) {
  if (broken) {
    const err = new TypeError("Cannot read properties of undefined (reading 'map')");
    err.stack = STACK;
    throw err;
  }
  return (
    <div className="flex h-[120px] items-end gap-[7px] px-0.5">
      {HS.map((h, i) => (
        <i
          key={i}
          className="flex-1 origin-bottom [animation:aui-bar-grow_.6s_var(--ease-spring)_both] rounded-[4px_4px_2px_2px] bg-linear-to-b from-[#e8bc55] to-[#b9861e] shadow-[inset_0_1px_0_rgba(255,255,255,.5)]"
          style={{ height: `${h}%`, animationDelay: `${i * 40}ms` }}
        />
      ))}
    </div>
  );
}

function Demo() {
  const [broken, setBroken] = useState(false);
  return (
    <Cell
      n="13"
      title="出错兜底"
      en="ErrorFallback"
      hint="某一块出错时只替换这一块，页面其他地方照常用。可以重试、复制错误信息、展开看详情。小组件用一行的简版。"
    >
      <style>{'@keyframes aui-bar-grow { from { transform: scaleY(0); } }'}</style>
      <div className="rounded-[10px] bg-surface-2 px-3 pt-[10px] pb-3 shadow-inset">
        <div className="mb-2 flex items-center justify-between text-[13px] font-semibold">
          访问量
          <Button size="sm" variant="ghost" disabled={broken} onClick={() => setBroken(true)}>
            模拟出错
          </Button>
        </div>
        <ErrorBoundary
          onReset={async () => {
            await wait(900);
            setBroken(false);
          }}
          resetKeys={[broken]}
          fallbackProps={{
            title: '这一块没加载出来',
            description: '页面其他部分不受影响。',
            retryLabel: '重试',
            copyLabel: '复制错误信息',
            copiedLabel: '已复制',
            detailsLabel: '错误详情',
          }}
        >
          <VisitsChart broken={broken} />
        </ErrorBoundary>
      </div>
      <span className="mt-4 mb-2 block text-[11px] text-fg-faint">一行简版</span>
      <InlineDemo />
    </Cell>
  );
}

function InlineDemo() {
  const [ok, setOk] = useState(false);
  if (ok) {
    return (
      <div className="flex min-h-11 items-center gap-[10px] rounded-[10px] bg-surface-2 px-[10px] py-2 text-[12.5px] shadow-inset">
        <b className="mr-auto font-semibold">最近动态</b>
        <span className="text-fg-muted">3 条新动态</span>
        <button type="button" className="aui-ef-link focus-ring" onClick={() => setOk(false)}>
          再演示一次
        </button>
      </div>
    );
  }
  return (
    <ErrorFallback
      variant="inline"
      title="最近动态"
      description="加载失败"
      retryLabel="重试"
      retryingLabel="正在重试…"
      onRetry={async () => {
        await wait(800);
        setOk(true);
      }}
    />
  );
}

export const Playground: Story = {
  args: { error: Object.assign(new TypeError('x'), { stack: STACK }), onRetry: () => wait(900) },
};

/** Prototype card 13: break the chart, retry, copy the error, open the details; inline variant. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** The fallback on its own, details open. */
export const Fallback: Story = {
  render: (args) => (
    <div className="max-w-[420px] rounded-[10px] bg-surface-2 p-3 shadow-inset">
      <ErrorFallback {...args} details={STACK} onRetry={() => wait(900)} />
    </div>
  ),
};

export const Inline: Story = {
  render: () => (
    <div className="max-w-[420px]">
      <ErrorFallback
        variant="inline"
        title="最近动态"
        description="加载失败"
        retryLabel="重试"
        onRetry={() => wait(800)}
      />
    </div>
  ),
};
