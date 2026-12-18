import type { Meta, StoryObj } from '@storybook/react-vite';
import { Themes } from '../../showcase/story-kit';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from './table';

interface SalesRow {
  orderNo: string;
  region: string;
  product: string;
  channel: string;
  qty: number;
  amount: number;
  status: '已结算' | '待回款' | '履约中';
}

const SALES_DATA: readonly SalesRow[] = [
  {
    orderNo: 'SO-2026-041201',
    region: '华东 · 上海',
    product: '鎏金案头器皿礼盒（典藏版）',
    channel: '旗舰门店',
    qty: 18,
    amount: 46_440,
    status: '已结算',
  },
  {
    orderNo: 'SO-2026-041202',
    region: '华北 · 北京',
    product: '青瓷金缮功夫茶具套装',
    channel: '企业大客户',
    qty: 32,
    amount: 89_600,
    status: '已结算',
  },
  {
    orderNo: 'SO-2026-041203',
    region: '华南 · 深圳',
    product: '手制牛皮纸精装手账（烫金定制）',
    channel: '私域尊享',
    qty: 120,
    amount: 34_560,
    status: '履约中',
  },
  {
    orderNo: 'SO-2026-041204',
    region: '西南 · 成都',
    product: '勃艮第火漆礼封套装',
    channel: '旗舰门店',
    qty: 45,
    amount: 21_600,
    status: '已结算',
  },
  {
    orderNo: 'SO-2026-041205',
    region: '华东 · 杭州',
    product: '胡桃木黄铜签字笔礼盒',
    channel: '企业大客户',
    qty: 60,
    amount: 52_800,
    status: '待回款',
  },
  {
    orderNo: 'SO-2026-041206',
    region: '华南 · 广州',
    product: '暖金玻璃香薰扩香器',
    channel: '线上自营',
    qty: 28,
    amount: 19_040,
    status: '已结算',
  },
];

const STATUS_STYLE: Record<SalesRow['status'], string> = {
  已结算: 'border-l-2 border-[var(--aui-dd-green)] pl-2 text-[var(--aui-dd-green)] font-medium',
  履约中: 'border-l-2 border-[var(--color-gold-deep)] pl-2 text-ink font-medium',
  待回款: 'border-l-2 border-[var(--aui-dd-wine)] pl-2 text-[var(--aui-dd-wine)] font-medium',
};

const totalQty = SALES_DATA.reduce((s, r) => s + r.qty, 0);
const totalAmount = SALES_DATA.reduce((s, r) => s + r.amount, 0);

const meta = {
  title: 'Data Display/Table',
  component: Table,
  args: {
    variant: 'default',
    dense: false,
    stickyHeader: false,
    framed: true,
    radius: 8,
    scrollbar: 'hover',
    empty: false,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'striped', 'bordered'] },
    scrollbar: { control: 'inline-radio', options: ['hover', 'scroll', 'always'] },
    radius: { control: { type: 'number', min: 0, max: 18 } },
  },
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <Table
          {...args}
          minWidth={680}
          maxHeight={args.stickyHeader ? 240 : undefined}
          label="销售明细表"
        >
          <TableCaption>2026 年第二季度重点渠道销售明细（单位：人民币）</TableCaption>
          <TableHeader>
            <TableRow interactive={false}>
              <TableHead width={150}>单据编号</TableHead>
              <TableHead width={110}>销售大区</TableHead>
              <TableHead>商品名称</TableHead>
              <TableHead width={100}>成交渠道</TableHead>
              <TableHead width={80} align="right">
                数量
              </TableHead>
              <TableHead width={120} align="right">
                成交额
              </TableHead>
              <TableHead width={96}>结算状态</TableHead>
            </TableRow>
          </TableHeader>
          {!args.empty ? (
            <>
              <TableBody>
                {SALES_DATA.map((row) => (
                  <TableRow key={row.orderNo}>
                    <TableCell mono>{row.orderNo}</TableCell>
                    <TableCell>{row.region}</TableCell>
                    <TableCell truncate>{row.product}</TableCell>
                    <TableCell>{row.channel}</TableCell>
                    <TableCell align="right" mono>
                      {row.qty}
                    </TableCell>
                    <TableCell align="right" mono>
                      ¥ {row.amount.toLocaleString('zh-CN')}
                    </TableCell>
                    <TableCell>
                      <span className={`text-xs ${STATUS_STYLE[row.status]}`}>{row.status}</span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow interactive={false}>
                  <TableCell colSpan={4}>合计（{SALES_DATA.length} 笔订单）</TableCell>
                  <TableCell align="right" mono>
                    {totalQty}
                  </TableCell>
                  <TableCell align="right" mono>
                    ¥ {totalAmount.toLocaleString('zh-CN')}
                  </TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            </>
          ) : null}
        </Table>
      )}
    </Themes>
  ),
};

export const Examples: Story = {
  render: () => (
    <Themes>
      {() => (
        <div className="flex flex-col gap-5">
          <div>
            <div className="mb-2 text-xs font-semibold text-fg-muted">
              斑马纹 + 紧凑密度 + 吸顶表头（横向/纵向滚动）
            </div>
            <Table variant="striped" dense stickyHeader maxHeight={210} minWidth={720}>
              <TableHeader>
                <TableRow interactive={false}>
                  <TableHead>单据编号</TableHead>
                  <TableHead>大区</TableHead>
                  <TableHead>商品名称</TableHead>
                  <TableHead align="right">数量</TableHead>
                  <TableHead align="right">金额</TableHead>
                  <TableHead>状态</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...SALES_DATA, ...SALES_DATA].map((row, idx) => (
                  <TableRow key={`${row.orderNo}-${idx}`} selected={idx === 1}>
                    <TableCell mono>{row.orderNo}</TableCell>
                    <TableCell>{row.region}</TableCell>
                    <TableCell>{row.product}</TableCell>
                    <TableCell align="right" mono>
                      {row.qty}
                    </TableCell>
                    <TableCell align="right" mono>
                      ¥ {row.amount.toLocaleString('zh-CN')}
                    </TableCell>
                    <TableCell>
                      <span className={`text-xs ${STATUS_STYLE[row.status]}`}>{row.status}</span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-semibold text-fg-muted">
                网格边框变体（bordered）
              </div>
              <Table variant="bordered" dense>
                <TableHeader>
                  <TableRow interactive={false}>
                    <TableHead>单据编号</TableHead>
                    <TableHead>渠道</TableHead>
                    <TableHead align="right">金额</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {SALES_DATA.slice(0, 4).map((row) => (
                    <TableRow key={row.orderNo}>
                      <TableCell mono>{row.orderNo}</TableCell>
                      <TableCell>{row.channel}</TableCell>
                      <TableCell align="right" mono>
                        ¥ {row.amount.toLocaleString('zh-CN')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div>
              <div className="mb-2 text-xs font-semibold text-fg-muted">空状态展示</div>
              <Table empty>
                <TableHeader>
                  <TableRow interactive={false}>
                    <TableHead>单据编号</TableHead>
                    <TableHead>商品名称</TableHead>
                    <TableHead align="right">金额</TableHead>
                  </TableRow>
                </TableHeader>
              </Table>
            </div>
          </div>
        </div>
      )}
    </Themes>
  ),
};
