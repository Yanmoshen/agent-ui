import type { Meta, StoryObj } from '@storybook/react-vite';
import { Textarea } from './textarea';

const meta = {
  title: 'Components/Textarea',
  component: Textarea,
  args: { placeholder: '描述这个智能体要做什么…' },
  decorators: [(Story) => <div className="max-w-sm">{Story()}</div>],
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Overview: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-[550]">提示词</span>
        <Textarea defaultValue="每周五下午汇总本周会议纪要和任务进展，生成一页周报。" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-[550]">占位文字</span>
        <Textarea placeholder="描述这个智能体要做什么…" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-[550]">出错</span>
        <Textarea aria-invalid defaultValue="太短" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-[550]">禁用</span>
        <Textarea disabled defaultValue="不可编辑" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-[550]">可调整高度（className 覆盖）</span>
        <Textarea className="resize-y" rows={5} placeholder="拖右下角调整高度" />
      </label>
    </div>
  ),
};

export const Focused: Story = { args: { autoFocus: true } };
export const Disabled: Story = { args: { disabled: true, defaultValue: '不可编辑' } };
