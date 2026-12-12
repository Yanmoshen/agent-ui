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
import { ShineText, type ShineTextProps } from './shine-text';

type Args = ShineTextProps & StageArgs;

const meta = {
  title: 'Effects/Text/ShineText',
  component: ShineText,
  parameters: {
    docs: {
      description: {
        component:
          '光泽扫过字：一条窄的镜面光带隔一段时间扫过文字，适合"思考中…"。可自动循环、只扫一次，或悬停时扫一次。',
      },
    },
  },
  args: {
    ...stageArgs,
    text: '思考中…',
    fontWeight: 600,
    duration: 1.6,
    interval: 1.2,
    delay: 0,
    bandWidth: 24,
    angle: 100,
    loop: true,
    trigger: 'auto',
  },
  argTypes: {
    ...stageArgTypes,
    duration: range(0.2, 6, 0.1),
    interval: range(0, 8, 0.1),
    delay: range(0, 5, 0.1),
    bandWidth: range(2, 50),
    angle: range(0, 180),
    trigger: { control: 'inline-radio', options: ['auto', 'hover'] },
    color,
    shineColor: color,
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <FxThemes fontSize={fontSize} fontWeight={fontWeight}>
      {() => <ShineText {...args}>{text}</ShineText>}
    </FxThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A thinking status line, a hover-only button label and a heading that shines once. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ExampleThemes>
      {() => (
        <>
          <Example label="状态行 · 自动循环">
            <ShineText className="text-[18px] font-medium">正在检索 3 份文档，思考中…</ShineText>
          </Example>
          <Example label="按钮文字 · 悬停扫一次">
            <Button size="lg" className="text-[16px]">
              <ShineText trigger="hover" color="var(--color-on-gold)" shineColor="#fff8e0">
                生成报告
              </ShineText>
            </Button>
          </Example>
          <Example label="标题 · 只扫一次（延迟 0.6 秒）">
            <ShineText
              as="h2"
              loop={false}
              delay={0.6}
              duration={1.4}
              color="var(--color-fg)"
              className="m-0 text-[40px] leading-[1.2] font-[750]"
            >
              欢迎回来
            </ShineText>
          </Example>
        </>
      )}
    </ExampleThemes>
  ),
};
