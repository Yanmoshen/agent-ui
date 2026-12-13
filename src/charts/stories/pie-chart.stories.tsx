import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  CHANNEL_SHARE,
  ChartExamples,
  ChartPlayground,
  PRODUCT_MIX,
  REGION_SHARE,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { PieChart, type PieChartProps } from '../pie-chart';

const meta = {
  title: 'Charts/PieChart',
  component: PieChart,
  parameters: {
    docs: {
      description: {
        component:
          '饼图：按占比分扇区，第一块为金箔渐变并带柔光，其余用沉稳辅色，扇区之间留细缝、带圆角。标签在外侧用引导线引出，自动避让不重叠，可显示百分比、数值或名称；占比低于 `otherThreshold` 的小扇区合并为“其他”（提示框里列出明细）。入场时各扇区从起始角依次扫出；悬停时该扇区微微外移，其余变暗；数据更新和图例开关都按角度平滑过渡。',
      },
    },
  },
  args: {
    data: CHANNEL_SHARE,
    title: '渠道销售占比',
    description: '万元',
    height: 280,
    innerRadius: 0,
    outerRadius: 1,
    startAngle: 0,
    endAngle: 360,
    gap: 2,
    cornerRadius: 3,
    sort: 'none',
    otherThreshold: 0.03,
    otherName: '其他',
    labels: 'outside',
    labelContent: 'name-percent',
    labelFontSize: 11.5,
    labelLine: 14,
    labelReach: 14,
    labelGap: 17,
    labelMinShare: 0,
    percentDigits: 1,
    foil: true,
    glow: true,
    glowBlur: 5,
    glowOpacity: 0.4,
    hoverLift: 6,
    dimOpacity: 0.42,
    rings: true,
    sweepMs: 900,
    sweepDelay: 100,
    stagger: 70,
    updateMs: 600,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    colors: { control: false },
    centerContent: { control: false },
    nameKey: { control: false },
    valueKey: { control: false },
    sort: { control: 'inline-radio', options: ['none', 'desc', 'asc'] },
    labels: { control: 'inline-radio', options: ['outside', 'inside', 'none'] },
    labelContent: {
      control: 'select',
      options: ['percent', 'value', 'name', 'name-percent', 'name-value'],
    },
    innerRadius: range(0, 0.9, 0.01),
    outerRadius: range(0.4, 1, 0.01),
    startAngle: range(-180, 180, 5),
    endAngle: range(0, 360, 5),
    gap: range(0, 10, 0.5),
    cornerRadius: range(0, 16, 0.5),
    otherThreshold: range(0, 0.2, 0.005),
    labelFontSize: range(9, 16, 0.5),
    labelLine: range(4, 40, 1),
    labelReach: range(0, 40, 1),
    labelGap: range(10, 30, 1),
    labelMinShare: range(0, 0.2, 0.005),
    percentDigits: range(0, 3, 1),
    glowBlur: range(0, 12, 0.5),
    glowOpacity: range(0, 1, 0.05),
    hoverLift: range(0, 20, 0.5),
    dimOpacity: range(0, 1, 0.02),
    sweepMs: range(0, 3000, 50),
    sweepDelay: range(0, 2000, 10),
    stagger: range(0, 400, 5),
  },
  render: (args) => (
    <ChartPlayground initial={CHANNEL_SHARE} next={(d) => jitter(d, 0.35)}>
      {(rows, playKey) => <PieChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<PieChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Products by value, regions with labels inside, a half pie. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <PieChart
            title="产品构成"
            description="万元"
            data={PRODUCT_MIX}
            nameKey="品类"
            valueKey="销售额"
            valueName="销售额"
            labelContent="name-value"
            valueFormat={{ abbreviate: 'auto' }}
          />
          <PieChart
            title="地区销售占比"
            data={REGION_SHARE}
            sort="desc"
            labels="inside"
            labelContent="percent"
            percentDigits={0}
            otherThreshold={0.08}
            otherName="其他地区"
          />
          <PieChart
            title="渠道占比 · 半圆"
            description="万元"
            data={CHANNEL_SHARE.slice(0, 5)}
            startAngle={-90}
            endAngle={90}
            labelContent="percent"
            height={220}
          />
        </>
      )}
    </ChartExamples>
  ),
};
