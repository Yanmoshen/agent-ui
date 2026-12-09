import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Checkbox } from './checkbox';

const meta = {
  title: 'Components/Checkbox',
  component: Checkbox,
  args: { 'aria-label': '读文档' },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const Labeled = ({
  label,
  ...props
}: { label: string } & React.ComponentProps<typeof Checkbox>) => (
  <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] select-none has-disabled:cursor-not-allowed has-disabled:opacity-60">
    <Checkbox {...props} />
    {label}
  </label>
);

export const Overview: Story = {
  render: function Render() {
    const [tools, setTools] = useState({ read: true, write: true, mail: false });
    const all = Object.values(tools);
    const allState = all.every(Boolean) ? true : all.some(Boolean) ? 'indeterminate' : false;
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-4">
          <Labeled
            label="全部工具"
            checked={allState}
            onCheckedChange={(v) =>
              setTools({ read: v === true, write: v === true, mail: v === true })
            }
          />
        </div>
        <div className="flex flex-wrap gap-4">
          <Labeled
            label="读文档"
            checked={tools.read}
            onCheckedChange={(v) => setTools((t) => ({ ...t, read: v === true }))}
          />
          <Labeled
            label="写文档"
            checked={tools.write}
            onCheckedChange={(v) => setTools((t) => ({ ...t, write: v === true }))}
          />
          <Labeled
            label="发邮件"
            checked={tools.mail}
            onCheckedChange={(v) => setTools((t) => ({ ...t, mail: v === true }))}
          />
        </div>
        <div className="flex flex-wrap gap-4">
          <Labeled label="未选" />
          <Labeled label="已选" defaultChecked />
          <Labeled label="半选" checked="indeterminate" />
          <Labeled label="禁用" disabled />
          <Labeled label="禁用已选" disabled defaultChecked />
          <Labeled label="出错" aria-invalid />
        </div>
      </div>
    );
  },
};

export const Checked: Story = { args: { defaultChecked: true } };
export const Indeterminate: Story = { args: { checked: 'indeterminate' } };
export const Disabled: Story = { args: { disabled: true } };
