import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Cell, Themes } from '../../showcase/story-kit';
import { Slider } from './slider';

const meta = {
  title: 'Components/Slider',
  component: Slider,
  args: { defaultValue: [40], min: 0, max: 100, step: 1, 'aria-label': '音量' },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

const QL = ['流畅', '标清', '高清', '超清', '原画'];
const Lab = ({ children }: { children: React.ReactNode }) => (
  <span className="mb-[6px] block text-[12px] font-[550] text-fg">{children}</span>
);
const Sub = ({ children }: { children: React.ReactNode }) => (
  <span className="mt-[14px] mb-[6px] block text-[11px] text-fg-faint">{children}</span>
);
const Val = ({ children }: { children: React.ReactNode }) => (
  <span className="font-aui-mono text-[12px] font-semibold text-ink nums">{children}</span>
);

function Demo() {
  const [vol, setVol] = useState([40]);
  const [q, setQ] = useState([2]);
  const [price, setPrice] = useState([200, 680]);
  return (
    <Cell
      n="02"
      title="滑块"
      en="Slider"
      hint="拖动时金色的填充段里有光流动，头顶浮出数值；可以吸附到刻度，也可以取一个范围。点轨道直接跳过去，方向键微调。"
    >
      <Lab>
        音量 <Val>{vol[0]}</Val>
      </Lab>
      <Slider aria-label="音量" value={vol} onValueChange={setVol} />
      <Sub>吸附刻度</Sub>
      <Slider
        aria-label="清晰度"
        value={q}
        onValueChange={setQ}
        min={0}
        max={4}
        step={1}
        marks={QL.map((label, value) => ({ value, label }))}
        formatValue={(v) => QL[v] ?? String(v)}
      />
      <Sub>
        价格范围{' '}
        <Val>
          ¥{price[0]} – ¥{price[1]}
        </Val>
      </Sub>
      <Slider
        aria-label="价格"
        thumbLabels={['最低价', '最高价']}
        value={price}
        onValueChange={setPrice}
        max={1000}
        step={10}
        formatValue={(v) => `¥${v}`}
      />
    </Cell>
  );
}

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-[360px] pt-6">
      <Slider {...args} />
    </div>
  ),
};

/** Prototype card 02: single value, snapping to labelled ticks, and a price range. */
export const Overview: Story = { render: () => <Demo /> };

export const LightAndDark: Story = { render: () => <Themes>{() => <Demo />}</Themes> };

/** Uneven marks without a step: the thumb snaps to the marks and arrows walk between them. */
export const UnevenMarks: Story = {
  render: () => (
    <div className="max-w-[360px] pt-6">
      <Slider
        aria-label="并发数"
        defaultValue={[8]}
        min={1}
        max={64}
        marks={[1, 2, 4, 8, 16, 32, 64]}
      />
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div className="max-w-[360px] pt-6">
      <Slider aria-label="音量" defaultValue={[60]} disabled />
    </div>
  ),
};
