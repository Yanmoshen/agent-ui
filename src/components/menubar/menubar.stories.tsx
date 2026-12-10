import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { cn } from '../../lib/cn';
import {
  ClockIcon,
  CloseIcon,
  CopyIcon,
  PlusIcon,
  SearchIcon,
  UndoIcon,
  RedoIcon,
} from '../icon/icon';
import {
  BookIcon,
  CutIcon,
  ExportIcon,
  FileIcon,
  InfoIcon,
  KeyboardIcon,
  MaximizeIcon,
  MessageIcon,
  OpenIcon,
  PasteIcon,
  SaveIcon,
} from '../../showcase/nav-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from './menubar';

const meta = {
  title: 'Components/Menubar',
  component: Menubar,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Menubar>;

export default meta;
type Story = StoryObj<typeof meta>;

function Editor({ defaultValue }: { defaultValue?: string }) {
  const [grid, setGrid] = useState(true);
  const [ruler, setRuler] = useState(false);
  const [snap, setSnap] = useState(true);
  const [zoom, setZoom] = useState('100');
  const [out, setOut] = useState('这里是画布。');
  const run = (s: string) => () => setOut(`执行了：${s}`);
  const check = (label: string, set: (v: boolean) => void) => (v: boolean) => {
    set(v);
    setOut(`${label}：${v ? '开' : '关'}`);
  };
  return (
    <>
      <Menubar defaultValue={defaultValue}>
        <MenubarMenu value="file">
          <MenubarTrigger>文件</MenubarTrigger>
          <MenubarContent>
            <MenubarItem icon={<PlusIcon />} shortcut={['Ctrl', 'N']} onSelect={run('新建')}>
              新建
            </MenubarItem>
            <MenubarItem icon={<OpenIcon />} shortcut={['Ctrl', 'O']} onSelect={run('打开…')}>
              打开…
            </MenubarItem>
            <MenubarSub>
              <MenubarSubTrigger icon={<ClockIcon />}>最近打开</MenubarSubTrigger>
              <MenubarSubContent>
                {['设计稿.fig', '预算表.xlsx', '会议纪要.docx'].map((f) => (
                  <MenubarItem key={f} icon={<FileIcon />} onSelect={run(f)}>
                    {f}
                  </MenubarItem>
                ))}
              </MenubarSubContent>
            </MenubarSub>
            <MenubarSeparator />
            <MenubarItem icon={<SaveIcon />} shortcut={['Ctrl', 'S']} onSelect={run('保存')}>
              保存
            </MenubarItem>
            <MenubarSub>
              <MenubarSubTrigger icon={<ExportIcon />}>导出为</MenubarSubTrigger>
              <MenubarSubContent>
                {['PDF', 'PNG', 'SVG'].map((f) => (
                  <MenubarItem key={f} onSelect={run(`导出为 ${f}`)}>
                    {f}
                  </MenubarItem>
                ))}
              </MenubarSubContent>
            </MenubarSub>
            <MenubarSeparator />
            <MenubarItem icon={<CloseIcon />} shortcut={['Ctrl', 'W']} onSelect={run('关闭')}>
              关闭
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu value="edit">
          <MenubarTrigger>编辑</MenubarTrigger>
          <MenubarContent>
            <MenubarItem icon={<UndoIcon />} shortcut={['Ctrl', 'Z']} onSelect={run('撤销')}>
              撤销
            </MenubarItem>
            <MenubarItem icon={<RedoIcon />} shortcut={['Ctrl', 'Y']} disabled>
              重做
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem icon={<CutIcon />} shortcut={['Ctrl', 'X']} onSelect={run('剪切')}>
              剪切
            </MenubarItem>
            <MenubarItem icon={<CopyIcon />} shortcut={['Ctrl', 'C']} onSelect={run('复制')}>
              复制
            </MenubarItem>
            <MenubarItem icon={<PasteIcon />} shortcut={['Ctrl', 'V']} onSelect={run('粘贴')}>
              粘贴
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem icon={<SearchIcon />} shortcut={['Ctrl', 'F']} onSelect={run('查找')}>
              查找
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu value="view">
          <MenubarTrigger>视图</MenubarTrigger>
          <MenubarContent>
            <MenubarCheckboxItem checked={grid} onCheckedChange={check('显示网格', setGrid)}>
              显示网格
            </MenubarCheckboxItem>
            <MenubarCheckboxItem checked={ruler} onCheckedChange={check('显示标尺', setRuler)}>
              显示标尺
            </MenubarCheckboxItem>
            <MenubarCheckboxItem checked={snap} onCheckedChange={check('吸附到网格', setSnap)}>
              吸附到网格
            </MenubarCheckboxItem>
            <MenubarSeparator />
            <MenubarLabel>缩放</MenubarLabel>
            <MenubarRadioGroup
              value={zoom}
              onValueChange={(z) => {
                setZoom(z);
                setOut(`缩放到 ${z}%`);
              }}
            >
              <MenubarRadioItem value="50">50%</MenubarRadioItem>
              <MenubarRadioItem value="100">100%</MenubarRadioItem>
              <MenubarRadioItem value="200">200%</MenubarRadioItem>
            </MenubarRadioGroup>
            <MenubarSeparator />
            <MenubarItem icon={<MaximizeIcon />} shortcut={['F11']} onSelect={run('全屏')}>
              全屏
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu value="help">
          <MenubarTrigger>帮助</MenubarTrigger>
          <MenubarContent>
            <MenubarItem icon={<KeyboardIcon />} shortcut={['Ctrl', '/']} onSelect={run('快捷键')}>
              快捷键
            </MenubarItem>
            <MenubarItem icon={<BookIcon />} onSelect={run('文档')}>
              文档
            </MenubarItem>
            <MenubarItem icon={<MessageIcon />} onSelect={run('反馈问题')}>
              反馈问题
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem icon={<InfoIcon />} onSelect={run('关于 agent-ui')}>
              关于 agent-ui
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
      {/* the canvas follows the View checks: grid, ruler and zoom */}
      <div
        className={cn(
          'relative mt-[10px] h-[96px] overflow-hidden rounded-[10px] bg-field px-[14px] py-[12px] text-[12.5px] text-fg-muted shadow-field',
          grid &&
            '[background-image:linear-gradient(var(--color-hair)_1px,transparent_1px),linear-gradient(90deg,var(--color-hair)_1px,transparent_1px)] [background-size:16px_16px]',
          ruler && 'pt-[22px]',
        )}
      >
        {ruler ? (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[12px] bg-surface-2 [background-image:linear-gradient(90deg,var(--color-hair-bold)_1px,transparent_1px)] [background-size:8px_100%]"
          />
        ) : null}
        <div style={{ fontSize: `${12.5 * (Number(zoom) / 100)}px` }}>
          <b className="text-fg">未命名文档</b>
          <br />
          <span>{out}</span>
        </div>
      </div>
    </>
  );
}

function Demo() {
  return (
    <Cell
      n="07"
      title="菜单栏"
      en="Menubar"
      hint="像桌面软件那样。点开一个以后，鼠标划到旁边直接切换，不用再点；菜单里按 ← → 换到相邻的菜单。“视图”里的勾选会真的改下面的画布。"
    >
      <Editor />
    </Cell>
  );
}

export const Playground: Story = { render: () => <Editor /> };

/** Prototype card 07: the View checks change the canvas below. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** The View menu, open on load. */
export const Open: Story = {
  render: () => (
    <div className="min-h-[420px] max-w-[420px]">
      <Editor defaultValue="view" />
    </div>
  ),
};

export const OpenDark: Story = { ...Open, globals: { theme: 'dark' } };
