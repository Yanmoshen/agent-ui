import * as React from 'react';
import { cn } from '../../lib/cn';
import { Collapse } from '../../lib/collapse';
import { Button } from '../button/button';
import { CopyButton } from '../copy-button/copy-button';
import { Spinner } from '../spinner/spinner';

export interface ErrorFallbackProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** The error that was caught. Its stack (or message) fills the details panel and the copy. */
  error?: unknown;
  /**
   * Retry. Return a promise to show a spinner until it settles. Inside an ErrorBoundary this
   * is wired to the boundary's reset.
   */
  onRetry?: () => void | Promise<unknown>;
  /**
   * `block` (default): icon tile, title, description, Retry, Copy error and a details panel.
   * `inline`: one compact line with a retry link, for small widgets.
   */
  variant?: 'block' | 'inline';
  /** Block: the headline. Inline: the name of the region, e.g. "Recent activity". */
  title?: React.ReactNode;
  /** Block: the line under the title. Inline: the short failure message. */
  description?: React.ReactNode;
  /** Text for the details panel and the copy, instead of the error's stack. */
  details?: string;
  retryLabel?: React.ReactNode;
  /** Inline: the message while retrying. Defaults to "Retrying…". */
  retryingLabel?: React.ReactNode;
  copyLabel?: string;
  copiedLabel?: string;
  detailsLabel?: React.ReactNode;
}

function describe(error: unknown): string {
  if (error instanceof Error) return error.stack || `${error.name}: ${error.message}`;
  if (error == null) return '';
  return typeof error === 'string' ? error : JSON.stringify(error, null, 2);
}

const RefreshIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
  </svg>
);

/**
 * What to render in place of a region that failed: only that region is replaced, the rest
 * of the page keeps working. The tile shakes once on mount; Retry shows a spinner while it
 * runs; Copy error uses CopyButton; the details panel opens with a smooth height animation
 * and shows the stack in mono.
 */
export const ErrorFallback = React.forwardRef<HTMLDivElement, ErrorFallbackProps>(
  (
    {
      error,
      onRetry,
      variant = 'block',
      title,
      description,
      details,
      retryLabel = 'Retry',
      retryingLabel = 'Retrying…',
      copyLabel = 'Copy error',
      copiedLabel = 'Copied',
      detailsLabel = 'Error details',
      className,
      ...props
    },
    ref,
  ) => {
    const [retrying, setRetrying] = React.useState(false);
    const [open, setOpen] = React.useState(false);
    const panelId = React.useId();
    const text = details ?? describe(error);
    const [first, ...rest] = text.split('\n');

    const retry = async () => {
      if (retrying) return;
      const result = onRetry?.();
      if (result && typeof (result as Promise<unknown>).then === 'function') {
        setRetrying(true);
        try {
          await result;
        } finally {
          setRetrying(false);
        }
      }
    };

    if (variant === 'inline') {
      return (
        <div ref={ref} role="alert" className={cn('aui-ef-inline', className)} {...props}>
          {title != null ? <strong className="aui-ef-title">{title}</strong> : null}
          <span className="aui-ef-msg">
            {retrying ? (
              <Spinner size={14} />
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7.5v5.5M12 16.5v.01" />
              </svg>
            )}
            {retrying ? retryingLabel : (description ?? 'Failed to load')}
          </span>
          {onRetry && !retrying ? (
            <button type="button" className="aui-ef-link focus-ring" onClick={() => void retry()}>
              {retryLabel}
            </button>
          ) : null}
        </div>
      );
    }

    return (
      <div ref={ref} role="alert" className={cn('aui-ef', className)} {...props}>
        <div className="aui-ef-head">
          <span className="aui-ef-tile" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3.8 2.8 19.5h18.4L12 3.8z" />
              <path d="M12 10v4.5M12 17.2v.01" />
            </svg>
          </span>
          <div>
            <strong className="aui-ef-title">{title ?? 'This part did not load'}</strong>
            <p className="aui-ef-desc">{description ?? 'The rest of the page is not affected.'}</p>
          </div>
        </div>
        <div className="aui-ef-actions">
          {onRetry ? (
            <Button
              size="sm"
              icon={<RefreshIcon />}
              loading={retrying}
              onClick={() => void retry()}
            >
              {retryLabel}
            </Button>
          ) : null}
          {text ? <CopyButton value={text} label={copyLabel} copiedLabel={copiedLabel} /> : null}
          {text ? (
            <button
              type="button"
              className="aui-ef-toggle focus-ring"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen((o) => !o)}
            >
              {detailsLabel}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          ) : null}
        </div>
        {text ? (
          <Collapse open={open} id={panelId} className="aui-ef-details">
            <pre className="aui-ef-stack">
              <em>{first}</em>
              {rest.length ? `\n${rest.join('\n')}` : null}
            </pre>
          </Collapse>
        ) : null}
      </div>
    );
  },
);
ErrorFallback.displayName = 'ErrorFallback';

export interface ErrorBoundaryFallbackProps {
  error: unknown;
  /** Runs the boundary's `onReset`, then renders the children again. */
  reset: () => Promise<void>;
}

export interface ErrorBoundaryProps {
  children?: React.ReactNode;
  /** What to show on error. Defaults to `<ErrorFallback>` with `fallbackProps`. */
  fallback?: React.ReactNode | ((props: ErrorBoundaryFallbackProps) => React.ReactNode);
  /** Props for the default ErrorFallback (labels, variant…). */
  fallbackProps?: Omit<ErrorFallbackProps, 'error' | 'onRetry'>;
  /** Called with the error and React's component stack. */
  onError?: (error: unknown, info: React.ErrorInfo) => void;
  /** Runs before re-rendering on Retry (e.g. refetch). A promise keeps Retry spinning. */
  onReset?: () => void | Promise<unknown>;
  /** When any of these change while showing the fallback, the boundary resets itself. */
  resetKeys?: readonly unknown[];
}

interface ErrorBoundaryState {
  error: unknown;
  failed: boolean;
}

/**
 * Catches render errors in its children and shows a fallback in their place only, so the
 * rest of the page keeps working. Retry runs `onReset` and renders the children again.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null, failed: false };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error, failed: true };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    this.props.onError?.(error, info);
  }

  componentDidUpdate(prev: ErrorBoundaryProps) {
    const a = prev.resetKeys;
    const b = this.props.resetKeys;
    if (
      this.state.failed &&
      a !== b &&
      (a?.length !== b?.length || (a ?? []).some((k, i) => !Object.is(k, b?.[i])))
    ) {
      this.setState({ error: null, failed: false });
    }
  }

  reset = async () => {
    await this.props.onReset?.();
    this.setState({ error: null, failed: false });
  };

  render() {
    if (!this.state.failed) return this.props.children;
    const { fallback, fallbackProps } = this.props;
    if (typeof fallback === 'function')
      return fallback({ error: this.state.error, reset: this.reset });
    if (fallback !== undefined) return fallback;
    return <ErrorFallback {...fallbackProps} error={this.state.error} onRetry={this.reset} />;
  }
}
