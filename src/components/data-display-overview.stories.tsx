import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check, Crown, Flag, Rocket, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Accordion } from './accordion/accordion';
import { Avatar } from './avatar/avatar';
import { AvatarGroup } from './avatar/avatar-group';
import { Button } from './button/button';
import { Collapsible } from './collapsible/collapsible';
import { Countdown } from './countdown/countdown';
import { Descriptions } from './descriptions/descriptions';
import { List, ListItem } from './list/list';
import { Statistic } from './statistic/statistic';
import { Timeline } from './timeline/timeline';
import { VirtualList } from './virtual-list/virtual-list';

const meta = {
  title: 'Data Display/Overview',
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '第五阶段数据展示组件总览（第 6 批 · 基础与列表 10 个：Avatar、AvatarGroup、List、VirtualList、Descriptions、Statistic、Timeline、Accordion、Collapsible、Countdown；第 7 批高级表格、树形、轮播、画廊、看板与水印将在此页继续扩展）。',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const MINI_LOGS = Array.from({ length: 10_000 }, (_, i) => ({
  id: i + 1,
  actor: ['林清和', '周以安', '沈知微', '陈默'][i % 4]!,
  msg: ['更新了主题令牌', '同步了指标快照', '完成了权限复核', '导出了结算明细'][i % 4]!,
  time: `14:${String(59 - (i % 60)).padStart(2, '0')}:${String(59 - ((i * 7) % 60)).padStart(2, '0')}`,
}));

function DataDisplayOverview() {
  const [playKey, setPlayKey] = useState(0);

  return (
    <div className="flex flex-col gap-5 bg-page p-6 text-fg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="m-0 text-xl font-semibold">
            数据展示组件总览{' '}
            <span className="ml-2 text-xs font-normal text-fg-muted">
              Phase 5 · Batch 6（10 / 20）
            </span>
          </h2>
          <p className="m-0 mt-1 text-xs text-fg-muted">
            暖牛皮纸表面、烫金高光与无边框层级，亮色/暗色请使用顶部工具栏切换。
          </p>
        </div>
        <div className="flex items-center gap-3">
          <AvatarGroup
            size="sm"
            max={4}
            items={[
              { name: '林清和', tone: 'gold', ring: 'gold' },
              { name: '周以安', tone: 'sage' },
              { name: '沈知微', tone: 'wine' },
              { name: '陈默', tone: 'ink' },
              { name: '顾南枝', tone: 'kraft' },
              { name: '陆星辰', tone: 'sage' },
            ]}
          />
          <Button size="sm" variant="soft" onClick={() => setPlayKey((k) => k + 1)}>
            重播指标计数
          </Button>
        </div>
      </div>

      {/* KPI row + Countdown */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Statistic
          surface="card"
          title="月度核心营收"
          value={1_284_620.5}
          prefix="¥"
          precision={2}
          accent
          trend="up"
          trendValue="+14.8%"
          trendLabel="较上月"
          trendConvention="gold"
          playKey={playKey}
        />
        <Statistic
          surface="card"
          title="活跃企业团队"
          value={2_846}
          suffix="个"
          trend="up"
          trendValue="+8.3%"
          trendLabel="较上月"
          playKey={playKey}
        />
        <Statistic
          surface="card"
          title="异常告警率"
          value={0.42}
          suffix="%"
          precision={2}
          trend="down"
          trendValue="-0.18%"
          trendLabel="持续下降"
          playKey={playKey}
        />
        <div className="flex flex-col justify-center rounded-control bg-surface p-4 shadow-elev-1">
          <Countdown
            title="旗舰版春季特惠倒计时"
            durationMs={(3 * 86400 + 8 * 3600 + 25 * 60 + 40) * 1000}
            format="DD:HH:MM:SS"
            variant="tiles"
            size="sm"
          />
        </div>
      </div>

      {/* Descriptions + Timeline */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Descriptions
          title="订单详情"
          description="定制礼盒 · 支持一键复制"
          bordered
          columns={{ base: 1, sm: 2 }}
          items={[
            { label: '订单编号', value: 'AU-20260412-884910', copyable: true, mono: true },
            { label: '客户姓名', value: '林清和（金卡会员）' },
            { label: '实付金额', value: '¥ 12,860.00', mono: true },
            { label: '物流单号', value: 'SF1489023746109', copyable: true, mono: true },
            {
              label: '收货地址',
              value: '上海市静安区南京西路 1266 号恒隆广场 1 座 28 层',
              span: 'full',
            },
          ]}
        />
        <div className="rounded-control bg-surface p-4 shadow-elev-1">
          <div className="mb-3 text-[13.5px] font-semibold">产品发布时间线</div>
          <Timeline
            pending="收集第 7 批高级展示组件评审意见…"
            items={[
              { timestamp: '01-18', title: '主题令牌冻结', status: 'completed', icon: <Flag /> },
              {
                timestamp: '02-24',
                title: '动效与图表交付',
                status: 'completed',
                icon: <Sparkles />,
              },
              {
                timestamp: '04-12',
                title: '基础与列表 10 件套发布',
                status: 'active',
                icon: <Rocket />,
              },
            ]}
          />
        </div>
      </div>

      {/* List + VirtualList */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <List bordered divided interactive header="项目核心成员">
          {[
            {
              name: '林清和',
              role: '首席交互设计师',
              tone: 'gold' as const,
              ring: 'gold' as const,
              verified: true,
            },
            { name: '周以安', role: '前端架构师', tone: 'sage' as const },
            { name: '沈知微', role: '视觉设计专家', tone: 'wine' as const },
          ].map((m) => (
            <ListItem
              key={m.name}
              leading={
                <Avatar
                  name={m.name}
                  size="sm"
                  tone={m.tone}
                  ring={m.ring}
                  badge={
                    m.verified ? (
                      <span className="grid size-[14px] place-items-center rounded-full bg-foil text-on-gold">
                        <Crown className="size-[9px]" />
                      </span>
                    ) : undefined
                  }
                />
              }
              title={m.name}
              description={m.role}
              extra={
                <span className="inline-flex items-center gap-1 text-xs text-ink">
                  <Check className="size-3.5" /> 在组
                </span>
              }
            />
          ))}
        </List>

        <div className="flex flex-col gap-2">
          <div className="text-xs font-semibold text-fg-muted">
            VirtualList · 10,000 条实时日志虚拟滚动
          </div>
          <VirtualList
            items={MINI_LOGS}
            height={210}
            itemHeight={42}
            label="总览虚拟日志列表"
            renderItem={(row) => (
              <div className="flex h-full items-center gap-3 px-3.5 text-xs shadow-[inset_0_-1px_0_var(--color-hair)]">
                <span className="w-12 font-aui-mono text-[11px] text-fg-faint nums">#{row.id}</span>
                <span className="font-semibold">{row.actor}</span>
                <span className="min-w-0 flex-1 truncate text-fg-muted">{row.msg}</span>
                <span className="font-aui-mono text-[11px] text-fg-faint nums">{row.time}</span>
              </div>
            )}
          />
        </div>
      </div>

      {/* Accordion + Collapsible */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Accordion
          type="single"
          collapsible
          variant="card"
          defaultValue="a1"
          items={[
            {
              value: 'a1',
              title: '为什么所有视觉尺寸都设计为可配 Prop？',
              content:
                '避免硬编码写死阈值，使不同业务密度、端型和主题都能精细微调而不必覆盖内部样式。',
            },
            {
              value: 'a2',
              title: '离屏自动暂停如何保障长页面帧率？',
              content:
                'Countdown、Statistic 与 Timeline 均接入 useMotionGate，滚动离开视口后立即停掉计时与动画。',
            },
          ]}
        />
        <Collapsible
          surface="card"
          previewLines={2}
          preview="第五阶段数据展示组件分为两批交付：本批（Batch 6）聚焦基础信息呈现、高密度列表、虚拟滚动与时间/折叠交互；下一批（Batch 7）将补齐 Table、DataTable、Tree、Carousel、Image、Lightbox、Kanban、QRCode 与 Watermark，并与本页总览无缝衔接。"
        />
      </div>
    </div>
  );
}

export const Overview: Story = {
  render: () => <DataDisplayOverview />,
};
