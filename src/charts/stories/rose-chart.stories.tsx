import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  CITY_SALES,
  ChartExamples,
  ChartPlayground,
  PRODUCT_MIX,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { RoseChart, type RoseChartProps } from '../rose-chart';

const meta = {
  title: 'Charts/RoseChart',
  component: RoseChart,
  parameters: {
    docs: {
      description: {
        component:
          '玫瑰图（南丁格尔图）：每一项占相同的角度，半径表示数值。`roseMode` 为 area（默认）时按面积缩放，花瓣大小与数值成正比，读数更真实；为 radius 时按半径缩放，差异更醒目。背后几道虚线圆作参照，标签在外侧用引导线引出并自动避让。',
      },
    },
  },
  args: {
    data: CITY_SALES,
    nameKey: '城市',
    valueKey: '营收',
    valueName: '营收',
    title: '城市门店营收',
    description: '万元',
    height: 300,
    roseMode: 'area',
    roseRings: 3,
    innerRadius: 0.14,
    outerRadius: 1,
    startAngle: 0,
    endAngle: 360,
    gap: 2,
    cornerRadius: 3,
    sort: 'none',
    otherThreshold: 0,
    labels: 'outside',
    labelContent: 'name-value',
    labelFontSize: 11.5,
    labelLine: 14,
    labelReach: 14,
    labelGap: 17,
    foil: true,
    glow: true,
    glowBlur: 5,
    glowOpacity: 0.4,
    hoverLift: 6,
    dimOpacity: 0.42,
    rings: true,
    sweepMs: 900,
    sweepDelay: 100,
    stagger: 60,
    updateMs: 600,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    colors: { control: false },
    nameKey: { control: false },
    valueKey: { control: false },
    roseMode: { control: 'inline-radio', options: ['area', 'radius'] },
    sort: { control: 'inline-radio', options: ['none', 'desc', 'asc'] },
    labels: { control: 'inline-radio', options: ['outside', 'inside', 'none'] },
    labelContent: {
      control: 'select',
      options: ['percent', 'value', 'name', 'name-percent', 'name-value'],
    },
    roseRings: range(0, 8, 1),
    innerRadius: range(0, 0.6, 0.01),
    outerRadius: range(0.4, 1, 0.01),
    startAngle: range(-180, 180, 5),
    endAngle: range(0, 360, 5),
    gap: range(0, 10, 0.5),
    cornerRadius: range(0, 16, 0.5),
    labelFontSize: range(9, 16, 0.5),
    labelLine: range(4, 40, 1),
    labelReach: range(0, 40, 1),
    labelGap: range(10, 30, 1),
    glowBlur: range(0, 12, 0.5),
    glowOpacity: range(0, 1, 0.05),
    hoverLift: range(0, 20, 0.5),
    dimOpacity: range(0, 1, 0.02),
    sweepMs: range(0, 3000, 50),
    sweepDelay: range(0, 2000, 10),
    stagger: range(0, 400, 5),
  },
  render: (args) => (
    <ChartPlayground initial={CITY_SALES} next={(d) => jitter(d, 0.35)}>
      {(rows, playKey) => <RoseChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<RoseChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Radius mode, a half rose, product mix without labels. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <RoseChart
            title="城市门店营收 · 按半径"
            description="万元"
            data={CITY_SALES.slice(0, 8)}
            nameKey="城市"
            valueKey="营收"
            roseMode="radius"
            labelContent="name"
          />
          <RoseChart
            title="城市门店营收 · 半圆"
            description="万元"
            data={CITY_SALES.slice(0, 7)}
            nameKey="城市"
            valueKey="营收"
            startAngle={-90}
            endAngle={90}
            labels="none"
            height={200}
          />
          <RoseChart
            title="产品构成"
            description="万元"
            data={PRODUCT_MIX}
            nameKey="品类"
            valueKey="销售额"
            labels="inside"
            labelContent="name"
            innerRadius={0.2}
          />
        </>
      )}
    </ChartExamples>
  ),
};
