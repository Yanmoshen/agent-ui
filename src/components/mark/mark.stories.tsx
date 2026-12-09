import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Row, Themes } from '../../showcase/story-kit';
import { Button } from '../button/button';
import { Mark, MarkGroup } from './mark';

const meta = {
  title: 'Components/Mark',
  component: Mark,
  args: { tone: 'gold', children: '启动速度提升了 40%', animate: true },
  argTypes: { tone: { control: 'inline-radio', options: ['gold', 'orange', 'blue', 'underline'] } },
} satisfies Meta<typeof Mark>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Demo({ animate = true }: { animate?: boolean }) {
  const [run, setRun] = useState(0);
  return (
    <Cell
      n="17"
      title="高亮标记"
      en="Mark"
      hint="像荧光笔一笔划过，进入画面时依次划出；有金、橙、蓝和金色下划线四种。"
    >
      <MarkGroup key={run} animate={animate} className="m-0 text-[14px] leading-[2]">
        新版本把<Mark>启动速度提升了 40%</Mark>，同时<Mark tone="orange">修复了两个崩溃问题</Mark>
        ，并且<Mark tone="blue">支持暗色主题</Mark>。详情见<Mark tone="underline">更新日志</Mark>。
      </MarkGroup>
      <Row className="mt-[10px]">
        <Button variant="ghost" size="sm" onClick={() => setRun((n) => n + 1)}>
          重放
        </Button>
      </Row>
    </Cell>
  );
}

/** Prototype card 17. Draws one after another when scrolled into view; 重放 replays it. */
export const Overview: Story = { render: () => <Demo /> };

/** animate={false}: the highlights are simply there. */
export const Static: Story = { render: () => <Demo animate={false} /> };

export const LightAndDark: Story = {
  render: () => <Themes>{() => <Demo animate={false} />}</Themes>,
};
