import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { fn } from 'storybook/test';
import { Button } from '../../components/button/button';
import {
  EnterExamples,
  EnterThemes,
  Example,
  range,
  stageArgTypes,
  type StageArgs,
} from '../../showcase/effects-kit';
import { FlapDisplay, type FlapDisplayProps } from './flap-display';

type Args = Omit<FlapDisplayProps, 'charset'> &
  Omit<StageArgs, 'text'> & { charsetName: string; customCharset: string };

const meta = {
  title: 'Effects/Transform/FlapDisplay',
  component: FlapDisplay,
  parameters: {
    docs: {
      description: {
        component:
          '机场翻牌：每个字格的上半页向下翻落，一路翻过中间的字符直到目标；翻落的页随角度变暗、掠过一道反光，露出的半页先在阴影里再亮起来，最后一页落下时轻轻回弹。中间有铰链线和两端的小销钉。可选轻微的“咔嗒”声（默认关）。',
      },
    },
  },
  args: {
    fontSize: 56,
    fontWeight: 700,
    value: 'SHANGHAI 08:45',
    charsetName: 'board',
    customCharset: ' 0123456789',
    length: 14,
    align: 'left',
    uppercase: true,
    flipDuration: 72,
    landDuration: 300,
    bounce: 14,
    stagger: 45,
    maxFlips: 12,
    cellWidth: 0.8,
    cellHeight: 1.24,
    glyphSize: 0.78,
    gap: 0.07,
    radius: 0.1,
    cellStyle: 'gold-on-dark',
    sound: false,
    volume: 0.22,
    animateOnMount: true,
    onComplete: fn(),
  },
  argTypes: {
    fontSize: stageArgTypes.fontSize,
    fontWeight: stageArgTypes.fontWeight,
    value: { control: 'text' },
    charsetName: {
      control: 'select',
      options: ['board', 'alnum', 'alpha', 'digits', 'custom'],
      name: 'charset',
    },
    customCharset: {
      control: 'text',
      name: 'charset (custom)',
      if: { arg: 'charsetName', eq: 'custom' },
    },
    length: range(1, 24, 1),
    align: { control: 'inline-radio', options: ['left', 'right'] },
    flipDuration: range(20, 300, 2),
    landDuration: range(60, 900, 10),
    bounce: range(0, 40, 1),
    stagger: range(0, 300, 5),
    maxFlips: range(1, 60, 1),
    cellWidth: range(0.5, 1.6, 0.02),
    cellHeight: range(0.8, 2, 0.02),
    glyphSize: range(0.4, 1.2, 0.02),
    gap: range(0, 0.4, 0.01),
    radius: range(0, 0.3, 0.01),
    cellStyle: { control: 'inline-radio', options: ['gold-on-dark', 'dark-on-gold'] },
    volume: { ...range(0, 1, 0.05), if: { arg: 'sound' } },
    as: { control: false },
    playKey: { control: false },
    actionRef: { control: false },
  },
  render: ({ fontSize, fontWeight, charsetName, customCharset, ...args }) => (
    <EnterThemes fontSize={fontSize} fontWeight={fontWeight}>
      {(playKey) => (
        <FlapDisplay
          {...args}
          playKey={playKey}
          charset={charsetName === 'custom' ? customCharset : charsetName}
        />
      )}
    </EnterThemes>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const FLIGHTS = [
  [
    ['08:45', 'MU5101', '北京首都', 'BOARDING'],
    ['09:10', 'CA1858', '上海虹桥', 'ON TIME'],
    ['09:35', 'CZ3539', '广州白云', 'DELAYED'],
  ],
  [
    ['09:10', 'CA1858', '上海虹桥', 'BOARDING'],
    ['09:35', 'CZ3539', '广州白云', 'ON TIME'],
    ['10:05', 'HU7605', '成都天府', 'GATE 12'],
  ],
];

function Board({ playKey }: { playKey: number }) {
  const [page, setPage] = React.useState(0);
  const rows = FLIGHTS[page]!;
  return (
    <div className="flex flex-col items-start gap-[10px]">
      <div className="grid gap-[6px] rounded-[12px] bg-[#12100c] p-[12px] text-[22px] font-[700] shadow-elev-2">
        <div className="grid grid-cols-[repeat(4,auto)] gap-x-[14px] px-[2px] text-[11px] font-[600] tracking-[0.12em] text-[#bfa76a]">
          <span>时间</span>
          <span>航班</span>
          <span>目的地</span>
          <span>状态</span>
        </div>
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[repeat(4,auto)] gap-x-[14px]">
            <FlapDisplay playKey={playKey} value={r[0]!} length={5} stagger={30} />
            <FlapDisplay playKey={playKey} value={r[1]!} length={6} stagger={30} />
            <FlapDisplay playKey={playKey} value={r[2]!} length={4} stagger={60} cellWidth={1.1} />
            <FlapDisplay playKey={playKey} value={r[3]!} length={8} stagger={30} />
          </div>
        ))}
      </div>
      <Button size="sm" variant="soft" onClick={() => setPage((p) => (p + 1) % FLIGHTS.length)}>
        刷新航班
      </Button>
    </div>
  );
}

function Countdown({ playKey }: { playKey: number }) {
  const [s, setS] = React.useState(3 * 3600 + 25 * 60 + 9);
  React.useEffect(() => {
    const t = setInterval(() => setS((x) => (x > 0 ? x - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    <FlapDisplay
      playKey={playKey}
      value={`${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`}
      charset=" 0123456789:"
      cellStyle="dark-on-gold"
      flipDuration={50}
      landDuration={260}
      className="text-[44px] font-[800]"
    />
  );
}

/** A departure board (Chinese cities fall in one flip each), and a countdown on gold flaps. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <EnterExamples>
      {(playKey) => (
        <>
          <Example label="出发航班 · 点“刷新航班”换一屏">
            <Board playKey={playKey} />
          </Example>
          <Example label="倒计时 · 金底墨字">
            <Countdown playKey={playKey} />
          </Example>
        </>
      )}
    </EnterExamples>
  ),
};
