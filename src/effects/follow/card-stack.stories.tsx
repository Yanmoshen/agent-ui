import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, ExampleThemes, PointerHint, range } from '../../showcase/effects-kit';
import { Art, HoverStages } from '../../showcase/hover-kit';
import { CardStack, type CardStackProps } from './card-stack';

const card =
  'block w-[150px] rounded-[14px] bg-linear-to-b from-surface to-surface-tint p-[8px] pb-[10px] text-fg';

const TEAM = [
  ['rose', '林', '林清和', '设计总监'],
  ['jade', '周', '周以安', '前端工程'],
  ['gold', '陈', '陈默', '产品经理'],
  ['ink', '许', '许知远', '品牌文案'],
  ['gold', '沈', '沈星', '插画师'],
  ['jade', '顾', '顾一', '用户研究'],
] as const;

function Member({
  tone,
  glyph,
  name,
  role,
}: {
  tone: 'rose' | 'jade' | 'gold' | 'ink';
  glyph: string;
  name: string;
  role: string;
}) {
  return (
    <div className={card}>
      <div className="h-[110px] overflow-hidden rounded-[10px]">
        <Art tone={tone} glyph={glyph} className="[&>span]:text-[40px]" />
      </div>
      <div className="px-[2px] pt-[8px] text-[13.5px] font-[700]">{name}</div>
      <div className="px-[2px] text-[11.5px] text-fg-muted">{role}</div>
    </div>
  );
}

const meta = {
  title: 'Effects/HoverPointer/CardStack',
  component: CardStack,
  parameters: {
    docs: {
      description: {
        component:
          '卡片堆展开：一叠卡片在悬停时展开——扇形（fan）、横排（spread）或阶梯（cascade）。每张卡片按顺序依次移动，略带弹性，各自带一层柔和的阴影；展开后鼠标停在哪张，哪张就再抬高一点、排到最前。离开时按相反顺序收回。触屏点按展开、再点或点别处收回；键盘聚焦也会展开。',
      },
    },
  },
  args: {
    layout: 'fan',
    angle: 9,
    distance: 64,
    stagger: 45,
    duration: 620,
    lift: 10,
    raise: 16,
    restTilt: 3,
    maxCards: 5,
    radius: 14,
  },
  argTypes: {
    layout: { control: 'inline-radio', options: ['fan', 'spread', 'cascade'] },
    angle: range(0, 25, 0.5),
    distance: range(10, 160, 1),
    stagger: range(0, 200, 5),
    duration: range(150, 1600, 10),
    lift: range(0, 40, 1),
    raise: range(0, 40, 1),
    restTilt: range(0, 10, 0.5),
    maxCards: range(1, 6, 1),
    radius: range(0, 32, 1),
    open: { control: false },
    as: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>把鼠标移到卡片堆上：卡片展开；再移到某一张上，它会抬高到最前面。</PointerHint>
      <HoverStages className="min-h-[300px]">
        {() => (
          <CardStack {...args} aria-label="团队成员">
            {TEAM.map(([tone, g, n, r]) => (
              <Member key={n} tone={tone} glyph={g} name={n} role={r} />
            ))}
          </CardStack>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<CardStackProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A team stack spread in a row and a cascade of vouchers. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到卡片堆上。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="团队 · 横排展开">
              <div className="flex w-full justify-center py-[26px]">
                <CardStack layout="spread" distance={56} maxCards={4} aria-label="核心团队">
                  {TEAM.map(([tone, g, n, r]) => (
                    <Member key={n} tone={tone} glyph={g} name={n} role={r} />
                  ))}
                </CardStack>
              </div>
            </Example>
            <Example label="礼券 · 阶梯展开">
              <div className="flex w-full justify-center py-[34px]">
                <CardStack
                  layout="cascade"
                  distance={44}
                  maxCards={3}
                  radius={12}
                  aria-label="我的礼券"
                >
                  {(['满 500 减 80', '满 300 减 40', '新客 9 折'] as const).map((t, i) => (
                    <div
                      key={t}
                      className="w-[190px] rounded-[12px] px-[14px] py-[12px] text-on-gold"
                      style={{
                        background: [
                          'linear-gradient(135deg,#fbf0cf,#edc765 45%,#c99426)',
                          'linear-gradient(135deg,#f9e6ae,#e2b24c 50%,#b9861e)',
                          'linear-gradient(135deg,#f3d58a,#d9a23a 50%,#9c6e12)',
                        ][i],
                      }}
                    >
                      <div className="text-[11px] font-[650] opacity-75">鎏金礼券</div>
                      <div className="mt-[2px] text-[17px] font-[800]">{t}</div>
                    </div>
                  ))}
                </CardStack>
              </div>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
