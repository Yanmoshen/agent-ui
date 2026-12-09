import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Row, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { BellIcon, ChatIcon, MailIcon } from '../icon/icon';
import { IconButton } from '../icon-button/icon-button';
import { Badge } from './badge';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  args: { count: 3, max: 99, showZero: false, tone: 'danger' },
  argTypes: { tone: { control: 'inline-radio', options: ['danger', 'gold', 'soft'] } },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Badge {...args}>
      <IconButton aria-label="通知">
        <BellIcon />
      </IconButton>
    </Badge>
  ),
};

function Demo() {
  const [n, setN] = useState([3, 12, 120, 7]);
  return (
    <Cell
      n="18"
      title="数字角标"
      en="Badge"
      hint="挂在图标右上角的数字；数字变化时滚动换位并弹一下，超过 99 显示 99+。"
    >
      <Row className="gap-[22px] pt-[6px]">
        <Badge count={n[0]!} label={`${n[0]} 条通知`}>
          <IconButton aria-label="通知">
            <BellIcon />
          </IconButton>
        </Badge>
        <Badge count={n[1]!} tone="gold" label={`${n[1]} 封邮件`}>
          <IconButton aria-label="邮件">
            <MailIcon />
          </IconButton>
        </Badge>
        <Badge count={n[2]!} label={`${n[2]} 条消息`}>
          <IconButton aria-label="消息">
            <ChatIcon />
          </IconButton>
        </Badge>
        <span className="inline-flex items-center gap-[6px] text-[13px]">
          待办 <Badge count={n[3]!} showZero />
        </span>
      </Row>
      <Row>
        <Button variant="soft" size="sm" onClick={() => setN((a) => a.map((x) => x + 1))}>
          +1
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setN([0, 0, 0, 0])}>
          清零
        </Button>
      </Row>
    </Cell>
  );
}

/** Prototype card 18. +1 rolls the digits and bumps; 清零 hides the corner badges (the inline one has showZero). */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };
