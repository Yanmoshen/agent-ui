import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { Switch } from '../switch/switch';
import { ScrollArea } from '../scroll-area/scroll-area';
import { Cell, Themes } from '../../showcase/story-kit';
import { AppHeader, AppHeaderBrand, AppHeaderNav, AppHeaderNavLink } from './app-header';

const meta = {
  title: 'Components/AppHeader',
  component: AppHeader,
  args: { hideOnScroll: true },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof AppHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

const FEATURES = [
  ['烫金主题', '从浅金到烫金的金箔渐变，渐变、高光、多层柔影。'],
  ['不跳的布局', '报错、加载、展开收起，内容都不会突然挤来挤去。'],
  ['动效都能关', '系统开了“减少动态效果”，所有动画都会停下来。'],
  ['键盘友好', '菜单、标签页、对话框都能只用键盘操作。'],
  ['259 个组件', '底座、效果、数据和其余四大类。'],
];

const stop = (e: React.MouseEvent) => e.preventDefault();

function Page({ hideOnScroll = true }: { hideOnScroll?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <ScrollArea
      className="h-[280px] rounded-[10px] bg-page shadow-[0_0_0_1px_var(--color-hair-strong)]"
      viewportRef={box}
      viewportProps={{ tabIndex: 0, 'aria-label': '示例页面' }}
    >
      <AppHeader target={box} hideOnScroll={hideOnScroll}>
        <AppHeaderBrand>agent-ui</AppHeaderBrand>
        <AppHeaderNav defaultValue="docs" label="主导航" className="ml-auto">
          <AppHeaderNavLink value="docs" href="#" onClick={stop}>
            文档
          </AppHeaderNavLink>
          <AppHeaderNavLink value="components" href="#" onClick={stop}>
            组件
          </AppHeaderNavLink>
          <AppHeaderNavLink value="blog" href="#" onClick={stop}>
            博客
          </AppHeaderNavLink>
        </AppHeaderNav>
        <span
          aria-hidden="true"
          className="grid size-[26px] flex-none place-items-center rounded-full bg-foil text-[11px] font-bold text-on-gold shadow-btn"
        >
          林
        </span>
      </AppHeader>
      {/* the header overlays the page; the page leaves room for it once */}
      <div className="pt-[var(--aui-header-h,56px)] pb-[2px]">
        <div className="px-[16px] pt-[22px] pb-[18px] text-center">
          <h4 className="m-0 mb-[6px] text-foil text-[30px]/[1.1] font-extrabold tracking-[-0.03em]">
            agent-ui
          </h4>
          <p className="m-0 text-[12.5px] text-fg-muted">有质感的通用 React 组件库</p>
        </div>
        {FEATURES.map(([t, d]) => (
          <div
            key={t}
            className="mx-[12px] mb-[10px] rounded-[10px] bg-surface p-[12px] text-[12.5px] text-fg-muted shadow-elev-1"
          >
            <b className="mb-[2px] block text-[13px] text-fg">{t}</b>
            {d}
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}

function Demo() {
  const [hide, setHide] = useState(true);
  return (
    <Cell
      n="12"
      title="顶栏"
      en="AppHeader"
      hint="在下面的小页面里滚动：一开始顶栏透明，滚下去以后变成磨砂玻璃、高度收矮；继续往下滚会藏起来，往回滚一点就出现。顶栏是盖在内容上的，变高变矮时正文不会跟着跳。"
    >
      <Page hideOnScroll={hide} />
      <label className="mt-[10px] flex items-center gap-[8px] text-[12.5px] text-fg-muted">
        <Switch checked={hide} onCheckedChange={setHide} />
        往下滚时自动藏起来
      </label>
    </Cell>
  );
}

export const Playground: Story = { render: (args) => <Page hideOnScroll={args.hideOnScroll} /> };

/** Prototype card 12: transparent at the top, frosted and shorter once scrolled. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };
