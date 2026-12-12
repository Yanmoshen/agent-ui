import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import {
  EnterExamples,
  EnterThemes,
  Example,
  enterArgs,
  oneShotArgTypes,
  splitArgType,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { BounceIn, type BounceInProps } from './bounce-in';

type Args = BounceInProps & StageArgs;

const meta = {
  title: 'Effects/Entrance/BounceIn',
  component: BounceIn,
  parameters: {
    docs: {
      description: {
        component: '弹跳入场字：字从上方落下，落地时轻轻一压再弹起，最后停稳。',
      },
    },
  },
  args: {
    ...enterArgs,
    text: '叮！任务完成',
    stagger: 70,
    height: 1.2,
    bounciness: 0.6,
    duration: 900,
    delay: 0,
    trigger: 'mount',
    split: 'char',
    onComplete: fn(),
  },
  argTypes: {
    ...stageArgTypes,
    ...oneShotArgTypes,
    split: splitArgType,
    stagger: range(0, 300, 5),
    height: range(0, 4, 0.1),
    bounciness: range(0, 1, 0.05),
    duration: range(200, 3000, 50),
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <BounceIn {...args} playKey={playKey}>
          {text}
        </BounceIn>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A heading, a cheerful chat reply and a score. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="标题">
            <BounceIn
              as="h2"
              playKey={playKey}
              className="m-0 text-[48px] leading-[1.2] font-[800]"
            >
              新年快乐
            </BounceIn>
          </Example>
          <Example label="聊天回复 · 轻弹">
            <BounceIn
              as="p"
              playKey={playKey}
              bounciness={0.3}
              height={0.6}
              stagger={30}
              color="var(--color-fg)"
              className="m-0 max-w-[30em] text-[18px] leading-[1.6]"
            >
              搞定啦！文件已经发到你的邮箱。
            </BounceIn>
          </Example>
          <Example label="分数">
            <div className="flex items-baseline gap-[10px]">
              <BounceIn
                playKey={playKey}
                bounciness={1}
                className="text-[60px] leading-none font-[850] nums"
              >
                98分
              </BounceIn>
              <span className="text-[14px] text-fg-muted">本周最佳</span>
            </div>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
