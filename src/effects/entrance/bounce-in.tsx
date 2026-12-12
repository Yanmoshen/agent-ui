import * as React from 'react';
import {
  EnterRoot,
  Units,
  clampNum,
  staggerAnimate,
  unitsOf,
  useEntrance,
  useReducedMotion,
  useRootRef,
  useSplit,
  vars,
  type OneShotProps,
} from './shared';

export interface BounceInProps extends OneShotProps {
  /** Time between one unit and the next, ms. Default 70. */
  stagger?: number;
  /** Height each unit drops from, em. Default 1.2. */
  height?: number;
  /** 0 lands dead, 1 bounces high with a visible squash. Default 0.6. */
  bounciness?: number;
  /** Time from release to rest, ms. Default 900. */
  duration?: number;
}

// falling speeds up, rising slows down
const FALL = 'cubic-bezier(0.5, 0, 0.9, 0.4)';
const RISE = 'cubic-bezier(0.2, 0.6, 0.4, 1)';

/**
 * 弹跳入场字 — characters drop in one by one, land with a small squash and bounce to
 * rest. One Web Animation per character (transform and opacity), staggered by keyframe
 * offsets; the bounce heights and the squash scale with `bounciness`.
 */
export const BounceIn = React.forwardRef<HTMLElement, BounceInProps>(
  (
    {
      stagger = 70,
      height = 1.2,
      bounciness = 0.6,
      duration = 900,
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
    const build = () => {
      const h = Math.max(0, height);
      const b = clampNum(bounciness, 0, 1);
      const r = (n: number) => Math.round(n * 1000) / 1000;
      const at = (y: number, sx = 1, sy = 1) => `translateY(${r(y)}em) scale(${r(sx)}, ${r(sy)})`;
      return staggerAnimate(
        unitsOf(rootRef.current),
        () => [
          { offset: 0, opacity: 0, transform: at(-h), easing: FALL },
          { offset: 0.14, opacity: 1 },
          { offset: 0.4, transform: at(0, 1 - 0.05 * b, 1 + 0.07 * b), easing: RISE },
          { offset: 0.48, transform: at(0, 1 + 0.14 * b, 1 - 0.2 * b), easing: RISE },
          { offset: 0.66, transform: at(-h * 0.26 * b), easing: FALL },
          { offset: 0.8, transform: at(0, 1 + 0.06 * b, 1 - 0.08 * b), easing: RISE },
          { offset: 0.9, transform: at(-h * 0.06 * b), easing: FALL },
          { offset: 1, opacity: 1, transform: at(0) },
        ],
        { delay, stagger, duration, easing: 'linear' },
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
        fx="aui-fx-bounce"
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
BounceIn.displayName = 'BounceIn';
