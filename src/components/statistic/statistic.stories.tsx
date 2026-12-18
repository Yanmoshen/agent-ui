import type { Meta, StoryObj } from '@storybook/react-vite';
import { RefreshCw, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { Statistic } from './statistic';

const meta = {
  title: 'Data Display/Statistic',
  component: Statistic,
  args: {
    title: '月度核心营收',
    value: 1_284_620.5,
    prefix: '¥',
    precision: 2,
    trend: 'up',
    trendValue: '+14.8%',
    trendLabel: '较上月',
    trendConvention: 'default',
    animate: true,
    loading: false,
    surface: 'card',
    size: 'md',
    accent: false,
  },
  argTypes: {
    trend: { control: 'select', options: [undefined, 'up', 'down', 'flat'] },
    trendConvention: { control: 'inline-radio', options: ['default', 'cn-finance', 'gold'] },
    surface: { control: 'inline-radio', options: ['none', 'card'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof Statistic>;

export default meta;
type Story = StoryObj<typeof meta>;

function StatisticPlayground(args: React.ComponentProps<typeof Statistic>) {
  const [playKey, setPlayKey] = useState(0);
  const [metric, setMetric] = useState(Number(args.value) || 1_284_620.5);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="soft" data-fx-replay="" onClick={() => setPlayKey((k) => k + 1)}>
          <RefreshCw className="size-3.5" />
          重播计数
        </Button>
        <Button
          size="sm"
          variant="soft"
          data-dd-update=""
          onClick={() => setMetric((v) => Math.round(v * (0.85 + Math.random() * 0.3) * 100) / 100)}
        >
          <Shuffle className="size-3.5" />
          更新数值
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Statistic {...args} value={metric} playKey={playKey} />
        <Statistic
          title="高净值会员复购率"
          value={68.4}
          suffix="%"
          precision={1}
          trend="up"
          trendValue="+3.2%"
          trendLabel="较上季"
          trendConvention="gold"
          surface="card"
          accent
          animate={args.animate}
          loading={args.loading}
          playKey={playKey}
        />
      </div>
    </div>
  );
}

export const Playground: Story = {
  render: (args) => <Themes>{() => <StatisticPlayground {...args} />}</Themes>,
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <Statistic
            surface="card"
            title="年度累计成交额"
            value={48_920_000}
            prefix="¥"
            accent
            trend="up"
            trendValue="+21.6%"
            trendLabel="同比"
            trendConvention="gold"
            footer="已完成年度目标 81.5%"
          />
          <Statistic
            surface="card"
            title="净增企业客户"
            value={342}
            suffix="家"
            trend="up"
            trendValue="+18"
            trendLabel="本周"
          />
          <Statistic
            surface="card"
            title="单笔客单价（红涨绿跌）"
            value={1890.5}
            prefix="¥"
            precision={1}
            trend="up"
            trendValue="+6.4%"
            trendLabel="金融配色"
            trendConvention="cn-finance"
          />
          <Statistic
            surface="card"
            title="平均履约退货率"
            value={1.82}
            suffix="%"
            precision={2}
            trend="down"
            trendValue="-0.45%"
            trendLabel="持续改善"
          />
          <Statistic surface="card" title="加载中指标骨架" value={0} trend="flat" loading />
        </div>
      )}
    </Themes>
  ),
};
