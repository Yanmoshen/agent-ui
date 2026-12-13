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
import { GoldUnderline, type GoldUnderlineProps } from './gold-underline';

type Args = GoldUnderlineProps & StageArgs;

const meta = {
  title: 'Effects/Stroke/GoldUnderline',
  component: GoldUnderline,
  parameters: {
    docs: {
      description: {
        component:
          '金线下划线：一支金笔在行内文字下面画线。文字折行时每一行一段、按阅读顺序依次画；笔慢的地方线更粗，笔尖一点亮光领着走。样式：直线、手抖（略有起伏、末端微微上扬）、双线、波浪。文字本身不动，线是叠在上面的 aria-hidden SVG，挂载和尺寸变化时测量一次。',
      },
    },
  },
  args: {
    text: '金色的线会跟着文字一起折行，每一行画一段',
    fontSize: 34,
    fontWeight: 650,
    variant: 'wobble',
    thickness: 0.07,
    offset: 0,
    duration: 1200,
    delay: 0,
    pressure: 0.5,
    penGlow: 0.6,
    seed: 1,
    trigger: 'mount',
    onComplete: fn(),
  },
  argTypes: {
    ...stageArgTypes,
    variant: { control: 'inline-radio', options: ['straight', 'wobble', 'double', 'wave'] },
    thickness: range(0.02, 0.2, 0.005),
    offset: range(-0.3, 0.4, 0.01),
    duration: range(200, 4000, 50),
    delay: range(0, 2000, 50),
    pressure: range(0, 1, 0.05),
    penGlow: range(0, 1, 0.05),
    seed: range(1, 50, 1),
    color,
    trigger: { control: 'inline-radio', options: ['mount', 'inView', 'hover', 'manual'] },
    as: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <div className="max-w-[420px] text-left text-fg">
          <GoldUnderline {...args} playKey={playKey}>
            {text}
          </GoldUnderline>
        </div>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A headline keyword, a sentence that wraps inside a paragraph, and links on hover. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="标题关键词 · 手抖线">
            <h3 className="m-0 text-[34px] leading-[1.25] font-[800] text-fg">
              让每一次交付都{' '}
              <GoldUnderline playKey={playKey} thickness={0.08} duration={800}>
                值得被记住
              </GoldUnderline>
            </h3>
          </Example>
          <Example label="段落里折行的句子 · 双线">
            <p className="m-0 max-w-[340px] text-[15px] leading-[1.9] text-fg-muted">
              本季会员可享受全场九折，并且{' '}
              <GoldUnderline playKey={playKey} variant="double" delay={300} duration={1600}>
                所有订单在下单后二十四小时内由专人配送到府
              </GoldUnderline>
              ，节假日照常。
            </p>
          </Example>
          <Example label="链接 · 鼠标移入时画波浪线">
            <nav className="flex gap-[22px] text-[16px] font-[600] text-fg">
              {['作品', '关于我们', '联系'].map((t) => (
                <GoldUnderline
                  key={t}
                  as="span"
                  variant="wave"
                  trigger="hover"
                  duration={420}
                  className="cursor-pointer"
                >
                  {t}
                </GoldUnderline>
              ))}
            </nav>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
