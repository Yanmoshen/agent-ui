import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../../components/button/button';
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
import { GlowText, type GlowTextProps } from './glow-text';

type Args = GlowTextProps & StageArgs;

const meta = {
  title: 'Effects/Text/GlowText',
  component: GlowText,
  parameters: {
    docs: {
      description: {
        component:
          '金色辉光字：多层暖金光晕衬在文字后面，可选缓慢呼吸（只改光晕的不透明度）。离屏、标签页隐藏时暂停。',
      },
    },
  },
  args: {
    ...stageArgs,
    text: '金色辉光',
    intensity: 0.85,
    radius: 16,
    breathe: true,
    breatheSpeed: 3.2,
    breatheDepth: 0.55,
  },
  argTypes: {
    ...stageArgTypes,
    intensity: range(0, 1, 0.05),
    radius: range(0, 60),
    breatheSpeed: range(0.5, 10, 0.1),
    breatheDepth: range(0, 1, 0.05),
    color,
    fill: { control: 'text' },
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <FxThemes fontSize={fontSize} fontWeight={fontWeight}>
      {() => <GlowText {...args}>{text}</GlowText>}
    </FxThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A hero heading, a glowing button label and a score. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ExampleThemes>
      {() => (
        <>
          <Example label="标题 · 呼吸">
            <GlowText as="h1" breathe className="m-0 text-[48px] leading-[1.2] font-[800]">
              黄金时代
            </GlowText>
          </Example>
          <Example label="按钮文字">
            <Button size="lg" variant="ghost" className="text-[16px] font-bold">
              <GlowText radius={8} intensity={0.7}>
                领取奖励
              </GlowText>
            </Button>
          </Example>
          <Example label="数字">
            <GlowText radius={22} className="text-[60px] leading-none font-[800] nums">
              98.6
            </GlowText>
          </Example>
        </>
      )}
    </ExampleThemes>
  ),
};
