import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, ExampleThemes, PointerHint, color, range } from '../../showcase/effects-kit';
import { Art, CardText, HoverStages, btn, cardClass } from '../../showcase/hover-kit';
import { HoverRipple, type HoverRippleProps } from './hover-ripple';

const meta = {
  title: 'Effects/HoverPointer/HoverRipple',
  component: HoverRipple,
  parameters: {
    docs: {
      description: {
        component:
          '波纹：鼠标从哪里进入，一圈柔和的金色波纹就从哪里扩散开（点击时从点击处），紧跟着第二圈更淡的，被裁在元素的圆角里。键盘聚焦和回车 / 空格从中心扩散；触屏按下时从手指处扩散。减少动态效果时只在原处淡淡亮一下。',
      },
    },
  },
  args: {
    duration: 900,
    rings: 2,
    ringDelay: 130,
    intensity: 0.6,
    thickness: 0.1,
    on: 'both',
    placement: 'under',
  },
  argTypes: {
    color,
    duration: range(200, 2400, 10),
    rings: range(1, 4, 1),
    ringDelay: range(0, 500, 5),
    intensity: range(0, 1, 0.05),
    thickness: range(0.02, 0.4, 0.01),
    on: { control: 'inline-radio', options: ['enter', 'click', 'both'] },
    placement: { control: 'inline-radio', options: ['under', 'over'] },
    as: { control: false },
    asChild: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>
        把鼠标从不同位置移进按钮和卡片，再点一下：波纹从进入点和点击点扩散开。
      </PointerHint>
      <HoverStages className="gap-[28px]">
        {() => (
          <>
            <HoverRipple {...args} asChild>
              <button type="button" className={`${btn.base} ${btn.soft} h-[44px] px-[24px]`}>
                领取会员礼包
              </button>
            </HoverRipple>
            <HoverRipple {...args} asChild>
              <a
                href="#ripple"
                className={`${cardClass} w-[170px]!`}
                onClick={(e) => e.preventDefault()}
              >
                <div className="h-[90px] overflow-hidden rounded-[10px]">
                  <Art tone="ink" glyph="茶" className="[&>span]:text-[36px]" />
                </div>
                <CardText title="岩茶 · 肉桂" meta="中火 · 120 克" price="¥ 420" />
              </a>
            </HoverRipple>
          </>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<HoverRippleProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A solid gold button (cream rings), a click-only list and a card with rings over its media. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移进去，或者点一下。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="金色主按钮 · 奶白色波纹">
              <HoverRipple color="#fff6d8" intensity={0.75} asChild>
                <button type="button" className={`${btn.base} ${btn.solid} h-[44px] px-[26px]`}>
                  立即支付 ¥ 1,280
                </button>
              </HoverRipple>
            </Example>
            <Example label="设置列表 · 只在点击时">
              <div className="flex w-[260px] flex-col gap-[4px]">
                {['账号与安全', '通知', '隐私'].map((t) => (
                  <HoverRipple key={t} on="click" asChild>
                    <button
                      type="button"
                      className="h-[42px] cursor-pointer rounded-[10px] border-0 bg-surface-2 px-[14px] text-left text-[13.5px] font-[600] text-fg"
                    >
                      {t}
                    </button>
                  </HoverRipple>
                ))}
              </div>
            </Example>
            <Example label="图片卡片 · 波纹盖在图片上">
              <HoverRipple
                placement="over"
                color="#fff1c4"
                intensity={0.5}
                className="h-[120px] w-[200px] overflow-hidden rounded-[14px]"
              >
                <Art glyph="礼" />
              </HoverRipple>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
