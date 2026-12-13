import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stage } from '../../showcase/story-kit';
import { PointerHint, color, range } from '../../showcase/effects-kit';
import { ScrollRevealText, type ScrollRevealTextProps } from './scroll-reveal-text';

type Args = ScrollRevealTextProps & { text: string; fontSize: number };

const ARTICLE =
  '金箔薄到可以透光。匠人把一小块金子夹在乌金纸里，一锤一锤地打，打上几万下，才得到比蝉翼还薄的一片。它太轻了，一口气就能吹走，所以只能用竹镊子夹，用貂毛刷轻轻扫上去。贴好之后，金子并不是平的，它顺着底下的纹理起伏，光照上去，每一处都亮得不一样。我们做界面，也想要这样一点点温度：不是把东西镀成金色，而是让它在你看它的时候，刚好亮起来。';

const meta = {
  title: 'Effects/Pointer/ScrollRevealText',
  component: ScrollRevealText,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          '滚动点亮文字：段落随页面滚动按阅读顺序从暗到亮，变成完整的金墨色，正在点亮的那个词会短暂亮一点再落定；向上滚会反向变暗。短文本在支持 animation-timeline: view() 的浏览器里用滚动驱动动画；长段落（超过 60 个词/字）和不支持的浏览器用一个被动滚动监听，只改变化的那几个词（实测比每个词一条滚动动画省 2.5–4 倍主线程时间），滚动时不读布局。减弱动态时直接显示全亮。',
      },
    },
  },
  args: {
    text: ARTICLE,
    fontSize: 22,
    start: 85,
    end: 45,
    dimOpacity: 0.16,
    unit: 'word',
    front: 3,
    rise: 0.08,
    driver: 'auto',
  },
  argTypes: {
    text: { control: 'text', table: { category: 'Story' } },
    fontSize: { ...range(14, 48, 1), table: { category: 'Story' } },
    start: range(0, 100, 1),
    end: range(0, 100, 1),
    dimOpacity: range(0, 1, 0.02),
    unit: { control: 'inline-radio', options: ['word', 'char'] },
    front: range(1, 20, 1),
    rise: range(0, 0.5, 0.01),
    driver: { control: 'inline-radio', options: ['auto', 'css', 'script'] },
    color,
    highlightColor: color,
    as: { control: false },
  },
  render: ({ text, fontSize, ...args }) => (
    <div>
      <PointerHint>向下滚动页面：段落会随滚动一个词一个词亮起来；往回滚会重新变暗。</PointerHint>
      <div className="flex h-[70vh] items-end justify-center pb-[16px] text-[12px] text-fg-faint">
        ↓ 往下滚
      </div>
      <div className="flex flex-col gap-[16px]">
        {(['light', 'dark'] as const).map((t) => (
          <Stage key={t} theme={t} className="px-[28px] pb-[32px]">
            <ScrollRevealText
              {...args}
              className="m-0 max-w-[640px] leading-[1.9] font-[550]"
              style={{ fontSize }}
            >
              {text}
            </ScrollRevealText>
          </Stage>
        ))}
      </div>
      <div className="h-[100vh]" />
    </div>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** An article: a heading, a lead paragraph revealed by word and a pull quote by character. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>向下滚动，像读一篇长文那样看文字逐渐亮起。</PointerHint>
      <div className="h-[60vh]" />
      <div className="flex flex-col gap-[16px]">
        {(['light', 'dark'] as const).map((t) => (
          <Stage key={t} theme={t} className="px-[28px] pb-[36px]">
            <article className="max-w-[620px]">
              <h3 className="m-0 mb-[14px] text-[13px] font-[650] tracking-[0.18em] text-fg-faint">
                工艺笔记 · 第七期
              </h3>
              <ScrollRevealText className="m-0 text-[20px] leading-[1.9] font-[550]">
                {ARTICLE}
              </ScrollRevealText>
              <ScrollRevealText
                as="blockquote"
                unit="char"
                front={6}
                start={80}
                end={55}
                className="mx-0 mt-[24px] mb-0 border-l-2 border-[var(--aui-fx-sr-hl)] pl-[14px] text-[26px] leading-[1.6] font-[750]"
              >
                “金子要贴在看得见光的地方。”
              </ScrollRevealText>
            </article>
          </Stage>
        ))}
      </div>
      <div className="h-[90vh]" />
    </div>
  ),
};
