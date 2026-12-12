# Phase 4 · batch 1 — text effects

Chrome headless, CPU throttled 4×, Playground stories from storybook-static. On screen: 3 s (pointer over the effect for the middle third). Off screen: 2 s after scrolling the effect out of view. Pass: no long tasks, layouts ≤ 1 while on screen, off-screen task time ≤ 5 ms/s and no effect animation still running off screen. "animations on → off" counts running animations inside the effects (each Playground shows the effect twice: light and dark stage); 0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, so the off-screen limit sits just above that floor.

| effect | layout count | style recalcs | script ms/s | task ms/s | long tasks | off-screen task ms/s | animations on → off | pass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| DebossText | 0 | 0 | 5.5 | 10.5 | 0 | 0.9 | 0 → 0 | pass |
| EmbossText | 0 | 0 | 5.0 | 8.9 | 0 | 1.3 | 0 → 0 | pass |
| ExtrudeText | 0 | 12 | 8.0 | 30.8 | 0 | 1.1 | 0 → 0 | pass |
| FoilText | 0 | 7 | 2.7 | 17.6 | 0 | 1.7 | 4 → 0 | pass |
| GlowText | 0 | 12 | 3.8 | 24.0 | 0 | 1.6 | 2 → 0 | pass |
| LongShadowText | 0 | 0 | 6.8 | 13.3 | 0 | 2.7 | 0 → 0 | pass |
| OutlineText | 0 | 8 | 6.5 | 23.3 | 0 | 1.8 | 0 → 0 | pass |
| ShineText | 0 | 7 | 5.0 | 18.2 | 0 | 1.2 | 4 → 0 | pass |

Generated 2026-12-12T10:43:53.590Z by scripts/perf-effects.mjs.
