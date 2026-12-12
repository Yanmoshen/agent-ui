import * as React from 'react';
import {
  EnterRoot,
  Units,
  clampNum,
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

export interface TrackingExpandProps extends OneShotProps {
  /** How tightly the letters start together: 0 at their places, 1 all on one point. Default 0.7. */
  squeeze?: number;
  /** Time of the spread, ms. Default 1200. */
  duration?: number;
  /** Time between one unit's start and the next, ms (0: all at once). Default 0. */
  stagger?: number;
  /** `smooth`, `out`, `inOut`, `back`, `linear` or any CSS timing function. Default `out`. */
  easing?: string;
  /** Point the letters spread from: each line's centre, or its left edge. Default `center`. */
  from?: 'center' | 'left';
}

/**
 * For each unit, the horizontal offset (px) from its place to its squeezed start: the
 * way towards its line's centre (or left edge), times `squeeze`.
 */
export function squeezeOffsets(
  units: readonly HTMLElement[],
  from: 'center' | 'left',
  squeeze: number,
): number[] {
  const boxes = units.map((el) => ({
    left: el.offsetLeft,
    width: el.offsetWidth,
    top: el.offsetTop,
  }));
  const lines: { top: number; lo: number; hi: number }[] = [];
  const lineOf = (top: number) => {
    let l = lines.find((x) => Math.abs(x.top - top) < 2);
    if (!l) lines.push((l = { top, lo: Infinity, hi: -Infinity }));
    return l;
  };
  for (const b of boxes) {
    const l = lineOf(b.top);
    l.lo = Math.min(l.lo, b.left);
    l.hi = Math.max(l.hi, b.left + b.width);
  }
  return boxes.map((b) => {
    const l = lineOf(b.top);
    const anchor = from === 'left' ? l.lo : (l.lo + l.hi) / 2;
    const self = from === 'left' ? b.left : b.left + b.width / 2;
    return Math.round((anchor - self) * squeeze * 10) / 10 || 0;
  });
}

/**
 * 字距展开 — the letters start squeezed together and spread out to their places while
 * fading in. `letter-spacing` would lay the text out every frame, so the text is laid out
 * once at its final spacing and each character moves from the squeezed spot by
 * `transform` (Web Animations, staggered by keyframe offsets). The offsets come from one
 * read of the laid-out boxes each time it plays.
 */
export const TrackingExpand = React.forwardRef<HTMLElement, TrackingExpandProps>(
  (
    {
      squeeze = 0.7,
      duration = 1200,
      stagger = 0,
      easing: ease = 'out',
      from = 'center',
      delay = 0,
      split = 'char',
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
    const { text, tokens, count } = useSplit(children, split);
    const reduced = useReducedMotion();
    // measured when it plays (one read of laid-out boxes), never per frame
    const build = () => {
      const units = unitsOf(rootRef.current);
      const dx = squeezeOffsets(units, from, clampNum(squeeze, 0, 1));
      return staggerAnimate(
        units,
        (i) => [
          { opacity: 0, transform: `translate(${dx[i]}px, 0px)` },
          { opacity: 1, transform: 'translate(0px, 0px)' },
        ],
        { delay, stagger, duration, easing: easing(ease) },
      );
    };
    const { state } = useEntrance({
      build,
      rootRef,
      trigger,
      playKey,
      actionRef,
      onComplete,
      reduced,
      fallbackMs: delay + stagger * count + duration,
    });

    return (
      <EnterRoot
        ref={ref}
        fx="aui-fx-track"
        text={text}
        data-state={state}
        style={vars({ '--fx-color': color }, style)}
        {...props}
      >
        <span className="aui-fx-split" aria-hidden="true">
          <Units tokens={tokens} />
        </span>
      </EnterRoot>
    );
  },
);
TrackingExpand.displayName = 'TrackingExpand';
