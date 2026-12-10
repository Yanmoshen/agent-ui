import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import { useReplay } from '../../lib/use-replay';
import { Button } from '../button/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../dropdown-menu/dropdown-menu';
import { Input } from '../input/input';

export interface PaginationLabels {
  /** Name of the nav landmark. */
  nav: string;
  previous: string;
  next: string;
  page: (page: number) => string;
  jumpForward: (step: number) => string;
  jumpBackward: (step: number) => string;
  total: (total: number) => React.ReactNode;
  pageSize: (size: number) => string;
  /** Text before the jump input. */
  jumpTo: React.ReactNode;
  /** Text after the jump input. */
  jumpSuffix: React.ReactNode;
  /** Accessible name of the jump input. */
  jumpInput: string;
}

const defaultLabels: PaginationLabels = {
  nav: 'Pagination',
  previous: 'Previous page',
  next: 'Next page',
  page: (p) => `Page ${p}`,
  jumpForward: (n) => `Next ${n} pages`,
  jumpBackward: (n) => `Previous ${n} pages`,
  total: (t) => (
    <>
      <b className="nums">{t}</b> items
    </>
  ),
  pageSize: (s) => `${s} / page`,
  jumpTo: 'Go to',
  jumpSuffix: null,
  jumpInput: 'Page number',
};

export interface PaginationProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  /** Total number of items. */
  total: number;
  /** Controlled current page (1-based). */
  page?: number;
  /** Uncontrolled initial page. Defaults to 1. */
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Controlled page size. */
  pageSize?: number;
  /** Uncontrolled initial page size. Defaults to 20. */
  defaultPageSize?: number;
  onPageSizeChange?: (size: number) => void;
  /** Choices for the page-size menu. Defaults to 10, 20, 50, 100. */
  pageSizeOptions?: readonly number[];
  /** Show "N items". Defaults to true (default variant). */
  showTotal?: boolean;
  /** Show the page-size menu. Defaults to true (default variant). */
  showSizeChanger?: boolean;
  /** Show the "go to page" input. Defaults to true (default variant). */
  showJumper?: boolean;
  /** `default`: page slots and tools. `compact`: ‹ 6 / 26 › with a rolling number. */
  variant?: 'default' | 'compact';
  /** How far an ellipsis jumps. Defaults to 5. */
  jumpStep?: number;
  /** Override any label (English by default). */
  labels?: Partial<PaginationLabels>;
}

type Slot = number | 'prev-jump' | 'next-jump';

/** Seven fixed slots, so the row never changes width while paging. */
function slotsFor(page: number, count: number): Slot[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 'next-jump', count];
  if (page >= count - 3) return [1, 'prev-jump', count - 4, count - 3, count - 2, count - 1, count];
  return [1, 'prev-jump', page - 1, page, page + 1, 'next-jump', count];
}

const Icon = ({ d, className }: { d: string; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);
const LEFT = 'M15 6l-6 6 6 6';
const RIGHT = 'M9 6l6 6-6 6';
const DLEFT = 'M18 7l-5 5 5 5M11 7l-5 5 5 5';
const DRIGHT = 'M6 7l5 5-5 5M13 7l5 5-5 5';

/** A page number that slides in from the direction of travel when its slot changes. */
function SlideNum({ value, dir }: { value: number; dir: number }) {
  const [from] = React.useState(dir);
  return (
    <span className="aui-pg-num" data-in={from > 0 ? 'right' : from < 0 ? 'left' : undefined}>
      {value}
    </span>
  );
}

/**
 * Pagination. A foil block slides to the current page; when the window of numbers shifts,
 * the numbers slide in from the direction of travel. Hovering "…" turns it into » / « and
 * jumps five pages. Total, a page-size menu and a jump input (it shakes on an invalid page)
 * sit beside it. The compact variant rolls a single number.
 */
export const Pagination = React.forwardRef<HTMLElement, PaginationProps>(
  (
    {
      total,
      page: pageProp,
      defaultPage = 1,
      onPageChange,
      pageSize: sizeProp,
      defaultPageSize = 20,
      onPageSizeChange,
      pageSizeOptions = [10, 20, 50, 100],
      showTotal = true,
      showSizeChanger = true,
      showJumper = true,
      variant = 'default',
      jumpStep = 5,
      labels: labelsProp,
      className,
      ...props
    },
    ref,
  ) => {
    const labels = { ...defaultLabels, ...labelsProp };
    const [size, setSize] = useControllableState({
      value: sizeProp,
      defaultValue: defaultPageSize,
      onChange: onPageSizeChange,
    });
    const count = Math.max(1, Math.ceil(total / Math.max(1, size)));
    const [rawPage, setPage] = useControllableState({
      value: pageProp,
      defaultValue: defaultPage,
      onChange: onPageChange,
    });
    const page = Math.min(Math.max(1, rawPage), count);

    // direction of the last move (derived state: updated during render when the page changes)
    const [seen, setSeen] = React.useState(page);
    const [dir, setDir] = React.useState(0);
    if (seen !== page) {
      setSeen(page);
      setDir(page > seen ? 1 : -1);
    }

    const go = (p: number) => {
      const next = Math.min(Math.max(1, p), count);
      if (next !== page) setPage(next);
    };

    const [shake, replayShake] = useReplay();
    const [jump, setJump] = React.useState('');

    const prevBtn = (
      <button
        type="button"
        className="aui-pg-arrow"
        data-side="prev"
        aria-label={labels.previous}
        disabled={page <= 1}
        onClick={() => go(page - 1)}
      >
        <Icon d={LEFT} />
      </button>
    );
    const nextBtn = (
      <button
        type="button"
        className="aui-pg-arrow"
        data-side="next"
        aria-label={labels.next}
        disabled={page >= count}
        onClick={() => go(page + 1)}
      >
        <Icon d={RIGHT} />
      </button>
    );

    if (variant === 'compact') {
      return (
        <nav
          ref={ref}
          aria-label={labels.nav}
          className={cn('aui-pg aui-pg-compact', className)}
          {...props}
        >
          {prevBtn}
          <span className="aui-pg-roll" aria-live="polite">
            <span
              key={page}
              data-roll={dir > 0 ? 'up' : dir < 0 ? 'down' : undefined}
              aria-label={labels.page(page)}
            >
              {page}
            </span>
          </span>
          <span className="aui-pg-of">/ {count}</span>
          {nextBtn}
        </nav>
      );
    }

    const slots = slotsFor(page, count);
    const at = slots.indexOf(page);

    return (
      <div className={cn('aui-pg-wrap', className)}>
        <nav ref={ref} aria-label={labels.nav} className="aui-pg" {...props}>
          {prevBtn}
          <div className="aui-pg-slots">
            <span
              className="aui-pg-hl"
              aria-hidden="true"
              style={{ transform: `translateX(${at * 36}px)` }}
            />
            {slots.map((s, i) => {
              if (s === 'prev-jump' || s === 'next-jump') {
                const fwd = s === 'next-jump';
                return (
                  <button
                    key={i}
                    type="button"
                    className="aui-pg-slot aui-pg-ell"
                    aria-label={fwd ? labels.jumpForward(jumpStep) : labels.jumpBackward(jumpStep)}
                    onClick={() => go(page + (fwd ? jumpStep : -jumpStep))}
                  >
                    <span className="aui-pg-dots" aria-hidden="true">
                      ···
                    </span>
                    <Icon d={fwd ? DRIGHT : DLEFT} className="aui-pg-skip" />
                  </button>
                );
              }
              return (
                <button
                  key={i}
                  type="button"
                  className="aui-pg-slot"
                  aria-label={labels.page(s)}
                  aria-current={s === page ? 'page' : undefined}
                  onClick={() => go(s)}
                >
                  <SlideNum key={s} value={s} dir={dir} />
                </button>
              );
            })}
          </div>
          {nextBtn}
        </nav>
        {showTotal || showSizeChanger || showJumper ? (
          <div className="aui-pg-tools">
            {showTotal ? <span>{labels.total(total)}</span> : null}
            {showSizeChanger ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="aui-pg-size">
                    {labels.pageSize(size)}
                    <Icon d="M6 9l6 6 6-6" className="aui-pg-chev" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="min-w-[140px]">
                  <DropdownMenuRadioGroup
                    value={String(size)}
                    onValueChange={(v) => {
                      const nextSize = Number(v);
                      setSize(nextSize);
                      const nextCount = Math.max(1, Math.ceil(total / nextSize));
                      if (page > nextCount) setPage(nextCount);
                    }}
                  >
                    {pageSizeOptions.map((o) => (
                      <DropdownMenuRadioItem key={o} value={String(o)}>
                        {labels.pageSize(o)}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
            {showJumper ? (
              <label className="aui-pg-jump">
                {labels.jumpTo}
                <Input
                  size="sm"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label={labels.jumpInput}
                  value={jump}
                  data-aui-shake={shake}
                  // Input is a bare <input> without addons, so size it directly: the
                  // utility class beats Input's own w-full through tailwind-merge.
                  className="aui-pg-jump-input w-[52px] flex-none"
                  onChange={(e) => setJump(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    const v = Number.parseInt(jump, 10);
                    if (!(v >= 1 && v <= count)) {
                      replayShake();
                      e.currentTarget.select();
                      return;
                    }
                    go(v);
                    setJump('');
                  }}
                />
                {labels.jumpSuffix}
              </label>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  },
);
Pagination.displayName = 'Pagination';
