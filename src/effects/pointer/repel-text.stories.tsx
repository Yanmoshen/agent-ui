import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Example,
  ExampleThemes,
  FxThemes,
  PointerHint,
  color,
  falloffArgType,
  range,
  splitArgType,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { RepelText, type RepelTextProps } from './repel-text';

type Args = RepelTextProps & StageArgs;

const meta = {
  title: 'Effects/Pointer/RepelText',
  component: RepelText,
  parameters: {
    docs: {
      description: {
        component:
          '字母避让：字被鼠标推开、再像弹簧一样弹回，带一点点旋转和过冲；点击（触屏上轻点）会从点击处荡开一道柔和的冲击波和一圈淡金色波纹。每个字是一个阻尼弹簧，全部静止后循环停止；只改 transform，不重排。',
      },
    },
  },
  args: {
    text: '别碰我，我会躲开',
    fontSize: 56,
    fontWeight: 800,
    radius: 90,
    strength: 22,
    stiffness: 180,
    damping: 13,
    rotation: 10,
    falloff: 'smooth',
    clickWave: true,
    waveStrength: 16,
    waveSpeed: 700,
    waveRadius: 320,
    split: 'char',
  },
  argTypes: {
    ...stageArgTypes,
    radius: range(20, 300, 5),
    strength: range(0, 80, 1),
    stiffness: range(20, 600, 5),
    damping: range(0, 60, 0.5),
    rotation: range(0, 40, 1),
    falloff: falloffArgType,
    waveStrength: range(0, 60, 1),
    waveSpeed: range(100, 2000, 50),
    waveRadius: range(40, 800, 10),
    split: splitArgType,
    color,
    waveColor: color,
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <div>
      <PointerHint>把鼠标伸进字里，字会躲开再弹回；在字上点一下，看冲击波。</PointerHint>
      <FxThemes fontSize={fontSize} fontWeight={fontWeight} className="min-h-[220px]">
        {() => <RepelText {...args}>{text}</RepelText>}
      </FxThemes>
    </div>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A playful 404 title, a tag line by word and a stiff, quiet label. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>鼠标伸进去推一推，点一下试试。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="404 页面大字 · 强一点">
              <RepelText
                as="h2"
                className="m-0 text-[72px] leading-none font-[900] nums"
                strength={34}
                radius={120}
                rotation={16}
              >
                404
              </RepelText>
            </Example>
            <Example label="标语 · 按词避让">
              <RepelText className="text-[26px] font-[700]" split="word" strength={14}>
                Less, but better. 少，但更好。
              </RepelText>
            </Example>
            <Example label="小标签 · 硬弹簧、无旋转、无波纹">
              <RepelText
                className="text-[16px] font-[650] tracking-[0.2em]"
                stiffness={420}
                damping={30}
                rotation={0}
                strength={8}
                radius={50}
                clickWave={false}
              >
                NEW ARRIVALS · 新品
              </RepelText>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
