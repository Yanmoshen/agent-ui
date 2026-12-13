import { render, screen, within } from '@testing-library/react';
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
