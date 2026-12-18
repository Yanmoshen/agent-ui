# Data Display (Batch 7) performance

Chrome headless, CPU throttled 4×, Playground stories from storybook-static (each renders on a light and dark stage). Three windows per story: "active" (3 s interaction/ticking), "idle" (1.5 s after 1.5 s settle; Countdown and Carousel autoplay are paused here to verify paused idle), and "off screen" (2 s after scrolling out of view; Countdown and Carousel are resumed before scrolling off screen to verify off-screen pause). Pass rules: 0 long tasks in any window, idle & off-screen ≤ 5 ms/s with ≤ 0 rAF callbacks and 0 running animations off screen, windowed DOM rows per list/table/tree ≤ 45, no page errors.

| component | active scenario | active task ms/s | active rAF | max DOM rows | long tasks | idle task ms/s | idle rAF | off-screen task ms/s | off rAF | anims off | pass |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| DataTable | 5,000 rows sort + filter + scroll | 279.8 | 4 | 12 | 0 | 1.5 | 0 | 1.3 | 0 | 0 | pass |
| Tree | 1,000 nodes expand/collapse + search | 209.7 | 3 | 14 | 0 | 2.5 | 0 | 1.2 | 0 | 0 | pass |
| Carousel | autoplay active + hover pause | 138.0 | 2 | — | 0 | 2.1 | 0 | 1.2 | 0 | 0 | pass |
| Kanban | card drag + move sweep | 245.3 | 13 | — | 0 | 2.2 | 0 | 1.2 | 0 | 0 | pass |
| Watermark | mount + anti-tamper guard | 8.0 | 0 | — | 0 | 1.9 | 0 | 1.3 | 0 | 0 | pass |

Generated 2026-12-18T12:32:02.435Z by scripts/perf-effects.mjs.
