# Phase 4 · batch 6 — hover effects

Chrome headless, CPU throttled 4×, Playground stories from storybook-static. On screen: 3 s; stories with a 重播 button are replayed at its start (the "on screen" column says "replay"), the others get the pointer over the effect for the middle third. Pointer effects: "sweep" moves the pointer through every effect on the page for the whole window (RepelText also clicks once per effect), "scroll" wheels the page down and back; Hover effects: "hover in/out" moves the pointer in from outside each effect on the page, across it and out again, one after another, for the whole window. Then, 2 s after the pointer left (or the scroll stopped), a 1.5 s "away" window (2 s for hover effects): the shared loop must have stopped (rAF 0) with task time near the idle floor. Off screen: 2 s after scrolling the effect out of view. Pass: no long tasks, layouts ≤ 1 while on screen, off-screen task time ≤ 5 ms/s, no rAF callback off screen (≤ 0) and no effect animation still running off screen. "frames" counts rAF callbacks while on screen and "task ms/frame" is the task time per such frame. "animations on → off" counts running animations inside the effects (each Playground shows the effect twice: light and dark stage); 0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, so the off-screen limit sits just above that floor. Storybook's highlight overlay is switched off in the measured page (it restyles the whole page after every DOM mutation, which is preview tooling and not part of an effect).

| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | frames | task ms/frame | long tasks | away task ms/s | rAF away | off-screen task ms/s | rAF off | animations on → off | pass |
| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| BorderFlow | hover in/out | 0 | 214 | 10.0 | 105.0 | 64 | 7.1 | 0 | 1.1 | 0 | 0.8 | 0 | 3 → 0 | pass |
| FillSweep | hover in/out | 0 | 244 | 11.9 | 274.7 | 64 | 18.7 | 0 | 1.3 | 0 | 1.2 | 0 | 1 → 0 | pass |
| GoldEdgeGlow | hover in/out | 0 | 359 | 9.6 | 207.9 | 64 | 14.1 | 0 | 1.2 | 0 | 1.3 | 0 | 2 → 0 | pass |
| HoverHighlight | hover in/out | 0 | 193 | 13.3 | 100.9 | 64 | 6.5 | 0 | 1.8 | 0 | 1.0 | 0 | 2 → 0 | pass |
| HoverLift | hover in/out | 0 | 109 | 10.7 | 102.8 | 64 | 6.7 | 0 | 1.0 | 0 | 1.0 | 0 | 2 → 0 | pass |
| IconNudge | hover in/out | 0 | 93 | 14.2 | 77.9 | 64 | 5.0 | 0 | 1.7 | 0 | 1.4 | 0 | 1 → 0 | pass |
| ImageZoom | hover in/out | 0 | 123 | 8.6 | 72.7 | 64 | 4.9 | 0 | 1.6 | 0 | 0.8 | 0 | 3 → 0 | pass |
| ShineSweep | hover in/out | 0 | 132 | 8.8 | 74.2 | 64 | 5.1 | 0 | 0.9 | 0 | 0.8 | 0 | 2 → 0 | pass |
| TextRoll | hover in/out | 0 | 126 | 15.0 | 119.0 | 64 | 7.5 | 0 | 1.0 | 0 | 1.0 | 0 | 8 → 0 | pass |
| UnderlineDraw | hover in/out | 0 | 395 | 13.2 | 290.1 | 72 | 17.6 | 0 | 1.3 | 0 | 1.2 | 0 | 1 → 0 | pass |

Generated 2026-12-13T10:59:26.900Z by scripts/perf-effects.mjs.

## Notes

- Each Playground shows the effect on a light and a dark stage; the script enters each
  one from outside, drifts across it (crossing HoverHighlight's items) and leaves, for 3 s,
  then waits 2 s and samples 2 s with the pointer away. Every effect is back at rest by
  then: no running animation or transition, no rAF callback, task time at the idle floor.
  None of them uses a frame loop; BorderFlow's streak is one compositor animation that is
  cancelled once it has coasted to a stop.
- IconNudge first laid out twice (once per stage): its one-shot transform animation
  started from `transform: none`. The icon now rests on an identity transform: 0.
- UnderlineDraw and FillSweep cost the most per frame (about 18 ms/frame at 4×, roughly
  4–5 ms unthrottled) because they animate registered custom properties (draw and sweep
  positions), which restyle and repaint the text or the fill layer on the main thread each
  frame; only while the transition runs, no long tasks. Everything else is transform and
  opacity on the compositor, plus GoldEdgeGlow's short background-position drift.
- The ten Examples stories and the Overview's Hover story were measured the same way (not
  in the table): all pass, layout 0, away at the idle floor.
