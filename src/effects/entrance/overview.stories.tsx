import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { ReplayButton } from '../../showcase/effects-kit';
import { Stage } from '../../showcase/story-kit';
import {
  BounceIn,
  FlipIn,
  LineReveal,
  StaggerFade,
  TrackingExpand,
  Typewriter,
  WaveText,
  WeightBreathe,
} from '../index';

const meta = {
  title: 'Effects/Entrance/Overview',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: '八种逐字出场效果并排，亮色与暗色各一份；“全部重播”让它们一起再来一次。',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const items = (k: number) => [
  { zh: '打字机', en: 'Typewriter', node: <Typewriter playKey={k}>你好，世界</Typewriter> },
  { zh: '逐字浮现', en: 'StaggerFade', node: <StaggerFade playKey={k}>逐字浮现</StaggerFade> },
  { zh: '弹跳入场字', en: 'BounceIn', node: <BounceIn playKey={k}>弹跳入场</BounceIn> },
  { zh: '波浪字', en: 'WaveText', node: <WaveText playKey={k}>波浪起伏</WaveText> },
  { zh: '逐字 3D 翻入', en: 'FlipIn', node: <FlipIn playKey={k}>翻转入场</FlipIn> },
  {
    zh: '逐行揭开',
    en: 'LineReveal',
    node: (
      <LineReveal playKey={k} lines={['一行一行', '揭开']} className="text-[34px] leading-[1.25]" />
    ),
  },
  {
    zh: '字距展开',
    en: 'TrackingExpand',
    node: <TrackingExpand playKey={k}>字距展开</TrackingExpand>,
  },
  {
    zh: '可变字重呼吸',
    en: 'WeightBreathe',
    node: <WeightBreathe playKey={k}>呼吸之间</WeightBreathe>,
  },
];

function Grid({ playKey }: { playKey: number }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[12px]">
      {items(playKey).map((it) => (
        <figure
          key={it.en}
          className="m-0 flex min-h-[150px] flex-col overflow-hidden rounded-card bg-linear-to-b from-surface to-surface-tint px-[16px] pt-[12px] pb-[20px] shadow-elev-1"
        >
          <figcaption className="flex items-baseline gap-[6px] text-[12.5px] font-[650] text-fg">
            {it.zh}
            <span className="text-[11px] font-medium text-fg-faint">{it.en}</span>
          </figcaption>
          <div className="flex flex-1 items-center justify-center pt-[8px] text-center text-[40px] leading-[1.2] font-[800]">
            {it.node}
          </div>
        </figure>
      ))}
    </div>
  );
}

/** All eight side by side, on the light page and on the dark page, with one replay-all button. */
export const Overview: Story = {
  render: function Render() {
    const [playKey, setPlayKey] = React.useState(0);
    return (
      <div className="flex flex-col items-start gap-[16px]">
        <ReplayButton label="全部重播" onClick={() => setPlayKey((k) => k + 1)} />
        <Stage theme="light" className="w-full">
          <Grid playKey={playKey} />
        </Stage>
        <Stage theme="dark" className="w-full">
          <Grid playKey={playKey} />
        </Stage>
      </div>
    );
  },
};
