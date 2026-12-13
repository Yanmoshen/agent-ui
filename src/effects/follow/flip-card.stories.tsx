import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, ExampleThemes, PointerHint, range } from '../../showcase/effects-kit';
import { Art, HoverStages, btn } from '../../showcase/hover-kit';
import { FlipCard, type FlipCardProps } from './flip-card';

const face =
  'flex h-full flex-col rounded-[16px] bg-linear-to-b from-surface to-surface-tint p-[12px] text-fg shadow-elev-1';

function Front({ glyph = '茶', title = '金骏眉 · 春茶' }: { glyph?: string; title?: string }) {
  return (
    <div className={face}>
      <div className="h-[130px] overflow-hidden rounded-[10px]">
        <Art glyph={glyph} />
      </div>
      <div className="px-[4px] pt-[10px] text-[14px] font-[650]">{title}</div>
      <div className="px-[4px] text-[12px] text-fg-muted">武夷山桐木关 · 50 克</div>
    </div>
  );
}

function Back() {
  return (
    <div className={`${face} justify-between px-[16px] py-[14px]`}>
      <div>
        <div className="text-[12px] font-[650] text-ink">冲泡建议</div>
        <ul className="m-0 mt-[6px] list-none p-0 text-[12.5px] leading-[1.9] text-fg-muted">
          <li>水温 85–90 ℃</li>
          <li>投茶 5 克 · 盖碗</li>
          <li>前三泡 10 秒出汤</li>
        </ul>
      </div>
      <button type="button" className={`${btn.base} ${btn.solid} w-full`}>
        加入购物车 · ¥ 268
      </button>
    </div>
  );
}

const meta = {
  title: 'Effects/HoverPointer/FlipCard',
  component: FlipCard,
  parameters: {
    docs: {
      description: {
        component:
          '翻面：卡片翻到背面，带透视。翻转方向跟随鼠标进入的那一侧（从左边进入就从左往右翻），翻到一半时卡片微微浮起、侧面变暗，一道金色高光从表面滑过，翻完轻轻回弹；阴影随浮起变大变软。触发方式可选悬停、点击或聚焦；触屏点按翻面，点别处翻回。减少动态效果时改为淡入淡出。',
      },
    },
  },
  args: {
    front: null,
    back: null,
    trigger: 'hover',
    axis: 'y',
    direction: 'auto',
    duration: 760,
    lift: 40,
    highlight: 0.8,
    radius: 16,
  },
  argTypes: {
    trigger: { control: 'inline-radio', options: ['hover', 'click', 'focus'] },
    axis: { control: 'inline-radio', options: ['y', 'x', 'auto'] },
    direction: { control: 'inline-radio', options: ['auto', 'fixed'] },
    duration: range(200, 2000, 10),
    lift: range(0, 120, 1),
    highlight: range(0, 1, 0.05),
    radius: range(0, 32, 1),
    front: { control: false },
    back: { control: false },
    flipped: { control: false },
    as: { control: false },
  },
  render: ({ front: _f, back: _b, ...args }) => (
    <div>
      <PointerHint>
        把鼠标从左边或右边移上去：卡片朝相应方向翻到背面；axis 选 auto 时从上下进入会上下翻。
      </PointerHint>
      <HoverStages>
        {() => <FlipCard {...args} className="w-[220px]" front={<Front />} back={<Back />} />}
      </HoverStages>
    </div>
  ),
} satisfies Meta<FlipCardProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A team member card flipped by click, and a row of hover cards turning on the x axis. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>第一张点一下翻面；第二排把鼠标从上方或下方移进去。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="团队成员 · 点击翻面">
              <FlipCard
                trigger="click"
                className="w-[200px]"
                aria-label="林清和 · 设计总监，点击查看简介"
                front={
                  <div className={`${face} items-center py-[18px]`}>
                    <div className="size-[72px] overflow-hidden rounded-full">
                      <Art tone="rose" glyph="林" className="[&>span]:text-[30px]" />
                    </div>
                    <div className="mt-[10px] text-[15px] font-[700]">林清和</div>
                    <div className="text-[12px] text-fg-muted">设计总监</div>
                  </div>
                }
                back={
                  <div
                    className={`${face} justify-center px-[16px] text-[12.5px] leading-[1.8] text-fg-muted`}
                  >
                    十二年品牌与包装设计经验，主导「鎏金」系列视觉，喜欢宣纸、黄铜和慢慢来。
                  </div>
                }
              />
            </Example>
            <Example label="上下翻 · 一排">
              <div className="flex gap-[12px]">
                {['墨', '印'].map((g) => (
                  <FlipCard
                    key={g}
                    axis="x"
                    duration={680}
                    className="w-[150px]"
                    front={
                      <div className={`${face} h-[150px] p-[8px]`}>
                        <div className="h-full overflow-hidden rounded-[10px]">
                          <Art tone="ink" glyph={g} />
                        </div>
                      </div>
                    }
                    back={
                      <div className={`${face} h-[150px] items-center justify-center text-center`}>
                        <div className="text-[14px] font-[700]">
                          {g === '墨' ? '松烟古墨' : '寿山石印'}
                        </div>
                        <div className="mt-[4px] text-[15px] font-[750] text-ink nums">
                          {g === '墨' ? '¥ 236' : '¥ 880'}
                        </div>
                      </div>
                    }
                  />
                ))}
              </div>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
