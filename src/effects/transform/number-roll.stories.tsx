import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { fn } from 'storybook/test';
import { Button } from '../../components/button/button';
import {
  EnterExamples,
  EnterThemes,
  Example,
  color,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { NumberRoll, type NumberRollProps } from './number-roll';

type Args = Omit<NumberRollProps, 'format'> &
  Omit<StageArgs, 'text'> & {
    formatStyle: 'decimal' | 'currency' | 'percent';
    currency: string;
    decimals: number;
    grouping: boolean;
  };

const easingArg = {
  control: 'inline-radio',
  options: ['spring', 'smooth', 'out', 'inOut', 'linear'],
} as const;

const meta = {
  title: 'Effects/Transform/NumberRoll',
  component: NumberRoll,
  parameters: {
    docs: {
      description: {
        component:
          '数字滚动：每一位数字都是一个滚轮，从右往左依次滚到新值，略微冲过头再回弹落定；滚得快时拖出两道淡淡的残影（像动态模糊），落定时闪一下金光，滚轮上下边缘渐隐，像一个鼓。支持千分位、小数、货币、前后缀；固定位数（digits）让宽度永不跳动。',
      },
    },
  },
  args: {
    fontSize: 64,
    fontWeight: 800,
    value: 128460.5,
    from: 0,
    locale: 'zh-CN',
    formatStyle: 'decimal',
    currency: 'CNY',
    decimals: 2,
    grouping: true,
    prefix: '¥',
    suffix: '',
    digits: 0,
    leading: 'blank',
    duration: 1400,
    stagger: 70,
    direction: 'trend',
    turns: 0,
    easing: 'spring',
    overshoot: 0.22,
    blur: 0.55,
    trail: 26,
    glint: 0.85,
    glintDuration: 520,
    lineHeight: 1.18,
    fade: 0.16,
    animateOnMount: true,
    onComplete: fn(),
  },
  argTypes: {
    fontSize: stageArgTypes.fontSize,
    fontWeight: stageArgTypes.fontWeight,
    value: { control: { type: 'number', step: 1 } },
    from: { control: { type: 'number', step: 1 } },
    locale: { control: 'select', options: ['zh-CN', 'en-US', 'de-DE', 'fr-FR', 'ar-EG', 'hi-IN'] },
    formatStyle: {
      control: 'inline-radio',
      options: ['decimal', 'currency', 'percent'],
      name: 'format.style',
      table: { category: 'Format' },
    },
    currency: {
      control: 'text',
      name: 'format.currency',
      table: { category: 'Format' },
      if: { arg: 'formatStyle', eq: 'currency' },
    },
    decimals: { ...range(0, 4, 1), name: 'format decimals', table: { category: 'Format' } },
    grouping: { control: 'boolean', name: 'format.useGrouping', table: { category: 'Format' } },
    prefix: { control: 'text', table: { category: 'Format' } },
    suffix: { control: 'text', table: { category: 'Format' } },
    digits: { ...range(0, 12, 1), table: { category: 'Format' } },
    leading: {
      control: 'inline-radio',
      options: ['blank', 'dim', 'zero'],
      table: { category: 'Format' },
    },
    duration: range(150, 4000, 50),
    stagger: range(0, 300, 5),
    direction: { control: 'inline-radio', options: ['trend', 'shortest', 'up', 'down'] },
    turns: range(0, 3, 1),
    easing: easingArg,
    overshoot: range(0, 0.6, 0.01),
    blur: range(0, 1, 0.05),
    trail: range(0, 80, 1),
    glint: range(0, 1, 0.05),
    glintDuration: range(100, 1500, 20),
    lineHeight: range(1, 1.6, 0.01),
    fade: range(0, 0.45, 0.01),
    color,
    as: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: ({ fontSize, fontWeight, formatStyle, currency, decimals, grouping, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <NumberRoll
          {...args}
          playKey={playKey}
          format={{
            style: formatStyle,
            currency: formatStyle === 'currency' ? currency || 'CNY' : undefined,
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
            useGrouping: grouping,
          }}
        />
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const PRICES = [1299, 1899, 2499, 999, 3688];

function Price({ playKey }: { playKey: number }) {
  const [i, setI] = React.useState(0);
  return (
    <div className="flex items-end gap-[14px]">
      <NumberRoll
        playKey={playKey}
        value={PRICES[i]!}
        prefix="¥"
        format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
        digits={4}
        className="text-[48px] leading-none font-[800]"
      />
      <Button size="sm" variant="soft" onClick={() => setI((x) => (x + 1) % PRICES.length)}>
        换一档
      </Button>
    </div>
  );
}

function Visitors({ playKey }: { playKey: number }) {
  const [v, setV] = React.useState(86420);
  React.useEffect(() => {
    const t = setInterval(() => setV((x) => x + 3 + Math.floor(Math.random() * 40)), 2200);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="flex items-baseline gap-[8px] text-fg-muted">
      <NumberRoll
        playKey={playKey}
        value={v}
        from={v - 120}
        digits={7}
        leading="dim"
        direction="up"
        stagger={45}
        className="text-[40px] font-[750]"
      />
      <span className="text-[14px]">位访客</span>
    </span>
  );
}

function Rate({ playKey }: { playKey: number }) {
  const [v, setV] = React.useState(0.1284);
  return (
    <div className="flex items-center gap-[14px]">
      <NumberRoll
        playKey={playKey}
        value={v}
        format={{ style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 }}
        digits={2}
        className="text-[36px] font-[750]"
      />
      <Button size="sm" variant="soft" onClick={() => setV((x) => +(x + 0.0371).toFixed(4))}>
        上涨
      </Button>
      <Button
        size="sm"
        variant="soft"
        onClick={() => setV((x) => +Math.max(0, x - 0.0219).toFixed(4))}
      >
        下跌
      </Button>
    </div>
  );
}

/** A price that changes tier, a live visitor counter with fixed digits, and a rate with a trend. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="价格 · 固定四位整数，宽度不跳">
            <Price playKey={playKey} />
          </Example>
          <Example label="计数器 · 只向上滚，前导位淡显">
            <Visitors playKey={playKey} />
          </Example>
          <Example label="涨跌幅 · 随趋势向上或向下滚">
            <Rate playKey={playKey} />
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
