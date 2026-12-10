import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../button/button';
import { IconButton } from '../icon-button/icon-button';
import { ImageIcon, LinkIcon, UndoIcon } from '../icon/icon';
import { BoldIcon, CodeIcon, ItalicIcon, UnderlineIcon } from '../../showcase/nav-icons';
import { Cell, Lab, Themes } from '../../showcase/story-kit';
import { Tooltip, TooltipProvider } from './tooltip';

const meta = {
  title: 'Components/Tooltip',
  component: Tooltip,
  args: { content: '加粗', shortcut: 'Ctrl B', side: 'top', children: <span /> },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

const TOOLS: Array<[string, React.ReactNode, string?] | null> = [
  ['加粗', <BoldIcon key="b" />, 'Ctrl B'],
  ['斜体', <ItalicIcon key="i" />, 'Ctrl I'],
  ['下划线', <UnderlineIcon key="u" />, 'Ctrl U'],
  null,
  ['插入链接', <LinkIcon key="l" />, 'Ctrl L'],
  ['插入图片', <ImageIcon key="p" />],
  ['代码块', <CodeIcon key="c" />, 'Ctrl E'],
  null,
  ['撤销', <UndoIcon key="z" />, 'Ctrl Z'],
];

function Toolbar() {
  return (
    <TooltipProvider>
      <div className="inline-flex flex-wrap gap-[2px] rounded-[10px] bg-surface-2 p-[4px] shadow-inset">
        {TOOLS.map((t, i) =>
          t ? (
            <Tooltip key={t[0]} content={t[0]} shortcut={t[2]}>
              <IconButton aria-label={t[0]} size="sm">
                {t[1]}
              </IconButton>
            </Tooltip>
          ) : (
            <span key={i} aria-hidden="true" className="mx-[3px] my-[4px] w-px bg-hair-strong" />
          ),
        )}
      </div>
    </TooltipProvider>
  );
}

const SIDES = [
  ['top', '上', '在上面'],
  ['right', '右', '在右边'],
  ['bottom', '下', '在下面'],
  ['left', '左', '在左边'],
] as const;

function Demo() {
  return (
    <Cell
      n="13"
      title="悬停提示"
      en="Tooltip"
      hint="停半秒才出现；出现以后在相邻按钮之间移动，提示会直接滑过去，不用再等。可以带快捷键。四个方向都行。只有文字被截断时才提示全文。"
    >
      <Toolbar />
      <div className="mt-[14px] flex flex-col gap-[10px]">
        <Lab>四个方向</Lab>
        <TooltipProvider>
          <div className="flex flex-wrap gap-[8px]">
            {SIDES.map(([side, label, tip]) => (
              <Tooltip key={side} content={tip} side={side}>
                <Button variant="ghost" size="sm">
                  {label}
                </Button>
              </Tooltip>
            ))}
          </div>
        </TooltipProvider>
        <Lab>只在文字被截断时提示</Lab>
        <Tooltip content="设计稿-第三阶段-导航和弹层-最终版-真的最终版-v12.fig" truncatedOnly>
          <span
            tabIndex={0}
            className="block max-w-[220px] cursor-default truncate rounded-[8px] bg-surface-2 px-[10px] py-[6px] text-[12.5px] text-fg outline-none focus-visible:shadow-[0_0_0_2px_var(--color-focus)]"
          >
            设计稿-第三阶段-导航和弹层-最终版-真的最终版-v12.fig
          </span>
        </Tooltip>
      </div>
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <div className="p-[40px]">
      <Tooltip {...args}>
        <IconButton aria-label="加粗">
          <BoldIcon />
        </IconButton>
      </Tooltip>
    </div>
  ),
};

/** Prototype card 13: a toolbar (warm neighbors glide), four sides, truncated-only. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Open on load, with a shortcut. */
export const Open: Story = {
  render: () => (
    <div className="p-[48px]">
      <Tooltip content="加粗" shortcut="Ctrl B" defaultOpen>
        <IconButton aria-label="加粗">
          <BoldIcon />
        </IconButton>
      </Tooltip>
    </div>
  ),
};

export const OpenDark: Story = { ...Open, globals: { theme: 'dark' } };
