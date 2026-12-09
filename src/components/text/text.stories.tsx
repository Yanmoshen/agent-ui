import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { Em, InlineCode, Numeric, Strike, Strong, Text } from './text';

const meta = {
  title: 'Components/Text',
  component: Text,
  args: { children: '组件库的默认正文是 14 像素，行高 1.75，长段落读起来不累。', size: 'body' },
  argTypes: {
    size: { control: 'inline-radio', options: ['body', 'small'] },
    tone: { control: 'inline-radio', options: ['default', 'muted', 'faint'] },
  },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A counter that changes every second; tabular figures keep its width fixed. */
function Ticker({ live }: { live: boolean }) {
  const [v, setV] = useState(12480);
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setV((n) => n + ((n * 7) % 37)), 1000);
    return () => clearInterval(t);
  }, [live]);
  return (
    <Numeric className="text-[22px] font-semibold tracking-[-0.01em]">
      {v.toLocaleString('en-US', { minimumFractionDigits: 2 })}
    </Numeric>
  );
}

function Demo({ live = true }: { live?: boolean }) {
  return (
    <Cell
      n="15"
      title="正文"
      en="Text"
      hint="正文、小字、强调、删除线、行内代码；数字等宽，变化时不跳。"
    >
      <Text>组件库的默认正文是 14 像素，行高 1.75，长段落读起来不累。</Text>
      <Text size="small" className="mt-[6px]">
        小字用于说明和辅助信息，颜色更淡。
      </Text>
      <div className="mt-[10px] flex flex-wrap items-baseline gap-[16px] text-[13px]">
        <Strong>加粗</Strong>
        <Em>强调</Em>
        <Strike>删除线</Strike>
        <InlineCode>inline code</InlineCode>
      </div>
      <div className="mt-[10px] flex flex-wrap items-baseline gap-[16px]">
        <Ticker live={live} />
        <Text as="span" size="small">
          本月调用次数（每秒在变，宽度不变）
        </Text>
      </div>
    </Cell>
  );
}

/** Prototype card 15. The counter ticks every second without shifting the text after it. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo live={false} />}</Themes> };
