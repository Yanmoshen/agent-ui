import type { Meta, StoryObj } from '@storybook/react-vite';
import { Art } from '../../showcase/hover-kit';
import { range } from '../../showcase/effects-kit';
import {
  AmbientStages,
  Hint,
  RIDGES,
  Ridge,
  RidgeDefs,
  ScrollCue,
} from '../../showcase/ambient-kit';
import { Parallax } from './parallax';
import { ScrollReveal, type ScrollRevealProps } from './scroll-reveal';

const meta = {
  title: 'Effects/Scroll/ScrollReveal',
  component: ScrollReveal,
  parameters: {
    docs: {
      description: {
        component:
          '滚动进场：一组内容滚进视口时依次进场——上浮淡入、从右侧滑入、轻微放大、由模糊变清晰（只用于小元素），或被一道金色的边从左到右揭开。同一批进入视口的元素按文档顺序错开，之后进来的另起一轮；可以只播一次，也可以离开视口后再次播放。每组只有一个 IntersectionObserver，没有滚动监听；每个元素只切换一个 data 属性，过渡由 CSS 完成（transform、opacity、clip-path）。没有脚本时内容照常显示；减弱动态时直接显示。',
      },
    },
  },
  args: {
    variant: 'fade-up',
    distance: 28,
    duration: 760,
    stagger: 90,
    maxStagger: 720,
    delay: 0,
    once: true,
    threshold: 0.18,
    blur: 10,
    blurMaxArea: 120000,
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['fade-up', 'fade-left', 'zoom', 'blur-in', 'gold-wipe'],
    },
    distance: range(0, 120, 1),
    duration: range(100, 2000, 10),
    stagger: range(0, 400, 5),
    maxStagger: range(0, 2000, 10),
    delay: range(0, 1000, 10),
    once: { control: 'boolean' },
    threshold: range(0, 1, 0.01),
    blur: range(0, 30, 1),
    blurMaxArea: range(10000, 400000, 10000),
    as: { control: false },
    itemSelector: { control: false },
    rootMargin: { control: 'text' },
  },
  render: (args) => (
    <div>
      <Hint>向下滚动页面，卡片按顺序进场；关掉 once 后，滚回去再滚下来会重新播放。</Hint>
      <AmbientStages>
        {() => (
          <div>
            <ScrollCue />
            <ScrollReveal {...args} className="grid grid-cols-2 gap-[12px]">
              {['冷萃', '手冲', '拿铁', '金箔', '抹茶', '红茶', '乌龙', '白茶'].map((t, i) => (
                <div key={t} className="overflow-hidden rounded-[14px] bg-surface shadow-elev-1">
                  <div className="h-[80px]">
                    <Art tone={(['gold', 'ink', 'rose', 'jade'] as const)[i % 4]} glyph={t[0]!} />
                  </div>
                  <div className="px-[12px] py-[10px] text-[13.5px] font-[650]">{t}</div>
                </div>
              ))}
            </ScrollReveal>
            <ScrollCue label="继续" className="h-[50vh]" />
          </div>
        )}
      </AmbientStages>
    </div>
  ),
} satisfies Meta<ScrollRevealProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const steps = [
  ['选纸', '从十二种手工纸里挑一张，摸得到纤维。'],
  ['压印', '老师傅用铜版压出你的名字，深浅刚好。'],
  ['烫金', '金箔在 110 ℃ 时贴合，冷却后闪一下。'],
  ['装帧', '线装或经折，按你喜欢的方式翻页。'],
];

/** A long page: a parallax header, then sections revealed with different variants. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div>
      <Hint>一整页：视差标题，向下滚动，各个区块用不同方式进场。</Hint>
      <RidgeDefs />
      <AmbientStages>
        {() => (
          <div className="flex flex-col gap-[40px]">
            <Parallax className="h-[300px] rounded-[18px] bg-linear-to-b from-[#fbf0cf] to-[#f3d58a]">
              <Parallax.Layer depth={0.9} className="absolute inset-0">
                <div className="absolute top-[34px] right-[64px] size-[70px] rounded-full bg-[radial-gradient(circle,#fff6d8,#f3d58a_60%,transparent_72%)]" />
              </Parallax.Layer>
              <Parallax.Layer depth={0.6} className="absolute inset-0">
                <Ridge tone="far" d={RIDGES.far} />
              </Parallax.Layer>
              <Parallax.Layer depth={0.35} className="absolute inset-0">
                <Ridge tone="mid" d={RIDGES.mid} />
              </Parallax.Layer>
              <Parallax.Layer depth={-0.15} className="absolute inset-x-0 top-[56px] text-center">
                <div className="text-[12px] tracking-[0.4em] text-[#6f4c08]">GILDED · 鎏金</div>
                <div className="mt-[6px] text-[30px] font-[850] text-[#3a2a06]">一封信的旅程</div>
              </Parallax.Layer>
              <Parallax.Layer depth={-0.3} className="absolute inset-0">
                <Ridge tone="near" d={RIDGES.near} />
              </Parallax.Layer>
            </Parallax>
            <ScrollCue label="向下滚动" className="h-[40vh]" />
            <ScrollReveal variant="gold-wipe" duration={900}>
              <h3 className="m-0 text-[24px] font-[800] text-fg">四道工序</h3>
            </ScrollReveal>
            <ScrollReveal variant="fade-up" stagger={120} className="flex flex-col gap-[12px]">
              {steps.map(([t, d], i) => (
                <div
                  key={t}
                  className="flex gap-[14px] rounded-[14px] bg-surface p-[14px] shadow-elev-1"
                >
                  <span className="grid size-[34px] flex-none place-items-center rounded-full bg-soft text-[14px] font-[750] text-ink nums">
                    {i + 1}
                  </span>
                  <div>
                    <div className="text-[15px] font-[700]">{t}</div>
                    <div className="mt-[2px] text-[13px] text-fg-muted">{d}</div>
                  </div>
                </div>
              ))}
            </ScrollReveal>
            <ScrollReveal variant="zoom" stagger={80} className="grid grid-cols-3 gap-[10px]">
              {(['gold', 'rose', 'jade', 'ink', 'gold', 'rose'] as const).map((tone, i) => (
                <div key={i} className="h-[86px] overflow-hidden rounded-[12px]">
                  <Art tone={tone} glyph={'纸墨金茶印书'[i]!} className="[&>span]:text-[30px]" />
                </div>
              ))}
            </ScrollReveal>
            <ScrollReveal variant="blur-in" stagger={60} className="flex flex-wrap gap-[8px]">
              {['手工纸', '铜版压印', '24K 金箔', '线装', '编号证书', '礼盒'].map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-soft px-[12px] py-[6px] text-[12.5px] font-[600] text-soft-fg"
                >
                  {t}
                </span>
              ))}
            </ScrollReveal>
            <ScrollReveal variant="fade-left" distance={40}>
              <blockquote className="m-0 rounded-[14px] bg-surface-2 px-[18px] py-[16px] text-[14px] leading-[1.9] text-fg">
                “收到信的那天下着雨，拆开时金色的字在灯下亮了一下。”
                <div className="mt-[6px] text-[12px] text-fg-muted">— 一位读者</div>
              </blockquote>
            </ScrollReveal>
            <ScrollCue label="到底了" className="h-[30vh]" />
          </div>
        )}
      </AmbientStages>
    </div>
  ),
};
