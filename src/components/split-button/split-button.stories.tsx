import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Row, Themes } from '../../showcase/story-kit';
import { ClockIcon, DocumentIcon, LinkIcon } from '../icon/icon';
import { SplitButton, SplitButtonItem, SplitButtonSeparator } from './split-button';

const publishMenu = (
  <>
    <SplitButtonItem icon={<ClockIcon />} shortcut="⌘T">
      定时发布
    </SplitButtonItem>
    <SplitButtonItem icon={<DocumentIcon />} shortcut="⌘S">
      存为草稿
    </SplitButtonItem>
    <SplitButtonItem icon={<LinkIcon />}>只生成链接</SplitButtonItem>
  </>
);

const exportMenu = (
  <>
    <SplitButtonItem>导出 PDF</SplitButtonItem>
    <SplitButtonItem>导出图片</SplitButtonItem>
    <SplitButtonSeparator />
    <SplitButtonItem>导出 CSV</SplitButtonItem>
  </>
);

const meta = {
  title: 'Components/SplitButton',
  component: SplitButton,
  args: { children: '发布', menu: publishMenu, menuLabel: '更多发布方式', variant: 'solid' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['solid', 'soft'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    menu: { control: false },
  },
} satisfies Meta<typeof SplitButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Demo({ open }: { open?: boolean }) {
  return (
    <Cell
      n="03"
      title="分体按钮"
      en="SplitButton"
      hint="左边点了直接执行，右边的小箭头展开更多做法。"
    >
      <Row className="pb-[120px]">
        <SplitButton menu={publishMenu} menuLabel="更多发布方式" defaultOpen={open}>
          发布
        </SplitButton>
        <SplitButton variant="soft" menu={exportMenu} menuLabel="导出格式">
          导出
        </SplitButton>
      </Row>
    </Cell>
  );
}

/** Prototype card 03. Click the caret: it turns over and the menu scales in from its corner. */
export const Overview: Story = { render: () => <Demo /> };

/** The menu open (Radix DropdownMenu: arrow keys, typeahead, Esc and outside click). */
export const MenuOpen: Story = { render: () => <Demo open /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

export const Sizes: Story = {
  render: () => (
    <Row>
      {(['sm', 'md', 'lg'] as const).map((s) => (
        <SplitButton key={s} size={s} menu={publishMenu} menuLabel="更多发布方式">
          发布
        </SplitButton>
      ))}
    </Row>
  ),
};
