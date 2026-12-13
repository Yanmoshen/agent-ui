import type { Meta, StoryObj } from '@storybook/react-vite';
import type * as React from 'react';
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
import { RotatingWords, type RotatingWordsProps } from './rotating-words';

type Args = Omit<RotatingWordsProps, 'words' | 'before' | 'after'> &
  Omit<StageArgs, 'text'> & { wordsText: string; beforeText: string; afterText: string };

const meta = {
  title: 'Effects/Transform/RotatingWords',
  // the story passes `words` from a text control
  component: RotatingWords as unknown as React.ComponentType<Args>,
  parameters: {
    docs: {
      description: {
        component:
          '轮换词：句子里的一个词位轮流换词，可上滑、翻转、模糊替换或删除重打。词位宽度随新词平滑伸缩（只用 transform，词只量一次），前后文字跟着滑动、略带弹性，不会抖；金色下划线拉伸到新词宽度，并有一道光沿它扫过。鼠标悬停时暂停。',
      },
    },
  },
  args: {
    fontSize: 44,
    fontWeight: 750,
    beforeText: '让 AI 帮你',
    wordsText: '写周报\n改简历\n做一份预算表\n回邮件',
    afterText: '，快十倍。',
    interval: 2000,
    transition: 'slide',
    duration: 760,
    pauseOnHover: true,
    loop: true,
    align: 'center',
    underline: true,
    distance: 0.85,
    overshoot: 0.08,
    blur: 7,
    onComplete: fn(),
  },
  argTypes: {
    fontSize: stageArgTypes.fontSize,
    fontWeight: stageArgTypes.fontWeight,
    beforeText: { control: 'text', name: 'before', table: { category: 'Story' } },
    wordsText: { control: 'text', name: 'words (one per line)', table: { category: 'Story' } },
    afterText: { control: 'text', name: 'after', table: { category: 'Story' } },
    interval: range(600, 8000, 100),
    transition: { control: 'inline-radio', options: ['slide', 'flip', 'blur', 'type'] },
    duration: range(150, 2400, 20),
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    distance: { ...range(0.2, 1.6, 0.05), if: { arg: 'transition', eq: 'slide' } },
    overshoot: range(0, 0.3, 0.01),
    blur: { ...range(0, 20, 1), if: { arg: 'transition', eq: 'blur' } },
    color,
    as: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: ({ fontSize, fontWeight, wordsText, beforeText, afterText, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <RotatingWords
          {...args}
          playKey={playKey}
          words={wordsText.split('\n').filter(Boolean)}
          before={beforeText || undefined}
          after={afterText || undefined}
          className="text-fg"
        />
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Hero sentences, one per transition. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="首屏 · 上滑">
            <RotatingWords
              as="h2"
              playKey={playKey}
              before="为"
              words={['设计师', '工程师', '创业者', '每一个人']}
              after="打造的工作台"
              className="m-0 text-[38px] font-[800] text-fg"
            />
          </Example>
          <Example label="翻转 · 居中对齐">
            <RotatingWords
              playKey={playKey}
              transition="flip"
              align="center"
              before="Built for "
              words={['teams', 'founders', 'night owls']}
              after="."
              className="text-[32px] font-[750] text-fg"
            />
          </Example>
          <Example label="模糊替换 · 无下划线">
            <RotatingWords
              playKey={playKey}
              transition="blur"
              underline={false}
              before="今天也要"
              words={['闪闪发光', '慢慢变好', '早点下班']}
              className="text-[28px] font-[700] text-fg"
            />
          </Example>
          <Example label="打字 · 删除后重打">
            <RotatingWords
              playKey={playKey}
              transition="type"
              duration={1400}
              interval={3200}
              before="> deploy "
              words={['staging', 'production', 'preview-42']}
              className="font-aui-mono text-[22px] text-fg"
            />
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
