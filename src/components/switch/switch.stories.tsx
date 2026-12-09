import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Switch } from './switch';

const meta = {
  title: 'Components/Switch',
  component: Switch,
  args: { 'aria-label': '联网搜索' },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const Option = ({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) => (
  <div className="flex max-w-xs items-center justify-between gap-3">
    <div>
      <b className="block text-[13px] font-[550]">{title}</b>
      <small className="text-xs text-fg-muted">{hint}</small>
    </div>
    {children}
  </div>
);

export const Overview: Story = {
  render: function Render() {
    const [web, setWeb] = useState(true);
    return (
      <div className="flex flex-col gap-4">
        <Option title="联网搜索" hint={web ? '允许查找公开网页' : '已关闭'}>
          <Switch aria-label="联网搜索" checked={web} onCheckedChange={setWeb} />
        </Option>
        <Option title="长期记忆" hint="记住之前的对话">
          <Switch aria-label="长期记忆" />
        </Option>
        <Option title="禁用（开）" hint="disabled + checked">
          <Switch aria-label="禁用开" disabled defaultChecked />
        </Option>
        <Option title="禁用（关）" hint="disabled">
          <Switch aria-label="禁用关" disabled />
        </Option>
      </div>
    );
  },
};

export const Checked: Story = { args: { defaultChecked: true } };
export const Disabled: Story = { args: { disabled: true } };
export const Focused: Story = { args: { autoFocus: true, defaultChecked: true } };
