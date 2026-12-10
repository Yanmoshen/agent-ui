import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../button/button';
import { Kbd } from '../kbd/kbd';
import { Cell, Themes } from '../../showcase/story-kit';
import { CommandPalette } from './command-palette';
import { CMD_LABELS, commandGroups, commandPages } from '../../showcase/command-data';

const meta = {
  title: 'Components/CommandPalette',
  component: CommandPalette,
  args: { groups: commandGroups(), pages: commandPages(), labels: CMD_LABELS },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo({ hotkey = false }: { hotkey?: boolean }) {
  const [open, setOpen] = useState(false);
  const [out, setOut] = useState('');
  return (
    <Cell
      n="08"
      title="命令面板"
      en="CommandPalette"
      hint="按 Ctrl + K 打开。输入时模糊匹配，中文、英文、拼音首字母都行（试试 jdt 或 hk），匹配到的字会标金。“切换主题…”能进入下一层，退格返回。列表高度固定，结果变多变少都不跳。"
    >
      <div className="flex flex-wrap items-center gap-[10px]">
        <Button onClick={() => setOpen(true)}>打开命令面板</Button>
        {hotkey ? (
          <span className="inline-flex gap-[3px]">
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </span>
        ) : null}
      </div>
      <p className="m-0 mt-3 min-h-[19px] text-[12px] text-fg-muted">{out}</p>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        hotkey={hotkey}
        groups={commandGroups()}
        pages={commandPages((t) =>
          setOut(`主题：${{ light: '亮色', dark: '暗色', system: '跟随系统' }[t]}`),
        )}
        labels={CMD_LABELS}
        onSelect={(item) => {
          if (!item.onSelect) setOut(`执行了：${item.label}`);
        }}
      />
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => <CommandPalette {...args} hotkey />,
};

/** Prototype card 08. Ctrl/⌘ K toggles it here (opt-in through `hotkey`). */
export const Overview: Story = { render: () => <Demo hotkey /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Open on load. */
export const Open: Story = { args: { defaultOpen: true } };

export const OpenDark: Story = { ...Open, globals: { theme: 'dark' } };
