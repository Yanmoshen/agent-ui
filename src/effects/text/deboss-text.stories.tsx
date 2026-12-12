import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Example,
  ExampleThemes,
  FxThemes,
  color,
  range,
  stageArgTypes,
  stageArgs,
  type StageArgs,
} from '../../showcase/effects-kit';
import { DebossText, type DebossTextProps } from './deboss-text';

type Args = DebossTextProps & StageArgs;

const meta = {
  title: 'Effects/Text/DebossText',
  component: DebossText,
  parameters: {
    docs: {
      description: {
        component:
          '烫印凹字：字压进纸面——迎光一侧的内沿落下阴影，背光一侧的外沿亮起一道唇边。可在凹槽里铺金箔。静态，无动画。',
      },
    },
  },
  args: {
    ...stageArgs,
    text: '烫印凹字',
    fontSize: 72,
    fontWeight: 900,
    depth: 2,
    lightAngle: 315,
    softness: 1.2,
    foil: false,
  },
  argTypes: {
    ...stageArgTypes,
    depth: range(0, 8, 0.25),
    lightAngle: range(0, 360),
    softness: range(0, 6, 0.1),
    shadowColor: color,
    highlightColor: color,
    fill: { control: 'text' },
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <FxThemes fontSize={fontSize} fontWeight={fontWeight}>
      {() => <DebossText {...args}>{text}</DebossText>}
    </FxThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A blind-pressed heading, a foil-pressed label and a stamped number. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ExampleThemes>
      {() => (
        <>
          <Example label="标题 · 素压">
            <DebossText as="h2" className="m-0 text-[52px] leading-[1.15] font-[900]">
              匠心之作
            </DebossText>
          </Example>
          <Example label="卡面文字 · 压金">
            <DebossText foil depth={1.5} className="text-[28px] font-[800] tracking-[0.12em]">
              尊享会员 VIP
            </DebossText>
          </Example>
          <Example label="编号 · 压金">
            <DebossText foil depth={2.5} className="text-[56px] leading-none font-[900] nums">
              No.0817
            </DebossText>
          </Example>
        </>
      )}
    </ExampleThemes>
  ),
};
