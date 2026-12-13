import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check } from 'lucide-react';
import { Example, ExampleThemes, PointerHint, color, range } from '../../showcase/effects-kit';
import { Art, CardText, HoverStages, btn, cardClass } from '../../showcase/hover-kit';
import { GoldEdgeGlow, type GoldEdgeGlowProps } from './gold-edge-glow';

const meta = {
  title: 'Effects/Hover/GoldEdgeGlow',
  component: GoldEdgeGlow,
  parameters: {
    docs: {
      description: {
        component:
          '金边亮起：鼠标移上去，卡片四周淡入一圈细细的金箔边，外面一层柔和的金色辉光，边缘内侧也泛起一点暖光；金边上的高光会顺着边轻轻挪动。金边是遮罩画的一层，不是 border，不会挤动布局。',
      },
    },
  },
  args: { rimWidth: 1.5, glow: 18, duration: 420 },
  argTypes: {
    rimWidth: range(0.5, 6, 0.1),
    glow: range(0, 60, 1),
    duration: range(80, 1600, 10),
    glowColor: color,
    stops: { control: 'object' },
    as: { control: false },
    asChild: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>把鼠标移上去：金边和辉光淡入，高光沿着边走一小段。</PointerHint>
      <HoverStages>
        {() => (
          <GoldEdgeGlow {...args} asChild>
            <a href="#edge" className={cardClass} onClick={(e) => e.preventDefault()}>
              <div className="h-[150px] overflow-hidden rounded-[10px]">
                <Art tone="ink" glyph="典" />
              </div>
              <CardText title="典藏版 · 黑金笔记本" meta="小羊皮 · 烫金" price="¥ 699" />
            </a>
          </GoldEdgeGlow>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<GoldEdgeGlowProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Pricing plans and a selectable option. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到套餐卡片上。</PointerHint>
      <ExampleThemes>
        {() => (
          <Example label="会员套餐">
            <div className="flex flex-wrap gap-[12px]">
              {[
                ['月卡', '¥ 30', '每月自动续费'],
                ['年卡', '¥ 298', '相当于 8.3 折'],
              ].map(([n, p, d], i) => (
                <GoldEdgeGlow key={n} asChild glow={i ? 26 : 18} rimWidth={i ? 2 : 1.5}>
                  <div className="flex w-[170px] flex-col gap-[6px] rounded-[14px] bg-surface p-[16px] shadow-elev-1">
                    <div className="text-[13px] font-[650] text-fg-muted">{n}</div>
                    <div className="text-[26px] font-[800] nums">{p}</div>
                    <div className="text-[12px] text-fg-faint">{d}</div>
                    <button type="button" className={`${btn.base} ${btn.soft} mt-[6px] h-[32px]`}>
                      <Check />
                      选择
                    </button>
                  </div>
                </GoldEdgeGlow>
              ))}
            </div>
          </Example>
        )}
      </ExampleThemes>
    </div>
  ),
};
