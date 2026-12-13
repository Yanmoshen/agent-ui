/*
 * The story effects' player: the approved sample's per-effect player, on one shared
 * requestAnimationFrame loop.
 *
 * A scene draws "the moment tm" (ms since play) from closed-form curves. Time advances
 * only while the scene is on screen and the tab is visible (dt capped at 50 ms, so a
 * paused scene resumes where it was). With reduced motion `play()` draws the final moment
 * once. The loop runs only while some scene is playing and visible, and stops completely
 * otherwise.
 */
import * as React from 'react';
import { useMotionGate } from '../use-motion-gate';

export interface Scene {
  /** Draw moment `tm` (ms). Return false when there is nothing left to animate. */
  render(tm: number): boolean;
  /** The moment the scene has finished (onComplete fires when time passes it). */
  end(): number;
}

const active = new Set<StoryPlayer>();
let raf = 0;
let listening = false;

const pageHidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';

/**
 * Scene script time per frame (ms) after which the scenes not yet drawn wait for the next
 * frame: a quarter of a 60 Hz frame, leaving the rest to style, layout, paint and the page.
 * A device that keeps up never reaches it (a PourText frame is ~1 ms); on one that cannot,
 * scenes take turns instead of stacking into long frames that block input. A waiting scene
 * keeps its own clock (its next step covers the time it waited), so nothing slows down.
 */
export const FRAME_BUDGET = 4;

function frame(now: number) {
  raf = 0;
  let any = false,
    drawn = 0;
  const start = performance.now(),
    done: StoryPlayer[] = [];
  for (const p of active) {
    if (!p.playing) {
      active.delete(p);
      continue;
    }
    if (!p.visible || pageHidden()) continue;
    any = true;
    if (drawn && performance.now() - start > FRAME_BUDGET) continue;
    const dt = Math.max(0, Math.min(50, now - p.last));
    p.last = now;
    p.t += dt;
    p.step();
    drawn++;
    done.push(p);
  }
  // the scenes drawn this frame go to the back: one that waited goes first next frame
  for (const p of done) {
    active.delete(p);
    if (p.playing) active.add(p);
  }
  if (any) raf = requestAnimationFrame(frame);
}

function kick() {
  if (raf || typeof requestAnimationFrame === 'undefined' || pageHidden()) return;
  const now = performance.now();
  let any = false;
  for (const p of active)
    if (p.playing && p.visible) {
      p.last = now;
      any = true;
    }
  if (any) raf = requestAnimationFrame(frame);
}

function listen() {
  if (listening || typeof document === 'undefined') return;
  listening = true;
  document.addEventListener('visibilitychange', kick);
}

/** True while the shared story loop has a frame scheduled (tests). */
export const storyLoopRunning = () => raf !== 0;

export class StoryPlayer {
  t = 0;
  last = 0;
  playing = false;
  visible = true;
  reduced = false;
  private told = false;

  constructor(
    public scene: Scene,
    public onComplete?: () => void,
  ) {}

  /** One step at the current time (the loop calls this). */
  step() {
    if (this.scene.render(this.t) === false) this.playing = false;
    if (!this.told && this.t >= this.scene.end()) {
      this.told = true;
      this.onComplete?.();
    }
  }
  /** Play from the start (the final moment at once under reduced motion). */
  play() {
    this.t = 0;
    this.told = false;
    if (this.reduced) {
      this.seek(this.scene.end());
      this.told = true;
      this.onComplete?.();
      return;
    }
    this.playing = true;
    this.scene.render(0);
    listen();
    active.add(this);
    this.last = performance.now();
    kick();
  }
  /** Draw moment `ms` and stop there. */
  seek(ms: number) {
    this.playing = false;
    this.t = ms;
    this.scene.render(ms);
  }
  /** Keep going (a scene that runs on, e.g. after a value change). */
  resume() {
    if (this.reduced) return;
    if (!this.playing) {
      this.playing = true;
      listen();
      active.add(this);
      this.last = performance.now();
    }
    kick();
  }
  /** Reduced motion and the completion callback (from the component, each render). */
  configure(reduced: boolean, onComplete?: () => void) {
    this.reduced = reduced;
    this.onComplete = onComplete;
  }
  setVisible(v: boolean) {
    if (this.visible === v) return;
    this.visible = v;
    if (v) {
      this.last = performance.now();
      kick();
    }
  }
  stop() {
    this.playing = false;
  }
}

/**
 * A StoryPlayer for `scene`, gated by on screen / tab visible / reduced motion (from
 * useMotionGate on `ref`). Returns the player and whether motion is reduced.
 */
export function useStoryPlayer(
  ref: React.RefObject<Element | null>,
  scene: Scene,
  onComplete?: () => void,
) {
  const gate = useMotionGate(ref);
  const [player] = React.useState(() => new StoryPlayer(scene));
  React.useLayoutEffect(() => {
    player.configure(gate.reduced, onComplete);
  });
  React.useEffect(() => {
    player.setVisible(gate.inView && gate.pageVisible);
  }, [player, gate.inView, gate.pageVisible]);
  React.useEffect(() => () => player.stop(), [player]);
  return { player, reduced: gate.reduced };
}
