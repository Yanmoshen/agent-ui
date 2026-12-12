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
import { EmbossText, type EmbossTextProps } from './emboss-text';

type Args = EmbossTextProps & StageArgs;

const meta = {
  title: 'Effects/Text/EmbossText',
  component: EmbossText,
  parameters: {
    docs: {
      description: {
        component:
          '浮雕字：字从纸面凸起，光从左上来——迎光边亮、背光边暗，下方一层柔和投影。材质可选纸（素凸）或金。静态，无动画。',
      },
    },
  },
  args: {
    ...stageArgs,
    text: '浮雕字',
    fontSize: 72,
    fontWeight: 900,
    height: 2,
    lightAngle: 315,
    softness: 1,
    material: 'gold',
  },
  argTypes: {
    ...stageArgTypes,
    height: range(0, 8, 0.25),
    lightAngle: range(0, 360),
    softness: range(0, 6, 0.1),
    material: { control: 'inline-radio', options: ['paper', 'gold'] },
    highlightColor: color,
    shadowColor: color,
    dropColor: color,
    fill: { control: 'text' },
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <FxThemes fontSize={fontSize} fontWeight={fontWeight}>
      {() => <EmbossText {...args}>{text}</EmbossText>}
    </FxThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Gold by default here; switch `material` to paper for a blind emboss. */
export const Playground: Story = {};

/** A paper-embossed heading, a gold label and a gold number. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ExampleThemes>
      {() => (
        <>
          <Example label="标题 · 纸">
            <EmbossText as="h2" className="m-0 text-[52px] leading-[1.15] font-[900]">
              纸上浮雕
            </EmbossText>
          </Example>
          <Example label="徽标文字 · 金">
            <EmbossText material="gold" height={1.5} className="text-[30px] font-[800]">
              金牌认证
            </EmbossText>
          </Example>
          <Example label="数字 · 金">
            <EmbossText
              material="gold"
              height={2.5}
              className="text-[60px] leading-none font-[900] nums"
            >
              No.1
            </EmbossText>
          </Example>
        </>
      )}
    </ExampleThemes>
  ),
};
