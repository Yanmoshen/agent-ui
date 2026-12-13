import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, ExampleThemes, PointerHint, color, range } from '../../showcase/effects-kit';
import { HoverStages, btn } from '../../showcase/hover-kit';
import { HoverHighlight } from './hover-highlight';
import { TextRoll, type TextRollProps } from './text-roll';

type Args = TextRollProps & { text: string };

const meta = {
  title: 'Effects/Hover/TextRoll',
  component: TextRoll,
  parameters: {
    docs: {
      description: {
        component:
          '文字上滑换字：悬停时文字向上滑出，同样的字（或另一段字）从下面滚进来，可以逐字错开；离开时滚回去。两行叠在同一个格子里，宽度取较宽的那行，周围不会被挤动。读屏只读一次原文。',
      },
    },
  },
  args: {
    text: '立即预约',
    alt: '',
    stagger: 18,
    duration: 420,
    direction: 'up',
    trigger: 'parent',
  },
  argTypes: {
    text: { control: 'text', table: { category: 'Story' } },
    alt: { control: 'text' },
    stagger: range(0, 80, 1),
    duration: range(120, 1200, 10),
    direction: { control: 'inline-radio', options: ['up', 'down'] },
    trigger: { control: 'inline-radio', options: ['parent', 'self'] },
    altColor: color,
    as: { control: false },
  },
  render: ({ text, alt, ...args }) => (
    <div>
      <PointerHint>把鼠标移到按钮上：文字往上滑走，新的字从下面滚上来。</PointerHint>
      <HoverStages>
        {() => (
          <button
            type="button"
            className={`${btn.base} ${btn.solid} h-[44px] px-[24px] text-[15px]`}
          >
            <TextRoll {...args} alt={alt || undefined}>
              {text}
            </TextRoll>
          </button>
        )}
      </HoverStages>
    </div>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A nav bar (with the highlight pill), a button with alternate text and a link. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到导航、按钮和链接上。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="导航栏 · 换成金色的同一个词">
              <HoverHighlight as="nav" padding={{ x: 0, y: 0 }} className="flex gap-[2px]">
                {['首页', '作品', '典藏', '关于'].map((t, i) => (
                  <a
                    key={t}
                    href="#nav"
                    aria-current={i === 0 ? 'page' : undefined}
                    className="px-[14px] py-[8px] text-[14px] font-[600] text-fg no-underline"
                    onClick={(e) => e.preventDefault()}
                  >
                    <TextRoll altColor="var(--color-ink)">{t}</TextRoll>
                  </a>
                ))}
              </HoverHighlight>
            </Example>
            <Example label="按钮 · 换一句话，整词一起滚">
              <button type="button" className={`${btn.base} ${btn.soft}`}>
                <TextRoll alt="马上出发 →" stagger={0}>
                  预约试驾
                </TextRoll>
              </button>
            </Example>
            <Example label="链接 · 向下滚">
              <a
                href="#more"
                className="text-[14px] font-[600] text-ink no-underline"
                onClick={(e) => e.preventDefault()}
              >
                <TextRoll direction="down" stagger={24}>
                  查看全部 32 款
                </TextRoll>
              </a>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
