import * as React from 'react';
import {
  EnterRoot,
  Units,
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

export interface FlipInProps extends OneShotProps {
  /** `x` tips each unit forward over its horizontal axis, `y` turns it like a card. Default `x`. */
  axis?: 'x' | 'y';
  /** Time between one unit and the next, ms. Default 60. */
  stagger?: number;
  /** Time each unit takes, ms. Default 800. */
  duration?: number;
  /** Perspective distance, px; smaller looks deeper. Default 400. */
  perspective?: number;
  /** Angle each unit starts at, degrees. Default 90. */
  angle?: number;
  /** `smooth`, `out`, `inOut`, `back`, `linear` or any CSS timing function. Default `back`. */
  easing?: string;
}

/**
 * 逐字 3D 翻入 — each character turns in around its X (or Y) axis with perspective, one
 * after another. One Web Animation per character (transform and opacity), staggered by
 * keyframe offsets.
 */
export const FlipIn = React.forwardRef<HTMLElement, FlipInProps>(
  (
    {
      axis = 'x',
      stagger = 60,
      duration = 800,
      perspective = 400,
      angle = 90,
      easing: ease = 'back',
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
      const p = Math.max(50, perspective);
      const axes = axis === 'y' ? '0, 1' : '1, 0';
      const turn = (deg: number) => `perspective(${p}px) rotate3d(${axes}, 0, ${deg}deg)`;
      return staggerAnimate(
        unitsOf(rootRef.current),
        () => [
          { offset: 0, opacity: 0, transform: turn(angle) },
          { offset: 0.35, opacity: 1 },
          { offset: 1, opacity: 1, transform: turn(0) },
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
        fx="aui-fx-flip"
        text={text}
        data-state={state}
        data-axis={axis}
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
FlipIn.displayName = 'FlipIn';
