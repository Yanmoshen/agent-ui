import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import {
  EnterExamples,
  EnterThemes,
  Example,
  color,
  enterArgs,
  oneShotArgTypes,
  splitArgType,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { Typewriter, type TypewriterProps } from './typewriter';

type Args = TypewriterProps & StageArgs & { useStrings: boolean; stringsText: string };

const meta = {
  title: 'Effects/Entrance/Typewriter',
  component: Typewriter,
  parameters: {
    docs: {
      description: {
        component:
          '打字机：逐字打出文字，金色光标闪烁。也可轮播多句：打完、停顿、删除、再打下一句。所有句子从一开始就占好位置，打字时不重排版。',
      },
    },
  },
  args: {
    ...enterArgs,
    text: '你好，我是你的写作助手。',
    speed: 70,
    jitter: 0.35,
    startDelay: 0,
    caret: 'bar',
    caretBlink: 1000,
    keepCaret: true,
    useStrings: false,
    stringsText: '帮你写周报\n帮你改简历\n帮你回邮件',
    loop: true,
    pause: 1400,
    deleteSpeed: 35,
    trigger: 'mount',
    split: 'char',
    onComplete: fn(),
  },
  argTypes: {
    ...stageArgTypes,
    ...oneShotArgTypes,
    split: splitArgType,
    speed: range(10, 300, 5),
    jitter: range(0, 1, 0.05),
    startDelay: range(0, 2000, 50),
    caret: { control: 'inline-radio', options: ['bar', 'block', 'underline', 'none'] },
    caretBlink: range(200, 2000, 50),
    caretColor: color,
    useStrings: { control: 'boolean', name: 'strings mode', table: { category: 'Story' } },
    stringsText: {
      control: 'text',
      name: 'strings (one per line)',
      table: { category: 'Story' },
      if: { arg: 'useStrings' },
    },
    strings: { control: false },
    loop: { if: { arg: 'useStrings' } },
    pause: { ...range(0, 4000, 100), if: { arg: 'useStrings' } },
    deleteSpeed: { ...range(5, 200, 5), if: { arg: 'useStrings' } },
  },
  render: ({ text, fontSize, fontWeight, useStrings, stringsText, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <Typewriter
          {...args}
          playKey={playKey}
          strings={useStrings ? stringsText.split('\n').filter(Boolean) : undefined}
        >
          {text}
        </Typewriter>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A heading, a chat reply typed out, and a rotating label. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="标题 · 打完收起光标">
            <Typewriter
              as="h2"
              playKey={playKey}
              keepCaret={false}
              className="m-0 text-[48px] leading-[1.2] font-[800]"
            >
              欢迎回来
            </Typewriter>
          </Example>
          <Example label="聊天回复 · 块状光标">
            <Typewriter
              as="p"
              playKey={playKey}
              caret="block"
              speed={40}
              color="var(--color-fg)"
              className="m-0 max-w-[30em] text-[18px] leading-[1.6]"
            >
              好的，我已经把三份报告合并成一页摘要，重点数据都标成了金色。
            </Typewriter>
          </Example>
          <Example label="轮播标签 · 下划线光标">
            <span className="text-[36px] font-[700] text-fg">
              帮你{' '}
              <Typewriter
                playKey={playKey}
                caret="underline"
                strings={['写周报', '改简历', '算预算', '回邮件']}
              />
            </span>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
