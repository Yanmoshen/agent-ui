import * as React from 'react';
import { cn } from '../../lib/cn';
import { EmptyState } from '../empty-state/empty-state';

export type TableVariant = 'default' | 'striped' | 'bordered';
export type TableAlign = 'left' | 'center' | 'right';
export type TableScrollbarMode = 'hover' | 'scroll' | 'always';

export interface TableProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  children?: React.ReactNode;
  /** Visual variant: `default`, `striped`, or `bordered` (vertical + horizontal hairlines). Defaults to `default`. */
  variant?: TableVariant;
  /** Compact cell padding. Defaults to false. */
  dense?: boolean;
  /** Pin `<thead>` cells while vertically scrolling inside `maxHeight`. Defaults to false. */
  stickyHeader?: boolean;
  /** Optional max height for scrollable body (px or CSS length). */
  maxHeight?: number | string;
  /** Optional minimum table width (px or CSS length) to trigger horizontal scrolling on narrow viewports. */
  minWidth?: number | string;
  /** Wrap in a warm kraft-paper elevated card frame. Defaults to true. */
  framed?: boolean;
  /** Outer corner radius in px when `framed`. Defaults to 8. */
  radius?: number;
  /** Auto-fading gold scrollbar mode for horizontal/vertical overflow. Defaults to `hover`. */
  scrollbar?: TableScrollbarMode;
  /** Delay in ms before the auto-fading scrollbar hides after scroll stops. Defaults to 420. */
  scrollHideDelay?: number;
  /** Show an empty-state overlay/panel instead of rows. Defaults to false. */
  empty?: boolean;
  /** Custom empty-state node rendered when `empty` is true. */
  emptyContent?: React.ReactNode;
  /** Class forwarded directly to the inner `<table>` element. */
  tableClassName?: string;
  /** Accessible label for the scroll container / table. */
  label?: string;
  /** Optional ref to the inner scroll container element. */
  scrollContainerRef?: React.Ref<HTMLDivElement>;
  /** Scroll event listener attached to the inner scroll container. */
  onTableScroll?: React.UIEventHandler<HTMLDivElement>;
}

const toCssLength = (v: number | string | undefined): string | undefined =>
  typeof v === 'number' ? `${v}px` : v;

/**
 * Tactile table wrapper with warm kraft header, subtle gold row hover highlight,
 * optional sticky header, empty state, and auto-fading gold scrollbar.
 */
export const Table = React.forwardRef<HTMLDivElement, TableProps>(
  (
    {
      children,
      variant = 'default',
      dense = false,
      stickyHeader = false,
      maxHeight,
      minWidth,
      framed = true,
      radius = 8,
      scrollbar = 'hover',
      scrollHideDelay = 420,
      empty = false,
      emptyContent,
      tableClassName,
      label,
      scrollContainerRef,
      onTableScroll,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const frameRef = React.useRef<HTMLDivElement>(null);
    const timerRef = React.useRef<number | null>(null);

    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        frameRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
      },
      [ref],
    );

    React.useEffect(
      () => () => {
        if (timerRef.current != null) window.clearTimeout(timerRef.current);
      },
      [],
    );

    const handleScroll: React.UIEventHandler<HTMLDivElement> = (e) => {
      onTableScroll?.(e);
      if (scrollbar === 'always') return;
      const frame = frameRef.current;
      if (frame && !frame.hasAttribute('data-scrolling')) {
        frame.setAttribute('data-scrolling', '');
      }
      if (timerRef.current != null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        frameRef.current?.removeAttribute('data-scrolling');
        timerRef.current = null;
      }, scrollHideDelay);
    };

    const wrapStyle = {
      ...style,
      ...(framed ? ({ '--aui-tbl-radius': `${radius}px` } as React.CSSProperties) : null),
    };

    return (
      <div
        ref={setRefs}
        data-slot="table"
        data-variant={variant}
        data-dense={dense ? '' : undefined}
        data-sticky={stickyHeader ? '' : undefined}
        data-framed={framed ? '' : undefined}
        data-scrollbar={scrollbar}
        className={cn('aui-dd aui-tbl-frame', className)}
        style={wrapStyle}
        {...props}
      >
        <div
          ref={scrollContainerRef}
          className="aui-tbl-scroll"
          style={{ maxHeight: toCssLength(maxHeight) }}
          onScroll={handleScroll}
          tabIndex={0}
          role="region"
          aria-label={label ?? '数据表格'}
        >
          <table
            className={cn('aui-tbl', tableClassName)}
            style={minWidth != null ? { minWidth: toCssLength(minWidth) } : undefined}
          >
            {children}
          </table>
          {empty ? (
            <div className="aui-tbl-empty">
              {emptyContent ?? (
                <EmptyState
                  illustration="empty"
                  title="暂无表格数据"
                  description="当前条件下没有可展示的记录。"
                />
              )}
            </div>
          ) : null}
        </div>
      </div>
    );
  },
);
Table.displayName = 'Table';

export type TableHeaderProps = React.HTMLAttributes<HTMLTableSectionElement>;
export const TableHeader = React.forwardRef<HTMLTableSectionElement, TableHeaderProps>(
  ({ className, ...props }, ref) => (
    <thead
      ref={ref}
      data-slot="table-header"
      className={cn('aui-tbl-thead', className)}
      {...props}
    />
  ),
);
TableHeader.displayName = 'TableHeader';

export type TableBodyProps = React.HTMLAttributes<HTMLTableSectionElement>;
export const TableBody = React.forwardRef<HTMLTableSectionElement, TableBodyProps>(
  ({ className, ...props }, ref) => (
    <tbody ref={ref} data-slot="table-body" className={cn('aui-tbl-tbody', className)} {...props} />
  ),
);
TableBody.displayName = 'TableBody';

export type TableFooterProps = React.HTMLAttributes<HTMLTableSectionElement>;
export const TableFooter = React.forwardRef<HTMLTableSectionElement, TableFooterProps>(
  ({ className, ...props }, ref) => (
    <tfoot
      ref={ref}
      data-slot="table-footer"
      className={cn('aui-tbl-tfoot', className)}
      {...props}
    />
  ),
);
TableFooter.displayName = 'TableFooter';

export interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  /** Highlight row as selected with warm gold tint. */
  selected?: boolean;
  /** Disable hover highlight (e.g. for expanded detail or spacer rows). */
  interactive?: boolean;
}
export const TableRow = React.forwardRef<HTMLTableRowElement, TableRowProps>(
  ({ selected = false, interactive = true, className, ...props }, ref) => (
    <tr
      ref={ref}
      data-slot="table-row"
      data-selected={selected ? '' : undefined}
      data-interactive={interactive ? '' : undefined}
      className={className ? cn('aui-tbl-tr', className) : 'aui-tbl-tr'}
      {...props}
    />
  ),
);
TableRow.displayName = 'TableRow';

export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  align?: TableAlign;
  width?: number | string;
  minWidth?: number | string;
  /** Render interactive sort affordance. */
  sortable?: boolean;
  /** Current sort direction for `aria-sort` and indicator styling. */
  sortDirection?: 'asc' | 'desc' | false;
}
export const TableHead = React.forwardRef<HTMLTableCellElement, TableHeadProps>(
  (
    {
      align = 'left',
      width,
      minWidth,
      sortable = false,
      sortDirection = false,
      className,
      style,
      ...props
    },
    ref,
  ) => (
    <th
      ref={ref}
      scope="col"
      data-slot="table-head"
      data-align={align}
      data-sortable={sortable ? '' : undefined}
      data-sort={sortDirection || undefined}
      aria-sort={
        sortDirection === 'asc'
          ? 'ascending'
          : sortDirection === 'desc'
            ? 'descending'
            : sortable
              ? 'none'
              : undefined
      }
      className={className ? cn('aui-tbl-th', className) : 'aui-tbl-th'}
      style={{
        width: toCssLength(width),
        minWidth: toCssLength(minWidth),
        ...style,
      }}
      {...props}
    />
  ),
);
TableHead.displayName = 'TableHead';

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  align?: TableAlign;
  /** Monospace tabular numerals styling (amounts, order IDs, metrics). */
  mono?: boolean;
  /** Single-line ellipsis truncation. */
  truncate?: boolean;
}
export const TableCell = React.forwardRef<HTMLTableCellElement, TableCellProps>(
  ({ align = 'left', mono = false, truncate = false, className, ...props }, ref) => (
    <td
      ref={ref}
      data-slot="table-cell"
      data-align={align}
      data-mono={mono ? '' : undefined}
      data-truncate={truncate ? '' : undefined}
      className={className ? cn('aui-tbl-td', className) : 'aui-tbl-td'}
      {...props}
    />
  ),
);
TableCell.displayName = 'TableCell';

export type TableCaptionProps = React.HTMLAttributes<HTMLTableCaptionElement>;
export const TableCaption = React.forwardRef<HTMLTableCaptionElement, TableCaptionProps>(
  ({ className, ...props }, ref) => (
    <caption
      ref={ref}
      data-slot="table-caption"
      className={cn('aui-tbl-caption', className)}
      {...props}
    />
  ),
);
TableCaption.displayName = 'TableCaption';
