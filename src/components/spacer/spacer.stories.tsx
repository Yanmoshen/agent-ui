import type { Meta, StoryObj } from '@storybook/react-vite';
import { Fragment } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { Spacer, spacingScale } from './spacer';

const meta = {
  title: 'Components/Spacer',
  component: Spacer,
  args: { size: 16, axis: 'y' },
  argTypes: {
    size: { control: 'inline-radio', options: [...spacingScale] },
    axis: { control: 'inline-radio', options: ['x', 'y'] },
  },
} satisfies Meta<typeof Spacer>;

export default meta;
type Story = StoryObj<typeof meta>;

const Block = () => (
  <span className="h-[26px] w-[34px] flex-none rounded-[6px] bg-soft shadow-[inset_0_0_0_1px_rgba(226,178,76,.35)]" />
);

/** A gap with its value: the bracket and number show when the row is hovered. */
const Gap = ({ size }: { size: (typeof spacingScale)[number] }) => (
  <span className="relative h-[26px] flex-none" style={{ width: size }}>
    <span className="absolute inset-x-0 inset-y-[9px] border-x border-gold bg-[linear-gradient(var(--color-gold),var(--color-gold))] [background-size:100%_1px] bg-center bg-no-repeat opacity-35 transition-opacity duration-200 group-hover:opacity-100" />
    <span className="absolute bottom-[calc(100%+2px)] left-1/2 -translate-x-1/2 translate-y-[3px] font-aui-mono text-[10.5px] font-semibold text-ink opacity-0 transition-[opacity,transform] duration-200 ease-spring group-hover:translate-y-0 group-hover:opacity-100">
      {size}
    </span>
  </span>
);

function Demo() {
  const shown = [4, 8, 16, 24, 32] as const;
  return (
    <Cell n="13" title="间距" en="Spacer" hint="按统一的间距档位留白；悬停能看到每段间距的数值。">
      <div className="group mt-[22px] flex items-end">
        {shown.map((s) => (
          <Fragment key={s}>
            <Block />
            <Gap size={s} />
          </Fragment>
        ))}
        <Block />
      </div>
      <div className="group mt-[18px] grid grid-cols-[38px_1fr] items-center gap-x-[10px] gap-y-[6px] font-aui-mono text-[11px] text-fg-muted">
        {spacingScale.map((s) => (
          <Fragment key={s}>
            <span>{s}</span>
            <i
              className="block h-[6px] origin-left rounded-[3px] bg-foil transition-transform duration-400 ease-spring group-hover:scale-x-[1.06] motion-reduce:transition-none"
              style={{ width: `${s * 2}%` }}
            />
          </Fragment>
        ))}
      </div>
    </Cell>
  );
}

/** Prototype card 13: the spacing scale 4 · 8 · 12 · 16 · 24 · 32. */
export const Scale: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Spacer in use: vertical between blocks, horizontal inside a row. */
export const Usage: Story = {
  render: () => (
    <div className="max-w-xs text-[14px]">
      <div className="rounded-control bg-soft p-[8px]">上</div>
      <Spacer size={24} />
      <div className="rounded-control bg-soft p-[8px]">下（中间 24px）</div>
      <div className="mt-[24px] flex">
        <span className="rounded-control bg-soft p-[8px]">左</span>
        <Spacer axis="x" size={32} />
        <span className="rounded-control bg-soft p-[8px]">右（中间 32px）</span>
      </div>
    </div>
  ),
};
