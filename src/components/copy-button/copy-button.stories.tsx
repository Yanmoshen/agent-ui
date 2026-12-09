import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Lab, Row, Themes } from '../../showcase/story-kit';
import { CopyButton } from './copy-button';

const meta = {
  title: 'Components/CopyButton',
  component: CopyButton,
  args: { value: 'pnpm add agent-ui', label: '复制', copiedLabel: '已复制', timeout: 1600 },
} satisfies Meta<typeof CopyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Demo() {
  return (
    <Cell
      n="06"
      title="复制按钮"
      en="CopyButton"
      hint="点一下：图标画成对勾，字换成“已复制”，1.6 秒后还原。"
    >
      <div className="flex items-center gap-[8px] rounded-control bg-surface-2 py-[6px] pr-[6px] pl-[12px] font-aui-mono text-[13px] text-fg shadow-[var(--aui-inset),0_0_0_1px_var(--color-hair)]">
        <span className="text-ink select-none">$</span>
        <span className="flex-1">pnpm add agent-ui</span>
        <CopyButton value="pnpm add agent-ui" label="复制" copiedLabel="已复制" />
      </div>
      <Row className="mt-[12px]">
        <Lab>只有图标</Lab>
        <CopyButton
          value="https://agent-ui.dev"
          iconOnly
          variant="soft"
          size="md"
          label="复制链接"
          copiedLabel="已复制链接"
        />
      </Row>
    </Cell>
  );
}

/** Prototype card 06. Click: the icon draws a check, the label swaps, a small spark, then it resets. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Default English labels, a longer reset and an onCopy callback. */
export const Defaults: Story = {
  args: { label: undefined, copiedLabel: undefined, timeout: 3000 },
  render: (args) => <CopyButton {...args} onCopy={(v) => console.info('copied', v)} />,
};
