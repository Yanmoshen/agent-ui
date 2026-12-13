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
import { AnnotateGroup, HandAnnotate, type HandAnnotateProps } from './hand-annotate';

type Args = HandAnnotateProps & StageArgs;

const meta = {
  title: 'Effects/Stroke/HandAnnotate',
  component: HandAnnotate,
  parameters: {
    docs: {
      description: {
        component:
          '手绘圈注：用金笔在元素周围手绘标注：圈、框、下划线、删除线、括号、叉、箭头。笔会绕两遍、首尾不完全对上，形状由种子决定，每次渲染、缩放、重播都一样。下划线和删除线跟着文字的每一行。内容不动，标注是 aria-hidden 的 SVG；放进 AnnotateGroup 里会一个接一个地画。',
      },
    },
  },
  args: {
    text: '¥ 1,299',
    fontSize: 48,
    fontWeight: 800,
    type: 'circle',
    roughness: 1,
    passes: 2,
    padding: 8,
    strokeWidth: 2.6,
    duration: 900,
    delay: 0,
    seed: 1,
    arrowFrom: 'left',
    pressure: 0.55,
    penGlow: 0.6,
    trigger: 'mount',
    onComplete: fn(),
  },
  argTypes: {
    ...stageArgTypes,
    type: {
      control: 'select',
      options: ['circle', 'box', 'underline', 'strike', 'bracket', 'cross', 'arrow'],
    },
    roughness: range(0, 3, 0.1),
    passes: range(1, 4, 1),
    padding: range(0, 30, 1),
    strokeWidth: range(0.5, 8, 0.1),
    duration: range(200, 4000, 50),
    delay: range(0, 2000, 50),
    seed: range(1, 50, 1),
    arrowFrom: { control: 'inline-radio', options: ['left', 'right', 'top', 'bottom'] },
    pressure: range(0, 1, 0.05),
    penGlow: range(0, 1, 0.05),
    color,
    trigger: { control: 'inline-radio', options: ['mount', 'inView', 'hover', 'manual'] },
    as: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight} className="min-h-[240px]!">
      {(playKey) => (
        <span className="text-fg">
          <HandAnnotate {...args} playKey={playKey}>
            {text}
          </HandAnnotate>
        </span>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A price marked down in sequence, a struck-through line in a note, a bracketed clause. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="降价标注 · AnnotateGroup 依次：划掉原价、圈出现价、箭头指向">
            <AnnotateGroup
              playKey={playKey}
              className="flex items-end gap-[28px] pt-[6px] pb-[18px] pl-[64px]"
            >
              <span className="text-[18px] text-fg-faint">
                原价{' '}
                <HandAnnotate type="strike" strokeWidth={2} duration={420} seed={3} passes={1}>
                  ¥ 1,699
                </HandAnnotate>
              </span>
              <span className="flex items-center gap-[46px]">
                <span className="self-end text-[13px] font-[650] text-fg-muted">限时特惠</span>
                {/* nested: the circle registers first, so the arrow comes after it */}
                <HandAnnotate type="arrow" passes={2} duration={650} seed={7} padding={12}>
                  <HandAnnotate type="circle" duration={900} seed={2} padding={10}>
                    <span className="text-[40px] font-[850] text-fg">¥ 1,299</span>
                  </HandAnnotate>
                </HandAnnotate>
              </span>
            </AnnotateGroup>
          </Example>
          <Example label="笔记 · 删掉一句、框出结论">
            <p className="m-0 max-w-[320px] text-[15px] leading-[1.9] text-fg-muted">
              <HandAnnotate
                playKey={playKey}
                type="strike"
                passes={1}
                strokeWidth={1.8}
                duration={700}
              >
                先做完所有功能再统一测试，
              </HandAnnotate>
              每做完一块就补上测试，
              <HandAnnotate
                playKey={playKey}
                type="box"
                delay={800}
                padding={3}
                strokeWidth={1.8}
                seed={5}
              >
                问题早发现
              </HandAnnotate>
              。
            </p>
          </Example>
          <Example label="括号与叉 · 方案取舍">
            <div className="flex gap-[34px] text-[15px] font-[650] text-fg">
              <HandAnnotate playKey={playKey} type="bracket" padding={8} seed={11}>
                <span className="inline-block px-[2px]">方案 A：分步上线</span>
              </HandAnnotate>
              <HandAnnotate playKey={playKey} type="cross" delay={500} padding={2} seed={6}>
                <span className="text-fg-faint">方案 B：一次切换</span>
              </HandAnnotate>
            </div>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
