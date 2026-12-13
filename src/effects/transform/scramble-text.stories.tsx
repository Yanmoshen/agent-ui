import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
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
import { ScrambleText, type ScrambleTextProps } from './scramble-text';

type Args = ScrambleTextProps & StageArgs & { customGlyphs: string };

const meta = {
  title: 'Effects/Transform/ScrambleText',
  component: ScrambleText,
  parameters: {
    docs: {
      description: {
        component:
          '乱码解码：文字从闪烁的随机字形里一个个“解”出来。未解出的字以较暗的金色闪动，解出的字亮闪一下、轻轻落定。每格一开始就占好最终字的宽度，不会跳动。字形池可选拉丁符号、片假名、汉字部首（中文默认用部首），或自定义。',
      },
    },
  },
  args: {
    ...enterArgs,
    text: '正在解密 DECRYPTING',
    duration: 1400,
    hold: 0.25,
    delay: 0,
    order: 'ltr',
    flickerRate: 22,
    glyphs: 'auto',
    customGlyphs: '01',
    dim: 0.55,
    flash: 560,
    trigger: 'mount',
    onComplete: fn(),
  },
  argTypes: {
    ...stageArgTypes,
    duration: range(200, 5000, 50),
    hold: range(0, 0.9, 0.05),
    delay: range(0, 2000, 50),
    order: { control: 'inline-radio', options: ['ltr', 'rtl', 'center', 'random'] },
    flickerRate: range(4, 60, 1),
    glyphs: {
      control: 'select',
      options: ['auto', 'latin', 'symbols', 'katakana', 'cjk', 'digits', 'binary', 'custom'],
    },
    customGlyphs: {
      control: 'text',
      name: 'glyphs (custom)',
      table: { category: 'Story' },
      if: { arg: 'glyphs', eq: 'custom' },
    },
    dim: range(0, 1, 0.05),
    flash: range(0, 1500, 20),
    trigger: { control: 'inline-radio', options: ['mount', 'inView', 'hover', 'manual'] },
    color,
    noiseColor: color,
    as: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: ({ text, fontSize, fontWeight, glyphs, customGlyphs, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <ScrambleText
          {...args}
          glyphs={glyphs === 'custom' ? customGlyphs : glyphs}
          playKey={playKey}
        >
          {text}
        </ScrambleText>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A hero line decoded on scroll, a Chinese title out of radicals, and hover-to-decode links. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="首屏标题 · 滚到眼前时解码">
            <ScrambleText
              as="h2"
              trigger="inView"
              playKey={playKey}
              duration={1800}
              className="m-0 text-[44px] leading-[1.15] font-[800]"
            >
              AURUM PRIVATE
            </ScrambleText>
          </Example>
          <Example label="中文 · 部首闪烁，从中间向两边解开">
            <ScrambleText
              playKey={playKey}
              order="center"
              duration={1600}
              className="text-[36px] font-[750]"
            >
              年度会员权益已解锁
            </ScrambleText>
          </Example>
          <Example label="导航 · 鼠标移入时解码">
            <nav className="flex gap-[18px] text-[16px] font-[650]">
              {['WORK', 'STUDIO', 'JOURNAL', 'CONTACT'].map((w) => (
                <ScrambleText key={w} trigger="hover" duration={520} hold={0.1} glyphs="symbols">
                  {w}
                </ScrambleText>
              ))}
            </nav>
          </Example>
          <Example label="状态 · 二进制字形，随机顺序">
            <ScrambleText
              playKey={playKey}
              glyphs="binary"
              order="random"
              color="var(--color-fg)"
              className="font-aui-mono text-[16px]"
            >
              SYNC COMPLETE · 2,048 FILES
            </ScrambleText>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
