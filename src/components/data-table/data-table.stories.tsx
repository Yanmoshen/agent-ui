import type { Meta, StoryObj } from '@storybook/react-vite';
import { Themes } from '../../showcase/story-kit';
import { DataTable } from './data-table';
import type { DataTableColumn } from './data-table-engine';

interface OrderRecord {
  id: string;
  customer: string;
  region: string;
  category: string;
  amount: number;
  items: number;
  status: '已核销' | '待复核' | '运输中';
  date: string;
  remark: string;
}

const REGIONS = ['上海', '北京', '深圳', '杭州', '成都', '广州', '南京', '苏州'];
const CATEGORIES = ['鎏金器皿', '精装文具', '茶器礼盒', '火漆印章', '空间香氛', '企业定制'];
const CUSTOMERS = [
  '林清和',
  '周以安',
  '沈知微',
  '陈默',
  '顾南枝',
  '陆星辰',
  '苏明远',
  '许嘉言',
  '谢晚晴',
  '温景行',
];
const STATUSES: readonly OrderRecord['status'][] = ['已核销', '已核销', '运输中', '待复核'];

const ORDERS_5000: OrderRecord[] = Array.from({ length: 5_000 }, (_, i) => {
  const day = String((i % 28) + 1).padStart(2, '0');
  const month = String((Math.floor(i / 28) % 6) + 1).padStart(2, '0');
  return {
    id: `AU-${String(260001 + i)}`,
    customer: CUSTOMERS[i % CUSTOMERS.length]!,
    region: REGIONS[(i * 3) % REGIONS.length]!,
    category: CATEGORIES[(i * 5) % CATEGORIES.length]!,
    amount: 680 + ((i * 379) % 48_500),
    items: 1 + (i % 24),
    status: STATUSES[i % STATUSES.length]!,
    date: `2026-${month}-${day}`,
    remark: `优先批次 #${(i % 18) + 1} · 含定制烫金礼盒包装与质检溯源卡。`,
  };
});

const CNY_FMT = new Intl.NumberFormat('zh-CN');

const STATUS_BAR: Record<OrderRecord['status'], string> = {
  已核销: 'border-l-2 border-[var(--aui-dd-green)] pl-2 text-[var(--aui-dd-green)] font-medium',
  运输中: 'border-l-2 border-[var(--color-gold-deep)] pl-2 text-ink font-medium',
  待复核: 'border-l-2 border-[var(--aui-dd-wine)] pl-2 text-[var(--aui-dd-wine)] font-medium',
};

const COLUMNS: readonly DataTableColumn<OrderRecord>[] = [
  {
    key: 'id',
    header: '订单编号',
    accessor: 'id',
    sortable: true,
    width: 120,
    mono: true,
    hideable: false,
  },
  { key: 'customer', header: '客户', accessor: 'customer', sortable: true, width: 96 },
  { key: 'region', header: '城市', accessor: 'region', sortable: true, width: 84 },
  { key: 'category', header: '品类', accessor: 'category', sortable: true, width: 112 },
  {
    key: 'items',
    header: '件数',
    accessor: 'items',
    sortable: true,
    align: 'right',
    width: 76,
    mono: true,
  },
  {
    key: 'amount',
    header: '成交额',
    accessor: 'amount',
    sortable: true,
    align: 'right',
    width: 124,
    mono: true,
    render: (v) => `¥ ${CNY_FMT.format(Number(v))}`,
  },
  {
    key: 'status',
    header: '状态',
    accessor: 'status',
    sortable: true,
    width: 96,
    render: (v) => {
      const s = v as OrderRecord['status'];
      return <span className={`text-xs ${STATUS_BAR[s]}`}>{s}</span>;
    },
  },
  { key: 'date', header: '日期', accessor: 'date', sortable: true, width: 112, mono: true },
];

const meta = {
  title: 'Data Display/DataTable',
  component: DataTable,
  args: {
    data: ORDERS_5000,
    columns: COLUMNS,
    variant: 'default',
    dense: false,
    searchable: true,
    columnVisibilityToggle: true,
    selectionMode: 'multiple',
    virtualized: true,
    height: 360,
    loading: false,
  },
  argTypes: {
    data: { table: { disable: true } },
    columns: { table: { disable: true } },
    variant: { control: 'inline-radio', options: ['default', 'striped', 'bordered'] },
    selectionMode: { control: 'inline-radio', options: ['none', 'single', 'multiple'] },
    height: { control: { type: 'number', min: 220, max: 600 } },
  },
} satisfies Meta<typeof DataTable<OrderRecord>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <DataTable<OrderRecord>
          {...args}
          data={ORDERS_5000}
          columns={COLUMNS}
          getRowId={(r) => r.id}
          title="5,000 行企业订单数据表格（虚拟滚动）"
          searchPlaceholder="搜索单号、客户、城市或品类…"
          minWidth={760}
        />
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-6">
          <DataTable<OrderRecord>
            data={ORDERS_5000.slice(0, 120)}
            columns={COLUMNS}
            getRowId={(r) => r.id}
            title="分页 + 列筛选 + 可展开行详情 + 多选"
            variant="striped"
            searchable
            columnFilterable
            columnVisibilityToggle
            selectionMode="multiple"
            defaultPageSize={6}
            pageSizeOptions={[6, 12, 24]}
            minWidth={780}
            renderExpandedRow={(row) => (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>
                  <strong>备注说明：</strong>
                  {row.remark}
                </span>
                <span className="font-aui-mono text-fg-faint">
                  订单号 {row.id} · 下单日期 {row.date}
                </span>
              </div>
            )}
          />

          <DataTable<OrderRecord>
            data={[]}
            columns={COLUMNS.slice(0, 5)}
            title="加载骨架屏态"
            loading
            loadingRows={4}
            paginated={false}
          />
        </div>
      )}
    </Themes>
  ),
};
