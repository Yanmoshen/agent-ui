import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  randomBetween,
  range,
} from '../../showcase/chart-kit';
import { LiquidFillChart, type LiquidFillChartProps } from '../liquid-fill-chart';

const meta = {
  title: 'Charts/LiquidFillChart',
  component: LiquidFillChart,
  parameters: {
    docs: {
      description: {
        component:
          '水球图：用容器里液体的高度表示占比，容器可为圆形或圆角矩形，外圈一道金箔细边。前后两层波浪以不同速度流动，前层为金箔渐变；中间的百分比被液体盖住的部分自动变成浅色。波浪只用变换移动（不触发布局、不占脚本），离开视口、标签页隐藏或减少动态效果时自动暂停。入场时液面从底部升起，数值变化时液面平滑移动。',
      },
    },
  },
  args: {
    value: 0.62,
    max: 1,
    label: '预算使用',
    title: '年度预算执行',
    height: 230,
    shape: 'circle',
    rectRadius: 18,
    rectAspect: 1.5,
    waveAmplitude: 0.035,
    waveLength: 0.9,
    waveDuration: 3.6,
    backWaveDuration: 5.8,
    backWaveOpacity: 0.42,
    backWavePhase: 0.45,
    rimWidth: 2,
    rimGap: 4,
    digits: 0,
    riseMs: 1400,
    updateMs: 900,
    animate: true,
    tooltip: true,
  },
  argTypes: {
    ...baseArgTypes,
    label: { control: 'text' },
    value: range(0, 1, 0.01),
    shape: { control: 'inline-radio', options: ['circle', 'rect'] },
    rectRadius: range(0, 60, 1),
    rectAspect: range(0.6, 3, 0.05),
    waveAmplitude: range(0, 0.12, 0.005),
    waveLength: range(0.2, 2, 0.05),
    waveDuration: range(0.8, 12, 0.1),
    backWaveDuration: range(0.8, 12, 0.1),
    backWaveOpacity: range(0, 1, 0.02),
    backWavePhase: range(0, 1, 0.05),
    rimWidth: range(0, 6, 0.5),
    rimGap: range(0, 14, 0.5),
    digits: range(0, 2, 1),
    fontSize: range(12, 56, 1),
    riseMs: range(0, 4000, 50),
  },
  render: (args) => (
    <ChartPlayground initial={args.value} next={() => randomBetween(0.12, 0.95, 2)}>
      {(value, playKey) => <LiquidFillChart {...args} value={value} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<LiquidFillChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A rounded-rect tank, a nearly full ball with a value of a max, a low level. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <LiquidFillChart
            title="仓库容量占用"
            value={0.71}
            label="华东仓"
            shape="rect"
            rectRadius={20}
          />
          <LiquidFillChart
            title="季度销售目标"
            value={1846}
            max={2000}
            label="1,846 / 2,000 万元"
            digits={1}
          />
          <LiquidFillChart
            title="新品铺货率"
            value={0.23}
            label="目标 60%"
            waveAmplitude={0.05}
            waveDuration={2.8}
          />
        </>
      )}
    </ChartExamples>
  ),
};
