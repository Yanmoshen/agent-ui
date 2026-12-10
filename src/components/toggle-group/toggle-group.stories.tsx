import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { AlignCenterIcon, AlignLeftIcon, AlignRightIcon, CalendarIcon } from '../icon/icon';
import { ToggleGroup, ToggleGroupItem } from './toggle-group';

const meta = {
  title: 'Components/ToggleGroup',
  component: ToggleGroup,
  args: { type: 'multiple', 'aria-label': '文字格式' },
} satisfies Meta<typeof ToggleGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

const ListIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
  >
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);
const GridIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9}>
    <rect x="4" y="4" width="7" height="7" rx="1.5" />
    <rect x="13" y="4" width="7" height="7" rx="1.5" />
    <rect x="4" y="13" width="7" height="7" rx="1.5" />
    <rect x="13" y="13" width="7" height="7" rx="1.5" />
  </svg>
);

function Demo() {
  const [fmt, setFmt] = useState(['b']);
  const [align, setAlign] = useState('left');
  const on = (k: string) => fmt.includes(k);
  return (
    <Cell
      n="12"
      title="切换按钮组"
      en="ToggleGroup"
      hint="按下去的按钮是浅金底、往里凹；可以多选（粗斜下删），也可以单选（对齐）。下面的预览会跟着变。"
    >
      <div className="flex flex-wrap items-center gap-[10px]">
        <ToggleGroup type="multiple" aria-label="文字格式" value={fmt} onValueChange={setFmt}>
          <ToggleGroupItem value="b" aria-label="粗体">
            <span className="text-[14px] font-extrabold">B</span>
          </ToggleGroupItem>
          <ToggleGroupItem value="i" aria-label="斜体">
            <span className="font-serif text-[15px] italic">I</span>
          </ToggleGroupItem>
          <ToggleGroupItem value="u" aria-label="下划线">
            <span className="text-[14px] underline">U</span>
          </ToggleGroupItem>
          <ToggleGroupItem value="s" aria-label="删除线">
            <span className="text-[14px] line-through">S</span>
          </ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup
          type="single"
          aria-label="对齐"
          value={align}
          onValueChange={setAlign}
          allowDeselect={false}
        >
          <ToggleGroupItem value="left" aria-label="左对齐">
            <AlignLeftIcon />
          </ToggleGroupItem>
          <ToggleGroupItem value="center" aria-label="居中">
            <AlignCenterIcon />
          </ToggleGroupItem>
          <ToggleGroupItem value="right" aria-label="右对齐">
            <AlignRightIcon />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div
        className="mt-[12px] min-h-[72px] rounded-[10px] bg-field px-[14px] py-[12px] text-[14px] leading-[1.7] shadow-[0_0_0_1px_var(--color-hair),var(--aui-inset)]"
        style={{
          fontWeight: on('b') ? 700 : undefined,
          fontStyle: on('i') ? 'italic' : undefined,
          textDecoration:
            [on('u') && 'underline', on('s') && 'line-through'].filter(Boolean).join(' ') ||
            undefined,
          textAlign: align as React.CSSProperties['textAlign'],
        }}
      >
        烫金组件库：按钮不带边框，层级只靠底色深浅区分。
      </div>
      <span className="mt-[14px] mb-[6px] block text-[11px] text-fg-faint">带文字</span>
      <ToggleGroup type="single" aria-label="视图" defaultValue="list" allowDeselect={false}>
        <ToggleGroupItem value="list">
          <ListIcon />
          列表
        </ToggleGroupItem>
        <ToggleGroupItem value="grid">
          <GridIcon />
          网格
        </ToggleGroupItem>
        <ToggleGroupItem value="cal">
          <CalendarIcon />
          日历
        </ToggleGroupItem>
      </ToggleGroup>
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <ToggleGroup {...args}>
      <ToggleGroupItem value="b" aria-label="粗体">
        B
      </ToggleGroupItem>
      <ToggleGroupItem value="i" aria-label="斜体">
        I
      </ToggleGroupItem>
    </ToggleGroup>
  ),
};

/** Prototype card 12: B/I/U/S with a live preview, alignment as single choice, and text items. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

export const Small: Story = {
  render: () => (
    <ToggleGroup type="single" size="sm" aria-label="对齐" defaultValue="left">
      <ToggleGroupItem value="left" aria-label="左对齐">
        <AlignLeftIcon />
      </ToggleGroupItem>
      <ToggleGroupItem value="center" aria-label="居中">
        <AlignCenterIcon />
      </ToggleGroupItem>
    </ToggleGroup>
  ),
};
