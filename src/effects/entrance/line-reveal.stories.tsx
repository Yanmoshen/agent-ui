import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import {
  EnterExamples,
  EnterThemes,
  Example,
  color,
  enterArgs,
  oneShotArgTypes,
  easingArgType,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { LineReveal, type LineRevealProps } from './line-reveal';

type Args = LineRevealProps & StageArgs & { width: number };

const meta = {
  title: 'Effects/Entrance/LineReveal',
  component: LineReveal,
  parameters: {
    docs: {
      description: {
        component:
          '逐行揭开：多行文字一行一行从各自的遮罩后滑出，一条细金线领在前面。行就是文字实际的换行（挂载和尺寸变化时量一次），也可以用 lines 指定。',
      },
    },
  },
  args: {
    ...enterArgs,
    text: '山不在高，有仙则名。水不在深，有龙则灵。斯是陋室，惟吾德馨。',
    fontSize: 40,
    width: 520,
    stagger: 140,
    duration: 800,
    wipe: true,
    direction: 'up',
    easing: 'out',
    delay: 0,
    trigger: 'mount',
    onComplete: fn(),
  },
  argTypes: {
    ...stageArgTypes,
    ...oneShotArgTypes,
    easing: easingArgType,
    width: { ...range(200, 900, 10), name: 'max width (px)', table: { category: 'Story' } },
    stagger: range(0, 600, 10),
    duration: range(100, 3000, 50),
    direction: { control: 'inline-radio', options: ['up', 'down', 'left', 'right'] },
    wipeColor: color,
    lines: { control: 'object' },
  },
  render: ({ text, fontSize, fontWeight, width, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <LineReveal {...args} playKey={playKey} style={{ maxWidth: width }}>
          {text}
        </LineReveal>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A two-line heading, a chat reply and a label sliding in from the side. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="标题 · 指定两行">
            <LineReveal
              as="h2"
              playKey={playKey}
              lines={['把复杂留给我们', '把简单留给你']}
              className="m-0 text-[44px] leading-[1.25] font-[800]"
            />
          </Example>
          <Example label="聊天回复 · 实际换行，无金线">
            <LineReveal
              as="p"
              playKey={playKey}
              wipe={false}
              stagger={90}
              color="var(--color-fg)"
              className="m-0 max-w-[22em] text-[18px] leading-[1.6]"
            >
              我读完了你上传的合同，有三处付款条款需要留意，已经在原文里用金色标出，并附上了修改建议。
            </LineReveal>
          </Example>
          <Example label="数字与标签 · 从左滑入">
            <LineReveal
              playKey={playKey}
              direction="right"
              lines={['¥ 86,200', '本季度营收']}
              className="text-[36px] leading-[1.3] font-[800] nums"
            />
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
