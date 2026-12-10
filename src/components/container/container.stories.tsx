import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { useArgs } from 'storybook/preview-api';
import { Cell, Themes } from '../../showcase/story-kit';
import { Code, Controls, Ctl, Range, Seg } from '../../showcase/layout-kit';
import { Container } from './container';

type Size = 'sm' | 'md' | 'lg' | 'full';
type Args = { size: Size; viewport: number; padding: number };

const meta = {
  title: 'Components/Container',
  args: { size: 'lg', viewport: 1280, padding: 24 },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'full'] },
    viewport: { control: { type: 'range', min: 360, max: 1600, step: 20 } },
    padding: { control: { type: 'range', min: 0, max: 64, step: 4 } },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const MAX: Record<Size, number> = { sm: 480, md: 640, lg: 860, full: 0 };

function Demo({ args, set }: { args: Args; set: (a: Partial<Args>) => void }) {
  const frame = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 380, h: 150 });
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const vw = args.viewport;
  const s = box.w / vw;
  const mw = MAX[args.size];
  const side = mw ? Math.max(0, (vw - mw) / 2) : 0;
  return (
    <Cell
      n="03"
      title="容器"
      en="Container"
      hint="让内容在大屏上不会拉得太宽：限定最大宽度、居中、两边留内边距。斜线是留白，浅金框是内边距。下面模拟不同屏幕宽度。"
    >
      <div
        ref={frame}
        className="relative h-[150px] overflow-hidden rounded-[10px] bg-surface-2 shadow-inset"
      >
        <div
          className="absolute top-0 left-0 origin-top-left bg-surface-2 [background-image:repeating-linear-gradient(45deg,var(--aui-hatch)_0_3px,transparent_3px_14px)]"
          style={{ width: vw, height: box.h / s, transform: `scale(${s})` }}
        >
          <div className="h-[64px] bg-linear-to-b from-(--aui-pop) to-(--aui-pop-2) shadow-[0_1px_0_var(--color-hair-strong)]" />
          <Container
            size={args.size}
            padding={args.padding}
            className="h-[calc(100%-64px)] bg-(--aui-soft-2) pt-[40px] shadow-[inset_0_0_0_3px_var(--color-soft)]"
          >
            <div className="h-full rounded-t-[14px] bg-(--aui-pop) p-[40px] shadow-[0_0_0_3px_var(--color-hair)]">
              <i className="mb-[22px] block h-[44px] w-[46%] rounded-[11px] bg-foil opacity-85" />
              <i className="mb-[22px] block h-[22px] rounded-[11px] bg-surface-3" />
              <i className="mb-[22px] block h-[22px] w-[82%] rounded-[11px] bg-surface-3" />
              <i className="mb-[22px] block h-[22px] w-[64%] rounded-[11px] bg-surface-3" />
            </div>
          </Container>
        </div>
        <span className="absolute top-[8px] left-[10px] rounded-[5px] bg-(--aui-frost) px-[7px] py-[2px] font-aui-mono text-[10.5px] font-semibold text-fg-muted shadow-elev-1 backdrop-blur-[6px]">
          屏幕 {vw}px · 两边留白 {Math.round(side)}px
        </span>
      </div>
      <Controls>
        <Ctl label="最大宽">
          <Seg
            label="最大宽"
            value={args.size}
            options={[
              ['sm', '480'],
              ['md', '640'],
              ['lg', '860'],
              ['full', '全宽'],
            ]}
            onChange={(size) => set({ size })}
          />
        </Ctl>
        <Ctl label="屏幕宽" value={vw}>
          <Range
            label="屏幕宽"
            value={vw}
            min={360}
            max={1600}
            step={20}
            onChange={(viewport) => set({ viewport })}
          />
        </Ctl>
        <Ctl label="内边距" value={`${args.padding}px`}>
          <Range
            label="内边距"
            value={args.padding}
            min={0}
            max={64}
            step={4}
            onChange={(padding) => set({ padding })}
          />
        </Ctl>
      </Controls>
      <Code>
        &lt;<i>Container</i> size=<b>&quot;{args.size}&quot;</b> padding={'{'}
        <b>{args.padding}</b>
        {'}'} /&gt; <span className="opacity-70">// max-width {mw ? `${mw}px` : 'none'}</span>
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

/** Responsive padding: 16 on narrow pages, 40 from `lg` (860px) up. */
export const ResponsivePadding: Story = {
  render: () => (
    <Container size="md" padding={{ base: 16, lg: 40 }} className="bg-(--aui-soft-2) py-[16px]">
      <p className="m-0 text-[13px] text-fg-muted">
        内容最宽 640px，居中；两边的内边距随页面宽度变化。
      </p>
    </Container>
  ),
};
