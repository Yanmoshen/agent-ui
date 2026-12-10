import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { Button } from '../button/button';
import { IconButton } from '../icon-button/icon-button';
import { Kbd } from '../kbd/kbd';
import { PlusIcon, SearchIcon, SettingsIcon, ShareIcon } from '../icon/icon';
import { Cell, Themes } from '../../showcase/story-kit';
import { Tour, type TourLabels, type TourStep } from './tour';

const meta = {
  title: 'Components/Tour',
  component: Tour,
  args: { steps: [] },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Tour>;

export default meta;
type Story = StoryObj<typeof meta>;

const ZH: Partial<TourLabels> = { skip: '跳过', previous: '上一步', next: '下一步', done: '完成' };

function Workspace({
  defaultOpen,
  onDone,
}: {
  defaultOpen?: boolean;
  onDone?: (s: string) => void;
}) {
  const newRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLSpanElement>(null);
  const shareRef = useRef<HTMLButtonElement>(null);
  const setRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(defaultOpen ?? false);
  const steps: TourStep[] = [
    { target: newRef, title: '新建项目', description: '从这里开始一个新项目，也可以挑一个模板。' },
    {
      target: searchRef,
      title: '随时搜索',
      description: '按 Ctrl + K 打开命令面板，组件和操作都能搜。',
    },
    { target: shareRef, title: '邀请同事', description: '把链接发给同事，一起编辑同一个项目。' },
    { target: setRef, title: '个性化', description: '主题、语言和快捷键都在这里调整。' },
  ];
  return (
    <>
      <div className="overflow-hidden rounded-[11px] bg-page shadow-[0_0_0_1px_var(--color-hair-strong)]">
        <div className="flex flex-wrap items-center gap-[6px] bg-surface px-[10px] py-[8px] shadow-[0_1px_0_var(--color-hair)]">
          <span className="mr-auto inline-flex items-center gap-[6px] text-[13px] font-bold">
            <i className="size-[16px] rounded-[5px] bg-foil" />
            工作台
          </span>
          <Button ref={newRef} size="sm" icon={<PlusIcon />}>
            新建
          </Button>
          <span
            ref={searchRef}
            className="inline-flex h-[28px] items-center gap-[6px] rounded-[7px] bg-surface-2 pr-[6px] pl-[9px] text-[12px] text-fg-faint shadow-inset [&_svg]:size-[14px]"
          >
            <SearchIcon />
            搜索
            <Kbd>Ctrl K</Kbd>
          </span>
          <IconButton ref={shareRef} aria-label="分享" size="sm">
            <ShareIcon />
          </IconButton>
          <IconButton ref={setRef} aria-label="设置" size="sm">
            <SettingsIcon />
          </IconButton>
        </div>
        <div className="grid grid-cols-3 gap-[8px] p-[10px]">
          {[
            ['官网改版', '3 天前'],
            ['组件库', '刚刚'],
            ['年终报告', '上周'],
          ].map(([t, d]) => (
            <div
              key={t}
              className="h-[56px] rounded-[8px] bg-surface p-[8px] text-[11.5px] text-fg-muted shadow-elev-1"
            >
              <b className="block text-[12px] text-fg">{t}</b>
              {d}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-[10px]">
        <Button variant="soft" onClick={() => setOpen(true)}>
          开始新手引导
        </Button>
      </div>
      <Tour
        steps={steps}
        open={open}
        onOpenChange={setOpen}
        labels={ZH}
        onFinish={() => onDone?.('引导完成')}
      />
    </>
  );
}

function Demo() {
  const [out, setOut] = useState('');
  return (
    <Cell
      n="16"
      title="新手引导"
      en="Tour"
      hint="整页暗下来，只把要讲的按钮照亮，带一圈金色光晕；下一步时光圈滑到下一个按钮，说明卡片跟着走，尖角对准按钮。← → 切换，Esc 结束。"
    >
      <Workspace onDone={setOut} />
      <p className="m-0 mt-3 min-h-[19px] text-[12px] text-fg-muted">{out}</p>
    </Cell>
  );
}

export const Playground: Story = { render: () => <Workspace /> };

/** Prototype card 16. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Open on load at step 1. */
export const Open: Story = {
  render: () => (
    <div className="max-w-[420px] pt-[8px]">
      <Workspace defaultOpen />
    </div>
  ),
};

export const OpenDark: Story = { ...Open, globals: { theme: 'dark' } };
