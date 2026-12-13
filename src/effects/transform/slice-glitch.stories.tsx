import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { fn } from 'storybook/test';
import { Button } from '../../components/button/button';
import {
  EnterExamples,
  EnterThemes,
  Example,
  color,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import type { TransformActions } from './shared';
import { SliceGlitch, type SliceGlitchProps } from './slice-glitch';

type Args = SliceGlitchProps & StageArgs;

const meta = {
  title: 'Effects/Transform/SliceGlitch',
  component: SliceGlitch,
  parameters: {
    docs: {
      description: {
        component:
          '文字切片错位：文字被横向切成几片，偶尔一阵短促地左右错开，切口亮起一道细细的金边，然后回弹归位。克制的效果：片数少、时间短、间隔长。错开的只是裁切出来的副本，真实文字在下面，可选中、可读屏。',
      },
    },
  },
  args: {
    text: 'AURUM 金色',
    fontSize: 80,
    fontWeight: 850,
    slices: 5,
    maxOffset: 0.16,
    interval: 2800,
    jitter: 0.35,
    burst: 420,
    edge: 0.035,
    trigger: 'loop',
    onComplete: fn(),
  },
  argTypes: {
    ...stageArgTypes,
    slices: range(2, 12, 1),
    maxOffset: range(0, 0.6, 0.01),
    interval: range(400, 8000, 100),
    jitter: range(0, 0.9, 0.05),
    burst: range(80, 1500, 20),
    edge: range(0, 0.12, 0.005),
    edgeColor: color,
    trigger: { control: 'inline-radio', options: ['loop', 'hover', 'manual'] },
    color,
    as: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <SliceGlitch {...args} playKey={playKey}>
          {text}
        </SliceGlitch>
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function OnSubmit() {
  const ref = React.useRef<TransformActions>(null);
  return (
    <div className="flex items-center gap-[14px]">
      <SliceGlitch
        actionRef={ref}
        trigger="manual"
        slices={3}
        maxOffset={0.1}
        className="text-[26px] font-[750]"
      >
        验证码错误
      </SliceGlitch>
      <Button size="sm" variant="soft" onClick={() => ref.current?.replay()}>
        再试一次
      </Button>
    </div>
  );
}

/** A hero title that glitches on hover, a quiet looping label, and a one-off on an error. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="首屏标题 · 鼠标移入时错位">
            <SliceGlitch
              as="h2"
              trigger="hover"
              playKey={playKey}
              className="m-0 text-[56px] leading-[1.1] font-[850]"
            >
              NOCTURNE
            </SliceGlitch>
          </Example>
          <Example label="标签 · 每隔几秒轻轻一闪">
            <SliceGlitch
              playKey={playKey}
              slices={4}
              interval={3400}
              burst={320}
              className="text-[22px] font-[700] tracking-[0.2em]"
            >
              限量发售 · LIMITED
            </SliceGlitch>
          </Example>
          <Example label="出错提示 · 手动触发">
            <OnSubmit />
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
