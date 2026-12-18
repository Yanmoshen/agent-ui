import * as React from 'react';
import { useMotionGate } from '../../effects/use-motion-gate';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import {
  advanceCountdownDeadline,
  computeRemainingMs,
  formatCountdownSegments,
  splitCountdown,
  type CountdownFormat,
  type CountdownParts,
  type CountdownUnitKey,
} from './countdown-math';

export type CountdownVariant = 'plain' | 'tiles';
export type CountdownSize = 'sm' | 'md' | 'lg';

export interface CountdownLabels {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  milliseconds: string;
}

const DEFAULT_LABELS: CountdownLabels = {
  days: '天',
  hours: '时',
  minutes: '分',
  seconds: '秒',
  milliseconds: '毫秒',
};

export interface CountdownProps extends Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  'children' | 'title' | 'prefix'
> {
  /** Target deadline (`Date` or epoch ms). Takes precedence over `durationMs`. */
  target?: Date | number;
  /** Countdown duration in milliseconds from mount/reset. */
  durationMs?: number;
  /** Backwards-compatible alias for `target` (used by `Banner`). */
  to?: Date | number;
  /** Backwards-compatible alias for `durationMs` in seconds (used by `Banner`). */
  seconds?: number;
  /** Display format (`DD:HH:MM:SS`, `HH:MM:SS`, `MM:SS`, `SS`). Defaults to `HH:MM:SS`. */
  format?: CountdownFormat;
  /** Backwards-compatible flag: automatically include days when > 24h remain. */
  showDays?: boolean;
  /** Show sub-second digits (uses rAF only while active & visible on screen). Defaults to false. */
  showMilliseconds?: boolean;
  /** Number of millisecond digits (`1`, `2`, or `3`). Defaults to 2 (centiseconds). */
  msDigits?: 1 | 2 | 3;
  /** Visual variant: `plain` (crisp tabular text) or `tiles` (tactile gold/kraft cards). Defaults to `plain`. */
  variant?: CountdownVariant;
  /** Size scale. Defaults to `md`. */
  size?: CountdownSize;
  /** Freeze countdown without losing remaining time. Defaults to false. */
  paused?: boolean;
  /** Optional title shown above the timer. */
  title?: React.ReactNode;
  /** Leading inline label or icon. */
  prefix?: React.ReactNode;
  /** Trailing inline label. */
  suffix?: React.ReactNode;
  /** Separator between digit groups. Defaults to `:`. */
  separator?: React.ReactNode;
  /** Show unit labels (`天`/`时`/`分`/`秒`). Defaults to `true` for `tiles`, `false` for `plain`. */
  showLabels?: boolean;
  /** Custom unit labels. */
  labels?: Partial<CountdownLabels>;
  /** Custom renderer receiving structured `CountdownParts`. */
  render?: (parts: CountdownParts) => React.ReactNode;
  /** Optional replacement text rendered once countdown reaches zero. */
  finishedText?: React.ReactNode;
  /** Called once when the countdown reaches zero. */
  onFinish?: () => void;
  /** Backwards-compatible alias for `onFinish`. */
  onComplete?: () => void;
  /** Called on each rendered tick while active. */
  onTick?: (parts: CountdownParts) => void;
}

function resolveDeadline(
  target: Date | number | undefined,
  durationMs: number | undefined,
  now: number,
): number {
  if (target != null) return typeof target === 'number' ? target : target.getTime();
  return now + Math.max(0, durationMs ?? 0);
}

/**
 * High-precision countdown timer with `tabular-nums`, plain & gold-foil tile variants, pause/resume,
 * and strict zero-waste scheduling: uses 1 s interval when milliseconds are off, rAF only when
 * `showMilliseconds` is true, and pauses completely when finished, paused, off screen, or in a
 * hidden tab (0 idle/off-screen rAF).
 */
export const Countdown = React.forwardRef<HTMLSpanElement, CountdownProps>(
  (
    {
      target: targetProp,
      durationMs: durationProp,
      to,
      seconds,
      format: formatProp,
      showDays = false,
      showMilliseconds = false,
      msDigits = 2,
      variant = 'plain',
      size = 'md',
      paused = false,
      title,
      prefix,
      suffix,
      separator = ':',
      showLabels: showLabelsProp,
      labels: labelsProp,
      render,
      finishedText,
      onFinish,
      onComplete,
      onTick,
      className,
      ...props
    },
    ref,
  ) => {
    const rootRef = React.useRef<HTMLSpanElement>(null);
    const composedRef = useComposedRefs(ref, rootRef);

    const effectiveTarget = targetProp ?? to;
    const effectiveDurationMs =
      durationProp != null ? durationProp : seconds != null ? seconds * 1000 : 0;
    const targetKey =
      effectiveTarget != null
        ? `t:${typeof effectiveTarget === 'number' ? effectiveTarget : effectiveTarget.getTime()}`
        : `d:${effectiveDurationMs}`;

    const [state, setState] = React.useState<{
      key: string;
      deadline: number;
      remainingMs: number;
    }>(() => {
      const now = Date.now();
      const deadline = resolveDeadline(effectiveTarget, effectiveDurationMs, now);
      return {
        key: targetKey,
        deadline,
        remainingMs: computeRemainingMs(deadline, now),
      };
    });

    // Reset when `target` or `durationMs` changes
    React.useEffect(() => {
      if (state.key === targetKey) return;
      const now = Date.now();
      const deadline = resolveDeadline(effectiveTarget, effectiveDurationMs, now);
      const nextRemaining = computeRemainingMs(deadline, now);
      deadlineRef.current = deadline;
      remainingRef.current = nextRemaining;
      finishedFiredRef.current = false;
      setState({
        key: targetKey,
        deadline,
        remainingMs: nextRemaining,
      });
    }, [targetKey, effectiveTarget, effectiveDurationMs, state.key]);

    const remainingMs = state.remainingMs;
    const finished = remainingMs <= 0;

    // Observe viewport + tab visibility; countdown ticks even under reducedMotion (animations stop)
    const gate = useMotionGate(rootRef, !paused && !finished);
    const shouldTick = !paused && !finished && gate.inView && gate.pageVisible;

    const finishCbRef = React.useRef(onFinish ?? onComplete);
    const tickCbRef = React.useRef(onTick);
    const finishedFiredRef = React.useRef(false);
    React.useLayoutEffect(() => {
      finishCbRef.current = onFinish ?? onComplete;
      tickCbRef.current = onTick;
    });

    // Track deadline ref for pause/resume shifting
    const deadlineRef = React.useRef(state.deadline);
    const remainingRef = React.useRef(remainingMs);
    const wasPausedRef = React.useRef(paused);

    React.useEffect(() => {
      deadlineRef.current = state.deadline;
      remainingRef.current = state.remainingMs;
    }, [state.deadline, state.remainingMs]);

    // When unpausing a duration-based (or paused) timer, shift deadline forward so paused time isn't lost
    React.useEffect(() => {
      if (wasPausedRef.current && !paused) {
        const nextDeadline = advanceCountdownDeadline(remainingRef.current, Date.now());
        deadlineRef.current = nextDeadline;
        setState((prev) => ({ ...prev, deadline: nextDeadline }));
      }
      wasPausedRef.current = paused;
    }, [paused]);

    // Resolve effective format (supports showDays legacy behaviour)
    const resolvedFormat: CountdownFormat = React.useMemo(() => {
      if (formatProp) return formatProp;
      if (showDays && remainingMs >= 86_400_000) return 'DD:HH:MM:SS';
      return 'HH:MM:SS';
    }, [formatProp, showDays, remainingMs]);

    // Core ticker: 1 s interval when showMilliseconds is false; rAF ONLY when showMilliseconds is true
    React.useEffect(() => {
      if (!shouldTick) return;

      const syncNow = (): number => {
        const next = computeRemainingMs(deadlineRef.current, Date.now());
        remainingRef.current = next;
        setState((prev) => (prev.remainingMs === next ? prev : { ...prev, remainingMs: next }));
        const parts = splitCountdown(next, resolvedFormat);
        tickCbRef.current?.(parts);
        if (next === 0 && !finishedFiredRef.current) {
          finishedFiredRef.current = true;
          finishCbRef.current?.();
        }
        return next;
      };

      // Immediately catch up after returning on screen / tab focus
      const initialNext = syncNow();
      if (initialNext === 0) return;

      if (showMilliseconds) {
        let rafId = 0;
        const loop = () => {
          const left = syncNow();
          if (left > 0) {
            rafId = requestAnimationFrame(loop);
          }
        };
        rafId = requestAnimationFrame(loop);
        return () => {
          if (rafId) cancelAnimationFrame(rafId);
        };
      }

      const id = window.setInterval(() => {
        const left = syncNow();
        if (left === 0) window.clearInterval(id);
      }, 1000);
      return () => window.clearInterval(id);
    }, [shouldTick, showMilliseconds, resolvedFormat]);

    const parts = splitCountdown(remainingMs, resolvedFormat);
    const segments = formatCountdownSegments(parts, resolvedFormat, showMilliseconds, msDigits);
    const labels: CountdownLabels = { ...DEFAULT_LABELS, ...labelsProp };
    const showLabels = showLabelsProp ?? variant === 'tiles';

    return (
      <span
        ref={composedRef}
        role="timer"
        data-slot="countdown"
        data-variant={variant}
        data-size={size}
        data-paused={paused ? '' : undefined}
        data-finished={finished ? '' : undefined}
        data-no-labels={!showLabels ? '' : undefined}
        className={cn('aui-dd aui-cd', className)}
        {...props}
      >
        {title != null ? <span className="aui-cd-title">{title}</span> : null}
        {finished && finishedText != null ? (
          <span className="aui-cd-row">{finishedText}</span>
        ) : render ? (
          <span className="aui-cd-row">{render(parts)}</span>
        ) : (
          <span className="aui-cd-row">
            {prefix != null ? <span className="aui-cd-affix">{prefix}</span> : null}
            {segments.map((seg, idx) => (
              <React.Fragment key={seg.key}>
                {idx > 0 ? (
                  <span className="aui-cd-sep" aria-hidden="true">
                    {seg.key === 'milliseconds' ? '.' : separator}
                  </span>
                ) : null}
                <span className="aui-cd-group">
                  <span
                    className={variant === 'tiles' ? 'aui-cd-tile' : 'aui-cd-val'}
                    data-unit={seg.key}
                  >
                    {seg.value}
                  </span>
                  {showLabels ? (
                    <span className="aui-cd-unit-label">{labels[seg.key as CountdownUnitKey]}</span>
                  ) : null}
                </span>
              </React.Fragment>
            ))}
            {suffix != null ? <span className="aui-cd-affix">{suffix}</span> : null}
          </span>
        )}
      </span>
    );
  },
);
Countdown.displayName = 'Countdown';
