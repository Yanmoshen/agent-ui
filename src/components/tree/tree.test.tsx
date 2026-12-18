import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Tree } from './tree';
import {
  buildTreeIndex,
  computeTreeCheckSets,
  filterTreeNodes,
  flattenVisibleTree,
  resolveTreeKeyAction,
  splitHighlightSegments,
  toggleTreeNodeCheck,
  type TreeNodeData,
} from './tree-engine';

const SAMPLE_TREE: TreeNodeData[] = [
  {
    id: 'root',
    label: '集团总部',
    children: [
      {
        id: 'design',
        label: '设计部',
        children: [
          { id: 'd1', label: '交互设计组' },
          { id: 'd2', label: '视觉设计组' },
        ],
      },
      {
        id: 'eng',
        label: '研发部',
        children: [
          { id: 'e1', label: '前端架构组' },
          { id: 'e2', label: '冻结项目组', disabled: true },
        ],
      },
    ],
  },
];

describe('Tree engine', () => {
  it('cascades checks downward, skips disabled leaves, and rolls up indeterminate parents', () => {
    const index = buildTreeIndex(SAMPLE_TREE);

    // Checking one child of design makes design & root indeterminate
    const afterD1 = toggleTreeNodeCheck(SAMPLE_TREE, index, [], 'd1', true);
    const sets1 = computeTreeCheckSets(SAMPLE_TREE, afterD1, true);
    expect(sets1.checked.has('d1')).toBe(true);
    expect(sets1.checked.has('design')).toBe(false);
    expect(sets1.indeterminate.has('design')).toBe(true);
    expect(sets1.indeterminate.has('root')).toBe(true);

    // Checking d2 completes design -> design becomes fully checked, root still indeterminate
    const afterD2 = toggleTreeNodeCheck(SAMPLE_TREE, index, afterD1, 'd2', true);
    const sets2 = computeTreeCheckSets(SAMPLE_TREE, afterD2, true);
    expect(sets2.checked.has('design')).toBe(true);
    expect(sets2.indeterminate.has('design')).toBe(false);
    expect(sets2.indeterminate.has('root')).toBe(true);

    // Checking eng checks e1 (skips disabled e2), completing eng and root!
    const afterEng = toggleTreeNodeCheck(SAMPLE_TREE, index, afterD2, 'eng', true);
    const sets3 = computeTreeCheckSets(SAMPLE_TREE, afterEng, true);
    expect(sets3.checked.has('e1')).toBe(true);
    expect(sets3.checked.has('e2')).toBe(false);
    expect(sets3.checked.has('eng')).toBe(true);
    expect(sets3.checked.has('root')).toBe(true);
    expect(sets3.indeterminate.size).toBe(0);

    // Unchecking root clears everything
    const cleared = toggleTreeNodeCheck(SAMPLE_TREE, index, afterEng, 'root', true);
    expect(cleared).toEqual([]);
  });

  it('filters nodes while preserving & auto-expanding ancestors and splits highlight runs', () => {
    const res = filterTreeNodes(SAMPLE_TREE, '前端');
    expect(res.matchedIds.has('e1')).toBe(true);
    expect(res.visibleIds?.has('root')).toBe(true);
    expect(res.visibleIds?.has('eng')).toBe(true);
    expect(res.visibleIds?.has('design')).toBe(false);
    expect(res.autoExpandedIds.has('root')).toBe(true);
    expect(res.autoExpandedIds.has('eng')).toBe(true);

    expect(splitHighlightSegments('前端架构组', '架构')).toEqual([
      { text: '前端', matched: false },
      { text: '架构', matched: true },
      { text: '组', matched: false },
    ]);
  });

  it('resolves WAI-ARIA keyboard navigation actions', () => {
    const flat = flattenVisibleTree(SAMPLE_TREE, new Set(['root', 'design']));
    // root(0), design(1), d1(2), d2(3), eng(4)
    expect(flat.map((n) => n.id)).toEqual(['root', 'design', 'd1', 'd2', 'eng']);

    expect(resolveTreeKeyAction('ArrowDown', flat, 0, false)).toEqual({ type: 'focus', index: 1 });
    expect(resolveTreeKeyAction('ArrowUp', flat, 2, false)).toEqual({ type: 'focus', index: 1 });
    expect(resolveTreeKeyAction('End', flat, 0, false)).toEqual({ type: 'focus', index: 4 });
    expect(resolveTreeKeyAction('Home', flat, 4, false)).toEqual({ type: 'focus', index: 0 });
    // ArrowRight on collapsed parent expands it
    expect(resolveTreeKeyAction('ArrowRight', flat, 4, false)).toEqual({
      type: 'expand',
      id: 'eng',
    });
    // ArrowRight on expanded parent moves into first child
    expect(resolveTreeKeyAction('ArrowRight', flat, 1, false)).toEqual({ type: 'focus', index: 2 });
    // ArrowLeft on leaf moves to its parent
    expect(resolveTreeKeyAction('ArrowLeft', flat, 2, false)).toEqual({ type: 'focus', index: 1 });
    // ArrowLeft on expanded parent collapses it
    expect(resolveTreeKeyAction('ArrowLeft', flat, 1, false)).toEqual({
      type: 'collapse',
      id: 'design',
    });
    // Space checks when checkable
    expect(resolveTreeKeyAction(' ', flat, 2, true)).toEqual({ type: 'check', id: 'd1' });
  });
});

describe('Tree component', () => {
  it('supports search auto-expansion, checkbox cascade, and keyboard expand/collapse', () => {
    render(
      <Tree nodes={SAMPLE_TREE} defaultExpandedIds={['root']} checkable cascadeCheck searchable />,
    );

    const tree = screen.getByRole('tree');
    // Initially root, design, eng are visible
    expect(screen.getAllByRole('treeitem')).toHaveLength(3);

    // ArrowDown to design, ArrowRight expands design -> now 5 items
    fireEvent.keyDown(tree, { key: 'ArrowDown' });
    fireEvent.keyDown(tree, { key: 'ArrowRight' });
    expect(screen.getAllByRole('treeitem')).toHaveLength(5);

    // Check 交互设计组 -> parent 设计部 checkbox becomes indeterminate
    fireEvent.click(screen.getByRole('checkbox', { name: '勾选 交互设计组' }));
    expect(screen.getByRole('checkbox', { name: '勾选 设计部' })).toHaveAttribute(
      'data-state',
      'indeterminate',
    );

    // Search filters to 前端的祖先路径
    fireEvent.change(screen.getByRole('searchbox', { name: '搜索树节点' }), {
      target: { value: '前端' },
    });
    expect(screen.getByText('架构组')).toBeInTheDocument();
    expect(screen.queryByText('视觉设计组')).not.toBeInTheDocument();
  });
});
