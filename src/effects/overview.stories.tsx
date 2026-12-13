import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { ReplayButton } from '../showcase/effects-kit';
import { Stage } from '../showcase/story-kit';
import {
  CelebrateButton,
  CursorTrail,
  DustText,
  GoldDust,
  HoverSplash,
  DebossText,
  EmbossText,
  ExtrudeText,
  FoilText,
  GlowText,
  LongShadowText,
  OutlineText,
  ShineText,
} from './index';

const meta = {
  title: 'Effects/Overview',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          '各组效果并排，亮色与暗色各一份：八种光影质感字、五种金粉粒子（Particles）、五种故事感效果（Story）。',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const items = [
  { zh: '烫金流光字', en: 'FoilText', node: <FoilText>烫金流光</FoilText> },
  { zh: '光泽扫过字', en: 'ShineText', node: <ShineText>思考中…</ShineText> },
  { zh: '金色辉光字', en: 'GlowText', node: <GlowText breathe>金色辉光</GlowText> },
  {
    zh: '空心描边字',
    en: 'OutlineText',
    node: <OutlineText fillOnHover>空心描边</OutlineText>,
  },
  { zh: '烫印凹字', en: 'DebossText', node: <DebossText foil>烫印凹字</DebossText> },
  { zh: '浮雕字', en: 'EmbossText', node: <EmbossText material="gold">浮雕金字</EmbossText> },
  { zh: '立体厚度字', en: 'ExtrudeText', node: <ExtrudeText tiltOnHover>立体金字</ExtrudeText> },
  { zh: '长投影字', en: 'LongShadowText', node: <LongShadowText>长投影</LongShadowText> },
];

function Grid() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[12px]">
      {items.map((it) => (
        <figure
          key={it.en}
          className="m-0 flex min-h-[150px] flex-col overflow-hidden rounded-card bg-linear-to-b from-surface to-surface-tint px-[16px] pt-[12px] pb-[20px] shadow-elev-1"
        >
          <figcaption className="flex items-baseline gap-[6px] text-[12.5px] font-[650] text-fg">
            {it.zh}
            <span className="text-[11px] font-medium text-fg-faint">{it.en}</span>
          </figcaption>
          <div className="flex flex-1 items-center justify-center pt-[8px] text-[44px] leading-[1.2] font-[850]">
            {it.node}
          </div>
        </figure>
      ))}
    </div>
  );
}

/** All eight side by side, on the light page and on the dark page. */
export const Overview: Story = {
  render: () => (
    <div className="flex flex-col gap-[16px]">
      <Stage theme="light">
        <Grid />
      </Stage>
      <Stage theme="dark">
        <Grid />
      </Stage>
    </div>
  ),
};

/* ---------- batch 9: gold-dust particles ---------- */
function Tile({ zh, en, children }: { zh: string; en: string; children: React.ReactNode }) {
  return (
    <figure className="m-0 flex min-h-[200px] flex-col overflow-hidden rounded-card bg-linear-to-b from-surface to-surface-tint px-[16px] pt-[12px] pb-[16px] shadow-elev-1">
      <figcaption className="flex items-baseline gap-[6px] text-[12.5px] font-[650] text-fg">
        {zh}
        <span className="text-[11px] font-medium text-fg-faint">{en}</span>
      </figcaption>
      <div className="flex flex-1 items-center justify-center pt-[10px]">{children}</div>
    </figure>
  );
}

function ParticleGrid({ playKey }: { playKey: number }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-[12px]">
      <Tile zh="金粉微粒" en="GoldDust">
        <GoldDust className="grid h-[150px] w-full place-items-center rounded-[10px]">
          <div className="fx-brand text-[30px]!">AURUM</div>
        </GoldDust>
      </Tile>
      <Tile zh="撒金粉庆祝" en="Celebrate">
        <div className="fx-stage fx-floor h-[150px]! w-full">
          <CelebrateButton floor="parent">提交成功</CelebrateButton>
        </div>
      </Tile>
      <Tile zh="金粉光标拖尾" en="CursorTrail">
        <CursorTrail className="fx-stage h-[150px]! w-full">
          <span className="text-[12px] text-fg-faint">在这里移动鼠标</span>
        </CursorTrail>
      </Tile>
      <Tile zh="金粉溅起" en="HoverSplash">
        <div className="flex gap-[10px]">
          <HoverSplash className="fx-card">方案 A</HoverSplash>
          <HoverSplash className="fx-card">方案 B</HoverSplash>
        </div>
      </Tile>
      <Tile zh="金粉聚字" en="DustText">
        <DustText playKey={playKey} className="h-[150px]! w-full rounded-[10px]">
          金粉聚字
        </DustText>
      </Tile>
    </div>
  );
}

/** The five gold-dust particle effects, on the light page and on the dark page. */
export const Particles: Story = {
  render: function Render() {
    const [k, setK] = React.useState(0);
    return (
      <div className="flex flex-col items-start gap-[12px]">
        <ReplayButton onClick={() => setK((x) => x + 1)} />
        <div className="flex w-full flex-col gap-[16px]">
          <Stage theme="light">
            <ParticleGrid playKey={k} />
          </Stage>
          <Stage theme="dark">
            <ParticleGrid playKey={k} />
          </Stage>
        </div>
      </div>
    );
  },
};
