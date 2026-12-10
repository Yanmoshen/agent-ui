import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { RefreshLineIcon } from '../../showcase/feedback-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { LoadingOverlay } from './loading-overlay';

const meta = {
  title: 'Components/LoadingOverlay',
  component: LoadingOverlay,
  args: { loading: true, delay: 300, label: '正在同步…', showElapsed: true },
} satisfies Meta<typeof LoadingOverlay>;

export default meta;
type Story = StoryObj<typeof meta>;

type Row = [string, number, number];
const START: Row[] = [
  ['华东', 182400, 12.4],
  ['华南', 129800, 6.1],
  ['华北', 96300, -3.2],
  ['西南', 54100, 8.8],
];
const fmt = (n: number) => `¥${n.toLocaleString('en-US')}`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Table({ rows, changed }: { rows: Row[]; changed: number[] }) {
  // changed cells flash gold once (a story detail)
  const flash = 'animate-[aui-cell-flash_1s_var(--ease-smooth)]';
  return (
    <table className="w-full border-collapse text-[12.5px]">
      <thead>
        <tr className="text-[11.5px] text-fg-faint">
          <th className="py-1.5 text-left font-[550]">地区</th>
          <th className="py-1.5 text-right font-[550]">销售额</th>
          <th className="py-1.5 text-right font-[550]">环比</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([region, sales, delta], i) => {
          const c = changed.includes(i) ? flash : '';
          return (
            <tr key={region} className="nums shadow-[inset_0_1px_0_var(--color-hair)]">
              <td className="py-1.5">{region}</td>
              <td key={`${sales}`} className={`py-1.5 text-right ${c}`}>
                {fmt(sales)}
              </td>
              <td
                key={`${delta}`}
                className={`py-1.5 text-right ${delta >= 0 ? 'text-success' : 'text-danger'} ${c}`}
              >
                {delta >= 0 ? '+' : ''}
                {delta.toFixed(1)}%
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Demo() {
  const [rows, setRows] = useState(START);
  const [changed, setChanged] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState('刚刚更新');
  const refresh = async (ms: number) => {
    setLoading(true);
    await wait(ms);
    const ch: number[] = [];
    setRows((r) =>
      r.map((row, i) => {
        if ((i + ms) % 3 === 0) return row;
        ch.push(i);
        return [
          row[0],
          row[1] + ((i * 3779 + ms) % 9000) - 3000,
          +(row[2] + ((i + 1) % 3) - 1).toFixed(1),
        ];
      }),
    );
    setChanged(ch);
    setNote(ms < 300 ? '刚刚更新（没出遮罩）' : '刚刚更新');
    setLoading(false);
  };
  return (
    <Cell
      n="12"
      title="加载遮罩"
      en="LoadingOverlay"
      hint="只盖住正在刷新的这一块，磨砂半透明，底下内容不动。快请求（300 毫秒内）根本不显示遮罩，免得闪一下。刷新完变了的数字会闪一下金色。"
    >
      <style>{'@keyframes aui-cell-flash { 0%, 30% { background: var(--color-soft); } }'}</style>
      <LoadingOverlay
        loading={loading}
        label="正在同步…"
        showElapsed
        formatElapsed={(ms) => `${(ms / 1000).toFixed(1)} 秒`}
        className="rounded-[10px] bg-surface-2 px-3 pt-1 pb-2 shadow-inset"
        data-testid="lo-region"
      >
        <div className="flex items-center justify-between pt-1.5 pb-0.5">
          <b className="text-[13px]">
            本周销售<small className="ml-1.5 text-[11.5px] font-normal text-fg-faint">{note}</small>
          </b>
        </div>
        <Table rows={rows} changed={changed} />
      </LoadingOverlay>
      <div className="mt-[10px] flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="soft"
          icon={<RefreshLineIcon />}
          loading={loading}
          onClick={() => void refresh(2000)}
        >
          慢刷新（2 秒）
        </Button>
        <Button size="sm" variant="ghost" disabled={loading} onClick={() => void refresh(150)}>
          快刷新（0.15 秒）
        </Button>
      </div>
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <LoadingOverlay
      {...args}
      className="max-w-[360px] rounded-[10px] bg-surface-2 p-3 shadow-inset"
    >
      <Table rows={START} changed={[]} />
    </LoadingOverlay>
  ),
};

/** Prototype card 12: a slow refresh shows the overlay; a fast one never does. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Shown straight away (delay 0), for a static look. */
export const Visible: Story = { ...Playground, args: { delay: 0 } };
