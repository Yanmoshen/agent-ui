import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { CopyIcon, DownloadIcon, StarIcon, TrashIcon } from '../icon/icon';
import { CutIcon, PasteIcon, SortIcon } from '../../showcase/nav-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from './context-menu';

const meta = {
  title: 'Components/ContextMenu',
  component: ContextMenu,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ContextMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

const ORDER: Record<string, string> = { name: '按名称', time: '按时间', size: '按大小' };

function Zone({ onPick }: { onPick: (s: string) => void }) {
  const [order, setOrder] = useState('name');
  const pick = (s: string) => () => onPick(`选了：${s}`);
  return (
    <ContextMenu>
      <ContextMenuTrigger
        aria-label="图片区域，按 Shift F10 打开菜单"
        className="group grid h-[176px] place-items-center rounded-[10px] bg-surface-2 [background-image:radial-gradient(circle_at_1px_1px,var(--color-hair-bold)_1px,transparent_1.5px)] [background-size:14px_14px] pb-[24px] shadow-inset"
      >
        <div className="w-[132px] rounded-[10px] bg-surface p-[6px] shadow-elev-2 transition-transform duration-300 group-data-[state=open]:scale-[.97]">
          <div className="h-[64px] rounded-[7px] bg-[linear-gradient(180deg,#f4e2b8,#e9c984_60%,#cfa25a)]" />
          <b className="mx-[2px] mt-[5px] block text-[12px]">封面.png</b>
          <small className="mx-[2px] block text-[11px] text-fg-faint">1.2 MB</small>
        </div>
        <span className="absolute inset-x-0 bottom-[8px] text-center text-[11.5px] text-fg-faint">
          在这里点右键
        </span>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem icon={<CutIcon />} shortcut={['Ctrl', 'X']} onSelect={pick('剪切')}>
          剪切
        </ContextMenuItem>
        <ContextMenuItem icon={<CopyIcon />} shortcut={['Ctrl', 'C']} onSelect={pick('复制')}>
          复制
        </ContextMenuItem>
        <ContextMenuItem icon={<PasteIcon />} shortcut={['Ctrl', 'V']} disabled>
          粘贴
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem icon={<StarIcon />} onSelect={pick('设为封面')}>
          设为封面
        </ContextMenuItem>
        <ContextMenuItem icon={<DownloadIcon />} onSelect={pick('下载原图')}>
          下载原图
        </ContextMenuItem>
        <ContextMenuSub>
          <ContextMenuSubTrigger icon={<SortIcon />}>排列方式</ContextMenuSubTrigger>
          <ContextMenuSubContent>
            <ContextMenuRadioGroup
              value={order}
              onValueChange={(v) => {
                setOrder(v);
                onPick(`排列：${ORDER[v]}`);
              }}
            >
              <ContextMenuRadioItem value="name">按名称</ContextMenuRadioItem>
              <ContextMenuRadioItem value="time">按时间</ContextMenuRadioItem>
              <ContextMenuRadioItem value="size">按大小</ContextMenuRadioItem>
            </ContextMenuRadioGroup>
          </ContextMenuSubContent>
        </ContextMenuSub>
        <ContextMenuSeparator />
        <ContextMenuItem icon={<TrashIcon />} danger shortcut={['Del']} onSelect={pick('删除')}>
          删除
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

function Demo() {
  const [out, setOut] = useState('');
  return (
    <Cell
      n="06"
      title="右键菜单"
      en="ContextMenu"
      hint="在下面的区域点右键，菜单从鼠标的位置长出来，点的地方漾开一圈金色波纹。靠近屏幕边缘时会自动翻到另一边。手机上长按，键盘用 Shift + F10。"
    >
      <Zone onPick={setOut} />
      <p className="m-0 mt-3 min-h-[19px] text-[12px] text-fg-muted">{out}</p>
    </Cell>
  );
}

export const Playground: Story = { render: () => <Zone onPick={() => {}} /> };

/** Prototype card 06: right-click (or Shift+F10, or long-press) the area. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

export const Dark: Story = { render: () => <Demo />, globals: { theme: 'dark' } };
