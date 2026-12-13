import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, range } from '../../showcase/effects-kit';
import {
  AmbientStages,
  Hint,
  RIDGES,
  Ridge,
  RidgeDefs,
  ScrollCue,
} from '../../showcase/ambient-kit';
import { Art, btn } from '../../showcase/hover-kit';
import { Parallax, type ParallaxProps } from './parallax';

const meta = {
  title: 'Effects/Scroll/Parallax',
  component: Parallax,
  parameters: {
    docs: {
      description: {
        component:
          '视差层：一个区块里的 Parallax.Layer 在滚动时各走各的速度——depth 为正的远景层落后于页面，为负的近景层跑在页面前面，整块看起来有了纵深。支持 view timeline 的浏览器用滚动驱动的 CSS 动画移动每层的 translate（滚动时完全不跑脚本）；其它浏览器在区块位于屏幕内时用共享帧循环在滚动时写入，偏移只在尺寸变化时测量，每帧不读布局。打开 pointer 后各层还会随鼠标轻轻偏移，越远偏得越多。减弱动态时各层不动。',
      },
    },
  },
  args: {
    strength: 160,
    axis: 'y',
    pointer: true,
    pointerStrength: 18,
    smoothing: 0.6,
    clip: true,
    driver: 'auto',
  },
  argTypes: {
    strength: range(0, 600, 5),
    axis: { control: 'inline-radio', options: ['y', 'x'] },
    pointer: { control: 'boolean' },
    pointerStrength: range(0, 80, 1),
    smoothing: range(0, 1, 0.01),
    clip: { control: 'boolean' },
    driver: { control: 'inline-radio', options: ['auto', 'css', 'script'] },
    as: { control: false },
  },
  render: (args) => (
    <div>
      <Hint>上下滚动页面，远处的沙丘慢、近处的快；鼠标移到画面上，各层会轻轻偏向鼠标。</Hint>
      <RidgeDefs />
      <AmbientStages>
        {() => (
          <div>
            <ScrollCue className="h-[45vh]" />
            <Parallax
              {...args}
              className="h-[340px] rounded-[18px] bg-linear-to-b from-[#fbf0cf] via-[#f6e2a8] to-[#edc765]"
            >
              <Parallax.Layer depth={1} className="absolute inset-0">
                <div className="absolute top-[40px] left-[18%] size-[90px] rounded-full bg-[radial-gradient(circle,#fffaf0,#f9e6ae_55%,transparent_72%)]" />
              </Parallax.Layer>
              <Parallax.Layer depth={0.7} className="absolute inset-0">
                <Ridge tone="far" d={RIDGES.far} />
              </Parallax.Layer>
              <Parallax.Layer depth={0.45} className="absolute inset-0">
                <Ridge tone="mid" d={RIDGES.mid} />
              </Parallax.Layer>
              <Parallax.Layer depth={0.1} className="absolute inset-x-0 top-[70px] text-center">
                <div className="text-[12px] tracking-[0.4em] text-[#6f4c08]">DUNHUANG · 敦煌</div>
                <div className="mt-[8px] text-[34px] font-[850] text-[#3a2a06]">鸣沙山的黄昏</div>
              </Parallax.Layer>
              <Parallax.Layer depth={-0.2} className="absolute inset-0">
                <Ridge tone="near" d={RIDGES.near} />
              </Parallax.Layer>
              <Parallax.Layer depth={-0.5} className="absolute inset-0">
                <Ridge tone="front" d={RIDGES.front} />
              </Parallax.Layer>
            </Parallax>
            <ScrollCue label="继续" className="h-[60vh]" />
          </div>
        )}
      </AmbientStages>
    </div>
  ),
} satisfies Meta<ParallaxProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A product card with floating parts and a sideways banner. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <Hint>滚动页面，并把鼠标移到卡片上。</Hint>
      <RidgeDefs />
      <AmbientStages className="gap-[22px]">
        {() => (
          <>
            <ScrollCue className="h-[30vh]" />
            <Example label="产品卡片 · 只跟鼠标（strength 0）">
              <Parallax
                strength={0}
                pointer
                pointerStrength={26}
                className="relative h-[220px] w-full rounded-[18px] bg-surface shadow-elev-1"
              >
                <Parallax.Layer
                  depth={1}
                  className="absolute inset-[18px] overflow-hidden rounded-[14px]"
                >
                  <Art tone="ink" glyph="" />
                </Parallax.Layer>
                <Parallax.Layer depth={0.4} className="absolute top-[40px] left-[40px]">
                  <div className="size-[100px] overflow-hidden rounded-full shadow-elev-1">
                    <Art tone="gold" glyph="茶" className="[&>span]:text-[36px]" />
                  </div>
                </Parallax.Layer>
                <Parallax.Layer
                  depth={-0.4}
                  className="absolute right-[34px] bottom-[34px] text-right"
                >
                  <div className="text-[20px] font-[800] text-[#f9e6ae]">金骏眉</div>
                  <button type="button" className={`${btn.base} ${btn.solid} mt-[8px]`}>
                    立即购买
                  </button>
                </Parallax.Layer>
              </Parallax>
            </Example>
            <Example label="横向视差 · 滚动时各层左右错开">
              <Parallax
                axis="x"
                strength={220}
                className="h-[150px] w-full rounded-[16px] bg-linear-to-b from-[#fbf0cf] to-[#edc765]"
              >
                <Parallax.Layer depth={0.8} className="absolute inset-0">
                  <Ridge tone="far" d={RIDGES.far} />
                </Parallax.Layer>
                <Parallax.Layer depth={0.3} className="absolute inset-0">
                  <Ridge tone="mid" d={RIDGES.mid} />
                </Parallax.Layer>
                <Parallax.Layer depth={-0.3} className="absolute inset-0">
                  <Ridge tone="near" d={RIDGES.near} />
                </Parallax.Layer>
              </Parallax>
            </Example>
            <ScrollCue label="继续" className="h-[50vh]" />
          </>
        )}
      </AmbientStages>
    </div>
  ),
};
