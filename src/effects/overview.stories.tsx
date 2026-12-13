import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { ArrowRight, Heart } from 'lucide-react';
import dunes from '../showcase/assets/gilded-dunes.jpg';
import { PointerHint, ReplayButton } from '../showcase/effects-kit';
import { Art, btn } from '../showcase/hover-kit';
import { Stage } from '../showcase/story-kit';
import {
  AnnotateGroup,
  CircularText,
  GoldUnderline,
  HandAnnotate,
  HandwriteText,
  Highlighter,
  LineDraw,
  FlapDisplay,
  MorphWord,
  NumberRoll,
  RotatingWords,
  ScrambleText,
  SliceGlitch,
  CelebrateButton,
  ChampagneProgress,
  GoldStamp,
  InkText,
  PourText,
  WaxSeal,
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
  ImageText,
  ProximityScale,
  RepelText,
  ScrollRevealText,
  SpotlightText,
  BorderFlow,
  FillSweep,
  GoldEdgeGlow,
  HoverHighlight,
  HoverLift,
  IconNudge,
  ImageZoom,
  ShineSweep,
  TextRoll,
  UnderlineDraw,
  CardStack,
  FlipCard,
  HoverReveal,
  HoverRipple,
  Magnetic,
  Magnifier,
  Spotlight,
  Tilt3D,
  ClickRipple,
  DotGrid,
  GoldAura,
  Marquee,
  PaperGrain,
  Parallax,
  ScrollReveal,
} from './index';
import { BRANDS, BrandMark, RIDGES, Ridge, RidgeDefs } from '../showcase/ambient-kit';

const meta = {
  title: 'Effects/Overview',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          '各组效果并排，亮色与暗色各一份：八种光影质感字、五种金粉粒子（Particles）、五种故事感效果（Story）、六种文字变换（Transform）、六种笔画线条（Stroke）、五种跟着鼠标的字（Pointer）、十种悬停效果（Hover）、八种跟随鼠标的悬停效果（HoverPointer）、九种背景与滚动效果（Background / Scroll）。',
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

/* ---------- batch 10: story effects ---------- */
/** The progress bar fills in random steps on each replay, as in the sample's import demo. */
function useFill(playKey: number) {
  const [v, setV] = React.useState(0);
  React.useEffect(() => {
    let x = 0,
      timer = 0;
    const step = () => {
      x = Math.min(100, x + 4 + Math.random() * 13);
      setV(x);
      if (x < 100) timer = window.setTimeout(step, 260 + Math.random() * 380);
    };
    timer = window.setTimeout(() => {
      setV(0);
      timer = window.setTimeout(step, 500);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [playKey]);
  return v;
}

function StoryGrid({ playKey }: { playKey: number }) {
  const v = useFill(playKey);
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-[12px]">
      <Tile zh="斟酒入字" en="PourText">
        <PourText playKey={playKey} duration={18} className="w-full" />
      </Tile>
      <Tile zh="水墨书写" en="InkText">
        <InkText playKey={playKey} className="w-full" />
      </Tile>
      <Tile zh="香槟进度条" en="ChampagneProgress">
        <ChampagneProgress value={v} label="正在导入" className="w-[92%]!" />
      </Tile>
      <Tile zh="烫金盖章" en="GoldStamp">
        <GoldStamp playKey={playKey} size={96} centerText="优">
          <div className="fx-doc">
            <h4>荣誉证书</h4>
            <i style={{ width: '80%' }} />
            <i />
            <i style={{ width: '64%' }} />
            <i style={{ width: '90%' }} />
            <span className="fx-sign">签章处</span>
          </div>
        </GoldStamp>
      </Tile>
      <Tile zh="火漆封缄" en="WaxSeal">
        <WaxSeal key={playKey} monogram="A">
          <p className="m-0 text-[13px]">展信佳。</p>
        </WaxSeal>
      </Tile>
    </div>
  );
}

/** The five story effects, on the light page and on the dark page. */
export const Story: Story = {
  render: function Render() {
    const [k, setK] = React.useState(0);
    return (
      <div className="flex flex-col items-start gap-[12px]">
        <ReplayButton onClick={() => setK((x) => x + 1)} />
        <div className="flex w-full flex-col gap-[16px]">
          <Stage theme="light">
            <StoryGrid playKey={k} />
          </Stage>
          <Stage theme="dark">
            <StoryGrid playKey={k} />
          </Stage>
        </div>
      </div>
    );
  },
};

/* ---------- batch 3: text transforms ---------- */
function TransformGrid({ playKey }: { playKey: number }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-[12px]">
      <Tile zh="数字滚动" en="NumberRoll">
        <NumberRoll
          playKey={playKey}
          value={128460}
          prefix="¥"
          digits={6}
          className="text-[44px] font-[800]"
        />
      </Tile>
      <Tile zh="机场翻牌" en="FlapDisplay">
        <FlapDisplay playKey={playKey} value="GATE 08" className="text-[34px] font-[700]" />
      </Tile>
      <Tile zh="乱码解码" en="ScrambleText">
        <ScrambleText playKey={playKey} className="text-[34px] font-[800]">
          解码 DECODE
        </ScrambleText>
      </Tile>
      <Tile zh="轮换词" en="RotatingWords">
        <RotatingWords
          playKey={playKey}
          before="帮你"
          words={['写周报', '改简历', '回邮件']}
          className="text-[30px] font-[750] text-fg"
        />
      </Tile>
      <Tile zh="词语变形" en="MorphWord">
        <MorphWord
          playKey={playKey}
          words={['春风十里', '十里春风']}
          interval={1200}
          className="text-[38px] font-[800]"
        />
      </Tile>
      <Tile zh="文字切片错位" en="SliceGlitch">
        <SliceGlitch playKey={playKey} className="text-[46px] font-[850]">
          AURUM
        </SliceGlitch>
      </Tile>
    </div>
  );
}

/** The six text transforms, on the light page and on the dark page. */
export const Transform: Story = {
  render: function Render() {
    const [k, setK] = React.useState(0);
    return (
      <div className="flex flex-col items-start gap-[12px]">
        <ReplayButton onClick={() => setK((x) => x + 1)} />
        <div className="flex w-full flex-col gap-[16px]">
          <Stage theme="light">
            <TransformGrid playKey={k} />
          </Stage>
          <Stage theme="dark">
            <TransformGrid playKey={k} />
          </Stage>
        </div>
      </div>
    );
  },
};

/* ---------- batch 4: strokes and lines ---------- */
function StrokeGrid({ playKey }: { playKey: number }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-[12px]">
      <Tile zh="手写描字" en="HandwriteText">
        <HandwriteText playKey={playKey} speed={6} className="text-[48px] font-[500]">
          流金 Au
        </HandwriteText>
      </Tile>
      <Tile zh="金线下划线" en="GoldUnderline">
        <p className="m-0 max-w-[240px] text-[17px] leading-[1.8] font-[650] text-fg">
          <GoldUnderline playKey={playKey} duration={1100}>
            金线跟着文字折行，一行一段依次画出
          </GoldUnderline>
        </p>
      </Tile>
      <Tile zh="荧光笔划过" en="Highlighter">
        <p className="m-0 max-w-[240px] text-[16px] leading-[1.9] text-fg">
          重点是：
          <Highlighter playKey={playKey} duration={1100}>
            每一行都有自己的一笔，边缘毛糙、首尾更深
          </Highlighter>
        </p>
      </Tile>
      <Tile zh="手绘圈注" en="HandAnnotate">
        <AnnotateGroup playKey={playKey} className="flex items-center gap-[22px]">
          <HandAnnotate type="strike" passes={1} duration={400} strokeWidth={2}>
            <span className="text-[16px] text-fg-faint">¥ 1,699</span>
          </HandAnnotate>
          <HandAnnotate type="circle" padding={8}>
            <span className="text-[30px] font-[850] text-fg">¥ 1,299</span>
          </HandAnnotate>
        </AnnotateGroup>
      </Tile>
      <Tile zh="线条自画" en="LineDraw">
        <LineDraw playKey={playKey} duration={900} stagger={200}>
          <svg
            width="110"
            height="110"
            viewBox="0 0 120 120"
            fill="none"
            stroke="var(--aui-fx-st-s3)"
            strokeWidth={2}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="60" cy="60" r="52" />
            <path d="M38 86 L60 30 L82 86" strokeWidth={3} />
            <path d="M46 68 Q60 62 74 68" />
          </svg>
        </LineDraw>
      </Tile>
      <Tile zh="环形路径文字" en="CircularText">
        <CircularText
          playKey={playKey}
          text="AGENT · UI · 典藏 · GOLD · "
          radius={54}
          fit
          fontSize={13}
        >
          <span className="text-[26px] text-[var(--aui-fx-st-s3)]">★</span>
        </CircularText>
      </Tile>
    </div>
  );
}

/** The six stroke and line effects, on the light page and on the dark page. */
export const Stroke: Story = {
  render: function Render() {
    const [k, setK] = React.useState(0);
    return (
      <div className="flex flex-col items-start gap-[12px]">
        <ReplayButton onClick={() => setK((x) => x + 1)} />
        <div className="flex w-full flex-col gap-[16px]">
          <Stage theme="light">
            <StrokeGrid playKey={k} />
          </Stage>
          <Stage theme="dark">
            <StrokeGrid playKey={k} />
          </Stage>
        </div>
      </div>
    );
  },
};

/* ---------- batch 5: pointer ---------- */
function PointerGrid() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-[12px]">
      <Tile zh="鼠标光照反光字" en="SpotlightText">
        <SpotlightText className="text-[52px] font-[850]">流金岁月</SpotlightText>
      </Tile>
      <Tile zh="鼠标附近放大" en="ProximityScale">
        <ProximityScale className="text-[30px] font-[750]">鼠标靠近就放大</ProximityScale>
      </Tile>
      <Tile zh="字母避让" en="RepelText">
        <RepelText className="text-[34px] font-[800]">别碰我 AURUM</RepelText>
      </Tile>
      <Tile zh="滚动点亮文字" en="ScrollRevealText">
        <ScrollRevealText start={100} end={30} className="m-0 text-[15px] leading-[1.8] font-[550]">
          滚动页面时，这段文字会按阅读顺序一个词一个词亮起来，正在点亮的词会稍微更亮一点。
        </ScrollRevealText>
      </Tile>
      <Tile zh="图片透字" en="ImageText">
        <ImageText src={dunes} focusY={60} className="text-[72px] leading-none font-[900]">
          沙海
        </ImageText>
      </Tile>
    </div>
  );
}

/** The five pointer effects, on the light page and on the dark page. */
export const Pointer: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-[4px]">
      <PointerHint>把鼠标移到各个效果上，滚动页面看「滚动点亮文字」。</PointerHint>
      <div className="flex w-full flex-col gap-[16px]">
        <Stage theme="light">
          <PointerGrid />
        </Stage>
        <Stage theme="dark">
          <PointerGrid />
        </Stage>
      </div>
    </div>
  ),
};

/* ---------- batch 6: hover ---------- */
const miniCard =
  'block w-[150px] rounded-[14px] bg-linear-to-b from-surface to-surface-tint p-[8px] pb-[10px] text-[12.5px] font-[600] text-fg no-underline shadow-elev-1 outline-none';

function HoverGrid() {
  const stop = (e: React.MouseEvent) => e.preventDefault();
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[12px]">
      <Tile zh="卡片上浮" en="HoverLift">
        <HoverLift asChild>
          <a href="#lift" className={miniCard} onClick={stop}>
            <div className="h-[70px] overflow-hidden rounded-[8px]">
              <Art glyph="茶" className="[&>span]:text-[32px]" />
            </div>
            <div className="px-[2px] pt-[6px]">鎏金茶盏</div>
          </a>
        </HoverLift>
      </Tile>
      <Tile zh="按钮扫光" en="ShineSweep">
        <ShineSweep asChild>
          <button type="button" className={`${btn.base} ${btn.solid}`}>
            立即开通
          </button>
        </ShineSweep>
      </Tile>
      <Tile zh="图片放大" en="ImageZoom">
        <ImageZoom src={dunes} alt="金色沙丘" className="h-[110px] w-[170px] rounded-[12px]" />
      </Tile>
      <Tile zh="金边亮起" en="GoldEdgeGlow">
        <GoldEdgeGlow asChild>
          <a href="#edge" className={miniCard} onClick={stop}>
            <div className="h-[70px] overflow-hidden rounded-[8px]">
              <Art tone="ink" glyph="典" className="[&>span]:text-[32px]" />
            </div>
            <div className="px-[2px] pt-[6px]">黑金笔记本</div>
          </a>
        </GoldEdgeGlow>
      </Tile>
      <Tile zh="下划线画出" en="UnderlineDraw">
        <p className="m-0 max-w-[200px] text-[14px] leading-[1.9] text-fg">
          请先阅读
          <UnderlineDraw asChild>
            <a href="#u" className="font-[650] text-ink" onClick={stop}>
              隐私政策与使用条款
            </a>
          </UnderlineDraw>
          。
        </p>
      </Tile>
      <Tile zh="背景从左填满" en="FillSweep">
        <FillSweep asChild>
          <button type="button" className={`${btn.base} ${btn.soft}`}>
            加入购物车
          </button>
        </FillSweep>
      </Tile>
      <Tile zh="图标微动" en="IconNudge">
        <div className="flex gap-[8px]">
          <button type="button" className={`${btn.base} ${btn.soft}`}>
            继续
            <IconNudge>
              <ArrowRight />
            </IconNudge>
          </button>
          <button
            type="button"
            aria-label="收藏"
            className={`${btn.base} ${btn.soft} w-[38px] px-0`}
          >
            <IconNudge preset="heart">
              <Heart />
            </IconNudge>
          </button>
        </div>
      </Tile>
      <Tile zh="文字上滑换字" en="TextRoll">
        <button type="button" className={`${btn.base} ${btn.solid}`}>
          <TextRoll>立即预约</TextRoll>
        </button>
      </Tile>
      <Tile zh="边框流光" en="BorderFlow">
        <BorderFlow asChild>
          <div className="rounded-[14px] bg-surface px-[18px] py-[14px] text-[13px] font-[650] shadow-elev-1">
            限定款 · 仅剩 3 件
          </div>
        </BorderFlow>
      </Tile>
      <Tile zh="底色跟随" en="HoverHighlight">
        <HoverHighlight as="nav" className="flex gap-[2px]">
          {['首页', '作品', '典藏', '关于'].map((t, i) => (
            <a
              key={t}
              href="#nav"
              aria-current={i === 0 ? 'page' : undefined}
              onClick={stop}
              className="px-[10px] py-[7px] text-[13px] font-[600] text-fg no-underline"
            >
              {t}
            </a>
          ))}
        </HoverHighlight>
      </Tile>
    </div>
  );
}

/** The ten hover effects, on the light page and on the dark page. */
export const Hover: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-[4px]">
      <PointerHint>把鼠标移到各个效果上；也可以用 Tab 键聚焦，效果相同。</PointerHint>
      <div className="flex w-full flex-col gap-[16px]">
        <Stage theme="light">
          <HoverGrid />
        </Stage>
        <Stage theme="dark">
          <HoverGrid />
        </Stage>
      </div>
    </div>
  ),
};

/* ---------- batch 7: pointer-following hover ---------- */
function HoverPointerGrid() {
  const stop = (e: React.MouseEvent) => e.preventDefault();
  const face =
    'flex h-[120px] flex-col items-center justify-center rounded-[14px] bg-linear-to-b from-surface to-surface-tint text-[13px] font-[650] text-fg shadow-elev-1';
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[12px]">
      <Tile zh="3D 倾斜" en="Tilt3D">
        <Tilt3D asChild>
          <a href="#tilt" className={miniCard} onClick={stop}>
            <Tilt3D.Layer depth={20} className="h-[70px] overflow-hidden rounded-[8px]">
              <Art glyph="金" className="[&>span]:text-[32px]" />
            </Tilt3D.Layer>
            <Tilt3D.Layer depth={30} className="px-[2px] pt-[6px]">
              鎏金书签
            </Tilt3D.Layer>
          </a>
        </Tilt3D>
      </Tile>
      <Tile zh="磁吸" en="Magnetic">
        <Magnetic asChild>
          <button type="button" className={`${btn.base} ${btn.solid}`}>
            立即体验
            <ArrowRight />
          </button>
        </Magnetic>
      </Tile>
      <Tile zh="聚光灯" en="Spotlight">
        <Spotlight radius={150} className="grid grid-cols-2 gap-[8px] rounded-[14px]">
          {['冷萃', '手冲', '拿铁', '金箔'].map((t) => (
            <div
              key={t}
              className="grid h-[52px] w-[88px] place-items-center rounded-[12px] bg-surface-2 text-[13px] font-[650]"
            >
              {t}
            </div>
          ))}
        </Spotlight>
      </Tile>
      <Tile zh="放大镜" en="Magnifier">
        <Magnifier
          src={dunes}
          alt="金色沙丘"
          lensSize={96}
          zoom={2.4}
          ringWidth={4}
          className="h-[120px] w-[190px] rounded-[12px]"
        />
      </Tile>
      <Tile zh="翻面" en="FlipCard">
        <FlipCard
          className="w-[150px]"
          radius={14}
          front={
            <div className={face}>
              <span className="text-[28px] text-ink">茶</span>金骏眉
            </div>
          }
          back={
            <div className={face}>
              <span className="text-[12px] text-fg-muted">85 ℃ · 盖碗</span>
              <span className="mt-[4px] text-[15px] text-ink nums">¥ 268</span>
            </div>
          }
        />
      </Tile>
      <Tile zh="遮罩浮出说明" en="HoverReveal">
        <HoverReveal src={dunes} alt="金色沙丘" className="h-[120px] w-[190px] rounded-[12px]">
          <div className="text-[14px] font-[750] text-[#f9e6ae]">鸣沙山 · 日落</div>
          <div className="text-[11.5px] opacity-85">敦煌 · 2026</div>
        </HoverReveal>
      </Tile>
      <Tile zh="卡片堆展开" en="CardStack">
        <CardStack layout="spread" distance={42} maxCards={3} radius={12} aria-label="团队">
          {(['rose', 'jade', 'gold'] as const).map((tone, i) => (
            <div key={tone} className="h-[96px] w-[76px] overflow-hidden rounded-[12px]">
              <Art tone={tone} glyph={['林', '周', '陈'][i]!} className="[&>span]:text-[28px]" />
            </div>
          ))}
        </CardStack>
      </Tile>
      <Tile zh="波纹" en="HoverRipple">
        <HoverRipple asChild>
          <button type="button" className={`${btn.base} ${btn.soft}`}>
            领取会员礼包
          </button>
        </HoverRipple>
      </Tile>
    </div>
  );
}

/** The eight pointer-following hover effects, on the light page and on the dark page. */
export const HoverPointer: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-[4px]">
      <PointerHint>把鼠标移到各个效果上并在上面移动；也可以用 Tab 键聚焦。</PointerHint>
      <div className="flex w-full flex-col gap-[16px]">
        <Stage theme="light">
          <HoverPointerGrid />
        </Stage>
        <Stage theme="dark">
          <HoverPointerGrid />
        </Stage>
      </div>
    </div>
  ),
};

/* ---------- batch 8: backgrounds and scroll ---------- */
function AmbientGrid() {
  const face =
    'flex h-[110px] flex-col items-center justify-center rounded-[14px] bg-linear-to-b from-surface to-surface-tint text-[13px] font-[650] text-fg shadow-elev-1';
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-[12px]">
      <Tile zh="金色光晕背景" en="GoldAura">
        <GoldAura className="grid h-[140px] w-full place-items-center rounded-[12px] bg-surface">
          <span className="text-[22px] font-[800]">琥珀之光</span>
        </GoldAura>
      </Tile>
      <Tile zh="颗粒纸感" en="PaperGrain">
        <PaperGrain
          flecks={0.6}
          amount={0.5}
          className="grid h-[140px] w-full place-items-center rounded-[12px] bg-surface-tint"
        >
          <span className="text-[15px] text-fg">见字如面</span>
        </PaperGrain>
      </Tile>
      <Tile zh="点阵网格背景" en="DotGrid">
        <DotGrid className="grid h-[140px] w-full place-items-center rounded-[12px] bg-surface">
          <span className="text-[15px] font-[700]">从一个点开始</span>
        </DotGrid>
      </Tile>
      <Tile zh="流光边框" en="BorderFlow always">
        <BorderFlow always speed={3.4} asChild>
          <div className="rounded-[14px] bg-surface px-[18px] py-[14px] text-[14px] font-[700] shadow-elev-1">
            专业版 · 推荐
          </div>
        </BorderFlow>
      </Tile>
      <Tile zh="跑马灯" en="Marquee">
        <Marquee speed={36} gap={28} fadeWidth={40} className="w-full" aria-label="合作品牌">
          {BRANDS.slice(0, 5).map((b) => (
            <BrandMark key={b.name} {...b} />
          ))}
        </Marquee>
      </Tile>
      <Tile zh="滚动进场" en="ScrollReveal">
        <ScrollReveal once={false} className="grid w-full grid-cols-3 gap-[8px]">
          {['纸', '墨', '金'].map((t) => (
            <div
              key={t}
              className="grid h-[70px] place-items-center rounded-[12px] bg-surface-2 text-[22px] font-[800] text-ink"
            >
              {t}
            </div>
          ))}
        </ScrollReveal>
      </Tile>
      <Tile zh="视差层" en="Parallax">
        <Parallax
          pointer
          className="h-[140px] w-full rounded-[12px] bg-linear-to-b from-[#fbf0cf] to-[#edc765]"
        >
          <Parallax.Layer depth={0.7} className="absolute inset-0">
            <Ridge tone="far" d={RIDGES.far} />
          </Parallax.Layer>
          <Parallax.Layer depth={0.3} className="absolute inset-0">
            <Ridge tone="mid" d={RIDGES.mid} />
          </Parallax.Layer>
          <Parallax.Layer depth={-0.3} className="absolute inset-0">
            <Ridge tone="near" d={RIDGES.near} />
          </Parallax.Layer>
        </Parallax>
      </Tile>
      <Tile zh="卡片翻面（点击）" en="FlipCard click">
        <FlipCard
          trigger="click"
          className="w-[150px]"
          radius={14}
          aria-label="单词卡：琥珀"
          front={
            <div className={face}>
              <span className="text-[30px] text-ink">琥珀</span>点击翻面
            </div>
          }
          back={
            <div className={face}>
              <span className="text-[14px] text-ink">hǔ pò</span>
              <span className="mt-[4px] text-[11.5px] text-fg-muted">松柏树脂的化石</span>
            </div>
          }
        />
      </Tile>
      <Tile zh="点击波纹" en="ClickRipple">
        <ClickRipple asChild>
          <button type="button" className={`${btn.base} ${btn.solid}`}>
            点我试试
          </button>
        </ClickRipple>
      </Tile>
    </div>
  );
}

/** The nine background and scroll effects, on the light page and on the dark page. */
export const Ambient: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-[4px]">
      <RidgeDefs />
      <PointerHint>
        背景会自己慢慢动；把鼠标移到点阵和视差上，点击翻面卡片和按钮；滚动页面让“滚动进场”重新播放。
      </PointerHint>
      <div className="flex w-full flex-col gap-[16px]">
        <Stage theme="light">
          <AmbientGrid />
        </Stage>
        <Stage theme="dark">
          <AmbientGrid />
        </Stage>
      </div>
    </div>
  ),
};
