import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { CircularProgress } from './circular-progress';

const meta = {
  title: 'Components/CircularProgress',
  component: CircularProgress,
  args: { value: 35, size: 'lg', 'aria-label': '处理进度' },
} satisfies Meta<typeof CircularProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const [v, setV] = useState(35);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const set = (x: number) => {
    clearInterval(timer.current);
    setV(Math.max(0, Math.min(100, x)));
  };
  const run = () => {
    clearInterval(timer.current);
    let x = 0;
    setV(0);
    timer.current = setInterval(() => {
      x = Math.min(100, x + 9 + ((x * 3) % 10));
      setV(x);
      if (x >= 100) clearInterval(timer.current);
    }, 450);
  };
  return (
    <Cell
      n="06"
      title="环形进度"
      en="CircularProgress"
      hint="顺时针越转越深，最前面有一颗发光的金珠；中间的数字跟着滚。到 100% 数字换成打勾，整圈亮一下。"
    >
      <div className="flex flex-wrap items-center gap-[18px]">
        <CircularProgress aria-label="处理进度" value={v} />
        <div className="flex flex-col gap-[10px] text-[12.5px] text-fg-muted">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => set(v - 10)}>
              −10
            </Button>
            <Button size="sm" variant="ghost" onClick={() => set(v + 10)}>
              +10
            </Button>
            <Button size="sm" variant="soft" onClick={run}>
              跑一遍
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <CircularProgress aria-label="同步进度" size="xs" value={62} />
            <span>
              行内小号：<b className="font-semibold text-fg">同步中 5/8</b>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <CircularProgress aria-label="加载中" size="sm" />
            <span>不知道进度时：彗星尾巴转圈</span>
          </div>
        </div>
      </div>
    </Cell>
  );
}

export const Playground: Story = {};

/** Prototype card 06: ±10, a full run to the check, inline xs and the indeterminate comet. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-5">
      <CircularProgress aria-label="xs" size="xs" value={62} />
      <CircularProgress aria-label="sm" size="sm" value={62} />
      <CircularProgress aria-label="md" size="md" value={62} />
      <CircularProgress aria-label="lg" size="lg" value={62} />
      <CircularProgress aria-label="完成" size="lg" value={100} />
    </div>
  ),
};
