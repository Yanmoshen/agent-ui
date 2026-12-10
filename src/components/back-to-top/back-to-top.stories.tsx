import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { ScrollArea } from '../scroll-area/scroll-area';
import { Cell, Themes } from '../../showcase/story-kit';
import { BackToTop } from './back-to-top';

const meta = {
  title: 'Components/BackToTop',
  component: BackToTop,
  args: { threshold: 120, duration: 700, sway: true, label: '回到顶部' },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof BackToTop>;

export default meta;
type Story = StoryObj<typeof meta>;

const FILLER = [
  '这一段只是占位文字，用来把内容撑长，方便你滚动。',
  '组件库里的每个动效都是手写的 CSS 和一点点 JS，没有引入动画库。',
  '按钮只在滚动超过 120 像素以后才出现，免得一开始就挡着内容；这个距离做成了参数。',
  '回顶的时长也是参数，默认 0.7 秒，前慢中快后慢，不会一下子闪回去。',
  '打开系统的“减少动态效果”以后，飞行这些都不播放，直接回到顶部。',
  '暗色主题下金色会稍微提亮一点，气球的阴影也跟着变深。',
  '右边的滚动条是自己画的：平时很细，鼠标移上去会变粗一点，可以拖，也可以点轨道跳过去。',
  '按钮可以用 Tab 键选中，按回车或空格一样能触发，动画和鼠标点击一样。',
  '进度是按“滚了多少 / 一共能滚多少”算的，所以内容长短不同，表现是一致的。',
  '动画进行中再点按钮不会重复触发，等它落回原位才能再点。',
];

function Balloon(props: Partial<React.ComponentProps<typeof BackToTop>>) {
  const box = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  const [state, setState] = useState('往下滚试试');
  return (
    <>
      <ScrollArea
        className="h-[340px] rounded-[10px] bg-surface-2 shadow-inset"
        viewportRef={box}
        viewportClassName="px-[16px] pt-[14px] pb-[90px] pr-[30px]"
        viewportProps={{
          tabIndex: 0,
          'aria-label': '示例文章',
          onScroll: (e) => {
            const el = e.currentTarget;
            const max = el.scrollHeight - el.clientHeight;
            setP(max > 0 ? Math.round((el.scrollTop / max) * 100) : 0);
            setState(el.scrollTop > 120 ? '点右下角回到顶部' : '往下滚试试');
          },
        }}
        overlay={
          <BackToTop
            target={box}
            label="回到顶部"
            onReturn={() => setState('已回到顶部')}
            {...props}
          />
        }
      >
        <h4 className="mt-[4px] mb-[8px] text-[13px] font-semibold">金色气球</h4>
        <p className="m-0 mb-[10px] text-[12.5px] text-fg-muted">
          <b className="text-fg">往下滚一点</b>
          ，右下角会出现一个拴在小砝码上的金色气球。读得越多，气球鼓得越大，一直在轻轻摆。
        </p>
        <p className="m-0 mb-[10px] text-[12.5px] text-fg-muted">
          点它，气球挣开砝码往上飘，页面就像被它拎着一样回到顶部。
        </p>
        {[0, 1, 2].flatMap((k) =>
          FILLER.map((t, i) => (
            <p key={`${k}-${i}`} className="m-0 mb-[10px] text-[12.5px] text-fg-muted">
              {t}
            </p>
          )),
        )}
        <p className="m-0 text-[12.5px] text-fg-muted">
          <b className="text-fg">到底了。</b>现在点右下角的按钮试试。
        </p>
      </ScrollArea>
      <div className="mt-[10px] flex justify-between text-[12px] text-fg-muted tabular-nums">
        <span>
          已读 <b className="font-semibold text-ink">{p}%</b>
        </span>
        <span>{state}</span>
      </div>
    </>
  );
}

function Demo() {
  return (
    <Cell
      n="11"
      title="回到顶部"
      en="BackToTop"
      hint="往下滚时，角落的小气球慢慢鼓起来，越大读得越多。点一下，气球挣开小砝码往上飘，页面被它“拎”着回到顶部；到顶后它缩回小小一个，飘下来重新拴好。"
    >
      <Balloon />
    </Cell>
  );
}

export const Playground: Story = { render: (args) => <Balloon {...args} /> };

/** The gold balloon (prototype variant 3) in a scroll box with the thin gold scrollbar. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** No idle sway. */
export const Still: Story = { args: { sway: false }, render: (args) => <Balloon {...args} /> };
