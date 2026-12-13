import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, Heart, Play, Share2 } from 'lucide-react';
import { Example, ExampleThemes, PointerHint, range } from '../../showcase/effects-kit';
import { HoverStages, btn } from '../../showcase/hover-kit';
import { Magnetic, type MagneticProps } from './magnetic';

const meta = {
  title: 'Effects/HoverPointer/Magnetic',
  component: Magnetic,
  parameters: {
    docs: {
      description: {
        component:
          '磁吸：鼠标靠近到 radius 以内，按钮或图标被轻轻吸向鼠标，里面的文字比按钮本身多走一点；鼠标下方有一团柔和的金色高光，阴影随之加深。离开后弹回原位，略带回弹。键盘聚焦时只上浮发光、不移动。',
      },
    },
  },
  args: {
    radius: 80,
    strength: 0.3,
    innerStrength: 0.16,
    maxShift: 18,
    scale: 1.04,
    glow: 1,
    stiffness: 200,
    damping: 13,
  },
  argTypes: {
    radius: range(0, 200, 1),
    strength: range(0, 1, 0.01),
    innerStrength: range(0, 1, 0.01),
    maxShift: range(0, 60, 1),
    scale: range(1, 1.2, 0.005),
    glow: range(0, 1, 0.05),
    stiffness: range(40, 600, 5),
    damping: range(4, 60, 0.5),
    as: { control: false },
    asChild: { control: false },
    wrapperClassName: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>把鼠标移到按钮附近：按钮被吸过来，文字跟得更多一点；移开后弹回。</PointerHint>
      <HoverStages className="gap-[36px]">
        {() => (
          <>
            <Magnetic {...args} asChild>
              <button type="button" className={`${btn.base} ${btn.solid} h-[44px] px-[22px]`}>
                立即体验
                <ArrowRight />
              </button>
            </Magnetic>
            <Magnetic {...args} asChild>
              <button
                type="button"
                aria-label="播放"
                className={`${btn.base} ${btn.soft} size-[52px] rounded-full px-0 [&_svg]:size-[20px]`}
              >
                <Play />
              </button>
            </Magnetic>
          </>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<MagneticProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A hero call to action and a row of round icon buttons. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到按钮附近。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="首屏主按钮 · 吸力大一些">
              <div className="flex items-center gap-[18px]">
                <Magnetic strength={0.4} radius={110} asChild>
                  <button
                    type="button"
                    className={`${btn.base} ${btn.solid} h-[48px] px-[26px] text-[15px]`}
                  >
                    预约私享品鉴
                  </button>
                </Magnetic>
                <Magnetic strength={0.25} asChild>
                  <button type="button" className={`${btn.base} ${btn.text}`}>
                    了解更多
                  </button>
                </Magnetic>
              </div>
            </Example>
            <Example label="图标按钮 · 一排">
              <div className="flex gap-[14px]">
                {(
                  [
                    [Heart, '收藏'],
                    [Share2, '分享'],
                    [Play, '播放'],
                  ] as const
                ).map(([Icon, label]) => (
                  <Magnetic key={label} radius={60} strength={0.35} innerStrength={0.2} asChild>
                    <button
                      type="button"
                      aria-label={label}
                      className={`${btn.base} ${btn.soft} size-[44px] rounded-full px-0`}
                    >
                      <Icon />
                    </button>
                  </Magnetic>
                ))}
              </div>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
