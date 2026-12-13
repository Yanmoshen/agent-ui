import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { Button } from '../../components/button/button';
import { Example, SceneThemes, range } from '../../showcase/effects-kit';
import { ChampagneProgress } from './champagne-progress';

const meta = {
  title: 'Effects/Story/ChampagneProgress',
  component: ChampagneProgress,
  parameters: {
    docs: {
      description: {
        component:
          '香槟进度条：玻璃酒槽，两端是金色金属箍，玻璃上有高光和水珠。酒液越往右越深，前沿翻着细沫、会晃，底部一串串气泡往上冒；经过 25%、50%、75% 的刻度时闪一下；到 100% 右端瓶塞“啵”地弹飞，冒出一顶泡沫。数字滚动。真正的 progressbar（aria 值跟随 value）。',
      },
    },
  },
  args: {
    value: 38,
    label: '正在导入文件',
    completeLabel: '导入完成',
    bubbles: 16,
    slosh: 6,
  },
  argTypes: {
    value: range(0, 100, 1),
    bubbles: range(0, 30, 1),
    slosh: range(0, 10, 1),
    label: { control: 'text' },
    completeLabel: { control: 'text' },
  },
  render: function Render({ value, ...args }) {
    const [v, setV] = React.useState(value);
    const timer = React.useRef(0);
    React.useEffect(() => setV(value), [value]);
    React.useEffect(() => () => window.clearTimeout(timer.current), []);
    // the sample's 模拟导入: from 0 to 100 in random steps
    const simulate = () => {
      window.clearTimeout(timer.current);
      let x = 0;
      setV(0);
      const step = () => {
        x = Math.min(100, x + 4 + Math.random() * 13);
        setV(x);
        if (x < 100) timer.current = window.setTimeout(step, 260 + Math.random() * 380);
      };
      timer.current = window.setTimeout(step, 500);
    };
    return (
      <div className="flex flex-col items-start gap-[12px]">
        <Button variant="soft" size="sm" data-fx-sim="" onClick={simulate}>
          模拟导入
        </Button>
        <div className="w-full">
          <SceneThemes>
            {() => (
              <div className="fx-stage h-[190px]!">
                <ChampagneProgress {...args} value={v} className="w-[min(520px,86%)]!" />
              </div>
            )}
          </SceneThemes>
        </div>
      </div>
    );
  },
} satisfies Meta<typeof ChampagneProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Uploads() {
  const files = [
    ['年度报告.pdf', 100],
    ['素材包.zip', 64],
    ['发布会.mp4', 12],
  ] as const;
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-[14px] rounded-card bg-surface p-[16px] shadow-elev-1">
      <span className="text-[13px] font-[650]">上传队列</span>
      {files.map(([name, v]) => (
        <ChampagneProgress
          key={name}
          value={v}
          label={name}
          completeLabel={`${name} · 已完成`}
          bubbles={10}
        />
      ))}
    </div>
  );
}

function Goal() {
  const [v, setV] = React.useState(72);
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-[10px] rounded-card bg-surface p-[16px] shadow-elev-1">
      <ChampagneProgress value={v} label="本月目标：签约 50 家" completeLabel="目标达成！" />
      <div className="flex gap-[8px]">
        <Button size="sm" variant="soft" onClick={() => setV((x) => Math.min(100, x + 10))}>
          +10%
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setV(72)}>
          重置
        </Button>
      </div>
    </div>
  );
}

/** An upload queue and a goal panel that pops the cork when reached. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <SceneThemes className="gap-[22px]">
      {() => (
        <>
          <Example label="进度面板：上传队列">
            <Uploads />
          </Example>
          <Example label="目标进度：到 100% 开香槟">
            <Goal />
          </Example>
        </>
      )}
    </SceneThemes>
  ),
};
