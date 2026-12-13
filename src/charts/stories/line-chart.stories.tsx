import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  MONTHLY,
  PROFIT_SERIES,
  baseArgTypes,
  jitter,
  range,
  walk,
} from '../../showcase/chart-kit';
import { LineChart, type LineChartProps } from '../line-chart';

const meta = {
  title: 'Charts/LineChart',
  component: LineChart,
  parameters: {
    docs: {
      description: {
        component:
          '折线图：一条或多条折线（平滑、直线或阶梯），第一条是金箔渐变加柔光，下面一层金色渐隐面积。第一次滚进视野时从左往右画出；悬停（或聚焦后按方向键）出现虚线十字线、金色圆环和牛皮纸提示框。点图例可以隐藏/显示某条线，其余的线平滑缩放到新的范围；数据更新时从旧值缓动到新值。点再多也一样流畅：最近的点用二分查找，整张图只有一个事件监听。',
      },
    },
  },
  args: {
    data: MONTHLY,
    x: '月份',
    series: PROFIT_SERIES,
    title: '月度营收、成本、利润',
    description: '万元',
    curve: 'smooth',
    markers: 'end',
    area: true,
    foil: true,
    glow: true,
    height: 240,
    strokeWidth: 1.8,
    primaryWidth: 2.6,
    markerRadius: 3.2,
    glowWidth: 6,
    glowOpacity: 0.35,
    glowBlur: 3,
    areaOpacity: 0.32,
    drawMs: 1100,
    stagger: 90,
    tickCount: 5,
    grid: true,
    tooltip: true,
    legend: true,
    animate: true,
    updateMs: 600,
    loading: false,
    dataTable: false,
  },
  argTypes: {
    ...baseArgTypes,
    curve: { control: 'inline-radio', options: ['smooth', 'straight', 'step'] },
    markers: { control: 'inline-radio', options: ['none', 'end', 'all'] },
    strokeWidth: range(0.5, 6, 0.1),
    primaryWidth: range(0.5, 6, 0.1),
    markerRadius: range(0, 8, 0.2),
    glowWidth: range(0, 16, 0.5),
    glowOpacity: range(0, 1, 0.05),
    glowBlur: range(0, 10, 0.5),
    areaOpacity: range(0, 1, 0.02),
    drawMs: range(0, 4000, 50),
    stagger: range(0, 600, 10),
    areaDelay: range(0, 3000, 50),
    areaMs: range(0, 3000, 50),
    ringRadius: range(1, 10, 0.2),
    haloRadius: range(0, 20, 0.5),
    ringWidth: range(0.5, 4, 0.1),
  },
  render: (args) => (
    <ChartPlayground
      initial={MONTHLY}
      next={(d) => jitter(d)}
      hint="悬停或聚焦后按 ← → 看提示框；点图例隐藏一条线。"
    >
      {(data, playKey) => <LineChart {...args} data={data} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<LineChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Straight and step lines, every-point markers, a single series without area, a gap in the data. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <LineChart
            title="营收与利润 · 直线 + 每点标记"
            description="万元"
            data={MONTHLY}
            x="月份"
            series={[{ key: '营收' }, { key: '利润' }]}
            curve="straight"
            markers="all"
          />
          <LineChart
            title="会员价格调整 · 阶梯线"
            description="元/月"
            data={['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月'].map((月份, i) => ({
              月份,
              标准版: [19, 19, 19, 25, 25, 25, 29, 29][i],
              专业版: [49, 49, 59, 59, 59, 69, 69, 69][i],
            }))}
            x="月份"
            series={[{ key: '专业版' }, { key: '标准版' }]}
            curve="step"
            area={false}
          />
          <LineChart
            title="客单价（有一个月缺数据）"
            description="元"
            data={MONTHLY.map((r, i) => ({
              月份: r.月份,
              客单价: i === 6 ? null : 168 + Math.round(Math.sin(i / 2) * 24 + i * 3),
            }))}
            x="月份"
            series={[{ key: '客单价' }]}
            valueFormat={{ prefix: '¥' }}
          />
          <LineChart
            title="成本（无金色、无光晕）"
            data={MONTHLY}
            x="月份"
            series={[{ key: '成本', color: 'var(--aui-chart-4)' }]}
            foil={false}
            glow={false}
            area={false}
            markers="none"
          />
        </>
      )}
    </ChartExamples>
  ),
};

const LARGE = walk(5000);

/** 5,000 hourly points: hover stays smooth (bisection, one listener, one filled tooltip). */
export const LargeData: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartPlayground
      initial={LARGE}
      next={(d) =>
        d.map((r) => ({
          时间: r.时间,
          访问量: Math.round(r.访问量 * (0.92 + Math.random() * 0.16) * 10) / 10,
        }))
      }
      columns={1}
      hint="5,000 个点（每小时一个，约 208 天）。"
    >
      {(data, playKey) => (
        <LineChart
          title="网站访问量（每小时）"
          description="次"
          data={data}
          x="时间"
          series={[{ key: '访问量' }]}
          playKey={playKey}
          height={280}
          xFormat={(v) =>
            v instanceof Date
              ? `${v.getMonth() + 1}月${v.getDate()}日 ${String(v.getHours()).padStart(2, '0')}:00`
              : String(v)
          }
        />
      )}
    </ChartPlayground>
  ),
};
