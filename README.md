# agent-ui

A warm, gold-foil React component library. Interaction and accessibility come from
[Radix UI](https://www.radix-ui.com/) primitives; every pixel of the look is our own, built with
Tailwind CSS v4 design tokens.

- **Gold foil, no borders.** Hierarchy comes from fills and light: a foil gradient with a top
  highlight and a sheen sweep for primary actions, a pale gold wash for secondary, nothing at all
  for text buttons until hover.
- **Tactile.** Cards sit on a hairline plus layered soft shadows with a highlight on the top edge;
  fields, switch tracks and segmented tracks are slightly sunken; numbers use tabular figures;
  motion is springy and respects `prefers-reduced-motion`.
- **Light and dark.** Warm neutrals in both. Add `.dark` or `data-theme="dark"` to any ancestor.

The visual reference lives in [`design/reference-demo.html`](design/reference-demo.html).

## Components

| Component          | Notes                                                                                                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Button`           | `solid` / `soft` / `ghost`, `sm` / `md` / `lg`, `iconOnly`, `loading`, `disabled`, `asChild`                                                                                                                                                           |
| `Input`            | `startIcon`, `endIcon`, `shortcut` (e.g. `⌘K`), `sm` / `md` / `lg`, `aria-invalid`                                                                                                                                                                     |
| `Textarea`         | Grows from `minRows` (3) to `maxRows` (8), then scrolls; no spellcheck squiggles; a gold return mark flashes on Enter                                                                                                                                  |
| `Card`             | `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`; `elevation`, `interactive`                                                                                                                                                  |
| `Switch`           | Radix Switch; foil track, springy thumb                                                                                                                                                                                                                |
| `Checkbox`         | Radix Checkbox; the tick is drawn in; supports `indeterminate`                                                                                                                                                                                         |
| `SegmentedControl` | Radix RadioGroup; sliding spring thumb; `fullWidth`, sizes                                                                                                                                                                                             |
| `StatusGlyph`      | Text-free animated wine-glass status: `running`, `queued`, `success`, `error`, `warning`, `info`, `draft`, `featured`; `size`, `label`, `tooltip`                                                                                                      |
| `Toast`            | Radix Toast; "gold-dust writing": the text writes itself in gold, a flourish per `variant` (`success`, `error`, `warning`, `info`, `default`), then it dissolves into dust. `ToastIcon`, `ToastTitle`, `ToastDescription`, `ToastAction`, `ToastClose` |
| `Kbd`, `Spinner`   | Small helpers used by the above                                                                                                                                                                                                                        |

Every component forwards `ref` and merges `className` (later classes win, via `tailwind-merge`).

## Install

```bash
pnpm add agent-ui react react-dom
```

### Without Tailwind

Import the compiled stylesheet once. It contains the tokens and every class the components use, and
no global reset.

```tsx
import 'agent-ui/styles.css';
import { Button } from 'agent-ui';

export function Save() {
  return <Button>Save</Button>;
}
```

### With Tailwind CSS v4

Import the theme instead. It adds the tokens and utilities to your Tailwind build and tells Tailwind to
scan the compiled components.

```css
@import 'tailwindcss';
@import 'agent-ui/theme.css';
```

You can then use the tokens in your own markup: `bg-surface`, `text-fg-muted`, `text-ink`,
`rounded-card`, `shadow-elev-2`, …

### Fonts

The type stack starts with Inter and falls back to system and CJK fonts (`PingFang SC`,
`Microsoft YaHei`, …). The library does not load any font; add Inter yourself if you want it.

## Foil utilities

| Class                                | What it does                                                                                          |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `bg-foil`                            | Gold-foil gradient fill                                                                               |
| `text-foil`                          | Foil-coloured text (deep ink sweep in light, bright foil in dark); add `animate-foil` to let it drift |
| `sheen`                              | A light streak sweeps across on hover                                                                 |
| `sheen-loop`                         | A streak that loops (progress bars)                                                                   |
| `shadow-elev-1` / `-2` / `-3`        | Hairline + layered soft shadow                                                                        |
| `shadow-inset`                       | Slightly sunken well                                                                                  |
| `shadow-field`, `shadow-field-focus` | Field hairline + inset, gold focus halo                                                               |
| `inset-shadow-highlight`             | Highlight on the top edge                                                                             |
| `surface-card`                       | Card background + elevation in one class                                                              |
| `bg-ambient`                         | Page background with the warm glow                                                                    |
| `focus-ring`                         | 2px ink outline on `:focus-visible`                                                                   |
| `nums`                               | Tabular figures                                                                                       |

## Effects

Decorative effects ship as a separate entry, so apps that never use them do not bundle
them. Their styles are already in `agent-ui/styles.css` and `agent-ui/theme.css`.

```tsx
import { FoilText, ShineText } from 'agent-ui/effects';

<FoilText as="h1">年度金卡会员</FoilText>
<ShineText>思考中…</ShineText>
```

Text effects: `FoilText`, `ShineText`, `GlowText`, `OutlineText`, `DebossText`, `EmbossText`,
`ExtrudeText`, `LongShadowText`. Each takes `as` and `className`, keeps one real copy of the
text for selection and screen readers, and pauses looping animation off-screen, in hidden
tabs and under reduced motion (`useMotionGate`). See Storybook → Effects.

Entrance effects: `Typewriter`, `StaggerFade`, `BounceIn`, `WaveText`, `FlipIn`, `LineReveal`,
`TrackingExpand`, `WeightBreathe`. They split the text into graphemes (or words with
`split="word"`), keep a visually hidden copy for screen readers and reserve the final box
from the start. One-shots take `trigger="mount" | "inView" | "manual"`, replay on a new
`playKey` or `actionRef.current.replay()` and call `onComplete`; timings are in ms.

```tsx
<Typewriter strings={['写周报', '改简历', '回邮件']} />
<StaggerFade as="h2" trigger="inView">今天也要闪闪发光</StaggerFade>
```

Gold-dust particles: `GoldDust`, `CursorTrail`, `HoverSplash`, `DustText`, and `Celebrate`
(`useCelebrate()` gives `burst()` / `shower()`; `CelebrateButton` bursts on click). They
share one canvas particle engine with a single animation loop, a particle cap and a DPR
cap of 2; canvases are decorative (`aria-hidden`) and the loop stops when nothing moves.

Story effects: `PourText` (wine poured into glass letters), `InkText` (brush strokes in
real stroke order, then gold leaf), `ChampagneProgress` (a `role="progressbar"` that fills
with champagne and pops its cork at 100), `GoldStamp` (a seal pressed onto its children)
and `WaxSeal` (an envelope sealed with wax; controlled `open` / `onOpenChange`). They run
on one shared player that advances only while on screen in a visible tab; reduced motion
shows the final state. One-shots replay on a new `playKey` (or their `actionRef`) and call
`onComplete`.

```tsx
<PourText text="干杯" wine="rose" />
<InkText text="墨韵流金" />
<ChampagneProgress value={progress} label="正在导入" />
```

Text transforms: `NumberRoll` (odometer reels, locale formatting, fixed digit slots),
`FlapDisplay` (a split-flap board, gold-on-dark or dark-on-gold, optional click sound),
`ScrambleText` (resolves through Latin, katakana or CJK-stroke noise), `RotatingWords`
(slide, flip, blur or typing in a slot that never jerks the sentence), `MorphWord` (shared
characters glide, the rest dissolve to gold dust and condense) and `SliceGlitch` (short
bursts of clip-path slices with a gold edge). The text stays real for screen readers, the
moving parts are `aria-hidden`, and nothing lays out while they move. One-shots replay on a
new `playKey` or `actionRef.current.replay()` and call `onComplete`.

```tsx
<NumberRoll value={128460.5} format={{ style: 'currency', currency: 'CNY' }} />
<FlapDisplay value="SHANGHAI 08:45" />
<RotatingWords before="帮你" words={['写周报', '改简历', '回邮件']} />
```

Strokes and lines: `HandwriteText` (a gold pen writes the text: Chinese in real stroke
order from the same data as `InkText`, other characters traced round their outline, then
filled), `GoldUnderline` (straight, wobble, double or wave; one segment per line box),
`Highlighter` (a rough translucent marker behind inline text, line by line),
`HandAnnotate` (circle, box, underline, strike, bracket, cross or arrow, drawn twice round
with a seeded hand; `AnnotateGroup` plays several in order), `LineDraw` (any SVG draws
itself, then its fills fade in) and `CircularText` (text round a circle or a path, turning
under a foil light that stays put). Pen lines swell where the pen slows, pool a little ink
where it lands and turns, and a bright tip leads them. Content stays real; drawings are
`aria-hidden`. Geometry is measured on mount, resize and font load; the drawing-in plays on
a canvas laid over the finished SVG (no layout per frame) and pauses off-screen.
Triggers: `mount`, `inView`, `hover`, `manual`; `playKey`, `actionRef.replay()`,
`onComplete`.

```tsx
<HandwriteText as="h2">新年快乐</HandwriteText>
<p>…<GoldUnderline variant="wobble">每一行画一段</GoldUnderline>…</p>
<HandAnnotate type="circle">¥ 1,299</HandAnnotate>
<CircularText text="LIMITED EDITION · 典藏 · " fit><Star /></CircularText>
```

Pointer effects: `SpotlightText` (gold foil under a lamp that follows the pointer: a soft
hotspot, a thin rim on the stroke edges facing the light, a shadow leaning away),
`ProximityScale` (dock-style: characters near the pointer grow, lift and brighten, their
neighbours eased aside), `RepelText` (characters slide away and spring back with a little
overshoot; a click or tap sends a shock wave), `ScrollRevealText` (a paragraph lights word
by word, in reading order, as it scrolls through the viewport; reversible) and `ImageText`
(an image, video or gradient seen through big letters, drifting after the pointer, with an
optional gold rim). Pointer effects share one frame loop that runs only while the pointer
is near or a spring is settling, cache positions on resize and scroll (no layout read per
frame), write only transforms, opacity and custom properties, and do nothing on touch-only
devices beyond a static look (RepelText answers taps). Every number is a prop
(`falloff`, `stepSpring` and `dockShifts` are exported).

```tsx
<SpotlightText as="h1">流金岁月</SpotlightText>
<ProximityScale split="word">首页 作品 典藏</ProximityScale>
<ScrollRevealText>{longParagraph}</ScrollRevealText>
<ImageText src={poster} as="h1">沙海</ImageText>
```

Hover effects: `HoverLift` (the card rises; a contact shadow and a wide soft one fade in
one after the other; a gold foil line along the top edge), `ShineSweep` (a gold-white band
crosses once per hover, clipped to the radius), `ImageZoom` (a slow zoom inside the frame,
a warm lift and a fading vignette; towards the centre or the pointer's entry point),
`GoldEdgeGlow` (a masked foil rim and a soft outer glow), `UnderlineDraw` (a gold underline
that draws from the left or the centre and retracts to the right, across line breaks),
`FillSweep` (the deep gold ramp fills from one side and the content turns to ink exactly
where it has passed), `IconNudge` (arrow, bell, gear, heart and copy presets, or your own
keyframes; plays when the button around it is hovered), `TextRoll` (the label rolls out and
the same or alternate text rolls in, staggered, without moving anything around it),
`BorderFlow` (a streak runs round the rim and coasts to a stop on leave) and
`HoverHighlight` (a soft gold pill slides between the items of a nav, list or tabs and
returns to the active one). They are CSS-first: one `--fx-on` switch per root, on for hover
(only where the device can hover, so taps never stick), keyboard `:focus-visible` and touch
presses, with softer, slightly longer timing for leaving. Only transform, opacity,
background-position, clip-path, masks and registered custom properties animate, and
nothing runs at rest. Wrappers take `asChild` to become the card, link or button they wrap.

```tsx
<HoverLift asChild><a href="/p/1" className="card">…</a></HoverLift>
<ShineSweep asChild><button>立即开通</button></ShineSweep>
<p>请阅读<UnderlineDraw asChild><a href="/terms">使用条款</a></UnderlineDraw></p>
<button>继续<IconNudge><ArrowRight /></IconNudge></button>
<HoverHighlight as="nav">{links}</HoverHighlight>
```

Pointer-following hover effects: `Tilt3D` (the card tilts toward the pointer in
perspective with a moving gold glare and foil band, a layered shadow sliding the other way,
and `Tilt3D.Layer` parts floating at their own `depth`), `Magnetic` (a button or icon is
drawn toward the pointer within a radius, its label a little further, and springs back),
`Spotlight` (one soft gold light across a card or a whole grid, warming each card and
lighting its rim where it passes), `Magnifier` (a round lens with a gold metal ring, glass
highlight and a stronger zoom at its edge; arrow keys move it), `FlipCard` (turns over away
from the side the pointer came in from, with a lift and a highlight sliding across
mid-turn; hover, click or focus), `HoverReveal` (a caption on a gold-brown scrim slides in
from the entry side and out by the exit side, its items staggered), `CardStack` (a pile
that fans, spreads or cascades open; the hovered card rises to the front) and `HoverRipple`
(two soft gold rings from the entry or click point, clipped to the radius). The spring
effects run on the pointer effects' shared frame loop only while the pointer is near or a
spring settles; the others are event-driven CSS (registered custom properties) or the Web
Animations API. Keyboard focus has an equivalent, taps never leave a hover stuck
(`FlipCard`, `CardStack` and `HoverReveal` toggle on tap), and reduced motion keeps the end
look without the movement (`FlipCard` cross-fades). `entrySide`, `tiltAngles`, `magnetPull`,
`stackPose` and `flipTurn` are exported.

```tsx
<Tilt3D asChild><a href="/p/1" className="card"><Tilt3D.Layer depth={24}>…</Tilt3D.Layer></a></Tilt3D>
<Magnetic asChild><button>立即体验</button></Magnetic>
<Spotlight className="grid grid-cols-3 gap-3">{cards}</Spotlight>
<FlipCard front={front} back={back} trigger="click" />
<CardStack layout="fan">{cards}</CardStack>
```

Backgrounds and scroll: `GoldAura` (two to five large soft gold glows wandering behind the
content like light through amber, leaning toward the pointer), `PaperGrain` (film grain and
paper mottle over or under the content, optional gold-leaf fibres, optional low-fps flicker;
textures drawn once per page and tiled), `DotGrid` (dots, lines or crosses fading toward the
edges; points near the pointer warm to gold and swell), `BorderFlow always` (流光边框: the
streak circles all the time and eases in and out), `Marquee` (seamless logo or text scroller
at a speed in px/s, edge fades, eased pause on hover or focus, optional reverse row),
`ScrollReveal` (items fade up, slide, zoom, sharpen or are wiped in with a gold edge as they
scroll into view, staggered in document order; one IntersectionObserver per group),
`Parallax` with `Parallax.Layer depth` (scroll-driven CSS on a view timeline where
supported, a frame-loop fallback only while on screen; optional pointer lean), `FlipCard`
with `trigger="click"` or `"manual"` and the controlled `flipped` prop (flashcards, pricing)
and `ClickRipple` (two soft gold rings from the press point over a held glow; keyboard
activation ripples from the centre). Background layers are `aria-hidden` and never take the
pointer; loops hold off screen and in hidden tabs; reduced motion keeps backgrounds still,
shows reveals at once and stops the marquee (it stays scrollable by hand). `marqueePlan`,
`revealDelays`, `parallaxShift` and `viewProgress` are exported.

```tsx
<GoldAura><PaperGrain flecks={0.5}><Hero /></PaperGrain></GoldAura>
<Marquee speed={48} reverseRow>{logos}</Marquee>
<ScrollReveal variant="fade-up" stagger={90}>{cards}</ScrollReveal>
<Parallax pointer><Parallax.Layer depth={0.6}><Hills /></Parallax.Layer></Parallax>
<ClickRipple asChild><button>领取礼包</button></ClickRipple>
```

`InkText` gets stroke order from `agent-ui/effects/strokes`: data for about 9,500 common
Chinese characters, split into 100 chunks that load on demand (only the chunk a character
falls in), with no network access. Characters without data are drawn as a whole-glyph ink
blot. Pass `getStrokes` to use your own source; `getStrokes` from `agent-ui/effects/strokes`
returns `{ strokes, medians }` or `null`. The data comes from Make Me a Hanzi via
`hanzi-writer-data` and is under the Arphic Public License (see `NOTICE`; the license text
ships in `dist/effects/strokes/ARPHICPL.TXT`).

## Charts

Charts ship as a third entry, `agent-ui/charts`, built on SVG, Canvas overlays and seven
D3 modules (`d3-scale`, `d3-shape`, `d3-array`, `d3-quadtree`, `d3-sankey`, `d3-hierarchy`,
`d3-force`). Their styles are in `agent-ui/styles.css` and
`agent-ui/theme.css`; colours come from `--aui-chart-1` … `--aui-chart-7` and follow the
light and dark themes.

```tsx
import { LineChart, BarChart, Sparkline } from 'agent-ui/charts';

<LineChart
  title="月度营收" description="万元"
  data={rows} x="month"
  series={[{ key: 'revenue', name: '营收' }, { key: 'cost', name: '成本' }]}
/>
<BarChart data={rows} x="quarter" series={channels} valueFormat={{ abbreviate: 'auto' }} />
<Sparkline data={[12, 15, 14, 19, 23]} minMax />
```

Nine charts: `LineChart`, `AreaChart`, `StackedAreaChart`, `BarChart`, `StackedBarChart`
(both stacked charts take `normalize` for 100%), `HorizontalBarChart`, `ComboChart`
(bars + line, two Y axes), `Sparkline` and `SparkBar`. Each one measures its width with a
ResizeObserver, plays its entrance the first time it scrolls into view, animates from old
to new data, and has a legend that hides series, a tooltip and crosshair that follow the
pointer or the arrow keys, `loading` / `error` / empty states, and an `aria-label` summary
(`dataTable` adds a visually hidden table). Numbers are formatted in Chinese (`万` / `亿`
with `abbreviate`). Every size, duration and opacity is a prop. Under
`prefers-reduced-motion` charts show their final state.

Seven round and share charts take the same frame props: `PieChart` (outside labels on
leader lines that never overlap, small slices merged into 其他 by `otherThreshold`),
`DonutChart` (the total in the centre, the hovered slice on hover, or `centerContent`),
`RoseChart` (Nightingale, by area or radius), `PolarBarChart` (grouped or `stacked`),
`RadarChart` (polygon or circle grid, `max` shared or per axis), `GaugeChart` (threshold
bands, with or without a needle) and `LiquidFillChart` (two waves, the percentage turns
light under the liquid; the waves run on transforms only and pause off screen).

```tsx
import { DonutChart, GaugeChart } from 'agent-ui/charts';

<DonutChart title="渠道占比" data={[{ name: '线上', value: 3860 }, { name: '门店', value: 1280 }]} />
<GaugeChart value={78.4} label="完成率" thresholds={[{ value: 60, color: 'var(--aui-chart-3)' }, { value: 100, color: 'var(--aui-chart-2)' }]} />
```

Nine distribution and flow charts: `ScatterChart` (series from a `groupKey`, symbols, `trend`
lines with R², `brush` to zoom; hover finds the nearest point with a quadtree, so 10,000
points are fine), `BubbleChart` (area by value, names on the bubbles they fit in),
`HeatmapChart` and `CalendarHeatmap` (a paper-to-gold ramp, `--aui-chart-seq-0` … `-5`, fixed
per value: pin `domain` or `thresholds` to compare charts), `BoxPlotChart` (raw values or
given statistics), `HistogramChart` (`bins`, `binWidth` or `thresholds`, `density`,
`reference`), `FunnelChart` (conversion rates, curved or straight, `horizontal`),
`WaterfallChart` (`total` rows, connectors) and `BulletChart` (bands, target, a scale and unit
per row, `vertical`).

```tsx
import { CalendarHeatmap, FunnelChart, ScatterChart } from 'agent-ui/charts';

<ScatterChart data={stores} x="spend" y="repeat" groupKey="tier" labelKey="store" trend brush />
<CalendarHeatmap data={[{ date: '2026-03-05', value: 5200 }]} year={2026} />
<FunnelChart data={[{ name: '访问', value: 48200 }, { name: '下单', value: 12900 }]} />
```

Seven complex and hierarchical charts: `GanttChart` (grouped tasks, gold-foil progress fill,
curved dependency arrows, diamond milestones, today line, Chinese 日/周/月 zoom and horizontal
scroll), `CandlestickChart` (OHLC candles, Chinese 红涨绿跌 muted palette by default, volume
bars, MA5/10/20 lines, crosshair tooltip, wheel zoom and drag pan; 2,000 candles stay smooth),
`SankeyChart` (`d3-sankey`, source-to-target gradient links, full upstream/downstream path
highlight on hover), `TreemapChart` (`d3-hierarchy` squarify, nested headers, animated drill-down
and breadcrumb), `SunburstChart` (`d3-hierarchy` partition, click-to-zoom arc tween, centre
level readout), `NetworkGraph` (`d3-force`, drag nodes, zoom/pan, neighbour highlight; ticks run
in chunks and stop on cooldown and off screen) and `WordCloud` (horizontal + optional vertical
Chinese words, gold foil for top words, chunked non-blocking layout).

```tsx
import { CandlestickChart, GanttChart, NetworkGraph, SankeyChart, SunburstChart, TreemapChart, WordCloud } from 'agent-ui/charts';

<GanttChart data={tasks} zoom="week" />
<CandlestickChart data={ohlcv} ma={[5, 10, 20]} />
<TreemapChart data={revenueTree} />
```

Map chart (`MapChart`) ships as its own tree-shakeable entry (`agent-ui/charts/map`), with China
provincial boundaries (`agent-ui/charts/map/china`, all 34 provincial divisions + South China Sea
inset) and World country boundaries (`agent-ui/charts/map/world`, 177 Natural Earth 110m countries
with built-in Chinese country names and ISO code aliases) in separate sub-entries so apps only
bundle the geodata they import (zero runtime network fetches; custom GeoJSON/TopoJSON is also
supported via the `map` prop). Supports sequential gold choropleth tweening, scatter/bubble
`markers` with optional off-screen-pausing pulse rings, curved hub `routes` with draw-in entrance,
wheel zoom and drag pan on a GPU-composited stage, click-to-select regions, and a continuous
colour-bar legend.

```tsx
import { MapChart } from 'agent-ui/charts/map';
import { chinaMap } from 'agent-ui/charts/map/china';
import { worldMap } from 'agent-ui/charts/map/world';

<MapChart title="全国各省销售额" map={chinaMap} data={[{ name: '广东', value: 1860 }]} />
<MapChart title="全球营收分布" map={worldMap} data={[{ id: 'CN', value: 4820 }, { id: 'US', value: 4360 }]} />
```

## Data Display

Twenty tactile data-display components ship in the main `agent-ui` entry (completing all 53 Phase 5 components: 33 charts + 20 data display):

- `Avatar` & `AvatarGroup`: initials/icon fallback, optional gold-foil ring, corner badge slot, overlapping stack with `+N` gold counter and hover/focus tooltip.
- `List`, `ListSection`, `ListItem` & `VirtualList`: structured lists with bordered kraft cards, sticky headers, skeleton/empty states, plus a windowed `VirtualList` (fixed or dynamic `ResizeObserver` heights, `scrollToIndex`, auto-fading gold scrollbar) for 10,000+ rows.
- `Descriptions` & `Statistic`: responsive key-value grids with copyable cells and KPI metric displays with `Intl.NumberFormat`, muted wine/ink-green/gold trends, and off-screen-pausing rAF count-up.
- `Timeline`, `Accordion`, `Collapsible` & `Countdown`: vertical (`left` / `right` / `alternate`) and horizontal timelines with off-screen-pausing pending pulse, single/multiple keyboard-navigable accordions, lightweight disclosure blocks, and plain/gold-tile countdowns that pause completely when off screen, paused, or finished.
- `Table` & `DataTable`: tactile table primitives (`default | striped | bordered`, `dense`, `stickyHeader`, gold hover highlight, auto-fading scrollbar) and a typed `DataTable` with asc/desc/none sorting, global & per-column filtering, single/multi selection with indeterminate header checkbox, pagination, column visibility toggle, expandable rows, and `virtualized` windowing for 5,000+ rows with 0 long tasks.
- `Tree`: hierarchical tree view with full WAI-ARIA keyboard navigation, cascade tri-state checkboxes, search with match highlighting & ancestor auto-expand, and flattened windowing for 1,000+ nodes.
- `Carousel`, `Image` & `Lightbox`: compositor-only slide/fade carousel with pointer swipe (`user-select: none`) and hover/focus/off-screen/reduced-motion autoplay pause; lazy-loaded `Image` with off-screen-pausing skeleton, fade-in reveal, fallback, hover zoom, and integrated fullscreen `Lightbox` (portal, focus trap, transform-only wheel/button zoom, drag pan, 90° rotation, thumbnail strip, keyboard shortcuts).
- `Kanban`, `HoverCard`, `QRCode` & `Watermark`: pointer drag-and-drop & keyboard-accessible Kanban board with WIP limits and kraft accent-strip cards; warm kraft `HoverCard` with gold top hairline and configurable open/close delays; pure TypeScript UTF-8 / Chinese ISO/IEC 18004 `QRCode` (SVG & Canvas, L/M/Q/H EC, square/rounded/dots, gold-foil gradient, logo slot, expired/loading overlays, zero deps/network); and offscreen-canvas tiled `Watermark` with light/dark adaptation and zero-rAF `MutationObserver` anti-tamper guard.

## Development

```bash
pnpm install
pnpm storybook        # http://localhost:6006 — light/dark switch in the toolbar
pnpm test             # Vitest + Testing Library (jsdom)
pnpm lint             # ESLint + Prettier check
pnpm typecheck
pnpm build            # dist/index.js, dist/effects/index.js, dist/charts/index.js, dist/charts/map/{index,china,world}.js, dist/effects/strokes/, dist/*.d.ts, dist/agent-ui.css, dist/theme.css
pnpm build-storybook  # static Storybook in storybook-static/
node scripts/perf-effects.mjs --prefix effects-text- --out .perf/report.md  # effect perf (CDP, 4× CPU; entrances: --prefix effects-entrance-, strokes: --prefix effects-stroke-, pointer: --prefix effects-pointer-, hover: --prefix effects-hover-, pointer-following hover: --prefix effects-hoverpointer-, backgrounds and scroll: --prefix effects-background- / effects-scroll-, charts: --prefix charts-)
```

The stroke-order chunks in `src/effects/strokes/data/` are generated, not committed:
`scripts/build-strokes.mjs` writes them from the `hanzi-writer-data` dev dependency, and
`dev`, `storybook`, `build`, `test` and `typecheck` run it first (it skips the work when
the data is up to date).
