import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Row, Themes } from '../../showcase/story-kit';
import { Link } from './link';

const meta = {
  title: 'Components/Link',
  component: Link,
  args: { children: '安装说明', href: '#install', variant: 'default' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'muted', 'external', 'arrow'] },
  },
} satisfies Meta<typeof Link>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Demo() {
  return (
    <Cell n="08" title="链接" en="Link" hint="悬停时金线从左往右画出；外链箭头往右上跳一下。">
      <p className="m-0 text-[13.5px] leading-[1.8] text-fg-muted">
        阅读<Link href="#install">安装说明</Link>后，可以去
        <Link variant="external" href="https://github.com" externalLabel="（在新标签页打开）">
          GitHub 仓库
        </Link>
        看源码，或者
        <Link variant="muted" href="#later">
          稍后再说
        </Link>
        。
      </p>
      <Row>
        <Link variant="arrow" href="#all">
          查看全部组件
        </Link>
      </Row>
    </Cell>
  );
}

/** Prototype card 08: default, external (↗), muted and arrow (→). */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** asChild: style a router link (any element that renders an <a>). */
export const AsChild: Story = {
  render: () => (
    <Link asChild variant="arrow">
      <a href="#router" data-router-link="">
        路由链接
      </a>
    </Link>
  ),
};
