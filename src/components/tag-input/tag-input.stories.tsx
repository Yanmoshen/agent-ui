import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { TagInput } from './tag-input';

const meta = {
  title: 'Components/TagInput',
  component: TagInput,
  args: { placeholder: '输入后回车', 'aria-label': '关键词', defaultValue: ['设计令牌', '烫金'] },
} satisfies Meta<typeof TagInput>;

export default meta;
type Story = StoryObj<typeof meta>;

const MAX = 8;

function Demo() {
  const [tags, setTags] = useState(['设计令牌', '烫金']);
  const [note, setNote] = useState<string | null>(null);
  return (
    <Cell
      n="06"
      title="标签输入"
      en="TagInput"
      hint="回车或逗号添加；输入框为空时按退格先选中最后一个，再按一次删掉；重复的会抖一下提醒；粘贴“a,b,c”会一次拆成三个。"
    >
      <span className="mb-[6px] block text-[12px] font-[550]">关键词</span>
      <TagInput
        aria-label="关键词"
        placeholder="输入后回车"
        value={tags}
        onValueChange={(t) => {
          setTags(t);
          setNote(null);
        }}
        max={MAX}
        removeLabel={(t) => `移除 ${t}`}
        onReject={(t, why) =>
          setNote(
            why === 'duplicate' ? `“${t}”已经有了` : why === 'max' ? `已经满 ${MAX} 个了` : '',
          )
        }
      />
      <div className="mt-[5px] h-[18px] text-[11.5px] text-fg-muted">
        {note ?? (tags.length >= MAX ? `已经满 ${MAX} 个了` : `还能加 ${MAX - tags.length} 个`)}
      </div>
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-[340px]">
      <TagInput {...args} />
    </div>
  ),
};

/** Prototype card 06. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** `validate`: only lower-case words; anything else shakes the field. */
export const Validate: Story = {
  render: () => (
    <div className="max-w-[340px]">
      <TagInput
        aria-label="标签"
        placeholder="只接受小写英文"
        validate={(t) => /^[a-z]+$/.test(t)}
        removeLabel={(t) => `移除 ${t}`}
      />
    </div>
  ),
};
