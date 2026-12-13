import type { Meta, StoryObj } from '@storybook/react-vite';
import lattice from '../../showcase/assets/gold-lattice.svg';
import hills from '../../showcase/assets/ink-hills.svg';
import { Example, ExampleThemes, PointerHint, range } from '../../showcase/effects-kit';
import { HoverStages, dunes } from '../../showcase/hover-kit';
import { Magnifier, type MagnifierProps } from './magnifier';

const meta = {
  title: 'Effects/HoverPointer/Magnifier',
  component: Magnifier,
  parameters: {
    docs: {
      description: {
        component:
          '放大镜：一枚圆形镜片跟着鼠标在图片上移动，显示放大后的画面：金属质感的金色镜圈、玻璃高光和内侧暗影，镜片边缘放大得更多一点，像弯曲玻璃的边。进入时弹出，离开时缩小淡出。键盘：聚焦图片后用方向键移动镜片；触屏：按住查看。',
      },
    },
  },
  args: {
    src: dunes,
    alt: '金色沙丘',
    lensSize: 150,
    zoom: 2.2,
    ringWidth: 5,
    offsetX: 0,
    offsetY: 0,
    distortion: 0.14,
    shine: 0.7,
    stiffness: 300,
    damping: 26,
    keyStep: 0.05,
  },
  argTypes: {
    lensSize: range(60, 300, 2),
    zoom: range(1, 5, 0.1),
    ringWidth: range(0, 14, 0.5),
    offsetX: range(-120, 120, 1),
    offsetY: range(-120, 120, 1),
    distortion: range(0, 0.5, 0.01),
    shine: range(0, 1, 0.05),
    stiffness: range(40, 800, 5),
    damping: range(4, 80, 0.5),
    keyStep: range(0.01, 0.2, 0.01),
    src: { control: false },
    alt: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>把鼠标移到图片上：镜片跟着走，显示放大的细节；移开后镜片缩小消失。</PointerHint>
      <HoverStages>
        {() => <Magnifier {...args} className="h-[220px] w-[340px] rounded-[14px]" />}
      </HoverStages>
    </div>
  ),
} satisfies Meta<MagnifierProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A product detail image with the lens off to one side, and an artwork with a big lens. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到图片上。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="商品细节 · 镜片在鼠标右上方">
              <Magnifier
                src={lattice}
                alt="描金回纹漆盒"
                zoom={2.8}
                lensSize={120}
                offsetX={70}
                offsetY={-70}
                className="h-[180px] w-[280px] rounded-[12px]"
              />
            </Example>
            <Example label="画作 · 大镜片、低倍率">
              <Magnifier
                src={hills}
                alt="远山与归舟"
                zoom={1.8}
                lensSize={190}
                ringWidth={7}
                className="h-[200px] w-[310px] rounded-[12px]"
              />
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
