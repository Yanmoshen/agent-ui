import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowDown } from 'lucide-react';
import { EnterExamples, EnterThemes, Example, color, range } from '../../showcase/effects-kit';
import { CircularText } from './circular-text';

const meta = {
  title: 'Effects/Stroke/CircularText',
  component: CircularText,
  parameters: {
    docs: {
      description: {
        component:
          '环形路径文字：文字沿圆（或任意路径）排开，中间可以放图标或字母，可以慢慢转动。金箔渐变不跟着字转，固定在屏幕上：光停在左上方，字转过去时像是接住了光。读屏读一次文字，图形是 aria-hidden 的 SVG；转动在离开视口、标签页隐藏和减少动态效果时暂停。',
      },
    },
  },
  args: {
    text: 'AGENT · UI · GOLD EDITION · 典藏 · ',
    radius: 70,
    startAngle: 0,
    letterSpacing: 0.16,
    fit: true,
    direction: 'cw',
    rotateSpeed: 12,
    fontSize: 15,
    fontWeight: 700,
    rings: true,
  },
  argTypes: {
    radius: range(24, 160, 1),
    startAngle: range(-180, 180, 1),
    letterSpacing: range(-0.1, 1, 0.01),
    direction: { control: 'inline-radio', options: ['cw', 'ccw'] },
    rotateSpeed: range(-90, 90, 1),
    fontSize: range(8, 36, 1),
    fontWeight: range(300, 900, 50),
    color,
    path: { control: 'text' },
    viewBox: { control: 'text' },
    playKey: { control: false },
    children: { control: false },
  },
  render: (args) => (
    <EnterThemes fontSize={16} fontWeight={400}>
      {(playKey) => (
        <CircularText {...args} playKey={playKey}>
          <span className="text-[44px] leading-none font-[850] text-[var(--aui-fx-st-s3)]">A</span>
        </CircularText>
      )}
    </EnterThemes>
  ),
} satisfies Meta<typeof CircularText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A limited-edition badge, a scroll cue, a still seal and text on an arc. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="限量徽章 · 慢转">
            <CircularText
              playKey={playKey}
              text="限量典藏 · LIMITED EDITION · No. 0826 · "
              radius={62}
              fit
              rotateSpeed={8}
              fontSize={13}
            >
              <span className="text-[30px] text-[var(--aui-fx-st-s3)]">★</span>
            </CircularText>
          </Example>
          <Example label="向下滚动提示 · 中间放图标">
            <CircularText
              playKey={playKey}
              text="SCROLL · 向下滚动 · SCROLL · 向下滚动 · "
              radius={40}
              fit
              rotateSpeed={-20}
              fontSize={10}
              rings={false}
            >
              <span className="grid size-[38px] place-items-center rounded-full bg-soft text-fg">
                <ArrowDown className="size-[18px]" />
              </span>
            </CircularText>
          </Example>
          <Example label="静止印章 · 逆时针 · 弧线路径">
            <div className="flex items-center gap-[20px]">
              <CircularText
                text="· 品质保证 · QUALITY ASSURED "
                radius={48}
                fit
                direction="ccw"
                startAngle={180}
                rotateSpeed={0}
                fontSize={11}
              >
                <span className="text-[13px] font-[800] tracking-[0.1em] text-fg">正品</span>
              </CircularText>
              <CircularText
                text="AGENT · UI"
                path="M14 92 A 86 86 0 0 1 186 92"
                viewBox="0 0 200 100"
                rotateSpeed={0}
                fontSize={22}
                letterSpacing={0.34}
              />
            </div>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
