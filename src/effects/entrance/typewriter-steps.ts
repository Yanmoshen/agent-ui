/*
 * The Typewriter's schedule as a pure generator, so it can be tested without a DOM.
 * Each step means: wait `wait` ms, then show the first `n` units of string `s`.
 */
export type TypePhase = 'type' | 'pause' | 'delete' | 'done';

export interface TypeStep {
  /** Index of the string shown. */
  s: number;
  /** Units of it shown after this step. */
  n: number;
  /** Milliseconds to wait before applying the step. */
  wait: number;
  /** What the step does; `pause` and `done` change nothing on screen. */
  phase: TypePhase;
}

export interface TypeTiming {
  /** ms per unit typed. */
  speed: number;
  /** 0–1: each wait varies by up to ± this fraction. */
  jitter: number;
  /** ms before the first unit. */
  startDelay: number;
  /** ms a finished string stays before it is deleted. */
  pause: number;
  /** ms per unit deleted. */
  deleteSpeed: number;
  /** After the last string, start again from the first. */
  loop: boolean;
  /** Random source in [0, 1); default Math.random. */
  random?: () => number;
}

/**
 * Types string 0, then (with more strings, or with `loop`) pauses, deletes it and types
 * the next. Ends with a `done` step after the last string unless `loop` is on.
 */
export function* typewriterSteps(lengths: readonly number[], t: TypeTiming): Generator<TypeStep> {
  const rnd = t.random ?? Math.random;
  const jitter = Math.min(1, Math.max(0, t.jitter));
  const vary = (base: number) => Math.max(0, Math.round(base * (1 + jitter * (rnd() * 2 - 1))));
  if (lengths.length === 0 || lengths.every((l) => l === 0)) return;
  let s = 0;
  let lead = Math.max(0, t.startDelay);
  for (;;) {
    const len = lengths[s]!;
    for (let n = 1; n <= len; n++) {
      yield { s, n, wait: lead + vary(t.speed), phase: 'type' };
      lead = 0;
    }
    const last = s === lengths.length - 1;
    if (last && !t.loop) {
      yield { s, n: len, wait: lead, phase: 'done' };
      return;
    }
    yield { s, n: len, wait: lead + Math.max(0, t.pause), phase: 'pause' };
    lead = 0;
    for (let n = len - 1; n >= 0; n--) yield { s, n, wait: vary(t.deleteSpeed), phase: 'delete' };
    s = (s + 1) % lengths.length;
  }
}
