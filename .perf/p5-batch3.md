# Phase 5 · batch 3 — distribution and flow charts

Chrome headless, CPU throttled 4×, Playground stories from storybook-static (each shows the chart on a light and a dark stage), plus ScatterChart (10,000 points). Four windows in turn: "entrance" (3 s, 重播 clicked at its start), "sweep" (3 s, the pointer crosses every chart's hit area on the page), "update" (2 s, 随机更新数据 clicked at its start) and "idle" (1.5 s, starting 1.5 s after the update ended), then "off screen" (2 s after scrolling the charts out of view). Pass: no long task in any window; sweep layouts ≤ 1 (pre-rendered tooltips) or ≤ one per rAF frame where one tooltip is filled per item (ScatterChart, ScatterChart (10,000 points), HeatmapChart, CalendarHeatmap (full year, 365 days)); idle and off screen: no rAF callback, no layout in idle and task time ≤ 5 ms/s (a static page idles at 1–4 ms/s here); no chart animation still running off screen; no page error. Entrances and updates change SVG geometry, which Chrome lays out once per frame; there the rule is no long task. "tooltips" is the number of pre-rendered tooltip bodies on the page ("filled" = one tooltip filled per point).

| chart | tooltips | entrance task ms/s | entrance rAF | entrance layouts | sweep layouts | sweep style recalcs | sweep task ms/s | sweep rAF | update task ms/s | update rAF | long tasks | idle task ms/s | idle rAF | idle layouts | idle style recalcs | idle anims | off-screen task ms/s | off rAF | animations at entrance → off | pass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| ScatterChart | filled | 367.0 | 0 | 92 | 36 | 290 | 261.4 | 124 | 363.1 | 54 | 0 | 1.7 | 0 | 0 | 0 | 0 | 1.3 | 0 | 194 → 0 | pass |
| ScatterChart (10,000 points) | filled | 103.2 | 0 | 0 | 86 | 257 | 275.5 | 124 | 389.9 | 38 | 0 | 1.1 | 0 | 0 | 0 | 0 | 0.8 | 0 | 24 → 0 | pass |
| BubbleChart | 22 | 214.2 | 0 | 121 | 0 | 207 | 158.0 | 124 | 338.2 | 52 | 0 | 1.2 | 0 | 0 | 0 | 0 | 1.0 | 0 | 40 → 0 | pass |
| HeatmapChart | filled | 127.9 | 0 | 0 | 46 | 504 | 216.6 | 124 | 205.8 | 146 | 0 | 1.0 | 0 | 0 | 0 | 0 | 0.7 | 0 | 2 → 0 | pass |
| CalendarHeatmap (full year, 365 days) | filled | 165.7 | 0 | 0 | 98 | 523 | 252.8 | 124 | 276.8 | 110 | 0 | 1.1 | 0 | 0 | 0 | 0 | 0.7 | 0 | 2 → 0 | pass |
| BoxPlotChart | 14 | 136.9 | 0 | 121 | 0 | 161 | 132.0 | 124 | 312.8 | 86 | 0 | 1.7 | 0 | 0 | 0 | 0 | 2.8 | 0 | 28 → 0 | pass |
| HistogramChart | 48 | 412.3 | 0 | 168 | 0 | 191 | 157.3 | 124 | 462.2 | 68 | 0 | 4.0 | 0 | 0 | 0 | 0 | 0.6 | 0 | 54 → 0 | pass |
| FunnelChart | 10 | 120.9 | 0 | 76 | 0 | 155 | 135.2 | 124 | 291.0 | 100 | 0 | 1.3 | 0 | 0 | 0 | 0 | 0.9 | 0 | 40 → 0 | pass |
| WaterfallChart | 18 | 323.7 | 0 | 147 | 0 | 163 | 138.0 | 124 | 320.1 | 76 | 0 | 3.0 | 0 | 0 | 0 | 0 | 0.6 | 0 | 34 → 0 | pass |
| BulletChart | 10 | 113.9 | 0 | 93 | 0 | 149 | 133.6 | 124 | 313.7 | 74 | 0 | 2.2 | 0 | 0 | 0 | 0 | 0.5 | 0 | 24 → 0 | pass |

Generated 2026-12-15T15:57:33.585Z by scripts/perf-effects.mjs.

## Notes

- **Four rows use the looser sweep rule.** ScatterChart (94 points), ScatterChart (10,000), HeatmapChart (84 cells) and CalendarHeatmap (365 days) fill one tooltip per item, so they are held to one layout per rAF frame, like batch 1's 5,000-point line, not to the limit of 1. For ScatterChart's and HeatmapChart's Playgrounds this was a choice made during the check: with every tooltip pre-rendered, a data update re-rendered all of them at once (long tasks of 167 and 121 ms). Their `tooltipPrerenderLimit` is now 60; raising it brings back the layout-free hover at that price.
- **Repeats.** The rule is close to the limit for the busiest rows, so the set was run several times. After the last change: this table 10/10, and ten more runs of ScatterChart and BubbleChart, 20/20. Before it, 29 of 30 rows passed in the last three full runs; the miss was ScatterChart's entrance (one 52 ms task), which that change addresses.
- **Fixed during the check.**
  - ScatterChart, BubbleChart: an update gave every dot a new entrance delay, a ~100 ms style recalc on finished animations; the delays now change only for a new entrance. The glow starts after the dots have settled, not together with the trend lines.
  - 重播 (all charts): rewinding finished animations fired a start and an end event per mark in one frame (388 on ScatterChart), each heard by React; they now go through idle and fire none. Batches 1 and 2 were measured again with this change: all 17 rows pass.
  - 10,000 points: new data is prepared in a low-priority render; path data is written as bytes; while points move, half of the ten layers are redrawn per frame and the rest catch up (longest tween task about 31 → 20 ms); the quadtree is built over the first few pointer moves, with exact answers meanwhile.
  - HistogramChart: values are sorted once, the density curve uses a fine grid above 200 values, and more than 400 values are counted in a low-priority render.
  - CalendarHeatmap: 重播 no longer rebuilds the year's squares.
- **Not covered.** Nothing was checked by eye or by screenshot in this batch.
