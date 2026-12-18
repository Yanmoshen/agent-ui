# Phase 5 · batch 4 — complex charts

Chrome headless, CPU throttled 4×, Playground stories from storybook-static (each shows the chart on a light and a dark stage), plus CandlestickChart (2,000 candles, zoom/pan) and NetworkGraph (500 nodes / 1,000 links, settle + drag) and WordCloud (200 words). Four windows in turn: "entrance" (3 s, 重播 clicked at its start), "sweep" (3 s, the pointer crosses every chart's hit area on the page), "update" (2 s, 随机更新数据 clicked at its start) and "idle" (1.5 s, starting 1.5 s after the update ended), then "off screen" (2 s after scrolling the charts out of view). Pass: no long task in any window; sweep layouts ≤ 1 (pre-rendered tooltips) or ≤ one per rAF frame where one tooltip is filled per item (CandlestickChart, CandlestickChart (2,000 candles, zoom/pan), NetworkGraph (500 nodes / 1,000 links, settle + drag), WordCloud (200 words)); idle and off screen: no rAF callback, no layout in idle and task time ≤ 5 ms/s (a static page idles at 1–4 ms/s here); no chart animation still running off screen; no page error. Entrances and updates change SVG geometry, which Chrome lays out once per frame; there the rule is no long task. "tooltips" is the number of pre-rendered tooltip bodies on the page ("filled" = one tooltip filled per point).

| chart | tooltips | entrance task ms/s | entrance rAF | entrance layouts | sweep layouts | sweep style recalcs | sweep task ms/s | sweep rAF | update task ms/s | update rAF | long tasks | idle task ms/s | idle rAF | idle layouts | idle style recalcs | idle anims | off-screen task ms/s | off rAF | animations at entrance → off | pass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| GanttChart | 18 | 174.9 | 0 | 77 | 0 | 172 | 285.6 | 61 | 289.0 | 46 | 0 | 1.8 | 0 | 0 | 0 | 0 | 0.8 | 0 | 40 → 0 | pass |
| CandlestickChart | filled | 17.0 | 0 | 0 | 106 | 522 | 341.4 | 124 | 13.6 | 0 | 0 | 1.8 | 0 | 0 | 0 | 0 | 0.7 | 0 | 4 → 0 | pass |
| CandlestickChart (2,000 candles, zoom/pan) | filled | 17.9 | 0 | 0 | 62 | 140 | 229.1 | 90 | 18.2 | 0 | 0 | 1.6 | 0 | 0 | 0 | 0 | 1.0 | 0 | 4 → 0 | pass |
| SankeyChart | 58 | 23.8 | 0 | 0 | 0 | 339 | 247.3 | 124 | 319.0 | 104 | 0 | 0.6 | 0 | 0 | 0 | 0 | 0.7 | 0 | 6 → 0 | pass |
| TreemapChart | 50 | 141.4 | 0 | 0 | 0 | 171 | 171.7 | 124 | 259.9 | 68 | 0 | 1.4 | 0 | 0 | 0 | 0 | 0.7 | 0 | 2 → 0 | pass |
| SunburstChart | 56 | 144.6 | 0 | 0 | 0 | 239 | 179.2 | 124 | 292.8 | 40 | 0 | 2.2 | 0 | 0 | 0 | 0 | 0.7 | 0 | 6 → 0 | pass |
| NetworkGraph | 40 | 13.9 | 0 | 0 | 0 | 266 | 189.5 | 124 | 114.1 | 18 | 0 | 1.1 | 0 | 0 | 0 | 0 | 0.6 | 0 | 2 → 0 | pass |
| NetworkGraph (500 nodes / 1,000 links, settle + drag) | filled | 16.6 | 0 | 0 | 12 | 193 | 583.6 | 92 | 686.7 | 48 | 0 | 1.2 | 0 | 0 | 0 | 0 | 1.0 | 0 | 2 → 0 | pass |
| WordCloud | 80 | 13.8 | 0 | 0 | 0 | 424 | 254.2 | 124 | 124.1 | 0 | 0 | 1.3 | 0 | 0 | 0 | 0 | 0.5 | 0 | 2 → 0 | pass |
| WordCloud (200 words) | filled | 78.2 | 0 | 0 | 36 | 546 | 363.0 | 124 | 139.2 | 0 | 0 | 1.8 | 0 | 0 | 0 | 0 | 1.0 | 0 | 2 → 0 | pass |

Generated 2026-12-18T10:15:26.188Z by scripts/perf-effects.mjs.

## Notes

- **Stress windows.** `CandlestickChart (2,000 candles)` performs wheel zoom in/out, drag pan left/right and crosshair sweep during `sweep`. `NetworkGraph (500 nodes / 1,000 links)` settles via chunked ticks (`runChunked`) on mount and `update`, and hovers + drags nodes during `sweep`; simulation stops automatically once cooled (`alpha < 0.018`) and whenever scrolled off screen (`useOnScreen`). `WordCloud (200 words)` runs its 2px bit-packed spiral layout in 4 ms chunks on mount and `update`.
- **Filled-tooltip rows.** `CandlestickChart` Playground (56 candles, 9-row OHLC+MA+volume tooltips), `CandlestickChart (2,000 candles)`, `NetworkGraph (500 nodes)` and `WordCloud (200 words)` fill one tooltip per active item (at most one layout per rAF frame during sweep); the remaining 6 Playgrounds pre-render tooltips with `0` sweep layouts.
- **Fixed during the check.**
  - `CandlestickChart`: lowered default `tooltipPrerenderLimit` from 60 to 30 (each OHLC+MA+volume tooltip renders 9 rows) and memoized `CandlestickPlot`, eliminating the 59–66 ms replay/update tasks (now 17.0 / 13.6 ms/s).
  - `NetworkGraph (500 nodes / 1,000 links)`: split hover highlighting onto a dedicated `InkLayer` over the GPU-dimmed base canvas, batched base links and grouped node fills, ran at most 1 force tick per macrotask without redundant collision quadtrees above 120 nodes, and formatted hub weight in the `aria-label` summary so `Intl.NumberFormat('zh-CN')` initializes on mount rather than on first hover (fixing the 65–71 ms first-hover spike).
- **Not covered.** Nothing was checked by eye or by screenshot in this batch.
