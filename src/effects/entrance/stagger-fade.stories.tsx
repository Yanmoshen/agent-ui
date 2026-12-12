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
import { StaggerFade, type StaggerFadeProps } from './stagger-fade';

type Args = StaggerFadeProps & StageArgs;

const meta = {
  title: 'Effects/Entrance/StaggerFade',
  component: StaggerFade,
  parameters: {
    docs: {
      description: {
        component: '逐字浮现：每个字从模糊中淡入并升到位，一个接一个。',
      },
    },
  },
  args: {
    ...enterArgs,
    text: '每个字从模糊中浮现',
    stagger: 45,
    duration: 700,
    distance: 0.45,
    blur: 8,
    easing: 'smooth',
    direction: 'up',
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
    stagger: range(0, 300, 5),
    duration: range(100, 3000, 50),
    distance: range(0, 2, 0.05),
    blur: range(0, 30, 1),
    direction: { control: 'inline-radio', options: ['up', 'down', 'left', 'right'] },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <StaggerFade {...args} playKey={playKey}>
          {text}
        </StaggerFade>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A heading, a chat reply that fades in by word, and a figure with its label. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="标题">
            <StaggerFade
              as="h2"
              playKey={playKey}
              className="m-0 text-[48px] leading-[1.2] font-[800]"
            >
              今天也要闪闪发光
            </StaggerFade>
          </Example>
          <Example label="聊天回复 · 按词浮现，模糊更轻">
            <StaggerFade
              as="p"
              playKey={playKey}
              split="word"
              stagger={60}
              blur={4}
              distance={0.3}
              color="var(--color-fg)"
              className="m-0 max-w-[30em] text-[18px] leading-[1.6]"
            >
              Done — I merged the three reports into one summary and highlighted the key numbers.
            </StaggerFade>
          </Example>
          <Example label="数字与标签">
            <div className="flex items-baseline gap-[10px]">
              <StaggerFade playKey={playKey} className="text-[56px] leading-none font-[800] nums">
                128,400
              </StaggerFade>
              <StaggerFade
                playKey={playKey}
                delay={350}
                direction="left"
                color="var(--color-fg-muted)"
                className="text-[16px]"
              >
                本月访问量
              </StaggerFade>
            </div>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
