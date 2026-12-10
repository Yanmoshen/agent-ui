import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Themes } from '../../showcase/story-kit';
import type { ListOption } from '../listbox/listbox';
import { MultiSelect } from './multi-select';

const people: ListOption[] = ['王小明', '李华', '陈静', '赵敏', '周杰', '吴越', '郑云'].map(
  (label, i) => ({
    value: label,
    label,
    description: ['前端', '后端', '设计', '产品', '测试', '运维', '数据'][i],
  }),
);

const zh = {
  placeholder: '选择负责人',
  selectAllLabel: '全选',
  clearLabel: '清空',
  emptyText: '没有找到相关结果',
  searchPlaceholder: '搜索成员',
  removeLabel: (l: string) => `移除 ${l}`,
};

const meta = {
  title: 'Components/MultiSelect',
  component: MultiSelect,
  args: { options: people, 'aria-label': '负责人', defaultValue: ['王小明', '陈静'], ...zh },
} satisfies Meta<typeof MultiSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  return (
    <Cell
      n="05"
      title="多选下拉"
      en="MultiSelect"
      hint="选中的项变成浅金小块（没有圆点），放不下时折叠成“+N”；菜单底部可以全选或清空。小块上的叉悬停会转。"
    >
      <span className="mb-[6px] block text-[12px] font-[550]">负责人</span>
      <MultiSelect
        aria-label="负责人"
        options={people}
        defaultValue={['王小明', '陈静', '赵敏', '周杰', '郑云']}
        {...zh}
      />
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <div className="h-[340px] max-w-[340px]">
      <MultiSelect {...args} />
    </div>
  ),
};

/** Prototype card 05: three chips, the rest folded into +N. */
export const Overview: Story = {
  render: () => (
    <div className="h-[380px]">
      <Demo />
    </div>
  ),
};

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** A search box at the top of the list. */
export const Searchable: Story = {
  render: () => (
    <div className="h-[380px] max-w-[340px]">
      <MultiSelect aria-label="负责人" options={people} searchable {...zh} />
    </div>
  ),
};

/** `wrap`: every chip shown, the field grows onto more lines. */
export const Wrap: Story = {
  render: () => (
    <div className="max-w-[300px]">
      <MultiSelect
        aria-label="负责人"
        options={people}
        wrap
        defaultValue={people.slice(0, 6).map((p) => p.value)}
        {...zh}
      />
    </div>
  ),
};
