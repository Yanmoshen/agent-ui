import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { smoothK, sleep, wake, type Ticker } from '../pointer/engine';
import { clamp, fxVars } from '../text/shared';
import { useMotionGate } from '../use-motion-gate';
import type { BackgroundElement } from '../background/shared';
import { marqueePlan } from './math';

export type MarqueeDirection = 'left' | 'right' | 'up' | 'down';

export interface MarqueeProps extends React.HTMLAttributes<HTMLElement> {
  /** The root element. Default `div`. */
  as?: BackgroundElement;
  /** Speed, px per second, whatever the content's length. Default 48. */
  speed?: number;
  /** Which way the content travels. Default `left`. */
  direction?: MarqueeDirection;
  /** Space between items (and between the end and the next copy), px. Default 40. */
  gap?: number;
  /** Ease to a stop while hovered or while focus is inside. Default true. */
  pauseOnHover?: boolean;
  /** Width of the fading edges, px (0: hard edges). Default 64. */
  fadeWidth?: number;
  /**
   * A second row running the other way: `true` repeats the content, or pass the row's own
   * content. Default none.
   */
  reverseRow?: boolean | React.ReactNode;
  /** The second row's speed as a share of the first's (a little slower reads as depth). Default 0.8. */
  reverseRowSpeed?: number;
  /** Hold the marquee (it eases to a stop). Default false. */
  paused?: boolean;
  /** How long it takes to ease to a stop or back to speed, ms. Default 520. */
  easeMs?: number;
}

const AXIS: Record<MarqueeDirection, 'x' | 'y'> = { left: 'x', right: 'x', up: 'y', down: 'y' };
const OPPOSITE: Record<MarqueeDirection, MarqueeDirection> = {
  left: 'right',
  right: 'left',
  up: 'down',
  down: 'up',
};

interface RowProps {
  direction: MarqueeDirection;
  speed: number;
  hold: boolean;
  running: boolean;
  reduced: boolean;
  easeMs: number;
  children: React.ReactNode;
}

/** One scrolling row: the real content and its hidden copies on one animated track. */
function MarqueeRow({ direction, speed, hold, running, reduced, easeMs, children }: RowProps) {
  const rowRef = React.useRef<HTMLDivElement | null>(null);
  const trackRef = React.useRef<HTMLDivElement | null>(null);
  const groupRef = React.useRef<HTMLDivElement | null>(null);
  const axis = AXIS[direction];
  const [copies, setCopies] = React.useState(2);
  const [len, setLen] = React.useState(0);
  const anim = React.useRef<Animation | null>(null);
  const rate = React.useRef({ v: 0, target: 1, ease: easeMs });
  React.useLayoutEffect(() => {
    rate.current.ease = easeMs;
  }, [easeMs]);

  // measure one copy and the viewport (mount, resize, font load), never per frame
  React.useLayoutEffect(() => {
    const row = rowRef.current;
    const group = groupRef.current;
    if (!row || !group) return;
    const measure = () => {
      const content = axis === 'x' ? group.offsetWidth : group.offsetHeight;
      const view = axis === 'x' ? row.clientWidth : row.clientHeight;
      const plan = marqueePlan(view, content, 1);
      setLen(content);
      setCopies(plan.copies);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    ro.observe(group);
    return () => ro.disconnect();
  }, [axis]);

  // the ticker eases the playback rate toward its target, then stops
  const [ticker] = React.useState<Ticker>(() => (dt: number) => {
    const a = anim.current;
    const r = rate.current;
    if (!a) return false;
    r.v += (r.target - r.v) * smoothK(dt, r.ease / 900);
    const done = Math.abs(r.target - r.v) < 0.004;
    if (done) r.v = r.target;
    a.playbackRate = r.v;
    if (done && r.v === 0) a.pause();
    return !done;
  });

  // the track's animation: one copy per lap, at `speed` px/s
  const duration = marqueePlan(1, len, Math.max(0, speed)).duration;
  React.useEffect(() => {
    const track = trackRef.current;
    if (reduced) {
      // reduced motion: no animation at all; the row scrolls by hand (see the CSS)
      anim.current?.cancel();
      anim.current = null;
      return;
    }
    if (!track || !duration || typeof track.animate !== 'function') return;
    const prev = anim.current;
    const progress = prev ? ((prev.currentTime as number | null) ?? 0) / duration : 0;
    prev?.cancel();
    const move = (d: number) =>
      axis === 'x' ? `translate3d(${-d}px, 0, 0)` : `translate3d(0, ${-d}px, 0)`;
    const forward = direction === 'left' || direction === 'up';
    const a = track.animate(
      [{ transform: move(forward ? 0 : len) }, { transform: move(forward ? len : 0) }],
      { duration, iterations: Infinity },
    );
    a.currentTime = (progress % 1) * duration;
    a.playbackRate = rate.current.v;
    if (rate.current.v === 0) a.pause();
    anim.current = a;
    return () => {
      sleep(ticker);
    };
  }, [axis, direction, duration, len, ticker, reduced]);
  React.useEffect(
    () => () => {
      anim.current?.cancel();
      anim.current = null;
    },
    [],
  );

  // run / ease to a stop / hold off screen
  React.useEffect(() => {
    const a = anim.current;
    if (!a) return;
    if (!running) {
      // off screen, hidden tab or reduced motion: hold where it is, no easing needed
      sleep(ticker);
      if (a.playState === 'running') a.pause();
      return;
    }
    const r = rate.current;
    r.target = hold ? 0 : 1;
    if (r.v === r.target) {
      if (r.v > 0 && a.playState !== 'running') a.play();
      return;
    }
    if (a.playState !== 'running') {
      a.playbackRate = r.v;
      a.play();
    }
    wake(ticker);
  }, [running, hold, ticker, duration]);

  const kids = Array.from({ length: copies }, (_, i) => (
    <div
      key={i}
      ref={i === 0 ? groupRef : undefined}
      className="aui-fx-mq-group"
      aria-hidden={i > 0 || undefined}
      inert={i > 0 || undefined}
    >
      {children}
    </div>
  ));
  return (
    <div ref={rowRef} className="aui-fx-mq-row">
      <div ref={trackRef} className="aui-fx-mq-track">
        {kids}
      </div>
    </div>
  );
}

/**
 * 跑马灯 — logos or text scroll by endlessly, left, right, up or down, at a set speed in px
 * per second whatever their length, with soft fading edges. It eases to a stop under the
 * pointer or while keyboard focus is inside, and eases back up; an optional second row runs
 * the other way, a little slower. The content is laid out once with enough hidden copies
 * (`aria-hidden`, `inert`) that the seam never shows; one compositor animation moves the
 * track, and it holds off screen and in hidden tabs. Reduced motion stops it and leaves the
 * row scrollable by hand.
 */
export const Marquee = React.forwardRef<HTMLElement, MarqueeProps>(
  (
    {
      as,
      speed = 48,
      direction = 'left',
      gap = 40,
      pauseOnHover = true,
      fadeWidth = 64,
      reverseRow,
      reverseRowSpeed = 0.8,
      paused = false,
      easeMs = 520,
      className,
      style,
      children,
      onPointerEnter,
      onPointerLeave,
      onFocus,
      onBlur,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const gate = useMotionGate(rootRef);
    const [hovered, setHovered] = React.useState(false);
    const [focused, setFocused] = React.useState(false);
    const hold = paused || (pauseOnHover && (hovered || focused));
    const ease = Math.max(0, easeMs);

    const Comp = (as ?? 'div') as React.ElementType;
    const second =
      reverseRow === true
        ? children
        : reverseRow === false || reverseRow == null
          ? null
          : reverseRow;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-mq', className)}
        data-axis={AXIS[direction]}
        data-reduced={gate.reduced ? '' : undefined}
        style={fxVars(
          {
            '--fx-gap': `${Math.max(0, gap)}px`,
            '--fx-fade': `${Math.max(0, fadeWidth)}px`,
          },
          style,
        )}
        onPointerEnter={(e: React.PointerEvent<HTMLElement>) => {
          onPointerEnter?.(e);
          if (e.pointerType !== 'touch') setHovered(true);
        }}
        onPointerLeave={(e: React.PointerEvent<HTMLElement>) => {
          onPointerLeave?.(e);
          setHovered(false);
        }}
        onFocus={(e: React.FocusEvent<HTMLElement>) => {
          onFocus?.(e);
          setFocused(true);
        }}
        onBlur={(e: React.FocusEvent<HTMLElement>) => {
          onBlur?.(e);
          const next = e.relatedTarget as Node | null;
          if (!next || !rootRef.current?.contains(next)) setFocused(false);
        }}
        {...props}
      >
        <MarqueeRow
          direction={direction}
          speed={speed}
          hold={hold}
          running={gate.running}
          reduced={gate.reduced}
          easeMs={ease}
        >
          {children}
        </MarqueeRow>
        {second != null ? (
          <MarqueeRow
            direction={OPPOSITE[direction]}
            speed={speed * clamp(reverseRowSpeed, 0.1, 3)}
            hold={hold}
            running={gate.running}
            reduced={gate.reduced}
            easeMs={ease}
          >
            {second}
          </MarqueeRow>
        ) : null}
      </Comp>
    );
  },
);
Marquee.displayName = 'Marquee';
