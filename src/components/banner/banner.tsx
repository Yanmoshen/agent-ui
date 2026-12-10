import * as React from 'react';
import { cn } from '../../lib/cn';
import { Collapse } from '../../lib/collapse';
import { useControllableState } from '../../lib/use-controllable-state';
import { CloseButton } from '../close-button/close-button';

export type BannerVariant = 'foil' | 'warning' | 'promo';

export interface BannerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /**
   * `foil` (default): gold-foil announcement with a sheen on hover. `warning`: orange diagonal
   * stripes for maintenance notices. `promo`: a dark strip with gold text for offers.
   */
  variant?: BannerVariant;
  /** Leading icon (15px). */
  icon?: React.ReactNode;
  /** Show an × that collapses the banner. */
  dismissible?: boolean;
  /** Name of the × button. Defaults to "Dismiss". */
  dismissLabel?: string;
  /** Controlled visibility. */
  open?: boolean;
  /** Uncontrolled initial visibility. Defaults to true. */
  defaultOpen?: boolean;
  /** Called with false when dismissed. */
  onOpenChange?: (open: boolean) => void;
  /** Accessible name of the region. Defaults to "Notice". */
  label?: string;
}

/**
 * A full-width strip for the top of a page. Put text, a `BannerLink` and a `Countdown`
 * inside. Dismissing collapses its height smoothly, so the page below glides up instead
 * of jumping.
 */
export const Banner = React.forwardRef<HTMLDivElement, BannerProps>(
  (
    {
      variant = 'foil',
      icon,
      dismissible = false,
      dismissLabel = 'Dismiss',
      open: openProp,
      defaultOpen = true,
      onOpenChange,
      label = 'Notice',
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const [open, setOpen] = useControllableState({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
    });
    return (
      <Collapse ref={ref} open={open} className={className} style={style}>
        <div
          role="region"
          aria-label={label}
          data-variant={variant}
          className="aui-banner"
          {...props}
        >
          <div className="aui-banner-body">
            {icon != null ? (
              <span className="aui-banner-icon" aria-hidden="true">
                {icon}
              </span>
            ) : null}
            {children}
          </div>
          {dismissible ? (
            <CloseButton
              shape="square"
              size="sm"
              aria-label={dismissLabel}
              onClick={() => setOpen(false)}
            />
          ) : null}
        </div>
      </Collapse>
    );
  },
);
Banner.displayName = 'Banner';

export interface BannerLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Hide the trailing arrow. */
  noArrow?: boolean;
}

/** A bold inline link for a Banner; its arrow nudges right on hover. */
export const BannerLink = React.forwardRef<HTMLAnchorElement, BannerLinkProps>(
  ({ className, children, noArrow = false, ...props }, ref) => (
    <a ref={ref} className={cn('aui-banner-link focus-ring', className)} {...props}>
      {children}
      {noArrow ? null : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      )}
    </a>
  ),
);
BannerLink.displayName = 'BannerLink';

export interface CountdownProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** End time (a Date or epoch ms). */
  to?: Date | number;
  /** Or: seconds left, counted from mount. Used when `to` is not given. */
  seconds?: number;
  /** Called once when it reaches zero. */
  onComplete?: () => void;
  /** Show a days unit in front when more than 24 hours are left. Defaults to false (hours grow). */
  showDays?: boolean;
}

function split(left: number, showDays: boolean) {
  const s = Math.max(0, Math.floor(left));
  const days = Math.floor(s / 86400);
  const hours = showDays ? Math.floor(s / 3600) % 24 : Math.floor(s / 3600);
  const parts = [hours, Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0'));
  return showDays && days > 0 ? [String(days), ...parts] : parts;
}

/** One digit group. It remembers whether it mounted with the countdown (no tick) or later (tick). */
function Unit({ value, initial }: { value: string; initial: boolean }) {
  const [tick] = React.useState(!initial);
  return (
    <span className="aui-countdown-unit" data-tick={tick ? '' : undefined}>
      {value}
    </span>
  );
}

/**
 * A hh:mm:ss countdown in tabular figures. Each group that changes ticks down into place;
 * the others stay still. Updates once a second with a timer (no animation loop) and stops at
 * zero. `role="timer"`, so screen readers do not announce every second.
 */
export const Countdown = React.forwardRef<HTMLSpanElement, CountdownProps>(
  ({ to, seconds = 0, onComplete, showDays = false, className, ...props }, ref) => {
    const [seededEnd] = React.useState(() => Date.now() + seconds * 1000);
    const end = to != null ? +to : seededEnd;
    const [left, setLeft] = React.useState(() => Math.ceil((end - Date.now()) / 1000));
    // groups present on the first render appear without a tick; later changes tick
    const [running, setRunning] = React.useState(false);
    const done = React.useRef(onComplete);
    React.useLayoutEffect(() => {
      done.current = onComplete;
    });
    React.useEffect(() => {
      const tick = () => {
        const next = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        setRunning(true);
        setLeft(next);
        if (next === 0) {
          clearInterval(id);
          done.current?.();
        }
      };
      const id = setInterval(tick, 1000);
      return () => clearInterval(id);
    }, [end]);
    const parts = split(left, showDays);
    const initial = !running;
    return (
      <span ref={ref} role="timer" className={cn('aui-countdown', className)} {...props}>
        {parts.map((p, i) => (
          <React.Fragment key={i}>
            {i > 0 ? <span aria-hidden="true">:</span> : null}
            <Unit key={`${i}-${p}`} value={p} initial={initial} />
          </React.Fragment>
        ))}
      </span>
    );
  },
);
Countdown.displayName = 'Countdown';
