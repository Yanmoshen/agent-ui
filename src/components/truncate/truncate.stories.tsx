import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Themes } from '../../showcase/story-kit';
import { Truncate } from './truncate';

const LONG =
  '烫金组件库的每个组件都按同一套设计令牌来做：主色是烫金渐变，圆角 8 像素，按钮不带边框，层级只靠底色深浅区分。卡片用发丝线加多层柔影，输入框微微下沉，背景有金色光晕和细颗粒。所有动效都遵守系统的“减少动态效果”设置，开着时只保留能看懂的静止画面。';
const PATH = 'D:\\agent-ui\\src\\components\\status-glyph\\parts\\bottle.tsx';

const meta = {
  title: 'Components/Truncate',
  component: Truncate,
  args: { children: LONG, lines: 2, expandable: true },
  decorators: [(Story) => <div className="max-w-sm">{Story()}</div>],
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const Playground: Story = {
  render: (args) => <Truncate {...args}>{LONG}</Truncate>,
};

function Demo({ expanded }: { expanded?: boolean }) {
  return (
    <Cell
      n="16"
      title="文字截断和展开"
      en="Truncate"
      hint="多行截断，点“展开”平滑展开；长路径从中间省略，悬停看全名。没有渐隐条挡字。"
      className="w-[380px] max-w-full"
    >
      <Truncate
        lines={2}
        expandable
        defaultExpanded={expanded}
        expandLabel="展开"
        collapseLabel="收起"
        className="text-[13.5px] leading-[1.75] text-fg"
      >
        {LONG}
      </Truncate>
      <div className="mt-[12px] mb-[6px] text-[11px] text-fg-faint">中间省略</div>
      <div className="flex min-w-0 rounded-control bg-surface-2 px-[10px] py-[7px] font-aui-mono text-[12.5px] text-fg-muted">
        <Truncate mode="middle" className="[&>.aui-mid-tail]:text-fg">
          {PATH}
        </Truncate>
      </div>
    </Cell>
  );
}

/** Prototype card 16. 展开 animates the height open; hover the path for its full name. */
export const Overview: Story = { render: () => <Demo /> };

export const Expanded: Story = { render: () => <Demo expanded /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Three lines, default English labels; short text gets no toggle. */
export const Lines: Story = {
  render: () => (
    <div className="flex flex-col gap-[24px] text-[14px]">
      <Truncate lines={3} expandable>
        {LONG + LONG}
      </Truncate>
      <Truncate lines={3} expandable>
        短文本不显示展开按钮。
      </Truncate>
    </div>
  ),
};
