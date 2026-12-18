import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DataTable } from './data-table';
import {
  computeSelectionSummary,
  cycleSortState,
  filterDataTableRows,
  paginateDataTableRows,
  sortDataTableRows,
  toggleAllSelection,
  toggleRowSelection,
  type DataTableColumn,
} from './data-table-engine';

interface Row {
  id: string;
  name: string;
  city: string;
  amount: number;
}

const ROWS: Row[] = [
  { id: '1', name: '林清和', city: '上海', amount: 3200 },
  { id: '2', name: '周以安', city: '北京', amount: 1500 },
  { id: '3', name: '沈知微', city: '上海', amount: 4800 },
  { id: '4', name: '陈默', city: '深圳', amount: 900 },
  { id: '5', name: '顾南枝', city: '杭州', amount: 2600 },
];

const COLS: DataTableColumn<Row>[] = [
  { key: 'name', header: '姓名', accessor: 'name', sortable: true },
  { key: 'city', header: '城市', accessor: 'city', sortable: true },
  { key: 'amount', header: '金额', accessor: 'amount', sortable: true },
];

describe('DataTable engine', () => {
  it('cycles sort state asc -> desc -> null and switches cleanly on a new column', () => {
    const s1 = cycleSortState(null, 'amount');
    expect(s1).toEqual({ key: 'amount', direction: 'asc' });
    const s2 = cycleSortState(s1, 'amount');
    expect(s2).toEqual({ key: 'amount', direction: 'desc' });
    const s3 = cycleSortState(s2, 'amount');
    expect(s3).toBeNull();
    const s4 = cycleSortState(s1, 'name');
    expect(s4).toEqual({ key: 'name', direction: 'asc' });
  });

  it('sorts numeric values ascending and descending stably', () => {
    const asc = sortDataTableRows(ROWS, COLS, { key: 'amount', direction: 'asc' });
    expect(asc.map((r) => r.amount)).toEqual([900, 1500, 2600, 3200, 4800]);
    const desc = sortDataTableRows(ROWS, COLS, { key: 'amount', direction: 'desc' });
    expect(desc.map((r) => r.amount)).toEqual([4800, 3200, 2600, 1500, 900]);
  });

  it('filters by global query and per-column filters combined', () => {
    const byGlobal = filterDataTableRows(ROWS, COLS, '上海', {});
    expect(byGlobal.map((r) => r.id)).toEqual(['1', '3']);

    const byBoth = filterDataTableRows(ROWS, COLS, '上海', { name: '沈' });
    expect(byBoth.map((r) => r.id)).toEqual(['3']);
  });

  it('paginates with clamped page indices', () => {
    const p1 = paginateDataTableRows(ROWS, 1, 2);
    expect(p1.pageCount).toBe(3);
    expect(p1.rows.map((r) => r.id)).toEqual(['1', '2']);

    const p99 = paginateDataTableRows(ROWS, 99, 2);
    expect(p99.page).toBe(3);
    expect(p99.rows.map((r) => r.id)).toEqual(['5']);
  });

  it('computes none / some / all selection states and toggles correctly', () => {
    const scope = ['1', '2', '3'];
    expect(computeSelectionSummary(scope, new Set())).toBe('none');
    expect(computeSelectionSummary(scope, new Set(['2']))).toBe('some');
    expect(computeSelectionSummary(scope, new Set(['1', '2', '3']))).toBe('all');

    const all = toggleAllSelection(['1'], scope);
    expect(all.sort()).toEqual(['1', '2', '3']);
    expect(toggleAllSelection(all, scope)).toEqual([]);

    expect(toggleRowSelection(['1'], '2', 'single')).toEqual(['2']);
    expect(toggleRowSelection(['2'], '2', 'single')).toEqual([]);
    expect(toggleRowSelection(['1'], '2', 'multiple')).toEqual(['1', '2']);
  });
});

describe('DataTable component', () => {
  it('sorts, filters, selects with indeterminate header checkbox, and expands rows', () => {
    render(
      <DataTable<Row>
        data={ROWS}
        columns={COLS}
        getRowId={(r) => r.id}
        searchable
        selectionMode="multiple"
        defaultPageSize={10}
        renderExpandedRow={(r) => (
          <div>
            详情：{r.name}-{r.city}
          </div>
        )}
      />,
    );

    // Click sort on 金额 (asc -> first row should be 陈默 900)
    const amountBtn = screen.getByRole('button', { name: '金额' });
    fireEvent.click(amountBtn);
    let cells = screen.getAllByRole('row');
    expect(cells[1]).toHaveTextContent('陈默');

    // Click again for desc -> first row should be 沈知微 4800
    fireEvent.click(amountBtn);
    cells = screen.getAllByRole('row');
    expect(cells[1]).toHaveTextContent('沈知微');

    // Select one row -> header checkbox becomes indeterminate
    const firstRowCheckbox = screen.getByRole('checkbox', { name: '选择第 1 行' });
    fireEvent.click(firstRowCheckbox);
    const selectAll = screen.getByRole('checkbox', { name: '全选当前页' });
    expect(selectAll).toHaveAttribute('data-state', 'indeterminate');

    // Expand first row
    const expandBtns = screen.getAllByRole('button', { name: '展开详情' });
    fireEvent.click(expandBtns[0]!);
    expect(screen.getByText('详情：沈知微-上海')).toBeInTheDocument();

    // Global search narrows rows
    const search = screen.getByRole('searchbox', { name: '搜索表格' });
    fireEvent.change(search, { target: { value: '深圳' } });
    expect(screen.getByText('陈默')).toBeInTheDocument();
    expect(screen.queryByText('林清和')).not.toBeInTheDocument();
  });

  it('windows DOM rows in virtualized mode for 5,000 rows', () => {
    const big = Array.from({ length: 5_000 }, (_, i) => ({
      id: `R-${i}`,
      name: `用户${i}`,
      city: '上海',
      amount: i * 10,
    }));
    const { container } = render(
      <DataTable<Row> data={big} columns={COLS} getRowId={(r) => r.id} virtualized height={320} />,
    );
    const rendered = container.querySelectorAll('.aui-dt-row').length;
    expect(rendered).toBeGreaterThan(0);
    expect(rendered).toBeLessThan(35);
  });
});
