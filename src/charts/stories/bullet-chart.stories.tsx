import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  KPI_ROWS,
  baseArgTypes,
  nextKpis,
  range,
} from '../../showcase/chart-kit';
import { BulletChart, type BulletChartProps } from '../bullet-chart';

const meta = {
  title: 'Charts/BulletChart',
  component: BulletChart,
  parameters: {
    docs: {
      description: {
        component:
          '子弹图：一行一个指标，底色分几档（待改进、合格、优秀），金箔条是实际值，短墨线是目标。每行有自己的量程和单位，右边写数值和达成率（达成后变墨绿）。支持横向和纵向、多行。悬停给出实际、目标、达成率和所处区间。',
      },
    },
  },
  args: {
    data: KPI_ROWS,
    title: '季度 KPI 完成度',
    description: '2026 Q4',
    vertical: false,
    rowHeight: 56,
    height: 290,
    bandSize: 22,
    measureSize: 0.4,
    targetSize: 0.72,
    targetWidth: 3,
    radius: 4,
    ticks: true,
    valueLabels: true,
    nameFontSize: 12.5,
    labelFontSize: 13,
    glow: true,
    glowOpacity: 0.32,
    glowBlur: 3.5,
    riseMs: 780,
    riseDelay: 220,
    stagger: 110,
    overshoot: 1.02,
    dim: true,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    rowHeight: range(30, 100, 1),
    bandSize: range(8, 60, 1),
    measureSize: range(0.1, 1, 0.02),
    targetSize: range(0.2, 1.2, 0.02),
    targetWidth: range(1, 8, 0.5),
    radius: range(0, 16, 0.5),
    nameFontSize: range(9, 18, 0.5),
    labelFontSize: range(9, 20, 0.5),
    glowOpacity: range(0, 1, 0.02),
    glowBlur: range(0, 12, 0.5),
    riseMs: range(0, 3000, 20),
    riseDelay: range(0, 2000, 10),
    stagger: range(0, 500, 5),
    overshoot: range(1, 1.3, 0.01),
  },
  render: (args) => (
    <ChartPlayground initial={KPI_ROWS} next={nextKpis}>
      {(rows, playKey) => <BulletChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<BulletChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Standing bars; compact rows without ticks in another colour. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <BulletChart title="季度 KPI · 纵向" data={KPI_ROWS.slice(0, 4)} vertical />
          <BulletChart
            title="地区目标完成 · 紧凑"
            description="万元"
            data={[
              { name: '华东', value: 3420, target: 3200, ranges: [2000, 3000, 4000] },
              { name: '华南', value: 2410, target: 2600, ranges: [2000, 3000, 4000] },
              { name: '华北', value: 1830, target: 2200, ranges: [2000, 3000, 4000] },
              { name: '西南', value: 1390, target: 1300, ranges: [2000, 3000, 4000] },
            ]}
            ticks={false}
            rowHeight={40}
            bandSize={18}
            color="var(--aui-chart-2)"
          />
        </>
      )}
    </ChartExamples>
  ),
};
