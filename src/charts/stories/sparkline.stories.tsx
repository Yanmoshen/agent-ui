import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  DAILY,
  DAY_LABELS,
  Kpi,
  range,
} from '../../showcase/chart-kit';
import { Sparkline, type SparklineProps } from '../spark';

const jitterList = (d: readonly number[]) =>
  d.map((v) => Math.round(v * (0.8 + Math.random() * 0.4) * 10) / 10);

const meta = {
  title: 'Charts/Sparkline',
  component: Sparkline,
  parameters: {
    docs: {
      description: {
        component:
          '迷你趋势线：放在指标卡、表格单元格或一行文字里的小折线，没有坐标轴；默认金箔线加渐隐面积，最后一个点有圆点和光晕，可选标出最高点和最低点。悬停或聚焦后按方向键可看每个值；数据更新时平滑过渡。',
      },
    },
  },
  args: {
    data: DAILY,
    labels: DAY_LABELS,
    name: '日活（万）',
    width: 132,
    height: 40,
    curve: 'smooth',
    strokeWidth: 1.6,
    area: true,
    areaOpacity: 0.28,
    lastDot: true,
    dotRadius: 2.4,
    minMax: true,
    padding: 3,
    drawMs: 900,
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
    curve: { control: 'inline-radio', options: ['smooth', 'straight', 'step'] },
    width: range(40, 400, 2),
    height: range(12, 120, 1),
    strokeWidth: range(0.5, 4, 0.1),
    areaOpacity: range(0, 1, 0.02),
    dotRadius: range(0, 6, 0.2),
    padding: range(0, 12, 0.5),
    drawMs: range(0, 3000, 50),
    updateMs: range(0, 2000, 50),
    color: { control: 'color' },
  },
  render: (args) => (
    <ChartPlayground initial={DAILY} next={jitterList}>
      {(data, playKey) => (
        <div className="flex flex-col items-start gap-[14px]">
          <Kpi label="日活跃用户" value={`${data[data.length - 1]}万`} delta="+4.1%">
            <Sparkline {...args} data={data} playKey={playKey} />
          </Kpi>
          <p className="m-0 text-[13px] text-fg-muted">
            近两周日活 <Sparkline {...args} data={data} playKey={playKey} width={84} height={20} />{' '}
            持续走高。
          </p>
        </div>
      )}
    </ChartPlayground>
  ),
} satisfies Meta<SparklineProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** KPI tiles, colours, a straight line without area, a table column. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <div className="flex flex-col gap-[12px]">
            <Kpi label="本月营收" value="¥91万" delta="+8.3%">
              <Sparkline
                data={[42, 48, 45, 56, 61, 58, 66, 72, 69, 78, 84, 91]}
                width={120}
                height={40}
                name="营收（万元）"
              />
            </Kpi>
            <Kpi label="退货率" value="2.4%" delta="-0.6%">
              <Sparkline
                data={[3.4, 3.1, 3.3, 3.0, 2.8, 2.9, 2.6, 2.4]}
                width={120}
                height={40}
                color="var(--aui-chart-2)"
                minMax
                name="退货率（%）"
              />
            </Kpi>
          </div>
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="text-left text-[12px] text-fg-muted">
                <th className="py-[6px] font-[500]">门店</th>
                <th className="font-[500]">本周</th>
                <th className="font-[500]">趋势</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['杭州旗舰店', '¥12.8万', [8, 9, 11, 10, 12, 13, 12.8]],
                ['上海静安店', '¥10.2万', [12, 11, 10.5, 10, 9.8, 10.1, 10.2]],
                ['成都太古里店', '¥8.6万', [5, 5.4, 6.2, 7, 7.4, 8.1, 8.6]],
              ].map(([n, v, d]) => (
                <tr key={n as string} className="border-t border-hair">
                  <td className="py-[8px]">{n as string}</td>
                  <td className="tabular-nums">{v as string}</td>
                  <td>
                    <Sparkline
                      data={d as number[]}
                      width={96}
                      height={24}
                      curve="straight"
                      area={false}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </ChartExamples>
  ),
};
