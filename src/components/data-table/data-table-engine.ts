import type * as React from 'react';
import type { TableAlign } from '../table/table';

export type DataTableSortDirection = 'asc' | 'desc';

export interface DataTableSortState {
  key: string;
  direction: DataTableSortDirection;
}

export interface DataTableColumn<T> {
  /** Unique column key. */
  key: string;
  /** Column header label or node. */
  header: React.ReactNode;
  /** Property key or extractor function used for sorting, filtering, and default rendering. */
  accessor?: keyof T | ((row: T, index: number) => unknown);
  /** Custom cell renderer. */
  render?: (value: unknown, row: T, index: number) => React.ReactNode;
  /** Allow sorting on this column. Defaults to false. */
  sortable?: boolean;
  /** Custom comparator for sorting (ascending order). */
  sortBy?: (a: T, b: T) => number;
  /** Allow column-level filter input when `columnFilterable` is enabled. Defaults to true. */
  filterable?: boolean;
  /** Custom column filter predicate. */
  filterFn?: (value: unknown, query: string, row: T) => boolean;
  /** Placeholder text for column filter input. */
  filterPlaceholder?: string;
  /** Fixed or CSS column width. */
  width?: number | string;
  /** Minimum column width. */
  minWidth?: number | string;
  /** Horizontal alignment. Defaults to `left`. */
  align?: TableAlign;
  /** Monospace tabular numeral presentation. */
  mono?: boolean;
  /** Truncate cell text with ellipsis. */
  truncate?: boolean;
  /** Initial visibility when column toggle is used. Defaults to true. */
  defaultVisible?: boolean;
  /** Whether the column can be hidden via the column visibility menu. Defaults to true. */
  hideable?: boolean;
}

export type DataTableSelectionSummary = 'none' | 'some' | 'all';

const collator =
  typeof Intl !== 'undefined' && typeof Intl.Collator === 'function'
    ? new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' })
    : null;

/** Read raw value for a column from a row. */
export function readColumnValue<T>(row: T, column: DataTableColumn<T>, index: number): unknown {
  if (typeof column.accessor === 'function') {
    return column.accessor(row, index);
  }
  if (column.accessor != null) {
    return (row as Record<string, unknown>)[column.accessor as string];
  }
  return (row as Record<string, unknown>)[column.key];
}

/** Cycle sort state: null -> asc -> desc -> null (or switch to asc on a new column). */
export function cycleSortState(
  current: DataTableSortState | null,
  columnKey: string,
): DataTableSortState | null {
  if (!current || current.key !== columnKey) {
    return { key: columnKey, direction: 'asc' };
  }
  if (current.direction === 'asc') {
    return { key: columnKey, direction: 'desc' };
  }
  return null;
}

function compareUnknownValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return 0;
    if (Number.isNaN(a)) return 1;
    if (Number.isNaN(b)) return -1;
    return a - b;
  }
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() - b.getTime();
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return Number(a) - Number(b);
  }
  const sa = String(a);
  const sb = String(b);
  if (collator) return collator.compare(sa, sb);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

/**
 * Precompute a lowercase concatenated search string per row so 5,000+ rows filter in <1 ms.
 */
export function buildDataTableSearchIndex<T>(
  rows: readonly T[],
  columns: readonly DataTableColumn<T>[],
): string[] {
  const searchableCols = columns.filter((c) => c.filterable !== false);
  const index = new Array<string>(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    let combined = '';
    for (let c = 0; c < searchableCols.length; c++) {
      const val = readColumnValue(row, searchableCols[c]!, i);
      if (val != null) {
        combined += `${String(val)}\u0001`;
      }
    }
    index[i] = combined.toLowerCase();
  }
  return index;
}

/**
 * Precompute a row-keyed lowercase haystack map so filtering remains O(N) even after sorting.
 */
export function buildDataTableSearchMap<T>(
  rows: readonly T[],
  columns: readonly DataTableColumn<T>[],
): Map<T, string> {
  const searchableCols = columns.filter((c) => c.filterable !== false);
  const map = new Map<T, string>();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    let combined = '';
    for (let c = 0; c < searchableCols.length; c++) {
      const val = readColumnValue(row, searchableCols[c]!, i);
      if (val != null) {
        combined += `${String(val)}\u0001`;
      }
    }
    map.set(row, combined.toLowerCase());
  }
  return map;
}

/**
 * Filter rows by global search query and per-column filter map.
 * Uses an optional precomputed `searchIndex` (array or row-keyed Map) so 5,000+ rows filter in under 1 ms.
 */
export function filterDataTableRows<T>(
  rows: readonly T[],
  columns: readonly DataTableColumn<T>[],
  globalFilter: string,
  columnFilters: Readonly<Record<string, string>>,
  searchIndex?: readonly string[] | ReadonlyMap<T, string>,
): T[] {
  const gQuery = globalFilter.trim().toLowerCase();
  const activeColFilters: Array<{ col: DataTableColumn<T>; query: string; lower: string }> = [];

  for (const col of columns) {
    if (col.filterable === false) continue;
    const raw = columnFilters[col.key];
    if (raw && raw.trim().length > 0) {
      const q = raw.trim();
      activeColFilters.push({ col, query: q, lower: q.toLowerCase() });
    }
  }

  if (!gQuery && activeColFilters.length === 0) {
    return rows as T[];
  }

  const searchMap = searchIndex instanceof Map ? (searchIndex as ReadonlyMap<T, string>) : null;
  const searchArr =
    !searchMap && Array.isArray(searchIndex) && searchIndex.length === rows.length
      ? (searchIndex as readonly string[])
      : null;
  const usePrecomputed = Boolean(gQuery && (searchMap || searchArr));
  const searchableCols =
    gQuery && !usePrecomputed ? columns.filter((c) => c.filterable !== false) : [];
  const out: T[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    let matches = true;

    for (let f = 0; f < activeColFilters.length; f++) {
      const entry = activeColFilters[f]!;
      const val = readColumnValue(row, entry.col, i);
      const ok = entry.col.filterFn
        ? entry.col.filterFn(val, entry.query, row)
        : val != null && String(val).toLowerCase().includes(entry.lower);
      if (!ok) {
        matches = false;
        break;
      }
    }
    if (!matches) continue;

    if (gQuery) {
      if (searchMap) {
        const hay = searchMap.get(row);
        if (hay === undefined || !hay.includes(gQuery)) continue;
      } else if (searchArr) {
        if (!searchArr[i]!.includes(gQuery)) continue;
      } else {
        let found = false;
        for (let c = 0; c < searchableCols.length; c++) {
          const col = searchableCols[c]!;
          const val = readColumnValue(row, col, i);
          if (val != null && String(val).toLowerCase().includes(gQuery)) {
            found = true;
            break;
          }
        }
        if (!found) continue;
      }
    }

    out.push(row);
  }

  return out;
}

/**
 * Fast stable sort for 5,000+ rows with zero-allocation numeric fast path.
 */
export function sortDataTableRows<T>(
  rows: readonly T[],
  columns: readonly DataTableColumn<T>[],
  sort: DataTableSortState | null,
): T[] {
  if (!sort || rows.length <= 1) return rows as T[];
  const col = columns.find((c) => c.key === sort.key);
  if (!col) return rows as T[];

  const dir = sort.direction === 'asc' ? 1 : -1;

  if (col.sortBy) {
    const custom = col.sortBy;
    const out = rows.slice();
    out.sort((a, b) => custom(a, b) * dir);
    return out;
  }

  const prop =
    typeof col.accessor === 'string' ? col.accessor : col.accessor == null ? col.key : null;

  if (prop !== null) {
    let allNumbers = true;
    let hasSpecial = false;
    for (let i = 0; i < rows.length; i++) {
      const v = (rows[i] as Record<string, unknown>)[prop];
      if (typeof v === 'number') {
        if (Number.isNaN(v)) hasSpecial = true;
      } else if (v == null) {
        hasSpecial = true;
      } else {
        allNumbers = false;
        break;
      }
    }

    if (allNumbers) {
      const out = rows.slice();
      if (!hasSpecial) {
        if (dir === 1) {
          out.sort(
            (a, b) => (a as Record<string, number>)[prop]! - (b as Record<string, number>)[prop]!,
          );
        } else {
          out.sort(
            (a, b) => (b as Record<string, number>)[prop]! - (a as Record<string, number>)[prop]!,
          );
        }
      } else {
        out.sort((a, b) => {
          const av = (a as Record<string, unknown>)[prop];
          const bv = (b as Record<string, unknown>)[prop];
          if (av === bv) return 0;
          if (av == null) return dir;
          if (bv == null) return -dir;
          const an = av as number;
          const bn = bv as number;
          if (Number.isNaN(an) && Number.isNaN(bn)) return 0;
          if (Number.isNaN(an)) return dir;
          if (Number.isNaN(bn)) return -dir;
          return (an - bn) * dir;
        });
      }
      return out;
    }

    const out = rows.slice();
    out.sort(
      (a, b) =>
        compareUnknownValues(
          (a as Record<string, unknown>)[prop],
          (b as Record<string, unknown>)[prop],
        ) * dir,
    );
    return out;
  }

  const decorated = rows.map((row, idx) => ({
    row,
    idx,
    val: readColumnValue(row, col, idx),
  }));
  decorated.sort((a, b) => {
    const cmp = compareUnknownValues(a.val, b.val);
    return cmp !== 0 ? cmp * dir : a.idx - b.idx;
  });
  return decorated.map((x) => x.row);
}

/** Slice a page of rows with 1-based page index clamping. */
export function paginateDataTableRows<T>(
  rows: readonly T[],
  page: number,
  pageSize: number,
): { rows: T[]; page: number; pageCount: number; startIndex: number } {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const pageCount = Math.max(1, Math.ceil(rows.length / safeSize));
  const safePage = Math.min(Math.max(1, Math.floor(page)), pageCount);
  const startIndex = (safePage - 1) * safeSize;
  return {
    rows: rows.slice(startIndex, startIndex + safeSize),
    page: safePage,
    pageCount,
    startIndex,
  };
}

/** Compute header checkbox state across a set of row IDs. */
export function computeSelectionSummary(
  rowIds: readonly string[],
  selectedSet: ReadonlySet<string>,
): DataTableSelectionSummary {
  if (rowIds.length === 0 || selectedSet.size === 0) return 'none';
  let count = 0;
  for (let i = 0; i < rowIds.length; i++) {
    if (selectedSet.has(rowIds[i]!)) count++;
  }
  if (count === 0) return 'none';
  if (count === rowIds.length) return 'all';
  return 'some';
}

/** Toggle selection for all provided `rowIds` (select all if not all selected, else clear them). */
export function toggleAllSelection(
  currentSelected: readonly string[],
  rowIds: readonly string[],
): string[] {
  const set = new Set(currentSelected);
  const summary = computeSelectionSummary(rowIds, set);
  if (summary === 'all') {
    for (const id of rowIds) set.delete(id);
  } else {
    for (const id of rowIds) set.add(id);
  }
  return Array.from(set);
}

/** Toggle a single row ID under `single` or `multiple` selection mode. */
export function toggleRowSelection(
  currentSelected: readonly string[],
  rowId: string,
  mode: 'single' | 'multiple',
): string[] {
  if (mode === 'single') {
    return currentSelected.length === 1 && currentSelected[0] === rowId ? [] : [rowId];
  }
  const set = new Set(currentSelected);
  if (set.has(rowId)) set.delete(rowId);
  else set.add(rowId);
  return Array.from(set);
}
