import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { SearchInput } from './search-input';

const meta = {
  title: 'Components/SearchInput',
  component: SearchInput,
  args: { placeholder: '搜索组件', 'aria-label': '搜索组件', clearLabel: '清空' },
} satisfies Meta<typeof SearchInput>;

export default meta;
type Story = StoryObj<typeof meta>;

const NAMES = [
  '按钮',
  '图标按钮',
  '按钮组',
  '分体按钮',
  '浮动按钮',
  '关闭按钮',
  '复制按钮',
  '分享按钮',
  '链接',
  '单选',
  '滑块',
  '下拉选择',
  '多选下拉',
  '标签输入',
  '数字输入',
  '密码输入',
  '搜索框',
  '验证码输入',
];

function Demo({ shortcut = true }: { shortcut?: boolean }) {
  const [q, setQ] = useState('');
  const [done, setDone] = useState('');
  const loading = q !== '' && done !== q;
  useEffect(() => {
    if (!q) return;
    const t = setTimeout(() => setDone(q), 450);
    return () => clearTimeout(t);
  }, [q]);
  const hits = NAMES.filter((n) => n.includes(q));
  return (
    <Cell
      n="09"
      title="搜索框"
      en="SearchInput"
      hint="在页面任意位置按 Ctrl+K 直接聚焦；输入后放大镜变成转圈、右边出现清空按钮；Esc 先清空再收起。工具栏里还有一种点开才展开的收起版。"
    >
      <SearchInput
        aria-label="搜索组件"
        placeholder="搜索组件"
        clearLabel="清空"
        value={q}
        onValueChange={setQ}
        loading={loading}
        shortcut={shortcut}
      />
      <div className="mt-[5px] h-[18px] text-[11.5px] text-fg-muted">
        {!q
          ? ''
          : loading
            ? '正在搜索…'
            : hits.length
              ? `找到 ${hits.length} 个：${hits.slice(0, 4).join('、')}${hits.length > 4 ? '…' : ''}`
              : '没有找到'}
      </div>
      <span className="mt-[14px] mb-[6px] block text-[11px] text-fg-faint">收起版</span>
      <div className="flex items-center gap-[8px] rounded-[10px] bg-surface-2 p-[6px]">
        <span className="mr-auto pl-[6px] text-[13px] font-semibold">文件列表</span>
        <SearchInput
          aria-label="搜索文件"
          placeholder="搜索文件"
          clearLabel="清空"
          collapsible
          shortcut={false}
        />
      </div>
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-[340px]">
      <SearchInput {...args} />
    </div>
  ),
};

/** Prototype card 09: Ctrl+K hint, loading, clear, and the collapsible toolbar search. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = {
  render: () => <Themes>{() => <Demo shortcut={false} />}</Themes>,
};

export const Loading: Story = {
  render: () => (
    <div className="max-w-[340px]">
      <SearchInput aria-label="搜索" defaultValue="按钮" loading clearLabel="清空" />
    </div>
  ),
};

/** The collapsed button on its own (the magnifier is centred: no gap, no padding). */
export const Collapsible: Story = {
  render: () => (
    <SearchInput aria-label="搜索文件" placeholder="搜索文件" collapsible shortcut={false} />
  ),
};
