import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Lab, Themes } from '../../showcase/story-kit';
import { Pagination, type PaginationLabels } from './pagination';

const ZH: Partial<PaginationLabels> = {
  nav: '分页',
  previous: '上一页',
  next: '下一页',
  page: (p) => `第 ${p} 页`,
  jumpForward: (n) => `向后 ${n} 页`,
  jumpBackward: (n) => `向前 ${n} 页`,
  total: (t) => (
    <>
      共 <b className="text-fg tabular-nums">{t}</b> 条
    </>
  ),
  pageSize: (s) => `${s} 条/页`,
  jumpTo: '跳至',
  jumpSuffix: '页',
  jumpInput: '跳到第几页',
};

const meta = {
  title: 'Components/Pagination',
  component: Pagination,
  args: { total: 512, defaultPage: 6, labels: ZH },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const [page, setPage] = useState(6);
  return (
    <Cell
      n="03"
      title="分页"
      en="Pagination"
      hint="金块滑到当前页；页码窗口整体移动时，数字从翻页的方向滑进来。悬停“…”会变成 »，一次跳 5 页。每页条数、跳页都能用，输错页码会抖一下。"
    >
      <Pagination total={512} page={page} onPageChange={setPage} labels={ZH} />
      <div className="mt-[14px] flex flex-col gap-[10px]">
        <Lab>紧凑样式</Lab>
        <Pagination total={512} variant="compact" defaultPage={3} labels={ZH} />
      </div>
    </Cell>
  );
}

export const Playground: Story = {};

/** Prototype card 03: full pagination with total, page size and jump; and the compact one. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** English defaults, few pages (no ellipsis). */
export const FewPages: Story = { args: { total: 90, defaultPage: 2, labels: undefined } };
