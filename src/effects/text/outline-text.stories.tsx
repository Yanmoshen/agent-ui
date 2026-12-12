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
import { OutlineText, type OutlineTextProps } from './outline-text';

type Args = OutlineTextProps & StageArgs;

const meta = {
  title: 'Effects/Text/OutlineText',
  component: OutlineText,
  parameters: {
    docs: {
      description: {
        component:
          '空心描边字：只画金色描边的空心字；开启 fillOnHover 后，悬停时金色从左往右填满（只用 transform）。描边可用渐变，此时字内用 hollowColor 填底。',
      },
    },
  },
  args: {
    ...stageArgs,
    text: '空心描边',
    fontSize: 72,
    fontWeight: 900,
    strokeWidth: 1.5,
    strokeGradient: false,
    fillOnHover: true,
    fillDuration: 0.6,
  },
  argTypes: {
    ...stageArgTypes,
    strokeWidth: range(0.5, 6, 0.25),
    fillDuration: range(0.1, 3, 0.05),
    strokeColor: color,
    hollowColor: color,
    strokeGradient: { control: 'boolean' },
    fill: { control: 'text' },
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <FxThemes fontSize={fontSize} fontWeight={fontWeight}>
      {() => <OutlineText {...args}>{text}</OutlineText>}
    </FxThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A section heading, a button label and a big number with a gradient stroke. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ExampleThemes>
      {() => (
        <>
          <Example label="标题 · 悬停填充">
            <OutlineText as="h2" fillOnHover className="m-0 text-[52px] leading-[1.15] font-[900]">
              新品发布
            </OutlineText>
          </Example>
          <Example label="按钮文字 · 悬停填充">
            <Button size="lg" variant="ghost" className="text-[18px] font-[800]">
              <OutlineText fillOnHover fillDuration={0.4} strokeWidth={1}>
                了解更多
              </OutlineText>
            </Button>
          </Example>
          <Example label="数字 · 渐变描边">
            <OutlineText
              strokeGradient
              strokeWidth={2.5}
              className="text-[72px] leading-none font-[900] nums"
            >
              2026
            </OutlineText>
          </Example>
        </>
      )}
    </ExampleThemes>
  ),
};
