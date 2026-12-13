import type { Meta, StoryObj } from '@storybook/react-vite';
import { Bell, ChevronRight, Heart, Lock, Palette, User } from 'lucide-react';
import { Example, color, range } from '../../showcase/effects-kit';
import { AmbientStages, Hint } from '../../showcase/ambient-kit';
import { Art, btn } from '../../showcase/hover-kit';
import { ClickRipple, type ClickRippleProps } from './click-ripple';

const meta = {
  title: 'Effects/Background/ClickRipple',
  component: ClickRipple,
  parameters: {
    docs: {
      description: {
        component:
          '点击波纹：按下时，从点击的位置扩散出两圈柔和的金色波纹（第一圈亮一些，第二圈淡一些、慢一些），按住时手指下面还有一团暖光，松开后淡去；全部裁在元素的圆角里。键盘按 Enter / 空格（或读屏软件触发点击）时从中心扩散。和 HoverRipple 共用同一套波纹池：几个装饰用的 span，用 Web Animations API 只改 transform 和 opacity，没有帧循环。减弱动态时只是一团光淡入淡出。',
      },
    },
  },
  args: {
    duration: 720,
    rings: 2,
    ringDelay: 110,
    intensity: 0.7,
    thickness: 0.14,
    centered: false,
    pressGlow: 0.5,
    placement: 'under',
  },
  argTypes: {
    color,
    duration: range(200, 2000, 10),
    rings: range(1, 4, 1),
    ringDelay: range(0, 400, 10),
    intensity: range(0, 1, 0.05),
    thickness: range(0.02, 0.4, 0.01),
    centered: { control: 'boolean' },
    pressGlow: range(0, 1, 0.05),
    placement: { control: 'inline-radio', options: ['under', 'over'] },
    as: { control: false },
    asChild: { control: false },
  },
  render: (args) => (
    <div>
      <Hint>点击按钮、列表行和卡片；按住不放能看到手指下的暖光。也可以用 Tab 聚焦后按 Enter。</Hint>
      <AmbientStages>
        {() => (
          <div className="flex min-h-[230px] flex-col items-center justify-center gap-[16px]">
            <ClickRipple {...args} asChild>
              <button type="button" className={`${btn.base} ${btn.solid} h-[44px] px-[26px]`}>
                领取会员礼包
              </button>
            </ClickRipple>
            <ClickRipple {...args} asChild>
              <button type="button" className={`${btn.base} ${btn.soft}`}>
                加入购物车
              </button>
            </ClickRipple>
            <ClickRipple
              {...args}
              role="button"
              tabIndex={0}
              className="w-[260px] rounded-[14px] bg-surface px-[16px] py-[14px] shadow-elev-1 outline-none focus-visible:shadow-[0_0_0_3px_var(--color-focus)]"
            >
              <div className="text-[14px] font-[700]">金骏眉 · 125 g</div>
              <div className="mt-[2px] text-[12px] text-fg-muted">武夷山桐木关 · 2026 春</div>
            </ClickRipple>
          </div>
        )}
      </AmbientStages>
    </div>
  ),
} satisfies Meta<ClickRippleProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const rows = [
  { Icon: User, label: '个人资料', meta: '头像、昵称、签名' },
  { Icon: Bell, label: '通知', meta: '已开启' },
  { Icon: Palette, label: '主题', meta: '金色 · 跟随系统' },
  { Icon: Lock, label: '隐私与安全', meta: '两步验证' },
];

/** A settings list, an icon button rippling from its centre and a media card. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <AmbientStages className="gap-[22px]">
      {() => (
        <>
          <Example label="设置列表 · 每一行都有波纹">
            <ul className="m-0 w-full list-none overflow-hidden rounded-[14px] bg-surface p-0 shadow-elev-1">
              {rows.map(({ Icon, label, meta }) => (
                <li key={label}>
                  <ClickRipple asChild intensity={0.55} pressGlow={0.4}>
                    <a
                      href="#settings"
                      onClick={(e) => e.preventDefault()}
                      className="flex items-center gap-[12px] px-[14px] py-[12px] text-fg no-underline outline-none focus-visible:bg-surface-2"
                    >
                      <Icon className="size-[18px] text-ink" aria-hidden="true" />
                      <span className="flex-1 text-[14px] font-[600]">{label}</span>
                      <span className="text-[12px] text-fg-muted">{meta}</span>
                      <ChevronRight className="size-[16px] text-fg-faint" aria-hidden="true" />
                    </a>
                  </ClickRipple>
                </li>
              ))}
            </ul>
          </Example>
          <Example label="图标按钮 · 总是从中心扩散 · 三圈">
            <ClickRipple centered rings={3} ringDelay={90} asChild>
              <button
                type="button"
                aria-label="收藏"
                className={`${btn.base} ${btn.soft} size-[46px] rounded-full p-0`}
              >
                <Heart />
              </button>
            </ClickRipple>
          </Example>
          <Example label="带图卡片 · 波纹盖在图片上">
            <ClickRipple
              placement="over"
              role="button"
              tabIndex={0}
              className="w-[220px] overflow-hidden rounded-[16px] bg-surface shadow-elev-1 outline-none focus-visible:shadow-[0_0_0_3px_var(--color-focus)]"
            >
              <div className="h-[110px]">
                <Art tone="gold" glyph="茶" />
              </div>
              <div className="px-[12px] py-[10px] text-[13.5px] font-[650]">秋日茶会 · 报名</div>
            </ClickRipple>
          </Example>
        </>
      )}
    </AmbientStages>
  ),
};
