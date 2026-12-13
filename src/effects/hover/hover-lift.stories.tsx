import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, ExampleThemes, PointerHint, range } from '../../showcase/effects-kit';
import { Art, CardText, HoverStages, cardClass } from '../../showcase/hover-kit';
import { HoverLift, type HoverLiftProps } from './hover-lift';

const meta = {
  title: 'Effects/Hover/HoverLift',
  component: HoverLift,
  parameters: {
    docs: {
      description: {
        component:
          '卡片上浮：鼠标移上去，卡片轻轻上浮几像素；贴近的阴影和宽而柔的远阴影先后浮现，像一层层散开；卡片顶边亮起一道金箔细线和极淡的金色光晕。离开时同样缓缓落下。键盘聚焦时效果相同；触屏按下时有反馈、不会残留。',
      },
    },
  },
  args: { lift: 6, depth: 1, sheen: true, duration: 360 },
  argTypes: {
    lift: range(0, 20, 1),
    depth: range(0, 2, 0.05),
    duration: range(80, 1200, 10),
    as: { control: false },
    asChild: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>把鼠标移上去：卡片上浮，阴影一层层变柔变宽，顶边亮起金线。</PointerHint>
      <HoverStages>
        {() => (
          <HoverLift {...args} asChild>
            <a href="#lift" className={cardClass} onClick={(e) => e.preventDefault()}>
              <div className="h-[150px] overflow-hidden rounded-[10px]">
                <Art glyph="茶" />
              </div>
              <CardText title="鎏金茶盏 · 一对" meta="手工錾刻 · 礼盒装" price="¥ 1,280" />
            </a>
          </HoverLift>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<HoverLiftProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A product row and a plain settings card. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到卡片上。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="商品卡片 · 一排">
              <div className="flex flex-wrap gap-[14px]">
                {(
                  [
                    ['gold', '香', '沉香线香', '¥ 168'],
                    ['ink', '墨', '松烟古墨', '¥ 236'],
                  ] as const
                ).map(([tone, g, t, p]) => (
                  <HoverLift key={g} asChild>
                    <a
                      href="#card"
                      className={`${cardClass} w-[160px]!`}
                      onClick={(e) => e.preventDefault()}
                    >
                      <div className="h-[110px] overflow-hidden rounded-[10px]">
                        <Art tone={tone} glyph={g} />
                      </div>
                      <CardText title={t} meta="限量 · 现货" price={p} />
                    </a>
                  </HoverLift>
                ))}
              </div>
            </Example>
            <Example label="信息卡片 · 浮得更少、阴影更深、不要金线">
              <HoverLift lift={3} depth={1.5} sheen={false} asChild>
                <div className="w-[260px] rounded-card bg-surface px-[16px] py-[14px] shadow-elev-1">
                  <div className="text-[14px] font-[650]">本月账单</div>
                  <div className="mt-[4px] text-[12px] text-fg-muted">12 月 1 日 – 12 月 31 日</div>
                  <div className="mt-[10px] text-[22px] font-[800] nums">¥ 3,460.00</div>
                </div>
              </HoverLift>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
