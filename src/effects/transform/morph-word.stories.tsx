import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import {
  EnterExamples,
  EnterThemes,
  Example,
  color,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { MorphWord, type MorphWordProps } from './morph-word';

type Args = Omit<MorphWordProps, 'words'> & Omit<StageArgs, 'text'> & { wordsText: string };

const meta = {
  title: 'Effects/Transform/MorphWord',
  component: MorphWord,
  parameters: {
    docs: {
      description: {
        component:
          '词语变形：一个词变成另一个词。两词共有的字沿一道小弧线滑到新位置，略过头再落定并闪一下；离开的字下沉、碎成金粉飘落；新来的字由聚拢的金粉凝成。中文、英文都按字（字素）处理；字母重排（LISTEN → SILENT）也会一个个滑过去。',
      },
    },
  },
  args: {
    fontSize: 64,
    fontWeight: 800,
    wordsText: '春风十里\n十里春风\n春风得意',
    duration: 1500,
    interval: 1600,
    loop: true,
    dust: 9,
    spread: 0.55,
    lift: 0.2,
    stagger: 40,
    align: 'center',
    onComplete: fn(),
  },
  argTypes: {
    fontSize: stageArgTypes.fontSize,
    fontWeight: stageArgTypes.fontWeight,
    wordsText: { control: 'text', name: 'words (one per line)', table: { category: 'Story' } },
    duration: range(300, 4000, 50),
    interval: range(200, 6000, 100),
    dust: range(0, 24, 1),
    spread: range(0, 1.5, 0.05),
    lift: range(0, 0.8, 0.02),
    stagger: range(0, 200, 5),
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    color,
    from: { control: false },
    to: { control: false },
    as: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: ({ fontSize, fontWeight, wordsText, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <MorphWord {...args} playKey={playKey} words={wordsText.split('\n').filter(Boolean)} />
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** An anagram, a one-shot rename, and a product line that cycles. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="字母重排 · LISTEN ↔ SILENT">
            <MorphWord
              playKey={playKey}
              words={['LISTEN', 'SILENT', 'ENLIST']}
              className="text-[48px] font-[800] tracking-[0.06em]"
            />
          </Example>
          <Example label="一次性 · from → to">
            <MorphWord
              playKey={playKey}
              from="草稿"
              to="已发布的草稿"
              align="start"
              interval={900}
              className="text-[36px] font-[750]"
            />
          </Example>
          <Example label="品牌标语 · 循环">
            <span className="flex items-baseline gap-[10px] text-[30px] font-[700] text-fg">
              金色的
              <MorphWord playKey={playKey} words={['清晨', '午后', '黄昏', '夜晚']} align="start" />
            </span>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
