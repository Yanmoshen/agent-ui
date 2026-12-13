import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, Download } from 'lucide-react';
import { Example, ExampleThemes, PointerHint, color, range } from '../../showcase/effects-kit';
import { Art, HoverStages, btn, cardClass } from '../../showcase/hover-kit';
import { IconNudge } from './icon-nudge';
import { ShineSweep, type ShineSweepProps } from './shine-sweep';

const meta = {
  title: 'Effects/Hover/ShineSweep',
  component: ShineSweep,
  parameters: {
    docs: {
      description: {
        component:
          '按钮扫光：每次悬停，一道斜向的金白光带从表面扫过一次（不循环），被圆角裁切，同时顶部泛起一层暖光。离开时光带原地淡出，不会倒着跑回去。',
      },
    },
  },
  args: { angle: 20, width: 36, duration: 850, intensity: 0.85 },
  argTypes: {
    angle: range(-45, 45, 1),
    width: range(8, 80, 1),
    duration: range(200, 2000, 10),
    intensity: range(0, 1, 0.05),
    color,
    coreColor: color,
    as: { control: false },
    asChild: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>把鼠标移上去：一道金白光带扫过按钮一次；再移上去再扫一次。</PointerHint>
      <HoverStages>
        {() => (
          <ShineSweep {...args} asChild>
            <button type="button" className={`${btn.base} ${btn.solid} h-[44px] px-[22px]`}>
              立即开通会员
            </button>
          </ShineSweep>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<ShineSweepProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Buttons with icons and a promo card. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到按钮和卡片上。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="主按钮 + 次按钮（带图标）">
              <div className="flex flex-wrap gap-[10px]">
                <ShineSweep asChild>
                  <button type="button" className={`${btn.base} ${btn.solid}`}>
                    下一步
                    <IconNudge>
                      <ArrowRight />
                    </IconNudge>
                  </button>
                </ShineSweep>
                <ShineSweep asChild intensity={0.7}>
                  <button type="button" className={`${btn.base} ${btn.soft}`}>
                    <Download />
                    下载发票
                  </button>
                </ShineSweep>
              </div>
            </Example>
            <Example label="促销卡片 · 光带更宽更慢">
              <ShineSweep asChild width={50} duration={1300} angle={28}>
                <a href="#promo" className={cardClass} onClick={(e) => e.preventDefault()}>
                  <div className="h-[110px] overflow-hidden rounded-[10px]">
                    <Art glyph="礼" />
                  </div>
                  <div className="px-[4px] pt-[10px] text-[14px] font-[650]">新年礼盒 · 八折</div>
                </a>
              </ShineSweep>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
