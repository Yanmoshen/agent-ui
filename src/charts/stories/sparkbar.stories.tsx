import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  DAILY,
  DAY_LABELS,
  Kpi,
  range,
} from '../../showcase/chart-kit';
import { SparkBar, type SparkBarProps } from '../spark';

const jitterList = (d: readonly number[]) =>
  d.map((v) => Math.round(v * (0.75 + Math.random() * 0.5) * 10) / 10);

const meta = {
  title: 'Charts/SparkBar',
  component: SparkBar,
  parameters: {
    docs: {
      description: {
        component:
          '迷你柱状：一排小柱子，默认最后一根是满色金色、其余淡一些（也可以突出最高的一根）；负数朝下画并换成酒红。入场时依次升起，悬停压暗其余柱子并显示数值。',
      },
    },
  },
  args: {
    data: DAILY,
    labels: DAY_LABELS,
    name: '日活（万）',
    width: 132,
    height: 40,
    gap: 2,
    radius: 1.5,
    highlight: 'last',
    mutedOpacity: 0.42,
    riseMs: 600,
    stagger: 28,
    overshoot: 1.04,
    animate: true,
    tooltip: true,
  },
  argTypes: {
    data: { control: false },
    labels: { control: false },
    valueFormat: { control: false },
    playKey: { control: false },
    style: { control: false },
    className: { control: false },
    highlight: { control: 'inline-radio', options: ['last', 'max', 'none'] },
    width: range(40, 400, 2),
    height: range(12, 120, 1),
    gap: range(0, 8, 0.5),
    radius: range(0, 6, 0.5),
    mutedOpacity: range(0, 1, 0.02),
    riseMs: range(0, 3000, 50),
    stagger: range(0, 200, 2),
    overshoot: range(1, 1.3, 0.01),
    updateMs: range(0, 2000, 50),
    color: { control: 'color' },
    negativeColor: { control: 'color' },
  },
  render: (args) => (
    <ChartPlayground initial={DAILY} next={jitterList}>
      {(data, playKey) => (
        <Kpi label="日活跃用户" value={`${data[data.length - 1]}万`} delta="+4.1%">
          <SparkBar {...args} data={data} playKey={playKey} />
        </Kpi>
      )}
    </ChartPlayground>
  ),
} satisfies Meta<SparkBarProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Weekly orders, the highest day highlighted, a profit row with losses. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <Kpi label="本周订单" value="1,480" delta="+12.6%">
            <SparkBar
              data={[820, 760, 910, 880, 1240, 1610, 1480]}
              labels={['周一', '周二', '周三', '周四', '周五', '周六', '周日']}
              name="订单"
              highlight="max"
              width={110}
              height={40}
              gap={4}
            />
          </Kpi>
          <Kpi label="月度净利润" value="29万" delta="+20.8%">
            <SparkBar
              data={[-6, -2, 4, 9, 12, -3, 15, 18, 11, 20, 24, 29]}
              labels={Array.from({ length: 12 }, (_, i) => `${i + 1}月`)}
              name="净利润（万元）"
              width={132}
              height={40}
              color="var(--aui-chart-2)"
            />
          </Kpi>
        </>
      )}
    </ChartExamples>
  ),
};
