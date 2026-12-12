/*
 * Shared pieces of the entrance effects. Every effect renders:
 *
 *   <as class="aui-fx aui-fx-enter …" data-state="idle|play|done">
 *     <span class="aui-fx-sr">the full text</span>      read once by screen readers
 *     <span class="aui-fx-split" aria-hidden>             what is seen
 *       <span class="aui-fx-g">                           a run that never wraps inside
 *         <span class="aui-fx-u" style="--i:0">字</span>  one animated unit
 *
 * Units are always present, only invisible before they play, so the box never changes
 * size. One-shot entrances animate the units with the Web Animations API (see
 * `staggerAnimate`); loops are CSS animations.
 */
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import type { TextEffectElement } from '../text/shared';
import { indexTokens, splitText, textOf, type IndexedToken, type SplitBy } from './split';

export type EntranceTrigger = 'mount' | 'inView' | 'manual';
export type EntranceState = 'idle' | 'play' | 'done';

/** Handle for `actionRef`. */
export interface EntranceActions {
  /** Play the entrance again from the start (or for the first time with `trigger="manual"`). */
  replay(): void;
}

export interface EntranceBaseProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  'color' | 'children'
> {
  /** The element to render. Default `span`. */
  as?: TextEffectElement;
  /** The text: a string, or inline children whose text is used. */
  children?: React.ReactNode;
  /** Text colour. Default the theme gold. */
  color?: string;
  /** `char` animates each grapheme, `word` each word. Default `char`. */
  split?: SplitBy;
}

export interface OneShotProps extends EntranceBaseProps {
  /**
   * When to play: `mount` at once, `inView` the first time it scrolls into view, `manual`
   * only through `playKey` or `actionRef.replay()` (invisible until then). Default `mount`.
   */
  trigger?: EntranceTrigger;
  /** Change this value to play again. */
  playKey?: React.Key;
  /** Receives `{ replay }`. */
  actionRef?: React.Ref<EntranceActions>;
  /** Called when the entrance has finished (at once under reduced motion). */
  onComplete?: () => void;
  /** Delay before the first unit, ms. Default 0. */
  delay?: number;
}

export const clampNum = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const ms = (n: number) => `${Math.max(0, n)}ms`;

/** Easing names the props accept, plus any CSS timing function. */
export const easings = {
  smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
  out: 'cubic-bezier(0.16, 1, 0.3, 1)',
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
  back: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  linear: 'linear',
} as const;
export type EasingName = keyof typeof easings;
export const easing = (e: string) => (e in easings ? easings[e as EasingName] : e);

/** Custom properties for an inline style; undefined values are left out. */
export function vars(
  v: Record<string, string | number | undefined>,
  style?: React.CSSProperties,
): React.CSSProperties {
  const out: Record<string, string | number> = {};
  for (const [k, val] of Object.entries(v)) if (val !== undefined) out[k] = val;
  return { ...out, ...style } as React.CSSProperties;
}

/** The text of `children`, split and indexed (memoised). */
export function useSplit(children: React.ReactNode, by: SplitBy = 'char') {
  const text = textOf(children);
  return React.useMemo(() => {
    const tokens = indexTokens(splitText(text, by));
    let count = 0;
    for (const t of tokens) if (t.type === 'group') count += t.units.length;
    return { text, tokens, count };
  }, [text, by]);
}

const REDUCED = '(prefers-reduced-motion: reduce)';
const readReduced = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia(REDUCED).matches;

/** Subscribes to `prefers-reduced-motion: reduce`. */
export function useReducedMotion() {
  return React.useSyncExternalStore(
    (cb) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
      const mql = window.matchMedia(REDUCED);
      mql.addEventListener?.('change', cb);
      return () => mql.removeEventListener?.('change', cb);
    },
    readReduced,
    () => false,
  );
}

export interface StaggerTiming {
  /** ms before the first unit. */
  delay: number;
  /** ms between one unit's start and the next. */
  stagger: number;
  /** ms each unit takes. */
  duration: number;
  /** Default easing for each unit's segments. */
  easing: string;
}

/**
 * Animates units one after another through the Web Animations API. The stagger is not an
 * animation `delay`: every unit runs one animation of the same total length from the same
 * moment, holding its first keyframe until its turn. Delayed animations make Chrome tick
 * style on the main thread every frame; these stay on the compositor for transform and
 * opacity. `frames(i)` gives a unit's keyframes on its own 0–1 timeline. Returns
 * undefined where the API is missing.
 */
export function staggerAnimate(
  units: readonly Element[],
  frames: (i: number) => Keyframe[],
  t: StaggerTiming,
  pseudoElement?: string,
): Animation[] | undefined {
  if (units.length === 0) return [];
  if (typeof units[0]!.animate !== 'function') return undefined;
  const stagger = Math.max(0, t.stagger);
  const duration = Math.max(1, t.duration);
  const delay = Math.max(0, t.delay);
  const total = delay + stagger * (units.length - 1) + duration;
  const at = (x: number) => Math.min(1, Math.max(0, x / total));
  return units.map((el, i) => {
    const kf = frames(i);
    const begin = delay + i * stagger;
    const props = (k: Keyframe) => {
      const { offset: _o, easing: _e, composite: _c, ...rest } = k;
      return rest;
    };
    const out: Keyframe[] = [{ ...props(kf[0]!), offset: 0, easing: 'linear' }];
    kf.forEach((k, j) => {
      const local = k.offset ?? (kf.length > 1 ? j / (kf.length - 1) : 1);
      out.push({ ...k, offset: at(begin + local * duration), easing: k.easing ?? t.easing });
    });
    out.push({ ...props(kf[kf.length - 1]!), offset: 1 });
    return el.animate(out, { duration: total, fill: 'both', pseudoElement });
  });
}

/**
 * Play state of a one-shot entrance: the trigger, replays and completion.
 *
 * When it plays, `build` creates the animations (before paint, so the final text never
 * flashes) and the entrance completes when they finish; they are then cancelled, and the
 * base styles, equal to the last keyframe, take over. A replay cancels and builds again.
 * With `track` off the effect drives itself and calls `complete()`.
 */
export function useEntrance({
  rootRef,
  trigger = 'mount',
  playKey,
  actionRef,
  onComplete,
  reduced,
  build,
  track = true,
  fallbackMs = 1000,
}: {
  rootRef: React.RefObject<HTMLElement | null>;
  trigger?: EntranceTrigger;
  playKey?: React.Key;
  actionRef?: React.Ref<EntranceActions>;
  onComplete?: () => void;
  reduced: boolean;
  /** Creates the entrance's animations; undefined when the Web Animations API is missing. */
  build?: () => Animation[] | undefined;
  track?: boolean;
  fallbackMs?: number;
}) {
  const [state, setState] = React.useState<EntranceState>(trigger === 'mount' ? 'play' : 'idle');
  const [run, setRun] = React.useState(0);
  const [seenKey, setSeenKey] = React.useState(playKey);
  const latest = React.useRef({ onComplete, build, fallbackMs });
  React.useLayoutEffect(() => {
    latest.current = { onComplete, build, fallbackMs };
  });

  const replay = React.useCallback(() => {
    setState('play');
    setRun((r) => r + 1);
  }, []);
  React.useImperativeHandle(actionRef, () => ({ replay }), [replay]);

  // a new playKey replays (state adjusted during render, React's pattern for prop changes)
  if (playKey !== seenKey) {
    setSeenKey(playKey);
    setState('play');
    setRun((r) => r + 1);
  }

  const complete = React.useCallback(() => {
    setState('done');
    latest.current.onComplete?.();
  }, []);

  // inView: play once, the first time any of it is visible
  React.useEffect(() => {
    const el = rootRef.current;
    if (trigger !== 'inView' || state !== 'idle' || !el) return;
    if (typeof IntersectionObserver === 'undefined') {
      queueMicrotask(replay);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        replay();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [trigger, state, rootRef, replay]);

  // play: build before paint, complete when every animation has finished
  React.useLayoutEffect(() => {
    if (state !== 'play' || !track) return;
    let live = true;
    const finish = () => {
      if (live) complete();
    };
    if (reduced) {
      queueMicrotask(finish);
      return () => {
        live = false;
      };
    }
    const anims = latest.current.build?.();
    if (!anims) {
      const t = setTimeout(finish, latest.current.fallbackMs);
      return () => {
        live = false;
        clearTimeout(t);
      };
    }
    Promise.all(anims.map((a) => a.finished)).then(finish, () => {
      /* cancelled by a newer run */
    });
    return () => {
      live = false;
      for (const a of anims) a.cancel();
    };
  }, [state, run, track, reduced, complete]);

  return { state, run, replay, complete };
}

/** Props of the looping effects. */
export interface LoopProps extends EntranceBaseProps {
  /** Change this value to restart the loop from its first phase. */
  playKey?: React.Key;
}

const rewind = (a: Animation) => {
  a.currentTime = 0;
};

/**
 * Runs a looping effect's Web Animations: `build` creates them (again whenever `config`
 * changes), `running` plays or pauses them, a new `playKey` rewinds them. Web Animations
 * rather than CSS: React listens for `animationiteration` at its root, so CSS loops with
 * a different phase per character would wake the main thread at every iteration of
 * every character; Web Animations fire no such events and stay on the compositor.
 */
export function useLoop({
  enabled,
  running,
  playKey,
  config,
  build,
}: {
  enabled: boolean;
  running: boolean;
  playKey?: React.Key;
  /** Everything the animations depend on, as one comparable string. */
  config: string;
  build: () => Animation[] | undefined;
}) {
  const anims = React.useRef<Animation[]>([]);
  const latest = React.useRef({ build, running });
  React.useLayoutEffect(() => {
    latest.current = { build, running };
  });

  React.useLayoutEffect(() => {
    if (!enabled) return;
    const list = latest.current.build() ?? [];
    if (!latest.current.running) for (const a of list) a.pause();
    anims.current = list;
    return () => {
      for (const a of list) a.cancel();
      anims.current = [];
    };
  }, [enabled, config]);

  React.useEffect(() => {
    for (const a of anims.current) {
      if (running) a.play();
      else a.pause();
    }
  }, [running]);

  const seen = React.useRef(playKey);
  React.useEffect(() => {
    if (seen.current === playKey) return;
    seen.current = playKey;
    anims.current.forEach(rewind);
  }, [playKey]);
}

/** The unit elements under a root, in reading order. */
export function unitsOf(root: Element | null, selector = '.aui-fx-u'): HTMLElement[] {
  return root ? Array.from(root.querySelectorAll<HTMLElement>(selector)) : [];
}

/** Forwarded ref plus a local one. */
export function useRootRef(forwarded: React.Ref<HTMLElement>) {
  const local = React.useRef<HTMLElement | null>(null);
  const ref = useComposedRefs<HTMLElement | null>(local, forwarded);
  return [local, ref] as const;
}

/** The root element plus the screen-reader copy. */
export const EnterRoot = React.forwardRef<
  HTMLElement,
  Omit<React.HTMLAttributes<HTMLElement>, 'children'> & {
    as?: TextEffectElement;
    fx: string;
    text: string;
    children?: React.ReactNode;
  }
>(({ as, fx, text, className, children, ...props }, ref) => {
  const Comp = (as ?? 'span') as React.ElementType;
  return (
    <Comp ref={ref} className={cn('aui-fx aui-fx-enter', fx, className)} {...props}>
      <span className="aui-fx-sr">{text}</span>
      {children}
    </Comp>
  );
});
EnterRoot.displayName = 'EnterRoot';

/** Units of split text: groups that never wrap inside, each unit with its `--i`. */
export function Units({
  tokens,
  overlays,
  unitRef,
}: {
  tokens: readonly IndexedToken[];
  /** Class names of decorative copies to stack inside each unit (glints, strokes). */
  overlays?: readonly string[];
  /** Called with each unit element, for effects that measure them. */
  unitRef?: (i: number, el: HTMLSpanElement | null) => void;
}) {
  return tokens.map((t, k) => {
    if (t.type === 'space') return <React.Fragment key={k}>{t.text}</React.Fragment>;
    if (t.type === 'break') return <br key={k} />;
    return (
      <span key={k} className="aui-fx-g">
        {t.units.map((u) => (
          <span
            key={u.i}
            ref={unitRef ? (el) => unitRef(u.i, el) : undefined}
            className="aui-fx-u"
            style={{ '--i': u.i } as React.CSSProperties}
          >
            {u.text}
            {overlays?.map((c) => (
              <span key={c} className={cn('aui-fx-ov', c)}>
                {u.text}
              </span>
            ))}
          </span>
        ))}
      </span>
    );
  });
}
