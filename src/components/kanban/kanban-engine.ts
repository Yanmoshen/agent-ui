import type * as React from 'react';

export type KanbanAccent = 'gold' | 'wine' | 'sage' | 'ink' | 'none';
export type KanbanWipStatus = 'normal' | 'at-limit' | 'over-limit';

export interface KanbanColumnData {
  id: string;
  title: string;
  subtitle?: string;
  /** Optional work-in-progress limit shown in the header. */
  wipLimit?: number;
  /** Subtle header top/left accent tone. Defaults to `gold`. */
  accent?: KanbanAccent;
}

export interface KanbanCardData {
  id: string;
  columnId: string;
  title: string;
  description?: string;
  /** Left tactile accent bar tone (`gold | wine | sage | ink | none`). Defaults to `gold`. */
  accent?: KanbanAccent;
  /** Short category labels (rendered as warm recessed pills, never colored-dot+text). */
  tags?: readonly string[];
  assignee?: { name: string; src?: string };
  meta?: React.ReactNode;
  disabled?: boolean;
  data?: unknown;
}

export interface KanbanMoveEvent {
  cardId: string;
  fromColumnId: string;
  toColumnId: string;
  fromIndex: number;
  toIndex: number;
}

/** Group cards by column preserving relative card order within each column. */
export function groupCardsByColumn(
  columns: readonly KanbanColumnData[],
  cards: readonly KanbanCardData[],
): Map<string, KanbanCardData[]> {
  const map = new Map<string, KanbanCardData[]>();
  for (let i = 0; i < columns.length; i++) {
    map.set(columns[i]!.id, []);
  }
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i]!;
    const bucket = map.get(card.columnId);
    if (bucket) bucket.push(card);
  }
  return map;
}

/** Evaluate WIP limit indicator state for a column. */
export function getColumnWipStatus(count: number, wipLimit?: number): KanbanWipStatus {
  if (wipLimit == null || wipLimit <= 0) return 'normal';
  if (count > wipLimit) return 'over-limit';
  if (count === wipLimit) return 'at-limit';
  return 'normal';
}

/**
 * Pure immutable card move/reorder across or within columns.
 * Returns updated cards array plus a structured `KanbanMoveEvent` (or null if no-op).
 */
export function moveKanbanCard(
  columns: readonly KanbanColumnData[],
  cards: readonly KanbanCardData[],
  cardId: string,
  toColumnId: string,
  toIndex: number,
): { cards: KanbanCardData[]; event: KanbanMoveEvent | null } {
  const card = cards.find((c) => c.id === cardId);
  if (!card) return { cards: [...cards], event: null };

  const grouped = groupCardsByColumn(columns, cards);
  const fromList = grouped.get(card.columnId);
  const toList = grouped.get(toColumnId);
  if (!fromList || !toList) return { cards: [...cards], event: null };

  const fromIndex = fromList.findIndex((c) => c.id === cardId);
  if (fromIndex < 0) return { cards: [...cards], event: null };

  // Remove from source column
  fromList.splice(fromIndex, 1);

  // Clamp insertion index in target column (after removal when moving within same column)
  const clampedIndex = Math.min(Math.max(0, toIndex), toList.length);
  const updatedCard: KanbanCardData =
    card.columnId === toColumnId ? card : { ...card, columnId: toColumnId };
  toList.splice(clampedIndex, 0, updatedCard);

  if (card.columnId === toColumnId && fromIndex === clampedIndex) {
    return { cards: [...cards], event: null };
  }

  // Rebuild flat card array ordered by columns
  const nextCards: KanbanCardData[] = [];
  for (let i = 0; i < columns.length; i++) {
    const bucket = grouped.get(columns[i]!.id);
    if (bucket) nextCards.push(...bucket);
  }
  // Preserve any cards whose columnId wasn't in `columns`
  const knownCols = new Set(columns.map((c) => c.id));
  for (let i = 0; i < cards.length; i++) {
    if (!knownCols.has(cards[i]!.columnId)) nextCards.push(cards[i]!);
  }

  return {
    cards: nextCards,
    event: {
      cardId,
      fromColumnId: card.columnId,
      toColumnId,
      fromIndex,
      toIndex: clampedIndex,
    },
  };
}

/** Resolve keyboard directional move (`left` / `right` across columns, `up` / `down` within column). */
export function moveKanbanCardByDirection(
  columns: readonly KanbanColumnData[],
  cards: readonly KanbanCardData[],
  cardId: string,
  direction: 'left' | 'right' | 'up' | 'down',
): { cards: KanbanCardData[]; event: KanbanMoveEvent | null } {
  const card = cards.find((c) => c.id === cardId);
  if (!card) return { cards: [...cards], event: null };

  const colIdx = columns.findIndex((c) => c.id === card.columnId);
  if (colIdx < 0) return { cards: [...cards], event: null };

  const grouped = groupCardsByColumn(columns, cards);
  const colCards = grouped.get(card.columnId) ?? [];
  const cardIdx = colCards.findIndex((c) => c.id === cardId);

  if (direction === 'up') {
    if (cardIdx <= 0) return { cards: [...cards], event: null };
    return moveKanbanCard(columns, cards, cardId, card.columnId, cardIdx - 1);
  }
  if (direction === 'down') {
    if (cardIdx >= colCards.length - 1) return { cards: [...cards], event: null };
    return moveKanbanCard(columns, cards, cardId, card.columnId, cardIdx + 1);
  }
  if (direction === 'left') {
    if (colIdx <= 0) return { cards: [...cards], event: null };
    const targetCol = columns[colIdx - 1]!;
    const targetList = grouped.get(targetCol.id) ?? [];
    return moveKanbanCard(
      columns,
      cards,
      cardId,
      targetCol.id,
      Math.min(cardIdx, targetList.length),
    );
  }
  if (colIdx >= columns.length - 1) return { cards: [...cards], event: null };
  const targetCol = columns[colIdx + 1]!;
  const targetList = grouped.get(targetCol.id) ?? [];
  return moveKanbanCard(columns, cards, cardId, targetCol.id, Math.min(cardIdx, targetList.length));
}
