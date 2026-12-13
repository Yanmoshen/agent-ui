import type { Meta, StoryObj } from '@storybook/react-vite';
import { Example, range } from '../../showcase/effects-kit';
import { AmbientStages, BRANDS, BrandMark, Hint } from '../../showcase/ambient-kit';
import { Marquee, type MarqueeProps } from './marquee';

const meta = {
  title: 'Effects/Scroll/Marquee',
  component: Marquee,
  parameters: {
    docs: {
      description: {
        component:
          '跑马灯：一排 logo 或文字无缝地一直滚动（向左、向右、向上、向下），速度按每秒多少像素算，内容长短都一样快；两端柔和淡出。鼠标移上去（或键盘焦点在里面）时慢慢减速停下，移开后再慢慢加速；可以加一排反向、稍慢一点的第二行。内容只排版一次，另外补几份隐藏的副本（aria-hidden、inert）让接缝永远看不见；一条合成器动画移动整条轨道，滚出屏幕、切走标签页会停。减弱动态时不动，可以手动横向滚动。',
      },
    },
  },
  args: {
    speed: 48,
    direction: 'left',
    gap: 40,
    pauseOnHover: true,
    fadeWidth: 64,
    reverseRow: true,
    reverseRowSpeed: 0.8,
    paused: false,
    easeMs: 520,
  },
  argTypes: {
    speed: range(0, 300, 1),
    direction: { control: 'inline-radio', options: ['left', 'right', 'up', 'down'] },
    gap: range(0, 120, 1),
    pauseOnHover: { control: 'boolean' },
    fadeWidth: range(0, 200, 1),
    reverseRow: { control: 'boolean' },
    reverseRowSpeed: range(0.1, 3, 0.05),
    paused: { control: 'boolean' },
    easeMs: range(0, 2000, 10),
    as: { control: false },
  },
  render: (args) => {
    const vertical = args.direction === 'up' || args.direction === 'down';
    return (
      <div>
        <Hint>把鼠标移上去，跑马灯会慢慢停下；移开后再加速。speed 是每秒多少像素。</Hint>
        <AmbientStages>
          {() => (
            <div className="rounded-[16px] bg-surface py-[18px] shadow-elev-1">
              <div className="mb-[12px] text-center text-[12px] tracking-[0.2em] text-fg-faint">
                已有 2,000+ 品牌在用
              </div>
              <Marquee
                {...args}
                aria-label="合作品牌"
                className={vertical ? 'mx-auto h-[240px] w-[min(380px,100%)]' : undefined}
              >
                {BRANDS.map((b) => (
                  <BrandMark key={b.name} {...b} />
                ))}
              </Marquee>
            </div>
          )}
        </AmbientStages>
      </div>
    );
  },
} satisfies Meta<MarqueeProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const news = [
  '「秋日茶会」报名已开放，限 40 人',
  '金色主题 2.0 上线：更柔和的暗色',
  '会员积分可兑换手工信笺',
  '杭州旗舰店 11 月 8 日开业',
];

/** A logo wall, a quote ticker and a vertical notice board. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <AmbientStages className="gap-[22px]">
      {() => (
        <>
          <Example label="合作品牌 · 两行反向">
            <div className="w-full rounded-[16px] bg-surface py-[16px] shadow-elev-1">
              <Marquee speed={40} gap={36} reverseRow aria-label="合作品牌">
                {BRANDS.map((b) => (
                  <BrandMark key={b.name} {...b} />
                ))}
              </Marquee>
            </div>
          </Example>
          <Example label="标语 · 大字慢速 · 向右">
            <Marquee speed={28} direction="right" gap={28} fadeWidth={96} className="w-full">
              {['一笔一划', '✦', '一纸一墨', '✦', '一茶一会', '✦'].map((t, i) => (
                <span
                  key={i}
                  className={
                    t === '✦'
                      ? 'text-[18px] text-ink'
                      : 'text-[34px] font-[800] tracking-[0.08em] text-fg'
                  }
                >
                  {t}
                </span>
              ))}
            </Marquee>
          </Example>
          <Example label="公告栏 · 向上滚动">
            <div className="w-full rounded-[14px] bg-surface px-[14px] py-[10px] shadow-elev-1">
              <div className="mb-[6px] text-[12px] font-[650] text-ink">公告</div>
              <Marquee direction="up" speed={22} gap={14} fadeWidth={22} className="h-[96px]">
                {news.map((n) => (
                  <a
                    key={n}
                    href="#news"
                    onClick={(e) => e.preventDefault()}
                    className="text-[13px] text-fg no-underline hover:text-ink"
                  >
                    {n}
                  </a>
                ))}
              </Marquee>
            </div>
          </Example>
        </>
      )}
    </AmbientStages>
  ),
};
