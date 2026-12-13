# Phase 4 · batch 4 — strokes and lines

Chrome headless, CPU throttled 4×, Playground stories from storybook-static. On screen: 3 s; stories with a 重播 button are replayed at its start (the "on screen" column says "replay"), the others get the pointer over the effect for the middle third. Off screen: 2 s after scrolling the effect out of view. Pass: no long tasks, layouts ≤ 1 while on screen, off-screen task time ≤ 5 ms/s, no rAF callback off screen (≤ 0) and no effect animation still running off screen. "frames" counts rAF callbacks while on screen and "task ms/frame" is the task time per such frame. "animations on → off" counts running animations inside the effects (each Playground shows the effect twice: light and dark stage); 0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, so the off-screen limit sits just above that floor. Storybook's highlight overlay is switched off in the measured page (it restyles the whole page after every DOM mutation, which is preview tooling and not part of an effect).

| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | frames | task ms/frame | long tasks | off-screen task ms/s | rAF off | animations on → off | pass |
| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| CircularText | replay | 0 | 0 | 153.7 | 479.5 | 732 | 2.0 | 0 | 2.1 | 0 | 0 → 0 | pass |
| GoldUnderline | replay | 0 | 2 | 87.0 | 201.2 | 292 | 2.1 | 0 | 1.7 | 0 | 0 → 0 | pass |
| HandAnnotate | replay | 0 | 2 | 76.1 | 162.5 | 218 | 2.3 | 0 | 1.7 | 0 | 0 → 0 | pass |
| HandwriteText | replay | 0 | 0 | 158.9 | 472.7 | 722 | 2.0 | 0 | 3.0 | 0 | 0 → 0 | pass |
| Highlighter | replay | 0 | 20 | 12.9 | 39.4 | 0 | 0.0 | 0 | 1.3 | 0 | 2 → 0 | pass |
| LineDraw | replay | 0 | 0 | 287.2 | 694.6 | 730 | 3.0 | 0 | 2.4 | 0 | 0 → 0 | pass |

Generated 2026-12-13T09:24:42.017Z by scripts/perf-effects.mjs.

## Notes

- Each Playground is replayed with its 重播 button at the start of the window. CircularText
  is the only loop; off screen every effect stops (rAF 0, no animation left running).
  HandwriteText's writing outlasts the window (about 8 s): its play holds while off screen
  and goes on when it comes back.
- First pass (SVG `stroke-dashoffset` / SVG `transform` Web Animations, as the brief
  suggested) failed: in Chrome a changing SVG dash or SVG transform lays the SVG out on
  every frame (100–280 layouts in 3 s, 190–880 ms/s of task time at 4×).
- Fix: the finished drawing is static SVG; the drawing-in is painted on a canvas laid over
  it (one frame loop, finished strokes cached on a backing canvas, only the strokes in
  progress and the pen tips painted per frame). CircularText turns a pre-rendered glyph
  sprite under a foil gradient fixed on screen. LineDraw hides your SVG while the canvas
  draws it and shows it, untouched, after.
- Any style change on the SVG (visibility, opacity, even on an inner group) costs one
  layout in Chrome, and so does setting `clip-path` from none; changing an existing
  `clip-path` value costs none. The SVGs therefore always carry a clip-path and are hidden
  and shown by changing its value, and Highlighter's sweeps carry a base clip so a sweep
  only changes its value (0 layouts per replay, from 2).
