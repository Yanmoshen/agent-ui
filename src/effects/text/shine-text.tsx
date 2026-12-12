import * as React from 'react';
import { useMotionGate } from '../use-motion-gate';
import {
  FxFace,
  FxLayer,
  FxRoot,
  chain,
  clamp,
  fxVars,
  useRootRef,
  type TextEffectBaseProps,
} from './shared';

export type ShineTrigger = 'auto' | 'hover';

export interface ShineTextProps extends TextEffectBaseProps {
  /** Seconds one sweep takes. Default 1.6. */
  duration?: number;
  /** Seconds of rest between sweeps when looping. Default 1.2. */
  interval?: number;
  /** Seconds before the first sweep. Default 0. */
  delay?: number;
  /** Width of the band, % of the text width (2–50). Default 24. */
  bandWidth?: number;
  /** Angle of the band in degrees (CSS gradient angle). Default 100. */
  angle?: number;
  /** Repeat the sweep (true) or run it once (false). Applies to `trigger="auto"`. Default true. */
  loop?: boolean;
  /** `auto` sweeps on its own; `hover` sweeps once each time the pointer enters or focus lands. */
  trigger?: ShineTrigger;
  /** Text colour. Default the muted foreground. */
  color?: string;
  /** Band colour. Default a bright gold that suits the theme. */
  shineColor?: string;
}

const EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
// the window slides right while the text inside slides left by the same amount
const WINDOW = { from: { transform: 'translateX(-75%)' }, to: { transform: 'translateX(75%)' } };
const TEXT = { from: { transform: 'translateX(75%)' }, to: { transform: 'translateX(-75%)' } };
type Track = typeof WINDOW;

/** Run the same timing on the window and on the text, as one pair. */
function animatePair(
  win: HTMLElement,
  text: HTMLElement,
  build: (t: Track) => Keyframe[],
  timing: KeyframeAnimationOptions,
): Animation[] {
  return [win.animate(build(WINDOW), timing), text.animate(build(TEXT), timing)];
}

/**
 * 光泽扫过字 — a narrow specular band sweeps across the text now and then; a natural fit
 * for "思考中…". The band is a masked window over a decorative copy of the text, moved by
 * `transform` through the Web Animations API (compositor only), so the rest between
 * sweeps is exact. Pauses off-screen and in hidden tabs; under reduced motion no band.
 */
export const ShineText = React.forwardRef<HTMLElement, ShineTextProps>(
  (
    {
      duration = 1.6,
      interval = 1.2,
      delay = 0,
      bandWidth = 24,
      angle = 100,
      loop = true,
      trigger = 'auto',
      color,
      shineColor,
      style,
      children,
      onPointerEnter,
      onFocus,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const winRef = React.useRef<HTMLSpanElement>(null);
    const textRef = React.useRef<HTMLSpanElement>(null);
    const auto = trigger === 'auto';
    const { running, reduced } = useMotionGate(rootRef, auto);
    const loopAnims = React.useRef<Animation[]>([]);
    const hoverAnims = React.useRef<Animation[]>([]);
    const sweepMs = Math.max(0.05, duration) * 1000;
    const restMs = Math.max(0, interval) * 1000;
    const delayMs = Math.max(0, delay) * 1000;

    // Build the auto animation (paused); the next effect starts and stops it.
    React.useEffect(() => {
      const win = winRef.current;
      const text = textRef.current;
      if (!auto || reduced || !win || !text || typeof win.animate !== 'function') return;
      const total = sweepMs + (loop ? restMs : 0);
      const pair = animatePair(
        win,
        text,
        (t) => [
          { ...t.from, offset: 0, easing: EASE },
          { ...t.to, offset: sweepMs / total },
          { ...t.to, offset: 1 },
        ],
        { duration: total, delay: delayMs, iterations: loop ? Infinity : 1 },
      );
      pair.forEach((a) => a.pause());
      loopAnims.current = pair;
      return () => {
        pair.forEach((a) => a.cancel());
        loopAnims.current = [];
      };
    }, [auto, reduced, sweepMs, restMs, delayMs, loop]);

    React.useEffect(() => {
      for (const a of loopAnims.current) {
        if (running) {
          if (a.playState === 'paused') a.play();
        } else if (a.playState === 'running') a.pause();
      }
    }, [running, auto, reduced, sweepMs, restMs, delayMs, loop]);

    const sweepOnce = () => {
      const win = winRef.current;
      const text = textRef.current;
      if (auto || reduced || !win || !text || typeof win.animate !== 'function') return;
      if (hoverAnims.current.some((a) => a.playState === 'running')) return;
      hoverAnims.current = animatePair(win, text, (t) => [t.from, t.to], {
        duration: sweepMs,
        easing: EASE,
      });
    };

    return (
      <FxRoot
        ref={ref}
        fx="aui-fx-shine"
        stackClassName="aui-fx-sweep-stack"
        data-trigger={trigger}
        data-paused={auto && !running ? '' : undefined}
        onPointerEnter={chain(onPointerEnter, sweepOnce)}
        onFocus={chain(onFocus, sweepOnce)}
        style={fxVars(
          {
            '--fx-color': color,
            '--fx-shine': shineColor,
            '--fx-angle': `${angle}deg`,
            '--fx-band': `${clamp(bandWidth, 2, 50)}%`,
          },
          style,
        )}
        {...props}
      >
        <FxFace className="aui-fx-shine-face">{children}</FxFace>
        <FxLayer ref={winRef} className="aui-fx-sweep">
          <span ref={textRef} className="aui-fx-sweep-text">
            {children}
          </span>
        </FxLayer>
      </FxRoot>
    );
  },
);
ShineText.displayName = 'ShineText';
