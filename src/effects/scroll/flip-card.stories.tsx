import type { Meta, StoryObj } from '@storybook/react-vite';
import { RotateCcw } from 'lucide-react';
import * as React from 'react';
import { Example, range } from '../../showcase/effects-kit';
import { AmbientStages, Hint } from '../../showcase/ambient-kit';
import { btn } from '../../showcase/hover-kit';
import { FlipCard, type FlipCardProps } from '../follow/flip-card';

/*
 * 卡片翻面 (controlled) is the batch 7 FlipCard with `trigger="click"` or `"manual"` and the
 * controlled `flipped` / `onFlippedChange` pair.
 */
const meta = {
  title: 'Effects/Scroll/FlipCard',
  component: FlipCard,
  parameters: {
    docs: {
      description: {
        component:
          '卡片翻面（点击 / 受控）：用于单词卡、价格卡。trigger="click" 时整张卡是一个切换按钮（aria-pressed），点击或 Enter / 空格翻面，朝点击的那一侧翻过去；卡面上的链接和按钮照常工作。trigger="manual" 时卡片本身不响应，只由受控的 flipped 决定（比如外面的“翻面”按钮、月付/年付开关）。翻转时卡片微微抬起、侧面变暗、一道金光滑过，结尾有一点回弹；减弱动态时改为淡入淡出。就是 HoverPointer 里的 FlipCard，没有另做一个组件。',
      },
    },
  },
  args: {
    front: null,
    back: null,
    trigger: 'click',
    axis: 'y',
    direction: 'auto',
    duration: 760,
    lift: 40,
    highlight: 0.8,
    radius: 16,
  },
  argTypes: {
    trigger: { control: 'inline-radio', options: ['click', 'manual', 'hover', 'focus'] },
    axis: { control: 'inline-radio', options: ['y', 'x', 'auto'] },
    direction: { control: 'inline-radio', options: ['auto', 'fixed'] },
    duration: range(200, 2000, 10),
    lift: range(0, 120, 1),
    highlight: range(0, 1, 0.05),
    radius: range(0, 40, 1),
    front: { control: false },
    back: { control: false },
    flipped: { control: false },
    as: { control: false },
  },
  render: function Render(args) {
    const [flipped, setFlipped] = React.useState(false);
    return (
      <div>
        <Hint>点击卡片（或 Tab 聚焦后按 Enter）翻面；trigger 选 manual 时用下面的按钮翻。</Hint>
        <button
          type="button"
          className={`${btn.base} ${btn.soft} mb-[12px]`}
          onClick={() => setFlipped((f) => !f)}
        >
          <RotateCcw />
          翻面（受控）
        </button>
        <AmbientStages>
          {() => (
            <div className="grid min-h-[260px] place-items-center">
              <FlipCard
                {...args}
                flipped={flipped}
                onFlippedChange={setFlipped}
                aria-label="单词卡：鎏金"
                className="w-[240px]"
                front={<WordFront hanzi="鎏金" />}
                back={<WordBack pinyin="liú jīn" meaning="在器物表面涂上金汞，再烘烤使金附着。" />}
              />
            </div>
          )}
        </AmbientStages>
      </div>
    );
  },
} satisfies Meta<FlipCardProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const face =
  'flex h-[200px] flex-col items-center justify-center gap-[8px] rounded-[16px] bg-linear-to-b from-surface to-surface-tint px-[18px] text-center text-fg shadow-elev-1';

function WordFront({ hanzi }: { hanzi: string }) {
  return (
    <div className={face}>
      <span className="text-[11px] tracking-[0.3em] text-fg-faint">点击翻面</span>
      <span className="text-[52px] leading-none font-[850] text-ink">{hanzi}</span>
    </div>
  );
}
function WordBack({ pinyin, meaning }: { pinyin: string; meaning: string }) {
  return (
    <div className={face}>
      <span className="text-[18px] font-[700] text-ink">{pinyin}</span>
      <span className="text-[13px] leading-[1.7] text-fg-muted">{meaning}</span>
    </div>
  );
}

const deck = [
  { hanzi: '琥珀', pinyin: 'hǔ pò', meaning: '松柏树脂的化石，金黄透明，光从里面透出来。' },
  { hanzi: '烫金', pinyin: 'tàng jīn', meaning: '用热和压力把金箔转印到纸或皮面上。' },
  { hanzi: '经折', pinyin: 'jīng zhé', meaning: '把长卷按一定宽度反复折叠成册的装帧方式。' },
];

function Flashcards() {
  const [i, setI] = React.useState(0);
  const [flipped, setFlipped] = React.useState(false);
  const card = deck[i]!;
  const go = (d: number) => {
    setFlipped(false);
    setI((x) => (x + d + deck.length) % deck.length);
  };
  return (
    <div className="flex flex-col items-center gap-[10px]">
      <FlipCard
        key={i}
        trigger="click"
        flipped={flipped}
        onFlippedChange={setFlipped}
        aria-label={`单词卡：${card.hanzi}`}
        className="w-[230px]"
        front={<WordFront hanzi={card.hanzi} />}
        back={<WordBack pinyin={card.pinyin} meaning={card.meaning} />}
      />
      <div className="flex items-center gap-[8px]">
        <button type="button" className={`${btn.base} ${btn.text}`} onClick={() => go(-1)}>
          上一张
        </button>
        <span className="text-[12px] text-fg-muted nums">
          {i + 1} / {deck.length}
        </span>
        <button type="button" className={`${btn.base} ${btn.text}`} onClick={() => go(1)}>
          下一张
        </button>
      </div>
    </div>
  );
}

function Pricing() {
  const [yearly, setYearly] = React.useState(false);
  const side = (period: string, price: string, note: string) => (
    <div className="flex h-[190px] flex-col justify-center rounded-[16px] bg-linear-to-b from-surface to-surface-tint px-[18px] shadow-elev-1">
      <div className="text-[12px] font-[650] text-ink">专业版 · {period}</div>
      <div className="mt-[6px] text-[30px] font-[800] nums">{price}</div>
      <div className="mt-[4px] text-[12.5px] text-fg-muted">{note}</div>
      <button type="button" className={`${btn.base} ${btn.solid} mt-[12px]`}>
        立即开通
      </button>
    </div>
  );
  return (
    <div className="flex flex-col items-start gap-[10px]">
      <div
        role="radiogroup"
        aria-label="付费周期"
        className="flex gap-[4px] rounded-full bg-soft p-[3px]"
      >
        {(
          [
            ['月付', false],
            ['年付 · 省 17%', true],
          ] as const
        ).map(([label, v]) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={yearly === v}
            onClick={() => setYearly(v)}
            className={`rounded-full border-0 px-[12px] py-[5px] text-[12.5px] font-[650] ${yearly === v ? 'bg-surface text-ink shadow-elev-1' : 'bg-transparent text-soft-fg'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <FlipCard
        trigger="manual"
        axis="x"
        flipped={yearly}
        className="w-[240px]"
        front={side('月付', '¥ 98', '按月续费，随时取消')}
        back={side('年付', '¥ 980', '相当于每月 ¥ 81.7')}
      />
    </div>
  );
}

/** A flashcard deck and a pricing card flipped by a monthly / yearly switch. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <AmbientStages className="gap-[22px]">
      {() => (
        <>
          <Example label="单词卡 · 点击翻面 · 上一张 / 下一张">
            <Flashcards />
          </Example>
          <Example label="价格卡 · 由月付 / 年付开关翻面（manual，上下翻）">
            <Pricing />
          </Example>
        </>
      )}
    </AmbientStages>
  ),
};
