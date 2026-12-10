import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { RadioGroup, RadioGroupItem } from './radio-group';

const meta = {
  title: 'Components/RadioGroup',
  component: RadioGroup,
  args: { variant: 'default', orientation: 'vertical' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'card'] },
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

const Sub = ({ children }: { children: React.ReactNode }) => (
  <span className="mt-[14px] mb-[6px] block text-[11px] text-fg-faint">{children}</span>
);

function Frequency(props: Partial<React.ComponentProps<typeof RadioGroup>>) {
  return (
    <RadioGroup aria-label="通知频率" defaultValue="hour" {...props}>
      <RadioGroupItem value="each" description="最及时">
        每条都通知
      </RadioGroupItem>
      <RadioGroupItem value="hour" description="推荐">
        每小时汇总一次
      </RadioGroupItem>
      <RadioGroupItem value="day">每天汇总一次</RadioGroupItem>
      <RadioGroupItem value="never" description="管理员已禁用" disabled>
        从不通知
      </RadioGroupItem>
    </RadioGroup>
  );
}

function Plans() {
  return (
    <RadioGroup aria-label="套餐" variant="card" orientation="horizontal" defaultValue="team">
      <RadioGroupItem value="solo" description="1 人" price="免费">
        个人
      </RadioGroupItem>
      <RadioGroupItem value="team" description="最多 20 人" price="¥ 99">
        团队
      </RadioGroupItem>
      <RadioGroupItem value="ent" description="不限人数" price="¥ 399">
        企业
      </RadioGroupItem>
    </RadioGroup>
  );
}

function Demo() {
  return (
    <Cell
      n="01"
      title="单选"
      en="Radio"
      hint="只有一颗金珠，选哪个它就滚到哪个槽里，落下时压扁一下；也可以做成选择卡片。方向键可切换。"
    >
      <Frequency />
      <Sub>选择卡片</Sub>
      <Plans />
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-[380px]">
      {args.variant === 'card' ? <Plans /> : <Frequency orientation={args.orientation} />}
    </div>
  ),
};

/** Prototype card 01: the rolling bead and the plan cards. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Horizontal rows; the bead rolls sideways. Controlled, with the value shown. */
export const HorizontalControlled: Story = {
  render: function Render() {
    const [v, setV] = useState('md');
    return (
      <div className="flex flex-col gap-3">
        <RadioGroup aria-label="尺寸" orientation="horizontal" value={v} onValueChange={setV}>
          <RadioGroupItem value="sm">小</RadioGroupItem>
          <RadioGroupItem value="md">中</RadioGroupItem>
          <RadioGroupItem value="lg">大</RadioGroupItem>
        </RadioGroup>
        <span className="text-xs text-fg-muted">value: {v}</span>
      </div>
    );
  },
};
