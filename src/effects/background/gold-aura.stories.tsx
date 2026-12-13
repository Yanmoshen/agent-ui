import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, range } from '../../showcase/effects-kit';
import { AmbientStages, HeroCopy, Hint } from '../../showcase/ambient-kit';
import { btn } from '../../showcase/hover-kit';
import { GoldAura, type GoldAuraProps } from './gold-aura';
import { PaperGrain } from './paper-grain';

const meta = {
  title: 'Effects/Background/GoldAura',
  component: GoldAura,
  parameters: {
    docs: {
      description: {
        component:
          '金色光晕背景：两三团很大的柔和金光在内容后面慢慢漂移，像光透过琥珀。每团光是预先画好的径向渐变，偏心处有一点更暖的光芯；它们沿两条周期互不相同的缓动路径漂移，同时缓缓呼吸，所以看不出循环。鼠标移上来时，光会轻轻向鼠标偏，近的偏得多。全部用 transform 移动（合成器动画，从不动画 blur 滤镜）；滚出屏幕、切走标签页会停；减弱动态效果时静止。',
      },
    },
  },
  args: {
    count: 3,
    speed: 1,
    intensity: 0.8,
    size: 0.62,
    pointer: 36,
    smoothing: 0.7,
    wash: 0.5,
  },
  argTypes: {
    count: range(1, 5, 1),
    speed: range(0, 6, 0.1),
    intensity: range(0, 1, 0.05),
    size: range(0.2, 1.5, 0.01),
    pointer: range(0, 120, 1),
    smoothing: range(0, 1, 0.01),
    wash: range(0, 1, 0.05),
    colors: { control: 'object' },
    as: { control: false },
  },
  render: (args) => (
    <div>
      <Hint>
        光在文字后面慢慢漂移；把鼠标移到卡片上来回移动，光会轻轻偏向鼠标。调大 speed 看得更清楚。
      </Hint>
      <AmbientStages>
        {() => (
          <GoldAura
            {...args}
            className="w-full rounded-[18px] bg-surface px-[28px] py-[44px] shadow-elev-1"
          >
            <HeroCopy />
          </GoldAura>
        )}
      </AmbientStages>
    </div>
  ),
} satisfies Meta<GoldAuraProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A hero with aura and grain, a quiet sign-in backdrop and a custom-coloured panel. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <AmbientStages className="gap-[22px]">
      {() => (
        <>
          <Example label="首页主视觉 · 光晕 + 颗粒纸感 + 金箔纤维">
            <GoldAura
              count={3}
              size={0.7}
              className="w-full rounded-[20px] bg-surface shadow-elev-1"
            >
              <PaperGrain
                amount={0.35}
                flecks={0.55}
                className="rounded-[20px] px-[28px] py-[48px]"
              >
                <HeroCopy
                  eyebrow="限量 · 999 份"
                  title="鎏金岁月 · 年鉴"
                  body="一年的故事，装订成一本会发光的书。烫金封面、手工纸内页，附赠编号收藏证书。"
                />
              </PaperGrain>
            </GoldAura>
          </Example>
          <Example label="登录页背景 · 两团光、慢一点、不跟鼠标">
            <GoldAura
              count={2}
              speed={0.6}
              intensity={0.6}
              pointer={0}
              className="grid w-full place-items-center rounded-[18px] bg-surface-2 px-[20px] py-[36px]"
            >
              <form
                className="flex w-[260px] flex-col gap-[10px] rounded-[16px] bg-surface p-[18px] shadow-elev-1"
                onSubmit={(e) => e.preventDefault()}
              >
                <div className="text-[16px] font-[750]">欢迎回来</div>
                <input
                  className="h-[36px] rounded-control border-0 bg-surface-2 px-[12px] text-[13px] text-fg outline-none"
                  placeholder="手机号或邮箱"
                  aria-label="手机号或邮箱"
                />
                <input
                  className="h-[36px] rounded-control border-0 bg-surface-2 px-[12px] text-[13px] text-fg outline-none"
                  placeholder="密码"
                  type="password"
                  aria-label="密码"
                />
                <button type="submit" className={`${btn.base} ${btn.solid} w-full`}>
                  登录
                </button>
              </form>
            </GoldAura>
          </Example>
          <Example label="自定义颜色 · 香槟与玫瑰金">
            <GoldAura
              colors={['rgba(240, 190, 160, 0.5)', 'rgba(249, 226, 170, 0.55)']}
              count={2}
              size={0.85}
              className="w-full rounded-[18px] bg-surface px-[24px] py-[30px]"
            >
              <div className="text-[13px] text-fg-muted">本月会员礼</div>
              <div className="mt-[4px] text-[22px] font-[800]">玫瑰金香氛礼盒</div>
              <div className="mt-[6px] text-[13px] text-ink nums">¥ 368 · 会员 8 折</div>
            </GoldAura>
          </Example>
        </>
      )}
    </AmbientStages>
  ),
};
