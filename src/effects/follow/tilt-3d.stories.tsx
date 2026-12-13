import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, ExampleThemes, PointerHint, range } from '../../showcase/effects-kit';
import { Art, CardText, HoverStages, cardClass, dunes } from '../../showcase/hover-kit';
import { Tilt3D, type Tilt3DProps } from './tilt-3d';

const meta = {
  title: 'Effects/HoverPointer/Tilt3D',
  component: Tilt3D,
  parameters: {
    docs: {
      description: {
        component:
          '3D 倾斜：卡片朝鼠标所在的一侧压下去，带透视；一层金色眩光和一道箔光在表面随之移动，阴影往相反方向滑开并加深。用弹簧驱动，略有回弹；离开后平稳回正。Tilt3D.Layer 的子元素按 depth 浮在不同高度，倾斜时产生视差。键盘聚焦时以固定的小角度倾斜并亮起眩光。',
      },
    },
  },
  args: {
    maxAngle: 12,
    perspective: 900,
    glare: 0.6,
    scale: 1.04,
    shadow: 1,
    shadowShift: 14,
    stiffness: 170,
    damping: 17,
  },
  argTypes: {
    maxAngle: range(0, 30, 0.5),
    perspective: range(300, 2400, 10),
    glare: range(0, 1, 0.05),
    scale: range(1, 1.15, 0.005),
    shadow: range(0, 2, 0.05),
    shadowShift: range(0, 40, 1),
    stiffness: range(40, 600, 5),
    damping: range(4, 60, 0.5),
    as: { control: false },
    asChild: { control: false },
    wrapperClassName: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>
        把鼠标移上去，在卡片上慢慢移动：卡片朝鼠标一侧压下，金色眩光跟着走，阴影往反方向滑开。
      </PointerHint>
      <HoverStages>
        {() => (
          <Tilt3D {...args} asChild>
            <a href="#tilt" className={cardClass} onClick={(e) => e.preventDefault()}>
              <Tilt3D.Layer depth={18} className="h-[150px] overflow-hidden rounded-[10px]">
                <Art glyph="金" />
              </Tilt3D.Layer>
              <Tilt3D.Layer depth={34}>
                <CardText title="鎏金书签 · 典藏版" meta="黄铜蚀刻 · 手工描金" price="¥ 368" />
              </Tilt3D.Layer>
            </a>
          </Tilt3D>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<Tilt3DProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A membership card with floating layers and a row of product cards. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到卡片上。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="会员卡 · 分层视差">
              <Tilt3D maxAngle={14} glare={0.75} className="h-[170px] w-[290px] rounded-[18px]">
                <div
                  className="absolute inset-0 rounded-[18px]"
                  style={{
                    background:
                      'radial-gradient(120% 120% at 20% 0%, #3a3326 0%, #1c1914 55%, #0e0d0b 100%)',
                  }}
                />
                <Tilt3D.Layer depth={26} className="absolute top-[18px] left-[20px]">
                  <div className="fx-brand text-[22px]!">AURUM</div>
                </Tilt3D.Layer>
                <Tilt3D.Layer
                  depth={14}
                  className="absolute right-[20px] bottom-[18px] text-right text-[#f3d58a]"
                >
                  <div className="text-[11px] opacity-70">黑金会员</div>
                  <div className="font-aui-mono text-[15px] tracking-[0.18em]">8848 · 2026</div>
                </Tilt3D.Layer>
                <Tilt3D.Layer
                  depth={40}
                  className="absolute bottom-[18px] left-[20px] size-[38px] rounded-[8px]"
                  style={{ background: 'linear-gradient(135deg,#fff1c4,#d9a23a 50%,#8f6410)' }}
                />
              </Tilt3D>
            </Example>
            <Example label="商品卡片 · 一排">
              <div className="flex flex-wrap gap-[16px]">
                {(
                  [
                    ['ink', '墨', '松烟古墨', '¥ 236'],
                    ['jade', '玉', '青玉镇纸', '¥ 520'],
                  ] as const
                ).map(([tone, g, t, p]) => (
                  <Tilt3D key={g} maxAngle={10} asChild>
                    <a
                      href="#p"
                      className={`${cardClass} w-[160px]!`}
                      onClick={(e) => e.preventDefault()}
                    >
                      <div className="h-[110px] overflow-hidden rounded-[10px]">
                        <Art tone={tone} glyph={g} />
                      </div>
                      <CardText title={t} meta="现货 · 礼盒装" price={p} />
                    </a>
                  </Tilt3D>
                ))}
                <Tilt3D
                  maxAngle={8}
                  glare={0.4}
                  className="h-[200px] w-[150px] overflow-hidden rounded-[14px]"
                >
                  <img src={dunes} alt="金色沙丘" className="h-full w-full object-cover" />
                </Tilt3D>
              </div>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
