# Data Display (Batch 6) performance

Chrome headless, CPU throttled 4×, Playground stories from storybook-static (each renders on a light and dark stage). Three windows per story: "active" (3 s interaction/ticking), "idle" (1.5 s after 1.5 s settle; Countdown is paused here to verify paused idle), and "off screen" (2 s after scrolling out of view; Countdown is resumed to active before scrolling off screen to verify off-screen pause). Pass rules: 0 long tasks in any window, idle & off-screen ≤ 5 ms/s with ≤ 0 rAF callbacks and 0 running animations off screen, VirtualList DOM rows per list ≤ 40 across 10,000 items, no page errors.

| component | active scenario | active task ms/s | active rAF | max DOM rows | long tasks | idle task ms/s | idle rAF | off-screen task ms/s | off rAF | anims off | pass |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| VirtualList | 10,000 rows scroll sweep | 422.1 | 2 | 17 | 0 | 3.2 | 0 | 1.7 | 0 | 0 | pass |
| Countdown | active ticking (1 s) | 19.2 | 0 | — | 0 | 3.3 | 0 | 2.9 | 0 | 0 | pass |
| Statistic | count-up entrance + update | 404.6 | 508 | — | 0 | 4.1 | 0 | 1.8 | 0 | 0 | pass |
| Accordion | expand/collapse sweep | 917.6 | 0 | — | 0 | 3.6 | 0 | 1.5 | 0 | 0 | pass |
| Collapsible | expand/collapse sweep | 488.2 | 0 | — | 0 | 2.0 | 0 | 1.3 | 0 | 0 | pass |

Generated 2026-12-18T11:20:09.543Z by scripts/perf-effects.mjs.
