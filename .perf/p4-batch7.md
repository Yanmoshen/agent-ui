# Phase 4 · batch 7 — pointer-following hover effects

Chrome headless, CPU throttled 4×, Playground stories from storybook-static. On screen: 3 s; stories with a 重播 button are replayed at its start (the "on screen" column says "replay"), the others get the pointer over the effect for the middle third. Pointer effects: "sweep" moves the pointer through every effect on the page for the whole window (RepelText also clicks once per effect), "scroll" wheels the page down and back; Hover effects: "hover in/out" moves the pointer in from outside each effect on the page, across it and out again, one after another, for the whole window. Then, 2 s after the pointer left (or the scroll stopped), a 1.5 s "away" window (2 s for hover effects): the shared loop must have stopped (rAF 0) with task time near the idle floor. Off screen: 2 s after scrolling the effect out of view. Pass: no long tasks, layouts ≤ 1 while on screen, off-screen task time ≤ 5 ms/s, no rAF callback off screen (≤ 0) and no effect animation still running off screen. "frames" counts rAF callbacks while on screen and "task ms/frame" is the task time per such frame. "animations on → off" counts running animations inside the effects (each Playground shows the effect twice: light and dark stage); 0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, so the off-screen limit sits just above that floor. Storybook's highlight overlay is switched off in the measured page (it restyles the whole page after every DOM mutation, which is preview tooling and not part of an effect).

| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | frames | task ms/frame | long tasks | away task ms/s | rAF away | off-screen task ms/s | rAF off | animations on → off | pass |
| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| CardStack | hover in/out | 0 | 263 | 20.9 | 221.9 | 64 | 14.0 | 0 | 1.1 | 0 | 1.1 | 0 | 12 → 0 | pass |
| FlipCard | hover in/out | 0 | 232 | 18.6 | 484.8 | 64 | 36.1 | 0 | 1.5 | 0 | 1.6 | 0 | 1 → 0 | pass |
| HoverReveal | hover in/out | 0 | 290 | 13.8 | 437.3 | 64 | 29.1 | 0 | 1.1 | 0 | 1.0 | 0 | 4 → 0 | pass |
| HoverRipple | hover in/out + click | 0 | 312 | 20.1 | 186.0 | 72 | 11.7 | 0 | 1.3 | 0 | 1.4 | 0 | 3 → 0 | pass |
| Magnetic | hover in/out | 0 | 484 | 80.1 | 879.4 | 558 | 7.3 | 0 | 0.8 | 0 | 1.4 | 0 | 0 → 0 | pass |
| Magnifier | hover in/out | 0 | 430 | 60.1 | 552.0 | 517 | 4.7 | 0 | 1.6 | 0 | 1.2 | 0 | 0 → 0 | pass |
| Spotlight | hover in/out | 0 | 489 | 74.4 | 655.8 | 553 | 5.0 | 0 | 1.5 | 0 | 1.3 | 0 | 0 → 0 | pass |
| Tilt3D | hover in/out | 0 | 467 | 58.4 | 750.3 | 555 | 5.6 | 0 | 1.4 | 0 | 1.0 | 0 | 0 → 0 | pass |

Generated 2026-12-13T12:13:23.237Z by scripts/perf-effects.mjs.

## Notes

- Layouts stay at 0 for all eight while the pointer sweeps in and out at 4×; no long tasks.
- Tilt3D, Magnetic, Spotlight and Magnifier write a few custom properties per frame from the
  shared pointer loop (frames ≈ 450–560 in 3 s for two instances each); 2 s after the pointer
  leaves the springs have settled and the loop has stopped (rAF away 0, idle-floor task time).
- FlipCard, HoverReveal and CardStack are event-driven: one data attribute per entry or exit,
  then CSS transitions (registered custom properties for the flip and the reveal); HoverRipple
  animates pooled rings with the Web Animations API. "frames" there is Storybook's own rAF.
- Spotlight (re-measured in batch 8, row above): it used to repaint radial gradients driven by
  custom properties on the group every frame (the whole group restyled, every card's light and
  rim and the page glow repainted): 891–928 ms/s at 4×. It now moves pre-rendered light layers
  by transform (a page glow, and per card a surface glow and a rim glow under a ring mask),
  updates only the cards the light reaches and writes nothing on the group: 604–656 ms/s over
  two runs, the same look. With the light turned off entirely (intensity 0, no floor, no rim)
  the same sweep costs about 450 ms/s (pointer events, hover styles, the loop), so the light's
  own share fell from about 450 to about 160–200 ms/s.
- No fixes were needed after the first run.
