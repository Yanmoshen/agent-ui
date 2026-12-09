import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Row, Themes } from '../../showcase/story-kit';
import { Kbd, KbdGroup } from './kbd';

const meta = {
  title: 'Components/Kbd',
  component: Kbd,
  args: { children: 'K', variant: 'keycap', listen: 'k' },
  argTypes: { variant: { control: 'inline-radio', options: ['keycap', 'gold', 'subtle'] } },
} satisfies Meta<typeof Kbd>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const Line = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between border-b border-hair py-[7px] text-[13px] text-fg-muted last:border-b-0">
    {label}
    {children}
  </div>
);

function Demo() {
  return (
    <Cell
      n="11"
      title="快捷键标记"
      en="Kbd"
      hint="像真键帽，有厚度；在页面上按 K、Esc、Enter 或 Shift，对应的键帽会按下去。"
    >
      <Line label="打开命令面板">
        <KbdGroup>
          <Kbd listen="ctrl">Ctrl</Kbd>
          <Kbd variant="gold" listen="k">
            K
          </Kbd>
        </KbdGroup>
      </Line>
      <Line label="关闭弹窗">
        <Kbd listen="esc">Esc</Kbd>
      </Line>
      <Line label="发送">
        <Kbd listen="enter">↵</Kbd>
      </Line>
      <Line label="换行">
        <KbdGroup>
          <Kbd listen="shift">Shift</Kbd>
          <Kbd listen="enter">↵</Kbd>
        </KbdGroup>
      </Line>
    </Cell>
  );
}

/** Prototype card 11. Press Ctrl, K, Esc, Enter or Shift anywhere on the page. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** keycap, gold, and the flat subtle hint used inside Input. */
export const Variants: Story = {
  render: () => (
    <Row>
      <Kbd>Esc</Kbd>
      <Kbd variant="gold">K</Kbd>
      <Kbd variant="subtle">⌘K</Kbd>
      <KbdGroup>
        <Kbd>⌘</Kbd>
        <Kbd>Shift</Kbd>
        <Kbd variant="gold">P</Kbd>
      </KbdGroup>
    </Row>
  ),
};
