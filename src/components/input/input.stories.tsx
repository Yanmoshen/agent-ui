import type { Meta, StoryObj } from '@storybook/react-vite';
import { AtSign, Search } from 'lucide-react';
import { Input } from './input';

const meta = {
  title: 'Components/Input',
  component: Input,
  args: { placeholder: '搜索…' },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
  decorators: [(Story) => <div className="max-w-sm">{Story()}</div>],
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="flex flex-col gap-1.5">
    <span className="text-xs font-[550]">{label}</span>
    {children}
  </label>
);

export const Overview: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Field label="名称">
        <Input defaultValue="周报助手" />
      </Field>
      <Field label="占位文字">
        <Input placeholder="给智能体起个名字" />
      </Field>
      <Field label="搜索（前置图标 + 快捷键）">
        <Input startIcon={<Search />} shortcut="⌘K" placeholder="搜索…" />
      </Field>
      <Field label="后置图标">
        <Input endIcon={<AtSign />} placeholder="邮箱前缀" />
      </Field>
      <Field label="尺寸 sm / md / lg">
        <div className="flex flex-col gap-2">
          <Input size="sm" placeholder="Small" />
          <Input size="md" placeholder="Medium" />
          <Input size="lg" placeholder="Large" />
        </div>
      </Field>
      <Field label="出错">
        <Input aria-invalid defaultValue="name with spaces" />
      </Field>
      <Field label="禁用">
        <Input disabled defaultValue="不可编辑" />
      </Field>
      <Field label="只读">
        <Input readOnly defaultValue="agent_8f2c1d" />
      </Field>
    </div>
  ),
};

export const SearchWithShortcut: Story = {
  args: { startIcon: <Search />, shortcut: '⌘K', className: 'w-[210px]' },
};

export const Focused: Story = { args: { autoFocus: true, defaultValue: '周报助手' } };
export const Invalid: Story = { args: { 'aria-invalid': true, defaultValue: 'oops' } };
export const Disabled: Story = { args: { disabled: true, defaultValue: '不可编辑' } };
