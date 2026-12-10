import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../button/button';
import {
  CopyIcon,
  EditIcon,
  FolderIcon,
  LinkIcon,
  MailIcon,
  QrCodeIcon,
  SettingsIcon,
  ShareIcon,
  TrashIcon,
  UserIcon,
} from '../icon/icon';
import { LogoutIcon, PaletteIcon } from '../../showcase/nav-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  DropdownMenuUserHeader,
} from './dropdown-menu';

const meta = {
  title: 'Components/DropdownMenu',
  component: DropdownMenu,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof DropdownMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

function MoreMenu({
  onPick,
  defaultOpen,
}: {
  onPick?: (s: string) => void;
  defaultOpen?: boolean;
}) {
  const [grid, setGrid] = useState(true);
  const [ruler, setRuler] = useState(false);
  const pick = (s: string) => () => onPick?.(`选了：${s}`);
  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="soft">更多操作</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem icon={<EditIcon />} shortcut={['Ctrl', 'E']} onSelect={pick('编辑')}>
          编辑
        </DropdownMenuItem>
        <DropdownMenuItem icon={<CopyIcon />} shortcut={['Ctrl', 'D']} onSelect={pick('复制一份')}>
          复制一份
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger icon={<ShareIcon />}>分享</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem icon={<LinkIcon />} onSelect={pick('复制链接')}>
              复制链接
            </DropdownMenuItem>
            <DropdownMenuItem icon={<MailIcon />} onSelect={pick('发邮件')}>
              发邮件
            </DropdownMenuItem>
            <DropdownMenuItem icon={<QrCodeIcon />} onSelect={pick('生成二维码')}>
              生成二维码
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem icon={<FolderIcon />} disabled>
          移动到…
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>显示</DropdownMenuLabel>
        <DropdownMenuCheckboxItem
          checked={grid}
          onCheckedChange={(c) => {
            setGrid(c);
            onPick?.(`显示网格：${c ? '开' : '关'}`);
          }}
        >
          显示网格
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={ruler}
          onCheckedChange={(c) => {
            setRuler(c);
            onPick?.(`显示标尺：${c ? '开' : '关'}`);
          }}
        >
          显示标尺
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<TrashIcon />} danger shortcut={['Del']} onSelect={pick('删除')}>
          删除
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AccountMenu({
  theme,
  onTheme,
  onPick,
  defaultOpen,
}: {
  theme: string;
  onTheme: (t: string) => void;
  onPick?: (s: string) => void;
  defaultOpen?: boolean;
}) {
  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="我的账户"
          className="grid size-[34px] cursor-pointer place-items-center rounded-full border-0 bg-foil font-aui text-[13px] font-bold text-on-gold shadow-btn outline-none focus-visible:shadow-[0_0_0_3px_var(--color-focus)]"
        >
          林
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuUserHeader avatar="林" name="林小满" detail="lin@example.com" />
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<UserIcon />} onSelect={() => onPick?.('选了：个人资料')}>
          个人资料
        </DropdownMenuItem>
        <DropdownMenuItem
          icon={<SettingsIcon />}
          shortcut={['Ctrl', ',']}
          onSelect={() => onPick?.('选了：设置')}
        >
          设置
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger icon={<PaletteIcon />}>主题</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={theme} onValueChange={onTheme}>
              <DropdownMenuRadioItem value="light">亮色</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">暗色</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system">跟随系统</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<LogoutIcon />} danger onSelect={() => onPick?.('选了：退出登录')}>
          退出登录
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const THEME_NAME: Record<string, string> = { light: '亮色', dark: '暗色', system: '跟随系统' };

function Demo() {
  const [out, setOut] = useState('');
  return (
    <Cell
      n="05"
      title="下拉菜单"
      en="DropdownMenu"
      hint="从按钮的位置弹开。高亮块跟着鼠标滑动，危险项变成红色。有分组、快捷键、勾选项（勾是画出来的）、单选项（金珠）和子菜单，停一下或按 → 展开子菜单。"
    >
      <div className="flex items-center gap-[10px]">
        <MoreMenu onPick={setOut} />
      </div>
      <p className="m-0 mt-3 min-h-[19px] text-[12px] text-fg-muted">{out}</p>
    </Cell>
  );
}

/** The account menu's theme submenu really switches this card's theme. */
function AccountDemo() {
  const [theme, setTheme] = useState('light');
  const [out, setOut] = useState('');
  const dark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof matchMedia !== 'undefined' &&
      matchMedia('(prefers-color-scheme: dark)').matches);
  return (
    <div
      data-theme={dark ? 'dark' : 'light'}
      className={cn(dark ? 'dark' : 'light', 'max-w-[420px] rounded-card bg-page p-[16px] text-fg')}
    >
      <Cell
        title="账户菜单"
        en="DropdownMenu"
        hint="点右边的头像，在“主题”里切换，这张卡片会跟着换色。"
      >
        <div className="flex items-center justify-end gap-[10px]">
          <AccountMenu
            theme={theme}
            onTheme={(t) => {
              setTheme(t);
              setOut(`主题：${THEME_NAME[t]}`);
            }}
            onPick={setOut}
          />
        </div>
        <p className="m-0 mt-3 min-h-[19px] text-[12px] text-fg-muted">{out}</p>
      </Cell>
    </div>
  );
}

export const Playground: Story = { render: () => <MoreMenu /> };

/** Prototype card 05: groups, shortcuts, check and radio items, a submenu and a danger row. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Account menu: user header, and a theme submenu that switches the card's theme. */
export const Account: Story = { render: () => <AccountDemo /> };

/** Open on load. */
export const Open: Story = {
  render: () => (
    <div className="min-h-[380px]">
      <MoreMenu defaultOpen />
    </div>
  ),
};

export const OpenDark: Story = { ...Open, globals: { theme: 'dark' } };

/** The account menu, open on load. */
export const OpenAccount: Story = {
  render: () => (
    <div className="flex min-h-[300px] justify-end">
      <AccountMenu theme="light" onTheme={() => {}} defaultOpen />
    </div>
  ),
};
