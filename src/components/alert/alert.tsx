import * as React from 'react';
import { Collapse } from '../../lib/collapse';
import { useControllableState } from '../../lib/use-controllable-state';
import { CloseButton } from '../close-button/close-button';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger' | 'gold';

export interface AlertProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Tone: info (default), success, warning, danger or gold. Shown by the icon tile and tint. */
  tone?: AlertTone;
  /** Bold first line. */
  title?: React.ReactNode;
  /** Muted text under the title. `children` render here too. */
  description?: React.ReactNode;
  /** Buttons under the text, e.g. a solid and a ghost `Button size="sm"`. */
  actions?: React.ReactNode;
  /** Replace the tone's icon. Mark its strokes with `pathLength={1}` to keep the draw-in. */
  icon?: React.ReactNode;
  /** Single-line variant: smaller tile, title inline, no description block. */
  slim?: boolean;
  /** Show an × that collapses the alert. */
  dismissible?: boolean;
  /** Name of the × button. Defaults to "Dismiss". */
  dismissLabel?: string;
  /** Controlled visibility. */
  open?: boolean;
  /** Uncontrolled initial visibility. Defaults to true. */
  defaultOpen?: boolean;
  /** Called with false when dismissed. */
  onOpenChange?: (open: boolean) => void;
  /** Mount animation: drop in, draw the icon, sheen across gold. Defaults to true. */
  animateIn?: boolean;
  /** Delay before the mount animation, in ms, to stagger a stack of alerts. */
  delay?: number;
}

const d = (path: string) => <path pathLength={1} d={path} />;

/** The tone icons from the prototype; every stroke has pathLength=1 so it can draw in. */
export const alertIcons: Record<AlertTone, React.ReactNode> = {
  gold: (
    <>
      {d('M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z')}
      {d('M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z')}
    </>
  ),
  info: (
    <>
      <circle pathLength={1} cx="12" cy="12" r="9" />
      {d('M12 11v5.5')}
      {d('M12 7.6v.01')}
    </>
  ),
  success: d('M5 12.5l4.5 4.5L19 7'),
  warning: (
    <>
      {d('M12 3.8 2.8 19.5h18.4L12 3.8z')}
      {d('M12 10v4.5')}
      {d('M12 17.2v.01')}
    </>
  ),
  danger: (
    <>
      {d('M6 6l12 12')}
      {d('M18 6 6 18')}
    </>
  ),
};

/**
 * An inline message in five tones. Tone comes from a gradient icon tile and a tinted
 * background (never a coloured dot). On mount it drops in and its icon draws itself; the gold
 * tone gets one sheen. Dismissing collapses its height smoothly so the content below glides up.
 *
 * `role="alert"` for warning and danger (announced at once), `role="status"` otherwise.
 * Space a stack of alerts with margins (e.g. `className="mb-2"`), not a flex `gap`: a
 * collapsed alert drops its margin, but a gap would stay.
 */
export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  (
    {
      tone = 'info',
      title,
      description,
      actions,
      icon,
      slim = false,
      dismissible = false,
      dismissLabel = 'Dismiss',
      open: openProp,
      defaultOpen = true,
      onOpenChange,
      animateIn = true,
      delay,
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
    const body = description ?? children;
    return (
      <Collapse ref={ref} open={open} className={className} style={style}>
        <div
          role={tone === 'warning' || tone === 'danger' ? 'alert' : 'status'}
          data-tone={tone}
          data-slim={slim ? '' : undefined}
          data-animate={animateIn ? '' : undefined}
          className="aui-alert"
          style={delay ? ({ '--aui-alert-delay': `${delay}ms` } as React.CSSProperties) : undefined}
          {...props}
        >
          <span className="aui-alert-tile" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {icon ?? alertIcons[tone]}
            </svg>
          </span>
          <div className="aui-alert-text">
            {title != null ? <strong className="aui-alert-title">{title}</strong> : null}
            {!slim && body != null ? <div className="aui-alert-desc">{body}</div> : null}
            {slim && body != null ? <> {body}</> : null}
            {actions != null ? <div className="aui-alert-actions">{actions}</div> : null}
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
Alert.displayName = 'Alert';
