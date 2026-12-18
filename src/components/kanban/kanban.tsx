import * as React from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn';
import { Avatar } from '../avatar/avatar';
import {
  getColumnWipStatus,
  groupCardsByColumn,
  moveKanbanCard,
  moveKanbanCardByDirection,
  type KanbanCardData,
  type KanbanColumnData,
  type KanbanMoveEvent,
} from './kanban-engine';

export interface KanbanProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Column definitions. */
  columns: readonly KanbanColumnData[];
  /** Card items placed into columns via `card.columnId`. */
  cards: readonly KanbanCardData[];
  /** Invoked when a card is moved by pointer drag or keyboard actions. */
  onMoveCard?: (nextCards: KanbanCardData[], event: KanbanMoveEvent) => void;
  /** Column width in px. Defaults to 292. */
  columnWidth?: number;
  /** Gap between columns in px. Defaults to 16. */
  columnGap?: number;
  /** Optional max height for each column's card list (px or CSS length). */
  maxColumnHeight?: number | string;
  /** Card corner radius in px. Defaults to 8. */
  cardRadius?: number;
  /** Allow pointer drag-and-drop reordering. Defaults to true. */
  draggable?: boolean;
  /** Show subtle hover/focus keyboard-friendly move left/right controls on cards. Defaults to true. */
  showQuickMoveActions?: boolean;
  /** Custom card body renderer. */
  renderCard?: (card: KanbanCardData, state: { isDragging: boolean }) => React.ReactNode;
  /** Custom column header extra slot. */
  renderColumnExtra?: (column: KanbanColumnData, count: number) => React.ReactNode;
  /** Custom column footer slot (e.g., "+ Add card"). */
  renderColumnFooter?: (column: KanbanColumnData) => React.ReactNode;
  /** Card click handler (does not fire after a drag). */
  onCardClick?: (card: KanbanCardData) => void;
  /** Accessible label for the board region. */
  label?: string;
}

interface CachedColumnRect {
  id: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  cards: Array<{ id: string; midY: number }>;
}

interface ActiveDrag {
  card: KanbanCardData;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
  x: number;
  y: number;
  targetColumnId: string;
  targetIndex: number;
}

const toCssLength = (v: number | string | undefined): string | undefined =>
  typeof v === 'number' ? `${v}px` : v;

function MoveGlyph({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg className="aui-kb-move-icon" viewBox="0 0 16 16" aria-hidden="true">
      {dir === 'left' ? <path d="M10 3.5L5.5 8L10 12.5" /> : <path d="M6 3.5L10.5 8L6 12.5" />}
    </svg>
  );
}

/**
 * Tactile column-based Kanban board with smooth compositor-only pointer drag-and-drop
 * (`user-select: none`, drop placeholder highlight), keyboard move actions (`Alt+Arrow`),
 * WIP count/limit indicators, warm kraft cards with gold/wine/sage/ink left accent bars,
 * and horizontal scroll container.
 */
export const Kanban = React.forwardRef<HTMLDivElement, KanbanProps>(
  (
    {
      columns,
      cards,
      onMoveCard,
      columnWidth = 292,
      columnGap = 16,
      maxColumnHeight,
      cardRadius = 8,
      draggable = true,
      showQuickMoveActions = true,
      renderCard,
      renderColumnExtra,
      renderColumnFooter,
      onCardClick,
      label = '看板',
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const grouped = React.useMemo(() => groupCardsByColumn(columns, cards), [columns, cards]);
    const [drag, setDrag] = React.useState<ActiveDrag | null>(null);
    const [announcement, setAnnouncement] = React.useState('');

    const columnRefs = React.useRef<Map<string, HTMLDivElement>>(new Map());
    const cardRefs = React.useRef<Map<string, HTMLDivElement>>(new Map());
    const ghostRef = React.useRef<HTMLDivElement>(null);

    const dragMetaRef = React.useRef<{
      pendingCard: KanbanCardData | null;
      pointerId: number;
      startX: number;
      startY: number;
      cardRect: { left: number; top: number; width: number; height: number } | null;
      started: boolean;
      cachedColumns: CachedColumnRect[];
      targetColumnId: string;
      targetIndex: number;
    }>({
      pendingCard: null,
      pointerId: -1,
      startX: 0,
      startY: 0,
      cardRect: null,
      started: false,
      cachedColumns: [],
      targetColumnId: '',
      targetIndex: 0,
    });

    const latestPropsRef = React.useRef({ columns, cards, onMoveCard });
    React.useLayoutEffect(() => {
      latestPropsRef.current = { columns, cards, onMoveCard };
    });

    const snapshotColumnRects = (draggingCardId: string): CachedColumnRect[] => {
      const result: CachedColumnRect[] = [];
      for (const col of latestPropsRef.current.columns) {
        const el = columnRefs.current.get(col.id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const colCards: Array<{ id: string; midY: number }> = [];
        const bucket = groupCardsByColumn(
          latestPropsRef.current.columns,
          latestPropsRef.current.cards,
        ).get(col.id);
        if (bucket) {
          for (const c of bucket) {
            if (c.id === draggingCardId) continue;
            const cEl = cardRefs.current.get(c.id);
            if (!cEl) continue;
            const cr = cEl.getBoundingClientRect();
            colCards.push({ id: c.id, midY: cr.top + cr.height / 2 });
          }
        }
        result.push({
          id: col.id,
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom,
          cards: colCards,
        });
      }
      return result;
    };

    const resolveDropTarget = (
      clientX: number,
      clientY: number,
      cached: CachedColumnRect[],
      fallbackCol: string,
    ): { columnId: string; index: number } => {
      let matched = cached.find((c) => clientX >= c.left && clientX <= c.right);
      if (!matched && cached.length > 0) {
        // Pick nearest column horizontally
        let best = cached[0]!;
        let bestDist = Infinity;
        for (const c of cached) {
          const midX = (c.left + c.right) / 2;
          const dist = Math.abs(clientX - midX);
          if (dist < bestDist) {
            bestDist = dist;
            best = c;
          }
        }
        matched = best;
      }
      if (!matched) return { columnId: fallbackCol, index: 0 };

      let idx = matched.cards.length;
      for (let i = 0; i < matched.cards.length; i++) {
        if (clientY < matched.cards[i]!.midY) {
          idx = i;
          break;
        }
      }
      return { columnId: matched.id, index: idx };
    };

    const commitMove = React.useCallback((cardId: string, toColumnId: string, toIndex: number) => {
      const { columns: cols, cards: list, onMoveCard: cb } = latestPropsRef.current;
      const { cards: next, event } = moveKanbanCard(cols, list, cardId, toColumnId, toIndex);
      if (event) {
        cb?.(next, event);
        const colTitle = cols.find((c) => c.id === event.toColumnId)?.title ?? event.toColumnId;
        setAnnouncement(`已移动卡片至「${colTitle}」第 ${event.toIndex + 1} 位`);
      }
    }, []);

    const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>, card: KanbanCardData) => {
      if (!draggable || card.disabled || e.button !== 0) return;
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('button, a, input, select, textarea')) return;

      const rect = e.currentTarget.getBoundingClientRect();
      dragMetaRef.current = {
        pendingCard: card,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        cardRect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        started: false,
        cachedColumns: [],
        targetColumnId: card.columnId,
        targetIndex: 0,
      };

      const onMove = (ev: PointerEvent) => {
        const meta = dragMetaRef.current;
        if (!meta.pendingCard || ev.pointerId !== meta.pointerId || !meta.cardRect) return;
        const dx = ev.clientX - meta.startX;
        const dy = ev.clientY - meta.startY;
        if (!meta.started) {
          if (Math.hypot(dx, dy) < 5) return;
          meta.started = true;
          meta.cachedColumns = snapshotColumnRects(meta.pendingCard.id);
          const initialTarget = resolveDropTarget(
            ev.clientX,
            ev.clientY,
            meta.cachedColumns,
            meta.pendingCard.columnId,
          );
          meta.targetColumnId = initialTarget.columnId;
          meta.targetIndex = initialTarget.index;
          setDrag({
            card: meta.pendingCard,
            width: meta.cardRect.width,
            height: meta.cardRect.height,
            offsetX: meta.startX - meta.cardRect.left,
            offsetY: meta.startY - meta.cardRect.top,
            x: ev.clientX - (meta.startX - meta.cardRect.left),
            y: ev.clientY - (meta.startY - meta.cardRect.top),
            targetColumnId: initialTarget.columnId,
            targetIndex: initialTarget.index,
          });
          return;
        }

        // Move floating ghost directly via compositor transform — zero React re-render per pointermove unless drop slot changes
        const gx = ev.clientX - (meta.startX - meta.cardRect.left);
        const gy = ev.clientY - (meta.startY - meta.cardRect.top);
        if (ghostRef.current) {
          ghostRef.current.style.transform = `translate3d(${gx}px, ${gy}px, 0) rotate(1.2deg)`;
        }

        const nextTarget = resolveDropTarget(
          ev.clientX,
          ev.clientY,
          meta.cachedColumns,
          meta.pendingCard.columnId,
        );
        if (nextTarget.columnId !== meta.targetColumnId || nextTarget.index !== meta.targetIndex) {
          meta.targetColumnId = nextTarget.columnId;
          meta.targetIndex = nextTarget.index;
          setDrag((prev) =>
            prev
              ? {
                  ...prev,
                  x: gx,
                  y: gy,
                  targetColumnId: nextTarget.columnId,
                  targetIndex: nextTarget.index,
                }
              : null,
          );
        }
      };

      const onUp = (ev: PointerEvent) => {
        const meta = dragMetaRef.current;
        if (ev.pointerId !== meta.pointerId) return;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);

        const finishedCard = meta.pendingCard;
        const wasDrag = meta.started;
        const toCol = meta.targetColumnId;
        const toIdx = meta.targetIndex;

        meta.pendingCard = null;
        meta.started = false;
        setDrag(null);

        if (wasDrag && finishedCard) {
          commitMove(finishedCard.id, toCol, toIdx);
        }
      };

      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    };

    const handleQuickDirection = (cardId: string, direction: 'left' | 'right' | 'up' | 'down') => {
      const { cards: next, event } = moveKanbanCardByDirection(columns, cards, cardId, direction);
      if (event) {
        onMoveCard?.(next, event);
        const colTitle = columns.find((c) => c.id === event.toColumnId)?.title ?? event.toColumnId;
        setAnnouncement(`已移动卡片至「${colTitle}」第 ${event.toIndex + 1} 位`);
        requestAnimationFrame(() => {
          cardRefs.current.get(cardId)?.focus();
        });
      }
    };

    const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, card: KanbanCardData) => {
      if (card.disabled) return;
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        handleQuickDirection(card.id, 'left');
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        handleQuickDirection(card.id, 'right');
      } else if (e.altKey && e.key === 'ArrowUp') {
        e.preventDefault();
        handleQuickDirection(card.id, 'up');
      } else if (e.altKey && e.key === 'ArrowDown') {
        e.preventDefault();
        handleQuickDirection(card.id, 'down');
      }
    };

    const boardStyle = {
      ...style,
      '--aui-kb-col-w': `${columnWidth}px`,
      '--aui-kb-gap': `${columnGap}px`,
      '--aui-kb-card-radius': `${cardRadius}px`,
    } as React.CSSProperties;

    const renderCardContent = (card: KanbanCardData, colIndex: number, isDragging: boolean) => {
      if (renderCard) return renderCard(card, { isDragging });
      return (
        <>
          <div className="aui-kb-card-head">
            <span className="aui-kb-card-title">{card.title}</span>
            {showQuickMoveActions && !card.disabled && columns.length > 1 ? (
              <span className="aui-kb-quick-actions">
                <button
                  type="button"
                  className="aui-kb-move-btn"
                  aria-label={`将「${card.title}」移至上一列`}
                  disabled={colIndex <= 0}
                  data-kb-move="left"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleQuickDirection(card.id, 'left');
                  }}
                >
                  <MoveGlyph dir="left" />
                </button>
                <button
                  type="button"
                  className="aui-kb-move-btn"
                  aria-label={`将「${card.title}」移至下一列`}
                  disabled={colIndex >= columns.length - 1}
                  data-kb-move="right"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleQuickDirection(card.id, 'right');
                  }}
                >
                  <MoveGlyph dir="right" />
                </button>
              </span>
            ) : null}
          </div>
          {card.description ? <p className="aui-kb-card-desc">{card.description}</p> : null}
          {card.tags && card.tags.length > 0 ? (
            <div className="aui-kb-tags">
              {card.tags.map((tag) => (
                <span key={tag} className="aui-kb-tag">
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
          {card.assignee || card.meta ? (
            <div className="aui-kb-card-foot">
              <div className="aui-kb-card-meta">{card.meta}</div>
              {card.assignee ? (
                <Avatar size="xs" name={card.assignee.name} src={card.assignee.src} tone="kraft" />
              ) : null}
            </div>
          ) : null}
        </>
      );
    };

    return (
      <div
        ref={ref}
        role="region"
        aria-label={label}
        data-slot="kanban"
        data-dragging={drag ? '' : undefined}
        className={cn('aui-dd aui-kb', className)}
        style={boardStyle}
        {...props}
      >
        <div className="aui-kb-sr" role="status" aria-live="polite">
          {announcement}
        </div>
        <div className="aui-kb-track">
          {columns.map((col, colIndex) => {
            const colCards = grouped.get(col.id) ?? [];
            const wipStatus = getColumnWipStatus(colCards.length, col.wipLimit);
            const isTargetCol = drag?.targetColumnId === col.id;
            const visibleCards = drag ? colCards.filter((c) => c.id !== drag.card.id) : colCards;

            return (
              <section
                key={col.id}
                ref={(el) => {
                  if (el) columnRefs.current.set(col.id, el as HTMLDivElement);
                  else columnRefs.current.delete(col.id);
                }}
                aria-label={`${col.title}，共 ${colCards.length} 项`}
                data-column-id={col.id}
                data-accent={col.accent ?? 'gold'}
                data-wip={wipStatus}
                data-drop-target={isTargetCol ? '' : undefined}
                className="aui-kb-col"
              >
                <header className="aui-kb-col-head">
                  <div className="aui-kb-col-titles">
                    <h3 className="aui-kb-col-title">{col.title}</h3>
                    {col.subtitle ? <span className="aui-kb-col-sub">{col.subtitle}</span> : null}
                  </div>
                  <div className="aui-kb-col-right">
                    <span
                      className="aui-kb-wip nums"
                      data-wip={wipStatus}
                      aria-label={
                        col.wipLimit != null
                          ? `当前 ${colCards.length} 项，上限 ${col.wipLimit} 项`
                          : `当前 ${colCards.length} 项`
                      }
                    >
                      {col.wipLimit != null
                        ? `${colCards.length} / ${col.wipLimit}`
                        : colCards.length}
                    </span>
                    {renderColumnExtra?.(col, colCards.length)}
                  </div>
                </header>

                <div
                  className="aui-kb-list"
                  style={
                    maxColumnHeight != null
                      ? { maxHeight: toCssLength(maxColumnHeight) }
                      : undefined
                  }
                >
                  {visibleCards.map((card, idx) => (
                    <React.Fragment key={card.id}>
                      {isTargetCol && drag && drag.targetIndex === idx ? (
                        <div
                          className="aui-kb-placeholder"
                          style={{ height: drag.height }}
                          aria-hidden="true"
                        />
                      ) : null}
                      <div
                        ref={(el) => {
                          if (el) cardRefs.current.set(card.id, el);
                          else cardRefs.current.delete(card.id);
                        }}
                        role="article"
                        tabIndex={0}
                        aria-label={`${card.title}，按 Alt 加方向键可移动`}
                        data-card-id={card.id}
                        data-accent={card.accent ?? 'gold'}
                        data-disabled={card.disabled ? '' : undefined}
                        className="aui-kb-card"
                        onPointerDown={(e) => handleCardPointerDown(e, card)}
                        onKeyDown={(e) => handleCardKeyDown(e, card)}
                        onClick={
                          onCardClick
                            ? () => {
                                if (!dragMetaRef.current.started) onCardClick(card);
                              }
                            : undefined
                        }
                      >
                        {renderCardContent(card, colIndex, false)}
                      </div>
                    </React.Fragment>
                  ))}

                  {isTargetCol && drag && drag.targetIndex >= visibleCards.length ? (
                    <div
                      className="aui-kb-placeholder"
                      style={{ height: drag.height }}
                      aria-hidden="true"
                    />
                  ) : null}

                  {visibleCards.length === 0 && !isTargetCol ? (
                    <div className="aui-kb-empty">拖拽任务卡片到此处</div>
                  ) : null}
                </div>

                {renderColumnFooter ? (
                  <footer className="aui-kb-col-foot">{renderColumnFooter(col)}</footer>
                ) : null}
              </section>
            );
          })}
        </div>

        {drag && typeof document !== 'undefined'
          ? createPortal(
              <div
                ref={ghostRef}
                className="aui-dd aui-kb-card aui-kb-ghost"
                data-accent={drag.card.accent ?? 'gold'}
                style={
                  {
                    width: drag.width,
                    '--aui-kb-card-radius': `${cardRadius}px`,
                    transform: `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(1.2deg)`,
                  } as React.CSSProperties
                }
                aria-hidden="true"
              >
                {renderCardContent(
                  drag.card,
                  columns.findIndex((c) => c.id === drag.card.columnId),
                  true,
                )}
              </div>,
              document.body,
            )
          : null}
      </div>
    );
  },
);
Kanban.displayName = 'Kanban';
