import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { fxVars } from '../text/shared';
import { ms, reducedMotion, useHoverEvents } from './shared';

export type NudgePreset = 'arrow' | 'bell' | 'gear' | 'heart' | 'copy';
export type NudgeTrigger = 'parent' | 'self';

export interface IconNudgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** The motion. Default `arrow`. */
  preset?: NudgePreset;
  /** Arrow travel, px (copy: lift). Default 5. */
  distance?: number;
  /**
   * Degrees: the arrow's direction (0 right, -45 up-right, 90 down), the bell's swing or
   * the gear's turn. Default 0 / 16 / 90 by preset.
   */
  angle?: number;
  /** Peak scale of the heart beat and the copy pop. Default 1.22. */
  scale?: number;
  /** Duration, ms. Default by preset (arrow 560, bell 820, gear 520, heart 900, copy 520). */
  duration?: number;
  /** Your own Web Animations keyframes, played once per hover instead of the preset. */
  keyframes?: Keyframe[];
  /**
   * `parent`: plays when the nearest link, button, `[role=button]`, `[data-fx-hover-group]`
   * or hover effect around it is hovered or focused (an icon inside a button). `self`:
   * only when the icon itself is. Default `parent`.
   */
  trigger?: NudgeTrigger;
}

const HOST = 'a, button, [role="button"], [data-fx-hover-group], .aui-fx-hov:not(.aui-fx-nudge)';
const DURATION: Record<NudgePreset, number> = {
  arrow: 560,
  bell: 820,
  gear: 520,
  heart: 900,
  copy: 520,
};
const DEFAULT_ANGLE: Record<NudgePreset, number> = {
  arrow: 0,
  bell: 16,
  gear: 90,
  heart: 0,
  copy: 0,
};

/** The keyframes a preset plays once per hover (the gear is a transition instead). */
export function nudgeFrames(
  preset: NudgePreset,
  { distance = 5, angle = DEFAULT_ANGLE[preset], scale = 1.22 } = {},
): { icon: Keyframe[]; halo?: Keyframe[] } | null {
  const r = (angle * Math.PI) / 180;
  const round = (n: number) => Math.round(n * 100) / 100;
  switch (preset) {
    case 'arrow': {
      // slides out, fading, and comes back in from the other side
      const dx = round(Math.cos(r) * distance * 1.8),
        dy = round(Math.sin(r) * distance * 1.8);
      const t = (k: number) => `translate(${round(dx * k)}px, ${round(dy * k)}px)`;
      return {
        icon: [
          { transform: t(0), opacity: 1, easing: 'cubic-bezier(0.55, 0, 0.75, 0.3)' },
          { transform: t(1), opacity: 0, offset: 0.42 },
          { transform: t(-1), opacity: 0, offset: 0.43, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
          { transform: t(0), opacity: 1 },
        ],
      };
    }
    case 'bell': {
      const a = angle;
      const k = [0, 1, -0.82, 0.58, -0.36, 0.16, 0];
      return {
        icon: k.map((f, i) => ({
          transform: `rotate(${round(a * f)}deg)`,
          offset: [0, 0.14, 0.32, 0.5, 0.66, 0.82, 1][i],
          easing: 'ease-in-out',
        })),
      };
    }
    case 'heart': {
      const s = scale;
      const sc = (v: number) => `scale(${round(v)})`;
      return {
        icon: [
          { transform: sc(1), easing: 'cubic-bezier(0.3, 0, 0.4, 1)' },
          { transform: sc(s), offset: 0.14, easing: 'ease-in' },
          { transform: sc(0.96), offset: 0.28, easing: 'cubic-bezier(0.3, 0, 0.4, 1)' },
          { transform: sc(1 + (s - 1) * 0.7), offset: 0.42, easing: 'ease-in-out' },
          { transform: sc(1), offset: 0.7 },
          { transform: sc(1) },
        ],
        halo: [
          { transform: 'scale(0.5)', opacity: 0 },
          { transform: 'scale(0.9)', opacity: 0.9, offset: 0.16 },
          { transform: 'scale(1.5)', opacity: 0, offset: 0.7, easing: 'ease-out' },
          { transform: 'scale(1.5)', opacity: 0 },
        ],
      };
    }
    case 'copy': {
      const s = scale;
      const lift = round(distance * 0.5);
      return {
        icon: [
          {
            transform: 'translateY(0) scale(1) rotate(0deg)',
            easing: 'cubic-bezier(0.3, 0, 0.5, 1)',
          },
          {
            transform: 'translateY(0) scale(0.86) rotate(0deg)',
            offset: 0.2,
            easing: 'cubic-bezier(0.2, 0.8, 0.3, 1.2)',
          },
          {
            transform: `translateY(${-lift}px) scale(${round(s)}) rotate(-6deg)`,
            offset: 0.52,
            easing: 'ease-in-out',
          },
          { transform: 'translateY(0) scale(0.98) rotate(1deg)', offset: 0.78, easing: 'ease-out' },
          { transform: 'translateY(0) scale(1) rotate(0deg)' },
        ],
        halo: [
          { transform: 'scale(0.6)', opacity: 0 },
          { transform: 'scale(0.6)', opacity: 0, offset: 0.3 },
          { transform: 'scale(1.1)', opacity: 0.7, offset: 0.55 },
          { transform: 'scale(1.4)', opacity: 0 },
        ],
      };
    }
    default:
      return null;
  }
}

/**
 * 图标微动 — the icon makes one small, meaningful move on hover: the arrow slides out and
 * comes back from the other side, the bell rings, the gear turns (and turns back on
 * leave), the heart beats with a soft gold halo, the copy icon pops; or play your own
 * `keyframes`. A one-shot always finishes, so a quick leave never cuts it off, and it
 * does not restart while playing. Icons stay centred (`inline-flex`, `line-height: 0`).
 * Nothing moves under reduced motion.
 */
export const IconNudge = React.forwardRef<HTMLSpanElement, IconNudgeProps>(
  (
    {
      preset = 'arrow',
      distance = 5,
      angle,
      scale = 1.22,
      duration,
      keyframes,
      trigger = 'parent',
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const local = React.useRef<HTMLSpanElement | null>(null);
    const ref = useComposedRefs<HTMLSpanElement | null>(local, forwardedRef);
    const playing = React.useRef<Animation[]>([]);
    const dur = duration ?? DURATION[preset];
    const ang = angle ?? DEFAULT_ANGLE[preset];

    const host = () => {
      const el = local.current;
      if (!el) return null;
      return trigger === 'self' ? el : (el.parentElement?.closest<HTMLElement>(HOST) ?? el);
    };

    useHoverEvents(
      host,
      {
        enter() {
          const el = local.current;
          if (!el || reducedMotion()) return;
          if (preset === 'gear' && !keyframes) {
            el.setAttribute('data-on', '');
            return;
          }
          if (typeof el.animate !== 'function') return;
          if (playing.current.some((a) => a.playState === 'running')) return;
          const frames = keyframes
            ? { icon: keyframes }
            : nudgeFrames(preset, { distance, angle: ang, scale });
          if (!frames) return;
          const list = [el.animate(frames.icon, { duration: dur })];
          if (frames.halo)
            list.push(el.animate(frames.halo, { duration: dur, pseudoElement: '::after' }));
          playing.current = list;
          list[0]!.onfinish = () => {
            playing.current = [];
          };
        },
        leave() {
          local.current?.removeAttribute('data-on');
        },
      },
      [trigger],
    );

    React.useEffect(
      () => () => {
        playing.current.forEach((a) => a.cancel());
      },
      [],
    );

    return (
      <span
        ref={ref}
        className={cn('aui-fx aui-fx-hov aui-fx-nudge', className)}
        data-preset={keyframes ? 'custom' : preset}
        style={fxVars(
          {
            '--fx-dur': ms(dur),
            '--fx-angle': `${ang}deg`,
          },
          style,
        )}
        {...props}
      >
        {children}
      </span>
    );
  },
);
IconNudge.displayName = 'IconNudge';
