import type { Meta, StoryObj } from '@storybook/react-vite';
import { Sparkles } from 'lucide-react';
import * as React from 'react';
import { Example, color, range } from '../../showcase/effects-kit';
import { AmbientStages, Hint } from '../../showcase/ambient-kit';
import { btn } from '../../showcase/hover-kit';
import { BorderFlow, type BorderFlowProps } from '../hover/border-flow';

/*
 * 流光边框 is BorderFlow (batch 6) with `always`: the same rim, streak and glow, running all
 * the time instead of on hover.
 */
const meta = {
  title: 'Effects/Background/FlowBorder',
  component: BorderFlow,
  parameters: {
    docs: {
      description: {
        component:
          '流光边框：一道光一直沿着元素的边缘绕圈（不只是悬停时）。就是 BorderFlow 加上 always：出现在屏幕上时从静止慢慢加速，滚出屏幕或切走标签页时停在原处，回来接着转；paused 让它保持速度滑行减速，停在亮着的边上。悬停只让外圈的光晕更亮。光带是遮罩里旋转的锥形渐变（合成器动画），不碰布局；减弱动态时边缘静止发亮。',
      },
    },
  },
  args: {
    always: true,
    paused: false,
    speed: 3.2,
    length: 120,
    rimWidth: 1.5,
    duration: 1200,
    glow: 14,
  },
  argTypes: {
    always: { control: false },
    paused: { control: 'boolean' },
    speed: range(0.6, 10, 0.1),
    length: range(20, 300, 5),
    rimWidth: range(0.5, 5, 0.1),
    duration: range(200, 3000, 10),
    glow: range(0, 48, 1),
    baseColor: color,
    colors: { control: 'object' },
    as: { control: false },
    asChild: { control: false },
  },
  render: (args) => (
    <div>
      <Hint>光带一直绕着边缘跑；打开 paused 看它慢慢滑行停下，关掉后又从静止加速。</Hint>
      <AmbientStages>
        {() => (
          <div className="grid min-h-[220px] place-items-center">
            <BorderFlow {...args} asChild>
              <div className="w-[260px] rounded-[18px] bg-surface px-[20px] py-[18px] shadow-elev-1">
                <div className="flex items-center gap-[6px] text-[12px] font-[650] text-ink">
                  <Sparkles className="size-[14px]" aria-hidden="true" />
                  推荐
                </div>
                <div className="mt-[6px] text-[20px] font-[800]">专业版 · 年付</div>
                <div className="mt-[4px] text-[12.5px] text-fg-muted">
                  无限项目 · 优先客服 · 专属主题
                </div>
                <div className="mt-[10px] text-[24px] font-[800] text-ink nums">
                  ¥ 980<span className="text-[12px] font-[550] text-fg-muted"> / 年</span>
                </div>
              </div>
            </BorderFlow>
          </div>
        )}
      </AmbientStages>
    </div>
  ),
} satisfies Meta<BorderFlowProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Generating() {
  const [busy, setBusy] = React.useState(true);
  return (
    <div className="flex w-full flex-col gap-[8px]">
      <BorderFlow always paused={!busy} speed={2.2} length={90} rimWidth={2} asChild>
        <div className="w-full rounded-[14px] bg-surface px-[14px] py-[12px] text-[13px] leading-[1.7] text-fg-muted shadow-elev-1">
          {busy
            ? '正在为你写一封感谢信，请稍等…'
            : '已生成：亲爱的林老师，感谢您这一年的耐心与鼓励……'}
        </div>
      </BorderFlow>
      <button
        type="button"
        className={`${btn.base} ${btn.soft} self-start`}
        onClick={() => setBusy((b) => !b)}
      >
        {busy ? '模拟完成' : '再生成一次'}
      </button>
    </div>
  );
}

/** A featured plan, a generating input and a hero badge. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <AmbientStages className="gap-[22px]">
      {() => (
        <>
          <Example label="推荐套餐 · 慢、光带长">
            <BorderFlow always speed={4.4} length={170} rimWidth={2} asChild>
              <div className="w-[230px] rounded-[16px] bg-surface p-[16px] shadow-elev-1">
                <div className="text-[12px] font-[650] text-ink">最受欢迎</div>
                <div className="mt-[4px] text-[18px] font-[800]">团队版</div>
                <div className="mt-[6px] text-[12px] text-fg-muted">10 人起 · 共享素材库</div>
              </div>
            </BorderFlow>
          </Example>
          <Example label="AI 生成中 · 完成后滑行停下">
            <Generating />
          </Example>
          <Example label="徽章 · 细边快转">
            <BorderFlow always speed={1.8} length={70} rimWidth={1} glow={8} asChild>
              <span className="inline-flex rounded-full bg-surface px-[14px] py-[6px] text-[12.5px] font-[650] text-ink">
                新功能 · 金色主题
              </span>
            </BorderFlow>
          </Example>
        </>
      )}
    </AmbientStages>
  ),
};
