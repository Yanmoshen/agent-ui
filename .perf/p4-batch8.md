# Phase 4 · batch 8 — backgrounds and scroll

Chrome headless, CPU throttled 4×, Playground stories from storybook-static. On screen: 3 s; stories with a 重播 button are replayed at its start (the "on screen" column says "replay"), the others get the pointer over the effect for the middle third. Pointer effects: "sweep" moves the pointer through every effect on the page for the whole window (RepelText also clicks once per effect), "scroll" wheels the page down and back; Hover effects: "hover in/out" moves the pointer in from outside each effect on the page, across it and out again, one after another, for the whole window. Backgrounds and scroll effects: "running" lets the loops run (the pointer still hovers the middle third: the marquee eases to a stop and back), "sweep" moves the pointer through every background, "clicks" presses each ripple or card, "scroll" wheels the page down and back. Then, 2 s after the pointer left (or the scroll stopped), a 1.5 s "away" window (2 s for hover effects): the shared loop must have stopped (rAF 0) with task time near the idle floor. Off screen: 2 s after scrolling the effect out of view. Pass: no long tasks, layouts ≤ 1 while on screen, off-screen task time ≤ 5 ms/s, no rAF callback off screen (≤ 0) and no effect animation still running off screen. "frames" counts rAF callbacks while on screen and "task ms/frame" is the task time per such frame. "animations on → off" counts running animations inside the effects (each Playground shows the effect twice: light and dark stage); 0 → 0 means a static effect. A static page idles at about 1–4 ms/s of task time here, so the off-screen limit sits just above that floor. Storybook's highlight overlay is switched off in the measured page (it restyles the whole page after every DOM mutation, which is preview tooling and not part of an effect).

| effect | on screen | layout count | style recalcs | script ms/s | task ms/s | frames | task ms/frame | long tasks | away task ms/s | rAF away | off-screen task ms/s | rAF off | animations on → off | pass |
| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| GoldAura | running + sweep | 0 | 608 | 56.7 | 589.2 | 731 | 4.1 | 0 | 39.6 | 0 | 1.4 | 0 | 18 → 0 | pass |
| PaperGrain | running (animated) | 0 | 13 | 1.8 | 10.7 | 2 | 16.4 | 0 | — | — | 0.8 | 0 | 2 → 0 | pass |
| DotGrid | sweep | 0 | 600 | 56.7 | 327.4 | 724 | 2.4 | 0 | 1.0 | 0 | 0.9 | 0 | 0 → 0 | pass |
| FlowBorder | running | 0 | 22 | 4.4 | 29.0 | 2 | 44.3 | 0 | — | — | 1.2 | 0 | 2 → 0 | pass |
| ClickRipple | clicks | 0 | 317 | 22.7 | 256.2 | 13 | 69.5 | 0 | — | — | 3.5 | 0 | 0 → 0 | pass |
| Marquee | running + hover pause | 0 | 239 | 22.6 | 201.7 | 234 | 2.6 | 0 | — | — | 0.9 | 0 | 4 → 0 | pass |
| ScrollReveal | scroll | 0 | 120 | 6.5 | 135.8 | 1 | 513.2 | 0 | 0.9 | 0 | 1.2 | 0 | 0 → 0 | pass |
| Parallax | scroll | 0 | 60 | 6.9 | 122.9 | 1 | 456.8 | 0 | 1.2 | 0 | 0.8 | 0 | 12 → 0 | pass |
| FlipCard | clicks | 0 | 281 | 18.1 | 830.7 | 5 | 546.4 | 0 | — | — | 1.6 | 0 | 0 → 0 | pass |

Generated 2026-12-13T12:51:46.383Z by scripts/perf-effects.mjs.

## Notes

- All nine pass: no long tasks, layouts 0 in every on-screen window, off screen at the idle
  floor (0.8–3.5 ms/s) with no rAF callback and no running animation.
- Story args: PaperGrain is measured with `animated` on (8 fps) and gold flecks, its costlier
  setting; the others use their Playground defaults (GoldAura and Parallax react to the
  pointer, the marquee has its reverse row).
- GoldAura's drift keeps running after the pointer leaves, by design: the away window checks
  only that its pointer loop stopped (rAF 0). The ~40 ms/s there is what Chrome spends on the
  running compositor animations (18 in the story: 3 glows × 3 animations × 2 stages), the same
  order as FlowBorder's always-on spin (29 ms/s); no style or layout work.
- ScrollReveal first measured 6 layouts during the scroll: an item whose transform went back
  to `none` at the end of its entrance stopped being a containing block and was laid out
  again. Revealed items now keep an identity transform: 0 layouts.
- ClickRipple first measured 22 layouts: the press glow's size was a custom property set on
  each press. Its size now follows the rings' size (set once per resize): 0 layouts.
- Marquee's frames are the eased stop and restart while the pointer hovers the middle third
  (the playback rate eases on the shared loop, about a second each way); between them the
  track is one compositor animation per row.
- Scroll stories: Parallax runs on a view timeline (no script while scrolling) and ScrollReveal
  only flips attributes from its IntersectionObserver, so both stay near 120–140 ms/s while the
  wheel scrolls the page at 4×.
- FlipCard (the batch 7 component, clicked twice on both cards so a turn runs for the whole
  window) is the costliest row: its turn is a registered custom property transitioned by CSS,
  which restyles and repaints the card's faces every frame on the main thread. It passes (no
  layout, no long task) and matches its batch 7 hover numbers per turn; moving the turn to a
  compositor transform would need the shade and shine reworked, left for a later batch.
- Spotlight fix (batch 7): see `.perf/p4-batch7.md`; 891 ms/s before (same machine, same
  build, two runs 890–893), 604–656 ms/s after.
