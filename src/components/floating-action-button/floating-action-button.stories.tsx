import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Themes } from '../../showcase/story-kit';
import { DocumentIcon, ImageIcon, TableIcon } from '../icon/icon';
import { FloatingActionButton, type FabAction } from './floating-action-button';

const actions: FabAction[] = [
  { label: '新建文档', icon: <DocumentIcon /> },
  { label: '新建表格', icon: <TableIcon /> },
  { label: '上传图片', icon: <ImageIcon /> },
];

const meta = {
  title: 'Components/FloatingActionButton',
  component: FloatingActionButton,
  args: { label: '新建', actions, wrapperClassName: 'absolute right-4 bottom-4' },
  argTypes: { actions: { control: false } },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof FloatingActionButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The prototype's dotted stand-in for a page; the FAB is placed inside it with wrapperClassName. */
const Zone = ({ children, tall }: { children: React.ReactNode; tall?: boolean }) => (
  <div
    data-slot="fab-zone"
    className={`${tall ? 'h-[230px]' : 'h-[170px]'} relative overflow-hidden rounded-[10px] bg-surface-2 bg-[repeating-linear-gradient(0deg,transparent_0_23px,var(--color-hair)_23px_24px)] shadow-inset`}
  >
    {children}
  </div>
);

function Demo({ open }: { open?: boolean }) {
  return (
    <Cell
      n="04"
      title="浮动按钮"
      en="FloatingActionButton"
      hint="悬停时展开文字；点一下，加号转成叉，三个小按钮弹出。"
      className="w-[380px] max-w-full"
    >
      <Zone>
        <FloatingActionButton
          label="新建"
          actions={actions}
          defaultOpen={open}
          wrapperClassName="absolute right-4 bottom-4"
        />
      </Zone>
    </Cell>
  );
}

/** Prototype card 04. Hover to slide the label out; click to fan out the actions; Esc closes. */
export const Overview: Story = { render: () => <Demo /> };

/** Open: the actions sit on a 74px quarter circle, 16px apart, never touching the FAB. */
export const Open: Story = { render: () => <Demo open /> };

export const LightAndDark: Story = {
  render: () => <Themes>{() => <Demo open />}</Themes>,
};

/** Without actions it is a plain button (onClick). */
export const SingleAction: Story = {
  render: () => (
    <Zone>
      <FloatingActionButton label="写邮件" wrapperClassName="absolute right-4 bottom-4" />
    </Zone>
  ),
};

/** Four actions: the radius grows so neighbours keep their gap. */
export const FourActions: Story = {
  render: () => (
    <div className="w-[380px] max-w-full">
      <Zone tall>
        <FloatingActionButton
          label="新建"
          defaultOpen
          actions={[...actions, { label: '新建表单', icon: <DocumentIcon /> }]}
          wrapperClassName="absolute right-4 bottom-4"
        />
      </Zone>
    </div>
  ),
};
