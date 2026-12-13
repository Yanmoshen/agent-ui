# Phase 4 · batch 9 — gold-dust particles

Chrome headless, CPU throttled 4×, Playground stories from storybook-static. On screen: 3 s; stories with a 重播 button are replayed at its start (the "on screen" column says "replay"), the others get the pointer over the effect for the middle third. Off screen: 2 s after scrolling the effect out of view. Pass: no long tasks, layouts ≤ 1 while on screen, off-screen task time ≤ 5 ms/s, no rAF callback off screen (≤ 0) and no effect animation still running off screen. "frames" counts rAF callbacks while on screen and "task ms/frame" is the task time per such frame. "animations on → off" counts running animations inside the effects (each Playground shows the effect twice: light and dark stage); 0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, so the off-screen limit sits just above that floor.

| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | frames | task ms/frame | long tasks | off-screen task ms/s | rAF off | animations on → off | pass |
| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| Celebrate | replay | 1 | 7 | 380.7 | 624.6 | 377 | 10.0 | 0 | 0.9 | 0 | 2 → 0 | pass |
| CursorTrail | pointer | 0 | 0 | 197.8 | 398.4 | 524 | 3.6 | 0 | 1.4 | 0 | 0 → 0 | pass |
| DustText | replay | 0 | 0 | 660.1 | 753.0 | 143 | 16.5 | 0 | 2.2 | 0 | 0 → 0 | pass |
| GoldDust | hover | 0 | 0 | 346.4 | 645.7 | 251 | 8.0 | 0 | 1.6 | 0 | 0 → 0 | pass |
| HoverSplash | pointer | 0 | 229 | 176.1 | 568.7 | 266 | 7.3 | 0 | 3.2 | 0 | 0 → 0 | pass |

Generated 2026-12-13T04:13:35.260Z by scripts/perf-effects.mjs.
