import * as React from 'react';
import { cn } from '../../lib/cn';
import { prefersReducedMotion, useComposedRefs } from '../../lib/compose-refs';
import {
  resolveScroller,
  scrollProgressOf,
  scrollTopOf,
  setScrollTop,
  useScrollListener,
  type ScrollTarget,
} from '../../lib/scroll-target';

export interface BackToTopProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> {
  /**
   * The scroll container (a ref) or the window (default). With a container, the button is
   * absolutely positioned: render it next to the container inside a `position: relative`
   * wrapper. With the window, it is fixed to the bottom right of the viewport.
   */
  target?: ScrollTarget;
  /** How far the target must be scrolled before the balloon appears, in px. Defaults to 120. */
  threshold?: number;
  /** How long the trip back to the top takes, in ms. Defaults to 700. */
  duration?: number;
  /** Let the balloon sway gently while idle. Defaults to true. */
  sway?: boolean;
  /** Accessible name. Defaults to "Back to top". */
  label?: string;
  /** Called once the target is back at the top. */
  onReturn?: () => void;
}

type Phase = 'idle' | 'lift' | 'gone' | 'down' | 'land';

const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/**
 * A gold balloon tied to a small weight. It grows as the reader goes further down. Clicking
 * it breaks it free: it floats up out of view while the target scrolls back to the top in
 * step with it, then a small balloon drifts down, bounces once and ties itself back on.
 */
export const BackToTop = React.forwardRef<HTMLButtonElement, BackToTopProps>(
  (
    {
      target,
      threshold = 120,
      duration = 700,
      sway = true,
      label = 'Back to top',
      onReturn,
      className,
      style,
      onClick,
      ...props
    },
    ref,
  ) => {
    const btnRef = React.useRef<HTMLButtonElement>(null);
    const composed = useComposedRefs(ref, btnRef);
    const [visible, setVisible] = React.useState(false);
    const [phase, setPhase] = React.useState<Phase>('idle');
    const busy = React.useRef(false);
    const visibleRef = React.useRef(false);
    const uid = React.useId().replace(/:/g, '');
    const fixed = target === undefined || target === 'window';

    const sync = (s: NonNullable<ReturnType<typeof resolveScroller>>) => {
      btnRef.current?.style.setProperty('--aui-p', scrollProgressOf(s).toFixed(3));
      if (busy.current) return;
      const show = scrollTopOf(s) > threshold;
      if (show !== visibleRef.current) {
        visibleRef.current = show;
        setVisible(show);
      }
    };
    useScrollListener(target, sync);

    /** Scroll to 0 along our own curve, so the page moves with the balloon. */
    const scrollHome = (s: NonNullable<ReturnType<typeof resolveScroller>>, ms: number) =>
      new Promise<void>((resolve) => {
        const y0 = scrollTopOf(s);
        if (y0 <= 0) return resolve();
        const t0 = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - t0) / ms);
          const k = t < 0.15 ? 0 : inOut((t - 0.15) / 0.85);
          setScrollTop(s, y0 * (1 - k));
          if (t < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      });

    const launch = async () => {
      const s = resolveScroller(target);
      const btn = btnRef.current;
      if (!s || !btn || busy.current || !visibleRef.current) return;
      if (prefersReducedMotion()) {
        setScrollTop(s, 0);
        onReturn?.();
        return;
      }
      busy.current = true;
      try {
        // how far up the balloon must float to leave the view
        const top = fixed ? btn.getBoundingClientRect().top : btn.offsetTop;
        btn.style.setProperty('--aui-btt-d', `${Math.round(top + 150)}px`);
        btn.style.setProperty('--aui-btt-ms', `${duration}ms`);
        setPhase('lift');
        await scrollHome(s, duration);
        setPhase('gone');
        await sleep(140);
        setPhase('down');
        await sleep(duration * 1.5);
        setPhase('land');
        await sleep(420);
        onReturn?.();
      } finally {
        setPhase('idle');
        busy.current = false;
        sync(s);
      }
    };

    return (
      <button
        ref={composed}
        type="button"
        aria-label={label}
        tabIndex={visible ? undefined : -1}
        aria-hidden={visible ? undefined : true}
        data-state={visible ? 'visible' : 'hidden'}
        data-phase={phase === 'idle' ? undefined : phase}
        data-sway={sway ? '' : undefined}
        data-fixed={fixed ? '' : undefined}
        className={cn('aui-btt', className)}
        style={style}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented) void launch();
        }}
        {...props}
      >
        <svg viewBox="0 0 44 112" aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}b`} cx=".36" cy=".3" r=".78">
              <stop offset="0" stopColor="#FFF6D8" />
              <stop offset=".22" stopColor="#F6DA8C" />
              <stop offset=".5" stopColor="#E3B24A" />
              <stop offset=".8" stopColor="#B9861E" />
              <stop offset="1" stopColor="#8F6410" />
            </radialGradient>
            <linearGradient id={`${uid}w`} x1="0" x2="1" y1="0" y2=".5">
              <stop offset="0" stopColor="#F9E3A3" />
              <stop offset=".35" stopColor="#E8BC55" />
              <stop offset=".6" stopColor="#C99426" />
              <stop offset="1" stopColor="#F0D48A" />
            </linearGradient>
          </defs>
          <g className="aui-btt-fly">
            <g className="aui-btt-bal">
              <path
                d="M22 47c-6 9 6 17 0 27s-3 20 0 30"
                stroke="#B9861E"
                strokeWidth="1.1"
                fill="none"
                strokeLinecap="round"
              />
              <g className="aui-btt-bl">
                <path
                  d="M22 1C11 1 3 9.5 3 21c0 12 9.5 21.5 17 23.5h4C31.5 42.5 41 33 41 21 41 9.5 33 1 22 1z"
                  fill={`url(#${uid}b)`}
                />
                <path d="M19.5 44.5l-2 3h9l-2-3z" fill="#B9861E" />
                <ellipse
                  cx="14"
                  cy="13"
                  rx="4.2"
                  ry="6.5"
                  fill="#FFFBEC"
                  opacity=".55"
                  transform="rotate(28 14 13)"
                />
                <ellipse
                  cx="31"
                  cy="30"
                  rx="2"
                  ry="3.4"
                  fill="#FFF3CC"
                  opacity=".25"
                  transform="rotate(-30 31 30)"
                />
              </g>
            </g>
          </g>
          <g className="aui-btt-wt">
            <path d="M15 104h14l2 7H13z" fill={`url(#${uid}w)`} />
            <path d="M18 104c0-3 8-3 8 0" stroke="#B9861E" strokeWidth="1.2" fill="none" />
          </g>
        </svg>
      </button>
    );
  },
);
BackToTop.displayName = 'BackToTop';
