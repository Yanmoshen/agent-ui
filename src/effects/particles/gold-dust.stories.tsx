import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../../components/button/button';
import { Example, SceneThemes, range } from '../../showcase/effects-kit';
import { GoldDust } from './gold-dust';

const meta = {
  title: 'Effects/Particles/GoldDust',
  component: GoldDust,
  parameters: {
    docs: {
      description: {
        component:
          '金粉微粒：放在任何内容后面的金粉层。远、中、近三层：远处小而暗，近处大而虚（像镜头前的光斑），中间夹着慢慢翻转的金箔片，翻到正面会闪一下；穿过斜射的光柱时被照亮，偶尔闪出四角星；鼠标移动时近处的动得多、远处的动得少。滚出屏幕、切走标签页会停；减少动态效果时静止。',
      },
    },
  },
  args: {
    count: 90,
    speed: 6,
    twinkle: 6,
    parallax: true,
    shaft: true,
    vignette: true,
    backdrop: true,
    tone: 'dark',
  },
  argTypes: {
    count: range(10, 240, 1),
    speed: range(1, 20, 1),
    twinkle: range(0, 10, 1),
    tone: { control: 'inline-radio', options: ['dark', 'auto'] },
  },
  render: (args) => (
    <SceneThemes>
      {() => (
        <GoldDust {...args} className="grid h-[230px] place-items-center rounded-[10px]">
          <div className="fx-brand">AURUM</div>
        </GoldDust>
      )}
    </SceneThemes>
  ),
} satisfies Meta<typeof GoldDust>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A hero banner, a premium plan card on the page theme, and a quiet login backdrop. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <SceneThemes className="gap-[22px]">
      {() => (
        <>
          <Example label="首页横幅">
            <GoldDust className="flex w-full flex-col items-start gap-[10px] rounded-card px-[28px] py-[32px]">
              <h2 className="m-0 text-[30px] leading-[1.2] font-[800] text-[#FBEBB8]">
                年度会员 · 金卡
              </h2>
              <p className="m-0 max-w-[26em] text-[13px] text-[#CDBF9F]">
                全年不限次数的高级生成、专属客服与提前体验新功能。
              </p>
              <Button>立即开通</Button>
            </GoldDust>
          </Example>
          <Example label="套餐卡 · 跟随主题">
            <GoldDust
              tone="auto"
              backdrop={false}
              shaft={false}
              vignette={false}
              count={40}
              className="w-[240px] rounded-card bg-linear-to-b from-surface to-surface-tint px-[20px] py-[18px] shadow-elev-1"
            >
              <div className="text-[12px] text-fg-muted">专业版</div>
              <div className="text-[34px] font-[800] text-ink">¥98</div>
              <div className="text-[12px] text-fg-faint">每月 · 可随时取消</div>
            </GoldDust>
          </Example>
          <Example label="登录页背景 · 安静">
            <GoldDust
              count={36}
              speed={3}
              twinkle={3}
              parallax={false}
              className="grid h-[140px] w-full place-items-center rounded-card"
            >
              <span className="text-[15px] font-[650] tracking-[.2em] text-[#F3D58A]">
                欢迎回来
              </span>
            </GoldDust>
          </Example>
        </>
      )}
    </SceneThemes>
  ),
};
