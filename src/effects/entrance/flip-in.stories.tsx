import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import {
  EnterExamples,
  EnterThemes,
  Example,
  enterArgs,
  oneShotArgTypes,
  splitArgType,
  easingArgType,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { FlipIn, type FlipInProps } from './flip-in';

type Args = FlipInProps & StageArgs;

const meta = {
  title: 'Effects/Entrance/FlipIn',
  component: FlipIn,
  parameters: {
    docs: {
      description: {
        component: '逐字 3D 翻入：每个字绕 X 轴（或 Y 轴）带透视翻转进来，一个接一个。',
      },
    },
  },
  args: {
    ...enterArgs,
    text: '翻开新的一页',
    axis: 'x',
    stagger: 60,
    duration: 800,
    perspective: 400,
    angle: 90,
    easing: 'back',
    delay: 0,
    trigger: 'mount',
    split: 'char',
    onComplete: fn(),
  },
  argTypes: {
    ...stageArgTypes,
    ...oneShotArgTypes,
    split: splitArgType,
    easing: easingArgType,
    axis: { control: 'inline-radio', options: ['x', 'y'] },
    stagger: range(0, 300, 5),
    duration: range(100, 3000, 50),
    perspective: range(100, 2000, 10),
    angle: range(-180, 180, 5),
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <FlipIn {...args} playKey={playKey}>
          {text}
        </FlipIn>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A heading, a chat reply turned in like cards, and a counter. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="标题">
            <FlipIn as="h2" playKey={playKey} className="m-0 text-[48px] leading-[1.2] font-[800]">
              第二章 · 起航
            </FlipIn>
          </Example>
          <Example label="聊天回复 · 绕 Y 轴，快">
            <FlipIn
              as="p"
              playKey={playKey}
              axis="y"
              stagger={20}
              duration={500}
              color="var(--color-fg)"
              className="m-0 max-w-[30em] text-[18px] leading-[1.6]"
            >
              这是为你找到的三家评分最高的餐厅。
            </FlipIn>
          </Example>
          <Example label="倒计时">
            <div className="flex items-baseline gap-[10px]">
              <FlipIn
                playKey={playKey}
                angle={-90}
                className="text-[60px] leading-none font-[850] nums"
              >
                03:59
              </FlipIn>
              <span className="text-[14px] text-fg-muted">距开场</span>
            </div>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
