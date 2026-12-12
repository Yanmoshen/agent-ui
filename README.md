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

## Development

```bash
pnpm install
pnpm storybook        # http://localhost:6006 — light/dark switch in the toolbar
pnpm test             # Vitest + Testing Library (jsdom)
pnpm lint             # ESLint + Prettier check
pnpm typecheck
pnpm build            # dist/index.js, dist/effects/index.js, dist/*.d.ts, dist/agent-ui.css, dist/theme.css
pnpm build-storybook  # static Storybook in storybook-static/
node scripts/perf-effects.mjs --prefix effects-text- --out .perf/report.md  # effect perf (CDP, 4× CPU; entrances: --prefix effects-entrance-)
```
