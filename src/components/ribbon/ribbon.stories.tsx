import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Themes } from '../../showcase/story-kit';
import { Ribbon } from './ribbon';

const meta = {
  title: 'Components/Ribbon',
  component: Ribbon,
  args: { variant: 'corner', tone: 'foil', children: '推荐' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['corner', 'bookmark', 'edge'] },
    tone: { control: 'inline-radio', options: ['foil', 'red'] },
  },
} satisfies Meta<typeof Ribbon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The prototype's small plan card: relative, overflow hidden, lifts on hover. */
const Card = ({ children, edge }: { children: React.ReactNode; edge?: boolean }) => (
  <div
    className={`relative h-[96px] w-[150px] overflow-hidden rounded-card bg-surface px-[14px] ${edge ? 'pt-[40px]' : 'pt-[14px]'} pb-[14px] shadow-elev-2 transition-transform duration-300 ease-spring hover:-translate-y-[3px] motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
  >
    {children}
  </div>
);
const Title = ({ children }: { children: React.ReactNode }) => (
  <b className="block text-[13.5px]">{children}</b>
);
const Sub = ({ children }: { children: React.ReactNode }) => (
  <span className="text-[12px] text-fg-muted">{children}</span>
);

export const Playground: Story = {
  render: (args) => (
    <Card edge={args.variant === 'edge'}>
      <Title>专业版</Title>
      <Sub>适合团队</Sub>
      <Ribbon {...args} label="已收藏" />
    </Card>
  ),
};

function Demo() {
  return (
    <Cell
      n="21"
      title="卡片角丝带"
      en="Ribbon"
      hint="斜角丝带、书签丝带、侧边折角丝带；悬停反光扫过或书签拉长。"
    >
      <div className="flex flex-wrap gap-[12px]">
        <Card>
          <Title>专业版</Title>
          <Sub>适合团队</Sub>
          <Ribbon>推荐</Ribbon>
        </Card>
        <Card>
          <Title>限时活动</Title>
          <Sub>还剩 3 天</Sub>
          <Ribbon tone="red">限时</Ribbon>
        </Card>
        <Card>
          <Title>收藏的模板</Title>
          <Sub>12 个</Sub>
          <Ribbon variant="bookmark" label="已收藏" />
        </Card>
        <Card edge>
          <Ribbon variant="edge">新上线</Ribbon>
          <Title>图表组件</Title>
          <Sub>33 种</Sub>
        </Card>
      </div>
    </Cell>
  );
}

/** Prototype card 21: corner (foil, red), bookmark and edge tab. Hover a card. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };
