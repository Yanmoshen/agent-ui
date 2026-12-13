import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { Button } from '../../components/button/button';
import { Example, ReplayButton, SceneReplay, SceneThemes, range } from '../../showcase/effects-kit';
import { CelebrateButton, useCelebrate, type CelebrateButtonProps } from './celebrate';

type Args = CelebrateButtonProps & {
  /** Flakes land on the stage floor (story only: passes floor="parent"). */
  landOnFloor: boolean;
};

const meta = {
  title: 'Effects/Particles/Celebrate',
  component: CelebrateButton,
  parameters: {
    docs: {
      description: {
        component:
          '撒金粉庆祝：点按钮时按钮一缩一弹，先一闪、荡开一圈金色冲击波，金箔片翻着跟头喷出（翻到正面时反光），还有卷曲翻面的金色彩带；落到台面的金箔会躺平停住再慢慢消失。也可以从屏幕顶上撒下来。代码里用 useCelebrate() 的 burst(元素或坐标, 选项) 和 shower(选项)。',
      },
    },
  },
  args: {
    count: 160,
    power: 11,
    gravity: 9,
    spread: 70,
    bounce: true,
    landOnFloor: true,
    maxParticles: 900,
  },
  argTypes: {
    count: range(30, 400, 1),
    power: range(4, 20, 1),
    gravity: range(2, 20, 1),
    spread: range(20, 160, 1),
    landOnFloor: { control: 'boolean', table: { category: 'Story' } },
    floor: { control: false },
    maxParticles: range(100, 1600, 50),
    dark: { control: false },
  },
  render: function Render({ landOnFloor, ...args }) {
    const buttons = React.useRef<(HTMLButtonElement | null)[]>([]);
    const { shower } = useCelebrate();
    return (
      <SceneReplay
        onReplay={() => {
          // one burst per frame, like two real clicks (not both in one task)
          const [a, b] = buttons.current;
          a?.click();
          requestAnimationFrame(() => b?.click());
        }}
        tools={
          <Button
            variant="soft"
            size="sm"
            onClick={() => shower({ count: args.count, gravity: args.gravity })}
          >
            从顶上撒下
          </Button>
        }
      >
        <SceneThemes>
          {(t) => (
            <div className="fx-stage fx-floor">
              <CelebrateButton
                {...args}
                ref={(el) => {
                  buttons.current[t === 'light' ? 0 : 1] = el;
                }}
                size="lg"
                floor={landOnFloor ? 'parent' : null}
              >
                提交成功
              </CelebrateButton>
            </div>
          )}
        </SceneThemes>
      </SceneReplay>
    );
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function SubmitForm() {
  const { burst } = useCelebrate();
  const [sent, setSent] = React.useState(false);
  return (
    <form
      className="flex w-full max-w-[300px] flex-col gap-[8px] rounded-card bg-surface p-[14px] shadow-elev-1"
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
        const btn = e.currentTarget.querySelector('button');
        if (btn) burst(btn, { count: 120, floor: e.currentTarget });
      }}
    >
      <span className="text-[13px] font-[650]">意见反馈</span>
      <textarea
        defaultValue="新版本很好用！"
        rows={2}
        className="resize-none rounded-control bg-surface-2 p-[8px] text-[13px] text-fg outline-none"
      />
      <Button type="submit">{sent ? '已提交，谢谢！' : '提交'}</Button>
    </form>
  );
}

function Milestone() {
  const { shower } = useCelebrate({ count: 120 });
  return (
    <div className="flex w-full max-w-[300px] items-center justify-between gap-[12px] rounded-card bg-surface p-[14px] shadow-elev-1">
      <div>
        <div className="text-[13px] font-[650]">第 1000 次生成</div>
        <div className="text-[12px] text-fg-muted">恭喜达成里程碑</div>
      </div>
      <ReplayButton label="撒金粉" onClick={() => shower()} />
    </div>
  );
}

function LikeAnywhere() {
  const { burst } = useCelebrate({ count: 50, power: 7, spread: 120 });
  return (
    <button
      type="button"
      className="h-[90px] w-full max-w-[300px] cursor-pointer rounded-card border-0 bg-soft text-[13px] text-ink"
      onClick={(e) => burst({ x: e.clientX, y: e.clientY })}
    >
      点这里任意位置：从点击处撒出
    </button>
  );
}

/** A submit-success celebration, a milestone shower and a burst from the click point. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <SceneThemes className="gap-[22px]">
      {() => (
        <>
          <Example label="提交成功">
            <SubmitForm />
          </Example>
          <Example label="里程碑：从顶上撒下">
            <Milestone />
          </Example>
          <Example label="从坐标撒出">
            <LikeAnywhere />
          </Example>
        </>
      )}
    </SceneThemes>
  ),
};
