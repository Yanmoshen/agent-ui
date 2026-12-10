import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { FileLineIcon, MegaphoneSmallIcon, TrashLineIcon } from '../../showcase/feedback-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import { Collapse } from '../../lib/collapse';
import { Button } from '../button/button';
import { IconButton } from '../icon-button/icon-button';
import { Popconfirm } from './popconfirm';

const meta = {
  title: 'Components/Popconfirm',
  component: Popconfirm,
  args: {
    title: '删除「设计稿.fig」？',
    description: '30 天内可以在回收站找回。',
    confirmLabel: '删除',
    cancelLabel: '取消',
    tone: 'danger',
    children: <Button variant="soft">删除</Button>,
  },
} satisfies Meta<typeof Popconfirm>;

export default meta;
type Story = StoryObj<typeof meta>;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const FILES = [
  ['设计稿.fig', '18.4 MB'],
  ['会议纪要.docx', '236 KB'],
  ['预算表.xlsx', '92 KB'],
] as const;

function Demo() {
  const [gone, setGone] = useState<string[]>([]);
  const [published, setPublished] = useState(false);
  return (
    <Cell
      n="11"
      title="气泡确认"
      en="Popconfirm"
      hint="小气泡从按钮上长出来（尖角对准按钮），不挡整页。确认后按钮转一下，这一行往左滑走再收起。Esc 或点外面取消。"
    >
      {FILES.map(([name, size]) => (
        <Collapse key={name} open={!gone.includes(name)} className="mb-1">
          {/* the row slides out while it collapses: a story detail */}
          <div
            className={`flex items-center gap-[10px] rounded-[9px] bg-surface-2 py-[7px] pr-1.5 pl-2 transition-transform duration-300 ease-smooth ${
              gone.includes(name) ? '-translate-x-4' : ''
            }`}
          >
            <span className="grid size-7 flex-none place-items-center rounded-[8px] bg-surface text-ink shadow-elev-1 [&_svg]:size-[15px]">
              <FileLineIcon />
            </span>
            <span className="min-w-0 flex-1 text-[13px]">
              {name}
              <span className="ml-1.5 text-[11.5px] text-fg-faint nums">{size}</span>
            </span>
            <Popconfirm
              title={`删除「${name}」？`}
              description="30 天内可以在回收站找回。"
              confirmLabel="删除"
              cancelLabel="取消"
              onConfirm={async () => {
                await wait(550);
                setGone((g) => [...g, name]);
              }}
            >
              <IconButton
                aria-label={`删除 ${name}`}
                size="sm"
                className="hover:bg-danger-bg hover:text-[var(--aui-tone-danger)] aria-expanded:bg-danger-bg aria-expanded:text-[var(--aui-tone-danger)]"
              >
                <TrashLineIcon />
              </IconButton>
            </Popconfirm>
          </div>
        </Collapse>
      ))}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Popconfirm
          tone="gold"
          title="发布到线上？"
          description="发布后所有人都能看到这个版本。"
          confirmLabel="发布"
          cancelLabel="取消"
          onConfirm={async () => {
            await wait(550);
            setPublished(true);
            setTimeout(() => setPublished(false), 2000);
          }}
        >
          <Button size="sm" icon={<MegaphoneSmallIcon />} done={published}>
            {published ? '已发布' : '发布'}
          </Button>
        </Popconfirm>
        <Button size="sm" variant="ghost" onClick={() => setGone([])}>
          恢复列表
        </Button>
      </div>
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <div className="pt-32">
      <Popconfirm {...args} />
    </div>
  ),
};

/** Prototype card 11: delete rows (danger) and publish (gold); the bubble flips by space. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Open on load, room above: the bubble sits on top, arrow down. */
export const OpenTop: Story = {
  render: () => (
    <div className="pt-36 pl-24">
      <Popconfirm
        defaultOpen
        title="删除「设计稿.fig」？"
        description="30 天内可以在回收站找回。"
        confirmLabel="删除"
        cancelLabel="取消"
      >
        <IconButton aria-label="删除 设计稿.fig" data-testid="pcf-trigger">
          <TrashLineIcon />
        </IconButton>
      </Popconfirm>
    </div>
  ),
};

/** No room above: it flips below. */
export const OpenFlipped: Story = {
  render: () => (
    <div className="pl-24">
      <Popconfirm
        defaultOpen
        tone="gold"
        title="发布到线上？"
        description="发布后所有人都能看到这个版本。"
        confirmLabel="发布"
        cancelLabel="取消"
      >
        <Button size="sm" icon={<MegaphoneSmallIcon />} data-testid="pcf-trigger">
          发布
        </Button>
      </Popconfirm>
    </div>
  ),
};

export const OpenTopDark: Story = { ...OpenTop, globals: { theme: 'dark' } };
