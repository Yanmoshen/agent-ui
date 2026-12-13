/*
 * Plays Web Animations on one clock, a few at a time (the marker sweeps of Highlighter).
 *
 * A drawing is a list of tracks (an element, its keyframes, when it starts and how long it
 * takes). Creating every animation up front would leave dozens holding their first frame,
 * and Chrome restyles every live animation on each frame. Here a track's animation is made
 * only shortly before it starts (one timer, re-armed per batch) and pinned to the shared
 * start time, so a late timer never puts it out of step; when it finishes its last frame is
 * written to the element (`commitStyles`) and the animation is dropped.
 */

export interface Track {
  el: Element;
  keyframes: Keyframe[];
  /** ms from the start of the drawing. */
  start: number;
  /** ms. */
  duration: number;
  /** Default `linear` (the keyframes carry the shape of the motion). */
  easing?: string;
}

export interface Playback {
  /** Stops at once; finished tracks keep their last frame, the rest keep what they had. */
  cancel(): void;
}

/** Creates animations this long before they start. */
const LOOKAHEAD = 240;

function now() {
  const t = typeof document !== 'undefined' ? document.timeline?.currentTime : null;
  return typeof t === 'number' ? t : performance.now();
}

/** Writes an animation's final frame onto its element, then drops the animation. */
function settle(a: Animation) {
  try {
    a.commitStyles();
  } catch {
    /* element not rendered: its base styles already are the drawn state */
  }
  a.cancel();
}

/**
 * Plays `tracks`; `onDone` runs once every track has finished. Elements must already show
 * each track's first frame (the effect sets that before calling).
 */
export function playTracks(tracks: readonly Track[], onDone?: () => void): Playback {
  const list = [...tracks].sort((a, b) => a.start - b.start);
  const t0 = now();
  const live = new Set<Animation>();
  let next = 0,
    pending = list.length,
    timer: ReturnType<typeof setTimeout> | undefined,
    stopped = false;

  const finishOne = () => {
    pending--;
    if (pending === 0 && !stopped) onDone?.();
  };

  const pump = () => {
    timer = undefined;
    if (stopped) return;
    const t = now() - t0;
    while (next < list.length && list[next]!.start <= t + LOOKAHEAD) {
      const tr = list[next++]!;
      const a = tr.el.animate(tr.keyframes, {
        duration: Math.max(1, tr.duration),
        fill: 'both',
        easing: tr.easing ?? 'linear',
      });
      a.startTime = t0 + tr.start;
      live.add(a);
      a.finished.then(
        () => {
          live.delete(a);
          if (!stopped) settle(a);
          finishOne();
        },
        () => {
          live.delete(a);
        },
      );
    }
    if (next < list.length)
      timer = setTimeout(pump, Math.max(16, list[next]!.start - LOOKAHEAD - (now() - t0)));
  };

  if (list.length === 0) queueMicrotask(() => !stopped && onDone?.());
  else pump();

  return {
    cancel() {
      stopped = true;
      if (timer !== undefined) clearTimeout(timer);
      for (const a of live) a.cancel();
      live.clear();
    },
  };
}
