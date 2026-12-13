import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import {
  EnterExamples,
  EnterThemes,
  Example,
  color,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { Highlighter, type HighlighterProps } from './highlighter';

type Args = Omit<HighlighterProps, 'padding'> & StageArgs & { padX: number; padY: number };

const meta = {
  title: 'Effects/Stroke/Highlighter',
  component: Highlighter,
  parameters: {
    docs: {
      description: {
        component:
          '荧光笔划过：一支半透明的金色荧光笔在行内文字后面一行一行扫过。边缘是毛糙的笔毡、两端斜切，略有倾斜，能看到笔毡的纹理，起笔和收笔处颜色更深；两笔重叠的地方更深。文字不动、始终在上面，笔迹是文字后面的 aria-hidden SVG，用 clip-path 显出。',
      },
    },
  },
  args: {
    text: '荧光笔从左到右扫过这一句话，折行后下一行接着画',
    fontSize: 30,
    fontWeight: 650,
    opacity: 0.5,
    angleJitter: 1.2,
    duration: 1200,
    delay: 0,
    padX: 0.16,
    padY: 0.02,
    maxSweep: 16,
    seed: 1,
    trigger: 'mount',
    onComplete: fn(),
  },
  argTypes: {
    ...stageArgTypes,
    color,
    opacity: range(0.1, 1, 0.02),
    angleJitter: range(0, 6, 0.1),
    duration: range(200, 4000, 50),
    delay: range(0, 2000, 50),
    padX: { ...range(0, 0.6, 0.01), name: 'padding x (em)' },
    padY: { ...range(-0.2, 0.4, 0.01), name: 'padding y (em)' },
    maxSweep: range(2, 40, 1),
    seed: range(1, 50, 1),
    trigger: { control: 'inline-radio', options: ['mount', 'inView', 'hover', 'manual'] },
    as: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: ({ text, fontSize, fontWeight, padX, padY, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <div className="max-w-[420px] text-left text-fg">
          <Highlighter {...args} padding={[padX, padY]} playKey={playKey}>
            {text}
          </Highlighter>
        </div>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A key sentence in a paragraph, several terms marked in turn, and a quote on hover. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="段落里的重点句 · 自动折行">
            <p className="m-0 max-w-[360px] text-[15px] leading-[1.9] text-fg">
              这次升级之后，导出速度明显变快。
              <Highlighter playKey={playKey} delay={200} duration={1600}>
                在一万行的表格上，生成报告的时间从四十秒缩短到了六秒，
              </Highlighter>
              而内存占用基本没有变化。
            </p>
          </Example>
          <Example label="几个关键词依次划过">
            <p className="m-0 text-[16px] leading-[1.9] text-fg">
              三个原则：
              <Highlighter playKey={playKey} duration={450}>
                克制
              </Highlighter>
              、
              <Highlighter playKey={playKey} delay={550} duration={450} seed={4}>
                清晰
              </Highlighter>
              、
              <Highlighter playKey={playKey} delay={1100} duration={450} seed={9}>
                有温度
              </Highlighter>
              。
            </p>
          </Example>
          <Example label="引文 · 鼠标移入时划">
            <blockquote className="border-line m-0 border-l-2 pl-[12px] text-[15px] leading-[1.8] text-fg-muted italic">
              <Highlighter trigger="hover" duration={600} angleJitter={2}>
                Less, but better.
              </Highlighter>{' '}
              — Dieter Rams
            </blockquote>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
