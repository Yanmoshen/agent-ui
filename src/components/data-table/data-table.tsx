import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import { Button } from '../button/button';
import { Checkbox } from '../checkbox/checkbox';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../dropdown-menu/dropdown-menu';
import { EmptyState } from '../empty-state/empty-state';
import { Pagination, type PaginationLabels } from '../pagination/pagination';
import { SearchInput } from '../search-input/search-input';
import { Skeleton } from '../skeleton/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type TableScrollbarMode,
  type TableVariant,
} from '../table/table';
import { computeFixedRange } from '../virtual-list/virtual-math';
import {
  buildDataTableSearchMap,
  computeSelectionSummary,
  cycleSortState,
  filterDataTableRows,
  paginateDataTableRows,
  readColumnValue,
  sortDataTableRows,
  toggleAllSelection,
  toggleRowSelection,
  type DataTableColumn,
  type DataTableSortState,
} from './data-table-engine';

export type DataTableSelectionMode = 'none' | 'single' | 'multiple';

export interface DataTableProps<T> extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'children' | 'title'
> {
  /** Row records. */
  data: readonly T[];
  /** Typed column definitions. */
  columns: readonly DataTableColumn<T>[];
  /** Stable row ID extractor (required for accurate selection/expansion across sorts & filters). */
  getRowId?: (row: T, index: number) => string;
  /** Visual table variant (`default | striped | bordered`). Defaults to `default`. */
  variant?: TableVariant;
  /** Compact row padding. Defaults to false. */
  dense?: boolean;
  /** Pin table header during vertical scroll. Defaults to true when `virtualized` or `maxHeight` is set. */
  stickyHeader?: boolean;
  /** Wrap table in a framed kraft card. Defaults to true. */
  framed?: boolean;
  /** Corner radius in px. Defaults to 8. */
  radius?: number;
  /** Minimum table width in px or CSS length. */
  minWidth?: number | string;
  /** Max body height when not virtualized (px or CSS length). */
  maxHeight?: number | string;
  /** Auto-fading gold scrollbar mode. Defaults to `hover`. */
  scrollbar?: TableScrollbarMode;

  /* ---------- Sorting ---------- */
  sort?: DataTableSortState | null;
  defaultSort?: DataTableSortState | null;
  onSortChange?: (sort: DataTableSortState | null) => void;

  /* ---------- Filtering ---------- */
  /** Show global search field in the toolbar. Defaults to false. */
  searchable?: boolean;
  globalFilter?: string;
  defaultGlobalFilter?: string;
  onGlobalFilterChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Show per-column inline filter row below headers. Defaults to false. */
  columnFilterable?: boolean;
  columnFilters?: Record<string, string>;
  defaultColumnFilters?: Record<string, string>;
  onColumnFiltersChange?: (filters: Record<string, string>) => void;

  /* ---------- Selection ---------- */
  selectionMode?: DataTableSelectionMode;
  selectedRowIds?: readonly string[];
  defaultSelectedRowIds?: readonly string[];
  onSelectedRowIdsChange?: (ids: string[]) => void;

  /* ---------- Column Visibility ---------- */
  /** Show column visibility toggle menu in the toolbar. Defaults to false. */
  columnVisibilityToggle?: boolean;
  visibleColumns?: readonly string[];
  defaultVisibleColumns?: readonly string[];
  onVisibleColumnsChange?: (keys: string[]) => void;

  /* ---------- Expandable Rows ---------- */
  renderExpandedRow?: (row: T, index: number) => React.ReactNode;
  rowExpandable?: (row: T, index: number) => boolean;
  expandedRowIds?: readonly string[];
  defaultExpandedRowIds?: readonly string[];
  onExpandedRowIdsChange?: (ids: string[]) => void;

  /* ---------- Pagination ---------- */
  /** Enable client-side pagination. Defaults to true when `!virtualized`, false when `virtualized`. */
  paginated?: boolean;
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  defaultPageSize?: number;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: readonly number[];
  paginationLabels?: Partial<PaginationLabels>;

  /* ---------- Virtualization ---------- */
  /** Windowed row rendering for 5,000+ rows with 0 long tasks. Defaults to false. */
  virtualized?: boolean;
  /** Viewport height in px for virtualized mode. Defaults to 420. */
  height?: number;
  /** Fixed row height in px for virtualized mode. Defaults to 44 (36 when `dense`). */
  rowHeight?: number;
  /** Extra rows rendered above/below viewport in virtualized mode. Defaults to 6. */
  overscan?: number;

  /* ---------- States & Slots ---------- */
  loading?: boolean;
  loadingRows?: number;
  emptyContent?: React.ReactNode;
  title?: React.ReactNode;
  toolbarExtra?: React.ReactNode;
  onRowClick?: (row: T, index: number) => void;
  label?: string;
}

const DEFAULT_PAGINATION_LABELS: Partial<PaginationLabels> = {
  nav: '数据表格分页',
  previous: '上一页',
  next: '下一页',
  page: (p) => `第 ${p} 页`,
  jumpForward: (n) => `向后 ${n} 页`,
  jumpBackward: (n) => `向前 ${n} 页`,
  total: (t) => (
    <>
      共 <b className="nums">{t}</b> 条
    </>
  ),
  pageSize: (s) => `${s} 条/页`,
  jumpTo: '跳至',
  jumpSuffix: '页',
  jumpInput: '页码',
};

const EMPTY_IDS: string[] = [];
const EMPTY_FILTERS: Record<string, string> = {};
const CN_NUM_FMT = new Intl.NumberFormat('zh-CN');

const DeferredDataTableSearch = React.memo(function DeferredDataTableSearch({
  value,
  onCommit,
  placeholder,
}: {
  value: string;
  onCommit: (next: string) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = React.useState(value);
  const lastRef = React.useRef(value);

  React.useEffect(() => {
    if (value !== lastRef.current) {
      lastRef.current = value;
      setDraft(value);
    }
  }, [value]);

  const handleChange = React.useCallback(
    (next: string) => {
      setDraft(next);
      lastRef.current = next;
      React.startTransition(() => {
        onCommit(next);
      });
    },
    [onCommit],
  );

  return (
    <SearchInput
      shortcut={false}
      value={draft}
      onValueChange={handleChange}
      placeholder={placeholder}
      clearLabel="清空搜索"
      aria-label="搜索表格"
      className="aui-dt-search"
    />
  );
});

function SortGlyph({ direction }: { direction: 'asc' | 'desc' | false }) {
  return (
    <svg className="aui-dt-sort-icon" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M8 3.2L11.2 6.8H4.8L8 3.2Z"
        className={direction === 'asc' ? 'is-active' : undefined}
      />
      <path
        d="M8 12.8L4.8 9.2H11.2L8 12.8Z"
        className={direction === 'desc' ? 'is-active' : undefined}
      />
    </svg>
  );
}

function ChevronGlyph({ open }: { open: boolean }) {
  return (
    <svg
      className={open ? 'aui-dt-exp-icon is-open' : 'aui-dt-exp-icon'}
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <path d="M6 3.5L10.5 8L6 12.5" />
    </svg>
  );
}

function ColumnsGlyph() {
  return (
    <svg className="aui-dt-tool-icon" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="2" y="2.5" width="3.5" height="11" rx="1" />
      <rect x="6.5" y="2.5" width="3.5" height="11" rx="1" />
      <rect x="11" y="2.5" width="3" height="11" rx="1" />
    </svg>
  );
}

function FastCheckbox({
  checked,
  ariaLabel,
  onToggle,
}: {
  checked: boolean;
  ariaLabel: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      data-state={checked ? 'checked' : 'unchecked'}
      className="aui-dd-chk"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="aui-dd-chk-svg">
        <path d="M20 6 9 17l-5-5" className="aui-dd-chk-tick" />
      </svg>
    </button>
  );
}

function DataTableInner<T>(
  {
    data,
    columns,
    getRowId,
    variant = 'default',
    dense = false,
    stickyHeader: stickyHeaderProp,
    framed = true,
    radius = 8,
    minWidth,
    maxHeight,
    scrollbar = 'hover',
    sort: sortProp,
    defaultSort = null,
    onSortChange,
    searchable = false,
    globalFilter: globalFilterProp,
    defaultGlobalFilter = '',
    onGlobalFilterChange,
    searchPlaceholder = '搜索全部列…',
    columnFilterable = false,
    columnFilters: columnFiltersProp,
    defaultColumnFilters,
    onColumnFiltersChange,
    selectionMode = 'none',
    selectedRowIds: selectedProp,
    defaultSelectedRowIds,
    onSelectedRowIdsChange,
    columnVisibilityToggle = false,
    visibleColumns: visibleColsProp,
    defaultVisibleColumns,
    onVisibleColumnsChange,
    renderExpandedRow,
    rowExpandable,
    expandedRowIds: expandedProp,
    defaultExpandedRowIds,
    onExpandedRowIdsChange,
    paginated: paginatedProp,
    page: pageProp,
    defaultPage = 1,
    onPageChange,
    pageSize: pageSizeProp,
    defaultPageSize = 10,
    onPageSizeChange,
    pageSizeOptions = [10, 20, 50, 100],
    paginationLabels,
    virtualized = false,
    height = 420,
    rowHeight: rowHeightProp,
    overscan = 2,
    loading = false,
    loadingRows = 5,
    emptyContent,
    title,
    toolbarExtra,
    onRowClick,
    label,
    className,
    ...props
  }: DataTableProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const effectivePaginated = paginatedProp ?? !virtualized;
  const effectiveSticky = stickyHeaderProp ?? (virtualized || maxHeight != null);
  const effectiveRowHeight = rowHeightProp ?? (dense ? 36 : 44);

  const [sort, setSort] = useControllableState<DataTableSortState | null>({
    value: sortProp,
    defaultValue: defaultSort,
    onChange: onSortChange,
  });

  const [globalFilter, setGlobalFilter] = useControllableState<string>({
    value: globalFilterProp,
    defaultValue: defaultGlobalFilter,
    onChange: onGlobalFilterChange,
  });

  const [columnFilters, setColumnFilters] = useControllableState<Record<string, string>>({
    value: columnFiltersProp,
    defaultValue: defaultColumnFilters ?? EMPTY_FILTERS,
    onChange: onColumnFiltersChange,
  });

  const [selectedIds, setSelectedIds] = useControllableState<string[]>({
    value: selectedProp ? [...selectedProp] : undefined,
    defaultValue: defaultSelectedRowIds ? [...defaultSelectedRowIds] : EMPTY_IDS,
    onChange: onSelectedRowIdsChange,
  });

  const initialVisibleKeys = React.useMemo(
    () =>
      defaultVisibleColumns
        ? [...defaultVisibleColumns]
        : columns.filter((c) => c.defaultVisible !== false).map((c) => c.key),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [visibleKeys, setVisibleKeys] = useControllableState<string[]>({
    value: visibleColsProp ? [...visibleColsProp] : undefined,
    defaultValue: initialVisibleKeys,
    onChange: onVisibleColumnsChange,
  });

  const [expandedIds, setExpandedIds] = useControllableState<string[]>({
    value: expandedProp ? [...expandedProp] : undefined,
    defaultValue: defaultExpandedRowIds ? [...defaultExpandedRowIds] : EMPTY_IDS,
    onChange: onExpandedRowIdsChange,
  });

  const [page, setPage] = useControllableState<number>({
    value: pageProp,
    defaultValue: defaultPage,
    onChange: onPageChange,
  });

  const [pageSize, setPageSize] = useControllableState<number>({
    value: pageSizeProp,
    defaultValue: defaultPageSize,
    onChange: onPageSizeChange,
  });

  // Visible columns list
  const activeColumns = React.useMemo(() => {
    const keySet = new Set(visibleKeys);
    const list = columns.filter((c) => c.hideable === false || keySet.has(c.key));
    return list.length > 0 ? list : columns.slice(0, 1);
  }, [columns, visibleKeys]);

  const deferredGlobalFilter = React.useDeferredValue(globalFilter);
  const deferredColumnFilters = React.useDeferredValue(columnFilters);

  // Precomputed lowercase haystack map (built once per data/columns change for <1 ms filtering)
  const searchMap = React.useMemo(
    () => (searchable ? buildDataTableSearchMap(data, columns) : undefined),
    [searchable, data, columns],
  );

  // Sort -> Filter pipeline: filtering preserves sort order, so typing/clearing never re-sorts 5,000 rows!
  const sortedRows = React.useMemo(
    () => sortDataTableRows(data, columns, sort),
    [data, columns, sort],
  );

  const processedRows = React.useMemo(
    () =>
      filterDataTableRows(
        sortedRows,
        columns,
        deferredGlobalFilter,
        deferredColumnFilters,
        searchMap,
      ),
    [sortedRows, columns, deferredGlobalFilter, deferredColumnFilters, searchMap],
  );

  // Pagination slice
  const pageData = React.useMemo(() => {
    if (!effectivePaginated) {
      return { rows: processedRows, page: 1, pageCount: 1, startIndex: 0 };
    }
    return paginateDataTableRows(processedRows, page, pageSize);
  }, [effectivePaginated, processedRows, page, pageSize]);

  const displayRows = pageData.rows;

  // Virtualized scroll tracking
  const scrollElRef = React.useRef<HTMLDivElement>(null);
  const scrollTopRef = React.useRef(0);
  const [scrollTop, setScrollTop] = React.useState(0);
  const scrollRafRef = React.useRef<number | null>(null);

  React.useEffect(
    () => () => {
      if (scrollRafRef.current != null) cancelAnimationFrame(scrollRafRef.current);
    },
    [],
  );

  const handleTableScroll: React.UIEventHandler<HTMLDivElement> = React.useCallback(
    (e) => {
      if (!virtualized) return;
      const top = e.currentTarget.scrollTop;
      scrollTopRef.current = top;
      if (scrollRafRef.current != null) return;
      scrollRafRef.current = requestAnimationFrame(() => {
        scrollRafRef.current = null;
        setScrollTop(scrollTopRef.current);
      });
    },
    [virtualized],
  );

  const didMountFilterRef = React.useRef(false);
  React.useEffect(() => {
    if (!didMountFilterRef.current) {
      didMountFilterRef.current = true;
      return;
    }
    if (virtualized && scrollTopRef.current !== 0) {
      scrollTopRef.current = 0;
      if (scrollElRef.current) scrollElRef.current.scrollTop = 0;
      setScrollTop(0);
    }
  }, [virtualized, sort, deferredGlobalFilter, deferredColumnFilters]);

  // Resolve row ID helper
  const resolveId = React.useCallback(
    (row: T, index: number): string => {
      if (getRowId) return getRowId(row, index);
      const raw = (row as Record<string, unknown>)?.id;
      return raw != null ? String(raw) : String(index);
    },
    [getRowId],
  );

  const selectedSet = React.useMemo(() => new Set(selectedIds), [selectedIds]);
  const expandedSet = React.useMemo(() => new Set(expandedIds), [expandedIds]);

  // O(1) fast path when nothing is selected; avoids mapping 5,000 row IDs on every sort/filter
  const selectionSummary = React.useMemo(() => {
    if (selectionMode !== 'multiple' || selectedSet.size === 0 || displayRows.length === 0) {
      return 'none' as const;
    }
    const ids = displayRows.map((row, idx) => resolveId(row, pageData.startIndex + idx));
    return computeSelectionSummary(ids, selectedSet);
  }, [selectionMode, displayRows, resolveId, pageData.startIndex, selectedSet]);

  const handleToggleAll = React.useCallback(() => {
    const ids = displayRows.map((row, idx) => resolveId(row, pageData.startIndex + idx));
    setSelectedIds(toggleAllSelection(selectedIds, ids));
  }, [displayRows, resolveId, pageData.startIndex, selectedIds, setSelectedIds]);

  const handleSortClick = React.useCallback(
    (columnKey: string) => {
      React.startTransition(() => {
        setSort(cycleSortState(sort, columnKey));
        if (effectivePaginated) setPage(1);
      });
    },
    [sort, setSort, effectivePaginated, setPage],
  );

  const handleGlobalSearchChange = React.useCallback(
    (next: string) => {
      setGlobalFilter(next);
      if (effectivePaginated) {
        React.startTransition(() => setPage(1));
      }
    },
    [setGlobalFilter, effectivePaginated, setPage],
  );

  const handleColumnFilterChange = React.useCallback(
    (columnKey: string, next: string) => {
      setColumnFilters({ ...columnFilters, [columnKey]: next });
      if (effectivePaginated) {
        React.startTransition(() => setPage(1));
      }
    },
    [columnFilters, setColumnFilters, effectivePaginated, setPage],
  );

  const handleToggleColumn = React.useCallback(
    (columnKey: string, checked: boolean) => {
      const next = new Set(visibleKeys);
      if (checked) next.add(columnKey);
      else if (next.size > 1) next.delete(columnKey);
      setVisibleKeys(Array.from(next));
    },
    [visibleKeys, setVisibleKeys],
  );

  const handleToggleExpand = React.useCallback(
    (rowId: string) => {
      const next = new Set(expandedIds);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      setExpandedIds(Array.from(next));
    },
    [expandedIds, setExpandedIds],
  );

  const hasSelectionCol = selectionMode !== 'none';
  const hasExpandCol = typeof renderExpandedRow === 'function';
  const totalColSpan = activeColumns.length + (hasSelectionCol ? 1 : 0) + (hasExpandCol ? 1 : 0);

  // Virtual window computation
  const headerReserve = columnFilterable ? 76 : 42;
  const virtualBodyHeight = Math.max(120, height - headerReserve);
  const virtualRange = React.useMemo(() => {
    if (!virtualized) return null;
    return computeFixedRange(
      scrollTop,
      virtualBodyHeight,
      displayRows.length,
      effectiveRowHeight,
      overscan,
      0,
    );
  }, [virtualized, scrollTop, virtualBodyHeight, displayRows.length, effectiveRowHeight, overscan]);

  const renderedRows = React.useMemo(() => {
    if (!virtualized || !virtualRange) {
      return displayRows.map((row, idx) => ({ row, localIndex: idx }));
    }
    if (virtualRange.endIndex < virtualRange.startIndex) return [];
    const out: Array<{ row: T; localIndex: number }> = [];
    for (let i = virtualRange.startIndex; i <= virtualRange.endIndex; i++) {
      const r = displayRows[i];
      if (r !== undefined) out.push({ row: r, localIndex: i });
    }
    return out;
  }, [virtualized, virtualRange, displayRows]);

  const topSpacerHeight =
    virtualized && virtualRange ? virtualRange.startIndex * effectiveRowHeight : 0;
  const bottomSpacerHeight =
    virtualized && virtualRange
      ? Math.max(0, (displayRows.length - 1 - virtualRange.endIndex) * effectiveRowHeight)
      : 0;

  const showToolbar =
    title != null ||
    searchable ||
    columnVisibilityToggle ||
    toolbarExtra != null ||
    (hasSelectionCol && selectedIds.length > 0);

  const isEmpty = !loading && displayRows.length === 0;

  // Memoize column visibility dropdown so it never re-renders during sort, search, or scroll.
  const columnVisibilityMenu = React.useMemo(() => {
    if (!columnVisibilityToggle) return null;
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="soft" className="aui-dt-col-btn">
            <ColumnsGlyph />
            列设置
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>显示列</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {columns.map((col) => {
            const checked = visibleKeys.includes(col.key);
            const locked = col.hideable === false || (checked && visibleKeys.length <= 1);
            return (
              <DropdownMenuCheckboxItem
                key={col.key}
                checked={checked}
                disabled={locked}
                onCheckedChange={(v) => handleToggleColumn(col.key, Boolean(v))}
              >
                {typeof col.header === 'string' ? col.header : col.key}
              </DropdownMenuCheckboxItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }, [columnVisibilityToggle, columns, visibleKeys, handleToggleColumn]);

  // Memoize table & status section against deferred filter values so typing in SearchInput
  // never reconciles table cells synchronously inside the keydown/input event task.
  const tableSection = React.useMemo(
    () => (
      <>
        <Table
          variant={variant}
          dense={dense}
          stickyHeader={effectiveSticky}
          framed={framed}
          radius={radius}
          minWidth={minWidth}
          maxHeight={virtualized ? height : maxHeight}
          scrollbar={scrollbar}
          empty={isEmpty}
          emptyContent={
            emptyContent ?? (
              <EmptyState
                illustration={deferredGlobalFilter ? 'search' : 'empty'}
                title={deferredGlobalFilter ? '未找到匹配记录' : '暂无数据'}
                description={
                  deferredGlobalFilter
                    ? `没有包含「${deferredGlobalFilter}」的条目，请尝试调整筛选条件。`
                    : undefined
                }
              />
            )
          }
          label={label}
          scrollContainerRef={scrollElRef}
          onTableScroll={handleTableScroll}
          className="aui-dt-table-wrap"
        >
          <TableHeader>
            <TableRow interactive={false}>
              {hasExpandCol ? (
                <TableHead
                  width={38}
                  align="center"
                  className="aui-dt-col-narrow"
                  aria-label="展开"
                />
              ) : null}
              {hasSelectionCol ? (
                <TableHead width={42} align="center" className="aui-dt-col-narrow">
                  {selectionMode === 'multiple' ? (
                    <Checkbox
                      aria-label="全选当前页"
                      checked={
                        selectionSummary === 'all'
                          ? true
                          : selectionSummary === 'some'
                            ? 'indeterminate'
                            : false
                      }
                      onCheckedChange={handleToggleAll}
                    />
                  ) : null}
                </TableHead>
              ) : null}
              {activeColumns.map((col) => {
                const dir = sort?.key === col.key ? sort.direction : false;
                return (
                  <TableHead
                    key={col.key}
                    align={col.align}
                    width={col.width}
                    minWidth={col.minWidth}
                    sortable={col.sortable}
                    sortDirection={dir}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        className="aui-dt-sort-btn"
                        data-sort-col={col.key}
                        onClick={() => handleSortClick(col.key)}
                      >
                        <span className="aui-dt-sort-label">{col.header}</span>
                        <SortGlyph direction={dir} />
                      </button>
                    ) : (
                      col.header
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
            {columnFilterable ? (
              <TableRow interactive={false} className="aui-dt-filter-row">
                {hasExpandCol ? <TableHead className="aui-dt-filter-cell" /> : null}
                {hasSelectionCol ? <TableHead className="aui-dt-filter-cell" /> : null}
                {activeColumns.map((col) => (
                  <TableHead key={col.key} className="aui-dt-filter-cell">
                    {col.filterable !== false ? (
                      <input
                        type="text"
                        className="aui-dt-col-filter"
                        value={columnFilters[col.key] ?? ''}
                        onChange={(e) => handleColumnFilterChange(col.key, e.target.value)}
                        placeholder={col.filterPlaceholder ?? '筛选…'}
                        aria-label={`按${typeof col.header === 'string' ? col.header : col.key}筛选`}
                      />
                    ) : null}
                  </TableHead>
                ))}
              </TableRow>
            ) : null}
          </TableHeader>

          <TableBody>
            {loading ? (
              Array.from({ length: loadingRows }, (_, rIdx) => (
                <TableRow key={`sk-${rIdx}`} interactive={false}>
                  {hasExpandCol ? (
                    <TableCell align="center">
                      <Skeleton width={14} height={14} radius={4} />
                    </TableCell>
                  ) : null}
                  {hasSelectionCol ? (
                    <TableCell align="center">
                      <Skeleton width={16} height={16} radius={4} />
                    </TableCell>
                  ) : null}
                  {activeColumns.map((col, cIdx) => (
                    <TableCell key={col.key} align={col.align}>
                      <Skeleton
                        width={cIdx === 0 ? '68%' : '54%'}
                        height={12}
                        radius={4}
                        delay={rIdx * 35 + cIdx * 15}
                      />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <>
                {topSpacerHeight > 0 ? (
                  <tr aria-hidden="true" className="aui-dt-spacer">
                    <td colSpan={totalColSpan} style={{ height: topSpacerHeight }} />
                  </tr>
                ) : null}

                {renderedRows.map(({ row, localIndex }, slotIdx) => {
                  const absIndex = pageData.startIndex + localIndex;
                  const rowId = resolveId(row, absIndex);
                  const isSelected = selectedSet.has(rowId);
                  const canExpand =
                    hasExpandCol && (rowExpandable ? rowExpandable(row, absIndex) : true);
                  const isExpanded = canExpand && expandedSet.has(rowId);
                  const rowKey = virtualized ? `vslot-${slotIdx}` : rowId;

                  return (
                    <React.Fragment key={rowKey}>
                      <tr
                        data-slot="table-row"
                        data-selected={isSelected ? '' : undefined}
                        data-interactive=""
                        className={
                          onRowClick
                            ? 'aui-tbl-tr aui-dt-row is-clickable'
                            : 'aui-tbl-tr aui-dt-row'
                        }
                        style={virtualized ? { height: effectiveRowHeight } : undefined}
                        onClick={onRowClick ? () => onRowClick(row, absIndex) : undefined}
                      >
                        {hasExpandCol ? (
                          <td
                            data-slot="table-cell"
                            data-align="center"
                            className="aui-tbl-td aui-dt-col-narrow"
                          >
                            {canExpand ? (
                              <button
                                type="button"
                                className="aui-dt-exp-btn"
                                aria-expanded={isExpanded}
                                aria-label={isExpanded ? '收起详情' : '展开详情'}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleExpand(rowId);
                                }}
                              >
                                <ChevronGlyph open={isExpanded} />
                              </button>
                            ) : null}
                          </td>
                        ) : null}

                        {hasSelectionCol ? (
                          <td
                            data-slot="table-cell"
                            data-align="center"
                            className="aui-tbl-td aui-dt-col-narrow"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {virtualized ? (
                              <FastCheckbox
                                checked={isSelected}
                                ariaLabel={`选择第 ${absIndex + 1} 行`}
                                onToggle={() =>
                                  setSelectedIds(
                                    toggleRowSelection(
                                      selectedIds,
                                      rowId,
                                      selectionMode === 'single' ? 'single' : 'multiple',
                                    ),
                                  )
                                }
                              />
                            ) : (
                              <Checkbox
                                aria-label={`选择第 ${absIndex + 1} 行`}
                                checked={isSelected}
                                onCheckedChange={() =>
                                  setSelectedIds(
                                    toggleRowSelection(
                                      selectedIds,
                                      rowId,
                                      selectionMode === 'single' ? 'single' : 'multiple',
                                    ),
                                  )
                                }
                              />
                            )}
                          </td>
                        ) : null}

                        {activeColumns.map((col) => {
                          const rawValue = readColumnValue(row, col, absIndex);
                          const content = col.render
                            ? col.render(rawValue, row, absIndex)
                            : rawValue == null
                              ? '—'
                              : String(rawValue);
                          return (
                            <td
                              key={col.key}
                              data-slot="table-cell"
                              data-align={col.align ?? 'left'}
                              data-mono={col.mono ? '' : undefined}
                              data-truncate={col.truncate ? '' : undefined}
                              className="aui-tbl-td"
                            >
                              {content}
                            </td>
                          );
                        })}
                      </tr>

                      {isExpanded && renderExpandedRow ? (
                        <TableRow interactive={false} className="aui-dt-exp-row">
                          <TableCell colSpan={totalColSpan} className="aui-dt-exp-cell">
                            {renderExpandedRow(row, absIndex)}
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </React.Fragment>
                  );
                })}

                {bottomSpacerHeight > 0 ? (
                  <tr aria-hidden="true" className="aui-dt-spacer">
                    <td colSpan={totalColSpan} style={{ height: bottomSpacerHeight }} />
                  </tr>
                ) : null}
              </>
            )}
          </TableBody>
        </Table>

        {effectivePaginated && processedRows.length > 0 ? (
          <div className="aui-dt-footer">
            <Pagination
              total={processedRows.length}
              page={pageData.page}
              onPageChange={setPage}
              pageSize={pageSize}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(1);
              }}
              pageSizeOptions={pageSizeOptions}
              labels={{ ...DEFAULT_PAGINATION_LABELS, ...paginationLabels }}
            />
          </div>
        ) : virtualized ? (
          <div className="aui-dt-status-bar">
            <span className="nums">
              共 <strong>{CN_NUM_FMT.format(processedRows.length)}</strong> 条记录
              {processedRows.length !== data.length
                ? `（已从 ${CN_NUM_FMT.format(data.length)} 条中筛选）`
                : ''}
            </span>
            {virtualRange && renderedRows.length > 0 ? (
              <span className="nums">
                视口渲染第 {virtualRange.startIndex + 1}–{virtualRange.endIndex + 1} 行（
                {renderedRows.length} 个 DOM 节点）
              </span>
            ) : null}
          </div>
        ) : null}
      </>
    ),
    [
      variant,
      dense,
      effectiveSticky,
      framed,
      radius,
      minWidth,
      virtualized,
      height,
      maxHeight,
      scrollbar,
      isEmpty,
      emptyContent,
      deferredGlobalFilter,
      label,
      handleTableScroll,
      hasExpandCol,
      hasSelectionCol,
      selectionMode,
      selectionSummary,
      handleToggleAll,
      activeColumns,
      sort,
      handleSortClick,
      columnFilterable,
      columnFilters,
      handleColumnFilterChange,
      loading,
      loadingRows,
      topSpacerHeight,
      totalColSpan,
      renderedRows,
      pageData.startIndex,
      pageData.page,
      resolveId,
      selectedSet,
      rowExpandable,
      expandedSet,
      effectiveRowHeight,
      onRowClick,
      handleToggleExpand,
      selectedIds,
      setSelectedIds,
      renderExpandedRow,
      bottomSpacerHeight,
      effectivePaginated,
      processedRows.length,
      setPage,
      pageSize,
      setPageSize,
      pageSizeOptions,
      paginationLabels,
      data.length,
      virtualRange,
    ],
  );

  return (
    <div
      ref={ref}
      data-slot="data-table"
      data-virtualized={virtualized ? '' : undefined}
      className={cn('aui-dd aui-dt', className)}
      {...props}
    >
      {showToolbar ? (
        <div className="aui-dt-toolbar">
          <div className="aui-dt-toolbar-left">
            {title != null ? <div className="aui-dt-title">{title}</div> : null}
            {hasSelectionCol && selectedIds.length > 0 ? (
              <div className="aui-dt-sel-pill" role="status" aria-live="polite">
                <span>
                  已选 <strong className="nums">{selectedIds.length}</strong> 项
                </span>
                <button
                  type="button"
                  className="aui-dt-sel-clear"
                  onClick={() => setSelectedIds([])}
                >
                  清空
                </button>
              </div>
            ) : null}
          </div>
          <div className="aui-dt-toolbar-right">
            {searchable ? (
              <DeferredDataTableSearch
                value={globalFilter}
                onCommit={handleGlobalSearchChange}
                placeholder={searchPlaceholder}
              />
            ) : null}
            {columnVisibilityMenu}
            {toolbarExtra}
          </div>
        </div>
      ) : null}

      {tableSection}
    </div>
  );
}

export const DataTable = React.forwardRef(DataTableInner) as <T>(
  props: DataTableProps<T> & { ref?: React.ForwardedRef<HTMLDivElement> },
) => React.ReactElement | null;
(DataTable as { displayName?: string }).displayName = 'DataTable';
