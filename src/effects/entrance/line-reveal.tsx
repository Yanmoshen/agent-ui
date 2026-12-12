import * as React from 'react';
import {
  EnterRoot,
  easing,
  staggerAnimate,
  unitsOf,
  useEntrance,
  useReducedMotion,
  useRootRef,
  useSplit,
  vars,
  type OneShotProps,
} from './shared';
import type { IndexedToken } from './split';
import type { EntranceDirection } from './stagger-fade';

export interface LineRevealProps extends Omit<OneShotProps, 'split'> {
  /** Time between one line and the next, ms. Default 140. */
  stagger?: number;
  /** Time each line takes, ms. Default 800. */
  duration?: number;
  /** A thin gold line leads each line in. Default true. */
  wipe?: boolean;
  /** Colour of the wipe line. Default the theme accent gold. */
  wipeColor?: string;
  /** The way each line moves out of its clip: `up` rises into place. Default `up`. */
  direction?: EntranceDirection;
  /** `smooth`, `out`, `inOut`, `back`, `linear` or any CSS timing function. Default `out`. */
  easing?: string;
  /**
   * The lines, if you want to set them. Otherwise they are the text's own line breaks,
   * measured once on mount and again when the width changes.
   */
  lines?: readonly string[];
}

// where a line starts, by the way it moves
const SLIDE: Record<EntranceDirection, [string, string]> = {
  up: ['0%', '105%'],
  down: ['0%', '-105%'],
  left: ['105%', '0%'],
  right: ['-105%', '0%'],
};

/** The measured lines: each `.aui-fx-g` group's line, by its top edge. */
function readLines(tokens: readonly IndexedToken[], groups: HTMLElement[]): string[] {
  const out: string[] = [];
  let lastTop: number | null = null;
  let cur = '';
  let g = 0;
  const push = () => {
    out.push(cur.trim());
    cur = '';
  };
  for (const t of tokens) {
    if (t.type === 'space') cur += t.text;
    else if (t.type === 'break') {
      push();
      lastTop = null;
    } else {
      const el = groups[g++];
      const top = el ? el.offsetTop : 0;
      if (lastTop !== null && Math.abs(top - lastTop) > 2) push();
      lastTop = top;
      cur += t.units.map((u) => u.text).join('');
    }
  }
  push();
  return out;
}

/**
 * 逐行揭开 — multi-line text revealed line by line: each line slides out from behind its
 * own clip, a thin gold wipe line leading it. The lines are the text's real line breaks:
 * a hidden copy of the text holds the box and is measured once on mount and on resize,
 * never per frame. One Web Animation per line (transform), plus the wipe on its
 * `::before` (transform and opacity), staggered by keyframe offsets.
 */
export const LineReveal = React.forwardRef<HTMLElement, LineRevealProps>(
  (
    {
      as = 'div',
      stagger = 140,
      duration = 800,
      wipe = true,
      wipeColor,
      direction = 'up',
      easing: ease = 'out',
      lines: explicit,
      delay = 0,
      color,
      trigger,
      playKey,
      actionRef,
      onComplete,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const { text, tokens } = useSplit(children, 'char');
    const measureRef = React.useRef<HTMLSpanElement>(null);
    const [measured, setMeasured] = React.useState<string[] | null>(null);
    const lines = explicit ?? measured;
    const reduced = useReducedMotion();
    const build = () => {
      const lineEls = unitsOf(rootRef.current);
      const [x, y] = SLIDE[direction] ?? SLIDE.up;
      const timing = { delay, stagger, duration, easing: easing(ease) };
      const move = staggerAnimate(
        lineEls,
        () => [
          { opacity: 1, transform: `translate(${x}, ${y})` },
          { opacity: 1, transform: 'translate(0%, 0%)' },
        ],
        timing,
      );
      if (!move || !wipe) return move;
      const flat = direction === 'left' || direction === 'right' ? 'scale(1, 0)' : 'scale(0, 1)';
      const line = staggerAnimate(
        lineEls,
        () => [
          { offset: 0, opacity: 1, transform: flat },
          { offset: 0.5, opacity: 1, transform: 'scale(1, 1)' },
          { offset: 1, opacity: 0, transform: 'scale(1, 1)' },
        ],
        timing,
        '::before',
      );
      return [...move, ...(line ?? [])];
    };
    const { state } = useEntrance({
      build,
      rootRef,
      trigger,
      playKey,
      actionRef,
      onComplete,
      reduced,
      track: lines !== null,
      fallbackMs: delay + stagger * (lines?.length ?? 1) + duration,
    });

    const measure = React.useCallback(() => {
      const box = measureRef.current;
      if (!box) return;
      const next = readLines(tokens, Array.from(box.querySelectorAll<HTMLElement>('.aui-fx-g')));
      setMeasured((prev) => (prev && prev.join('\n') === next.join('\n') ? prev : next));
    }, [tokens]);

    React.useLayoutEffect(() => {
      if (!explicit) measure();
    }, [explicit, measure]);

    React.useEffect(() => {
      const el = rootRef.current;
      if (explicit || !el) return;
      let width = el.offsetWidth;
      const ro =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(() => {
              if (el.offsetWidth === width) return;
              width = el.offsetWidth;
              measure();
            });
      ro?.observe(el);
      let live = true;
      document.fonts?.ready.then(() => live && measure());
      return () => {
        live = false;
        ro?.disconnect();
      };
    }, [rootRef, explicit, measure]);

    return (
      <EnterRoot
        ref={ref}
        as={as}
        fx="aui-fx-lines"
        text={explicit ? explicit.join('\n') : text}
        data-state={state}
        data-direction={direction}
        data-wipe={wipe ? '' : undefined}
        style={vars({ '--fx-color': color, '--fx-wipe': wipeColor }, style)}
        {...props}
      >
        <span className="aui-fx-split aui-fx-lines-stack" aria-hidden="true">
          {!explicit && (
            <span ref={measureRef} className="aui-fx-lines-measure">
              {tokens.map((t, k) =>
                t.type === 'space' ? (
                  <React.Fragment key={k}>{t.text}</React.Fragment>
                ) : t.type === 'break' ? (
                  <br key={k} />
                ) : (
                  <span key={k} className="aui-fx-g">
                    {t.units.map((u) => u.text).join('')}
                  </span>
                ),
              )}
            </span>
          )}
          <span className="aui-fx-lines-list">
            {lines?.map((line, i) => (
              <span key={`${i}:${line}`} className="aui-fx-line">
                <span className="aui-fx-line-clip">
                  <span className="aui-fx-u" style={{ '--i': i } as React.CSSProperties}>
                    {line || ' '}
                  </span>
                </span>
              </span>
            ))}
          </span>
        </span>
      </EnterRoot>
    );
  },
);
LineReveal.displayName = 'LineReveal';
