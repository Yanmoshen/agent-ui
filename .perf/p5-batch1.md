# Phase 5 · batch 1 — chart foundation and basic charts

Chrome headless, CPU throttled 4×, Playground stories from storybook-static (each shows the chart on a light and a dark stage), plus LineChart's 5,000-point LargeData story. Four windows in turn: "entrance" (3 s, 重播 clicked at its start), "sweep" (3 s, the pointer crosses every chart's hit area on the page), "update" (2 s, 随机更新数据 clicked at its start) and "idle" (1.5 s, starting 1.5 s after the update ended), then "off screen" (2 s after scrolling the charts out of view). Pass: no long task in any window; sweep layouts ≤ 1 (pre-rendered tooltips) or ≤ one per rAF frame for the 5,000-point line (one tooltip filled per point); idle and off screen: no rAF callback and task time ≤ 5 ms/s (a static page idles at 1–4 ms/s here); no chart animation still running off screen. Entrances and updates change SVG geometry, which Chrome lays out once per frame; there the rule is no long task. "tooltips" is the number of pre-rendered tooltip bodies on the page ("filled" = one tooltip filled per point).

| chart | tooltips | entrance task ms/s | entrance rAF | entrance layouts | sweep layouts | sweep style recalcs | sweep task ms/s | sweep rAF | update task ms/s | update rAF | long tasks | idle task ms/s | idle rAF | off-screen task ms/s | off rAF | animations at entrance → off | pass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| AreaChart | 24 | 23.0 | 0 | 0 | 0 | 165 | 138.2 | 124 | 310.9 | 92 | 0 | 1.2 | 0 | 0.8 | 0 | 8 → 0 | pass |
| BarChart | 12 | 80.8 | 0 | 77 | 0 | 156 | 137.8 | 124 | 310.4 | 88 | 0 | 1.5 | 0 | 0.9 | 0 | 12 → 0 | pass |
| ComboChart | 24 | 197.8 | 0 | 146 | 0 | 167 | 150.6 | 124 | 319.2 | 64 | 0 | 1.4 | 0 | 0.7 | 0 | 28 → 0 | pass |
| HorizontalBarChart | 14 | 147.4 | 0 | 77 | 0 | 153 | 142.3 | 124 | 313.9 | 102 | 0 | 1.5 | 0 | 1.1 | 0 | 14 → 0 | pass |
| LineChart | 24 | 49.9 | 0 | 0 | 0 | 167 | 178.3 | 124 | 326.7 | 94 | 0 | 1.0 | 0 | 1.2 | 0 | 14 → 0 | pass |
| LineChart (5,000 points) | filled | 27.6 | 0 | 0 | 122 | 159 | 309.2 | 124 | 346.9 | 42 | 0 | 1.2 | 0 | 0.7 | 0 | 6 → 0 | pass |
| SparkBar | 28 | 122.9 | 0 | 95 | 0 | 78 | 137.9 | 124 | 261.2 | 110 | 0 | 2.7 | 0 | 1.0 | 0 | 28 → 0 | pass |
| Sparkline | 56 | 19.6 | 0 | 0 | 0 | 153 | 166.9 | 128 | 265.3 | 180 | 0 | 1.6 | 0 | 0.7 | 0 | 8 → 0 | pass |
| StackedAreaChart | 24 | 57.9 | 0 | 0 | 0 | 167 | 160.2 | 124 | 324.7 | 82 | 0 | 1.1 | 0 | 0.6 | 0 | 16 → 0 | pass |
| StackedBarChart | 12 | 83.1 | 0 | 75 | 0 | 159 | 148.7 | 124 | 310.0 | 124 | 0 | 1.2 | 0 | 1.0 | 0 | 12 → 0 | pass |

"rAF" columns count requestAnimationFrame callbacks: entrances run on CSS animations alone (0), the hover layer places the crosshair and tooltip once per frame while the pointer moves, and data updates tween in rAF and stop when done.

## Notes

- **Lines and areas enter with no layout.** The draw-in is a transform "curtain" (outer `translateX(-100%) → 0` with overflow hidden, inner `translateX(100%) → 0`), so the SVG geometry never changes during the entrance.
- **Bars enter with one SVG layout per frame.** They rise by CSS `scaleY` on SVG groups, which Chrome lays out each frame (74–146 layouts in 3 s). There are no long tasks, so this is accepted.
- **Hover changes no layout.** Crosshair, rings, bar dimming (veil) and tooltip sit on an HTML overlay moved by transforms only. Tooltip bodies (≤ 60 points) are pre-rendered and switched by `visibility`; opacity created and dropped paint layers and cost a layout each time. The overlay has `will-change`, so its fade adds no layout. Tooltip sizes are measured lazily, on first show.
- **5,000 points.** The nearest point is found with a d3 bisector, and there are no per-point listeners. Lines with more than 1.5 points per pixel keep the low and high in each 2 px bucket and drop the glow. The tooltip is filled per point (≤ 1 layout per rAF frame). 重播 rewinds the running CSS animations instead of remounting. The data tween skips when the new data equals the old.
- **Updates** tween old → new values in rAF for `updateMs` (default 500 ms), then stop. Idle and off-screen windows show no rAF.
- An earlier run of this check overlapped `pnpm test` and `pnpm build` on the same machine, and the 5,000-point chart showed long tasks in that run. This table is from a run on an otherwise idle machine.

Generated 2026-12-13T14:49:18.547Z by scripts/perf-effects.mjs.
