import * as React from 'react';
import { cn } from '../../lib/cn';
import { Spinner } from '../spinner/spinner';

export interface LoadingOverlayProps extends React.HTMLAttributes<HTMLDivElement> {
  /** True while the content is refreshing. */
  loading: boolean;
  /** Wait this long (ms) before showing the overlay, so fast requests never flash it. Defaults to 300. */
  delay?: number;
  /** Text under the spinner. Defaults to "Loading…". */
  label?: React.ReactNode;
  /** Show the time since loading began under the label. */
  showElapsed?: boolean;
  /** Formats the elapsed time. Defaults to one decimal of seconds, e.g. "1.4 s". */
  formatElapsed?: (ms: number) => string;
  /** Class for the overlay layer. */
  overlayClassName?: string;
}

const defaultFormat = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/**
 * Wraps a region and, while `loading`, covers only that region with a frosted, translucent
 * layer holding a spinner and a label. The content underneath stays where it is. The overlay
 * waits `delay` ms first, so quick refreshes never flash it. The region gets `aria-busy`.
 */
export const LoadingOverlay = React.forwardRef<HTMLDivElement, LoadingOverlayProps>(
  (
    {
      loading,
      delay = 300,
      label = 'Loading…',
      showElapsed = false,
      formatElapsed = defaultFormat,
      overlayClassName,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const [shown, setShown] = React.useState(false);
    const [elapsed, setElapsed] = React.useState(0);

    React.useEffect(() => {
      if (!loading) {
        const t = setTimeout(() => setShown(false), 0);
        return () => clearTimeout(t);
      }
      const start = Date.now();
      let tick: ReturnType<typeof setInterval> | undefined;
      const show = setTimeout(() => {
        setElapsed(Date.now() - start);
        setShown(true);
        // elapsed text only: a 10 Hz timer while the overlay is up, nothing when idle
        if (showElapsed) tick = setInterval(() => setElapsed(Date.now() - start), 100);
      }, delay);
      return () => {
        clearTimeout(show);
        clearInterval(tick);
      };
    }, [loading, delay, showElapsed]);

    const visible = loading && shown;
    return (
      <div ref={ref} aria-busy={loading} className={cn('aui-lo-host', className)} {...props}>
        {children}
        <div
          className={cn('aui-lo', overlayClassName)}
          data-state={visible ? 'visible' : 'hidden'}
          role="status"
          aria-live="polite"
        >
          <div className="aui-lo-card">
            <Spinner size={30} />
            <span className="aui-lo-label">{label}</span>
            {showElapsed ? <span className="aui-lo-time">{formatElapsed(elapsed)}</span> : null}
          </div>
        </div>
      </div>
    );
  },
);
LoadingOverlay.displayName = 'LoadingOverlay';
