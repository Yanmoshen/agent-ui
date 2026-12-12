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
import { TrackingExpand, type TrackingExpandProps } from './tracking-expand';

type Args = TrackingExpandProps & StageArgs;

const meta = {
  title: 'Effects/Entrance/TrackingExpand',
  component: TrackingExpand,
  parameters: {
    docs: {
      description: {
        component:
          '字距展开：字先挤在一起，再一边淡入一边散开到正常字距。不动 letter-spacing，每个字用 transform 从中心移过去。',
      },
    },
  },
  args: {
    ...enterArgs,
    text: '静 水 流 深',
    squeeze: 0.7,
    duration: 1200,
    stagger: 0,
    easing: 'out',
    from: 'center',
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
    squeeze: range(0, 1, 0.05),
    duration: range(100, 4000, 50),
    stagger: range(0, 200, 5),
    from: { control: 'inline-radio', options: ['center', 'left'] },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <TrackingExpand {...args} playKey={playKey}>
          {text}
        </TrackingExpand>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A wide-set heading, a chat reply spreading from the left, and a label. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="标题">
            <TrackingExpand
              as="h2"
              playKey={playKey}
              className="m-0 text-[48px] leading-[1.2] font-[800] tracking-[0.2em]"
            >
              金色时代
            </TrackingExpand>
          </Example>
          <Example label="聊天回复 · 从左展开">
            <TrackingExpand
              as="p"
              playKey={playKey}
              from="left"
              squeeze={0.4}
              duration={800}
              color="var(--color-fg)"
              className="m-0 max-w-[30em] text-[18px] leading-[1.6]"
            >
              已为你预订明早九点的会议室。
            </TrackingExpand>
          </Example>
          <Example label="数字与标签">
            <div className="flex items-baseline gap-[10px]">
              <TrackingExpand
                playKey={playKey}
                squeeze={0.9}
                className="text-[56px] leading-none font-[800] nums"
              >
                2026
              </TrackingExpand>
              <span className="text-[14px] text-fg-muted">年度报告</span>
            </div>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
