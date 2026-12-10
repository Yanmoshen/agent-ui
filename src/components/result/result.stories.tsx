import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { CopyButton } from '../copy-button/copy-button';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control/segmented-control';
import { Result, type ResultProps, type ResultStatus } from './result';

const meta = {
  title: 'Components/Result',
  component: Result,
  args: {
    status: 'success',
    title: '提交成功',
    description: '已经收到你的申请，审核结果会发到你的邮箱。',
  },
} satisfies Meta<typeof Result>;

export default meta;
type Story = StoryObj<typeof meta>;

const RESULTS: Record<ResultStatus, ResultProps> = {
  success: {
    status: 'success',
    title: '提交成功',
    description: '已经收到你的申请，审核结果会发到你的邮箱。',
    meta: [
      {
        label: '申请编号',
        value: (
          <>
            AU-20261210-0412
            <CopyButton
              value="AU-20261210-0412"
              iconOnly
              label="复制编号"
              copiedLabel="已复制"
              className="-my-1 size-6"
            />
          </>
        ),
      },
      { label: '预计完成', value: '2 小时内' },
    ],
    actions: (
      <>
        <Button size="sm">查看进度</Button>
        <Button size="sm" variant="ghost">
          返回首页
        </Button>
      </>
    ),
  },
  error: {
    status: 'error',
    title: '提交失败',
    description: '下面两项要改一下再提交：',
    reasons: ['身份证照片看不清', '手机号少了一位'],
    actions: (
      <>
        <Button size="sm">返回修改</Button>
        <Button size="sm" variant="ghost">
          联系客服
        </Button>
      </>
    ),
  },
  pending: {
    status: 'pending',
    title: '正在审核',
    description: '通常 2 小时内完成，好了会通知你。',
    steps: [
      { label: '已提交', state: 'done', meta: '14:02' },
      { label: '人工审核', state: 'current', meta: '进行中' },
      { label: '开通账号', state: 'todo' },
    ],
    actions: (
      <Button size="sm" variant="ghost">
        撤回申请
      </Button>
    ),
  },
  '404': {
    status: '404',
    title: '页面不见了',
    description: '链接可能已经失效，或者页面被挪走了。',
    actions: (
      <>
        <Button size="sm">回到首页</Button>
        <Button size="sm" variant="ghost">
          返回上一页
        </Button>
      </>
    ),
  },
};

function Demo({ initial = 'success' }: { initial?: ResultStatus }) {
  const [status, setStatus] = useState<ResultStatus>(initial);
  return (
    <Cell
      n="10"
      title="结果页"
      en="Result"
      hint="成功：金章弹出、打勾、撒一把金屑。失败：红章摇头，列出要改的地方。处理中：沙漏加转圈和进度节点。404：三个数字掉下来，悬停会歪头。"
    >
      <SegmentedControl
        aria-label="结果类型"
        size="sm"
        value={status}
        onValueChange={(v) => setStatus(v as ResultStatus)}
        className="mb-[14px]"
      >
        <SegmentedControlItem value="success">成功</SegmentedControlItem>
        <SegmentedControlItem value="error">失败</SegmentedControlItem>
        <SegmentedControlItem value="pending">处理中</SegmentedControlItem>
        <SegmentedControlItem value="404">404</SegmentedControlItem>
      </SegmentedControl>
      {/* a new key replays the entrance */}
      <Result key={status} className="min-h-[300px]" {...RESULTS[status]} />
    </Cell>
  );
}

export const Playground: Story = {};

/** Prototype card 10: success, error, pending and 404; switching replays the animation. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

export const Success: Story = { render: () => <Result {...RESULTS.success} /> };
export const Failure: Story = { render: () => <Result {...RESULTS.error} /> };
export const Pending: Story = { render: () => <Result {...RESULTS.pending} /> };
export const NotFound: Story = { render: () => <Result {...RESULTS['404']} /> };
