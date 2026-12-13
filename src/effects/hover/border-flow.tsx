import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { clamp } from '../text/shared';
import { useMotionGate } from '../use-motion-gate';
import {
  Deco,
  HoverRoot,
  ms,
  px,
  reducedMotion,
  useHoverEvents,
  type HoverBaseProps,
} from './shared';

export interface BorderFlowProps extends HoverBaseProps {
  /** Seconds per lap round the rim. Default 2.6. */
  speed?: number;
  /** Streak length, degrees of the lap. Default 110. */
  length?: number;
  /** Rim width, px. Default 1.5. */
  rimWidth?: number;
  /** Streak colours, tail to head (the tail fades in from transparent). Default the theme's. */
  colors?: string[];
  /** Faint colour of the whole rim under the streak. Default a soft theme gold. */
  baseColor?: string;
  /** How long the streak takes to slow down and fade when the pointer leaves, ms. Default 900. */
  duration?: number;
  /** Size of the soft glow round the card while lit, px. Default 16. */
  glow?: number;
  /**
   * Always on: the streak circles the rim all the time (easing in from rest), not only on
   * hover; it holds off screen and in hidden tabs. Hover then only brightens the glow.
   * Default false.
   */
  always?: boolean;
  /** With `always`: the streak coasts to a stop and rests on the lit rim. Default false. */
  paused?: boolean;
}

/** A conic streak covering the last `length` degrees of the lap, tail to head. */
export function flowGradient(colors: readonly string[], length: number): string {
  const len = clamp(length, 10, 350);
  const start = 360 - len;
  const stops = colors.map((c, i) => {
    const at = colors.length === 1 ? 358 : start + ((358 - start) * (i + 1)) / colors.length;
    return `${c} ${Math.round(at * 10) / 10}deg`;
  });
  return `conic-gradient(from 0deg, transparent 0deg, transparent ${start}deg, ${stops.join(', ')}, transparent 360deg)`;
}

type Mode = 'idle' | 'spin' | 'stop';

/**
 * 边框流光 — while hovered a light streak runs round the card's rim over a faint gold
 * ring; when the pointer leaves the streak keeps its speed and slows to a stop as it fades
 * out. The streak is a conic gradient turned by a compositor animation under a ring mask
 * (no border, nothing laid out); it starts on enter and stops after the leave, so a card at
 * rest does no work. Under reduced motion the ring lights without moving.
 *
 * 流光边框 (`always`) — the streak circles all the time: it eases in from rest when the
 * card comes on screen, holds where it is off screen and in hidden tabs, and with `paused`
 * coasts to a stop on the lit rim; hover only brightens the glow.
 */
export const BorderFlow = React.forwardRef<HTMLElement, BorderFlowProps>(
  (
    {
      speed = 2.6,
      length = 110,
      rimWidth = 1.5,
      colors,
      baseColor,
      duration = 900,
      glow = 16,
      always = false,
      paused = false,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const local = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(local, forwardedRef);
    const spinRef = React.useRef<HTMLSpanElement | null>(null);
    const st = React.useRef({
      mode: 'idle' as Mode,
      anim: null as Animation | null,
      /** angle at the start of the current animation, and its end (spin: one lap later) */
      from: -40,
      to: -40,
      lap: 2600,
    });
    const lap = Math.max(0.3, speed) * 1000;

    /** Where the streak is now, from the running animation's progress (no style read). */
    const angle = () => {
      const s = st.current;
      if (!s.anim) return s.from;
      const p = s.anim.effect?.getComputedTiming().progress ?? 1;
      return s.from + (s.to - s.from) * (p ?? 1);
    };
    const run = (el: HTMLElement, from: number, to: number, opts: KeyframeAnimationOptions) => {
      const s = st.current;
      s.anim?.cancel();
      s.from = from;
      s.to = to;
      s.anim = el.animate(
        [{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }],
        opts,
      );
      return s.anim;
    };

    /** Start the lap: from rest it speeds up over a third of a lap; while coasting it picks up. */
    const start = () => {
      const el = spinRef.current;
      const s = st.current;
      if (!el || typeof el.animate !== 'function' || reducedMotion()) return;
      if (s.mode === 'spin' && s.anim) {
        // held (off screen): carry on from where it stopped
        if (s.anim.playState === 'paused') s.anim.play();
        return;
      }
      s.lap = lap;
      const a = angle() % 360;
      const v = 360 / lap;
      const loop = (from: number) => {
        run(el, from, from + 360, { duration: lap, iterations: Infinity });
      };
      if (s.mode === 'stop') {
        // still moving: pick the lap up again from here
        loop(a);
      } else {
        // from rest: speed up over a third of a lap, ending at full speed
        // (cubic-bezier(0.5, 0, 0.75, 0.5) ends with slope 2: duration = 2·distance / v)
        const accel = 120;
        const anim = run(el, a, a + accel, {
          duration: (2 * accel) / v,
          easing: 'cubic-bezier(0.5, 0, 0.75, 0.5)',
          fill: 'forwards',
        });
        anim.onfinish = () => {
          if (st.current.anim === anim && st.current.mode === 'spin') loop(a + accel);
        };
      }
      s.mode = 'spin';
    };
    /** Keep the current speed and coast to a stop. */
    const stop = () => {
      const el = spinRef.current;
      const s = st.current;
      if (!el || s.mode !== 'spin' || !s.anim) return;
      // an ease-out that starts with slope 2 covers v·duration/2
      const a = angle() % 360;
      const v = 360 / s.lap;
      const coast = (v * duration) / 2;
      const anim = run(el, a, a + coast, {
        duration,
        easing: 'cubic-bezier(0.25, 0.5, 0.5, 1)',
        fill: 'forwards',
      });
      s.mode = 'stop';
      anim.onfinish = () => {
        if (st.current.anim !== anim) return;
        // hand the angle to the static style and drop the animation: nothing runs at rest
        el.style.transform = `rotate(${Math.round((a + coast) % 360)}deg)`;
        anim.cancel();
        st.current.anim = null;
        st.current.from = st.current.to = (a + coast) % 360;
        st.current.mode = 'idle';
      };
    };
    /** Hold the lap where it is (off screen, hidden tab): no work until it is back. */
    const hold = () => {
      const s = st.current;
      if (s.anim && s.anim.playState === 'running') s.anim.pause();
    };

    useHoverEvents(
      () => local.current,
      {
        enter() {
          if (!always) start();
        },
        leave() {
          if (!always) stop();
        },
      },
      [lap, duration, always],
    );

    // always on: run while on screen in a visible tab, hold otherwise, coast when paused
    const gate = useMotionGate(local, always);
    const live = always && gate.running;
    React.useEffect(() => {
      if (!always) return;
      if (paused) stop();
      else if (live) start();
      else hold();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [always, paused, live, lap]);
    // a lap length change restarts the loop at the new speed
    React.useEffect(() => {
      const s = st.current;
      if (!always || s.mode !== 'spin' || !s.anim || s.lap === lap) return;
      s.mode = 'stop';
      if (live && !paused) start();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lap]);

    React.useEffect(
      () => () => {
        st.current.anim?.cancel();
      },
      [],
    );

    return (
      <HoverRoot
        ref={ref}
        fx="aui-fx-flow"
        data-always={always ? '' : undefined}
        vars={{
          '--fx-dur': ms(duration * 0.6),
          '--fx-out': duration / Math.max(1, duration * 0.6),
          '--fx-len': `${clamp(length, 10, 350)}deg`,
          '--fx-rim': px(Math.max(0.5, rimWidth)),
          '--fx-flow': colors?.length ? flowGradient(colors, length) : undefined,
          '--fx-flow-base': baseColor,
          '--fx-flow-glow': px(Math.max(0, glow)),
        }}
        before={<Deco className="aui-fx-flow-glow" />}
        after={
          <Deco className="aui-fx-flow-ring">
            <span ref={spinRef} className="aui-fx-flow-spin" />
          </Deco>
        }
        {...props}
      >
        {children}
      </HoverRoot>
    );
  },
);
BorderFlow.displayName = 'BorderFlow';
