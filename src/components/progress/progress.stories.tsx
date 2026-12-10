import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { FileLineIcon, UploadLineIcon } from '../../showcase/feedback-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { Progress, TopLoadingBar } from './progress';

const meta = {
  title: 'Components/Progress',
  component: Progress,
  args: { value: 62, 'aria-label': '上传进度', size: 'md', active: false },
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

const Sub = ({ children }: { children: React.ReactNode }) => (
  <span className="mt-4 mb-2 block text-[11px] text-fg-faint">{children}</span>
);

function Upload() {
  const [v, setV] = useState(0);
  const [running, setRunning] = useState(false);
  const [rounds, setRounds] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const start = () => {
    clearInterval(timer.current);
    let x = 0;
    setV(0);
    setRunning(true);
    timer.current = setInterval(() => {
      x = Math.min(100, x + 2 + ((x * 7) % 9));
      setV(x);
      if (x >= 100) {
        clearInterval(timer.current);
        setRunning(false);
        setRounds((n) => n + 1);
      }
    }, 160);
  };
  const done = v >= 100;
  return (
    <>
      <div className="flex items-center gap-[10px]">
        <span className="grid size-8 flex-none place-items-center rounded-[9px] bg-soft text-ink [&_svg]:size-4">
          <FileLineIcon />
        </span>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex justify-between gap-2 text-[12.5px]">
            季度报告.pdf <span className="text-[12px] text-fg-faint">4.2 MB</span>
          </div>
          <Progress aria-label="上传进度" value={v} active={running} />
        </div>
        <span className="inline-flex w-[46px] flex-none items-center justify-end font-aui-mono text-[12px] font-semibold text-ink nums">
          {done ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.6}
              strokeLinecap="round"
              className="size-[14px] text-success"
              aria-label="完成"
            >
              <path
                pathLength={1}
                d="M5 12.5l4.5 4.5L19 7"
                className="[animation:aui-fb-draw_.35s_var(--ease-smooth)_forwards] [stroke-dasharray:1] [stroke-dashoffset:1]"
              />
            </svg>
          ) : (
            `${v}%`
          )}
        </span>
      </div>
      <Button
        size="sm"
        variant="soft"
        className="mt-[10px]"
        icon={<UploadLineIcon />}
        disabled={running}
        onClick={start}
      >
        {rounds ? '再传一次' : '开始上传'}
      </Button>
    </>
  );
}

const STEPS = ['选择套餐', '填写地址', '确认订单', '付款', '完成'];
function Steps() {
  const [st, setSt] = useState(2);
  return (
    <>
      <Progress
        aria-label="下单步骤"
        steps={5}
        value={st}
        valueText={`第 ${st} 步，共 5 步：${STEPS[st - 1]}`}
      />
      <div className="mt-2 flex items-center justify-between gap-2 text-[12px] text-fg-muted">
        <span>
          第 <b className="font-semibold text-fg">{st}</b> 步，共 5 步 · {STEPS[st - 1]}
        </span>
        <span className="flex gap-2">
          <Button size="sm" variant="ghost" disabled={st <= 1} onClick={() => setSt(st - 1)}>
            上一步
          </Button>
          <Button size="sm" variant="soft" disabled={st >= 5} onClick={() => setSt(st + 1)}>
            下一步
          </Button>
        </span>
      </div>
    </>
  );
}

function TopBarDemo() {
  const [loading, setLoading] = useState(false);
  const run = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1600);
  };
  return (
    <>
      <div className="relative h-[72px] overflow-hidden rounded-[9px] bg-page shadow-[0_0_0_1px_var(--color-hair-strong),var(--aui-inset)]">
        <TopLoadingBar loading={loading} position="absolute" label="页面加载中" />
        <div className="absolute top-5 left-[14px] h-1.5 w-2/5 rounded-[3px] bg-surface-2" />
        <div className="absolute top-9 right-[14px] left-[14px] h-1.5 rounded-[3px] bg-surface-2" />
        <div className="absolute top-[52px] right-[40%] left-[14px] h-1.5 rounded-[3px] bg-surface-2" />
      </div>
      <Button size="sm" variant="ghost" className="mt-[10px]" onClick={run} disabled={loading}>
        模拟页面跳转
      </Button>
    </>
  );
}

const Demo = () => (
  <Cell
    n="05"
    title="进度条"
    en="Progress"
    hint="金色从左到右越来越深（和滑块同一套颜色）。进行中有一道光在已完成的部分里流动，完成时亮一下、换成打勾。"
  >
    <Upload />
    <Sub>不知道要多久：一段金光来回跑</Sub>
    <Progress aria-label="正在准备" />
    <Sub>分步：每段取整条渐变里对应的那一截颜色</Sub>
    <Steps />
    <Sub>页面顶部的加载细线</Sub>
    <TopBarDemo />
  </Cell>
);

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-[360px]">
      <Progress {...args} />
    </div>
  ),
};

/** Prototype card 05: upload with sheen and finish glow, indeterminate, steps, top loading bar. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Sizes and fixed values: every position keeps its shade (compare 30% with 90%). */
export const Values: Story = {
  render: () => (
    <div className="flex max-w-[360px] flex-col gap-3">
      {[10, 30, 60, 90, 100].map((v) => (
        <Progress key={v} aria-label={`${v}%`} value={v} />
      ))}
      <Progress aria-label="sm" size="sm" value={70} />
      <Progress aria-label="lg" size="lg" value={70} active />
    </div>
  ),
};
