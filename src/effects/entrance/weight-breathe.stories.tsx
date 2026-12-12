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
import { WeightBreathe, type WeightBreatheProps } from './weight-breathe';

type Args = WeightBreatheProps & StageArgs;

const meta = {
  title: 'Effects/Entrance/WeightBreathe',
  component: WeightBreathe,
  parameters: {
    docs: {
      description: {
        component:
          '可变字重呼吸：文字在细与粗之间缓慢呼吸，也可以像波浪一样从左到右传过去。粗的观感来自同色描边，不改 font-weight，所以每帧不重排版。',
      },
    },
  },
  args: {
    ...enterArgs,
    text: '深呼吸，慢慢来',
    minWeight: 300,
    maxWeight: 800,
    speed: 3200,
    wave: false,
    waveSpread: 10,
    strokePerWeight: 0.012,
    animate: true,
    split: 'char',
  },
  argTypes: {
    ...stageArgTypes,
    fontWeight: { table: { disable: true } },
    minWeight: range(100, 900, 50),
    maxWeight: range(100, 1000, 50),
    speed: range(400, 10000, 100),
    waveSpread: range(1, 40, 1),
    strokePerWeight: range(0, 0.04, 0.001),
    color,
    split: { control: 'inline-radio', options: ['char', 'word'] },
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <WeightBreathe playKey={playKey} {...args}>
          {text}
        </WeightBreathe>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A breathing heading, a waiting chat line as a wave, and a big number. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="标题">
            <WeightBreathe playKey={playKey} as="h2" className="m-0 text-[48px] leading-[1.2]">
              静候佳音
            </WeightBreathe>
          </Example>
          <Example label="聊天回复 · 波浪">
            <WeightBreathe
              playKey={playKey}
              as="p"
              wave
              waveSpread={8}
              speed={2400}
              minWeight={400}
              maxWeight={700}
              color="var(--color-fg)"
              className="m-0 text-[18px] leading-[1.6]"
            >
              正在整理你的日程，请稍候…
            </WeightBreathe>
          </Example>
          <Example label="数字与标签">
            <div className="flex items-baseline gap-[10px]">
              <WeightBreathe
                playKey={playKey}
                minWeight={200}
                maxWeight={900}
                className="text-[60px] leading-none nums"
              >
                24°
              </WeightBreathe>
              <span className="text-[14px] text-fg-muted">室外温度</span>
            </div>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
