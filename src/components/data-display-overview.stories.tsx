import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check, Crown, Flag, Rocket, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Accordion } from './accordion/accordion';
import { Avatar } from './avatar/avatar';
import { AvatarGroup } from './avatar/avatar-group';
import { Button } from './button/button';
import { Carousel } from './carousel/carousel';
import { Collapsible } from './collapsible/collapsible';
import { Countdown } from './countdown/countdown';
import { DataTable } from './data-table/data-table';
import type { DataTableColumn } from './data-table/data-table-engine';
import { Descriptions } from './descriptions/descriptions';
import {
  HoverCard,
  HoverCardBody,
  HoverCardContent,
  HoverCardTrigger,
} from './hover-card/hover-card';
import { Image } from './image/image';
import { GALLERY_ART } from './image/story-art';
import { Kanban } from './kanban/kanban';
import type { KanbanCardData, KanbanColumnData } from './kanban/kanban-engine';
import { Lightbox } from './lightbox/lightbox';
import { List, ListItem } from './list/list';
import { QRCode } from './qr-code/qr-code';
import { Statistic } from './statistic/statistic';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table/table';
import { Timeline } from './timeline/timeline';
import { Tree } from './tree/tree';
import type { TreeNodeData } from './tree/tree-engine';
import { VirtualList } from './virtual-list/virtual-list';
import { Watermark } from './watermark/watermark';

const meta = {
  title: 'Data Display/Overview',
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '第五阶段数据展示组件全量总览（20 / 20）：Avatar、AvatarGroup、List、VirtualList、Descriptions、Statistic、Timeline、Accordion、Collapsible、Countdown、Table、DataTable、Tree、Carousel、Image、Lightbox、Kanban、HoverCard、QRCode、Watermark。',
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

interface MiniOrder {
  id: string;
  city: string;
  product: string;
  amount: number;
}

const MINI_ORDERS: readonly MiniOrder[] = [
  { id: 'AU-2601', city: '上海', product: '鎏金案头器皿礼盒', amount: 46_440 },
  { id: 'AU-2602', city: '北京', product: '青瓷金缮功夫茶具', amount: 89_600 },
  { id: 'AU-2603', city: '深圳', product: '手制牛皮纸精装手账', amount: 34_560 },
  { id: 'AU-2604', city: '成都', product: '勃艮第火漆礼封套装', amount: 21_600 },
  { id: 'AU-2605', city: '杭州', product: '胡桃木黄铜签字笔', amount: 52_800 },
  { id: 'AU-2606', city: '南京', product: '暖金玻璃香薰扩香器', amount: 19_040 },
];

const MINI_DT_COLS: readonly DataTableColumn<MiniOrder>[] = [
  { key: 'id', header: '单号', accessor: 'id', sortable: true, mono: true, width: 98 },
  { key: 'city', header: '城市', accessor: 'city', sortable: true, width: 72 },
  { key: 'product', header: '商品名称', accessor: 'product', sortable: true },
  {
    key: 'amount',
    header: '成交额',
    accessor: 'amount',
    sortable: true,
    align: 'right',
    mono: true,
    render: (v) => `¥ ${Number(v).toLocaleString('zh-CN')}`,
  },
];

const MINI_TREE: readonly TreeNodeData[] = [
  {
    id: 'hq',
    label: '鎏金科技集团',
    meta: '20 组件',
    children: [
      {
        id: 'b6',
        label: 'Batch 6 · 基础与列表',
        meta: '10 项',
        children: [
          { id: 'b6-1', label: 'Avatar / AvatarGroup / List / VirtualList' },
          { id: 'b6-2', label: 'Descriptions / Statistic / Timeline' },
          { id: 'b6-3', label: 'Accordion / Collapsible / Countdown' },
        ],
      },
      {
        id: 'b7',
        label: 'Batch 7 · 表格与高阶展示',
        meta: '10 项',
        children: [
          { id: 'b7-1', label: 'Table / DataTable / Tree' },
          { id: 'b7-2', label: 'Carousel / Image / Lightbox' },
          { id: 'b7-3', label: 'Kanban / HoverCard / QRCode / Watermark' },
        ],
      },
    ],
  },
];

const MINI_KANBAN_COLS: readonly KanbanColumnData[] = [
  { id: 'todo', title: '待推进', wipLimit: 4, accent: 'ink' },
  { id: 'doing', title: '打磨中', wipLimit: 3, accent: 'gold' },
  { id: 'done', title: '已验收', accent: 'sage' },
];

const MINI_KANBAN_CARDS: readonly KanbanCardData[] = [
  {
    id: 'ov-1',
    columnId: 'todo',
    title: '归档第五阶段 53 组件清单',
    accent: 'ink',
    tags: ['文档'],
    assignee: { name: '谢晚晴' },
  },
  {
    id: 'ov-2',
    columnId: 'doing',
    title: 'DataTable 5,000 行 4× CPU 验证',
    accent: 'gold',
    tags: ['性能'],
    assignee: { name: '周以安' },
  },
  {
    id: 'ov-3',
    columnId: 'done',
    title: '纯 TS UTF-8 烫金 QRCode 编码器',
    accent: 'sage',
    tags: ['零依赖'],
    assignee: { name: '陈默' },
  },
];

const LIGHTBOX_GALLERY = GALLERY_ART.map((a) => ({
  src: a.src,
  alt: a.title,
  title: a.title,
  caption: a.caption,
}));

function DataDisplayOverview() {
  const [playKey, setPlayKey] = useState(0);
  const [lbOpen, setLbOpen] = useState(false);
  const [lbIndex, setLbIndex] = useState(0);
  const [kanbanCards, setKanbanCards] = useState<KanbanCardData[]>(() => [...MINI_KANBAN_CARDS]);

  return (
    <div className="flex flex-col gap-5 bg-page p-6 text-fg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="m-0 text-xl font-semibold">
            数据展示组件全量总览{' '}
            <span className="ml-2 text-xs font-normal text-fg-muted">
              Phase 5 收官（20 / 20 数据展示 · 53 / 53 第五阶段全部交付）
            </span>
          </h2>
          <p className="m-0 mt-1 text-xs text-fg-muted">
            暖牛皮纸表面、烫金高光与无边框层级；悬停{' '}
            <HoverCard openDelay={200} closeDelay={200}>
              <HoverCardTrigger href="#" onClick={(e) => e.preventDefault()}>
                @林清和
              </HoverCardTrigger>
              <HoverCardContent width={264}>
                <HoverCardBody className="pt-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar name="林清和" size="sm" tone="gold" ring="gold" />
                    <div>
                      <div className="text-xs font-semibold text-fg">林清和</div>
                      <div className="text-[11px] text-fg-faint">首席交互设计师</div>
                    </div>
                  </div>
                  <p className="mt-2 mb-0 text-xs text-fg-muted">
                    HoverCard 支持悬停/键盘聚焦打开、指针移入保持与视口防溢出定位。
                  </p>
                </HoverCardBody>
              </HoverCardContent>
            </HoverCard>{' '}
            可预览悬停名片，亮色/暗色请使用顶部工具栏切换。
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

      {/* Table + DataTable */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="text-xs font-semibold text-fg-muted">Table · 销售明细基础表</div>
          <Table variant="striped" dense>
            <TableHeader>
              <TableRow interactive={false}>
                <TableHead>单据编号</TableHead>
                <TableHead>城市</TableHead>
                <TableHead>商品名称</TableHead>
                <TableHead align="right">成交额</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MINI_ORDERS.slice(0, 4).map((r) => (
                <TableRow key={r.id}>
                  <TableCell mono>{r.id}</TableCell>
                  <TableCell>{r.city}</TableCell>
                  <TableCell>{r.product}</TableCell>
                  <TableCell align="right" mono>
                    ¥ {r.amount.toLocaleString('zh-CN')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <DataTable<MiniOrder>
          data={MINI_ORDERS}
          columns={MINI_DT_COLS}
          getRowId={(r) => r.id}
          title="DataTable · 排序 / 搜索 / 多选 / 分页"
          dense
          searchable
          selectionMode="multiple"
          defaultPageSize={4}
          pageSizeOptions={[4, 6]}
        />
      </div>

      {/* Tree + Carousel + Image/Lightbox */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Tree
          nodes={MINI_TREE}
          defaultExpandAll
          checkable
          cascadeCheck
          defaultCheckedIds={['b7-1', 'b7-2', 'b7-3']}
          searchable
          searchPlaceholder="检索 20 个展示组件…"
        />

        <div className="flex flex-col gap-2">
          <div className="text-xs font-semibold text-fg-muted">Carousel · 精选画廊轮播</div>
          <Carousel
            autoplay={false}
            aspectRatio="16 / 10"
            items={GALLERY_ART.map((art) => (
              <div key={art.id} className="relative h-full w-full">
                <img
                  src={art.src}
                  alt={art.title}
                  draggable={false}
                  className="block h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-4 pt-6 pb-9 text-[#fff8e7]">
                  <div className="text-xs font-semibold">{art.title}</div>
                </div>
              </div>
            ))}
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-semibold text-fg-muted">
            <span>Image + Lightbox · 点击预览全屏灯箱</span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setLbIndex(0);
                setLbOpen(true);
              }}
            >
              打开灯箱
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {GALLERY_ART.slice(0, 2).map((art, idx) => (
              <Image
                key={art.id}
                src={art.src}
                alt={art.title}
                aspectRatio="4 / 3"
                hoverZoom
                caption={art.title}
                preview={{ gallery: LIGHTBOX_GALLERY, index: idx }}
              />
            ))}
          </div>
          <Lightbox
            open={lbOpen}
            onOpenChange={setLbOpen}
            items={LIGHTBOX_GALLERY}
            index={lbIndex}
            onIndexChange={setLbIndex}
          />
        </div>
      </div>

      {/* Kanban */}
      <div className="flex flex-col gap-2">
        <div className="text-xs font-semibold text-fg-muted">
          Kanban · 研发任务看板（支持拖拽与 Alt+方向键移动）
        </div>
        <Kanban
          columns={MINI_KANBAN_COLS}
          cards={kanbanCards}
          columnWidth={268}
          onMoveCard={(next) => setKanbanCards(next)}
        />
      </div>

      {/* QRCode + Watermark */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[auto_1fr]">
        <QRCode
          value="https://agent-ui.dev/phase-5-complete?tag=烫金收官"
          size={156}
          dotStyle="rounded"
          goldFoil
          logo={
            <span className="grid size-full place-items-center rounded-[5px] bg-foil text-xs font-bold text-on-gold">
              A
            </span>
          }
          caption="QRCode · 烫金 UTF-8 二维码"
        />

        <Watermark
          content={['agent-ui Phase 5', '林清和 · 内部审阅']}
          opacity={0.15}
          className="rounded-control bg-surface p-5 shadow-elev-1"
        >
          <div className="text-sm font-semibold text-fg">Watermark · 防篡改机密文档水印</div>
          <p className="mt-2 mb-3 text-xs leading-relaxed text-fg-muted">
            单次离屏 Canvas 绘制平铺，亮/暗色主题自动切换，支持 MutationObserver
            防篡改保护且静息与离屏保持 0 rAF。
          </p>
          <Descriptions
            bordered
            size="sm"
            columns={{ base: 1, sm: 2 }}
            items={[
              { label: '订单编号', value: 'AU-20260412-884910', copyable: true, mono: true },
              { label: '客户姓名', value: '林清和（金卡会员）' },
              { label: '实付金额', value: '¥ 12,860.00', mono: true },
              { label: '交付阶段', value: 'Phase 5 · 53 / 53 完成' },
            ]}
          />
        </Watermark>
      </div>

      {/* List + VirtualList + Timeline */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <List bordered divided interactive header="List · 项目核心成员">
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
            height={196}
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

        <div className="rounded-control bg-surface p-4 shadow-elev-1">
          <div className="mb-3 text-[13.5px] font-semibold">Timeline · 第五阶段交付里程碑</div>
          <Timeline
            items={[
              {
                timestamp: 'Batch 1–5',
                title: '33 个数据可视化图表交付',
                status: 'completed',
                icon: <Flag />,
              },
              {
                timestamp: 'Batch 6',
                title: '基础与列表 10 件套发布',
                status: 'completed',
                icon: <Sparkles />,
              },
              {
                timestamp: 'Batch 7',
                title: '表格/树/画廊/看板/水印收官',
                status: 'active',
                icon: <Rocket />,
              },
            ]}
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
              title: '离屏自动暂停与零长任务如何保障流畅体验？',
              content:
                'Carousel、Countdown、Statistic、Image 均接入 useMotionGate；DataTable 与 Tree 支持虚拟窗口渲染，Watermark 使用单次离屏画布加 MutationObserver。',
            },
          ]}
        />
        <Collapsible
          surface="card"
          previewLines={2}
          preview="第五阶段（33 个数据可视化图表 + 20 个数据展示组件，共 53 个组件）已全部交付完成：所有组件均支持亮色/暗色主题、暖牛皮纸质感与烫金高光语言、无边框按钮层级以及 4× CPU 节流零长任务性能门禁。"
        />
      </div>
    </div>
  );
}

export const Overview: Story = {
  render: () => <DataDisplayOverview />,
};
