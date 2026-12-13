import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { Example, ExampleThemes, PointerHint, color, range } from '../../showcase/effects-kit';
import { HoverStages, btn } from '../../showcase/hover-kit';
import { FillSweep, type FillSweepProps } from './fill-sweep';
import { IconNudge } from './icon-nudge';

const meta = {
  title: 'Effects/Hover/FillSweep',
  component: FillSweep,
  parameters: {
    docs: {
      description: {
        component:
          '背景从左填满：深金渐变从一侧填满整个按钮，前沿带一道亮边；渐变的颜色位置固定、越往右越深，文字和图标在填充经过的地方平滑地变成深色。离开时填充从另一侧滑走。',
      },
    },
  },
  args: { direction: 'left', duration: 520, edge: 22 },
  argTypes: {
    direction: { control: 'inline-radio', options: ['left', 'right', 'up', 'down'] },
    duration: range(120, 1600, 10),
    edge: range(0, 60, 1),
    ink: color,
    stops: { control: 'object' },
    as: { control: false },
    asChild: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>把鼠标移上去：深金从左边填满，文字跟着变色；移开时从右边滑走。</PointerHint>
      <HoverStages>
        {() => (
          <FillSweep {...args} asChild>
            <button type="button" className={`${btn.base} ${btn.soft} h-[44px] px-[22px]`}>
              <ShoppingBag />
              加入购物车
            </button>
          </FillSweep>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<FillSweepProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A soft button, a text button and a tag. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到按钮和标签上。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="次按钮 + 文字按钮（带图标）">
              <div className="flex flex-wrap gap-[10px]">
                <FillSweep asChild>
                  <button type="button" className={`${btn.base} ${btn.soft}`}>
                    查看详情
                    <IconNudge>
                      <ArrowRight />
                    </IconNudge>
                  </button>
                </FillSweep>
                <FillSweep asChild duration={420}>
                  <button type="button" className={`${btn.base} ${btn.text}`}>
                    稍后提醒我
                  </button>
                </FillSweep>
              </div>
            </Example>
            <Example label="标签 · 从下往上填">
              <div className="flex gap-[8px]">
                {['新品', '包邮', '可定制'].map((t) => (
                  <FillSweep key={t} asChild direction="up" duration={380} edge={10}>
                    <span className="inline-flex h-[26px] items-center rounded-full bg-soft px-[12px] text-[12px] font-[600] text-soft-fg">
                      {t}
                    </span>
                  </FillSweep>
                ))}
              </div>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
