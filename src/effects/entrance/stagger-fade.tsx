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

export type EntranceDirection = 'up' | 'down' | 'left' | 'right';

export interface StaggerFadeProps extends OneShotProps {
  /** Time between one unit and the next, ms. Default 45. */
  stagger?: number;
  /** Time each unit takes, ms. Default 700. */
  duration?: number;
  /** How far each unit travels, em. Default 0.45. */
  distance?: number;
  /** Starting blur, px. 0 turns the blur off. Default 8. */
  blur?: number;
  /** `smooth`, `out`, `inOut`, `back`, `linear` or any CSS timing function. Default `smooth`. */
  easing?: string;
  /** The way the units move: `up` rises into place. Default `up`. */
  direction?: EntranceDirection;
}

/** Offset (em) a unit starts from, for a travel direction. */
export function directionOffset(direction: EntranceDirection, distance: number) {
  const d = Math.max(0, distance);
  switch (direction) {
    case 'down':
      return { x: 0, y: -d };
    case 'left':
      return { x: d, y: 0 };
    case 'right':
      return { x: -d, y: 0 };
    default:
      return { x: 0, y: d };
  }
}

/**
 * 逐字浮现 — each character fades in, rising out of a blur into place, one after another.
 * Web Animations staggered by keyframe offsets, opacity and transform only: an animated
 * `filter: blur()` repaints on the main thread every frame, so the blur is a second,
 * still-blurred copy of the characters stacked over the sharp ones, moving with them and
 * fading out as they fade in.
 */
export const StaggerFade = React.forwardRef<HTMLElement, StaggerFadeProps>(
  (
    {
      stagger = 45,
      duration = 700,
      distance = 0.45,
      blur = 8,
      easing: ease = 'smooth',
      direction = 'up',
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
    const off = directionOffset(direction, distance);
    const blurPx = Math.max(0, blur);
    const build = () => {
      const root = rootRef.current;
      const units = unitsOf(root, '.aui-fx-stagger-sharp .aui-fx-u');
      const timing = { delay, stagger, duration, easing: easing(ease) };
      const move = staggerAnimate(
        units,
        () => [
          { opacity: 0, transform: `translate(${off.x}em, ${off.y}em)` },
          { offset: blurPx ? 0.6 : 1, opacity: 1 },
          { opacity: 1, transform: 'translate(0em, 0em)' },
        ],
        timing,
      );
      if (!move || !blurPx) return move;
      // out of focus: the blurred copy moves with the sharp one and fades out as it fades in
      const soft = staggerAnimate(
        unitsOf(root, '.aui-fx-stagger-soft .aui-fx-u'),
        () => [
          { opacity: 0, transform: `translate(${off.x}em, ${off.y}em)` },
          { offset: 0.3, opacity: 1 },
          { opacity: 0, transform: 'translate(0em, 0em)' },
        ],
        timing,
      );
      return [...move, ...(soft ?? [])];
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
        fx="aui-fx-stagger"
        text={text}
        data-state={state}
        data-blur={blurPx ? '' : undefined}
        style={vars({ '--fx-color': color, '--fx-blur': `${blurPx}px` }, style)}
        {...props}
      >
        <span className="aui-fx-split aui-fx-stagger-stack" aria-hidden="true">
          <span className="aui-fx-stagger-sharp">
            <Units tokens={tokens} />
          </span>
          {blurPx > 0 && (
            <span className="aui-fx-stagger-soft">
              <Units tokens={tokens} />
            </span>
          )}
        </span>
      </EnterRoot>
    );
  },
);
StaggerFade.displayName = 'StaggerFade';
