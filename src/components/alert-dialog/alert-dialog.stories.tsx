import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { PenIcon, TrashLineIcon } from '../../showcase/feedback-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { AlertDialog, AlertDialogContent, AlertDialogTrigger } from './alert-dialog';

const meta = {
  title: 'Components/AlertDialog',
  component: AlertDialogContent,
  args: { title: '有改动还没保存' },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof AlertDialogContent>;

export default meta;
type Story = StoryObj<typeof meta>;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function LeaveDialog({ onResult }: { onResult: (s: string) => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="soft">离开页面</Button>
      </AlertDialogTrigger>
      <AlertDialogContent
        icon={<PenIcon />}
        title="有改动还没保存"
        description="现在离开的话，刚才写的 3 处修改会丢掉。"
        cancelLabel="放弃修改"
        actionLabel="继续编辑"
        onCancel={() => onResult('选了：放弃修改')}
        onAction={() => onResult('选了：继续编辑')}
      />
    </AlertDialog>
  );
}

function DeleteDialog({
  onResult,
  defaultOpen,
}: {
  onResult: (s: string) => void;
  defaultOpen?: boolean;
}) {
  return (
    <AlertDialog defaultOpen={defaultOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="danger" icon={<TrashLineIcon />}>
          删除项目
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent
        tone="danger"
        icon={<TrashLineIcon />}
        title="删除项目 agent-ui？"
        description="项目里的 259 个组件、全部文档和截图都会一起删除，删除后不能恢复。"
        confirmText="agent-ui"
        confirmPrompt={
          <>
            请输入 <code>agent-ui</code> 确认
          </>
        }
        cancelLabel="取消"
        actionLabel="删除项目"
        onAction={async () => {
          await wait(900);
          onResult('项目已删除（演示，没有真的删）');
        }}
      />
    </AlertDialog>
  );
}

function Demo() {
  const [out, setOut] = useState('');
  return (
    <Cell
      n="03"
      title="确认框"
      en="AlertDialog"
      hint="背景磨砂虚化，框从下方弹起。点背景不会关（这是要你做决定的框），只会轻轻“顿”一下提醒你；Esc 或取消才关。危险操作要先输入名字才能点删除。"
    >
      <div className="flex flex-wrap items-center gap-2">
        <LeaveDialog onResult={setOut} />
        <DeleteDialog onResult={setOut} />
      </div>
      <p className="m-0 mt-3 min-h-[19px] text-[12px] text-fg-muted">{out}</p>
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="soft">打开</Button>
      </AlertDialogTrigger>
      <AlertDialogContent {...args} icon={<PenIcon />} />
    </AlertDialog>
  ),
};

/** Prototype card 03: a neutral "unsaved changes" dialog and a type-to-confirm delete. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Opens on load: the type-to-confirm delete (toolbar theme applies to the portal). */
export const OpenDanger: Story = {
  render: () => <DeleteDialog onResult={() => {}} defaultOpen />,
};

/** Opens on load: the neutral dialog. Focus starts on the action. */
export const OpenNeutral: Story = {
  render: () => (
    <AlertDialog defaultOpen>
      <AlertDialogContent
        icon={<PenIcon />}
        title="有改动还没保存"
        description="现在离开的话，刚才写的 3 处修改会丢掉。"
        cancelLabel="放弃修改"
        actionLabel="继续编辑"
      />
    </AlertDialog>
  ),
};

/** Same, dark theme. */
export const OpenDark: Story = {
  ...OpenDanger,
  globals: { theme: 'dark' },
};
