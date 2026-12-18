import type { Meta, StoryObj } from '@storybook/react-vite';
import { Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { Descriptions, type DescriptionItemData } from './descriptions';

const ORDER_ITEMS: DescriptionItemData[] = [
  { key: 'orderNo', label: '订单编号', value: 'AU-20260412-884910', copyable: true, mono: true },
  { key: 'customer', label: '客户姓名', value: '林清和（年度金卡）' },
  { key: 'amount', label: '实付金额', value: '¥ 12,860.00', mono: true },
  { key: 'channel', label: '下单渠道', value: '上海静安旗舰店 · 专属顾问' },
  { key: 'waybill', label: '顺丰运单号', value: 'SF1489023746109', copyable: true, mono: true },
  { key: 'createdAt', label: '创建时间', value: '2026-04-12 14:26:08', mono: true },
  {
    key: 'address',
    label: '收货地址',
    value: '上海市静安区南京西路 1266 号恒隆广场办公楼 1 座 28 层',
    span: 2,
    copyable: true,
  },
  { key: 'invoice', label: '发票类型', value: '增值税电子专用发票' },
  {
    key: 'remark',
    label: '礼盒备注',
    value: '请附赠鎏金手写贺卡并采用防潮牛皮纸外包装，工作日 18:00 前送达。',
    span: 'full',
  },
];

const meta = {
  title: 'Data Display/Descriptions',
  component: Descriptions,
  args: {
    title: '订单详情',
    description: '高净值定制礼盒 · 已发货',
    columns: 3,
    layout: 'horizontal',
    bordered: true,
    size: 'md',
  },
  argTypes: {
    columns: { control: { type: 'number', min: 1, max: 4 } },
    layout: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof Descriptions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Themes>
      {() => (
        <Descriptions
          {...args}
          items={ORDER_ITEMS}
          extra={
            <Button size="sm" variant="soft">
              导出回单
            </Button>
          }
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
          <Descriptions
            title="无边框简洁视图 · 纵向排布"
            columns={{ base: 1, sm: 2, md: 3 }}
            layout="vertical"
            bordered={false}
            items={ORDER_ITEMS.slice(0, 6)}
          />
          <Descriptions
            title="紧凑边框表格 · 纵向表头"
            columns={{ base: 1, sm: 2, lg: 3 }}
            layout="vertical"
            bordered
            size="sm"
            items={ORDER_ITEMS}
          />
        </div>
      )}
    </Themes>
  ),
};
