import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Themes } from '../../showcase/story-kit';
import { Medal } from './medal';

const meta = {
  title: 'Components/Medal',
  component: Medal,
  args: { tone: 'gold', size: 72, children: '第一名' },
  argTypes: {
    tone: { control: 'inline-radio', options: ['gold', 'silver', 'bronze'] },
    size: { control: { type: 'range', min: 40, max: 120, step: 4 } },
  },
} satisfies Meta<typeof Medal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Demo() {
  return (
    <Cell
      n="20"
      title="烫金勋章"
      en="Medal"
      hint="金、银、铜三种，带绶带；悬停时勋章侧转，反光扫过。"
    >
      <div className="flex items-end gap-[18px]">
        <Medal size={72}>第一名</Medal>
        <Medal tone="silver" size={60}>
          第二名
        </Medal>
        <Medal tone="bronze" size={52}>
          第三名
        </Medal>
      </div>
    </Cell>
  );
}

/** Prototype card 20. Hover a medal: it turns in 3D and a glint sweeps over it. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };
