/*
 * Internal pieces shared by Select, Combobox and MultiSelect: the sliding highlight, the
 * option marks (check, box), match highlighting and the empty state. Not exported from
 * the package root except the option and filter types.
 */
import * as React from 'react';

/** One option of a Combobox or MultiSelect. */
export interface ListOption {
  value: string;
  label: string;
  /** Muted text at the end of the row (a role, a time zone…). */
  description?: React.ReactNode;
  disabled?: boolean;
  /** Group heading; consecutive options with the same group share one heading. */
  group?: string;
}

/** Character ranges of `label` to highlight, as [start, end) pairs. */
export interface ListMatch {
  ranges: ReadonlyArray<readonly [number, number]>;
}

/**
 * Decides whether an option matches the query. Return `false` to hide it, `true` to show it
 * without highlighting, or `{ ranges }` to show it with those characters of the label marked.
 */
export type ListFilter<O extends ListOption = ListOption> = (
  option: O,
  query: string,
) => boolean | ListMatch;

/** The default filter: case-insensitive "includes" on the label, marking the first hit. */
export const defaultListFilter: ListFilter = (option, query) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const at = option.label.toLowerCase().indexOf(q);
  return at < 0 ? false : { ranges: [[at, at + q.length]] };
};

/** Runs a filter over options and keeps the match ranges. */
export function filterOptions<O extends ListOption>(
  options: readonly O[],
  query: string,
  filter: ListFilter<O>,
): Array<{ option: O; ranges: ListMatch['ranges'] }> {
  if (!query.trim()) return options.map((option) => ({ option, ranges: [] }));
  const out: Array<{ option: O; ranges: ListMatch['ranges'] }> = [];
  for (const option of options) {
    const m = filter(option, query);
    if (m === false) continue;
    out.push({ option, ranges: m === true ? [] : m.ranges });
  }
  return out;
}

/** The label with the matched ranges wrapped in gold <mark>s. */
export function HighlightText({ text, ranges }: { text: string; ranges: ListMatch['ranges'] }) {
  if (!ranges.length) return <>{text}</>;
  const sorted = [...ranges]
    .map(([a, b]) => [Math.max(0, a), Math.min(text.length, b)] as const)
    .filter(([a, b]) => b > a)
    .sort((x, y) => x[0] - y[0]);
  const parts: React.ReactNode[] = [];
  let at = 0;
  sorted.forEach(([a, b], i) => {
    if (a < at) return;
    if (a > at) parts.push(text.slice(at, a));
    parts.push(<mark key={i}>{text.slice(a, b)}</mark>);
    at = b;
  });
  if (at < text.length) parts.push(text.slice(at));
  return <>{parts}</>;
}

/** The check drawn in at the end of the selected row. */
export const OptionCheck = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="aui-option-check">
    <path d="M5 12.5l4.5 4.5L19 7" pathLength={1} />
  </svg>
);

/** The gold box at the start of a MultiSelect row. */
export const OptionBox = () => (
  <span className="aui-option-box" aria-hidden="true">
    <svg viewBox="0 0 24 24">
      <path d="M5 12.5l4.5 4.5L19 7" pathLength={1} />
    </svg>
  </span>
);

/** Empty state of a filtered list. */
export const ListEmpty = ({ children }: { children: React.ReactNode }) => (
  <div className="aui-list-empty" role="presentation">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5M8.5 11h5" />
    </svg>
    {children}
  </div>
);

/**
 * The pale gold block that slides between options. `place(row, instant?)` measures the row once
 * (offsetTop / offsetHeight) and moves the block with a transform transition; nothing is
 * read per frame. The very first placement after mount is instant, so the block does
 * not slide in from the top.
 */
export function useSlidingHighlight() {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const place = React.useCallback((row: HTMLElement | null, instant = false) => {
    const hl = ref.current;
    if (!hl) return;
    if (!row) {
      hl.removeAttribute('data-on');
      return;
    }
    // `instant`: jump without sliding (e.g. the list was just re-filtered)
    if (instant) hl.removeAttribute('data-animate');
    hl.style.setProperty('--aui-hl-y', `${row.offsetTop}px`);
    hl.style.height = `${row.offsetHeight}px`;
    hl.setAttribute('data-on', '');
    if (instant) {
      void hl.offsetWidth;
      hl.setAttribute('data-animate', '');
    } else if (!hl.hasAttribute('data-animate')) {
      requestAnimationFrame(() => hl.setAttribute('data-animate', ''));
    }
  }, []);
  const element = <div ref={ref} className="aui-list-hl" aria-hidden="true" />;
  return { element, place };
}
