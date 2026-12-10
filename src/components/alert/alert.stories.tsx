import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { BulbIcon, RefreshLineIcon } from '../../showcase/feedback-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { Alert } from './alert';

const meta = {
  title: 'Components/Alert',
  component: Alert,
  args: {
    tone: 'info',
    title: '数据每 5 分钟同步一次',
    description: '刚改的内容可能要稍等一会儿才会出现在报表里。',
    dismissible: true,
    dismissLabel: '关闭',
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

function Stack() {
  // bumping the key remounts the list, replaying the entrance
  const [round, setRound] = useState(0);
  return (
    <>
      <div key={round}>
        <Alert
          className="mb-2"
          tone="gold"
          title="新功能：烫金主题"
          description="在设置里打开“烫金”，所有按钮和进度条会换成金箔质感。"
          actions={
            <>
              <Button size="sm">去打开</Button>
              <Button size="sm" variant="ghost">
                以后再说
              </Button>
            </>
          }
          dismissible
          dismissLabel="关闭"
        />
        <Alert
          className="mb-2"
          tone="info"
          delay={70}
          title="数据每 5 分钟同步一次"
          description="刚改的内容可能要稍等一会儿才会出现在报表里。"
          dismissible
          dismissLabel="关闭"
        />
        <Alert
          className="mb-2"
          tone="success"
          delay={140}
          title="已保存"
          description="修改已经同步到所有设备。"
          dismissible
          dismissLabel="关闭"
        />
        <Alert
          className="mb-2"
          tone="warning"
          delay={210}
          title="存储空间快满了"
          description="已用 92%，满了以后新文件会上传失败。"
          actions={
            <Button size="sm" variant="soft">
              扩容
            </Button>
          }
          dismissible
          dismissLabel="关闭"
        />
        <Alert
          className="mb-2"
          tone="danger"
          delay={280}
          title="付款没有成功"
          description="银行卡余额不足，请换一张卡再试。"
          actions={
            <Button size="sm" variant="danger">
              换卡重试
            </Button>
          }
          dismissible
          dismissLabel="关闭"
        />
        <Alert
          className="mb-2"
          tone="gold"
          slim
          delay={350}
          icon={<BulbIcon />}
          title="小提示：按 Ctrl + K 可以快速搜索组件"
          dismissible
          dismissLabel="关闭"
        />
      </div>
      <Button
        size="sm"
        variant="ghost"
        className="mt-1"
        icon={<RefreshLineIcon />}
        onClick={() => setRound((n) => n + 1)}
      >
        重新显示
      </Button>
    </>
  );
}

const Demo = () => (
  <Cell
    n="01"
    title="提示条"
    en="Alert"
    hint="五种语气，靠图标方块和底色区分，不用彩色圆点。出现时图标会“画”出来，金色那条会扫过一道光；点 × 收起，下面的内容平滑上移。"
  >
    <Stack />
  </Cell>
);

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-[420px]">
      <Alert {...args} />
    </div>
  ),
};

/** Prototype card 01: five tones, actions, a slim tip, dismiss with a smooth collapse. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Controlled: the parent owns `open`. */
export const Controlled: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <div className="max-w-[420px]">
        <Alert
          className="mb-2"
          tone="warning"
          title="存储空间快满了"
          description="已用 92%。"
          dismissible
          dismissLabel="关闭"
          open={open}
          onOpenChange={setOpen}
        />
        <Button size="sm" variant="soft" onClick={() => setOpen(true)} disabled={open}>
          显示
        </Button>
      </div>
    );
  },
};
