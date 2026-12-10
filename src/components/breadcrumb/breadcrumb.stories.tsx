import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { FolderIcon, HomeIcon } from '../icon/icon';
import { LayersIcon } from '../../showcase/nav-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import { Breadcrumb, type BreadcrumbItemData } from './breadcrumb';

const ITEMS: BreadcrumbItemData[] = [
  { label: '', href: '#', icon: <HomeIcon />, 'aria-label': '首页', menuLabel: '首页' },
  { label: '组件库', href: '#' },
  { label: '第三阶段', href: '#', icon: <LayersIcon /> },
  { label: '底座', href: '#', icon: <FolderIcon /> },
  { label: '常用表单', href: '#' },
  { label: '滑块' },
];

const SIBLINGS = [
  { value: 'radio', label: '单选' },
  { value: 'slider', label: '滑块' },
  { value: 'select', label: '下拉选择' },
  { value: 'number', label: '数字输入' },
  { value: 'otp', label: '验证码输入' },
];

const meta = {
  title: 'Components/Breadcrumb',
  component: Breadcrumb,
  args: { items: ITEMS, maxItems: 5 },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const [value, setValue] = useState('slider');
  const [out, setOut] = useState('');
  return (
    <Cell
      n="02"
      title="面包屑"
      en="Breadcrumb"
      hint="悬停时金线从左画出，后面的箭头往前推一下。层级太深时中间折成“…”，点开是菜单。最后一级带下拉，可以直接跳到同级页面。"
    >
      <Breadcrumb
        label="面包屑"
        ellipsisLabel="显示更多层级"
        items={ITEMS}
        siblings={SIBLINGS}
        value={value}
        onValueChange={(v) => {
          setValue(v);
          setOut(`切到同级页面：${SIBLINGS.find((s) => s.value === v)?.label}`);
        }}
        onSelect={(item) => setOut(`跳到了：${item.menuLabel ?? item.label}`)}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('a')) e.preventDefault();
        }}
      />
      <p className="m-0 mt-3 min-h-[19px] text-[12px] text-fg-muted">{out}</p>
    </Cell>
  );
}

export const Playground: Story = {};

/** Prototype card 02: collapsed middle and a sibling menu on the last crumb. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** A short trail: nothing collapses, the last crumb is plain text. */
export const Short: Story = {
  args: { items: [{ label: '组件库', href: '#' }, { label: '导航' }, { label: '面包屑' }] },
};
