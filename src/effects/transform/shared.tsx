/*
 * Shared pieces of the transform effects (phase 4, batch 3). Every effect renders:
 *
 *   <as class="aui-fx aui-fx-tf aui-fx-…">
 *     <span class="aui-fx-sr">the final text</span>   read once by screen readers
 *     <span aria-hidden>…</span>                      what is seen
 *
 * What is seen is laid out once, at its final size, and then only moved: transforms and
 * opacity through the Web Animations API, plus attributes that flip a cell between two
 * styled states. Glyphs that "change" (reels, flaps, scramble noise) are strips of every
 * glyph a cell can show, so a swap is a transform, never a text edit and never a layout.
 */
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import type { TextEffectElement } from '../text/shared';

/** Handle for `actionRef`. */
export interface TransformActions {
  /** Play the effect again from its start. */
  replay(): void;
}

export interface TransformBaseProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  'color' | 'children'
> {
  /** The element to render. Default `span`. */
  as?: TextEffectElement;
  /** Change this value to replay. */
  playKey?: React.Key;
  /** Receives `{ replay }`. */
  actionRef?: React.Ref<TransformActions>;
}

/** Forwarded ref plus a local one. */
export function useRootRef(forwarded: React.Ref<HTMLElement>) {
  const local = React.useRef<HTMLElement | null>(null);
  const ref = useComposedRefs<HTMLElement | null>(local, forwarded);
  return [local, ref] as const;
}

/**
 * A replay counter: goes up on `actionRef.current.replay()` and whenever `playKey`
 * changes (not on mount).
 */
export function useReplay(playKey: React.Key | undefined, actionRef?: React.Ref<TransformActions>) {
  const [run, setRun] = React.useState(0);
  const [seen, setSeen] = React.useState(playKey);
  if (playKey !== seen) {
    setSeen(playKey);
    setRun((r) => r + 1);
  }
  const replay = React.useCallback(() => setRun((r) => r + 1), []);
  React.useImperativeHandle(actionRef, () => ({ replay }), [replay]);
  return { run, replay };
}

/** The latest value of something, for callbacks that must not re-subscribe. */
export function useLatest<T>(value: T) {
  const ref = React.useRef(value);
  React.useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/**
 * Calls `measure` before the first paint, again when the root's width changes and when
 * web fonts have loaded: never per frame.
 */
export function useMeasure(
  rootRef: React.RefObject<HTMLElement | null>,
  measure: () => void,
  deps: React.DependencyList,
) {
  const latest = useLatest(measure);
  React.useLayoutEffect(() => {
    latest.current();
    // deps name what the measurement depends on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let width = el.offsetWidth;
    const ro =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(() => {
            if (el.offsetWidth === width) return;
            width = el.offsetWidth;
            latest.current();
          });
    ro?.observe(el);
    let live = true;
    document.fonts?.ready.then(() => live && latest.current());
    return () => {
      live = false;
      ro?.disconnect();
    };
  }, [rootRef, latest]);
}

/** Custom properties for an inline style; undefined values are left out. */
export function vars(
  v: Record<string, string | number | undefined>,
  style?: React.CSSProperties,
): React.CSSProperties {
  const out: Record<string, string | number> = {};
  for (const [k, val] of Object.entries(v)) if (val !== undefined) out[k] = val;
  return { ...out, ...style } as React.CSSProperties;
}

export const em = (n: number | undefined) => (n === undefined ? undefined : `${n}em`);
export const px = (n: number | undefined) => (n === undefined ? undefined : `${n}px`);
export const clampNum = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** The root element plus the screen-reader copy. */
export const TfRoot = React.forwardRef<
  HTMLElement,
  Omit<React.HTMLAttributes<HTMLElement>, 'children'> & {
    as?: TextEffectElement;
    fx: string;
    /** The text screen readers get (once). */
    text: string;
    children?: React.ReactNode;
  }
>(({ as, fx, text, className, children, ...props }, ref) => {
  const Comp = (as ?? 'span') as React.ElementType;
  return (
    <Comp ref={ref} className={cn('aui-fx aui-fx-tf', fx, className)} {...props}>
      <span className="aui-fx-sr">{text}</span>
      {children}
    </Comp>
  );
});
TfRoot.displayName = 'TfRoot';

/** Cancels every animation in a list and empties it. */
export function cancelAll(list: Animation[]) {
  for (const a of list) a.cancel();
  list.length = 0;
}

/** Resolves when every animation has finished; never rejects (cancelled ones count as done). */
export function allFinished(list: readonly Animation[]) {
  return Promise.all(list.map((a) => a.finished.catch(() => undefined))).then(() => undefined);
}

/**
 * A timer that fires `tick` every `ms` (plus `jitter`·ms at random) while `running`.
 * Stopping clears it; starting again waits a full interval.
 */
export function useGatedInterval(
  running: boolean,
  ms: number,
  tick: () => void,
  jitter = 0,
  restartKey?: unknown,
) {
  const latest = useLatest(tick);
  React.useEffect(() => {
    if (!running) return;
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      const wait = Math.max(16, ms * (1 + jitter * (Math.random() * 2 - 1)));
      t = setTimeout(() => {
        latest.current();
        next();
      }, wait);
    };
    next();
    return () => clearTimeout(t);
  }, [running, ms, jitter, latest, restartKey]);
}
