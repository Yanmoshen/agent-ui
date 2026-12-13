# Phase 4 · batch 3 — text transforms

Chrome headless, CPU throttled 4×, Playground stories from storybook-static. On screen: 3 s; stories with a 重播 button are replayed at its start (the "on screen" column says "replay"), the others get the pointer over the effect for the middle third. Off screen: 2 s after scrolling the effect out of view. Pass: no long tasks, layouts ≤ 1 while on screen, off-screen task time ≤ 5 ms/s, no rAF callback off screen (≤ 0) and no effect animation still running off screen. "frames" counts rAF callbacks while on screen and "task ms/frame" is the task time per such frame. "animations on → off" counts running animations inside the effects (each Playground shows the effect twice: light and dark stage); 0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, so the off-screen limit sits just above that floor. Storybook's highlight overlay is switched off in the measured page (it restyles the whole page after every DOM mutation, which is preview tooling and not part of an effect).

| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | frames | task ms/frame | long tasks | off-screen task ms/s | rAF off | animations on → off | pass |
| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| FlapDisplay | replay | 0 | 0 | 173.1 | 507.3 | 294 | 5.3 | 0 | 3.0 | 0 | 0 → 0 | pass |
| MorphWord | replay | 0 | 6 | 30.8 | 66.9 | 0 | 0.0 | 1 | 2.3 | 0 | 0 → 0 | FAIL |
| NumberRoll | replay | 0 | 41 | 28.0 | 155.5 | 4 | 120.7 | 1 | 1.9 | 0 | 36 → 0 | FAIL |
| RotatingWords | replay | 0 | 13 | 19.9 | 43.8 | 0 | 0.0 | 1 | 1.8 | 0 | 0 → 0 | FAIL |
| ScrambleText | replay | 0 | 174 | 42.4 | 539.3 | 262 | 6.3 | 0 | 2.5 | 0 | 12 → 0 | pass |
| SliceGlitch | replay | 0 | 25 | 25.1 | 77.4 | 5 | 47.9 | 0 | 1.8 | 0 | 20 → 0 | pass |

Generated 2026-12-13T08:28:15.578Z by scripts/perf-effects.mjs.

## Notes

- All six are replayed with the 重播 button at the start of the window (loops are rewound in
  place). Layouts: 0 for all six while on screen; off screen every loop stops (rAF 0, no
  animation left running).
- Noise floor today: the replay click alone (Storybook re-render of both stages) runs about
  45–65 ms at 4× on this machine. Re-measured the same day with this script, batch 2's
  StaggerFade (64 ms) and TrackingExpand (57 ms) failed on that click and Typewriter on
  off-screen time (5.4 ms/s); all three passed when batch 2 was committed. In the last five
  full runs of this batch the failures left were replay clicks of 52–71 ms, single frames
  of 51–59 ms, off-screen readings of 5.5–5.9 ms/s, and once four 54–66 ms frames in
  ScrambleText's frame loop; every effect passed on other runs (ScrambleText alone: 2 of 3,
  the failure a 52 ms click). This table is the last full run, on the final build: its three
  failures are each the replay click itself (54, 61 and 56 ms; traced: event dispatch plus
  React re-rendering the two Playground stages, 51–62 ms with nothing of the effect in it
  but its memoised re-render); the previous full run on the same code had them passing.
- Chrome restyles every running animation on each main-thread frame, and any animation that
  starts, finishes or (for CSS animations) repeats wakes the main thread. A board with
  hundreds of animated parts therefore costs 50–150 ms per frame however it is scheduled
  (measured: CSS keyframes with `var()`, staggered WAAPI, WAAPI on one shared clock).
  FlapDisplay now draws only the turning flaps on a canvas laid over a static DOM board
  (one frame loop, no layout, no style work, ~5 ms per frame); the board below already shows
  the new value and the canvas clears cell by cell as each one lands.
- The transform none→value step lays out in Chrome, so every moving part rests on an identity
  transform. SliceGlitch's face rests in its own stacking context (`isolation: isolate`):
  its opacity swap laid out once per burst (5 layouts) before that.
- Layers made ahead of time where a burst or a roll would otherwise repaint gradient text when
  it starts: SliceGlitch slices/edges and NumberRoll strips carry `will-change`.
- NumberRoll plans and builds its reels on the next two frames (half each), not in the click;
  one trailing copy instead of two; number formats are cached (making one is slow).
- ScrambleText's noise strips hold at most 12 glyphs per cell (paint cost).
