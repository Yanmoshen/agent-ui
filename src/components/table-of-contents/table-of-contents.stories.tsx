import type { Meta, StoryObj } from '@storybook/react-vite';
import { useId, useRef } from 'react';
import { ScrollArea } from '../scroll-area/scroll-area';
import { Cell, Themes } from '../../showcase/story-kit';
import { ReadingProgress, TableOfContents, type TocItem } from './table-of-contents';

const meta = {
  title: 'Components/TableOfContents',
  component: TableOfContents,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof TableOfContents>;

export default meta;
type Story = StoryObj<typeof meta>;

const SECTIONS: Array<{ key: string; title: string; level: 1 | 2; body: string[] }> = [
  {
    key: 'install',
    title: '安装',
    level: 1,
    body: [
      '用 pnpm 安装 agent-ui，再装上 React 19。组件都是按需引入，没用到的不会打进包里。',
      '如果项目已经用了 Tailwind，样式会自动接上主题变量。',
    ],
  },
  {
    key: 'styles',
    title: '引入样式',
    level: 1,
    body: ['在入口文件里引入一次 agent-ui.css，所有组件的颜色、圆角、光影都从这里来。'],
  },
  {
    key: 'theme',
    title: '主题',
    level: 1,
    body: ['主题全部是 CSS 变量，可以整体换色，也可以只改一个组件。'],
  },
  { key: 'light', title: '亮色', level: 2, body: ['底色是暖白，主色是从浅金到烫金的金箔渐变。'] },
  { key: 'dark', title: '暗色', level: 2, body: ['底色接近黑，金色调亮一些，阴影换成更深的黑。'] },
  {
    key: 'components',
    title: '组件',
    level: 1,
    body: ['一共 259 个，分成底座、效果、数据和其余四大类。'],
  },
  {
    key: 'buttons',
    title: '按钮',
    level: 2,
    body: ['按钮没有边框，层级只靠底色深浅区分：实底、浅底、文字。'],
  },
  {
    key: 'forms',
    title: '表单',
    level: 2,
    body: ['输入框是下沉的，报错和提示共用一行，出现时不会把下面的内容挤下去。'],
  },
  {
    key: 'faq',
    title: '常见问题',
    level: 1,
    body: [
      '动画都是自己写的 CSS，没有引入动画库；打开系统的“减少动态效果”后，所有动画都会关掉。',
      '暗色和亮色可以跟随系统，也可以手动切换。',
    ],
  },
];

function Article() {
  const uid = useId().replace(/:/g, '');
  const box = useRef<HTMLDivElement>(null);
  const items: TocItem[] = SECTIONS.map((s) => ({
    id: `${uid}-${s.key}`,
    label: s.title,
    level: s.level,
  }));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_112px] gap-[12px]">
      <ScrollArea
        className="h-[270px] rounded-[10px] bg-surface-2 shadow-inset"
        viewportRef={box}
        viewportClassName="px-[14px] pb-[14px]"
        viewportProps={{ tabIndex: 0, 'aria-label': '示例文章' }}
      >
        <ReadingProgress target={box} className="sticky top-0 z-[2] -mx-[14px] mb-[4px]" />
        {SECTIONS.map((s, i) => {
          const H = s.level === 1 ? 'h4' : 'h5';
          return (
            <section key={s.key}>
              <H
                id={items[i]?.id}
                className={
                  s.level === 1
                    ? 'mt-[12px] mb-[4px] text-[13.5px] font-semibold'
                    : 'mt-[10px] mb-[3px] text-[12.5px] font-semibold text-fg'
                }
              >
                {s.title}
              </H>
              {s.body.map((p) => (
                <p key={p} className="m-0 mb-[8px] text-[12.5px] leading-[1.75] text-fg-muted">
                  {p}
                </p>
              ))}
            </section>
          );
        })}
      </ScrollArea>
      <TableOfContents
        items={items}
        target={box}
        label="目录"
        progressLabel={(p) => `已读 ${p}%`}
      />
    </div>
  );
}

function Demo() {
  return (
    <Cell
      n="10"
      title="目录锚点"
      en="TableOfContents"
      hint="在左边滚动文章，右边目录的金色光条会滑到当前读到的小节，顶部细线显示读了多少。点目录平滑滚过去，到达的标题会亮一下。"
    >
      <Article />
    </Cell>
  );
}

export const Playground: Story = { args: { items: [] }, render: () => <Article /> };

/** Prototype card 10: an article in a scroll box with its table of contents. */
export const Overview: Story = { args: { items: [] }, render: () => <Demo /> };

export const LightAndDark: Story = {
  args: { items: [] },
  render: () => <Themes>{() => <Demo />}</Themes>,
};
