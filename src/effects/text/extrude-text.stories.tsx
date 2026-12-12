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
import { ExtrudeText, type ExtrudeTextProps } from './extrude-text';

type Args = ExtrudeTextProps & StageArgs;

const meta = {
  title: 'Effects/Text/ExtrudeText',
  component: ExtrudeText,
  parameters: {
    docs: {
      description: {
        component:
          '立体厚度字：金色字面叠在一层层逐渐变暗的侧面上，像一块实心金字。可选悬停时轻微倾斜（只用 transform）。',
      },
    },
  },
  args: {
    ...stageArgs,
    text: '立体金字',
    fontSize: 72,
    fontWeight: 900,
    depth: 8,
    direction: 135,
    sideShade: 0.45,
    tiltOnHover: true,
    tiltAngle: 10,
    perspective: 600,
  },
  argTypes: {
    ...stageArgTypes,
    depth: range(0, 40),
    direction: range(0, 360),
    sideShade: range(0, 1, 0.05),
    tiltAngle: range(0, 30),
    perspective: range(100, 2000, 50),
    sideColor: color,
    dropColor: color,
    fill: { control: 'text' },
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <FxThemes fontSize={fontSize} fontWeight={fontWeight}>
      {() => <ExtrudeText {...args}>{text}</ExtrudeText>}
    </FxThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A poster heading, a badge label and a big number. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ExampleThemes>
      {() => (
        <>
          <Example label="海报标题 · 悬停倾斜">
            <ExtrudeText as="h1" tiltOnHover className="m-0 text-[52px] leading-[1.2] font-[900]">
              双十一
            </ExtrudeText>
          </Example>
          <Example label="角标文字 · 薄">
            <ExtrudeText depth={3} className="text-[26px] font-[900]">
              限时特惠
            </ExtrudeText>
          </Example>
          <Example label="数字 · 向右下 12 层">
            <ExtrudeText depth={12} className="text-[72px] leading-none font-[900] nums">
              100%
            </ExtrudeText>
          </Example>
        </>
      )}
    </ExampleThemes>
  ),
};
