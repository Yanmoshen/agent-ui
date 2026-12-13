import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileText, Folder, Image, Music } from 'lucide-react';
import * as React from 'react';
import { Example, ExampleThemes, PointerHint, range } from '../../showcase/effects-kit';
import { HoverStages } from '../../showcase/hover-kit';
import { HoverHighlight, type HoverHighlightProps } from './hover-highlight';

const NAV = ['首页', '发现', '作品集', '典藏馆', '关于我们'];

function Nav(props: HoverHighlightProps) {
  const [cur, setCur] = React.useState(0);
  return (
    <HoverHighlight as="nav" className="flex gap-[4px] rounded-[14px] p-[4px]" {...props}>
      {NAV.map((t, i) => (
        <a
          key={t}
          href="#nav"
          aria-current={i === cur ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault();
            setCur(i);
          }}
          className="rounded-[10px] px-[14px] py-[8px] text-[14px] font-[600] text-fg no-underline outline-none aria-[current=page]:text-ink"
        >
          {t}
        </a>
      ))}
    </HoverHighlight>
  );
}

const meta = {
  title: 'Effects/Hover/HoverHighlight',
  component: HoverHighlight,
  parameters: {
    docs: {
      description: {
        component:
          '底色跟随：在一组导航、列表或标签页里，一块柔和的金色底板滑到鼠标所在的那一项，滑动时同时调整大小；离开整组时滑回当前项（或淡出）。键盘 Tab 聚焦时同样跟随。每次切换只写一次 clip-path 的四个值；项目尺寸只在鼠标进入和尺寸变化时测量，不逐帧读取。',
      },
    },
  },
  args: { radius: 10, padding: 0, duration: 320, returnToActive: true, accent: 2 },
  argTypes: {
    radius: range(0, 24, 1),
    padding: range(-6, 12, 1),
    duration: range(80, 1000, 10),
    accent: range(0, 4, 0.5),
    active: { control: false },
    itemSelector: { control: false },
    activeSelector: { control: false },
    fill: { control: 'text' },
    as: { control: false },
  },
  render: (args) => (
    <div>
      <PointerHint>
        把鼠标在导航上左右移动：金色底板跟着滑；移出后回到当前项。点一下切换当前项。
      </PointerHint>
      <HoverStages>{() => <Nav {...args} />}</HoverStages>
    </div>
  ),
} satisfies Meta<HoverHighlightProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A nav bar, a vertical file list that fades out, and tabs. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [tab, setTab] = React.useState(1);
    return (
      <div>
        <PointerHint>把鼠标移到导航、列表和标签页上；也可以用 Tab 键移动焦点。</PointerHint>
        <ExampleThemes>
          {() => (
            <>
              <Example label="导航栏">
                <Nav />
              </Example>
              <Example label="文件列表 · 竖排、离开后淡出">
                <HoverHighlight
                  as="ul"
                  returnToActive={false}
                  radius={8}
                  accent={0}
                  className="m-0 flex w-[240px] list-none flex-col p-0"
                >
                  {(
                    [
                      [Folder, '项目资料', '12 项'],
                      [FileText, '季度报告.pdf', '2.4 MB'],
                      [Image, '封面设计.png', '880 KB'],
                      [Music, '片头音乐.mp3', '3.1 MB'],
                    ] as const
                  ).map(([Icon, n, s]) => (
                    <li key={n}>
                      <button
                        type="button"
                        className="flex w-full cursor-pointer items-center gap-[10px] border-0 bg-transparent px-[10px] py-[8px] text-left text-[13px] text-fg outline-none"
                      >
                        <Icon className="size-[16px] text-ink" />
                        <span className="flex-1">{n}</span>
                        <span className="text-[11.5px] text-fg-faint">{s}</span>
                      </button>
                    </li>
                  ))}
                </HoverHighlight>
              </Example>
              <Example label="标签页 · 底板略大于文字">
                <HoverHighlight
                  role="tablist"
                  padding={{ x: 2, y: 2 }}
                  radius={999}
                  className="inline-flex gap-[6px] rounded-full bg-surface-2 p-[4px]"
                >
                  {['日', '周', '月', '年'].map((t, i) => (
                    <button
                      key={t}
                      type="button"
                      role="tab"
                      aria-selected={i === tab}
                      onClick={() => setTab(i)}
                      className="h-[28px] cursor-pointer rounded-full border-0 bg-transparent px-[14px] text-[13px] font-[600] text-fg-muted outline-none aria-selected:text-ink"
                    >
                      {t}
                    </button>
                  ))}
                </HoverHighlight>
              </Example>
            </>
          )}
        </ExampleThemes>
      </div>
    );
  },
};
