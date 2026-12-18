import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Kanban } from './kanban';
import {
  getColumnWipStatus,
  groupCardsByColumn,
  moveKanbanCard,
  moveKanbanCardByDirection,
  type KanbanCardData,
  type KanbanColumnData,
} from './kanban-engine';

const COLS: KanbanColumnData[] = [
  { id: 'todo', title: '待办', wipLimit: 2 },
  { id: 'doing', title: '进行中', wipLimit: 2 },
  { id: 'done', title: '已完成' },
];

const CARDS: KanbanCardData[] = [
  { id: 'c1', columnId: 'todo', title: '卡片一' },
  { id: 'c2', columnId: 'todo', title: '卡片二' },
  { id: 'c3', columnId: 'doing', title: '卡片三' },
];

describe('Kanban engine', () => {
  it('reorders cards within a column and moves across columns cleanly', () => {
    const reorder = moveKanbanCard(COLS, CARDS, 'c1', 'todo', 1);
    expect(reorder.event).toEqual({
      cardId: 'c1',
      fromColumnId: 'todo',
      toColumnId: 'todo',
      fromIndex: 0,
      toIndex: 1,
    });
    expect(
      groupCardsByColumn(COLS, reorder.cards)
        .get('todo')
        ?.map((c) => c.id),
    ).toEqual(['c2', 'c1']);

    const cross = moveKanbanCard(COLS, reorder.cards, 'c2', 'doing', 0);
    expect(cross.event).toEqual({
      cardId: 'c2',
      fromColumnId: 'todo',
      toColumnId: 'doing',
      fromIndex: 0,
      toIndex: 0,
    });
    expect(
      groupCardsByColumn(COLS, cross.cards)
        .get('doing')
        ?.map((c) => c.id),
    ).toEqual(['c2', 'c3']);
  });

  it('resolves keyboard directional moves and evaluates WIP limits', () => {
    const right = moveKanbanCardByDirection(COLS, CARDS, 'c1', 'right');
    expect(right.event?.toColumnId).toBe('doing');

    const leftBoundary = moveKanbanCardByDirection(COLS, CARDS, 'c1', 'left');
    expect(leftBoundary.event).toBeNull();

    const down = moveKanbanCardByDirection(COLS, CARDS, 'c1', 'down');
    expect(down.event?.toIndex).toBe(1);

    expect(getColumnWipStatus(1, 2)).toBe('normal');
    expect(getColumnWipStatus(2, 2)).toBe('at-limit');
    expect(getColumnWipStatus(3, 2)).toBe('over-limit');
    expect(getColumnWipStatus(10, undefined)).toBe('normal');
  });
});

describe('Kanban component', () => {
  it('moves cards via Alt+Arrow keyboard shortcut and quick-move button', () => {
    const onMoveCard = vi.fn();
    render(<Kanban columns={COLS} cards={CARDS} onMoveCard={onMoveCard} />);

    const card1 = screen.getByRole('article', { name: /卡片一/ });
    fireEvent.keyDown(card1, { key: 'ArrowRight', altKey: true });
    expect(onMoveCard).toHaveBeenCalledTimes(1);
    expect(onMoveCard.mock.calls[0]?.[1]).toMatchObject({
      cardId: 'c1',
      fromColumnId: 'todo',
      toColumnId: 'doing',
    });

    fireEvent.click(screen.getByRole('button', { name: '将「卡片三」移至下一列' }));
    expect(onMoveCard).toHaveBeenCalledTimes(2);
    expect(onMoveCard.mock.calls[1]?.[1]).toMatchObject({
      cardId: 'c3',
      fromColumnId: 'doing',
      toColumnId: 'done',
    });
  });
});
