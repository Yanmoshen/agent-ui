import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { cn } from '../../lib/cn';
import { Cell, Themes } from '../../showcase/story-kit';
import { Code, Controls, Ctl, Seg } from '../../showcase/layout-kit';
import { ScrollArea, type ScrollAreaType } from './scroll-area';

type Args = { type: ScrollAreaType; scrollHideDelay: number; edges: boolean };

const meta = {
  title: 'Components/ScrollArea',
  args: { type: 'hover', scrollHideDelay: 400, edges: true },
  argTypes: {
    type: { control: 'inline-radio', options: ['hover', 'always', 'scroll', 'auto'] },
    scrollHideDelay: { control: { type: 'range', min: 0, max: 2000, step: 100 } },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const NAMES = [
  '林小满',
  '周一鸣',
  '陈思远',
  '许安然',
  '王晓禾',
  '赵清歌',
  '孙子墨',
  '李沐阳',
  '吴星河',
  '郑一诺',
  '钱知夏',
  '冯听雨',
  '何以安',
  '沈未晞',
];
const TINTS = [
  'linear-gradient(135deg,#FBEBC0,#E8BC55)',
  'linear-gradient(135deg,#F3E3C2,#C99426)',
  'linear-gradient(135deg,#FFF3D6,#EDC765)',
  'linear-gradient(135deg,#EFD9A4,#B9861E)',
];
const CARDS = ['设计稿', '组件库', '图标集', '主题', '动效', '文档', '示例', '发布', '反馈'];

function Demo({ args, set }: { args: Args; set: (a: Partial<Args>) => void }) {
  return (
    <Cell
      n="05"
      title="滚动区"
      en="ScrollArea"
      hint="换掉浏览器自带滚动条：金色细条，鼠标靠近变粗，可以拖，也能点轨道跳过去。上下边上有内容时只出一根细线提示，不盖住内容。横向条可以直接用滚轮横着滚。"
    >
      <ScrollArea
        type={args.type}
        scrollHideDelay={args.scrollHideDelay}
        edges={args.edges}
        className="h-[196px] rounded-[10px] bg-surface-2 shadow-inset"
        viewportClassName="py-[6px] pr-[18px] pl-[6px]"
        viewportProps={{ 'aria-label': '成员列表' }}
      >
        {NAMES.map((n, i) => (
          <div
            key={n}
            className="flex items-center gap-[10px] rounded-[7px] px-[8px] py-[7px] text-[12.5px] transition-colors duration-200 hover:bg-hover"
          >
            <span
              className={cn(
                'grid size-[26px] flex-none place-items-center rounded-full text-[11px] font-bold inset-shadow-foil',
                i % 3
                  ? 'bg-linear-135 from-[#E9E2D2] to-[#CFC5B0] text-[#4A4234]'
                  : 'bg-foil text-on-gold',
              )}
            >
              {n[0]}
            </span>
            {n}
            <small className="ml-auto text-[11px] text-fg-faint nums">
              {(i * 7 + 3) % 24}:{String((i * 13) % 60).padStart(2, '0')}
            </small>
          </div>
        ))}
      </ScrollArea>
      <ScrollArea
        type={args.type}
        scrollHideDelay={args.scrollHideDelay}
        edges={args.edges}
        orientation="horizontal"
        className="mt-[10px] h-[112px] rounded-[10px] bg-surface-2 shadow-inset"
        viewportClassName="px-[10px] pt-[10px] pb-[16px]"
        viewportProps={{ 'aria-label': '横向卡片' }}
      >
        <div className="flex w-max gap-[10px]">
          {CARDS.map((c, i) => (
            <div
              key={c}
              className="flex h-[80px] w-[120px] flex-none flex-col justify-end rounded-[8px] px-[10px] py-[8px] text-[11.5px] font-semibold text-on-gold shadow-(--aui-raised)"
              style={{ background: TINTS[i % 4] }}
            >
              {c}
            </div>
          ))}
        </div>
      </ScrollArea>
      <Controls>
        <Ctl label="显示">
          <Seg
            label="显示"
            value={args.type}
            options={[
              ['hover', '悬停显示'],
              ['always', '始终显示'],
              ['scroll', '滚动时显示'],
            ]}
            onChange={(type) => set({ type })}
          />
        </Ctl>
      </Controls>
      <Code>
        &lt;<i>ScrollArea</i> type=<b>&quot;{args.type}&quot;</b> scrollHideDelay={'{'}
        <b>{args.scrollHideDelay}</b>
        {'}'} /&gt;{' '}
        <span className="opacity-70">
          // 停止滚动 {args.scrollHideDelay / 1000} 秒后淡出，0.2 秒淡完
        </span>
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

/** Both directions, bars always shown. */
export const Both: Story = {
  render: () => (
    <ScrollArea
      type="always"
      orientation="both"
      className="h-[200px] max-w-[360px] rounded-[10px] bg-surface-2 shadow-inset"
      viewportClassName="p-[12px]"
      viewportProps={{ 'aria-label': '表格' }}
    >
      <div className="grid w-[640px] grid-cols-6 gap-[8px]">
        {Array.from({ length: 48 }, (_, i) => (
          <div
            key={i}
            className="h-[36px] rounded-[6px] bg-linear-to-b from-(--aui-pop) to-(--aui-pop-2) shadow-(--aui-raised)"
          />
        ))}
      </div>
    </ScrollArea>
  ),
};
