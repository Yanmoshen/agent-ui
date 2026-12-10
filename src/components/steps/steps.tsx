import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import { Spinner } from '../spinner/spinner';

export interface StepItem {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Vertical timeline only: a time stamp or note on the right. */
  meta?: React.ReactNode;
}

export type StepStatus = 'done' | 'current' | 'upcoming';

export interface StepsLabels {
  /** Accessible status text appended to each step. */
  status: (status: StepStatus) => string;
  /** Accessible name of a done step that can be clicked, e.g. "go back to Profile". */
  goBack: (title: string) => string;
}

const defaultLabels: StepsLabels = {
  status: (s) => (s === 'done' ? 'completed' : s === 'current' ? 'current' : 'not started'),
  goBack: (t) => `Go back to ${t}`,
};

export interface StepsProps extends Omit<React.HTMLAttributes<HTMLOListElement>, 'onChange'> {
  items: readonly StepItem[];
  /**
   * Controlled current step, 0-based. Steps before it are done; `items.length` means all
   * done.
   */
  value?: number;
  /** Uncontrolled initial step. Defaults to 0. */
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** `horizontal` (default): nodes on a track. `vertical`: a timeline (e.g. shipping). */
  orientation?: 'horizontal' | 'vertical';
  /** Clicking a done step goes back to it (horizontal). Defaults to true. */
  clickable?: boolean;
  labels?: Partial<StepsLabels>;
}

const Check = () => (
  <svg className="aui-steps-check" viewBox="0 0 24 24">
    <path pathLength={1} d="M5 12.5l4.5 4.5L19 7" />
  </svg>
);

const textOf = (n: React.ReactNode) =>
  typeof n === 'string' || typeof n === 'number' ? String(n) : '';

/**
 * Steps. Horizontal: the track fills with the deep gradient (pale on the left, deep on the
 * right, through a registered `--aui-sp`), done nodes turn to foil with a drawn check, and
 * the current node pops when it arrives. Clicking a done step goes back. Vertical: a
 * timeline with a spinning ring on the current row.
 */
export const Steps = React.forwardRef<HTMLOListElement, StepsProps>(
  (
    {
      items,
      value: valueProp,
      defaultValue = 0,
      onValueChange,
      orientation = 'horizontal',
      clickable = true,
      labels: labelsProp,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const labels = { ...defaultLabels, ...labelsProp };
    const [value, setValue] = useControllableState({
      value: valueProp,
      defaultValue,
      onChange: onValueChange,
    });
    const n = items.length;
    // count arrivals, so the current node pops when it changes (not on first render)
    const [seen, setSeen] = React.useState(value);
    const [arrivals, setArrivals] = React.useState(0);
    if (seen !== value) {
      setSeen(value);
      setArrivals((a) => a + 1);
    }
    const status = (i: number): StepStatus =>
      i < value ? 'done' : i === value ? 'current' : 'upcoming';

    if (orientation === 'vertical') {
      return (
        <ol
          ref={ref}
          data-orientation="vertical"
          className={cn('aui-steps aui-steps-v', className)}
          style={style}
          {...props}
        >
          {items.map((item, i) => {
            const s = status(i);
            return (
              <li
                key={i}
                data-status={s}
                aria-current={s === 'current' ? 'step' : undefined}
                className="aui-steps-row"
              >
                <span className="aui-steps-dot" aria-hidden="true">
                  {s === 'done' ? <Check /> : s === 'current' ? <Spinner size={22} /> : null}
                </span>
                <span className="min-w-0">
                  <b>{item.title}</b>
                  {item.description != null ? <small>{item.description}</small> : null}
                  <span className="sr-only">, {labels.status(s)}</span>
                </span>
                <em>{item.meta}</em>
              </li>
            );
          })}
        </ol>
      );
    }

    const fill = n > 1 ? Math.min(value, n - 1) / (n - 1) : value > 0 ? 1 : 0;
    return (
      <ol
        ref={ref}
        data-orientation="horizontal"
        className={cn('aui-steps aui-steps-h', className)}
        style={
          {
            '--aui-sp': fill,
            '--aui-steps-n': n,
            gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`,
            ...style,
          } as React.CSSProperties
        }
        {...props}
      >
        <span className="aui-steps-track" aria-hidden="true" />
        {items.map((item, i) => {
          const s = status(i);
          const canGo = clickable && s === 'done';
          const body = (
            <>
              <span
                key={s === 'current' ? `c${arrivals}` : s}
                className="aui-steps-node"
                data-arrive={s === 'current' && arrivals > 0 ? '' : undefined}
                aria-hidden="true"
              >
                <span className="aui-steps-num">{i + 1}</span>
                <Check />
              </span>
              <span className="aui-steps-text">
                <b>{item.title}</b>
                {item.description != null ? <span>{item.description}</span> : null}
              </span>
            </>
          );
          return (
            <li
              key={i}
              data-status={s}
              aria-current={s === 'current' ? 'step' : undefined}
              className="aui-steps-step"
            >
              {canGo ? (
                <button
                  type="button"
                  className="aui-steps-hit"
                  aria-label={labels.goBack(textOf(item.title))}
                  onClick={() => setValue(i)}
                >
                  {body}
                </button>
              ) : (
                <div className="aui-steps-hit">
                  {body}
                  <span className="sr-only">, {labels.status(s)}</span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    );
  },
);
Steps.displayName = 'Steps';
