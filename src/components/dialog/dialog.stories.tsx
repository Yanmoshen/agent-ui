import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../button/button';
import { EditIcon } from '../icon/icon';
import { Input } from '../input/input';
import { Textarea } from '../textarea/textarea';
import { Cell, Themes } from '../../showcase/story-kit';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogProgress,
  DialogTitle,
  DialogTrigger,
} from './dialog';

const meta = {
  title: 'Components/Dialog',
  component: Dialog,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function ProfileDialog({
  onSaved,
  defaultOpen,
}: {
  onSaved?: (name: string) => void;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  const [name, setName] = useState('林小满');
  const [bio, setBio] = useState('产品设计师，正在做一套烫金主题的组件库。');
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="soft" icon={<EditIcon />}>
          编辑资料
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader closeLabel="关闭">
          <DialogTitle>编辑资料</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className="flex items-center gap-[12px]">
            <span
              aria-hidden="true"
              className="grid size-[48px] place-items-center rounded-full bg-foil text-[18px] font-bold text-on-gold shadow-btn"
            >
              林
            </span>
            <Button variant="soft" size="sm">
              更换头像
            </Button>
            <Button variant="ghost" size="sm">
              移除
            </Button>
          </div>
          <label htmlFor="dlg-name" className="mt-[12px] mb-[6px] block text-[12px] font-[550]">
            昵称
          </label>
          <Input id="dlg-name" value={name} onChange={(e) => setName(e.target.value)} />
          <label htmlFor="dlg-bio" className="mt-[12px] mb-[6px] flex text-[12px] font-[550]">
            简介
            <span className="ml-auto font-aui-mono text-[11px] font-normal text-fg-faint tabular-nums">
              {bio.length}/60
            </span>
          </label>
          <Textarea
            id="dlg-bio"
            maxLength={60}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">取消</Button>
          </DialogClose>
          <Button
            loading={busy}
            onClick={async () => {
              setBusy(true);
              await wait(800);
              setBusy(false);
              setOpen(false);
              onSaved?.(name || '（没填昵称）');
            }}
          >
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const TERMS: Array<[string, string[]]> = [
  [
    '一、总则',
    [
      '欢迎使用 agent-ui。使用本组件库，即表示你同意以下条款。这些条款会随着版本更新，更新时会在更新日志里说明。',
      '本组件库可以用于个人和商业项目，开源以后会附带开源协议，届时以协议原文为准。',
    ],
  ],
  [
    '二、使用方式',
    [
      '你可以在自己的项目里自由使用、修改组件的样式和行为，也可以只挑其中几个组件使用。',
      '请不要把组件库原样打包后作为另一个组件库发布。',
    ],
  ],
  ['三、数据', ['组件库本身不收集任何数据，也不会联网。示例里出现的姓名、编号和金额都是虚构的。']],
  [
    '四、无障碍',
    [
      '我们尽量让每个组件都能用键盘操作、能被读屏软件读出来。如果你发现做得不好的地方，欢迎告诉我们。',
    ],
  ],
  [
    '五、动效',
    [
      '所有动效都是自己写的 CSS，没有使用第三方动画库。系统打开“减少动态效果”时，所有动画都会停止，但界面状态依然清楚。',
    ],
  ],
  ['六、变更', ['重大变更会提前在更新日志里预告，并提供迁移说明。', '读到这里，就可以点同意了。']],
];

function TermsDialog({ onAgree, defaultOpen }: { onAgree?: () => void; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  const [read, setRead] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setRead(false);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost">服务条款</Button>
      </DialogTrigger>
      <DialogContent width={500} aria-describedby={undefined}>
        <DialogHeader closeLabel="关闭">
          <DialogTitle>服务条款</DialogTitle>
        </DialogHeader>
        <DialogProgress />
        <DialogBody
          tabIndex={0}
          className="text-[12.5px] leading-[1.75] text-fg-muted"
          onReadProgress={(p) => {
            if (p > 98) setRead(true);
          }}
        >
          {TERMS.map(([h, ps], i) => (
            <section key={h}>
              <h5
                className={`${i ? 'mt-[12px]' : 'mt-0'} mb-[4px] text-[13px] font-semibold text-fg`}
              >
                {h}
              </h5>
              {ps.map((p) => (
                <p key={p} className="m-0 mb-[8px]">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </DialogBody>
        <DialogFooter>
          <small className="text-[12px] text-fg-faint">
            {read ? '读完了，可以同意' : '读到最后才能点同意'}
          </small>
          <span className="flex gap-[8px]">
            <DialogClose asChild>
              <Button variant="ghost">不同意</Button>
            </DialogClose>
            <Button
              disabled={!read}
              className={read ? 'aui-pop' : undefined}
              onClick={() => {
                setOpen(false);
                onAgree?.();
              }}
            >
              同意
            </Button>
          </span>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Demo() {
  const [out, setOut] = useState('');
  return (
    <Cell
      n="15"
      title="对话框"
      en="Dialog"
      hint="从你点的那个按钮“长”出来，关的时候缩回去。普通对话框点背景就能关（和要你做决定的确认框不同）。长内容的对话框顶部有阅读进度，读到最后才能点同意。"
    >
      <div className="flex flex-wrap items-center gap-[8px]">
        <ProfileDialog onSaved={(n) => setOut(`已保存：${n}`)} />
        <TermsDialog onAgree={() => setOut('已同意服务条款')} />
      </div>
      <p className="m-0 mt-3 min-h-[19px] text-[12px] text-fg-muted">{out}</p>
    </Cell>
  );
}

export const Playground: Story = { render: () => <ProfileDialog /> };

/** Prototype card 15: edit profile (save stays the same width while busy) and long terms. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Open on load: the profile form. */
export const Open: Story = { render: () => <ProfileDialog defaultOpen /> };

export const OpenDark: Story = { ...Open, globals: { theme: 'dark' } };

/** Open on load: the terms, with a reading-progress bar; 同意 unlocks at 98%. */
export const OpenTerms: Story = { render: () => <TermsDialog defaultOpen /> };
