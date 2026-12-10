import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { cn } from '../../lib/cn';
import { Cell, Themes } from '../../showcase/story-kit';
import { Code } from '../../showcase/layout-kit';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from './resizable';

type Args = { collapseThreshold: number; keyboardStep: number; duration: number };

const meta = {
  title: 'Components/Resizable',
  args: { collapseThreshold: 0.6, keyboardStep: 5, duration: 400 },
  argTypes: {
    collapseThreshold: { control: { type: 'range', min: 0.2, max: 1, step: 0.05 } },
    keyboardStep: { control: { type: 'range', min: 1, max: 20, step: 1 } },
    duration: { control: { type: 'range', min: 0, max: 1000, step: 50 } },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

function Label({ title, size }: { title: string; size: number }) {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div
        className={cn(
          'text-center font-aui-mono text-[12px] leading-[1.4] font-semibold whitespace-nowrap text-fg-muted nums transition-opacity duration-200',
          size < 12 && 'opacity-0',
        )}
      >
        <b className="block font-aui text-[12.5px] font-semibold text-fg">{title}</b>
        {Math.round(size)}%
      </div>
    </div>
  );
}

function Demo(args: Args) {
  const [h, setH] = useState([25, 45, 30]);
  const [v, setV] = useState([60, 40]);
  return (
    <Cell
      n="06"
      title="可拖分栏"
      en="Resizable"
      className="max-w-[860px]"
      hint="拖中间的把手改大小，把手变金发光。左栏拖到很窄会“啪”地收起，再往外拖就弹出来；双击把手恢复默认。右边是嵌套的上下分栏。键盘：选中把手后按方向键，每次 5%，回车收起或展开左栏。"
    >
      <div className="h-[230px] overflow-hidden rounded-[10px] bg-surface-2 shadow-inset">
        <ResizablePanelGroup direction="horizontal" onLayout={setH} {...args}>
          <ResizablePanel
            defaultSize={25}
            minSize={15}
            collapsible
            className="bg-linear-to-b from-(--aui-pop) to-(--aui-pop-2)"
          >
            <Label title="文件" size={h[0] ?? 0} />
          </ResizablePanel>
          <ResizableHandle aria-label="调整左栏宽度" />
          <ResizablePanel defaultSize={45} minSize={25} className="bg-surface-2">
            <Label title="编辑器" size={h[1] ?? 0} />
          </ResizablePanel>
          <ResizableHandle aria-label="调整右栏宽度" />
          <ResizablePanel defaultSize={30} minSize={20}>
            <ResizablePanelGroup direction="vertical" onLayout={setV} {...args}>
              <ResizablePanel defaultSize={60} minSize={20} className="bg-surface-tint">
                <Label title="预览" size={v[0] ?? 0} />
              </ResizablePanel>
              <ResizableHandle aria-label="调整预览高度" />
              <ResizablePanel defaultSize={40} minSize={20} className="bg-surface-2">
                <Label title="终端" size={v[1] ?? 0} />
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      <Code>
        &lt;<i>ResizablePanel</i> defaultSize={'{'}
        <b>25</b>
        {'}'} minSize={'{'}
        <b>15</b>
        {'}'} <b>collapsible</b> /&gt;{' '}
        <span className="opacity-70">// 现在 [{h.map(Math.round).join(', ')}]</span>
      </Code>
    </Cell>
  );
}

export const Playground: Story = { render: (args) => <Demo {...args} /> };

export const LightAndDark: Story = {
  render: (args) => <Themes>{() => <Demo {...args} />}</Themes>,
};

/** Remembers the layout in localStorage (try resizing, then reload). */
export const AutoSave: Story = {
  render: () => (
    <div className="h-[160px] overflow-hidden rounded-[10px] bg-surface-2 shadow-inset">
      <ResizablePanelGroup autoSaveId="story-autosave">
        <ResizablePanel defaultSize={40} className="grid place-items-center text-[12px]">
          A
        </ResizablePanel>
        <ResizableHandle aria-label="调整宽度" />
        <ResizablePanel defaultSize={60} className="grid place-items-center text-[12px]">
          B
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  ),
};
