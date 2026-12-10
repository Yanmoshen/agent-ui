import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { useArgs } from 'storybook/preview-api';
import { Cell, Themes } from '../../showcase/story-kit';
import { Code, Controls, Ctl, Range } from '../../showcase/layout-kit';
import { Button } from '../button/button';
import { ScrollArea } from '../scroll-area/scroll-area';
import { GalleryCard } from '../../showcase/gallery';
import { Masonry } from './masonry';

type Args = { columns: number; gap: number; animate: boolean };

const meta = {
  title: 'Components/Masonry',
  args: { columns: 3, gap: 10, animate: true },
  argTypes: {
    columns: { control: { type: 'range', min: 2, max: 5, step: 1 } },
    gap: { control: { type: 'range', min: 4, max: 20, step: 2 } },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

function Demo({ args, set }: { args: Args; set: (a: Partial<Args>) => void }) {
  const [count, setCount] = useState(12);
  return (
    <Cell
      n="09"
      title="瀑布流"
      en="Masonry"
      hint="高矮不一的卡片自动填进最短的那一列，不留大空洞。改列数时卡片滑到新位置；加载更多时新卡片从下面浮上来。鼠标划过图片有一道光。"
    >
      <ScrollArea
        className="h-[360px] rounded-[10px] bg-surface-2 shadow-inset"
        viewportClassName="py-[10px] pr-[18px] pl-[10px]"
        viewportProps={{ 'aria-label': '图片墙' }}
      >
        <Masonry columns={args.columns} gap={args.gap} animate={args.animate}>
          {Array.from({ length: count }, (_, i) => (
            <GalleryCard key={i} n={i} />
          ))}
        </Masonry>
        <div className="mt-[10px] flex justify-center">
          <Button variant="soft" size="sm" onClick={() => setCount((c) => c + 6)}>
            加载更多
          </Button>
        </div>
      </ScrollArea>
      <Controls>
        <Ctl label="列数" value={args.columns}>
          <Range
            label="列数"
            value={args.columns}
            min={2}
            max={5}
            onChange={(columns) => set({ columns })}
          />
        </Ctl>
        <Ctl label="间距" value={`${args.gap}px`}>
          <Range
            label="间距"
            value={args.gap}
            min={4}
            max={20}
            step={2}
            onChange={(gap) => set({ gap })}
          />
        </Ctl>
      </Controls>
      <Code>
        &lt;<i>Masonry</i> columns={'{'}
        <b>{args.columns}</b>
        {'}'} gap={'{'}
        <b>{args.gap}</b>
        {'}'} /&gt; <span className="opacity-70">// {count} 张</span>
      </Code>
    </Cell>
  );
}

export const Playground: Story = {
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Demo args={args} set={update} />;
  },
};

export const LightAndDark: Story = {
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Themes>{() => <Demo args={args} set={update} />}</Themes>;
  },
};

/** Responsive columns by the masonry's own width: 2, then 3 from 480px, 4 from 860px. */
export const Responsive: Story = {
  render: () => (
    <Masonry columns={{ base: 2, sm: 3, lg: 4 }} gap={{ base: 8, lg: 14 }}>
      {Array.from({ length: 14 }, (_, i) => (
        <GalleryCard key={i} n={i} />
      ))}
    </Masonry>
  ),
};
