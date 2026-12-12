import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  EnterExamples,
  EnterThemes,
  Example,
  color,
  enterArgs,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { WaveText, type WaveTextProps } from './wave-text';

type Args = WaveTextProps & StageArgs;

const meta = {
  title: 'Effects/Entrance/WaveText',
  component: WaveText,
  parameters: {
    docs: {
      description: {
        component:
          '波浪字：一道波浪不停地穿过文字，字随之起伏，波峰处更亮。离开视口或标签页隐藏时暂停。',
      },
    },
  },
  args: {
    ...enterArgs,
    text: '正在为你生成答案',
    amplitude: 0.18,
    wavelength: 8,
    speed: 1600,
    glint: true,
    glintStrength: 0.85,
    animate: true,
    split: 'char',
  },
  argTypes: {
    ...stageArgTypes,
    amplitude: range(0, 1, 0.01),
    wavelength: range(1, 30, 0.5),
    speed: range(200, 6000, 50),
    glintStrength: range(0, 1, 0.05),
    glintColor: color,
    color,
    split: { control: 'inline-radio', options: ['char', 'word'] },
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <WaveText playKey={playKey} {...args}>
          {text}
        </WaveText>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A heading, a "thinking" chat line and a loading number. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="标题 · 长波">
            <WaveText
              playKey={playKey}
              as="h2"
              wavelength={14}
              amplitude={0.1}
              className="m-0 text-[48px] leading-[1.2] font-[800]"
            >
              夏日海风
            </WaveText>
          </Example>
          <Example label="聊天回复 · 思考中">
            <WaveText
              playKey={playKey}
              as="p"
              amplitude={0.15}
              wavelength={6}
              speed={1200}
              color="var(--color-fg-muted)"
              className="m-0 text-[18px] leading-[1.6]"
            >
              正在思考…
            </WaveText>
          </Example>
          <Example label="数字">
            <div className="flex items-baseline gap-[10px]">
              <WaveText
                playKey={playKey}
                amplitude={0.08}
                wavelength={4}
                className="text-[56px] leading-none font-[800] nums"
              >
                99%
              </WaveText>
              <span className="text-[14px] text-fg-muted">上传中</span>
            </div>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
