import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { useArgs } from 'storybook/preview-api';
import { cn } from '../../lib/cn';
import type { BreakpointKey } from '../../lib/responsive';
import { Cell, Themes } from '../../showcase/story-kit';
import { Code, Controls, Ctl, Range, Seg, Tile, Toggle } from '../../showcase/layout-kit';
import { Grid } from './grid';

type Args = {
  columns: 12 | 6 | 4;
  gap: number;
  showGuides: boolean;
  animate: boolean;
};

const meta = {
  title: 'Components/Grid',
  args: { columns: 12, gap: 10, showGuides: true, animate: true },
  argTypes: {
    columns: { control: 'inline-radio', options: [12, 6, 4] },
    gap: { control: { type: 'range', min: 0, max: 20, step: 2 } },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

/** Spans at 12 columns; scaled to the column count, doubled on md, full on sm. */
const SP = [12, 8, 4, 4, 4, 4, 6, 6, 3, 3, 3, 3];
/** The prototype's breakpoints, by the grid's own width (the frame minus its padding). */
const BPS = { sm: 0, md: 210, lg: 280 };

function Demo({ args, set }: { args: Args; set: (a: Partial<Args>) => void }) {
  const cols = args.columns;
  const [bp, setBp] = useState<BreakpointKey>('lg');
  const [fw, setFw] = useState<number | null>(null);
  const [anim, setAnim] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  const startDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const f = frame.current;
    if (!f) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    handle.dataset.drag = '';
    setAnim(false);
    const x0 = e.clientX;
    const w0 = f.offsetWidth;
    const max = f.parentElement?.clientWidth ?? w0;
    const move = (ev: PointerEvent) => setFw(Math.max(200, Math.min(max, w0 + ev.clientX - x0)));
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      delete handle.dataset.drag;
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
  };
  const nudge = (d: number) => {
    const f = frame.current;
    if (!f) return;
    setAnim(true);
    const max = f.parentElement?.clientWidth ?? f.offsetWidth;
    setFw(Math.max(200, Math.min(max, f.offsetWidth + d)));
  };

  return (
    <Cell
      n="02"
      title="栅格"
      en="Grid"
      hint="12 / 6 / 4 列栅格，可以打开金色栅格线对着看。拖框右边的把手改变宽度，跨过断点时每一块会重新排，并滑过去。"
    >
      <div className="relative">
        <div
          ref={frame}
          className={cn(
            'relative max-w-full rounded-[10px] bg-surface-2 p-[10px] shadow-inset',
            anim && 'transition-[width] duration-450 ease-smooth',
          )}
          style={{ width: fw === null ? '100%' : `${fw}px` }}
        >
          <Grid
            columns={cols}
            gap={args.gap}
            breakpoints={BPS}
            showGuides={args.showGuides}
            animate={args.animate}
            onBreakpointChange={setBp}
          >
            {SP.map((s12, i) => {
              const s = Math.max(1, Math.round((s12 * cols) / 12 - 0.01));
              const md = Math.min(cols, s * 2);
              const now = bp === 'lg' ? s : bp === 'md' ? md : cols;
              return (
                <Grid.Item key={i} span={{ sm: cols, md, lg: s }}>
                  <Tile
                    gold={i === 0}
                    className={cn(
                      'h-[30px] text-[11px]',
                      i !== 0 &&
                        'bg-linear-to-b from-[color-mix(in_oklab,var(--aui-pop)_78%,transparent)] to-[color-mix(in_oklab,var(--aui-pop-2)_78%,transparent)]',
                    )}
                  >
                    {now === cols ? '全宽' : `span ${now}`}
                  </Tile>
                </Grid.Item>
              );
            })}
          </Grid>
          <button
            type="button"
            aria-label="拖动改变宽度"
            className="group absolute top-1/2 -right-[7px] z-[2] -mt-[22px] grid h-[44px] w-[14px] cursor-ew-resize touch-none place-items-center rounded-[7px] border-0 bg-(--aui-pop) p-0 shadow-(--aui-raised) outline-none focus-visible:shadow-[0_0_0_2px_var(--color-focus)]"
            onPointerDown={startDrag}
            onDoubleClick={() => {
              setAnim(true);
              setFw(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault();
                nudge(e.key === 'ArrowLeft' ? -20 : 20);
              }
            }}
          >
            <span className="h-[18px] w-[2px] rounded-[1px] bg-hair-bold group-hover:bg-(image:--aui-foil-v) group-data-drag:bg-(image:--aui-foil-v)" />
          </button>
        </div>
      </div>
      <Controls>
        <Ctl label="列数">
          <Seg
            label="列数"
            value={String(cols) as '12' | '6' | '4'}
            options={[
              ['12', '12 列'],
              ['6', '6 列'],
              ['4', '4 列'],
            ]}
            onChange={(v) => set({ columns: Number(v) as Args['columns'] })}
          />
          <span className="ml-auto inline-flex gap-[2px] font-aui-mono text-[11px] font-semibold">
            {(['sm', 'md', 'lg'] as const).map((k) => (
              <span
                key={k}
                className={cn(
                  'rounded-[5px] px-[7px] py-[2px] transition-colors duration-300',
                  bp === k || (k === 'sm' && bp === 'base')
                    ? 'bg-foil text-on-gold'
                    : 'text-fg-faint',
                )}
              >
                {k}
              </span>
            ))}
          </span>
        </Ctl>
        <Ctl label="间距" value={`${args.gap}px`}>
          <Range
            label="间距"
            value={args.gap}
            min={0}
            max={20}
            step={2}
            onChange={(gap) => set({ gap })}
          />
        </Ctl>
        <Ctl label="栅格线">
          <Toggle
            label="栅格线"
            checked={args.showGuides}
            onChange={(showGuides) => set({ showGuides })}
          />
        </Ctl>
      </Controls>
      <Code>
        &lt;<i>Grid</i> columns={'{'}
        <b>{cols}</b>
        {'}'} gap={'{'}
        <b>{args.gap}</b>
        {'}'}&gt; &lt;<i>Grid.Item</i> span={'{{'} sm: <b>{cols}</b>, md: <b>…</b>, lg: <b>8</b>{' '}
        {'}}'} /&gt;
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

/** Auto-fit mode: as many 120px+ cells as fit. */
export const AutoFit: Story = {
  render: () => (
    <Grid minChildWidth={120} gap="sm">
      {Array.from({ length: 7 }, (_, i) => (
        <Tile key={i} gold={i === 0} className="h-[48px]">
          {i + 1}
        </Tile>
      ))}
    </Grid>
  ),
};
