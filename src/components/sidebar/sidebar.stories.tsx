import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { useArgs } from 'storybook/preview-api';
import { Cell, Themes } from '../../showcase/story-kit';
import {
  BarsGlyph,
  CubeGlyph,
  GlobeGlyph,
  InboxGlyph,
  OverviewGlyph,
} from '../../showcase/layout-icons';
import { TooltipProvider } from '../tooltip/tooltip';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarTrigger,
} from './sidebar';

type Args = { collapsed: boolean; width: number; collapsedWidth: number; shortcut: boolean };

const meta = {
  title: 'Components/Sidebar',
  args: { collapsed: false, width: 188, collapsedWidth: 54, shortcut: true },
  argTypes: {
    width: { control: { type: 'range', min: 160, max: 280, step: 4 } },
    collapsedWidth: { control: { type: 'range', min: 44, max: 72, step: 2 } },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const SIDEBAR_LABELS = { collapse: '收起', expand: '展开', nav: '主导航', drawer: '导航' };

function Demo({
  args,
  set,
  shortcut = args.shortcut,
}: {
  args: Args;
  set: (a: Partial<Args>) => void;
  shortcut?: boolean;
}) {
  const [value, setValue] = useState('overview');
  return (
    <Cell
      n="07"
      title="侧边栏"
      en="Sidebar"
      hint="可以收成只有图标的窄条，宽度平滑变化，文字淡出。当前项的金色底块会滑到新位置；收起后鼠标停在图标上有提示，数字角标变成小金点。分组可以折叠。快捷键 Ctrl + B。"
    >
      <TooltipProvider>
        <div className="flex h-[300px] overflow-hidden rounded-[10px] bg-surface-2 shadow-inset">
          <Sidebar
            collapsed={args.collapsed}
            onCollapsedChange={(collapsed) => set({ collapsed })}
            width={args.width}
            collapsedWidth={args.collapsedWidth}
            shortcut={shortcut}
            value={value}
            onValueChange={setValue}
            labels={SIDEBAR_LABELS}
          >
            <SidebarHeader>agent-ui</SidebarHeader>
            <SidebarContent>
              <SidebarItem value="overview" icon={<OverviewGlyph />}>
                概览
              </SidebarItem>
              <SidebarItem value="inbox" icon={<InboxGlyph />} badge={12}>
                收件箱
              </SidebarItem>
              <SidebarItem value="components" icon={<CubeGlyph />}>
                组件
              </SidebarItem>
              <SidebarGroup label="项目">
                <SidebarItem value="site" icon={<GlobeGlyph />}>
                  官网改版
                </SidebarItem>
                <SidebarItem value="report" icon={<BarsGlyph />} badge={3}>
                  年终报告
                </SidebarItem>
              </SidebarGroup>
            </SidebarContent>
            <SidebarTrigger />
          </Sidebar>
          <div className="grid min-w-0 flex-1 content-start gap-[10px] p-[14px]">
            <div className="h-[14px] w-2/5 rounded-[7px] bg-surface-3" />
            <div className="grid grid-cols-[repeat(auto-fill,minmax(90px,1fr))] gap-[8px]">
              {Array.from({ length: 6 }, (_, i) => (
                <i
                  key={i}
                  className="h-[62px] rounded-[8px] bg-linear-to-b from-(--aui-pop) to-(--aui-pop-2) shadow-(--aui-raised)"
                />
              ))}
            </div>
          </div>
        </div>
      </TooltipProvider>
    </Cell>
  );
}

export const Playground: Story = {
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Demo args={args} set={update} />;
  },
};

/** Both stages share the args; only one listens for Ctrl+B. */
export const LightAndDark: Story = {
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    let first = true;
    return (
      <Themes>
        {() => {
          const sc = first && args.shortcut;
          first = false;
          return <Demo args={args} set={update} shortcut={sc} />;
        }}
      </Themes>
    );
  },
};

/** The icon rail: hover an icon for its tooltip; badges are gold dots. */
export const Rail: Story = {
  args: { collapsed: true },
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Demo args={args} set={update} />;
  },
};

/** On small screens the same Sidebar can be a left drawer. */
export const AsDrawer: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button
          type="button"
          className="rounded-control border-0 bg-soft px-[14px] py-[7px] text-[12.5px] font-semibold text-ink"
          onClick={() => setOpen(true)}
        >
          打开导航
        </button>
        <Sidebar
          drawer
          drawerOpen={open}
          onDrawerOpenChange={setOpen}
          defaultValue="overview"
          labels={SIDEBAR_LABELS}
        >
          <SidebarHeader>agent-ui</SidebarHeader>
          <SidebarContent>
            <SidebarItem value="overview" icon={<OverviewGlyph />}>
              概览
            </SidebarItem>
            <SidebarItem value="inbox" icon={<InboxGlyph />} badge={12}>
              收件箱
            </SidebarItem>
          </SidebarContent>
        </Sidebar>
      </>
    );
  },
};
