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
import { FoilText, type FoilTextProps } from './foil-text';

type Args = FoilTextProps & StageArgs;

const meta = {
  title: 'Effects/Text/FoilText',
  component: FoilText,
  parameters: {
    docs: {
      description: {
        component:
          '烫金流光字：金箔渐变裁到文字上（左浅右深，位置固定），一条高光带缓慢漂过。离屏、标签页隐藏时暂停；减弱动态时高光静止。',
      },
    },
  },
  args: {
    ...stageArgs,
    text: '烫金流光',
    speed: 5,
    angle: 105,
    preset: 'deep',
    bandWidth: 22,
    animate: true,
  },
  argTypes: {
    ...stageArgTypes,
    speed: range(0.5, 20, 0.5),
    angle: range(0, 180),
    bandWidth: range(2, 50),
    preset: { control: 'inline-radio', options: ['deep', 'light'] },
    highlight: color,
    stops: { control: 'object' },
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <FxThemes fontSize={fontSize} fontWeight={fontWeight}>
      {() => <FoilText {...args}>{text}</FoilText>}
    </FxThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A page title, a button label and a big number. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ExampleThemes>
      {() => (
        <>
          <Example label="页面标题 · h1">
            <FoilText as="h1" className="m-0 text-[48px] leading-[1.15] font-[800]">
              年度金卡会员
            </FoilText>
          </Example>
          <Example label="按钮文字 · 浅金预设">
            <Button size="lg" variant="soft" className="bg-[#1c1914] text-[16px] font-bold">
              <FoilText preset="light" speed={3.5}>
                立即开通
              </FoilText>
            </Button>
          </Example>
          <Example label="数字">
            <FoilText className="text-[56px] leading-none font-[800] nums" speed={7}>
              ¥ 12,800
            </FoilText>
          </Example>
        </>
      )}
    </ExampleThemes>
  ),
};
