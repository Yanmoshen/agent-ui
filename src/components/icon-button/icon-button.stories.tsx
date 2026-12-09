import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { SparkBurst } from '../../lib/spark-burst';
import { Cell, Lab, Row, Themes } from '../../showcase/story-kit';
import { EditIcon, HeartIcon, PlusIcon, SettingsIcon, ShareIcon, TrashIcon } from '../icon/icon';
import { IconButton } from './icon-button';

const meta = {
  title: 'Components/IconButton',
  component: IconButton,
  args: { 'aria-label': '设置', variant: 'ghost', size: 'md', shape: 'square' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['solid', 'soft', 'ghost'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    shape: { control: 'inline-radio', options: ['square', 'round'] },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <IconButton {...args}>
      <SettingsIcon />
    </IconButton>
  ),
};

/** The settings gear turns on hover (a className on the icon, no extra API). */
function GearButton() {
  return (
    <IconButton
      variant="ghost"
      aria-label="设置"
      className="[&_svg]:transition-transform [&_svg]:duration-500 [&_svg]:ease-spring hover:[&_svg]:rotate-[75deg] motion-reduce:[&_svg]:transition-none"
    >
      <SettingsIcon />
    </IconButton>
  );
}

/** A heart toggle: aria-pressed for state, a pop and a burst of red-gold sparks when it turns on. */
function HeartToggle() {
  const [on, setOn] = useState(false);
  const [burst, setBurst] = useState(0);
  return (
    <IconButton
      variant="soft"
      aria-label="收藏"
      aria-pressed={on}
      className="overflow-visible aria-pressed:text-[#E5484D] aria-pressed:[&_svg]:fill-current"
      onClick={() => {
        setOn(!on);
        if (!on) setBurst((n) => n + 1);
      }}
    >
      <HeartIcon key={on ? 'on' : 'off'} className={on ? 'aui-pop' : undefined} />
      <SparkBurst trigger={burst} count={9} colors={['#E5484D', '#E8BC55', '#F3D58A']} />
    </IconButton>
  );
}

function Demo() {
  return (
    <Cell
      n="01"
      title="图标按钮"
      en="IconButton"
      hint="只放图标的按钮；悬停设置会转，点爱心会弹出金屑。"
    >
      <Row>
        <IconButton variant="solid" aria-label="新建">
          <PlusIcon />
        </IconButton>
        <HeartToggle />
        <GearButton />
        <IconButton variant="soft" shape="round" aria-label="分享">
          <ShareIcon />
        </IconButton>
        <IconButton variant="ghost" shape="round" aria-label="删除">
          <TrashIcon />
        </IconButton>
      </Row>
      <Row>
        <Lab>三种尺寸</Lab>
        {(['sm', 'md', 'lg'] as const).map((s) => (
          <IconButton key={s} variant="solid" size={s} aria-label="编辑">
            <EditIcon />
          </IconButton>
        ))}
      </Row>
    </Cell>
  );
}

/** Prototype card 01: variants, shapes, the turning gear and the heart toggle. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Every variant × size × shape. */
export const Matrix: Story = {
  render: () => (
    <div className="flex flex-col gap-[12px]">
      {(['solid', 'soft', 'ghost'] as const).map((v) => (
        <Row key={v}>
          <span className="w-[48px] text-[12px] text-fg-faint">{v}</span>
          {(['sm', 'md', 'lg'] as const).map((s) => (
            <IconButton key={s} variant={v} size={s} aria-label="编辑">
              <EditIcon />
            </IconButton>
          ))}
          {(['sm', 'md', 'lg'] as const).map((s) => (
            <IconButton key={`r${s}`} variant={v} size={s} shape="round" aria-label="分享">
              <ShareIcon />
            </IconButton>
          ))}
          <IconButton variant={v} aria-label="加载中" loading>
            <EditIcon />
          </IconButton>
          <IconButton variant={v} aria-label="已禁用" disabled>
            <EditIcon />
          </IconButton>
        </Row>
      ))}
    </div>
  ),
};
