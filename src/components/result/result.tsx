import * as React from 'react';
import { cn } from '../../lib/cn';
import { Spinner } from '../spinner/spinner';

export type ResultStatus = 'success' | 'error' | 'pending' | '404';

export interface ResultStep {
  label: React.ReactNode;
  /** done: foil node with a check. current: a small comet. todo: a faint clock. */
  state: 'done' | 'current' | 'todo';
  /** Right-aligned note in mono, e.g. a time or "in progress". */
  meta?: React.ReactNode;
}

export interface ResultMetaItem {
  label: React.ReactNode;
  value: React.ReactNode;
}

export interface ResultProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /**
   * success: a foil medallion pops, the check draws, a ripple and one burst of gold confetti.
   * error: a red medallion that shakes. pending: an hourglass inside a comet ring.
   * 404: big foil digits that drop in and tilt on hover.
   */
  status: ResultStatus;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Label/value rows in a sunken box (mono values), e.g. a reference number. */
  meta?: ResultMetaItem[];
  /** For error: what to fix, each with a red ×. */
  reasons?: React.ReactNode[];
  /** For pending: a timeline whose nodes are icons (check, comet, clock). */
  steps?: ResultStep[];
  /** Any extra content between the text and the actions. */
  extra?: React.ReactNode;
  /** Buttons, centred at the bottom. */
  actions?: React.ReactNode;
  /** The digits shown for status 404. Defaults to "404". */
  code?: string;
  /** Turn off the success confetti. */
  confetti?: boolean;
}

const CONFETTI_COLORS = ['#F9E3A3', '#E8BC55', '#C99426', '#F7E09E', '#FFFFFF', '#B9861E'];

/** 26 pieces flung out in a ring, with fixed pseudo-random spread (same on every render). */
function Confetti() {
  const pieces = [];
  for (let i = 0; i < 26; i++) {
    const j = ((i * 47) % 26) / 26;
    const k = ((i * 29 + 7) % 26) / 26;
    const a = (i / 26) * Math.PI * 2 + j * 0.3;
    const d = 46 + k * 46;
    pieces.push(
      <i
        key={i}
        className="aui-confetti"
        style={
          {
            '--aui-x': `${(Math.cos(a) * d).toFixed(1)}px`,
            '--aui-y': `${(Math.sin(a) * d * 0.8 - 10).toFixed(1)}px`,
            '--aui-r': `${Math.round(j * 540 - 270)}deg`,
            '--aui-c': CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            animationDelay: `${(0.2 + k * 0.08).toFixed(2)}s`,
          } as React.CSSProperties
        }
      />,
    );
  }
  return <>{pieces}</>;
}

const Stroke = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

/**
 * A full-card outcome: success, error, pending or 404. The medallion animates once on
 * mount and the text block rises in with a short stagger; change `key` to replay.
 */
export const Result = React.forwardRef<HTMLDivElement, ResultProps>(
  (
    {
      status,
      title,
      description,
      meta,
      reasons,
      steps,
      extra,
      actions,
      code = '404',
      confetti = true,
      className,
      ...props
    },
    ref,
  ) => (
    <div ref={ref} data-status={status} className={cn('aui-result', className)} {...props}>
      {status === '404' ? (
        <div className="aui-result-code" role="img" aria-label={code}>
          {code.split('').map((ch, i) => (
            <span key={i} aria-hidden="true" style={{ animationDelay: `${i * 0.08}s` }}>
              {ch}
            </span>
          ))}
        </div>
      ) : (
        <div className="aui-result-medal" aria-hidden="true">
          <span className="aui-result-disc" />
          {status === 'success' && confetti ? <Confetti /> : null}
          {status === 'success' ? (
            <Stroke className="aui-result-mark">
              <path pathLength={1} d="M5 12.5l4.5 4.5L19 7" />
            </Stroke>
          ) : null}
          {status === 'error' ? (
            <Stroke className="aui-result-mark">
              <path pathLength={1} d="M7 7l10 10M17 7 7 17" />
            </Stroke>
          ) : null}
          {status === 'pending' ? (
            <>
              <Spinner className="aui-result-comet" size={64} />
              <Spinner className="aui-result-glass" variant="hourglass" size={30} />
            </>
          ) : null}
        </div>
      )}
      <div className="aui-result-body">
        <h3 className="aui-result-title">{title}</h3>
        {description != null ? <p className="aui-result-desc">{description}</p> : null}
        {meta && meta.length ? (
          <dl className="aui-result-meta">
            {meta.map((m, i) => (
              <div key={i}>
                <dt>{m.label}</dt>
                <dd>{m.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {reasons && reasons.length ? (
          <ul className="aui-result-reasons">
            {reasons.map((r, i) => (
              <li key={i}>
                <Stroke>
                  <path d="M6 6l12 12M18 6 6 18" />
                </Stroke>
                {r}
              </li>
            ))}
          </ul>
        ) : null}
        {steps && steps.length ? (
          <ol className="aui-result-timeline">
            {steps.map((s, i) => (
              <li
                key={i}
                data-state={s.state}
                aria-current={s.state === 'current' ? 'step' : undefined}
              >
                <span className="aui-result-node" aria-hidden="true">
                  {s.state === 'done' ? (
                    <Stroke>
                      <path d="M5 12.5l4.5 4.5L19 7" />
                    </Stroke>
                  ) : s.state === 'current' ? (
                    <Spinner size={20} />
                  ) : (
                    <Stroke>
                      <circle cx="12" cy="12" r="8" />
                      <path d="M12 8v4l2.5 1.5" />
                    </Stroke>
                  )}
                </span>
                <span className="aui-result-timeline-label">{s.label}</span>
                {s.meta != null ? <em>{s.meta}</em> : null}
              </li>
            ))}
          </ol>
        ) : null}
        {extra}
        {actions != null ? <div className="aui-result-actions">{actions}</div> : null}
      </div>
    </div>
  ),
);
Result.displayName = 'Result';
