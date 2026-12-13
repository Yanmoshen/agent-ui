import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, PointerHint, color, range } from '../../showcase/effects-kit';
import { AmbientStages } from '../../showcase/ambient-kit';
import { btn } from '../../showcase/hover-kit';
import { DotGrid, type DotGridProps } from './dot-grid';

const meta = {
  title: 'Effects/Background/DotGrid',
  component: DotGrid,
  parameters: {
    docs: {
      description: {
        component:
          '点阵网格背景：内容后面一层安静的点阵（也可以是细线或小十字），向边缘柔和淡出。鼠标附近的点变成金色并微微放大，下面衬一圈淡淡的金光；高亮稍稍滞后于鼠标，淡入淡出。网格是一张平铺的 SVG 遮罩；高亮是一块预先画好的“镜片”（放大了点的金色网格），用 transform 跟着鼠标走、里面的网格反向移动，所以点始终对齐，每帧不重绘。',
      },
    },
  },
  args: {
    gap: 22,
    dotSize: 1.6,
    variant: 'dots',
    fade: 0.6,
    highlightRadius: 150,
    swell: 1.9,
    smoothing: 0.25,
  },
  argTypes: {
    gap: range(8, 64, 1),
    dotSize: range(0.5, 6, 0.1),
    variant: { control: 'inline-radio', options: ['dots', 'lines', 'crosses'] },
    fade: range(0, 1, 0.05),
    highlightRadius: range(0, 360, 5),
    swell: range(1, 3, 0.05),
    smoothing: range(0, 1, 0.01),
    color,
    highlightColor: color,
    as: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>把鼠标移到网格上：附近的点变成金色、微微放大，像一盏小灯照过去。</PointerHint>
      <AmbientStages>
        {() => (
          <DotGrid
            {...args}
            className="grid h-[280px] w-full place-items-center rounded-[18px] bg-surface shadow-elev-1"
          >
            <div className="text-center">
              <div className="text-[12px] tracking-[0.3em] text-ink">AGENT · UI</div>
              <div className="mt-[6px] text-[26px] font-[800]">从一个点开始</div>
              <div className="mt-[6px] text-[13px] text-fg-muted">每个想法都值得一张干净的画布</div>
            </div>
          </DotGrid>
        )}
      </AmbientStages>
    </div>
  ),
} satisfies Meta<DotGridProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** An empty state, a blueprint card with lines and a hero with crosses. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <PointerHint>把鼠标移到各个区域上。</PointerHint>
      <AmbientStages className="gap-[22px]">
        {() => (
          <>
            <Example label="空状态 · 点阵">
              <DotGrid
                gap={18}
                fade={0.75}
                className="grid h-[200px] w-full place-items-center rounded-[16px] bg-surface-2"
              >
                <div className="flex flex-col items-center gap-[8px]">
                  <div className="text-[15px] font-[700]">还没有项目</div>
                  <div className="text-[12.5px] text-fg-muted">
                    新建一个项目，开始你的第一张画布
                  </div>
                  <button type="button" className={`${btn.base} ${btn.solid} mt-[4px]`}>
                    新建项目
                  </button>
                </div>
              </DotGrid>
            </Example>
            <Example label="设计稿卡片 · 细线 · 大一点的高亮">
              <DotGrid
                variant="lines"
                gap={26}
                dotSize={1.2}
                fade={0.45}
                highlightRadius={200}
                swell={2.4}
                className="w-full rounded-[16px] bg-surface px-[22px] py-[26px] shadow-elev-1"
              >
                <div className="text-[12px] text-ink">图纸 · 第 3 版</div>
                <div className="mt-[4px] text-[20px] font-[800]">茶舍 · 二层平面</div>
                <div className="mt-[6px] text-[12.5px] text-fg-muted nums">1 : 100 · 2026.10</div>
              </DotGrid>
            </Example>
            <Example label="主视觉 · 小十字 · 不跟鼠标">
              <DotGrid
                variant="crosses"
                gap={32}
                dotSize={1.4}
                highlightRadius={0}
                className="w-full rounded-[16px] bg-surface px-[22px] py-[30px]"
              >
                <div className="text-[22px] font-[800]">精确到每一像素</div>
                <div className="mt-[6px] text-[13px] text-fg-muted">
                  对齐、间距、节奏，都在网格里
                </div>
              </DotGrid>
            </Example>
          </>
        )}
      </AmbientStages>
    </div>
  ),
};
