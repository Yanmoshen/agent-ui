import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  hotWords,
  largeWordCloud,
  nextSeed,
  range,
} from '../../showcase/chart-kit';
import { WordCloud, type WordCloudProps } from '../word-cloud';

const initial = hotWords(1);
const large = largeWordCloud(200, 73);

const meta = {
  title: 'Charts/WordCloud',
  component: WordCloud,
  parameters: {
    docs: {
      description: {
        component:
          '词云图：中文热词按权重映射字号，支持水平与可选竖排混排，头部热词以金箔质感突出显示，悬停高亮词条并展示权重与排名。词条排布采用分片异步算法，200 词排布不阻塞主线程。',
      },
    },
  },
  args: {
    data: initial,
    title: '行业年度技术热词',
    description: '讨论热度指数',
    padding: 4,
    verticalRatio: 0.2,
    topGoldCount: 3,
    spiral: 'archimedean',
    seed: 42,
    foil: true,
    height: 310,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    spiral: { control: 'inline-radio', options: ['archimedean', 'rectangular'] },
    fontSizeRange: { control: false },
    fontWeightRange: { control: false },
    onWordSelect: { control: false },
    padding: range(1, 12, 1),
    verticalRatio: range(0, 0.5, 0.05),
    topGoldCount: range(0, 8, 1),
    seed: range(1, 200, 1),
    maxWords: range(20, 250, 10),
    enterMs: range(0, 1500, 50),
  },
  render: (args) => (
    <ChartPlayground
      initial={initial}
      next={() => hotWords(nextSeed())}
      hint="悬停任意词条查看权重与排名；调节 verticalRatio 可切换纯水平或横竖混排。"
    >
      {(words, playKey) => <WordCloud {...args} data={words} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<WordCloudProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Horizontal-only rectangular spiral and customer feedback tags. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <WordCloud
            title="用户好评关键词 · 纯水平矩形螺旋"
            description="近 30 天反馈"
            verticalRatio={0}
            spiral="rectangular"
            topGoldCount={4}
            data={[
              { text: '顺滑流畅', value: 620 },
              { text: '质感高级', value: 540 },
              { text: '暗色护眼', value: 490 },
              { text: '响应迅速', value: 440 },
              { text: '交互细腻', value: 390 },
              { text: '配色温润', value: 355 },
              { text: '开箱即用', value: 320 },
              { text: '文档清晰', value: 295 },
              { text: '键盘友好', value: 270 },
              { text: '层次分明', value: 250 },
              { text: '动效克制', value: 230 },
              { text: '排版工整', value: 210 },
              { text: '细节到位', value: 190 },
              { text: '体积轻巧', value: 175 },
              { text: '稳定可靠', value: 160 },
              { text: '上手简单', value: 145 },
            ]}
            height={260}
          />
          <WordCloud
            title="内容检索热词 · 较多竖排"
            description="搜索频次"
            verticalRatio={0.35}
            data={hotWords(29)}
            height={260}
          />
        </>
      )}
    </ChartExamples>
  ),
};

/** 200-word Chinese stress story: chunked non-blocking layout. */
export const LargeData: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartPlayground
      initial={large}
      next={() => largeWordCloud(200, nextSeed())}
      hint="200 个中文热词：2px 位图网格 + 分片排布，不阻塞主线程。"
    >
      {(words, playKey) => (
        <WordCloud
          title="全站搜索热词池 · 200 词压测"
          description="200 词"
          data={words}
          fontSizeRange={[11, 38]}
          padding={3}
          height={340}
          playKey={playKey}
        />
      )}
    </ChartPlayground>
  ),
};
