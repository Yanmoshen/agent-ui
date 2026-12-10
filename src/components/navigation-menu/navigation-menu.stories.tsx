import type { Meta, StoryObj } from '@storybook/react-vite';
import { DocumentIcon, LinkIcon, SparkleIcon } from '../icon/icon';
import {
  BookIcon,
  GridIcon,
  LayersIcon,
  ListIcon,
  PaletteIcon,
  SliderIcon,
} from '../../showcase/nav-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuFeatured,
  NavigationMenuGrid,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from './navigation-menu';

const meta = {
  title: 'Components/NavigationMenu',
  component: NavigationMenu,
  args: { maxWidth: 400 },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof NavigationMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

const stop = (e: React.MouseEvent) => e.preventDefault();

function Site(props: React.ComponentProps<typeof NavigationMenu>) {
  return (
    <NavigationMenu aria-label="网站" {...props}>
      <NavigationMenuList>
        <NavigationMenuItem value="product">
          <NavigationMenuTrigger>产品</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuGrid columns={2}>
              <NavigationMenuLink
                href="#"
                onClick={stop}
                icon={<GridIcon />}
                title="组件库"
                description="259 个组件，开箱即用"
              />
              <NavigationMenuLink
                href="#"
                onClick={stop}
                icon={<PaletteIcon />}
                title="主题编辑器"
                description="调颜色、圆角和光影"
              />
              <NavigationMenuLink
                href="#"
                onClick={stop}
                icon={<SparkleIcon />}
                title="图标集"
                description="烫金线性图标"
              />
              <NavigationMenuLink
                href="#"
                onClick={stop}
                icon={<LayersIcon />}
                title="设计资源"
                description="设计稿和配色表"
              />
            </NavigationMenuGrid>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="components">
          <NavigationMenuTrigger>组件</NavigationMenuTrigger>
          <NavigationMenuContent>
            <div className="grid grid-cols-[132px_minmax(0,1fr)] gap-[8px]">
              <NavigationMenuFeatured
                href="#"
                onClick={stop}
                kicker="2.0"
                title="反馈和导航上线"
                description="看看新组件 →"
              />
              <NavigationMenuGrid>
                <NavigationMenuLink
                  href="#"
                  onClick={stop}
                  icon={<GridIcon />}
                  title="基础"
                  description="按钮、图标、文字"
                />
                <NavigationMenuLink
                  href="#"
                  onClick={stop}
                  icon={<SliderIcon />}
                  title="表单"
                  description="输入、选择、校验"
                />
                <NavigationMenuLink
                  href="#"
                  onClick={stop}
                  icon={<ListIcon />}
                  title="图表"
                  description="SVG 加 D3 自己画"
                />
              </NavigationMenuGrid>
            </div>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="resources">
          <NavigationMenuTrigger>资源</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuGrid>
              <NavigationMenuLink
                href="#"
                onClick={stop}
                icon={<BookIcon />}
                title="文档"
                description="从安装到上线"
              />
              <NavigationMenuLink
                href="#"
                onClick={stop}
                icon={<DocumentIcon />}
                title="源码"
                description="以后开源"
              />
            </NavigationMenuGrid>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#" onClick={stop}>
            定价
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

function Demo() {
  return (
    <Cell
      n="04"
      title="导航菜单"
      en="NavigationMenu"
      hint="网站顶部的大菜单。在几个栏目之间移动时，面板不关，而是整体滑过去并变形成新内容的大小，小尖角跟着走，内容从移动的方向滑入。Esc 关闭，↓ 进入面板。"
      className="min-h-[300px]"
    >
      <Site />
    </Cell>
  );
}

export const Playground: Story = { render: (args) => <Site {...args} /> };

/** Prototype card 04. Move between 产品 / 组件 / 资源: the panel morphs instead of closing. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = {
  render: () => <Themes>{() => <Demo />}</Themes>,
};

/** Open on load (the 组件 panel). */
export const Open: Story = {
  render: () => (
    <Cell className="min-h-[300px]">
      <Site defaultValue="components" />
    </Cell>
  ),
};

export const OpenDark: Story = { ...Open, globals: { theme: 'dark' } };

/** Plain bar links only, no panels. */
export const PlainLinks: Story = {
  render: () => (
    <NavigationMenu aria-label="链接">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuLink href="#" onClick={stop}>
            <LinkIcon /> 文档
          </NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#" onClick={stop}>
            博客
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  ),
};
