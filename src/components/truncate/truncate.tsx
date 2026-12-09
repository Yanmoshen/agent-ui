import * as React from 'react';
import { cn } from '../../lib/cn';
import { ChevronDownIcon } from '../icon/icon';

interface TruncateEndProps extends React.HTMLAttributes<HTMLDivElement> {
  mode?: 'end';
  /** Lines shown while collapsed. Defaults to 2. */
  lines?: number;
  /** Add a show more / show less toggle (shown only when the text overflows). */
  expandable?: boolean;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Defaults to "Show more". */
  expandLabel?: string;
  /** Defaults to "Show less". */
  collapseLabel?: string;
}

interface TruncateMiddleProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Ellipsis in the middle, keeping the end visible (paths, file names). */
  mode: 'middle';
  children: string;
  /**
   * How much of the end always stays visible: a character count, or by default everything
   * after the last / or \ (the file name), or the last 8 characters.
   */
  tail?: number;
}

export type TruncateProps = TruncateEndProps | TruncateMiddleProps;

/** Splits text into the part that may be cut and the end that always shows. */
export function splitMiddle(text: string, tail?: number): [string, string] {
  let cut: number;
  if (tail != null) cut = Math.max(0, text.length - tail);
  else {
    const sep = Math.max(text.lastIndexOf('/'), text.lastIndexOf('\\'));
    cut = sep >= 0 && sep < text.length - 1 ? sep + 1 : Math.max(0, text.length - 8);
  }
  return [text.slice(0, cut), text.slice(cut)];
}

const prefersReducedMotion = (win: Window | null) =>
  Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const TruncateMiddle = React.forwardRef<HTMLSpanElement, Omit<TruncateMiddleProps, 'mode'>>(
  ({ className, children, tail, ...props }, ref) => {
    const [head, end] = splitMiddle(children, tail);
    return (
      <span ref={ref} data-mode="middle" className={cn('aui-mid', className)} {...props}>
        <span className="aui-mid-head" aria-hidden="true">
          {head}
        </span>
        <span className="aui-mid-tail" aria-hidden="true">
          {end}
        </span>
        <span className="sr-only">{children}</span>
        <span className="aui-mid-tip" aria-hidden="true">
          {children}
        </span>
      </span>
    );
  },
);
TruncateMiddle.displayName = 'TruncateMiddle';

const TruncateEnd = React.forwardRef<HTMLDivElement, Omit<TruncateEndProps, 'mode'>>(
  (
    {
      className,
      style,
      lines = 2,
      expandable = false,
      expanded: expandedProp,
      defaultExpanded = false,
      onExpandedChange,
      expandLabel = 'Show more',
      collapseLabel = 'Show less',
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [expandedState, setExpandedState] = React.useState(defaultExpanded);
    const expanded = expandedProp ?? expandedState;
    // Clamping lags `expanded` while collapsing, so the text is cut only once the height has shrunk.
    const [clamped, setClamped] = React.useState(!expanded);
    const [overflowing, setOverflowing] = React.useState(false);
    const ref = React.useRef<HTMLDivElement | null>(null);
    const animating = React.useRef(false);
    const id = React.useId();

    const setRefs = (node: HTMLDivElement | null) => {
      ref.current = node;
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    };

    // Does the clamped text actually overflow? Measured on mount and on resize, never mid-animation.
    React.useLayoutEffect(() => {
      const el = ref.current;
      if (!el || !expandable) return;
      const measure = () => {
        if (animating.current || !el.hasAttribute('data-clamped')) return;
        setOverflowing(el.scrollHeight > el.clientHeight + 1);
      };
      measure();
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }, [expandable, lines]);

    // Animate height between the clamped and full size when `expanded` changes.
    const first = React.useRef(true);
    React.useLayoutEffect(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      const el = ref.current;
      if (!el) return;
      const win = el.ownerDocument.defaultView;
      if (prefersReducedMotion(win)) {
        setClamped(!expanded);
        return;
      }
      // All layout reads happen here, before the transition starts.
      const from = el.offsetHeight;
      let to: number;
      if (expanded) {
        el.removeAttribute('data-clamped');
        to = el.scrollHeight;
      } else {
        const lh = parseFloat(win?.getComputedStyle(el).lineHeight ?? '') || from / lines;
        to = Math.round(lh * lines);
      }
      if (Math.abs(to - from) < 1) {
        setClamped(!expanded);
        return;
      }
      animating.current = true;
      el.style.height = `${from}px`;
      void el.offsetHeight; // commit the start height
      el.style.height = `${to}px`;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        el.removeEventListener('transitionend', onEnd);
        win?.clearTimeout(timer);
        el.style.height = '';
        animating.current = false;
        setClamped(!expanded);
      };
      const onEnd = (e: TransitionEvent) => {
        if (e.target === el && e.propertyName === 'height') finish();
      };
      el.addEventListener('transitionend', onEnd);
      const timer = win?.setTimeout(finish, 600);
      if (expanded) setClamped(false);
      return finish;
    }, [expanded, lines]);

    const toggle = () => {
      const next = !expanded;
      if (expandedProp === undefined) setExpandedState(next);
      onExpandedChange?.(next);
    };

    return (
      <div data-slot="truncate">
        <div
          ref={setRefs}
          id={id}
          data-clamped={clamped ? '' : undefined}
          className={cn('aui-truncate', className)}
          style={{ '--aui-lines': lines, ...style } as React.CSSProperties}
          {...props}
        >
          {children}
        </div>
        {expandable && (overflowing || expanded || !clamped) ? (
          <button
            type="button"
            className="aui-truncate-toggle focus-ring"
            aria-expanded={expanded}
            aria-controls={id}
            onClick={toggle}
          >
            {expanded ? collapseLabel : expandLabel}
            <ChevronDownIcon />
          </button>
        ) : null}
      </div>
    );
  },
);
TruncateEnd.displayName = 'TruncateEnd';

/**
 * Cuts long text. Default mode clamps to `lines` with an ellipsis; `expandable` adds a
 * toggle that animates the height open and closed (no fade overlay). `mode="middle"`
 * keeps the start and the end of a path or file name and cuts the middle; the full text
 * shows in a tooltip on hover and is always available to screen readers.
 */
export const Truncate = React.forwardRef<HTMLElement, TruncateProps>((props, ref) => {
  if (props.mode === 'middle') {
    const { mode: _mode, ...rest } = props;
    return <TruncateMiddle ref={ref as React.Ref<HTMLSpanElement>} {...rest} />;
  }
  const { mode: _mode, ...rest } = props;
  return <TruncateEnd ref={ref as React.Ref<HTMLDivElement>} {...rest} />;
});
Truncate.displayName = 'Truncate';
