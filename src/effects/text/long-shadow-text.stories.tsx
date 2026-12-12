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
import { LongShadowText, type LongShadowTextProps } from './long-shadow-text';

type Args = LongShadowTextProps & StageArgs;

const meta = {
  title: 'Effects/Text/LongShadowText',
  component: LongShadowText,
  parameters: {
    docs: {
      description: {
        component: '长投影字：一道扁平的长投影沿 45°（可调）拖出去，并渐渐淡出。静态，无动画。',
      },
    },
  },
  args: {
    ...stageArgs,
    text: '长投影',
    fontSize: 72,
    fontWeight: 900,
    length: 60,
    angle: 135,
    fade: true,
  },
  argTypes: {
    ...stageArgTypes,
    length: range(0, 240),
    angle: range(0, 360),
    shadowColor: color,
    fill: { control: 'text' },
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <FxThemes fontSize={fontSize} fontWeight={fontWeight} className="overflow-hidden">
      {() => <LongShadowText {...args}>{text}</LongShadowText>}
    </FxThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A flat heading, a short-shadow label and a number with a long unfaded shadow. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ExampleThemes>
      {() => (
        <>
          <Example label="标题">
            <LongShadowText as="h2" className="m-0 text-[52px] leading-[1.2] font-[900]">
              扁平长影
            </LongShadowText>
          </Example>
          <Example label="标签文字 · 短影">
            <LongShadowText length={14} className="text-[28px] font-[900]">
              今日推荐
            </LongShadowText>
          </Example>
          <Example label="数字 · 不淡出">
            <LongShadowText
              length={36}
              fade={false}
              className="text-[64px] leading-none font-[900] nums"
            >
              24h
            </LongShadowText>
          </Example>
        </>
      )}
    </ExampleThemes>
  ),
};
