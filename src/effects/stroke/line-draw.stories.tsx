import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { EnterExamples, EnterThemes, Example, range } from '../../showcase/effects-kit';
import { LineDraw } from './line-draw';

const GOLD = 'var(--aui-fx-st-s3)';
const PALE = 'var(--aui-fx-st-s2)';

/** A champagne coupe with bubbles and two sparkles (story art). */
function Coupe({ size = 220 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={(size * 170) / 220}
      viewBox="0 0 220 170"
      fill="none"
      stroke={GOLD}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="香槟杯"
    >
      <path
        d="M52 44 Q110 36 168 44 Q162 98 110 104 Q58 98 52 44 Z"
        fill={PALE}
        fillOpacity={0.35}
      />
      <path d="M60 58 Q110 64 160 58" />
      <line x1="110" y1="104" x2="110" y2="146" />
      <ellipse cx="110" cy="150" rx="34" ry="6.5" fill={PALE} fillOpacity={0.3} />
      <circle cx="96" cy="80" r="3" />
      <circle cx="118" cy="72" r="2.2" />
      <circle cx="108" cy="90" r="1.8" />
      <circle cx="126" cy="86" r="2.6" />
      <polyline points="34 18 37 27 46 30 37 33 34 42 31 33 22 30 31 27 34 18" />
      <polyline points="184 70 186 76 192 78 186 80 184 86 182 80 176 78 182 76 184 70" />
      <path d="M150 20 q6 -10 14 -2 q6 8 16 -2" />
    </svg>
  );
}

const meta = {
  title: 'Effects/Stroke/LineDraw',
  component: LineDraw,
  parameters: {
    docs: {
      description: {
        component:
          '线条自画：放进来的任何 SVG（path、line、circle、ellipse、rect、polyline、polygon）自己一笔一笔画出来：按文档顺序、同时、或打乱顺序，节奏像手画（落笔慢、中段快、收笔慢、略不均匀），笔尖一点亮光领着线走，线画完后填充色淡入。每个元素的长度只在挂载和尺寸变化时量一次；笔尖和填充是画的时候临时加的，画完移除，你的元素恢复原样。',
      },
    },
  },
  args: {
    duration: 1100,
    stagger: 160,
    order: 'sequence',
    easing: 'pen',
    delay: 0,
    fillAfter: true,
    fillDuration: 600,
    penGlow: 0.7,
    seed: 1,
    trigger: 'mount',
    onComplete: fn(),
  },
  argTypes: {
    duration: range(200, 4000, 50),
    stagger: range(0, 1000, 10),
    order: { control: 'inline-radio', options: ['sequence', 'together', 'random'] },
    easing: { control: 'select', options: ['pen', 'smooth', 'out', 'inOut', 'linear'] },
    delay: range(0, 2000, 50),
    fillDuration: range(0, 2000, 50),
    penGlow: range(0, 1, 0.05),
    seed: range(1, 50, 1),
    trigger: { control: 'inline-radio', options: ['mount', 'inView', 'hover', 'manual'] },
    as: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: (args) => (
    <EnterThemes fontSize={16} fontWeight={400}>
      {(playKey) => (
        <LineDraw {...args} playKey={playKey}>
          <Coupe />
        </LineDraw>
      )}
    </EnterThemes>
  ),
} satisfies Meta<typeof LineDraw>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A monogram mark, a chart that draws its line then fills, and a signature flourish. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="品牌标志 · 依次画出">
            <LineDraw playKey={playKey} duration={900} stagger={220}>
              <svg
                width="120"
                height="120"
                viewBox="0 0 120 120"
                fill="none"
                stroke={GOLD}
                strokeWidth={2}
                strokeLinecap="round"
                role="img"
                aria-label="A 字徽标"
              >
                <circle cx="60" cy="60" r="52" />
                <circle cx="60" cy="60" r="46" strokeWidth={0.8} />
                <path d="M38 86 L60 30 L82 86" strokeWidth={3} />
                <path d="M46 68 Q60 62 74 68" />
                <path d="M22 70 q-6 -18 6 -34 M98 70 q6 -18 -6 -34" strokeWidth={1.4} />
              </svg>
            </LineDraw>
          </Example>
          <Example label="趋势图 · 线画完后面积淡入">
            <LineDraw playKey={playKey} order="together" duration={1600} fillDuration={700}>
              <svg
                width="300"
                height="120"
                viewBox="0 0 300 120"
                fill="none"
                role="img"
                aria-label="季度营收上升"
              >
                <line
                  x1="10"
                  y1="110"
                  x2="290"
                  y2="110"
                  stroke="var(--color-line, #ccc)"
                  strokeWidth={1}
                />
                <polygon
                  points="10,110 10,92 60,80 110,86 160,58 210,50 250,30 290,18 290,110"
                  stroke="none"
                  fill={PALE}
                  fillOpacity={0.35}
                />
                <polyline
                  points="10,92 60,80 110,86 160,58 210,50 250,30 290,18"
                  stroke={GOLD}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                />
              </svg>
            </LineDraw>
          </Example>
          <Example label="签名花饰 · 一笔">
            <LineDraw playKey={playKey} duration={1800} penGlow={1}>
              <svg
                width="260"
                height="80"
                viewBox="0 0 260 80"
                fill="none"
                role="img"
                aria-label="签名花饰"
              >
                <path
                  d="M12 56 C30 10 52 10 46 40 C42 62 30 66 34 50 C40 30 70 30 74 48 C78 64 92 30 104 42 C114 52 120 40 132 36 C150 30 146 60 164 52 C182 44 190 24 206 34 C220 44 226 58 248 40"
                  stroke={GOLD}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
              </svg>
            </LineDraw>
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
