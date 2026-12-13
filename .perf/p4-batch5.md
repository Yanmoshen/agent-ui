# Phase 4 · batch 5 — pointer effects

Chrome headless, CPU throttled 4×, Playground stories from storybook-static. On screen: 3 s; stories with a 重播 button are replayed at its start (the "on screen" column says "replay"), the others get the pointer over the effect for the middle third. Pointer effects: "sweep" moves the pointer through every effect on the page for the whole window (RepelText also clicks once per effect), "scroll" wheels the page down and back; then, 2 s after the pointer left (or the scroll stopped), a 1.5 s "away" window: the shared loop must have stopped (rAF 0) with task time near the idle floor. Off screen: 2 s after scrolling the effect out of view. Pass: no long tasks, layouts ≤ 1 while on screen, off-screen task time ≤ 5 ms/s, no rAF callback off screen (≤ 0) and no effect animation still running off screen. "frames" counts rAF callbacks while on screen and "task ms/frame" is the task time per such frame. "animations on → off" counts running animations inside the effects (each Playground shows the effect twice: light and dark stage); 0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, so the off-screen limit sits just above that floor. Storybook's highlight overlay is switched off in the measured page (it restyles the whole page after every DOM mutation, which is preview tooling and not part of an effect).

| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | frames | task ms/frame | long tasks | away task ms/s | rAF away | off-screen task ms/s | rAF off | animations on → off | pass |
| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| ImageText | sweep | 0 | 631 | 96.8 | 658.9 | 756 | 5.1 | 0 | 2.7 | 0 | 2.2 | 0 | 0 → 0 | pass |
| ProximityScale | sweep | 0 | 626 | 148.0 | 716.9 | 752 | 5.1 | 0 | 2.8 | 0 | 1.3 | 0 | 0 → 0 | pass |
| RepelText | sweep | 0 | 643 | 112.8 | 660.6 | 769 | 4.7 | 0 | 2.7 | 0 | 2.0 | 0 | 0 → 0 | pass |
| ScrollRevealText | scroll | 0 | 60 | 50.6 | 351.9 | 93 | 14.3 | 0 | 2.8 | 0 | 2.1 | 0 | 0 → 0 | pass |
| SpotlightText | sweep | 0 | 618 | 105.6 | 638.8 | 743 | 5.0 | 0 | 4.2 | 0 | 2.0 | 0 | 0 → 0 | pass |

Generated 2026-12-13T10:18:45.692Z by scripts/perf-effects.mjs.

## Notes

- Each pointer Playground gets a 3 s sweep through both stages (RepelText also a click per
  stage); ScrollRevealText a 3 s wheel scroll down and back. 2 s after the pointer leaves
  (or the scroll stops) the shared loop has stopped in every effect: rAF 0 and task time at
  the idle floor in the "away" window. Off screen likewise.
- ProximityScale first laid out 4–12 times per sweep: its highlight copies are absolutely
  positioned, and an opacity that reached exactly 1 flipped their stacking context, which
  Chrome lays out each time. Script-written opacities now stop at 0.99 (all effects): 0.
- ScrollRevealText, first pass (a scroll-driven animation per word for opacity and rise,
  plus one per word for the flare): 210 → 420 scroll-linked layers, 50–70 ms long tasks
  while scrolling. One animated, inherited `--fx-p` on the paragraph was worse (100–375 ms:
  every unit restyled each frame, with the theme's custom properties inherited). One
  animation per word on its own view-timeline slice had no long tasks in isolation but
  still 2.5–4× the main-thread time of a scroll listener that writes only the 3–5 words
  that change (measured on the same page, same scroll). So `driver="auto"` (default) uses
  the view timeline for short texts (≤ 60 units, e.g. pull quotes, headlines) and the
  script for long paragraphs; `driver` can force either. The Playground (105 words per
  paragraph) measures the script path; across 6 runs one showed a single 53 ms task.
- SpotlightText's optional idle drift (`idleDrift`) is a compositor loop like FoilText's
  band, about 20 ms/s of task time while the pointer is away, so it is off by default and
  the Playground measures without it.
- The page's very first pointer events compile React's delegated `pointerover` handling
  and Storybook's own mousemove listener (30–130 ms at 4×, the effect's handler about
  4 ms of it). The script now moves the pointer along the page's top edge once before the
  window, as any visitor would have.
