import * as React from 'react';
import { useMotionGate } from '../../effects/use-motion-gate';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';

export type TimelineOrientation = 'vertical' | 'horizontal';
export type TimelineMode = 'left' | 'right' | 'alternate';
export type TimelineItemStatus = 'completed' | 'active' | 'upcoming' | 'warning' | 'danger';

export interface TimelineItemData {
  key?: React.Key;
  title?: React.ReactNode;
  content?: React.ReactNode;
  timestamp?: React.ReactNode;
  status?: TimelineItemStatus;
  /** Custom icon rendered dead-center inside a tactile circular node wrapper. */
  icon?: React.ReactNode;
  /** Optional supplemental slot below the content. */
  extra?: React.ReactNode;
}

export interface TimelineProps extends React.HTMLAttributes<HTMLOListElement> {
  /** Data-driven milestone list. Alternative to `<TimelineItem>` children. */
  items?: readonly TimelineItemData[];
  /** `vertical` (default) or `horizontal`. */
  orientation?: TimelineOrientation;
  /** Alignment in vertical orientation: `left` (default), `right`, or `alternate`. */
  mode?: TimelineMode;
  /** Append a pending indicator node at the end (subtle gold pulse that pauses off screen). */
  pending?: React.ReactNode | boolean;
  /** Optional custom icon for the pending node. */
  pendingIcon?: React.ReactNode;
  /** Reverse chronological display order. Defaults to false. */
  reverse?: boolean;
  /** Ring node diameter in px (icon nodes use 26px). Defaults to 14. */
  nodeSize?: number;
  /** Connecting rail stroke width in px. Defaults to 2. */
  railWidth?: number;
  /** Spacing between items in px. Defaults to 22. */
  gap?: number;
}

export interface TimelineItemProps extends Omit<React.LiHTMLAttributes<HTMLLIElement>, 'title'> {
  title?: React.ReactNode;
  timestamp?: React.ReactNode;
  status?: TimelineItemStatus;
  icon?: React.ReactNode;
  extra?: React.ReactNode;
  /** Internal: side placement for `alternate` mode. */
  side?: 'left' | 'right';
  /** Marks this node as the animated pending item. */
  pending?: boolean;
}

/** A single milestone row inside `Timeline`. */
export const TimelineItem = React.forwardRef<HTMLLIElement, TimelineItemProps>(
  (
    {
      title,
      timestamp,
      status = 'completed',
      icon,
      extra,
      side,
      pending = false,
      className,
      children,
      ...props
    },
    ref,
  ) => (
    <li
      ref={ref}
      data-slot="timeline-item"
      data-status={status}
      data-side={side}
      aria-current={status === 'active' || pending ? 'step' : undefined}
      className={cn('aui-tl-item', className)}
      {...props}
    >
      <div className="aui-tl-axis" aria-hidden="true">
        <span className="aui-tl-node" data-has-icon={icon != null ? '' : undefined}>
          {pending ? <span className="aui-tl-pending-ring" /> : null}
          {icon}
        </span>
        <span className="aui-tl-rail" />
      </div>
      <div className="aui-tl-body">
        {timestamp != null ? <span className="aui-tl-time">{timestamp}</span> : null}
        {title != null ? <div className="aui-tl-title">{title}</div> : null}
        {children != null ? <div className="aui-tl-content">{children}</div> : null}
        {extra != null ? <div className="aui-tl-extra">{extra}</div> : null}
      </div>
    </li>
  ),
);
TimelineItem.displayName = 'TimelineItem';

/**
 * Vertical (`left` / `right` / `alternate`) and horizontal timeline with gold-foil node rings,
 * gradient connecting rails for completed/active milestones, and an off-screen-pausing pending
 * indicator.
 */
export const Timeline = React.forwardRef<HTMLOListElement, TimelineProps>(
  (
    {
      items,
      orientation = 'vertical',
      mode = 'left',
      pending = false,
      pendingIcon,
      reverse = false,
      nodeSize = 14,
      railWidth = 2,
      gap = 22,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const rootRef = React.useRef<HTMLOListElement>(null);
    const composedRef = useComposedRefs(ref, rootRef);
    const hasPending = Boolean(pending);
    const gate = useMotionGate(rootRef, hasPending);

    const renderedItems: React.ReactNode[] = [];
    if (items) {
      const ordered = reverse ? [...items].reverse() : items;
      ordered.forEach((item, idx) => {
        const side: 'left' | 'right' | undefined =
          orientation === 'vertical' && mode === 'alternate'
            ? idx % 2 === 0
              ? 'right'
              : 'left'
            : undefined;
        renderedItems.push(
          <TimelineItem
            key={item.key ?? idx}
            title={item.title}
            timestamp={item.timestamp}
            status={item.status ?? 'completed'}
            icon={item.icon}
            extra={item.extra}
            side={side}
          >
            {item.content}
          </TimelineItem>,
        );
      });
    } else {
      const rawChildren = React.Children.toArray(children).filter(React.isValidElement);
      const ordered = reverse ? [...rawChildren].reverse() : rawChildren;
      ordered.forEach((child, idx) => {
        const side: 'left' | 'right' | undefined =
          orientation === 'vertical' && mode === 'alternate'
            ? idx % 2 === 0
              ? 'right'
              : 'left'
            : undefined;
        renderedItems.push(
          React.cloneElement(child as React.ReactElement<TimelineItemProps>, {
            key: child.key ?? idx,
            side: (child as React.ReactElement<TimelineItemProps>).props.side ?? side,
          }),
        );
      });
    }

    if (hasPending) {
      const pendingNode = (
        <TimelineItem
          key="__aui-pending"
          status="active"
          pending
          icon={pendingIcon}
          title={typeof pending === 'boolean' ? '进行中…' : pending}
          side={
            orientation === 'vertical' && mode === 'alternate'
              ? renderedItems.length % 2 === 0
                ? 'right'
                : 'left'
              : undefined
          }
        />
      );
      if (reverse) renderedItems.unshift(pendingNode);
      else renderedItems.push(pendingNode);
    }

    const rootStyle = {
      '--aui-tl-node': `${nodeSize}px`,
      '--aui-tl-rail': `${railWidth}px`,
      '--aui-tl-gap': `${gap}px`,
      ...style,
    } as React.CSSProperties;

    return (
      <ol
        ref={composedRef}
        data-slot="timeline"
        data-orientation={orientation}
        data-mode={mode}
        data-running={hasPending && gate.running ? '' : undefined}
        className={cn('aui-dd aui-tl', className)}
        style={rootStyle}
        {...props}
      >
        {renderedItems}
      </ol>
    );
  },
);
Timeline.displayName = 'Timeline';
