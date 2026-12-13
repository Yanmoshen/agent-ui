import type { Meta, StoryObj } from '@storybook/react-vite';
import { Sparkles } from 'lucide-react';
import { Example, ExampleThemes, PointerHint, color, range } from '../../showcase/effects-kit';
import { Art, CardText, HoverStages, btn, cardClass } from '../../showcase/hover-kit';
import { BorderFlow, type BorderFlowProps } from './border-flow';

const meta = {
  title: 'Effects/Hover/BorderFlow',
  component: BorderFlow,
  parameters: {
    docs: {
      description: {
        component:
          '边框流光：悬停时，一道光沿着卡片的边缘绕圈跑，底下是一圈淡淡的金边；鼠标离开后光带保持当时的速度慢慢减速停下，同时淡出。光带是遮罩里旋转的锥形渐变（合成器动画），不用 border，不碰布局；静止的卡片不做任何工作。',
      },
    },
  },
  args: { speed: 2.6, length: 110, rimWidth: 1.5, duration: 900, glow: 16 },
  argTypes: {
    speed: range(0.6, 8, 0.1),
    length: range(20, 300, 5),
    rimWidth: range(0.5, 5, 0.1),
    duration: range(200, 2400, 10),
    glow: range(0, 48, 1),
    baseColor: color,
    colors: { control: 'object' },
    as: { control: false },
    asChild: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>把鼠标移上去：光沿着边缘绕圈；移开后慢慢减速停下并淡出。</PointerHint>
      <HoverStages>
        {() => (
          <BorderFlow {...args} asChild>
            <a href="#flow" className={cardClass} onClick={(e) => e.preventDefault()}>
              <div className="h-[150px] overflow-hidden rounded-[10px]">
                <Art tone="ink" glyph="璨" />
              </div>
              <CardText title="限定款 · 星璨腕表" meta="仅剩 3 件" price="¥ 12,800" />
            </a>
          </BorderFlow>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<BorderFlowProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A featured plan and a call-to-action panel. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到卡片上。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="推荐套餐 · 慢一点、光带更长">
              <BorderFlow asChild speed={3.6} length={160} rimWidth={2}>
                <div className="w-[220px] rounded-[16px] bg-surface p-[16px] shadow-elev-1">
                  <div className="text-[12px] font-[650] text-ink">推荐</div>
                  <div className="mt-[4px] text-[18px] font-[800]">专业版</div>
                  <div className="mt-[6px] text-[12px] text-fg-muted">无限项目 · 优先客服</div>
                </div>
              </BorderFlow>
            </Example>
            <Example label="行动卡片 · 自定义颜色">
              <BorderFlow asChild colors={['rgba(255,214,120,0)', '#e2b24c', '#fff6d8']}>
                <div className="flex w-[260px] items-center gap-[12px] rounded-[14px] bg-surface px-[14px] py-[12px] shadow-elev-1">
                  <div className="grid size-[36px] place-items-center rounded-full bg-soft text-ink">
                    <Sparkles className="size-[18px]" />
                  </div>
                  <div className="flex-1 text-[13px] font-[600]">试用 AI 助手</div>
                  <button type="button" className={`${btn.base} ${btn.text} h-[30px] px-[10px]`}>
                    开始
                  </button>
                </div>
              </BorderFlow>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
