import type { Meta, StoryObj } from '@storybook/react-vite';
import { Cell, Themes } from '../../showcase/story-kit';
import { Eyebrow, Heading } from './heading';

const meta = {
  title: 'Components/Heading',
  component: Heading,
  args: { level: 1, children: '烫金组件库', foil: true },
  argTypes: { level: { control: 'inline-radio', options: [1, 2, 3, 4] } },
} satisfies Meta<typeof Heading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const Size = ({ children }: { children: React.ReactNode }) => (
  <small className="flex-none font-aui-mono text-[10.5px] font-medium tracking-normal text-fg-faint">
    {children}
  </small>
);

function Demo() {
  const row = 'flex items-baseline justify-between gap-[10px]';
  return (
    <Cell n="14" title="标题" en="Heading" hint="四级标题，字距收紧；一级标题可以开“烫金流光”。">
      <Eyebrow>Agent UI · 组件库</Eyebrow>
      <div className="flex flex-col gap-[10px]">
        <div className={row}>
          <Heading level={1} as="h2" foil>
            烫金组件库
          </Heading>
          <Size>H1 · 30</Size>
        </div>
        <div className={row}>
          <Heading level={2} as="h3">
            二级标题
          </Heading>
          <Size>H2 · 23</Size>
        </div>
        <div className={row}>
          <Heading level={3} as="h4">
            三级标题
          </Heading>
          <Size>H3 · 18</Size>
        </div>
        <div className={row}>
          <Heading level={4} as="h5">
            四级标题
          </Heading>
          <Size>H4 · 15</Size>
        </div>
      </div>
    </Cell>
  );
}

/** Prototype card 14: four levels, eyebrow, and the flowing foil H1 (the only idle animation). */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };
