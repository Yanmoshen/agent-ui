import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { NumberInput } from './number-input';

const zh = { decrementLabel: '减少', incrementLabel: '增加' };

const meta = {
  title: 'Components/NumberInput',
  component: NumberInput,
  args: { defaultValue: 3, min: 1, max: 20, step: 1, 'aria-label': '份数', ...zh },
  argTypes: { variant: { control: 'inline-radio', options: ['split', 'stacked'] } },
} satisfies Meta<typeof NumberInput>;

export default meta;
type Story = StoryObj<typeof meta>;

const Lab = ({ children }: { children: React.ReactNode }) => (
  <span className="mb-[6px] block text-[12px] font-[550]">{children}</span>
);

function Demo() {
  return (
    <Cell
      n="07"
      title="数字输入"
      en="NumberInput"
      hint="没有浏览器自带的小上下箭头；数字变化时往上或往下滚一格；按住按钮会越加越快；到上下限时抖一下。键盘上下键、聚焦时滚轮也能调。"
    >
      <div className="flex flex-wrap items-start gap-[24px]">
        <div>
          <Lab>份数</Lab>
          <NumberInput aria-label="份数" defaultValue={3} min={1} max={20} {...zh} />
        </div>
        <div>
          <Lab>折扣</Lab>
          <NumberInput
            aria-label="折扣"
            variant="stacked"
            defaultValue={85}
            min={0}
            max={100}
            step={5}
            suffix="%"
            {...zh}
          />
        </div>
      </div>
    </Cell>
  );
}

export const Playground: Story = {};

/** Prototype card 07: split and stacked. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** `precision`, `format` and `parse`: money with thousands separators. */
export const Formatted: Story = {
  render: function Render() {
    const [v, setV] = useState<number | null>(12800);
    return (
      <div className="flex flex-col gap-2">
        <NumberInput
          aria-label="预算"
          value={v}
          onValueChange={setV}
          step={100}
          precision={2}
          min={0}
          format={(n) => n.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
          parse={(s) => Number(s.replace(/[^\d.-]/g, ''))}
          className="w-[200px]"
          {...zh}
        />
        <span className="text-xs text-fg-muted">value: {String(v)}</span>
      </div>
    );
  },
};
