import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../button/button';
import { Textarea } from './textarea';

const meta = {
  title: 'Components/Textarea',
  component: Textarea,
  args: { placeholder: '描述这个智能体要做什么…（按回车换行试试）', minRows: 3, maxRows: 8 },
  argTypes: {
    minRows: { control: { type: 'number', min: 1, max: 20 } },
    maxRows: { control: { type: 'number', min: 1, max: 30 } },
  },
  decorators: [(Story) => <div className="max-w-sm">{Story()}</div>],
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

const LONG =
  '每天早上 9 点读取团队周报，整理成三条要点发到群里。\n遇到数字要核对来源，拿不准的标出来。\n语气简洁，不用客套话。\n周五额外做一份本周回顾。\n节假日暂停。\n如果周报缺了某个组，提醒组长补交。\n发完后在表格里记一笔。\n每月 1 号汇总上个月的要点。\n汇总里按项目分组。';

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="flex flex-col gap-1.5">
    <span className="text-xs font-[550]">{label}</span>
    {children}
  </label>
);

/** Starts at 3 rows, grows to 8, then scrolls inside. Enter flashes a gold return mark. */
export const Default: Story = {};

export const CustomRows: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      <Field label="minRows 1 · maxRows 4">
        <Textarea {...args} minRows={1} maxRows={4} placeholder="一行起步，最多 4 行" />
      </Field>
      <Field label="minRows 2 · maxRows 12">
        <Textarea {...args} minRows={2} maxRows={12} placeholder="两行起步，最多 12 行" />
      </Field>
    </div>
  ),
};

export const Controlled: Story = {
  render: function Render(args) {
    const [value, setValue] = useState('');
    return (
      <div className="flex flex-col gap-2">
        <Field label={`受控 · ${value.length} 字`}>
          <Textarea {...args} value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <div className="flex gap-2">
          <Button size="sm" variant="soft" onClick={() => setValue(LONG)}>
            填入长文
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setValue('')}>
            清空
          </Button>
        </div>
      </div>
    );
  },
};

export const Invalid: Story = { args: { 'aria-invalid': true, defaultValue: '太短' } };

export const Disabled: Story = { args: { disabled: true, defaultValue: '不可编辑' } };

/** The theme is fixed to dark on this stage, whatever the toolbar says. */
export const DarkTheme: Story = {
  render: (args) => (
    <div className="dark flex flex-col gap-4 rounded-card bg-page p-4 text-fg">
      <Field label="提示词">
        <Textarea {...args} defaultValue="每周五下午汇总本周会议纪要和任务进展，生成一页周报。" />
      </Field>
      <Field label="出错">
        <Textarea {...args} aria-invalid defaultValue="太短" />
      </Field>
    </div>
  ),
};
