import { render, screen } from '@testing-library/react';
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
