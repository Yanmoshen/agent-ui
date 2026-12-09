import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Row, Themes } from '../../showcase/story-kit';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control/segmented-control';
import { HeartIcon, iconSet, SettingsIcon, StarIcon } from './icon';

const meta = {
  title: 'Components/Icon',
  component: StarIcon,
  args: { size: 24, strokeWidth: 1.8, foil: true, redraw: true },
  argTypes: {
    size: { control: { type: 'range', min: 12, max: 64, step: 2 } },
    strokeWidth: { control: { type: 'range', min: 1, max: 3, step: 0.1 } },
  },
} satisfies Meta<typeof StarIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Gallery() {
  const [size, setSize] = useState('20');
  return (
    <Cell n="09" title="烫金线性图标集" en="Icon" hint="线条是烫金渐变；悬停时图标重新“描”一遍。">
      <Row className="mb-[10px]">
        <SegmentedControl size="sm" aria-label="图标尺寸" value={size} onValueChange={setSize}>
          {['16', '20', '24'].map((s) => (
            <SegmentedControlItem key={s} value={s}>
              {s}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </Row>
      <div className="grid grid-cols-8 gap-[4px]">
        {Object.entries(iconSet).map(([name, Icon]) => (
          <button
            key={name}
            type="button"
            title={name}
            aria-label={name}
            className="grid aspect-square cursor-pointer place-items-center rounded-control border-0 bg-transparent p-0 focus-ring transition-[background-color,transform] duration-200 ease-spring hover:-translate-y-[2px] hover:bg-soft motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <Icon foil redraw size={Number(size)} strokeWidth={1.7} />
          </button>
        ))}
      </div>
    </Cell>
  );
}

/** Prototype card 09: the 24 icons in foil, with size switch and hover redraw. */
export const Overview: Story = { render: () => <Gallery /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Gallery />}</Themes> };

/** Plain icons take currentColor; foil, redraw, size and stroke width are props. */
export const Options: Story = {
  render: () => (
    <Row className="text-fg-muted">
      <StarIcon />
      <StarIcon size={24} />
      <StarIcon size={32} strokeWidth={1.4} />
      <StarIcon size={32} foil />
      <HeartIcon size={32} foil redraw />
      <SettingsIcon size={32} title="设置" className="text-ink" />
    </Row>
  ),
};
