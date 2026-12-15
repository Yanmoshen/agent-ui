import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  SHOP_FUNNEL,
  baseArgTypes,
  nextFunnel,
  range,
} from '../../showcase/chart-kit';
import { FunnelChart, type FunnelChartProps } from '../funnel-chart';

const meta = {
  title: 'Charts/FunnelChart',
  component: FunnelChart,
  parameters: {
    docs: {
      description: {
        component:
          '漏斗图：每一步向下一步收窄，首步是金箔，步与步之间的括号写转化率，名称下面是占首步的比例。边线可以是曲线或直线，可以横过来。入场时一步接一步往下流；悬停给出较上一步、总转化和流失人数，其余压暗。',
      },
    },
  },
  args: {
    data: SHOP_FUNNEL,
    title: '购买转化漏斗',
    description: '近 30 天 · 人',
    height: 300,
    horizontal: false,
    sides: 'curve',
    stageGap: 4,
    stageRadius: 4,
    minWidth: 14,
    taper: 0.72,
    names: true,
    shares: true,
    valueLabels: true,
    rates: true,
    nameFontSize: 12.5,
    labelFontSize: 13,
    rateFontSize: 11.5,
    foil: true,
    glow: true,
    glowOpacity: 0.35,
    glowBlur: 6,
    riseMs: 520,
    riseDelay: 100,
    stagger: 170,
    dim: true,
    animate: true,
    tooltip: true,
  },
  argTypes: {
    ...baseArgTypes,
    sides: { control: 'inline-radio', options: ['curve', 'straight'] },
    stageGap: range(0, 20, 0.5),
    stageRadius: range(0, 16, 0.5),
    minWidth: range(0, 80, 1),
    taper: range(0.1, 1, 0.02),
    nameFontSize: range(9, 18, 0.5),
    labelFontSize: range(9, 20, 0.5),
    rateFontSize: range(8, 16, 0.5),
    glowOpacity: range(0, 1, 0.05),
    glowBlur: range(0, 16, 0.5),
    riseMs: range(0, 2000, 20),
    riseDelay: range(0, 2000, 10),
    stagger: range(0, 600, 10),
  },
  render: (args) => (
    <ChartPlayground initial={SHOP_FUNNEL} next={nextFunnel}>
      {(rows, playKey) => <FunnelChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<FunnelChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Left to right, and straight sides with own colours. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <FunnelChart title="购买转化 · 横向" description="人" data={SHOP_FUNNEL} horizontal />
          <FunnelChart
            title="招聘流程 · 直边"
            description="人"
            data={[
              { name: '投递简历', value: 860 },
              { name: '通过初筛', value: 320 },
              { name: '一面', value: 180, color: 'var(--aui-chart-4)' },
              { name: '二面', value: 74, color: 'var(--aui-chart-6)' },
              { name: '录用', value: 26, color: 'var(--aui-chart-7)' },
            ]}
            sides="straight"
          />
        </>
      )}
    </ChartExamples>
  ),
};
