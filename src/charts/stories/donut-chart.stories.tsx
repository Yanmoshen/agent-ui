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
import { formatPercent } from '../core/format';
import { DonutChart, type DonutChartProps } from '../donut-chart';

const data = CHANNEL_SHARE.slice(0, 6);

const meta = {
  title: 'Charts/DonutChart',
  component: DonutChart,
  parameters: {
    docs: {
      description: {
        component:
          '环形图：中心默认显示合计（等宽数字），悬停某一段时换成该段的名称、数值和占比；也可以用 `centerContent` 自定义。内圈有一道金色细线、外圈一道淡线；第一段金箔渐变带柔光，段与段之间留细缝、圆角。`startAngle` / `endAngle` 可做半环。图例隐藏一段时，其余各段平滑地补上空位。',
      },
    },
  },
  args: {
    data,
    title: '渠道销售占比',
    description: '万元',
    height: 260,
    innerRadius: 0.64,
    outerRadius: 1,
    startAngle: 0,
    endAngle: 360,
    gap: 2.5,
    cornerRadius: 4,
    sort: 'none',
    otherThreshold: 0,
    labels: 'none',
    labelContent: 'percent',
    percentDigits: 1,
    center: true,
    centerLabel: '合计',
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
    centerLabel: { control: 'text' },
    sort: { control: 'inline-radio', options: ['none', 'desc', 'asc'] },
    labels: { control: 'inline-radio', options: ['outside', 'inside', 'none'] },
    labelContent: {
      control: 'select',
      options: ['percent', 'value', 'name', 'name-percent', 'name-value'],
    },
    innerRadius: range(0.2, 0.92, 0.01),
    outerRadius: range(0.4, 1, 0.01),
    startAngle: range(-180, 180, 5),
    endAngle: range(0, 360, 5),
    gap: range(0, 10, 0.5),
    cornerRadius: range(0, 16, 0.5),
    otherThreshold: range(0, 0.2, 0.005),
    centerFontSize: range(12, 40, 1),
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
    <ChartPlayground initial={data} next={(d) => jitter(d, 0.35)}>
      {(rows, playKey) => <DonutChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<DonutChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Product mix with a custom centre, regions as a half ring, a thin ring with labels. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <DonutChart
            title="产品构成"
            description="万元"
            data={PRODUCT_MIX}
            nameKey="品类"
            valueKey="销售额"
            valueName="销售额"
            centerContent={(a, total) => (
              <>
                <span className="aui-chart-center-label">{a ? a.name : '全年销售额'}</span>
                <span className="aui-chart-center-value" style={{ fontSize: 24 }}>
                  {((a ? a.value : total) / 1e4).toFixed(2)}
                  <small style={{ fontSize: 12, marginLeft: 2 }}>亿</small>
                </span>
                <span className="aui-chart-center-sub">
                  {a ? `占 ${formatPercent(a.share)}` : '同比 +12.6%'}
                </span>
              </>
            )}
          />
          <DonutChart
            title="地区销售 · 半环"
            description="万元"
            data={REGION_SHARE}
            sort="desc"
            startAngle={-90}
            endAngle={90}
            innerRadius={0.62}
            otherThreshold={0.06}
            otherName="其他地区"
            height={200}
          />
          <DonutChart
            title="渠道占比 · 细环"
            data={CHANNEL_SHARE}
            otherThreshold={0.03}
            innerRadius={0.8}
            gap={3}
            labels="outside"
            labelContent="name-percent"
            centerLabel="总销售额"
            valueFormat={{ abbreviate: 'auto' }}
          />
        </>
      )}
    </ChartExamples>
  ),
};
