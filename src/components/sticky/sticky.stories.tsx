import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { useArgs } from 'storybook/preview-api';
import { cn } from '../../lib/cn';
import { Cell, Themes } from '../../showcase/story-kit';
import { Code, Controls, Ctl, Toggle } from '../../showcase/layout-kit';
import { Button } from '../button/button';
import { ScrollArea } from '../scroll-area/scroll-area';
import { Sticky } from './sticky';

type Args = { topBar: boolean; barHeight: number; stuckStyle: boolean };

const meta = {
  title: 'Components/Sticky',
  args: { topBar: false, barHeight: 34, stuckStyle: true },
  argTypes: { barHeight: { control: { type: 'range', min: 24, max: 56, step: 2 } } },
  parameters: { layout: 'padded' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const S: [string, number][] = [
  ['安装', 5],
  ['引入样式', 4],
  ['主题', 6],
  ['组件', 5],
  ['常见问题', 4],
];
const P = [
  '用 pnpm 安装，再装上 React 19。组件都是按需引入，没用到的不会打进包里。',
  '标题吸住以后，背景变成磨砂，下面多一道金线，看得出它“浮”在内容上面。',
  '下一节的标题滚上来时，会把上一节的顶走，不会叠在一起。',
  '右边的数字是这一节读到哪了。',
  '吸顶用的是浏览器原生的 position: sticky，滚动时不跑脚本，很省电。',
  '只在判断“有没有吸住”时用 IntersectionObserver 看一下，用来切换样式。',
];

function Demo({ args, set }: { args: Args; set: (a: Partial<Args>) => void }) {
  const bar = args.topBar ? args.barHeight : 0;
  const [stuck, setStuck] = useState<Set<number>>(() => new Set());
  const [pct, setPct] = useState(0);
  const vp = useRef<HTMLDivElement>(null);
  const secs = useRef<(HTMLElement | null)[]>([]);
  const now = stuck.size ? Math.max(...stuck) : null;

  // story detail: the "read so far" number of the stuck section
  useEffect(() => {
    const el = vp.current;
    if (!el || now === null) return;
    const onScroll = () => {
      const s = secs.current[now];
      if (!s) return;
      const top = el.scrollTop + bar;
      setPct(Math.round(Math.min(1, Math.max(0, (top - s.offsetTop) / s.offsetHeight)) * 100));
    };
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [now, bar]);

  return (
    <Cell
      n="10"
      title="吸顶"
      en="Sticky"
      hint="滚动时小节标题吸在顶上，吸住后变成磨砂、下面多一道金线，右边显示这一节读到哪了；下一节会把它顶走。底部操作条吸底，后面还有内容时浮起一层阴影。打开“带顶栏”后，标题会吸在顶栏下面。"
    >
      <ScrollArea
        className="h-[300px] rounded-[10px] bg-surface-2 shadow-inset"
        viewportRef={vp}
        viewportClassName="pr-[14px]"
        viewportProps={{ 'aria-label': '长文' }}
      >
        <div
          aria-hidden={!args.topBar}
          className={cn(
            'sticky top-0 z-[3] flex items-center gap-[8px] overflow-hidden bg-(--aui-frost) px-[12px] text-[12.5px] font-bold shadow-[0_1px_0_var(--color-hair-strong)] backdrop-blur-[10px] transition-[height,visibility] duration-350 ease-smooth',
            args.topBar ? 'visible' : 'invisible',
          )}
          style={{ height: bar }}
        >
          <span className="size-[18px] flex-none rounded-[5px] bg-foil" />
          文档
        </div>
        {S.map(([title, n], i) => (
          <section
            key={title}
            ref={(el) => {
              secs.current[i] = el;
            }}
            className="pb-[6px]"
          >
            <Sticky
              as="h5"
              offset={bar}
              stuckStyle={args.stuckStyle}
              onStuckChange={(on) =>
                setStuck((prev) => {
                  const next = new Set(prev);
                  if (on) next.add(i);
                  else next.delete(i);
                  return next;
                })
              }
              className="group m-0 flex items-center gap-[8px] text-[12.5px]"
            >
              <span className="rounded-[4px] bg-soft px-[5px] py-px font-aui-mono text-[10.5px] font-semibold text-ink">
                {String(i + 1).padStart(2, '0')}
              </span>
              {title}
              <span className="ml-auto font-aui-mono text-[10.5px] font-semibold text-fg-faint nums opacity-0 transition-opacity duration-250 group-data-stuck:opacity-100">
                {now === i ? pct : 0}%
              </span>
            </Sticky>
            {Array.from({ length: n }, (_, j) => (
              <p key={j} className="mx-[12px] mt-[4px] mb-[8px] text-[12.5px] text-fg-muted">
                {P[(i + j) % P.length]}
              </p>
            ))}
          </section>
        ))}
        <Sticky
          side="bottom"
          stuckStyle={args.stuckStyle}
          className="flex items-center gap-[8px] text-[12px] text-fg-muted"
        >
          <span>{now === null ? '往下滚试试' : `吸在顶上：${S[now]![0]}`}</span>
          <Button size="sm" className="ml-auto">
            保存
          </Button>
        </Sticky>
      </ScrollArea>
      <Controls>
        <Ctl label="顶栏">
          <Toggle
            label="带顶栏"
            text="带顶栏"
            checked={args.topBar}
            onChange={(topBar) => set({ topBar })}
          />
          <Toggle
            label="吸住后磨砂"
            text="吸住后磨砂"
            checked={args.stuckStyle}
            onChange={(stuckStyle) => set({ stuckStyle })}
          />
        </Ctl>
      </Controls>
      <Code>
        &lt;<i>Sticky</i> offset={'{'}
        <b>{bar}</b>
        {'}'} onStuckChange={'{…}'} /&gt; &lt;<i>Sticky</i> side=<b>&quot;bottom&quot;</b> /&gt;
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

/** Under a 34px top bar. */
export const WithTopBar: Story = {
  args: { topBar: true },
  render: function Render(args) {
    const [, update] = useArgs<Args>();
    return <Demo args={args} set={update} />;
  },
};
