import type * as React from 'react';

export interface TreeNodeData {
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  meta?: React.ReactNode;
  children?: readonly TreeNodeData[];
  data?: unknown;
}

export interface FlattenedTreeNode {
  id: string;
  node: TreeNodeData;
  depth: number;
  parentId: string | null;
  hasChildren: boolean;
  isExpanded: boolean;
  posInSet: number;
  setSize: number;
}

export interface TreeIndex {
  nodeMap: Map<string, TreeNodeData>;
  parentMap: Map<string, string | null>;
  childrenMap: Map<string, string[]>;
  labelLowerMap: Map<string, string>;
  allParentIds: string[];
}

/** Build O(1) lookup tables for arbitrary tree depth in a single traversal. */
export function buildTreeIndex(nodes: readonly TreeNodeData[]): TreeIndex {
  const nodeMap = new Map<string, TreeNodeData>();
  const parentMap = new Map<string, string | null>();
  const childrenMap = new Map<string, string[]>();
  const labelLowerMap = new Map<string, string>();
  const allParentIds: string[] = [];

  const stack: Array<{ node: TreeNodeData; parentId: string | null }> = [];
  for (let i = nodes.length - 1; i >= 0; i--) {
    stack.push({ node: nodes[i]!, parentId: null });
  }

  while (stack.length > 0) {
    const { node, parentId } = stack.pop()!;
    nodeMap.set(node.id, node);
    parentMap.set(node.id, parentId);
    labelLowerMap.set(node.id, node.label.toLowerCase());
    const children = node.children;
    if (children && children.length > 0) {
      allParentIds.push(node.id);
      childrenMap.set(
        node.id,
        children.map((c) => c.id),
      );
      for (let i = children.length - 1; i >= 0; i--) {
        stack.push({ node: children[i]!, parentId: node.id });
      }
    } else {
      childrenMap.set(node.id, []);
    }
  }

  return { nodeMap, parentMap, childrenMap, labelLowerMap, allParentIds };
}

export interface TreeFilterResult {
  matchedIds: Set<string>;
  visibleIds: Set<string> | null;
  autoExpandedIds: Set<string>;
}

/**
 * Filter tree nodes by query string. Any matching node keeps its ancestors visible
 * and marks ancestors in `autoExpandedIds` so matches are immediately revealed.
 */
export function filterTreeNodes(
  nodes: readonly TreeNodeData[],
  query: string,
  matchFn?: (node: TreeNodeData, query: string) => boolean,
  labelLowerMap?: ReadonlyMap<string, string>,
): TreeFilterResult {
  const trimmed = query.trim();
  if (!trimmed) {
    return { matchedIds: new Set(), visibleIds: null, autoExpandedIds: new Set() };
  }
  const lower = trimmed.toLowerCase();
  const matchedIds = new Set<string>();
  const visibleIds = new Set<string>();
  const autoExpandedIds = new Set<string>();

  function walk(list: readonly TreeNodeData[]): boolean {
    let anyVisible = false;
    for (let i = 0; i < list.length; i++) {
      const node = list[i]!;
      const selfMatch = matchFn
        ? matchFn(node, trimmed)
        : (labelLowerMap?.get(node.id) ?? node.label.toLowerCase()).includes(lower);
      const childMatch = node.children && node.children.length > 0 ? walk(node.children) : false;

      if (selfMatch) matchedIds.add(node.id);
      if (selfMatch || childMatch) {
        visibleIds.add(node.id);
        if (childMatch) autoExpandedIds.add(node.id);
        anyVisible = true;
      }
    }
    return anyVisible;
  }

  walk(nodes);
  return { matchedIds, visibleIds, autoExpandedIds };
}

/** Flatten visible nodes in display order given expanded IDs and an optional filter visibility set. */
export function flattenVisibleTree(
  nodes: readonly TreeNodeData[],
  expandedSet: ReadonlySet<string>,
  visibleIds: ReadonlySet<string> | null = null,
): FlattenedTreeNode[] {
  const result: FlattenedTreeNode[] = [];

  function walk(list: readonly TreeNodeData[], depth: number, parentId: string | null) {
    const visibleList = visibleIds ? list.filter((n) => visibleIds.has(n.id)) : list;
    const setSize = visibleList.length;

    for (let i = 0; i < setSize; i++) {
      const node = visibleList[i]!;
      const rawChildren = node.children;
      const hasChildren = Boolean(
        rawChildren &&
        rawChildren.length > 0 &&
        (!visibleIds || rawChildren.some((c) => visibleIds.has(c.id))),
      );
      const isExpanded = hasChildren && expandedSet.has(node.id);

      result.push({
        id: node.id,
        node,
        depth,
        parentId,
        hasChildren,
        isExpanded,
        posInSet: i + 1,
        setSize,
      });

      if (isExpanded && rawChildren) {
        walk(rawChildren, depth + 1, node.id);
      }
    }
  }

  walk(nodes, 0, null);
  return result;
}

export interface TreeCheckSets {
  checked: Set<string>;
  indeterminate: Set<string>;
}

/**
 * Derive full checked & indeterminate parent sets from explicit checked IDs when cascade mode is active.
 */
export function computeTreeCheckSets(
  nodes: readonly TreeNodeData[],
  checkedIds: readonly string[],
  cascade: boolean,
): TreeCheckSets {
  const checked = new Set(checkedIds);
  const indeterminate = new Set<string>();
  if (!cascade) return { checked, indeterminate };

  function walk(node: TreeNodeData): { allChecked: boolean; anyChecked: boolean } {
    const children = node.children;
    if (!children || children.length === 0) {
      const c = checked.has(node.id);
      return { allChecked: c, anyChecked: c };
    }

    let enabledCount = 0;
    let checkedCount = 0;
    let any = false;

    for (let i = 0; i < children.length; i++) {
      const child = children[i]!;
      const sub = walk(child);
      if (sub.anyChecked) any = true;
      if (!child.disabled) {
        enabledCount++;
        if (sub.allChecked) checkedCount++;
      }
    }

    if (enabledCount > 0 && checkedCount === enabledCount) {
      checked.add(node.id);
      indeterminate.delete(node.id);
      return { allChecked: true, anyChecked: true };
    }
    if (any || checkedCount > 0) {
      checked.delete(node.id);
      indeterminate.add(node.id);
      return { allChecked: false, anyChecked: true };
    }
    checked.delete(node.id);
    indeterminate.delete(node.id);
    return { allChecked: false, anyChecked: false };
  }

  for (let i = 0; i < nodes.length; i++) {
    walk(nodes[i]!);
  }
  return { checked, indeterminate };
}

/**
 * Toggle a node's checked state with optional downward cascade and upward ancestor rollup.
 */
export function toggleTreeNodeCheck(
  nodes: readonly TreeNodeData[],
  index: TreeIndex,
  currentChecked: readonly string[],
  nodeId: string,
  cascade: boolean,
): string[] {
  const target = index.nodeMap.get(nodeId);
  if (!target || target.disabled) return [...currentChecked];

  if (!cascade) {
    const next = new Set(currentChecked);
    if (next.has(nodeId)) next.delete(nodeId);
    else next.add(nodeId);
    return Array.from(next);
  }

  const currentSets = computeTreeCheckSets(nodes, currentChecked, true);
  const nextChecked = new Set(currentSets.checked);
  const willCheck = !currentSets.checked.has(nodeId);

  // Cascade down to all non-disabled descendants
  const stack: string[] = [nodeId];
  while (stack.length > 0) {
    const id = stack.pop()!;
    const n = index.nodeMap.get(id);
    if (!n || n.disabled) continue;
    if (willCheck) nextChecked.add(id);
    else nextChecked.delete(id);
    const kids = index.childrenMap.get(id);
    if (kids) {
      for (let i = 0; i < kids.length; i++) stack.push(kids[i]!);
    }
  }

  // Re-normalize ancestors cleanly
  const normalized = computeTreeCheckSets(nodes, Array.from(nextChecked), true);
  return Array.from(normalized.checked);
}

export type TreeKeyAction =
  | { type: 'focus'; index: number }
  | { type: 'expand'; id: string }
  | { type: 'collapse'; id: string }
  | { type: 'activate'; id: string }
  | { type: 'check'; id: string }
  | null;

/** WAI-ARIA TreeView keyboard navigation resolver. */
export function resolveTreeKeyAction(
  key: string,
  flatNodes: readonly FlattenedTreeNode[],
  activeIndex: number,
  checkable: boolean,
): TreeKeyAction {
  if (flatNodes.length === 0) return null;
  const idx = Math.min(Math.max(0, activeIndex), flatNodes.length - 1);
  const current = flatNodes[idx]!;

  switch (key) {
    case 'ArrowDown':
      return idx < flatNodes.length - 1 ? { type: 'focus', index: idx + 1 } : null;
    case 'ArrowUp':
      return idx > 0 ? { type: 'focus', index: idx - 1 } : null;
    case 'Home':
      return idx !== 0 ? { type: 'focus', index: 0 } : null;
    case 'End':
      return idx !== flatNodes.length - 1 ? { type: 'focus', index: flatNodes.length - 1 } : null;
    case 'ArrowRight':
      if (!current.hasChildren) return null;
      if (!current.isExpanded) return { type: 'expand', id: current.id };
      return idx < flatNodes.length - 1 ? { type: 'focus', index: idx + 1 } : null;
    case 'ArrowLeft':
      if (current.hasChildren && current.isExpanded) {
        return { type: 'collapse', id: current.id };
      }
      if (current.parentId != null) {
        const parentIndex = flatNodes.findIndex((f) => f.id === current.parentId);
        if (parentIndex >= 0) return { type: 'focus', index: parentIndex };
      }
      return null;
    case 'Enter':
      return { type: 'activate', id: current.id };
    case ' ':
      return checkable ? { type: 'check', id: current.id } : { type: 'activate', id: current.id };
    default:
      return null;
  }
}

export interface HighlightSegment {
  text: string;
  matched: boolean;
}

/** Split text into matched / unmatched runs for search highlighting. */
export function splitHighlightSegments(text: string, query: string): HighlightSegment[] {
  const q = query.trim();
  if (!q) return [{ text, matched: false }];
  const lower = text.toLowerCase();
  const qLower = q.toLowerCase();
  const out: HighlightSegment[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const found = lower.indexOf(qLower, cursor);
    if (found < 0) {
      out.push({ text: text.slice(cursor), matched: false });
      break;
    }
    if (found > cursor) {
      out.push({ text: text.slice(cursor, found), matched: false });
    }
    out.push({ text: text.slice(found, found + q.length), matched: true });
    cursor = found + q.length;
  }
  return out;
}
