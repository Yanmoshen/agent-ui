# Phase 5 · batch 5 — MapChart (China + World + Markers & Routes)

Chrome headless, CPU throttled 4×, Playground stories from storybook-static (each shows the chart on a light and a dark stage). Four windows in turn: "entrance" (3 s, 重播 clicked at its start), "sweep" (3 s, the pointer crosses every chart's hit area on the page), "update" (2 s, 随机更新数据 clicked at its start) and "idle" (1.5 s, starting 1.5 s after the update ended), then "off screen" (2 s after scrolling the charts out of view). Pass: no long task in any window; sweep layouts ≤ 1 (pre-rendered tooltips) or ≤ one per rAF frame where one tooltip is filled per item (MapChart (World, 176 countries + zoom/pan)); idle and off screen: no rAF callback, no layout in idle and task time ≤ 5 ms/s (a static page idles at 1–4 ms/s here); no chart animation still running off screen; no page error. Entrances and updates change SVG geometry, which Chrome lays out once per frame; there the rule is no long task. "tooltips" is the number of pre-rendered tooltip bodies on the page ("filled" = one tooltip filled per point).

| chart | tooltips | entrance task ms/s | entrance rAF | entrance layouts | sweep layouts | sweep style recalcs | sweep task ms/s | sweep rAF | update task ms/s | update rAF | long tasks | idle task ms/s | idle rAF | idle layouts | idle style recalcs | idle anims | off-screen task ms/s | off rAF | animations at entrance → off | pass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| MapChart (China, 34 provinces + zoom/pan) | 68 | 111.5 | 0 | 0 | 0 | 252 | 232.0 | 82 | 183.3 | 66 | 0 | 2.0 | 0 | 0 | 0 | 0 | 1.9 | 0 | 2 → 0 | pass |
| MapChart (World, 176 countries + zoom/pan) | filled | 110.8 | 0 | 0 | 10 | 228 | 245.6 | 82 | 175.7 | 70 | 0 | 2.6 | 0 | 0 | 0 | 0 | 1.2 | 0 | 2 → 0 | pass |
| MapChart (China markers + routes) | 86 | 231.3 | 0 | 0 | 0 | 308 | 325.8 | 82 | 204.2 | 70 | 0 | 2.3 | 0 | 0 | 0 | 0 | 1.2 | 0 | 26 → 0 | pass |

Generated 2026-12-18T10:52:31.318Z by scripts/perf-effects.mjs.

## Notes

- **Sweep windows.** All three stories run `mapSweep` (diagonal + sinusoidal pointer sweep across regions/markers, 4× wheel zoom in, drag pan in two directions, 4× wheel zoom back out). Pan & zoom apply a single `translate3d` + `scale` transform directly to `.aui-chart-map-stage` (coalesced per rAF); hover/selection highlights draw cached `Path2D` outlines on an `InkLayer` canvas without touching the base SVG.
- **Filled vs pre-rendered tooltips.** China Playground (34 provinces × 2 stages = 68 panels) and Markers & Routes (34 provinces + 9 markers = 86 panels) pre-render all tooltip bodies (`0` sweep layouts); World (176 countries > 60 pre-render limit) fills one tooltip per hovered country (`10` sweep layouts ≤ 84 limit).
- **Fixed during the check.**
  - Replaced conditional mounting and `opacity` transitions on the `重置` zoom button with a persistently mounted `aria-disabled` button using a color-only `.is-active` toggle (and kept a persistent `translate3d`/`scale` transform on `.aui-chart-map-stage`), eliminating all `4` zoom/pan paint-layer layouts (`sweep layout 4 → 0`).
  - Moved curved route and marker entrances from per-element SVG `stroke-dashoffset`/`scale` animations to single GPU-composited curtain (`.aui-chart-curtain`) and fade (`.aui-chart-fade`) layers, eliminating `80` entrance SVG layouts and the `65 ms` replay long task (`entrance layout 80 → 0`).
  - Memoized static SVG geometry layers (`baseMapLayer`, `routesLayer`, `markersLayer`, `insetLayer`) and rolled pre-rendered tooltip updates out in 10-panel slices (`RegionTipPanel`), eliminating the `52–85 ms` data-update long tasks while keeping direct-DOM rAF choropleth colour tweening smooth.
  - Switched off-screen/hidden-tab pulse gating to `animation: none !important` (cannot be overridden by WAAPI `replay()`) with finite 2-ripple default cycles (`markerPulseCount`, opt-in `'infinite'`), ensuring `0` idle/off-screen animations and `0` rAF leaks (`idle 2.3 ms/s`, `off 1.2 ms/s`, `anims 26 → 0`).
- **Not covered.** Nothing was checked by eye or by screenshot in this batch.
