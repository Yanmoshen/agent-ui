import type { Meta, StoryObj } from '@storybook/react-vite';
import hills from '../../showcase/assets/ink-hills.svg';
import lattice from '../../showcase/assets/gold-lattice.svg';
import { Example, ExampleThemes, PointerHint, range } from '../../showcase/effects-kit';
import { HoverStages, btn, dunes } from '../../showcase/hover-kit';
import { HoverReveal, type HoverRevealProps } from './hover-reveal';

const meta = {
  title: 'Effects/HoverPointer/HoverReveal',
  component: HoverReveal,
  parameters: {
    docs: {
      description: {
        component:
          '遮罩浮出说明：鼠标从哪一侧进入，说明层就从哪一侧滑入，从哪一侧离开就从哪一侧滑出；底下是一层柔和的金棕色渐变，标题、正文、按钮依次浮现，图片同时微微放大。中途折返不会跳。键盘聚焦和触屏点按时从下方出现。',
      },
    },
  },
  args: {
    scrim: 0.8,
    duration: 560,
    stagger: 70,
    direction: 'auto',
    from: 'bottom',
    distance: 18,
    zoom: 1.05,
  },
  argTypes: {
    scrim: range(0, 1, 0.05),
    duration: range(150, 1600, 10),
    stagger: range(0, 300, 5),
    direction: { control: 'inline-radio', options: ['auto', 'fixed'] },
    from: { control: 'inline-radio', options: ['bottom', 'top', 'left', 'right'] },
    distance: range(0, 60, 1),
    zoom: range(1, 1.3, 0.01),
    src: { control: false },
    alt: { control: false },
    media: { control: false },
    as: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>
        把鼠标从不同方向移进图片、再从不同方向移出：说明层跟着方向滑入滑出。
      </PointerHint>
      <HoverStages>
        {() => (
          <HoverReveal
            {...args}
            src={dunes}
            alt="金色沙丘"
            className="h-[220px] w-[320px] rounded-[16px]"
          >
            <h3 className="m-0 text-[17px] font-[750] text-[#f9e6ae]">鸣沙山 · 日落</h3>
            <p className="m-0 text-[12.5px] leading-[1.7] opacity-90">
              傍晚六点的沙脊，风把光切成一层一层的金。
            </p>
            <button
              type="button"
              className={`${btn.base} ${btn.solid} mt-[4px] h-[32px] text-[12.5px]`}
            >
              查看行程
            </button>
          </HoverReveal>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<HoverRevealProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A photo grid with direction-aware captions. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>在图片之间横着、竖着划过去，看说明层从哪边进出。</PointerHint>
      <ExampleThemes>
        {() => (
          <Example label="作品集 · 照片宫格">
            <div className="grid grid-cols-2 gap-[8px]">
              {(
                [
                  [dunes, '沙海', '敦煌 · 2026'],
                  [hills, '归舟', '水墨 · 数字绘'],
                  [lattice, '福', '描金漆器 · 局部'],
                  [dunes, '余晖', '鸣沙山 · 傍晚'],
                ] as const
              ).map(([src, t, m], i) => (
                <HoverReveal
                  key={i}
                  src={src}
                  alt={t}
                  stagger={60}
                  className="h-[120px] w-[170px] rounded-[12px]"
                >
                  <div className="text-[14px] font-[750] text-[#f9e6ae]">{t}</div>
                  <div className="text-[11.5px] opacity-85">{m}</div>
                </HoverReveal>
              ))}
            </div>
          </Example>
        )}
      </ExampleThemes>
    </div>
  ),
};
