import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { SaveLineIcon } from '../../showcase/feedback-icons';
import { Cell, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { Spinner, type SpinnerVariant } from './spinner';

const meta = {
  title: 'Components/Spinner',
  component: Spinner,
  args: { variant: 'ring', size: 'lg', label: '加载中' },
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

const VARIANTS: [SpinnerVariant, string][] = [
  ['ring', '金环'],
  ['dots', '三点'],
  ['bars', '音柱'],
  ['hourglass', '沙漏'],
  ['orbit', '轨道'],
];

/** The icon slot swaps to a spinner, then a check; the width never changes. */
function SaveButton() {
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const save = () => {
    if (state !== 'idle') return;
    setState('saving');
    timers.current.push(
      setTimeout(() => setState('saved'), 1400),
      setTimeout(() => setState('idle'), 2900),
    );
  };
  return (
    <Button
      icon={<SaveLineIcon />}
      loading={state === 'saving'}
      done={state === 'saved'}
      onClick={save}
    >
      保存
    </Button>
  );
}

const Sub = ({ children }: { children: React.ReactNode }) => (
  <span className="mt-4 mb-2 block text-[11px] text-fg-faint">{children}</span>
);

const Demo = () => (
  <Cell
    n="07"
    title="加载转圈"
    en="Spinner"
    hint="五种样式。沙漏里的金沙真的会往下流，流完翻个面接着流。按钮里转圈时，按钮宽度不变。"
  >
    <div className="grid grid-cols-5 gap-1.5">
      {VARIANTS.map(([v, name]) => (
        <figure
          key={v}
          className="m-0 flex h-[84px] flex-col items-center justify-center gap-[10px] rounded-[10px] bg-surface-2 text-[11px] text-fg-faint shadow-inset"
        >
          <div className="flex h-[30px] items-center justify-center">
            <Spinner variant={v} size={v === 'ring' ? 26 : 28} label="加载中" />
          </div>
          {name}
        </figure>
      ))}
    </div>
    <Sub>四个尺寸</Sub>
    <div className="flex items-center gap-4">
      <Spinner size="xs" />
      <Spinner size="md" />
      <Spinner size="lg" />
      <Spinner size="xl" />
    </div>
    <Sub>放在按钮里</Sub>
    <div className="flex flex-wrap items-center gap-2">
      <SaveButton />
      <span className="text-[12px] text-fg-muted">点一下：图标换成转圈，再变成打勾</span>
    </div>
  </Cell>
);

export const Playground: Story = {};

/** Prototype card 07: five styles, four sizes, and the save button's icon swap. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Button `loading` without an icon: the label fades under the spinner, same width. */
export const InButtons: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button loading>删除项目</Button>
      <Button variant="danger" loading>
        删除项目
      </Button>
      <Button variant="soft" loading>
        保存
      </Button>
      <Button variant="ghost" loading>
        保存
      </Button>
      <Button icon={<SaveLineIcon />} loading>
        保存
      </Button>
      <Button icon={<SaveLineIcon />} done>
        已保存
      </Button>
    </div>
  ),
};
