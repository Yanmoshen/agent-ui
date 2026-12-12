# Phase 4 · batch 2 — entrance effects

Chrome headless, CPU throttled 4×, Playground stories from storybook-static. On screen: 3 s; stories with a 重播 button are replayed at its start (the "on screen" column says "replay"), the others get the pointer over the effect for the middle third. Off screen: 2 s after scrolling the effect out of view. Pass: no long tasks, layouts ≤ 1 while on screen, off-screen task time ≤ 5 ms/s and no effect animation still running off screen. "animations on → off" counts running animations inside the effects (each Playground shows the effect twice: light and dark stage); 0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, so the off-screen limit sits just above that floor.

| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | long tasks | off-screen task ms/s | animations on → off | pass |
| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| BounceIn | replay | 0 | 10 | 10.8 | 34.9 | 0 | 1.7 | 12 → 0 | pass |
| FlipIn | replay | 0 | 16 | 9.4 | 38.5 | 0 | 1.2 | 12 → 0 | pass |
| LineReveal | replay | 0 | 20 | 11.4 | 54.1 | 0 | 0.9 | 12 → 0 | pass |
| StaggerFade | replay | 0 | 10 | 12.8 | 47.8 | 0 | 1.2 | 36 → 0 | pass |
| TrackingExpand | replay | 0 | 11 | 10.1 | 33.4 | 0 | 0.7 | 8 → 0 | pass |
| Typewriter | replay | 0 | 32 | 11.4 | 60.4 | 0 | 2.7 | 2 → 0 | pass |
| WaveText | replay | 0 | 4 | 15.9 | 36.3 | 0 | 1.5 | 32 → 0 | pass |
| WeightBreathe | replay | 0 | 4 | 11.1 | 32.5 | 0 | 1.1 | 28 → 0 | pass |

Generated 2026-12-12T11:38:30.895Z by scripts/perf-effects.mjs.

## Notes

- Entrances (the "on screen" column says "replay"): the story's 重播 button is clicked at the start of the
  on-screen window, so the 3 s cover a full entrance on both stages. Loops get the same button,
  which rewinds them in place.
- Staggering with `animation-delay` (CSS or Web Animations) made Chrome tick style on the main
  thread every frame while units waited (≈150 recalcs per 2 s in a probe). The one-shots now use
  one Web Animation per unit, all of the same length and started together, each holding its first
  keyframe until its turn (`staggerAnimate`): composited, 8–20 recalcs per run.
- StaggerFade: an animated `filter: blur()` repaints every frame on the main thread (long task in
  the first run). The blur is now a still-blurred copy of the characters that fades out over the
  sharp ones.
- WeightBreathe: animating `-webkit-text-stroke-width` (via a registered custom property) laid the
  text out every frame (190 layouts in 3 s). Now two copies of each character with a fixed half and
  full stroke cross-fade by opacity: 0 layouts.
- WaveText: CSS loops with a different phase per character woke the main thread at every
  `animationiteration` (React listens for it at its root), ≈60 recalcs and 230+ ms/s. The loops are
  Web Animations now (no DOM animation events): 4 recalcs.
- Typewriter's style recalcs are its steps (one custom property per keystroke); no layout.
