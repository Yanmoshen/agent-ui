import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, Moon, Plus, Send, Trash2 } from 'lucide-react';
import { Button } from './button';

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: '新建智能体', variant: 'solid', size: 'md' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['solid', 'soft', 'ghost'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const variants = ['solid', 'soft', 'ghost'] as const;
const sizes = ['sm', 'md', 'lg'] as const;

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-wrap items-center gap-3">
    <span className="w-20 shrink-0 text-xs text-fg-faint">{label}</span>
    {children}
  </div>
);

/** Every variant, size and state on one page. */
export const Overview: Story = {
  render: () => (
    <div className="flex flex-col gap-5">
      {variants.map((variant) => (
        <Row key={variant} label={variant}>
          {sizes.map((size) => (
            <Button key={size} variant={variant} size={size}>
              <Plus />
              {size === 'sm' ? '小号' : size === 'md' ? '中号按钮' : '大号按钮'}
            </Button>
          ))}
          {sizes.map((size) => (
            <Button key={`i-${size}`} variant={variant} size={size} iconOnly aria-label="发送">
              <Send />
            </Button>
          ))}
          <Button variant={variant} loading>
            保存中
          </Button>
          <Button variant={variant} disabled>
            已禁用
          </Button>
        </Row>
      ))}
      <Row label="asChild">
        <Button asChild variant="soft">
          <a href="#docs">
            查看文档
            <ArrowRight />
          </a>
        </Button>
        <Button asChild variant="ghost">
          <a href="#docs">纯文字链接</a>
        </Button>
      </Row>
      <Row label="组合">
        <Button variant="ghost">取消</Button>
        <Button variant="soft">存为草稿</Button>
        <Button>创建</Button>
      </Row>
    </div>
  ),
};

export const Variants: Story = {
  render: (args) => (
    <div className="flex gap-3">
      <Button {...args} variant="solid">
        主要
      </Button>
      <Button {...args} variant="soft">
        柔和
      </Button>
      <Button {...args} variant="ghost">
        文字
      </Button>
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      <Button {...args} size="sm">
        Small
      </Button>
      <Button {...args} size="md">
        Medium
      </Button>
      <Button {...args} size="lg">
        Large
      </Button>
    </div>
  ),
};

export const IconOnly: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      <Button {...args} iconOnly aria-label="切换主题" variant="ghost">
        <Moon />
      </Button>
      <Button {...args} iconOnly aria-label="删除" variant="soft">
        <Trash2 />
      </Button>
      <Button {...args} iconOnly aria-label="发送" size="sm">
        <Send />
      </Button>
    </div>
  ),
};

export const Loading: Story = { args: { loading: true, children: '保存中' } };

export const Disabled: Story = { args: { disabled: true } };

export const AsChild: Story = {
  render: (args) => (
    <Button {...args} asChild>
      <a href="#upgrade">
        了解更多
        <ArrowRight />
      </a>
    </Button>
  ),
};

/** Tab to the buttons to see the focus-visible ring. */
export const FocusRing: Story = {
  render: () => (
    <div className="flex gap-3">
      <Button autoFocus>聚焦时显示光圈</Button>
      <Button variant="soft">柔和</Button>
      <Button variant="ghost">文字</Button>
    </div>
  ),
};
