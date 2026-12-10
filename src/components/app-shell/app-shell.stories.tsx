import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { useArgs } from 'storybook/preview-api';
import { Cell, Themes } from '../../showcase/story-kit';
import { Code, Controls, Ctl, Seg, Toggle } from '../../showcase/layout-kit';
import {
  CubeGlyph,
  GearGlyph,
  InboxGlyph,
  OverviewGlyph,
  SearchGlyph,
} from '../../showcase/layout-icons';
import { Sidebar, SidebarContent, SidebarItem } from '../sidebar/sidebar';
import {
  AppShell,
  AppShellAside,
  AppShellBurger,
  AppShellHeader,
  AppShellMain,
  AppShellNavbar,
  type AppShellMode,
} from './app-shell';

type Device = 'desk' | 'tab' | 'phone';
type Args = { device: Device; navbarVisible: boolean; asideVisible: boolean; drawerOpen: boolean };

const meta = {
  title: 'Components/AppShell',
  args: { device: 'desk', navbarVisible: true, asideVisible: true, drawerOpen: false },
  argTypes: { device: { control: 'inline-radio', options: ['desk', 'tab', 'phone'] } },
  parameters: { layout: 'padded' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const FRAME: Record<Device, string> = { desk: '100%', tab: '74%', phone: '320px' };
const LABELS = { openNav: '打开菜单', closeNav: '关闭菜单', drawer: '导航' };

function Shell({ args, set }: { args: Args; set: (a: Partial<Args>) => void }) {
  const [value, setValue] = useState('overview');
  const [mode, setMode] = useState<AppShellMode>('desktop');
  return (
    <>
      <div className="flex justify-center rounded-[10px] bg-surface-2 [background-image:repeating-linear-gradient(45deg,var(--aui-hatch)_0_3px,transparent_3px_12px)] p-[12px] shadow-inset">
        <AppShell
          height={300}
          headerHeight={42}
          navbarWidth={150}
          railWidth={52}
          asideWidth={150}
          drawerWidth={170}
          breakpoints={{ tablet: 640, phone: 420 }}
          navbarVisible={args.navbarVisible}
          asideVisible={args.asideVisible}
          drawerOpen={args.drawerOpen}
          onDrawerOpenChange={(drawerOpen) => set({ drawerOpen })}
          onModeChange={setMode}
          labels={LABELS}
          className="max-w-full rounded-[10px] shadow-elev-2 transition-[width,grid-template-columns] duration-500 ease-smooth"
          style={{ width: FRAME[args.device] }}
        >
          <AppShellHeader>
            <AppShellBurger />
            <span className="size-[24px] flex-none rounded-[7px] bg-foil shadow-[inset_0_1px_0_rgba(255,255,255,.55),0_2px_6px_-2px_rgba(201,148,38,.55)]" />
            <b className="text-[13px] whitespace-nowrap">工作台</b>
            <div className="ml-auto flex h-[26px] min-w-[26px] flex-[0_1_180px] items-center gap-[6px] overflow-hidden rounded-[7px] bg-surface-2 px-[8px] text-[11.5px] whitespace-nowrap text-fg-faint shadow-inset">
              <SearchGlyph />
              搜索
            </div>
            <span className="grid size-[26px] flex-none place-items-center rounded-full bg-foil text-[11px] font-bold text-on-gold">
              林
            </span>
          </AppShellHeader>
          <AppShellNavbar>
            <Sidebar value={value} onValueChange={setValue} className="px-[6px] py-[8px]">
              <SidebarContent label="主导航">
                <SidebarItem value="overview" icon={<OverviewGlyph />}>
                  概览
                </SidebarItem>
                <SidebarItem value="inbox" icon={<InboxGlyph />}>
                  收件箱
                </SidebarItem>
                <SidebarItem value="components" icon={<CubeGlyph />}>
                  组件
                </SidebarItem>
                <SidebarItem value="settings" icon={<GearGlyph />}>
                  设置
                </SidebarItem>
              </SidebarContent>
            </Sidebar>
          </AppShellNavbar>
          <AppShellMain
            viewportClassName="p-[12px]"
            scrollAreaProps={{ viewportProps: { 'aria-label': '主区' } }}
          >
            <div className="grid content-start gap-[10px]">
              <div className="flex items-center gap-[8px]">
                <i className="h-[14px] flex-[0_0_34%] rounded-[7px] bg-surface-3" />
                <em className="ml-auto h-[24px] w-[64px] flex-none rounded-[7px] bg-foil shadow-btn" />
              </div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-[8px]">
                {Array.from({ length: 6 }, (_, i) => (
                  <i
                    key={i}
                    className="h-[70px] rounded-[8px] bg-linear-to-b from-(--aui-pop) to-(--aui-pop-2) shadow-(--aui-raised)"
                  />
                ))}
              </div>
            </div>
          </AppShellMain>
          <AppShellAside aria-label="详情">
            <div className="grid gap-[8px] p-[12px]">
              <b className="text-[12px]">详情</b>
              <span
                className="my-[4px] size-[56px] justify-self-center rounded-full [mask:radial-gradient(farthest-side,transparent_calc(100%-6px),#000_calc(100%-5.5px))]"
                style={{
                  // the ring deepens clockwise, like every fill
                  background:
                    'conic-gradient(#F9E6AE, #EDC765 30%, #D9A23A 60%, #B9861E 82%, transparent 0 0)',
                }}
              />
              <i className="h-[10px] rounded-[5px] bg-surface-3" />
              <i className="h-[10px] w-[70%] rounded-[5px] bg-surface-3" />
              <i className="h-[10px] rounded-[5px] bg-surface-3" />
              <i className="h-[10px] w-1/2 rounded-[5px] bg-surface-3" />
            </div>
          </AppShellAside>
        </AppShell>
      </div>
      <Code>
        &lt;<i>AppShell</i> navbarWidth={'{'}
        <b>150</b>
        {'}'} railWidth={'{'}
        <b>52</b>
        {'}'} breakpoints={'{{'} tablet: <b>640</b>, phone: <b>420</b> {'}}'} /&gt;{' '}
        <span className="opacity-70">
          // 现在：
          {mode === 'desktop' ? '桌面' : mode === 'tablet' ? '平板（图标条）' : '手机（抽屉）'}
        </span>
      </Code>
    </>
  );
}

function Demo({ args, set }: { args: Args; set: (a: Partial<Args>) => void }) {
  return (
    <Cell
      n="08"
      title="应用框架"
      en="AppShell"
      className="max-w-[860px]"
      hint="把顶栏、侧边栏、主区、右侧面板拼成一个完整页面。换设备宽度时自动变形：平板上侧栏收成图标条，手机上侧栏变成从左边滑出的抽屉（点左上角三条线）。开关面板时各列平滑让位。"
    >
      <Shell args={args} set={set} />
      <Controls>
        <Ctl label="设备">
          <Seg
            label="设备"
            value={args.device}
            options={[
              ['desk', '桌面'],
              ['tab', '平板'],
              ['phone', '手机'],
            ]}
            onChange={(device) => set({ device, drawerOpen: false })}
          />
        </Ctl>
        <Ctl label="面板">
          <Toggle
            label="侧栏"
            text="侧栏"
            checked={args.navbarVisible}
            onChange={(navbarVisible) => set({ navbarVisible })}
          />
          <Toggle
            label="右侧面板"
            text="右侧面板"
            checked={args.asideVisible}
            onChange={(asideVisible) => set({ asideVisible })}
          />
        </Ctl>
      </Controls>
    </Cell>
  );
}

export const Playground: Story = {
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Demo args={args} set={update} />;
  },
};

export const LightAndDark: Story = {
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Themes>{() => <Demo args={args} set={update} />}</Themes>;
  },
};

/** Tablet width: the navbar is the icon rail and the aside has stepped aside. */
export const Tablet: Story = {
  args: { device: 'tab' },
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Demo args={args} set={update} />;
  },
};

/** Phone width with the drawer open (Esc or the scrim closes it). */
export const PhoneDrawerOpen: Story = {
  args: { device: 'phone', drawerOpen: true },
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Demo args={args} set={update} />;
  },
};
