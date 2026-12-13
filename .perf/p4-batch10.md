# Phase 4 · batch 10 — story effects

Chrome headless, CPU throttled 4×, Playground stories from storybook-static. On screen: 3 s; stories with a 重播 button are replayed at its start (the "on screen" column says "replay"), the others get the pointer over the effect for the middle third. Off screen: 2 s after scrolling the effect out of view. Pass: no long tasks, layouts ≤ 1 while on screen, off-screen task time ≤ 5 ms/s, no rAF callback off screen (≤ 0) and no effect animation still running off screen. "frames" counts rAF callbacks while on screen and "task ms/frame" is the task time per such frame. "animations on → off" counts running animations inside the effects (each Playground shows the effect twice: light and dark stage); 0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, so the off-screen limit sits just above that floor. Storybook's highlight overlay is switched off in the measured page (it restyles the whole page after every DOM mutation, which is preview tooling and not part of an effect).

| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | frames | task ms/frame | long tasks | off-screen task ms/s | rAF off | animations on → off | pass |
| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| ChampagneProgress | pointer | 580 | 580 | 311.9 | 902.1 | 580 | 15.7 | 0 | 2.5 | 0 | 0 → 0 | pass |
| GoldStamp | replay | 146 | 147 | 87.4 | 344.3 | 156 | 8.9 | 0 | 0.9 | 0 | 0 → 0 | pass |
| InkText | replay | 573 | 588 | 75.9 | 419.8 | 599 | 9.2 | 0 | 1.0 | 0 | 0 → 0 | pass |
| PourText | replay | 415 | 415 | 443.7 | 951.0 | 413 | 21.0 | 8 | 3.8 | 0 | 0 → 0 | FAIL |
| WaxSeal | pointer | 424 | 584 | 158.0 | 577.0 | 584 | 10.0 | 0 | 2.1 | 0 | 0 → 0 | pass |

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
  4× with two instances: PourText 24 → 17–21 ms, ChampagneProgress 16 → 14–16 ms, WaxSeal
  13 → 10 ms, GoldStamp 11.5 → 9 ms, InkText 11 → 9 ms.
- **PourText does not pass the long-task rule.** Its foam phase (the head building,
  overflowing and popping, about 3–5 s in) draws ~150 gradient-filled foam circles,
  clipped to the glyphs, per instance. With the light and the dark instance both on
  screen, frames in that phase take 40–45 ms at 4×, and GC or raster jitter pushes a few
  to 50–70 ms. The count varies with machine load: 0–2 in most runs, 8 in this one.
  The sample measured under the same harness (one instance, the other sections hidden)
  averages 14.3 ms per frame and logs long tasks of 51 and 54 ms itself. PourText here
  averages 8.5–10.5 ms per frame per instance. Making it lighter still would mean drawing
  fewer foam bubbles or dropping the glyph clip, which changes the look. That is left
  for the owner to decide.

Sample baseline, same throttle and harness, one instance, other sections hidden:

| scene | layout count | frames | task ms/frame | long tasks |
| --- | ---: | ---: | ---: | --- |
| PourText | 626 | 626 | 14.3 | 51, 54 ms |
| InkText | 942 | 943 | 7.2 | — |
| ChampagneProgress | 913 | 915 | 10.8 | — |
| GoldStamp | 251 | 251 | 7.7 | — |
| WaxSeal | 907 | 907 | 7.3 | — |

Generated 2026-12-13T05:17:08.891Z by scripts/perf-effects.mjs.
