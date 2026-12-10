import * as React from 'react';
import { cn } from '../../lib/cn';

export type EmptyIllustrationKind = 'empty' | 'search' | 'locked' | 'offline';

export interface EmptyIllustrationProps extends Omit<React.SVGProps<SVGSVGElement>, 'ref'> {
  kind: EmptyIllustrationKind;
  /** Draw the strokes in on mount. Defaults to true. */
  draw?: boolean;
  /** The twinkling sparkle next to the empty glass (the only idle loop). Defaults to true. */
  sparkle?: boolean;
}

/**
 * The four line illustrations from the prototype, stroked with the foil gradient (the
 * gradient id is unique per instance). They draw themselves in on mount, and move a little
 * when their EmptyState is hovered: the glass tilts, the magnifier searches, the shackle
 * jiggles, the cloud floats.
 */
export function EmptyIllustration({
  kind,
  draw = true,
  sparkle = true,
  className,
  ...props
}: EmptyIllustrationProps) {
  const id = `aui-ill-${React.useId().replace(/[^\w-]/g, '')}`;
  const s = { className: 'aui-ill-s', stroke: `url(#${id})`, pathLength: 1 };
  return (
    <svg
      viewBox="0 0 132 104"
      aria-hidden="true"
      focusable="false"
      data-draw={draw ? '' : undefined}
      className={cn('aui-empty-ill', className)}
      {...props}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--aui-ill-1)' }} />
          <stop offset="1" style={{ stopColor: 'var(--aui-ill-2)' }} />
        </linearGradient>
      </defs>
      {kind === 'empty' ? (
        <>
          <ellipse className="aui-ill-ground" cx="66" cy="94" rx="30" ry="4" />
          <g data-part="glass">
            <path {...s} d="M48 18h36c0 24-7 36-18 38-11-2-18-14-18-38z" />
            <path {...s} d="M66 56v22M54 80h24" />
            <path className="aui-ill-s3" d="M52 34h28" />
          </g>
          {sparkle ? (
            <path
              {...s}
              className="aui-ill-s aui-ill-sparkle"
              d="M96 14l1.6 4.4L102 20l-4.4 1.6L96 26l-1.6-4.4L90 20l4.4-1.6z"
            />
          ) : null}
        </>
      ) : null}
      {kind === 'search' ? (
        <>
          <ellipse className="aui-ill-ground" cx="66" cy="94" rx="34" ry="4" />
          <path className="aui-ill-s2" pathLength={1} d="M30 30h46M30 44h32M30 58h40M30 72h24" />
          <g data-part="magnifier">
            <circle {...s} cx="78" cy="50" r="15" />
            <path {...s} d="M89 61l12 12" />
          </g>
        </>
      ) : null}
      {kind === 'locked' ? (
        <>
          <ellipse className="aui-ill-ground" cx="66" cy="94" rx="28" ry="4" />
          <g data-part="shackle">
            <path {...s} d="M54 46v-10a12 12 0 0 1 24 0v10" />
          </g>
          <rect {...s} x="46" y="46" width="40" height="34" rx="7" />
          <path {...s} d="M66 58v8" />
          <circle {...s} cx="66" cy="57" r="2.5" />
        </>
      ) : null}
      {kind === 'offline' ? (
        <>
          <ellipse className="aui-ill-ground" cx="66" cy="94" rx="32" ry="4" />
          <g data-part="cloud">
            <path {...s} d="M44 74h44a14 14 0 0 0 0-28 18 18 0 0 0-34-5 13 13 0 0 0-10 33z" />
          </g>
          <path className="aui-ill-s2" pathLength={1} d="M40 24l52 56" />
        </>
      ) : null}
    </svg>
  );
}

export interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** A built-in illustration, or any node (e.g. your own SVG). */
  illustration?: EmptyIllustrationKind | React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Buttons, centred under the text. */
  actions?: React.ReactNode;
  /** The empty glass's twinkling sparkle. Defaults to true. */
  sparkle?: boolean;
}

const KINDS: readonly string[] = ['empty', 'search', 'locked', 'offline'];

/**
 * What to show when there is nothing to show: a line illustration, a title, a short
 * explanation and the next step. Change `key` to replay the draw-in when switching states.
 */
export const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(
  (
    { illustration = 'empty', title, description, actions, sparkle = true, className, ...props },
    ref,
  ) => (
    <div ref={ref} className={cn('aui-empty', className)} {...props}>
      {typeof illustration === 'string' && KINDS.includes(illustration) ? (
        <EmptyIllustration kind={illustration as EmptyIllustrationKind} sparkle={sparkle} />
      ) : (
        illustration
      )}
      <div className="aui-empty-text">
        <h3 className="aui-empty-title">{title}</h3>
        {description != null ? <p className="aui-empty-desc">{description}</p> : null}
        {actions != null ? <div className="aui-empty-actions">{actions}</div> : null}
      </div>
    </div>
  ),
);
EmptyState.displayName = 'EmptyState';
