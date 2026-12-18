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

export { Countdown, type CountdownProps } from '../countdown/countdown';
