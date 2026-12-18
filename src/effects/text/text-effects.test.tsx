import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  AnnotateGroup,
  CircularText,
  ImageText,
  ProximityScale,
  RepelText,
  ScrollRevealText,
  SpotlightText,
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
  ChampagneProgress,
  GoldStamp,
  InkText,
  PourText,
  WaxSeal,
  BounceIn,
  CelebrateButton,
  CursorTrail,
  DustText,
  GoldDust,
  HoverSplash,
  DebossText,
  EmbossText,
  ExtrudeText,
  FlipIn,
  FoilText,
  GlowText,
  LineReveal,
  LongShadowText,
  OutlineText,
  ShineText,
  StaggerFade,
  TrackingExpand,
  Typewriter,
  WaveText,
  WeightBreathe,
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
} from '../index';
import {
  AreaChart,
  BarChart,
  ComboChart,
  HorizontalBarChart,
  LineChart,
  SparkBar,
  Sparkline,
  StackedAreaChart,
  StackedBarChart,
  PieChart,
  DonutChart,
  RoseChart,
  PolarBarChart,
  RadarChart,
  GaugeChart,
  LiquidFillChart,
  ScatterChart,
  BubbleChart,
  HeatmapChart,
  CalendarHeatmap,
  BoxPlotChart,
  HistogramChart,
  FunnelChart,
  WaterfallChart,
  BulletChart,
  GanttChart,
  CandlestickChart,
  SankeyChart,
  TreemapChart,
  SunburstChart,
  NetworkGraph,
  WordCloud,
} from '../../charts';
import { MapChart, type MapRegionInfo } from '../../charts/map';
import { chinaMap } from '../../charts/map/china';
import { worldMap } from '../../charts/map/world';
import {
  Accordion,
  Avatar,
  AvatarGroup,
  Carousel,
  Collapsible,
  Countdown,
  DataTable,
  Descriptions,
  HoverCard,
  HoverCardBody,
  HoverCardContent,
  HoverCardTrigger,
  Image,
  Kanban,
  Lightbox,
  List,
  ListItem,
  QRCode,
  Statistic,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Timeline,
  Tree,
  VirtualList,
  Watermark,
} from '../../index';

const effects = [
  FoilText,
  ShineText,
  GlowText,
  OutlineText,
  DebossText,
  EmbossText,
  ExtrudeText,
  LongShadowText,
] as const;

describe('text effects (smoke)', () => {
  it('render all eight with one readable copy of the text each', () => {
    render(
      <div>
        {effects.map((Effect, i) => (
          <Effect key={i} as="h2" className="probe">
            {`烫金${i}`}
          </Effect>
        ))}
      </div>,
    );
    effects.forEach((_, i) => {
      // decorative copies are aria-hidden, so the accessible tree holds the text once
      const heading = screen.getByRole('heading', { level: 2, name: `烫金${i}` });
      expect(heading).toHaveClass('aui-fx', 'probe');
      expect(heading.querySelectorAll('.aui-fx-face')).toHaveLength(1);
      heading
        .querySelectorAll('.aui-fx-deco')
        .forEach((el) => expect(el).toHaveAttribute('aria-hidden', 'true'));
    });
  });
});

const entrances = [
  Typewriter,
  StaggerFade,
  BounceIn,
  WaveText,
  FlipIn,
  LineReveal,
  TrackingExpand,
  WeightBreathe,
] as const;

describe('entrance effects (smoke)', () => {
  it('render all eight: the text read once, the split characters hidden and laid out', () => {
    render(
      <div>
        {entrances.map((Effect, i) => (
          <Effect key={i} as="h3" className="probe">
            {`逐字入场 ${i}`}
          </Effect>
        ))}
      </div>,
    );
    entrances.forEach((_, i) => {
      const heading = screen.getByRole('heading', { level: 3, name: `逐字入场 ${i}` });
      expect(heading).toHaveClass('aui-fx', 'aui-fx-enter', 'probe');
      const split = heading.querySelector('.aui-fx-split')!;
      expect(split).toHaveAttribute('aria-hidden', 'true');
      // every character is present from the start (LineReveal splits into lines instead;
      // StaggerFade's blurred copy is a second, decorative set)
      const units = [...split.querySelectorAll('.aui-fx-u')].filter(
        (el) => !el.closest('.aui-fx-stagger-soft'),
      );
      if (i !== 5) expect(units).toHaveLength(5);
    });
  });
});

describe('particle effects (smoke)', () => {
  it('render all five: content and text readable, canvases decorative', () => {
    const { container } = render(
      <div>
        <GoldDust data-testid="dust">
          <h2>AURUM</h2>
        </GoldDust>
        <CelebrateButton>提交成功</CelebrateButton>
        <CursorTrail data-testid="trail">
          <p>移动鼠标</p>
        </CursorTrail>
        <HoverSplash data-testid="splash">方案 A</HoverSplash>
        <DustText data-testid="dusttext">烫金 Aurum</DustText>
      </div>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'AURUM' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '提交成功' })).toBeInTheDocument();
    expect(screen.getByText('移动鼠标')).toBeInTheDocument();
    expect(screen.getByTestId('splash')).toHaveTextContent('方案 A');
    // DustText: the text once, for screen readers; the canvas is hidden
    expect(screen.getByTestId('dusttext')).toHaveTextContent('烫金 Aurum');
    container
      .querySelectorAll('canvas')
      .forEach((c) => expect(c).toHaveAttribute('aria-hidden', 'true'));
    expect(container.querySelectorAll('canvas')).toHaveLength(2);
  });
});

describe('story effects (smoke)', () => {
  it('render all five: text read once, drawings decorative', () => {
    const noData = () => Promise.resolve(null);
    const { container } = render(
      <div>
        <PourText text="干杯" />
        <InkText text="流金" getStrokes={noData} />
        <ChampagneProgress value={42} label="正在导入" />
        <GoldStamp data-testid="stamp" autoPlay={false}>
          <p>荣誉证书</p>
        </GoldStamp>
        <WaxSeal monogram="A">
          <p>亲启的信</p>
        </WaxSeal>
      </div>,
    );
    expect(screen.getByRole('img', { name: '干杯' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '流金' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '正在导入' })).toHaveAttribute(
      'aria-valuenow',
      '42',
    );
    expect(screen.getByTestId('stamp')).toHaveTextContent('荣誉证书');
    // the sealed letter is out of reach until opened; the seal is the button that opens it
    expect(screen.getByRole('button', { name: '拆封' })).toBeInTheDocument();
    expect(screen.queryByText('亲启的信')).not.toBeNull();
    expect(screen.getByText('亲启的信').closest('[inert]')).not.toBeNull();
    container
      .querySelectorAll('canvas')
      .forEach((c) => expect(c.closest('[aria-hidden="true"]')).not.toBeNull());
  });
});

describe('text transforms (smoke)', () => {
  it('render all six: the final text read once, the moving parts hidden', () => {
    render(
      <div>
        <NumberRoll as="h4" value={1234} locale="en-US" />
        <FlapDisplay as="h4" value="GATE 8" />
        <ScrambleText as="h4">解码 DECODE</ScrambleText>
        <RotatingWords as="h4" before="帮你" words={['写周报', '改简历']} />
        <MorphWord as="h4" words={['春风', '秋雨']} />
        <SliceGlitch as="h4">AURUM</SliceGlitch>
      </div>,
    );
    const names = ['1,234', 'GATE 8', '解码 DECODE', '帮你写周报 / 改简历', '春风 / 秋雨', 'AURUM'];
    for (const name of names) {
      const h = screen.getByRole('heading', { level: 4, name });
      expect(h).toHaveClass('aui-fx', 'aui-fx-tf');
      expect(h.querySelectorAll('.aui-fx-sr')).toHaveLength(1);
      const visual = [...h.children].filter((c) => !c.classList.contains('aui-fx-sr'));
      expect(visual.length).toBeGreaterThan(0);
      for (const v of visual) expect(v).toHaveAttribute('aria-hidden', 'true');
    }
  });
});

describe('stroke effects (smoke)', () => {
  it('render all six: content and text read once, drawings decorative', () => {
    const noData = () => null;
    const { container } = render(
      <div>
        <HandwriteText as="h5" getStrokes={noData}>
          流金 Gold
        </HandwriteText>
        <p>
          前文
          <GoldUnderline data-testid="ul">金线下划线</GoldUnderline>
          <Highlighter data-testid="hl">荧光笔</Highlighter>
        </p>
        <AnnotateGroup>
          <HandAnnotate type="circle" data-testid="ann">
            ¥ 1,299
          </HandAnnotate>
        </AnnotateGroup>
        <LineDraw data-testid="ld">
          <svg role="img" aria-label="香槟杯">
            <path d="M0 0 L10 10" />
          </svg>
        </LineDraw>
        <CircularText text="AGENT · UI · " data-testid="ct">
          <span>A</span>
        </CircularText>
      </div>,
    );
    const h = screen.getByRole('heading', { level: 5, name: '流金 Gold' });
    expect(h).toHaveClass('aui-fx', 'aui-fx-hw');
    expect(screen.getByTestId('ul')).toHaveTextContent('金线下划线');
    expect(screen.getByTestId('hl')).toHaveTextContent('荧光笔');
    expect(screen.getByTestId('ann')).toHaveTextContent('¥ 1,299');
    // LineDraw leaves the SVG (and its label) as given
    expect(screen.getByRole('img', { name: '香槟杯' })).toBeInTheDocument();
    // CircularText: the text once for screen readers, the drawing hidden
    const ct = screen.getByTestId('ct');
    expect(ct.querySelectorAll('.aui-fx-sr')).toHaveLength(1);
    expect(ct.querySelector('.aui-fx-sr')).toHaveTextContent('AGENT · UI ·');
    container
      .querySelectorAll('.aui-fx-st-art, .aui-fx-ct-svg')
      .forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'));
    expect(container.querySelectorAll('.aui-fx-st-art')).toHaveLength(4);
  });
});

describe('pointer effects (smoke)', () => {
  it('render all five: text read once, split and decorative layers hidden', () => {
    const { container } = render(
      <div>
        <SpotlightText as="h2" data-testid="spot">
          流金 Gold
        </SpotlightText>
        <ProximityScale data-testid="px">附近放大</ProximityScale>
        <RepelText data-testid="repel">别碰我</RepelText>
        <ScrollRevealText data-testid="sr">金箔薄到可以透光。</ScrollRevealText>
        <ImageText as="h3" src="/dunes.jpg" data-testid="img">
          沙海
        </ImageText>
      </div>,
    );
    // SpotlightText and ImageText: one real face, the rest aria-hidden
    expect(screen.getByRole('heading', { level: 2, name: '流金 Gold' })).toHaveClass('aui-fx-spot');
    expect(screen.getByRole('heading', { level: 3, name: '沙海' })).toHaveClass('aui-fx-img');
    for (const id of ['spot', 'img']) {
      const root = screen.getByTestId(id);
      expect(root.querySelectorAll('.aui-fx-face')).toHaveLength(1);
      root
        .querySelectorAll('.aui-fx-deco')
        .forEach((el) => expect(el).toHaveAttribute('aria-hidden', 'true'));
    }
    // the split ones: one visually hidden copy, the units hidden
    for (const [id, t] of [
      ['px', '附近放大'],
      ['repel', '别碰我'],
      ['sr', '金箔薄到可以透光。'],
    ] as const) {
      const root = screen.getByTestId(id);
      expect(root.querySelectorAll('.aui-fx-sr')).toHaveLength(1);
      expect(root.querySelector('.aui-fx-sr')).toHaveTextContent(t);
      expect(root.querySelector('.aui-fx-split')).toHaveAttribute('aria-hidden', 'true');
      expect(root.querySelectorAll('.aui-fx-u').length).toBeGreaterThan(0);
    }
    expect(screen.getByTestId('sr').tagName).toBe('P');
    expect(container.querySelector('.aui-fx-repel-wave')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('hover effects (smoke)', () => {
  it('render all ten: content readable once, decorations hidden, asChild merges', () => {
    const { container } = render(
      <div>
        <HoverLift asChild>
          <a href="#lift" className="card">
            鎏金茶盏
          </a>
        </HoverLift>
        <ShineSweep asChild>
          <button type="button">立即开通</button>
        </ShineSweep>
        <ImageZoom src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="金色沙丘" />
        <GoldEdgeGlow data-testid="edge">
          <p>黑金笔记本</p>
        </GoldEdgeGlow>
        <p>
          请阅读
          <UnderlineDraw asChild>
            <a href="#u">使用条款</a>
          </UnderlineDraw>
        </p>
        <FillSweep asChild>
          <button type="button">加入购物车</button>
        </FillSweep>
        <button type="button">
          继续
          <IconNudge>
            <svg data-testid="icon" />
          </IconNudge>
        </button>
        <TextRoll as="h3" alt="马上出发">
          立即预约
        </TextRoll>
        <BorderFlow data-testid="flow">限定款</BorderFlow>
        <HoverHighlight as="nav" aria-label="主导航">
          <a href="#1">首页</a>
          <a href="#2">作品</a>
        </HoverHighlight>
      </div>,
    );
    // asChild: the child is the root, with the effect's classes merged into its own
    const lift = screen.getByRole('link', { name: '鎏金茶盏' });
    expect(lift).toHaveClass('card', 'aui-fx', 'aui-fx-hov', 'aui-fx-lift');
    expect(screen.getByRole('button', { name: '立即开通' })).toHaveClass('aui-fx-ss');
    expect(screen.getByRole('img', { name: '金色沙丘' }).closest('.aui-fx-zoom')).not.toBeNull();
    expect(screen.getByTestId('edge')).toHaveTextContent('黑金笔记本');
    expect(screen.getByRole('link', { name: '使用条款' })).toHaveClass('aui-fx-ul');
    // FillSweep's ink copy is hidden, so the button's name is read once
    const fill = screen.getByRole('button', { name: '加入购物车' });
    expect(fill.querySelector('.aui-fx-fill-layer')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('icon').closest('.aui-fx-nudge')).toHaveAttribute(
      'data-preset',
      'arrow',
    );
    // TextRoll: the label once (both rows hidden), the alt text never read
    const roll = screen.getByRole('heading', { level: 3, name: '立即预约' });
    expect(roll.querySelector('.aui-fx-roll-stack')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('flow')).toHaveTextContent('限定款');
    const nav = screen.getByRole('navigation', { name: '主导航' });
    expect(within(nav).getAllByRole('link')).toHaveLength(2);
    // every decorative layer is hidden from assistive tech
    container
      .querySelectorAll('.aui-fx-hov-deco, .aui-fx-hl-layer')
      .forEach((el) => expect(el).toHaveAttribute('aria-hidden', 'true'));
  });
});

describe('pointer-following hover effects (smoke)', () => {
  it('render all eight: content readable once, decorations hidden, asChild merges', () => {
    const { container } = render(
      <div>
        <Tilt3D asChild>
          <a href="#t" className="card">
            <Tilt3D.Layer depth={20}>鎏金书签</Tilt3D.Layer>
          </a>
        </Tilt3D>
        <Magnetic asChild>
          <button type="button" className="btn">
            立即体验
          </button>
        </Magnetic>
        <Spotlight data-testid="spot">
          <div>冷萃</div>
          <div>手冲</div>
        </Spotlight>
        <Magnifier src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="金色沙丘" />
        <FlipCard front={<p>正面</p>} back={<p>背面</p>} trigger="click" aria-label="翻面卡片" />
        <HoverReveal src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="沙海">
          <h3>鸣沙山</h3>
          <p>傍晚的沙脊</p>
        </HoverReveal>
        <CardStack aria-label="团队" maxCards={2}>
          <div>林清和</div>
          <div>周以安</div>
          <div>陈默</div>
        </CardStack>
        <HoverRipple asChild>
          <button type="button">领取礼包</button>
        </HoverRipple>
      </div>,
    );
    // Tilt3D: the link is the card, inside an unmoving perspective wrapper; layers keep text
    const tilt = screen.getByRole('link', { name: '鎏金书签' });
    expect(tilt).toHaveClass('card', 'aui-fx-tilt-card');
    expect(tilt.parentElement).toHaveClass('aui-fx', 'aui-fx-hp', 'aui-fx-tilt');
    expect(tilt.querySelector('.aui-fx-tilt-layer')).toHaveStyle({ '--fx-z': '20px' });
    // Magnetic: the button moves, its label wrapped once
    const mag = screen.getByRole('button', { name: '立即体验' });
    expect(mag).toHaveClass('btn', 'aui-fx-mag-body');
    expect(mag.querySelectorAll('.aui-fx-mag-inner')).toHaveLength(1);
    // Spotlight: every card is marked for the light, the floor is not a card
    const spot = screen.getByTestId('spot');
    expect(spot.querySelectorAll('[data-aui-sl]')).toHaveLength(2);
    expect(spot.querySelector('.aui-fx-sl-floor')).not.toHaveAttribute('data-aui-sl');
    // Magnifier: the image is read, the lens is not; the image takes keyboard focus
    const img = screen.getByRole('img', { name: '金色沙丘' });
    expect(img.closest('.aui-fx-lens')).toHaveAttribute('tabindex', '0');
    // FlipCard (click): a toggle button whose hidden face is hidden from assistive tech
    const flip = screen.getByRole('button', { name: '翻面卡片' });
    expect(flip).toHaveAttribute('aria-pressed', 'false');
    expect(within(flip).getByText('背面').closest('.aui-fx-fc-face')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    // HoverReveal: caption items in order, each wrapped for the stagger
    const fig = screen.getByRole('img', { name: '沙海' }).closest('.aui-fx-rv')!;
    const items = fig.querySelectorAll('.aui-fx-rv-item');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('鸣沙山');
    // CardStack: at most maxCards cards, collapsed
    const stack = screen.getByLabelText('团队');
    expect(stack.querySelectorAll('.aui-fx-cs-card')).toHaveLength(2);
    expect(stack).toHaveAttribute('aria-expanded', 'false');
    // HoverRipple: the button is the root, its ring pool hidden
    const rip = screen.getByRole('button', { name: '领取礼包' });
    expect(rip).toHaveClass('aui-fx-rip');
    // every decorative layer is hidden from assistive tech
    container
      .querySelectorAll(
        '.aui-fx-tilt-shadow, .aui-fx-tilt-glare, .aui-fx-mag-hi, .aui-fx-mag-shadow, .aui-fx-sl-floor, .aui-fx-lens-glass, .aui-fx-fc-shadow, .aui-fx-rv-scrim, .aui-fx-cs-shadow, .aui-fx-rip-clip',
      )
      .forEach((el) => expect(el).toHaveAttribute('aria-hidden', 'true'));
  });
});

describe('background and scroll effects (smoke)', () => {
  it('render all nine: content readable once, backgrounds and copies hidden', () => {
    const { container } = render(
      <div>
        <GoldAura data-testid="aura">
          <h2>把光，留在纸上</h2>
        </GoldAura>
        <PaperGrain data-testid="grain" flecks={0.5}>
          <p>见字如面</p>
        </PaperGrain>
        <DotGrid data-testid="dots">
          <p>从一个点开始</p>
        </DotGrid>
        <BorderFlow always asChild>
          <div data-testid="flow">专业版</div>
        </BorderFlow>
        <Marquee aria-label="合作品牌">
          <span>金禾茶舍</span>
          <span>云栖书局</span>
        </Marquee>
        <ScrollReveal>
          <p>第一段</p>
          <p>第二段</p>
        </ScrollReveal>
        <Parallax data-testid="plx">
          <Parallax.Layer depth={0.6}>远山</Parallax.Layer>
        </Parallax>
        <FlipCard front={<p>正面</p>} back={<p>背面</p>} trigger="manual" flipped />
        <ClickRipple asChild>
          <button type="button">点我试试</button>
        </ClickRipple>
      </div>,
    );
    // backgrounds: content once, the layers decorative
    for (const id of ['aura', 'grain', 'dots']) {
      const root = screen.getByTestId(id);
      expect(root).toHaveClass('aui-fx', 'aui-fx-bg');
      expect(root.querySelector('.aui-fx-bg-layer')).toHaveAttribute('aria-hidden', 'true');
    }
    expect(screen.getByTestId('aura').querySelectorAll('.aui-fx-aura-glow')).toHaveLength(3);
    // BorderFlow always: the always switch on the card itself
    expect(screen.getByTestId('flow')).toHaveAttribute('data-always');
    // Marquee: the real copy is read once; the copies are hidden and inert
    const mq = screen.getByLabelText('合作品牌');
    const groups = mq.querySelectorAll('.aui-fx-mq-group');
    expect(groups.length).toBeGreaterThanOrEqual(2);
    expect(groups[0]).not.toHaveAttribute('aria-hidden');
    groups.forEach((g, i) => {
      if (i > 0) expect(g).toHaveAttribute('aria-hidden', 'true');
    });
    expect(
      screen.getAllByText('金禾茶舍').filter((el) => !el.closest('[aria-hidden]')),
    ).toHaveLength(1);
    // ScrollReveal: without an observer (jsdom) the items show at once
    expect(screen.getByText('第一段')).toHaveAttribute('data-aui-sr', 'in');
    // Parallax: the layer carries its depth
    expect(screen.getByText('远山')).toHaveClass('aui-fx-plx-layer');
    expect(screen.getByText('远山')).toHaveAttribute('data-depth', '0.6');
    // FlipCard manual: not a button, not a tab stop, the front hidden while flipped
    const front = screen.getByText('正面').closest('.aui-fx-fc-face');
    expect(front).toHaveAttribute('aria-hidden', 'true');
    expect(front!.closest('.aui-fx-fc')).not.toHaveAttribute('tabindex');
    // ClickRipple: the button is the root, its ring pool hidden
    const rip = screen.getByRole('button', { name: '点我试试' });
    expect(rip).toHaveClass('aui-fx-rip', 'aui-fx-crip');
    expect(rip.querySelector('.aui-fx-rip-clip')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('.aui-fx-rip-ring').length).toBeGreaterThan(0);
  });
});

const months = ['1月', '2月', '3月', '4月'];
const rows = months.map((m, i) => ({ m, 营收: 40 + i * 6, 成本: 30 + i * 2, 利润: 10 + i * 4 }));
const three = [{ key: '营收' }, { key: '成本' }, { key: '利润' }] as const;

describe('charts (smoke)', () => {
  it('render all nine: an image with a summary, a legend, a keyboard tooltip', () => {
    const { container } = render(
      <div>
        <LineChart title="折线" data={rows} x="m" series={three} width={480} dataTable />
        <AreaChart title="面积" data={rows} x="m" series={three} width={480} />
        <StackedAreaChart title="堆叠面积" data={rows} x="m" series={three} width={480} normalize />
        <BarChart title="柱状" data={rows} x="m" series={three} width={480} />
        <StackedBarChart title="堆叠柱状" data={rows} x="m" series={three} width={480} />
        <HorizontalBarChart
          title="条形"
          data={rows}
          x="m"
          series={[{ key: '营收' }]}
          width={480}
          sort="desc"
        />
        <ComboChart
          title="组合"
          data={rows}
          x="m"
          series={[
            { key: '营收', type: 'bar' },
            { key: '利润', type: 'line' },
          ]}
          width={480}
        />
        <Sparkline data={[3, 5, 4, 8]} minMax />
        <SparkBar data={[3, 5, -2, 8]} />
      </div>,
    );
    const imgs = screen.getAllByRole('img');
    expect(imgs).toHaveLength(9);
    imgs.forEach((img) => expect(img.getAttribute('aria-label')!.length).toBeGreaterThan(10));
    expect(
      screen.getByRole('img', { name: /^折线，折线图，营收、成本、利润，共 4 项（1月 至 4月）/ }),
    ).toBeInTheDocument();
    // jsdom has no IntersectionObserver: the entrance plays at once
    container
      .querySelectorAll('.aui-chart')
      .forEach((c) => expect(c).toHaveAttribute('data-enter', 'play'));
    // the hidden data table
    const table = container.querySelector('table.aui-chart-sr')!;
    expect(
      within(table as HTMLElement).getByRole('rowheader', { name: '3月' }),
    ).toBeInTheDocument();
    // HorizontalBarChart sorted descending: the biggest first
    const hbar = screen.getByRole('img', { name: /^条形/ });
    expect(hbar.getAttribute('aria-label')).toContain('最高 58（4月）');
    // keyboard: arrows switch the pre-rendered tooltip
    const line = screen.getAllByRole('group', { name: /^折线：用方向键/ })[0]!;
    fireEvent.keyDown(line, { key: 'ArrowRight' });
    const chart = line.closest('.aui-chart')!;
    const on = chart.querySelector('.aui-chart-tip-panel.is-on')!;
    expect(on).toHaveTextContent('1月');
    expect(on).toHaveTextContent('营收40');
    fireEvent.keyDown(line, { key: 'End' });
    expect(chart.querySelector('.aui-chart-tip-panel.is-on')).toHaveTextContent('4月');
    expect(chart.querySelector('[aria-live]')).toHaveTextContent('4月营收58成本36利润22');
    fireEvent.keyDown(line, { key: 'Escape' });
    expect(chart.querySelector('.aui-chart-tip-panel.is-on')).toBeNull();
    // legend: hide a series, but never the last one
    const legend = within(chart as HTMLElement).getByRole('group', { name: '图例' });
    const btn = within(legend).getByRole('button', { name: '成本' });
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(btn);
    expect(btn).toHaveAttribute('aria-pressed', 'false');
  });

  it('render the seven round charts: summaries, merged 其他, legend, keyboard tooltip, centre', () => {
    const share = [
      { name: '线上', value: 60 },
      { name: '门店', value: 30 },
      { name: '批发', value: 6 },
      { name: '分销', value: 3 },
      { name: '小程序', value: 1 },
    ];
    const dims = ['质量', '物流', '客服', '价格', '包装'].map((d, i) => ({
      d,
      本季: 70 + i * 5,
      上季: 60 + i * 4,
    }));
    const { container } = render(
      <div>
        <PieChart title="饼图" data={share} width={480} otherThreshold={0.05} />
        <DonutChart title="环形" data={share} width={480} />
        <RoseChart title="玫瑰" data={share} width={480} />
        <PolarBarChart title="极坐标" data={rows} x="m" series={three} width={480} stacked />
        <RadarChart
          title="雷达"
          data={dims}
          x="d"
          series={[{ key: '本季' }, { key: '上季' }]}
          width={480}
        />
        <GaugeChart
          title="仪表"
          value={78}
          label="完成率"
          width={360}
          thresholds={[
            { value: 60, color: 'red', label: '落后' },
            { value: 100, color: 'green', label: '达标' },
          ]}
        />
        <LiquidFillChart title="水球" value={0.62} label="预算使用" width={300} />
      </div>,
    );
    const imgs = screen.getAllByRole('img');
    expect(imgs).toHaveLength(7);
    imgs.forEach((img) => expect(img.getAttribute('aria-label')!.length).toBeGreaterThan(8));
    // slices under 5% merged into 其他 (3 + 1 of 100)
    const pie = screen.getByRole('img', { name: /^饼图，饼图，共 4 项/ });
    expect(pie.getAttribute('aria-label')).toContain('其他 4%（4）');
    expect(
      screen.getByRole('img', { name: /^仪表，仪表盘，完成率 78（范围 0 至 100，达标）/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^水球，水球图，预算使用 62%/ })).toBeInTheDocument();
    // slices: one layer each; pie outside labels
    const pieChart = pie.closest('.aui-chart')!;
    expect(pieChart.querySelectorAll('.aui-chart-slice')).toHaveLength(4);
    expect(pieChart.querySelectorAll('.aui-chart-plabel')).toHaveLength(4);
    // donut: keyboard walks the slices, the centre follows
    const donut = screen.getByRole('group', { name: /^环形：用方向键/ });
    const donutChart = donut.closest('.aui-chart')!;
    expect(donutChart.querySelector('.aui-chart-center-panel.is-on')).toHaveTextContent('合计100');
    fireEvent.keyDown(donut, { key: 'ArrowRight' });
    expect(donutChart.querySelector('.aui-chart-tip-panel.is-on')).toHaveTextContent('线上');
    expect(donutChart.querySelector('.aui-chart-center-panel.is-on')).toHaveTextContent('线上60');
    expect((donutChart.querySelectorAll('.aui-chart-slice')[1] as HTMLElement).style.opacity).toBe(
      '0.42',
    );
    fireEvent.keyDown(donut, { key: 'Escape' });
    expect(donutChart.querySelector('.aui-chart-center-panel.is-on')).toHaveTextContent('合计');
    // legend toggles a slice; the keyboard then skips it
    const legend = within(donutChart as HTMLElement).getByRole('group', { name: '图例' });
    fireEvent.click(within(legend).getByRole('button', { name: '门店' }));
    fireEvent.keyDown(donut, { key: 'ArrowRight' });
    fireEvent.keyDown(donut, { key: 'ArrowRight' });
    expect(donutChart.querySelector('.aui-chart-tip-panel.is-on')).toHaveTextContent('批发');
    // radar: the tooltip lists both series for the dimension
    const radar = screen.getByRole('group', { name: /^雷达：用方向键/ });
    fireEvent.keyDown(radar, { key: 'End' });
    expect(
      radar.closest('.aui-chart')!.querySelector('.aui-chart-tip-panel.is-on'),
    ).toHaveTextContent('包装本季90上季76');
    // liquid: two waves and the inverted copy of the text
    const liquid = container.querySelector('[data-chart="liquid"]')!;
    expect(liquid.querySelectorAll('.aui-chart-wave')).toHaveLength(2);
    expect(liquid.querySelectorAll('.aui-chart-liquid-text')).toHaveLength(2);
  });

  it('render the nine distribution and flow charts: summaries, keyboard, legend', () => {
    const points = [
      { g: '一线', n: '甲店', x: 10, y: 20, s: 400 },
      { g: '一线', n: '乙店', x: 20, y: 34, s: 100 },
      { g: '二线', n: '丙店', x: 30, y: 28, s: 900 },
    ];
    const cells = ['周一', '周二'].flatMap((y, r) =>
      ['上午', '下午', '晚上'].map((x, c) => ({ x, y, value: r * 3 + c + 1 })),
    );
    const { container } = render(
      <div>
        <ScatterChart title="散点" data={points} groupKey="g" labelKey="n" trend width={480} />
        <BubbleChart title="气泡" data={points} size="s" groupKey="g" labelKey="n" width={480} />
        <HeatmapChart title="热力" data={cells} width={480} valueLabels />
        <CalendarHeatmap
          title="日历"
          data={[
            { date: '2026-03-02', value: 4 },
            { date: '2026-03-18', value: 10 },
          ]}
          year={2026}
          width={900}
        />
        <BoxPlotChart
          title="箱线"
          data={[{ x: '上海', v: [1, 2, 3, 4, 5, 6, 7, 8, 40] }]}
          series={[{ key: 'v' }]}
          width={480}
        />
        <HistogramChart
          title="直方"
          data={[1, 12, 19, 20, 33, 47, 50]}
          bins={5}
          density
          width={480}
        />
        <FunnelChart
          title="漏斗"
          data={[
            { name: '访问', value: 1000 },
            { name: '下单', value: 400 },
            { name: '支付', value: 100 },
          ]}
          width={480}
        />
        <WaterfallChart
          title="瀑布"
          data={[
            { name: '期初', value: 100, total: true },
            { name: '增长', value: 40 },
            { name: '成本', value: -30 },
          ]}
          finalTotal="期末"
          width={480}
        />
        <BulletChart
          title="子弹"
          data={[{ name: '营收', value: 88, target: 80, unit: '万', ranges: [50, 75, 100] }]}
          width={480}
        />
      </div>,
    );
    const imgs = screen.getAllByRole('img');
    expect(imgs).toHaveLength(9);
    const label = (name: RegExp) => screen.getByRole('img', { name }).getAttribute('aria-label');
    expect(label(/^瀑布/)).toContain('从 期初 100 到 期末 110');
    expect(label(/^漏斗/)).toContain('总转化率 10%');
    expect(label(/^日历/)).toContain('最高 10（2026年3月18日 周三）');
    const press = (kind: string, ...list: string[]) => {
      const chart = container.querySelector(`[data-chart="${kind}"]`)!;
      const hit = chart.querySelector('.aui-chart-hit')!;
      list.forEach((key) => fireEvent.keyDown(hit, { key }));
      return chart.querySelector('.aui-chart-tip-panel.is-on');
    };
    expect(press('scatter', 'ArrowRight', 'ArrowRight')).toHaveTextContent('乙店 · 一线x20y34');
    expect(press('bubble', 'End')).toHaveTextContent('丙店');
    // grids move in both directions
    expect(press('heatmap', 'ArrowRight', 'ArrowRight', 'ArrowDown')).toHaveTextContent(
      '周二 · 下午value5',
    );
    expect(press('calendar', 'ArrowRight', 'ArrowRight', 'ArrowDown')).toHaveTextContent(
      '2026年1月9日 周五',
    );
    expect(press('boxplot', 'ArrowRight')).toHaveTextContent('中位数5');
    expect(press('boxplot', 'ArrowRight')).toHaveTextContent('异常值1 个');
    expect(press('histogram', 'End')).toHaveTextContent('40 – 50数量2');
    expect(press('funnel', 'End')).toHaveTextContent('较下单25%总转化10%流失300');
    expect(press('waterfall', 'ArrowRight', 'ArrowRight', 'ArrowRight')).toHaveTextContent(
      '成本减少-30累计110',
    );
    expect(press('bullet', 'ArrowRight')).toHaveTextContent('达成率110%所处区间优秀');
    // hiding a series takes its points out of the keyboard order
    const scatter = container.querySelector('[data-chart="scatter"]') as HTMLElement;
    fireEvent.click(within(scatter).getByRole('button', { name: '一线' }));
    expect(press('scatter', 'Home')).toHaveTextContent('丙店');
    expect(container.querySelectorAll('[data-chart="calendar"] rect')).toHaveLength(365);
  });

  it('draw a large scatter as a few paths, all of them at the new points after an update', async () => {
    const many = Array.from({ length: 2000 }, (_, i) => ({ x: i, y: (i * 7) % 100 }));
    const next = many.map((d) => ({ x: d.x, y: 100 - d.y }));
    const chart = (data: typeof many) => <ScatterChart data={data} width={480} updateMs={120} />;
    const drawn = (root: HTMLElement) =>
      [...root.querySelectorAll('.aui-chart-puff path')].map((p) => p.getAttribute('d') ?? '');
    const { container, rerender } = render(chart(many));
    expect(container.querySelectorAll('.aui-chart-puff')).toHaveLength(10);
    expect(container.querySelectorAll('.aui-chart-dot')).toHaveLength(0);
    const before = drawn(container);
    expect(before.join('').match(/M/g)).toHaveLength(2000);
    // the layers are redrawn in turns while the points move; none may stay behind
    const fresh = drawn(render(chart(next)).container);
    expect(fresh).not.toEqual(before);
    rerender(chart(next));
    await waitFor(() => expect(drawn(container)).toEqual(fresh), { timeout: 3000 });
  });

  it('survive an update that changes the number of slices (a slice leaves 其他)', () => {
    const a = [
      { name: '线上', value: 60 },
      { name: '门店', value: 36 },
      { name: '批发', value: 2 },
      { name: '分销', value: 2 },
    ];
    const b = a.map((r) => (r.name === '批发' ? { ...r, value: 12 } : r));
    const { rerender, container } = render(<PieChart data={a} width={400} otherThreshold={0.03} />);
    expect(container.querySelectorAll('.aui-chart-slice')).toHaveLength(3);
    rerender(<PieChart data={b} width={400} otherThreshold={0.03} />);
    expect(container.querySelectorAll('.aui-chart-slice')).toHaveLength(4);
  });

  it('show loading, error and empty states', () => {
    const retry = { n: 0 };
    render(
      <div>
        <LineChart data={rows} x="m" series={three} width={300} loading />
        <BarChart
          data={rows}
          x="m"
          series={three}
          width={300}
          error="加载失败"
          onRetry={() => retry.n++}
        />
        <AreaChart data={[]} x="m" series={three} width={300} emptyText="本月暂无数据" />
      </div>,
    );
    expect(screen.getByRole('status', { name: '图表加载中' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('加载失败');
    fireEvent.click(screen.getByRole('button', { name: '重试' }));
    expect(retry.n).toBe(1);
    expect(screen.getByText('本月暂无数据')).toBeInTheDocument();
  });

  it('render all seven complex charts with summaries, keyboard tooltips, zoom and drill-down', () => {
    const tasks = [
      {
        id: 't1',
        name: '需求评审',
        group: '设计',
        start: '2026-03-01',
        end: '2026-03-06',
        progress: 1,
      },
      {
        id: 't2',
        name: '核心开发',
        group: '研发',
        start: '2026-03-07',
        end: '2026-03-18',
        progress: 0.5,
        dependencies: ['t1'],
      },
      {
        id: 'm1',
        name: '发版上线',
        group: '研发',
        start: '2026-03-20',
        milestone: true,
        dependencies: ['t2'],
      },
    ];
    const candles = [
      { date: '2026-03-01', open: 10, high: 12, low: 9, close: 11.5, volume: 1200 },
      { date: '2026-03-02', open: 11.5, high: 13, low: 11, close: 12.2, volume: 1500 },
      { date: '2026-03-03', open: 12.2, high: 12.5, low: 10.5, close: 10.8, volume: 980 },
    ];
    const sankey = {
      nodes: [
        { id: 'a', name: '收入' },
        { id: 'b', name: '研发' },
        { id: 'c', name: '利润' },
      ],
      links: [
        { source: 'a', target: 'b', value: 60 },
        { source: 'a', target: 'c', value: 40 },
      ],
    };
    const tree = {
      name: '总计',
      children: [
        {
          name: '终端',
          children: [
            { name: '旗舰', value: 80 },
            { name: '标准', value: 40 },
          ],
        },
        {
          name: '软件',
          children: [{ name: '云服务', value: 60 }],
        },
      ],
    };
    const net = {
      nodes: [
        { id: 'n1', name: '甲', group: '核心', weight: 12 },
        { id: 'n2', name: '乙', group: '研发', weight: 8 },
      ],
      links: [{ source: 'n1', target: 'n2', weight: 2 }],
    };
    const words = [
      { text: '智能体', value: 100 },
      { text: '可视化', value: 80 },
      { text: '金箔', value: 60 },
    ];

    const { container } = render(
      <div>
        <GanttChart title="排期" data={tasks} today="2026-03-10" width={520} />
        <CandlestickChart title="日线" data={candles} width={520} />
        <SankeyChart title="流向" data={sankey} width={520} />
        <TreemapChart title="树图" data={tree} width={520} />
        <SunburstChart title="旭日" data={tree} width={520} />
        <NetworkGraph title="网络" data={net} width={520} />
        <WordCloud title="词云" data={words} width={520} />
      </div>,
    );

    expect(screen.getAllByRole('img')).toHaveLength(7);
    const press = (kind: string, ...list: string[]) => {
      const chart = container.querySelector(`[data-chart="${kind}"]`)!;
      const hit = chart.querySelector('.aui-chart-hit')!;
      list.forEach((key) => fireEvent.keyDown(hit, { key }));
      return chart.querySelector('.aui-chart-tip-panel.is-on');
    };
    expect(press('gantt', 'ArrowRight')).toHaveTextContent('需求评审');
    expect(press('candlestick', 'ArrowRight')).toHaveTextContent('2026-03-01');
    expect(press('sankey', 'ArrowRight')).toHaveTextContent('收入');
    expect(press('treemap', 'ArrowRight')).toHaveTextContent('旗舰');
    expect(press('sunburst', 'ArrowRight')).toHaveTextContent('终端');
    expect(press('network', 'ArrowRight')).toHaveTextContent('甲');
    expect(press('wordcloud', 'ArrowRight')).toHaveTextContent('智能体');

    // Gantt zoom switcher switches to 日
    const gantt = container.querySelector('[data-chart="gantt"]') as HTMLElement;
    const dayBtn = within(gantt).getByRole('button', { name: '日' });
    fireEvent.click(dayBtn);
    expect(dayBtn).toHaveAttribute('aria-pressed', 'true');

    // Treemap keyboard Enter drills down into 终端 and breadcrumb returns to 总计
    const tm = container.querySelector('[data-chart="treemap"]') as HTMLElement;
    fireEvent.keyDown(tm.querySelector('.aui-chart-hit')!, { key: 'Enter' });
    expect(within(tm).getByRole('button', { name: '终端' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    fireEvent.click(within(tm).getByRole('button', { name: '总计' }));
    expect(within(tm).getByRole('button', { name: '总计' })).toHaveAttribute(
      'aria-current',
      'location',
    );

    // Sunburst keyboard Enter zooms into 终端 and breadcrumb returns to 总计
    const sb = container.querySelector('[data-chart="sunburst"]') as HTMLElement;
    fireEvent.keyDown(sb.querySelector('.aui-chart-hit')!, { key: 'Enter' });
    expect(within(sb).getByRole('button', { name: '终端' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    fireEvent.click(within(sb).getByRole('button', { name: '总计' }));
    expect(within(sb).getByRole('button', { name: '总计' })).toHaveAttribute(
      'aria-current',
      'location',
    );
  });

  it('render MapChart (China provincial + World country sub-entries) with tooltips, selection and zoom controls', () => {
    const picked: (MapRegionInfo | null)[] = [];
    const { container } = render(
      <div>
        <MapChart
          title="中国销售"
          map={chinaMap}
          data={[
            { name: '广东', value: 1860 },
            { id: '110000', value: 1410 },
          ]}
          markers={[{ name: '上海', coordinates: [121.47, 31.23], value: 980 }]}
          routes={[
            {
              from: [121.47, 31.23],
              to: [116.4, 39.9],
              fromName: '上海',
              toName: '北京',
              value: 92,
            },
          ]}
          markerPulse
          onRegionClick={(info) => picked.push(info)}
          width={560}
        />
        <MapChart
          title="全球营收"
          map={worldMap}
          data={[
            { id: 'CN', value: 4820 },
            { id: 'US', value: 4360 },
          ]}
          width={560}
        />
      </div>,
    );

    const imgs = screen.getAllByRole('img');
    expect(imgs).toHaveLength(2);
    expect(imgs[0]!.getAttribute('aria-label')).toContain('中国省级地图，共 34 个区域');
    expect(imgs[0]!.getAttribute('aria-label')).toContain('最高 1,860（广东省）');
    expect(imgs[1]!.getAttribute('aria-label')).toContain('世界地图，共 176 个区域');
    expect(imgs[1]!.getAttribute('aria-label')).toContain('最高 4,820（中国）');

    const maps = container.querySelectorAll('[data-chart="map"]');
    expect(maps).toHaveLength(2);
    const cnMap = maps[0] as HTMLElement;
    // China renders 34 provinces, South China Sea inset, 1 marker, 1 route pair, and zoom controls
    expect(cnMap.querySelectorAll('.aui-chart-map-regions path')).toHaveLength(34);
    expect(cnMap.querySelector('.aui-chart-map-inset')).not.toBeNull();
    expect(cnMap.querySelectorAll('.aui-chart-map-marker')).toHaveLength(1);
    expect(cnMap.querySelectorAll('.aui-chart-map-arc')).toHaveLength(1);
    expect(cnMap.querySelectorAll('.aui-chart-map-pulse')).toHaveLength(1);

    // Keyboard navigation opens pre-rendered tooltip and Enter selects the region
    const hit = cnMap.querySelector('.aui-chart-hit')!;
    fireEvent.keyDown(hit, { key: 'ArrowRight' });
    expect(cnMap.querySelector('.aui-chart-tip-panel.is-on')).toHaveTextContent('北京市');
    fireEvent.keyDown(hit, { key: 'Enter' });
    expect(picked).toHaveLength(1);
    expect(picked[0]?.id).toBe('110000');

    // Zoom control buttons zoom in and toggle 重置 without adding/removing DOM nodes
    const resetBtn = within(cnMap).getByRole('button', { name: '重置视图' });
    expect(resetBtn).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(within(cnMap).getByRole('button', { name: '放大地图' }));
    expect(resetBtn).toHaveAttribute('aria-disabled', 'false');
    fireEvent.click(resetBtn);
    expect(resetBtn).toHaveAttribute('aria-disabled', 'true');

    // World map renders 176 countries (Antarctica excluded by default) and dynamic Chinese tooltip
    const wMap = maps[1] as HTMLElement;
    expect(wMap.querySelectorAll('.aui-chart-map-regions path')).toHaveLength(176);
    fireEvent.keyDown(wMap.querySelector('.aui-chart-hit')!, { key: 'ArrowRight' });
    expect(wMap.querySelector('.aui-chart-tip-panel.is-on')?.textContent).toMatch(
      /[\u4e00-\u9fa5]/,
    );
  });
});

describe('data display batch 6 (smoke)', () => {
  it('render all ten components with expected roles, accessibility and state toggles', () => {
    const logs = Array.from({ length: 200 }, (_, i) => `日志条目 #${i}`);
    const { container } = render(
      <div>
        <Avatar name="林清和" ring="gold" />
        <AvatarGroup
          max={2}
          items={[{ name: '林清和' }, { name: '周以安' }, { name: '沈知微' }, { name: '陈默' }]}
        />
        <List bordered>
          <ListItem title="项目成员" description="负责架构设计" extra="在线" />
        </List>
        <VirtualList
          items={logs}
          height={200}
          itemHeight={40}
          label="虚拟日志"
          renderItem={(it) => <span>{it}</span>}
        />
        <Descriptions
          title="订单信息"
          bordered
          items={[
            { label: '订单号', value: 'AU-2026-001', copyable: true },
            { label: '金额', value: '¥ 1,299' },
          ]}
        />
        <Statistic
          title="月度营收"
          value={128460}
          prefix="¥"
          animate={false}
          trend="up"
          trendValue="+8%"
        />
        <Timeline
          pending="同步中…"
          items={[
            { timestamp: '2026-01', title: '立项', status: 'completed' },
            { timestamp: '2026-04', title: '发布', status: 'active' },
          ]}
        />
        <Accordion
          type="single"
          collapsible
          defaultValue="q1"
          items={[
            { value: 'q1', title: '问题一', content: '解答一' },
            { value: 'q2', title: '问题二', content: '解答二' },
          ]}
        />
        <Collapsible preview="摘要段落" expandLabel="展开更多" collapseLabel="收起更多">
          <p>完整正文内容</p>
        </Collapsible>
        <Countdown durationMs={90_000} format="MM:SS" variant="tiles" paused />
      </div>,
    );

    expect(screen.getAllByRole('img', { name: '林清和' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: '还有 2 位成员' })).toHaveTextContent('+2');
    expect(screen.getByText('项目成员')).toBeInTheDocument();
    // VirtualList keeps DOM count small (< 30) for 200 items
    expect(container.querySelectorAll('.aui-vlist-row').length).toBeLessThan(30);
    expect(screen.getByText('AU-2026-001')).toBeInTheDocument();
    expect(screen.getByText('128,460')).toBeInTheDocument();
    expect(screen.getByText('同步中…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '问题一' })).toHaveAttribute('aria-expanded', 'true');
    const colBtn = screen.getByRole('button', { name: '展开更多' });
    expect(colBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(colBtn);
    expect(colBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('timer')).toHaveTextContent('01');
  });
});

describe('data display batch 7 (smoke)', () => {
  it('renders all ten Batch 7 components with accessible roles and interactive hooks', () => {
    const { container } = render(
      <div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>品名</TableHead>
              <TableHead align="right">金额</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>鎏金礼盒</TableCell>
              <TableCell align="right" mono>
                ¥ 1,280
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <DataTable
          data={[{ id: '1', name: '林清和', amount: 880 }]}
          columns={[
            { key: 'name', header: '客户', accessor: 'name', sortable: true },
            { key: 'amount', header: '成交额', accessor: 'amount', sortable: true },
          ]}
          getRowId={(r) => r.id}
          searchable
          selectionMode="multiple"
        />
        <Tree
          nodes={[{ id: 'n1', label: '总部', children: [{ id: 'n2', label: '设计部' }] }]}
          defaultExpandAll
          checkable
        />
        <Carousel items={[<div key="1">画廊一</div>, <div key="2">画廊二</div>]} />
        <Image src="data:image/svg+xml,<svg/>" alt="产品图" lazy={false} caption="图注说明" />
        <Lightbox
          open
          onOpenChange={() => {}}
          items={[{ src: 'data:image/svg+xml,<svg/>', alt: '灯箱图', title: '典藏作品' }]}
        />
        <Kanban
          columns={[
            { id: 'todo', title: '待办', wipLimit: 3 },
            { id: 'done', title: '完成' },
          ]}
          cards={[{ id: 'c1', columnId: 'todo', title: '看板任务' }]}
        />
        <HoverCard>
          <HoverCardTrigger href="#member">@林清和</HoverCardTrigger>
          <HoverCardContent>
            <HoverCardBody>成员卡片</HoverCardBody>
          </HoverCardContent>
        </HoverCard>
        <QRCode value="你好 agent-ui" goldFoil />
        <Watermark content="机密文档">
          <span>受保护正文</span>
        </Watermark>
      </div>,
    );

    expect(screen.getByText('鎏金礼盒')).toBeInTheDocument();
    expect(screen.getByText('林清和')).toBeInTheDocument();
    expect(screen.getByRole('tree')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '轮播画廊' })).toBeInTheDocument();
    expect(screen.getByText('图注说明')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: '图片灯箱预览' })).toBeInTheDocument();
    expect(screen.getByText('看板任务')).toBeInTheDocument();
    expect(screen.getByText('@林清和')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /你好 agent-ui/ })).toBeInTheDocument();
    expect(screen.getByText('受保护正文')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="watermark-layer"]')).not.toBeNull();
  });
});
