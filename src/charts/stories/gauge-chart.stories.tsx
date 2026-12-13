import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  GAUGE_BANDS,
  baseArgTypes,
  randomBetween,
  range,
} from '../../showcase/chart-kit';
import { GaugeChart, type GaugeChartProps } from '../gauge-chart';

const meta = {
  title: 'Charts/GaugeChart',
  component: GaugeChart,
  parameters: {
    docs: {
      description: {
        component:
          '仪表盘：弧形轨道上的金箔进度弧（带柔光），轨道外一圈细色带按阈值分段着色，刻度和数字在内侧。可带指针（细长指针加金色轴心）或不带指针（数值居中）。`progressColor="threshold"` 时进度弧取当前所在区间的颜色。入场时进度弧从起点扫到当前值，指针同步转过去；数值变化时弧、指针和数字一起平滑过渡。',
      },
    },
  },
  args: {
    value: 78.4,
    min: 0,
    max: 100,
    label: '年度目标完成率',
    title: '销售目标完成率',
    description: '%',
    height: 230,
    startAngle: -120,
    endAngle: 120,
    thickness: 12,
    thresholds: GAUGE_BANDS,
    thresholdWidth: 4,
    thresholdGap: 5,
    progressColor: 'foil',
    splitNumber: 5,
    minorTicks: 4,
    tickLength: 7,
    minorTickLength: 4,
    tickInset: 6,
    tickLabels: true,
    tickFontSize: 10,
    needle: true,
    needleLength: 0.7,
    needleWidth: 5,
    hubRadius: 6,
    glow: true,
    glowBlur: 4,
    sweepMs: 1100,
    sweepDelay: 150,
    updateMs: 900,
    animate: true,
    tooltip: true,
  },
  argTypes: {
    ...baseArgTypes,
    thresholds: { control: false },
    label: { control: 'text' },
    value: range(0, 100, 0.1),
    progressColor: { control: 'inline-radio', options: ['foil', 'threshold'] },
    startAngle: range(-180, 0, 5),
    endAngle: range(0, 180, 5),
    thickness: range(2, 40, 1),
    cornerRadius: range(0, 20, 0.5),
    thresholdWidth: range(0, 12, 0.5),
    thresholdGap: range(0, 16, 0.5),
    splitNumber: range(1, 10, 1),
    minorTicks: range(0, 9, 1),
    tickLength: range(0, 16, 0.5),
    minorTickLength: range(0, 12, 0.5),
    tickInset: range(0, 20, 0.5),
    tickFontSize: range(8, 14, 0.5),
    needleLength: range(0.3, 1, 0.01),
    needleWidth: range(1, 12, 0.5),
    hubRadius: range(2, 14, 0.5),
    valueFontSize: range(12, 48, 1),
    glowBlur: range(0, 10, 0.5),
    sweepMs: range(0, 3000, 50),
    sweepDelay: range(0, 2000, 10),
  },
  render: (args) => (
    <ChartPlayground initial={args.value} next={() => randomBetween(30, 100)}>
      {(value, playKey) => <GaugeChart {...args} value={value} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<GaugeChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** No needle with threshold colour, a half gauge, a satisfaction score out of 5. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <GaugeChart
            title="回款完成率"
            value={56.2}
            label="较上月 +4.1%"
            needle={false}
            thresholds={GAUGE_BANDS}
            progressColor="threshold"
            valueFormat={{ suffix: '%', digits: 1 }}
            thickness={14}
          />
          <GaugeChart
            title="库存周转天数"
            description="天"
            value={38}
            min={0}
            max={90}
            label="目标 ≤ 45 天"
            startAngle={-90}
            endAngle={90}
            splitNumber={6}
            minorTicks={2}
            thresholds={[
              { value: 45, color: 'var(--aui-chart-2)', label: '健康' },
              { value: 65, color: 'var(--aui-chart-5)', label: '偏高' },
              { value: 90, color: 'var(--aui-chart-3)', label: '积压' },
            ]}
          />
          <GaugeChart
            title="客户满意度"
            value={4.62}
            min={0}
            max={5}
            label="满分 5 分"
            splitNumber={5}
            minorTicks={1}
            valueFormat={{ digits: 2 }}
            needleWidth={4}
          />
        </>
      )}
    </ChartExamples>
  ),
};
