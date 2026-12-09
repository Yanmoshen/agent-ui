import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Themes } from '../../showcase/story-kit';
import { ImageIcon, LinkIcon, RedoIcon, UndoIcon } from '../icon/icon';
import { IconButton } from '../icon-button/icon-button';
import { Divider } from './divider';

const meta = {
  title: 'Components/Divider',
  component: Divider,
  args: { variant: 'hair', orientation: 'horizontal' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['hair', 'foil', 'label', 'ornament'] },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
  },
  decorators: [(Story) => <div className="max-w-sm">{Story()}</div>],
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = { args: { children: '或者' } };

function Demo() {
  return (
    <Cell
      n="12"
      title="分割线"
      en="Divider"
      hint="发丝线、烫金渐隐线、带字、带菱形饰（悬停会转），还有竖线。"
    >
      <div className="flex flex-col gap-[14px] py-[14px]">
        <Divider />
        <Divider variant="foil" />
        <Divider variant="label">或者</Divider>
        <Divider variant="ornament" />
      </div>
      <div className="inline-flex items-center gap-[4px] rounded-[10px] bg-surface-2 p-[4px]">
        <IconButton size="sm" aria-label="撤销">
          <UndoIcon />
        </IconButton>
        <IconButton size="sm" aria-label="重做">
          <RedoIcon />
        </IconButton>
        <Divider orientation="vertical" />
        <IconButton size="sm" aria-label="链接">
          <LinkIcon />
        </IconButton>
        <IconButton size="sm" aria-label="图片">
          <ImageIcon />
        </IconButton>
      </div>
    </Cell>
  );
}

/** Prototype card 12: hair, foil, label, ornament, and a vertical divider in a toolbar. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

export const Vertical: Story = {
  render: () => (
    <div className="flex h-[96px] items-stretch gap-[12px] text-[14px] text-fg-muted">
      左
      <Divider orientation="vertical" className="h-auto self-stretch" />
      中
      <Divider orientation="vertical" variant="foil" className="h-auto self-stretch" />
      右
      <Divider orientation="vertical" variant="ornament" />尾
    </div>
  ),
};
