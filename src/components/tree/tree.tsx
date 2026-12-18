import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import { Checkbox } from '../checkbox/checkbox';
import { EmptyState } from '../empty-state/empty-state';
import { SearchInput } from '../search-input/search-input';
import { computeFixedRange } from '../virtual-list/virtual-math';
import {
  buildTreeIndex,
  computeTreeCheckSets,
  filterTreeNodes,
  flattenVisibleTree,
  resolveTreeKeyAction,
  splitHighlightSegments,
  toggleTreeNodeCheck,
  type FlattenedTreeNode,
  type TreeNodeData,
} from './tree-engine';

export type TreeSelectionMode = 'single' | 'multiple' | 'none';

export interface TreeNodeRenderState {
  depth: number;
  hasChildren: boolean;
  isExpanded: boolean;
  isSelected: boolean;
  isChecked: boolean;
  isIndeterminate: boolean;
  isMatched: boolean;
  isDisabled: boolean;
}

export interface TreeProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  /** Hierarchical tree data. */
  nodes: readonly TreeNodeData[];
  /** Controlled expanded node IDs. */
  expandedIds?: readonly string[];
  /** Initial expanded node IDs. */
  defaultExpandedIds?: readonly string[];
  /** Expand every branch on initial mount. Defaults to false. */
  defaultExpandAll?: boolean;
  onExpandedIdsChange?: (ids: string[]) => void;

  /** Selection mode (`single | multiple | none`). Defaults to `single`. */
  selectionMode?: TreeSelectionMode;
  selectedIds?: readonly string[];
  defaultSelectedIds?: readonly string[];
  onSelectedIdsChange?: (ids: string[]) => void;

  /** Enable tri-state checkboxes on every node. Defaults to false. */
  checkable?: boolean;
  /** Cascade check/uncheck to descendants and compute indeterminate parents. Defaults to true. */
  cascadeCheck?: boolean;
  checkedIds?: readonly string[];
  defaultCheckedIds?: readonly string[];
  onCheckedIdsChange?: (ids: string[]) => void;

  /** Show built-in search box with match highlighting & ancestor auto-expand. Defaults to false. */
  searchable?: boolean;
  searchQuery?: string;
  defaultSearchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  searchPlaceholder?: string;
  /** Custom filter matcher. */
  filterMatch?: (node: TreeNodeData, query: string) => boolean;

  /** Indentation per nesting level in px. Defaults to 20. */
  indentSize?: number;
  /** Row height in px (also used as stride when `virtualized` is true). Defaults to 34. */
  rowHeight?: number;
  /** Show subtle vertical hierarchy guide lines. Defaults to true. */
  showLines?: boolean;
  /** Enable windowed rendering for 1,000+ nodes. Defaults to false. */
  virtualized?: boolean;
  /** Viewport height in px when `virtualized` is true. Defaults to 380. */
  height?: number;
  /** Extra rows rendered above/below viewport when `virtualized`. Defaults to 8. */
  overscan?: number;

  /** Wrap tree in a warm kraft card surface. Defaults to true. */
  bordered?: boolean;
  /** Corner radius in px when `bordered`. Defaults to 8. */
  radius?: number;
  /** Custom node icon renderer. */
  renderIcon?: (node: TreeNodeData, state: TreeNodeRenderState) => React.ReactNode;
  /** Custom node label/content renderer. */
  renderNode?: (node: TreeNodeData, state: TreeNodeRenderState) => React.ReactNode;
  /** Custom empty content when nodes or search results are empty. */
  emptyContent?: React.ReactNode;
  /** Accessible name for the `role="tree"` container. */
  label?: string;
  /** Node activation callback (click or Enter). */
  onNodeClick?: (node: TreeNodeData) => void;
}

const EMPTY_IDS: string[] = [];

const DeferredTreeSearch = React.memo(function DeferredTreeSearch({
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
      clearLabel="清空节点搜索"
      aria-label="搜索树节点"
      className="aui-tree-search"
    />
  );
});

function CaretIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      className={expanded ? 'aui-tree-caret is-open' : 'aui-tree-caret'}
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <path d="M6 3.5L10.5 8L6 12.5" />
    </svg>
  );
}

function DefaultNodeIcon({
  hasChildren,
  isExpanded,
}: {
  hasChildren: boolean;
  isExpanded: boolean;
}) {
  if (hasChildren) {
    return (
      <svg className="aui-tree-def-icon is-folder" viewBox="0 0 16 16" aria-hidden="true">
        {isExpanded ? (
          <path d="M1.8 4.2A1.2 1.2 0 0 1 3 3h3l1.4 1.5H13A1.2 1.2 0 0 1 14.2 5.7v.6H2.6l-.8 5.2V4.2Zm1.5 3.1h10.9l-1 5.1a1.2 1.2 0 0 1-1.2 1H3a1.2 1.2 0 0 1-1.2-1.4l1.5-4.7Z" />
        ) : (
          <path d="M2 4.2A1.2 1.2 0 0 1 3.2 3h2.9l1.4 1.5h5.3A1.2 1.2 0 0 1 14 5.7v6.1A1.2 1.2 0 0 1 12.8 13H3.2A1.2 1.2 0 0 1 2 11.8V4.2Z" />
        )}
      </svg>
    );
  }
  return (
    <svg className="aui-tree-def-icon is-leaf" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 2.5h5.2L12.5 5.8v7.7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1Zm4.8 1.2v2.6h2.6" />
    </svg>
  );
}

function FastTreeCheckbox({
  checked,
  indeterminate,
  disabled,
  ariaLabel,
  onToggle,
}: {
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  ariaLabel: string;
  onToggle: () => void;
}) {
  const state = indeterminate ? 'indeterminate' : checked ? 'checked' : 'unchecked';
  return (
    <button
      type="button"
      role="checkbox"
      tabIndex={-1}
      disabled={disabled}
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={ariaLabel}
      data-state={state}
      className="aui-dd-chk"
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onToggle();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="aui-dd-chk-svg">
        {indeterminate ? (
          <path d="M6 12h12" className="aui-dd-chk-dash" />
        ) : (
          <path d="M20 6 9 17l-5-5" className="aui-dd-chk-tick" />
        )}
      </svg>
    </button>
  );
}

/**
 * Hierarchical tree view with keyboard navigation (Arrow/Home/End/Enter/Space),
 * cascade tri-state checkboxes, search filter with match highlighting, and optional
 * flattened windowing for 1,000+ nodes.
 */
export const Tree = React.forwardRef<HTMLDivElement, TreeProps>(
  (
    {
      nodes,
      expandedIds: expandedProp,
      defaultExpandedIds,
      defaultExpandAll = false,
      onExpandedIdsChange,
      selectionMode = 'single',
      selectedIds: selectedProp,
      defaultSelectedIds,
      onSelectedIdsChange,
      checkable = false,
      cascadeCheck = true,
      checkedIds: checkedProp,
      defaultCheckedIds,
      onCheckedIdsChange,
      searchable = false,
      searchQuery: searchProp,
      defaultSearchQuery = '',
      onSearchQueryChange,
      searchPlaceholder = '搜索节点…',
      filterMatch,
      indentSize = 20,
      rowHeight = 34,
      showLines = true,
      virtualized = false,
      height = 380,
      overscan = 1,
      bordered = true,
      radius = 8,
      renderIcon,
      renderNode,
      emptyContent,
      label = '树形视图',
      onNodeClick,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const index = React.useMemo(() => buildTreeIndex(nodes), [nodes]);

    const [expandedIds, setExpandedIds] = useControllableState<string[]>({
      value: expandedProp ? [...expandedProp] : undefined,
      defaultValue: defaultExpandedIds
        ? [...defaultExpandedIds]
        : defaultExpandAll
          ? index.allParentIds
          : EMPTY_IDS,
      onChange: onExpandedIdsChange,
    });

    const [selectedIds, setSelectedIds] = useControllableState<string[]>({
      value: selectedProp ? [...selectedProp] : undefined,
      defaultValue: defaultSelectedIds ? [...defaultSelectedIds] : EMPTY_IDS,
      onChange: onSelectedIdsChange,
    });

    const [checkedIds, setCheckedIds] = useControllableState<string[]>({
      value: checkedProp ? [...checkedProp] : undefined,
      defaultValue: defaultCheckedIds ? [...defaultCheckedIds] : EMPTY_IDS,
      onChange: onCheckedIdsChange,
    });

    const [searchQuery, setSearchQuery] = useControllableState<string>({
      value: searchProp,
      defaultValue: defaultSearchQuery,
      onChange: onSearchQueryChange,
    });

    const deferredSearchQuery = React.useDeferredValue(searchQuery);

    const filterResult = React.useMemo(
      () => filterTreeNodes(nodes, deferredSearchQuery, filterMatch, index.labelLowerMap),
      [nodes, deferredSearchQuery, filterMatch, index.labelLowerMap],
    );

    const effectiveExpandedSet = React.useMemo(() => {
      const set = new Set(expandedIds);
      if (filterResult.autoExpandedIds.size > 0) {
        filterResult.autoExpandedIds.forEach((id) => set.add(id));
      }
      return set;
    }, [expandedIds, filterResult.autoExpandedIds]);

    const flatNodes = React.useMemo(
      () => flattenVisibleTree(nodes, effectiveExpandedSet, filterResult.visibleIds),
      [nodes, effectiveExpandedSet, filterResult.visibleIds],
    );

    const checkSets = React.useMemo(
      () =>
        checkable
          ? computeTreeCheckSets(nodes, checkedIds, cascadeCheck)
          : { checked: new Set<string>(), indeterminate: new Set<string>() },
      [checkable, nodes, checkedIds, cascadeCheck],
    );

    const selectedSet = React.useMemo(() => new Set(selectedIds), [selectedIds]);

    // Roving active node ID
    const [focusedId, setFocusedId] = React.useState<string | null>(null);
    const activeIndex = React.useMemo(() => {
      if (flatNodes.length === 0) return -1;
      if (focusedId) {
        const idx = flatNodes.findIndex((f) => f.id === focusedId);
        if (idx >= 0) return idx;
      }
      return 0;
    }, [flatNodes, focusedId]);

    const viewportRef = React.useRef<HTMLDivElement>(null);
    const scrollTopRef = React.useRef(0);
    const rowRefs = React.useRef<Map<string, HTMLDivElement>>(new Map());
    const [scrollTop, setScrollTop] = React.useState(0);
    const rafRef = React.useRef<number | null>(null);

    React.useEffect(
      () => () => {
        if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      },
      [],
    );

    const handleScroll: React.UIEventHandler<HTMLDivElement> = React.useCallback(
      (e) => {
        if (!virtualized) return;
        const top = e.currentTarget.scrollTop;
        scrollTopRef.current = top;
        if (rafRef.current != null) return;
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          setScrollTop(scrollTopRef.current);
        });
      },
      [virtualized],
    );

    const didMountSearchRef = React.useRef(false);
    React.useEffect(() => {
      if (!didMountSearchRef.current) {
        didMountSearchRef.current = true;
        return;
      }
      if (virtualized && scrollTopRef.current !== 0) {
        scrollTopRef.current = 0;
        if (viewportRef.current) viewportRef.current.scrollTop = 0;
        setScrollTop(0);
      }
    }, [virtualized, deferredSearchQuery]);

    const toggleExpand = React.useCallback(
      (id: string) => {
        React.startTransition(() => {
          const next = new Set(expandedIds);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          setExpandedIds(Array.from(next));
        });
      },
      [expandedIds, setExpandedIds],
    );

    const setExpandSingle = React.useCallback(
      (id: string, open: boolean) => {
        React.startTransition(() => {
          const next = new Set(expandedIds);
          if (open) next.add(id);
          else next.delete(id);
          setExpandedIds(Array.from(next));
        });
      },
      [expandedIds, setExpandedIds],
    );

    const handleSelect = React.useCallback(
      (node: TreeNodeData) => {
        if (node.disabled) return;
        onNodeClick?.(node);
        if (selectionMode === 'none') return;
        if (selectionMode === 'single') {
          setSelectedIds([node.id]);
          return;
        }
        const next = new Set(selectedIds);
        if (next.has(node.id)) next.delete(node.id);
        else next.add(node.id);
        setSelectedIds(Array.from(next));
      },
      [onNodeClick, selectionMode, selectedIds, setSelectedIds],
    );

    const handleToggleCheck = React.useCallback(
      (nodeId: string) => {
        const next = toggleTreeNodeCheck(nodes, index, checkedIds, nodeId, cascadeCheck);
        setCheckedIds(next);
      },
      [nodes, index, checkedIds, cascadeCheck, setCheckedIds],
    );

    const focusFlatIndex = React.useCallback(
      (idx: number) => {
        const target = flatNodes[idx];
        if (!target) return;
        setFocusedId(target.id);
        if (virtualized && viewportRef.current) {
          const vp = viewportRef.current;
          const itemTop = idx * rowHeight;
          const itemBottom = itemTop + rowHeight;
          if (itemTop < scrollTopRef.current) {
            scrollTopRef.current = itemTop;
            vp.scrollTop = itemTop;
            setScrollTop(itemTop);
          } else if (itemBottom > scrollTopRef.current + height) {
            const nextTop = Math.max(0, itemBottom - height);
            scrollTopRef.current = nextTop;
            vp.scrollTop = nextTop;
            setScrollTop(nextTop);
          }
        }
        requestAnimationFrame(() => {
          const el =
            rowRefs.current.get(target.id) ??
            viewportRef.current?.querySelector<HTMLElement>(
              `[data-node-id="${CSS.escape(target.id)}"]`,
            );
          el?.focus();
        });
      },
      [flatNodes, virtualized, rowHeight, height],
    );

    const handleKeyDown = React.useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (flatNodes.length === 0) return;
        const action = resolveTreeKeyAction(e.key, flatNodes, activeIndex, checkable);
        if (!action) return;
        e.preventDefault();

        if (action.type === 'focus') {
          focusFlatIndex(action.index);
        } else if (action.type === 'expand') {
          setExpandSingle(action.id, true);
        } else if (action.type === 'collapse') {
          setExpandSingle(action.id, false);
        } else if (action.type === 'check') {
          handleToggleCheck(action.id);
        } else if (action.type === 'activate') {
          const node = index.nodeMap.get(action.id);
          if (node) handleSelect(node);
        }
      },
      [
        flatNodes,
        activeIndex,
        checkable,
        focusFlatIndex,
        setExpandSingle,
        handleToggleCheck,
        index.nodeMap,
        handleSelect,
      ],
    );

    // Virtual window
    const vRange = React.useMemo(() => {
      if (!virtualized) return null;
      return computeFixedRange(scrollTop, height, flatNodes.length, rowHeight, overscan, 0);
    }, [virtualized, scrollTop, height, flatNodes.length, rowHeight, overscan]);

    const visibleItems: Array<{ item: FlattenedTreeNode; flatIndex: number }> =
      React.useMemo(() => {
        if (!virtualized || !vRange) {
          return flatNodes.map((item, flatIndex) => ({ item, flatIndex }));
        }
        if (vRange.endIndex < vRange.startIndex) return [];
        const out: Array<{ item: FlattenedTreeNode; flatIndex: number }> = [];
        for (let i = vRange.startIndex; i <= vRange.endIndex; i++) {
          const item = flatNodes[i];
          if (item) out.push({ item, flatIndex: i });
        }
        return out;
      }, [virtualized, vRange, flatNodes]);

    const totalHeight = flatNodes.length * rowHeight;
    const deferredTrimmed = deferredSearchQuery.trim();

    // Memoize the tree viewport against deferredSearchQuery so typing into SearchInput
    // never reconciles or relayouts tree rows synchronously inside keydown/input.
    const viewportNode = React.useMemo(() => {
      const renderRow = (item: FlattenedTreeNode, flatIndex: number, slotIdx: number) => {
        const { node, depth, hasChildren, isExpanded } = item;
        const isSelected = selectedSet.has(node.id);
        const isChecked = checkSets.checked.has(node.id);
        const isIndeterminate = checkSets.indeterminate.has(node.id);
        const isMatched = filterResult.matchedIds.has(node.id);
        const isDisabled = Boolean(node.disabled);
        const isFocusable = flatIndex === activeIndex;
        const rowKey = virtualized ? `tslot-${slotIdx}` : item.id;

        const state: TreeNodeRenderState = {
          depth,
          hasChildren,
          isExpanded,
          isSelected,
          isChecked,
          isIndeterminate,
          isMatched,
          isDisabled,
        };

        const customIconNode = renderIcon
          ? renderIcon(node, state)
          : node.icon !== undefined
            ? node.icon
            : undefined;

        const labelNode = renderNode ? (
          renderNode(node, state)
        ) : deferredTrimmed ? (
          <span className="aui-tree-label">
            {splitHighlightSegments(node.label, deferredSearchQuery).map((seg, sIdx) =>
              seg.matched ? (
                <mark key={sIdx} className="aui-tree-hl">
                  {seg.text}
                </mark>
              ) : (
                <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
              ),
            )}
          </span>
        ) : (
          <span className="aui-tree-label">{node.label}</span>
        );

        const hasLines = showLines && depth > 0;
        const rowStyle = {
          paddingLeft: `${10 + depth * indentSize}px`,
          height: `${rowHeight}px`,
          ...(hasLines ? ({ '--aui-tree-depth': depth } as React.CSSProperties) : null),
          ...(virtualized
            ? {
                position: 'absolute' as const,
                top: 0,
                left: 0,
                right: 0,
                transform: `translate3d(0, ${flatIndex * rowHeight}px, 0)`,
              }
            : null),
        };

        return (
          <div
            key={rowKey}
            ref={
              virtualized
                ? undefined
                : (el) => {
                    if (el) rowRefs.current.set(item.id, el);
                    else rowRefs.current.delete(item.id);
                  }
            }
            role="treeitem"
            tabIndex={isFocusable ? 0 : -1}
            aria-level={depth + 1}
            aria-setsize={item.setSize}
            aria-posinset={item.posInSet}
            aria-expanded={hasChildren ? isExpanded : undefined}
            aria-selected={selectionMode !== 'none' ? isSelected : undefined}
            aria-checked={checkable ? (isIndeterminate ? 'mixed' : isChecked) : undefined}
            aria-disabled={isDisabled || undefined}
            data-node-id={item.id}
            data-selected={isSelected ? '' : undefined}
            data-matched={isMatched ? '' : undefined}
            data-disabled={isDisabled ? '' : undefined}
            data-lines={hasLines ? '' : undefined}
            className="aui-tree-item"
            style={rowStyle}
            onFocus={() => setFocusedId(item.id)}
            onClick={() => {
              setFocusedId(item.id);
              handleSelect(node);
            }}
            onDoubleClick={() => {
              if (hasChildren) toggleExpand(item.id);
            }}
          >
            <button
              type="button"
              tabIndex={-1}
              className={hasChildren ? 'aui-tree-toggle' : 'aui-tree-toggle is-leaf'}
              aria-label={
                hasChildren ? (isExpanded ? `收起 ${node.label}` : `展开 ${node.label}`) : undefined
              }
              aria-hidden={!hasChildren || undefined}
              disabled={!hasChildren}
              onClick={(e) => {
                e.stopPropagation();
                if (hasChildren) toggleExpand(item.id);
              }}
            >
              {hasChildren ? <CaretIcon expanded={isExpanded} /> : null}
            </button>

            {checkable ? (
              virtualized ? (
                <FastTreeCheckbox
                  checked={isChecked}
                  indeterminate={isIndeterminate}
                  disabled={isDisabled}
                  ariaLabel={`勾选 ${node.label}`}
                  onToggle={() => handleToggleCheck(item.id)}
                />
              ) : (
                <span className="aui-tree-check" onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    tabIndex={-1}
                    disabled={isDisabled}
                    aria-label={`勾选 ${node.label}`}
                    checked={isIndeterminate ? 'indeterminate' : isChecked}
                    onCheckedChange={() => handleToggleCheck(item.id)}
                  />
                </span>
              )
            ) : null}

            {customIconNode !== undefined ? (
              customIconNode != null ? (
                <span className="aui-tree-icon">{customIconNode}</span>
              ) : null
            ) : (
              <DefaultNodeIcon hasChildren={hasChildren} isExpanded={isExpanded} />
            )}
            {labelNode}
            {node.meta != null ? <span className="aui-tree-meta">{node.meta}</span> : null}
          </div>
        );
      };

      return (
        <div
          ref={viewportRef}
          role="tree"
          aria-label={label}
          aria-multiselectable={selectionMode === 'multiple' || undefined}
          className="aui-tree-viewport"
          style={virtualized ? { height } : undefined}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
        >
          {flatNodes.length === 0 ? (
            <div className="aui-tree-empty">
              {emptyContent ?? (
                <EmptyState
                  illustration={deferredTrimmed ? 'search' : 'empty'}
                  title={deferredTrimmed ? '未找到匹配节点' : '暂无节点数据'}
                />
              )}
            </div>
          ) : virtualized ? (
            <div className="aui-tree-canvas" style={{ height: totalHeight }}>
              {visibleItems.map(({ item, flatIndex }, slotIdx) =>
                renderRow(item, flatIndex, slotIdx),
              )}
            </div>
          ) : (
            <div className="aui-tree-list">
              {visibleItems.map(({ item, flatIndex }, slotIdx) =>
                renderRow(item, flatIndex, slotIdx),
              )}
            </div>
          )}
        </div>
      );
    }, [
      selectedSet,
      checkSets,
      filterResult.matchedIds,
      activeIndex,
      virtualized,
      renderIcon,
      renderNode,
      deferredTrimmed,
      deferredSearchQuery,
      showLines,
      indentSize,
      rowHeight,
      selectionMode,
      checkable,
      handleSelect,
      toggleExpand,
      handleToggleCheck,
      label,
      height,
      handleScroll,
      handleKeyDown,
      flatNodes.length,
      emptyContent,
      totalHeight,
      visibleItems,
    ]);

    const rootStyle = {
      ...style,
      '--aui-tree-indent': `${indentSize}px`,
      ...(bordered ? { '--aui-tree-radius': `${radius}px` } : null),
    } as React.CSSProperties;

    return (
      <div
        ref={ref}
        data-slot="tree"
        data-bordered={bordered ? '' : undefined}
        data-virtualized={virtualized ? '' : undefined}
        className={cn('aui-dd aui-tree-wrap', className)}
        style={rootStyle}
        {...props}
      >
        {searchable ? (
          <div className="aui-tree-toolbar">
            <DeferredTreeSearch
              value={searchQuery}
              onCommit={setSearchQuery}
              placeholder={searchPlaceholder}
            />
            <span
              className="aui-tree-match-count nums"
              data-empty={!deferredTrimmed ? '' : undefined}
              aria-live="polite"
            >
              {deferredTrimmed ? `匹配 ${filterResult.matchedIds.size} 项` : ''}
            </span>
          </div>
        ) : null}

        {viewportNode}
      </div>
    );
  },
);
Tree.displayName = 'Tree';
