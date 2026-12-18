import type { Meta, StoryObj } from '@storybook/react-vite';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { Countdown } from './countdown';

const meta = {
  title: 'Data Display/Countdown',
  component: Countdown,
  args: {
    durationMs: (2 * 86400 + 5 * 3600 + 42 * 60 + 18) * 1000,
    format: 'DD:HH:MM:SS',
    variant: 'tiles',
    size: 'md',
    showMilliseconds: false,
    paused: false,
    title: '春季鎏金典藏礼遇截止',
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['plain', 'tiles'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    format: { control: 'select', options: ['DD:HH:MM:SS', 'HH:MM:SS', 'MM:SS'] },
  },
} satisfies Meta<typeof Countdown>;

export default meta;
type Story = StoryObj<typeof meta>;

function CountdownPlayground(args: React.ComponentProps<typeof Countdown>) {
  const [paused, setPaused] = useState(Boolean(args.paused));
  const [durationMs, setDurationMs] = useState(args.durationMs ?? 3_600_000);
  const [seed, setSeed] = useState(0);

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="soft" data-dd-pause="" onClick={() => setPaused((p) => !p)}>
          {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
          {paused ? '继续倒计时' : '暂停倒计时'}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          data-dd-reset=""
          onClick={() => {
            setPaused(false);
            setDurationMs(args.durationMs ?? 3_600_000);
            setSeed((s) => s + 1);
          }}
        >
          <RotateCcw className="size-3.5" />
          重置
        </Button>
      </div>
      <div className="rounded-control bg-surface p-4 shadow-elev-1">
        <Countdown
          key={seed}
          {...args}
          durationMs={durationMs}
          paused={paused}
          finishedText="活动已结束"
        />
      </div>
    </div>
  );
}

export const Playground: Story = {
  render: (args) => <Themes>{() => <CountdownPlayground {...args} />}</Themes>,
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-5">
          <div className="rounded-control bg-surface p-4 shadow-elev-1">
            <Countdown
              title="大尺寸金箔卡片倒计时"
              durationMs={(1 * 86400 + 11 * 3600 + 28 * 60 + 9) * 1000}
              format="DD:HH:MM:SS"
              variant="tiles"
              size="lg"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-control bg-surface p-4 shadow-elev-1">
              <Countdown
                title="简洁数字模式（含毫秒）"
                durationMs={18 * 60 * 1000 + 45 * 1000}
                format="MM:SS"
                showMilliseconds
                variant="plain"
                size="lg"
              />
            </div>
            <div className="rounded-control bg-surface p-4 shadow-elev-1">
              <Countdown
                title="自定义渲染与已结束态"
                durationMs={0}
                variant="plain"
                finishedText={
                  <span className="text-sm font-semibold text-ink">本轮限时申购已圆满结束</span>
                }
              />
            </div>
          </div>
        </div>
      )}
    </Themes>
  ),
};
