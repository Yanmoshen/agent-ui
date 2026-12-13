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
import { HandwriteText, type HandwriteTextProps } from './handwrite-text';

type Args = HandwriteTextProps & StageArgs;

const meta = {
  title: 'Effects/Stroke/HandwriteText',
  component: HandwriteText,
  parameters: {
    docs: {
      description: {
        component:
          '手写描字：一支金笔一笔一笔地写。汉字按真实笔顺（与 InkText 共用随库附带的笔顺数据，按需分块加载，不联网），英文和没有笔顺的字沿字形轮廓一笔描过。笔慢的地方线条更粗、落笔和转折处积一点墨，笔尖一点亮光领着线走；写完可以整字填金。真实文字留在原位（透明、可选中、读屏读一次），笔画是盖在上面的 aria-hidden SVG。',
      },
    },
  },
  args: {
    text: '流金 Gold',
    fontSize: 72,
    fontWeight: 600,
    speed: 4,
    strokeDelay: 60,
    charDelay: 140,
    delay: 0,
    penWidth: 0.05,
    pressure: 0.6,
    fill: true,
    fillDuration: 700,
    penGlow: 0.7,
    trigger: 'mount',
    onComplete: fn(),
  },
  argTypes: {
    ...stageArgTypes,
    speed: range(0.5, 12, 0.25),
    strokeDelay: range(0, 400, 10),
    charDelay: range(0, 800, 10),
    delay: range(0, 2000, 50),
    penWidth: range(0.01, 0.15, 0.005),
    pressure: range(0, 1, 0.05),
    fillDuration: range(0, 2000, 50),
    penGlow: range(0, 1, 0.05),
    color,
    trigger: { control: 'inline-radio', options: ['mount', 'inView', 'hover', 'manual'] },
    as: { control: false },
    getStrokes: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <HandwriteText {...args} playKey={playKey}>
          {text}
        </HandwriteText>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const SCRIPT = '"Segoe Script", "Brush Script MT", "Snell Roundhand", cursive';

/** A signature, a card title written in, and a quick word without the fill. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="签名 · 英文沿轮廓描一遍">
            <div className="flex flex-col items-start gap-[2px]">
              <HandwriteText
                playKey={playKey}
                speed={6}
                charDelay={40}
                penWidth={0.03}
                className="text-[44px] leading-[1.25]"
                style={{ fontFamily: SCRIPT }}
              >
                Aurelia Chen
              </HandwriteText>
              <span className="text-[11px] tracking-[0.2em] text-fg-faint">
                AUTHORISED · 授权签字
              </span>
            </div>
          </Example>
          <Example label="贺卡标题 · 按笔顺书写后填金">
            <HandwriteText
              as="h3"
              playKey={playKey}
              speed={5}
              className="m-0 text-[52px] leading-[1.2] font-[500]"
            >
              新年快乐
            </HandwriteText>
          </Example>
          <Example label="批注字 · 只留笔线、不填金">
            <p className="m-0 text-[14px] text-fg-muted">
              审阅意见：
              <HandwriteText
                playKey={playKey}
                fill={false}
                speed={7}
                penWidth={0.07}
                penGlow={0.4}
                className="align-middle text-[30px]"
              >
                同意
              </HandwriteText>
            </p>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
