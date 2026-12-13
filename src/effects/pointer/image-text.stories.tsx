import type { Meta, StoryObj } from '@storybook/react-vite';
import dunes from '../../showcase/assets/gilded-dunes.jpg';
import {
  Example,
  ExampleThemes,
  FxThemes,
  PointerHint,
  color,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { ImageText, type ImageTextProps } from './image-text';

type Args = ImageTextProps & StageArgs;

const meta = {
  title: 'Effects/Pointer/ImageText',
  component: ImageText,
  parameters: {
    docs: {
      description: {
        component:
          '图片透字：大字里透出一张图（也可以是视频或渐变）。图片随鼠标轻轻视差漂移，移开后缓缓回中；可选一圈金箔描边，鼠标附近的描边会闪过一道亮光。图片和渐变用 background-clip: text 裁到字形上；视频放在一个隔离层里用混合模式抠出字形，离屏暂停。示例图片随仓库打包，无需联网。',
      },
    },
  },
  args: {
    text: '大漠孤烟',
    fontSize: 128,
    fontWeight: 900,
    src: dunes,
    fit: 'cover',
    focusX: 50,
    focusY: 55,
    parallax: 16,
    smoothing: 0.55,
    rim: true,
    rimWidth: 1.5,
    rimGlint: 0.9,
    glintRadius: 120,
  },
  argTypes: {
    ...stageArgTypes,
    fontSize: { ...stageArgTypes.fontSize, control: { type: 'range', min: 32, max: 220, step: 1 } },
    src: { control: 'text' },
    gradient: { control: 'text' },
    media: { control: 'inline-radio', options: ['auto', 'image', 'video', 'gradient'] },
    fit: { control: 'inline-radio', options: ['cover', 'contain', 'fill'] },
    focusX: range(0, 100, 1),
    focusY: range(0, 100, 1),
    parallax: range(-60, 60, 1),
    smoothing: range(0, 1, 0.05),
    rimWidth: range(0, 6, 0.1),
    rimGlint: range(0, 1, 0.05),
    glintRadius: range(20, 400, 5),
    rimColor: color,
    tint: color,
    as: { control: false },
  },
  render: ({ text, fontSize, fontWeight, ...args }) => (
    <div>
      <PointerHint>把鼠标在字上移动：字里的画面跟着轻轻漂移，鼠标附近的金边会亮。</PointerHint>
      <FxThemes fontSize={fontSize} fontWeight={fontWeight} className="min-h-[260px]">
        {() => (
          <ImageText {...args} style={{ lineHeight: 1.05, letterSpacing: 0 }}>
            {text}
          </ImageText>
        )}
      </FxThemes>
    </div>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A poster title with the picture, a gradient wordmark and a tinted section number. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>鼠标移到海报标题上看视差和金边。</PointerHint>
      <ExampleThemes>
        {() => (
          <>
            <Example label="海报标题 · 图片 + 金边">
              <div className="flex flex-col items-start gap-[6px]">
                <span className="text-[11px] tracking-[0.3em] text-fg-faint">
                  2026 · 西北影像展
                </span>
                <ImageText
                  as="h1"
                  src={dunes}
                  focusY={60}
                  parallax={22}
                  className="m-0 text-[96px] leading-none font-[900]"
                >
                  沙海
                </ImageText>
                <span className="text-[13px] text-fg-muted">十二月十三日起 · 美术馆二层</span>
              </div>
            </Example>
            <Example label="英文字标 · 渐变、无金边">
              <ImageText
                gradient="linear-gradient(120deg,#2a1a3a 0%,#7a3f3a 30%,#e08a3c 60%,#ffd27a 100%)"
                rim={false}
                parallax={24}
                className="text-[64px] leading-none font-[900] tracking-[0.04em]"
              >
                DUSK
              </ImageText>
            </Example>
            <Example label="章节编号 · 加暗色调">
              <ImageText
                src={dunes}
                tint="rgba(30,14,0,0.35)"
                focusX={70}
                rimWidth={1}
                className="text-[80px] leading-none font-[900] nums"
              >
                07
              </ImageText>
            </Example>
          </>
        )}
      </ExampleThemes>
    </div>
  ),
};
