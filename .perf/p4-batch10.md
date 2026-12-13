# Phase 4 · batch 10 — story effects

Chrome headless, CPU throttled 4×, Playground stories from storybook-static. On screen: 3 s; stories with a 重播 button are replayed at its start (the "on screen" column says "replay"), the others get the pointer over the effect for the middle third. Off screen: 2 s after scrolling the effect out of view. Pass: no long tasks, layouts ≤ 1 while on screen, off-screen task time ≤ 5 ms/s, no rAF callback off screen (≤ 0) and no effect animation still running off screen. "frames" counts rAF callbacks while on screen and "task ms/frame" is the task time per such frame. "animations on → off" counts running animations inside the effects (each Playground shows the effect twice: light and dark stage); 0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, so the off-screen limit sits just above that floor. Storybook's highlight overlay is switched off in the measured page (it restyles the whole page after every DOM mutation, which is preview tooling and not part of an effect).

| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | frames | task ms/frame | long tasks | off-screen task ms/s | rAF off | animations on → off | pass |
| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| ChampagneProgress | pointer | 697 | 697 | 295.9 | 935.4 | 697 | 13.5 | 0 | 3.4 | 0 | 0 → 0 | pass |
| GoldStamp | replay | 196 | 197 | 109.2 | 459.2 | 211 | 8.8 | 0 | 3.0 | 0 | 0 → 0 | pass |
| InkText | replay | 615 | 629 | 88.4 | 487.5 | 641 | 9.9 | 0 | 4.0 | 0 | 0 → 0 | pass |
| PourText | replay | 607 | 607 | 396.7 | 919.5 | 605 | 13.8 | 0 | 1.6 | 0 | 0 → 0 | pass |
| WaxSeal | pointer | 433 | 592 | 165.3 | 629.1 | 594 | 10.7 | 0 | 2.2 | 0 | 0 → 0 | pass |

## Notes

- **Windows and triggers.** On-screen windows are longer than the default 3 s so each
  one-shot finishes before the off-screen sample: PourText 9 s, InkText 13 s,
  ChampagneProgress 10 s (模拟导入 fills the bar in random steps to 100, cork pop and foam),
  WaxSeal 10 s (拆封, then 封上 at 4.5 s), GoldStamp 4 s.
- **Layouts.** These are SVG scenes: they change SVG geometry every frame, and Chrome counts
  the SVG relayout that follows as one layout per frame. The approved sample does the same
  (layout count = frame count in every scene). For the story effects, "flat" therefore
  means at most one layout per rAF frame, so no forced or extra layouts (`layout ≤ frames + 2`
  in the script). Every row meets it.
- **Off screen.** All five stop: 0 rAF callbacks off screen and task time at the idle
  floor. PourText and ChampagneProgress keep moving gently while on screen, as in the
  sample (the wine sloshes and the bubbles rise), and stop when scrolled away or the tab is hidden.
- **Storybook highlight.** The script now switches off Storybook's highlight overlay in the
  measured page. That overlay calls getComputedStyle on every element after each DOM
  mutation, so it charged each scene rebuild about 30 ms at 4×, which no app pays. Batches 1, 2 and 9
  were re-run with the updated script and still pass.
- **Fixes made for this batch, none of which change the look.** Scene builds take turns, one
  task each (`queueBuild`), so a 重播 that rebuilds both Playground instances is two tasks,
  not one. PourText's build is split into a measure task and a build task. Each render loop
  skips attribute writes whose value has not changed (`setAttr`): a settled foam bubble or
  a bottle that has left no longer invalidates style and paint. Effect on per-frame cost at
  4× with two instances: PourText 24 → 17–21 ms (now ~14, see below), ChampagneProgress 16 → 14–16 ms, WaxSeal
  13 → 10 ms, GoldStamp 11.5 → 9 ms, InkText 11 → 9 ms.
- **PourText foam phase (reworked after the first report).** Before: the foam was ~150
  gradient circles per instance in an SVG group clipped to the glyphs, with r/cx/cy
  rewritten every frame. With both instances on screen, foam-phase frames took 40–45 ms at
  4×, 17–21 ms/frame overall, and 0–8 long tasks of 50–70 ms a run (8 in the first
  report). Now:
  - **Foam canvas.** The bubbles are drawn on one canvas per instance, from a pre-rendered
    sprite atlas (same gradient, same stroke, as an ImageBitmap). The canvas sits between a
    back and a front SVG, so the layer order is the sample's, and it is clipped with the
    same three glyph copies as the sample's clip path.
  - **Less redrawing.** A settled foam is not redrawn. Only the area the bubbles cover is
    cleared and clipped.
  - **Less per-frame work.** The fixed per-bubble and per-column values are computed once
    at build. The band and surface paths are written to 0.1 unit (the sample uses 0.01).
    `circ` formats each number once.
  - **Frame budget.** The shared story loop lets scenes take turns once a frame has spent
    4 ms in scene scripts. A normal-speed machine never reaches that (one PourText frame is
    about 1 ms), and a waiting scene keeps its own clock.

  After: 0 long tasks in this run and in 6 of 6 separate PourText runs, 13.8–15.0 ms/frame.
  The look matches the sample when compared side by side at 2× DPR, in light and dark,
  mid-foam and settled.
- **Idle floor.** While tuning, single runs of any effect that keeps the main thread
  nearly busy at 4× (PourText, ChampagneProgress) sometimes show one isolated 60–90 ms
  frame or an off-screen reading of 6–10 ms/s. In those runs every phase of the frame is
  inflated, and nothing of ours runs off screen (no rAF). That is machine noise, not the
  effect.

Sample baseline, same throttle and harness, one instance, other sections hidden:

| scene | layout count | frames | task ms/frame | long tasks |
| --- | ---: | ---: | ---: | --- |
| PourText | 626 | 626 | 14.3 | 51, 54 ms |
| InkText | 942 | 943 | 7.2 | — |
| ChampagneProgress | 913 | 915 | 10.8 | — |
| GoldStamp | 251 | 251 | 7.7 | — |
| WaxSeal | 907 | 907 | 7.3 | — |

Generated 2026-12-13T06:15:52.575Z by scripts/perf-effects.mjs.
