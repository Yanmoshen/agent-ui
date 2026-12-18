import * as React from 'react';
import { cn } from '../../lib/cn';
import { EmptyState } from '../empty-state/empty-state';
import { Skeleton } from '../skeleton/skeleton';

interface ListContextValue {
  interactive: boolean;
  dense: boolean;
  stickyHeaders: boolean;
}

const ListContext = React.createContext<ListContextValue>({
  interactive: false,
  dense: false,
  stickyHeaders: false,
});

export interface ListProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Tactile kraft-paper bordered container with soft elevation. Defaults to false. */
  bordered?: boolean;
  /** Hairline dividers between rows. Defaults to true. */
  divided?: boolean;
  /** Subtle warm hover feedback across all items. Defaults to false. */
  interactive?: boolean;
  /** Compact row spacing. Defaults to false. */
  dense?: boolean;
  /** Make `ListSection` headers stick to the top of a scroll container. Defaults to false. */
  stickyHeaders?: boolean;
  /** Optional header bar above the list. */
  header?: React.ReactNode;
  /** Optional footer bar below the list. */
  footer?: React.ReactNode;
  /** Render skeleton placeholder rows. Defaults to false. */
  loading?: boolean;
  /** Number of skeleton rows shown while `loading` is true. Defaults to 4. */
  loadingRows?: number;
  /** Show empty state when true (or automatically when no children are rendered). */
  empty?: boolean;
  /** Default empty state title. Defaults to `暂无数据`. */
  emptyTitle?: React.ReactNode;
  /** Default empty state description. */
  emptyDescription?: React.ReactNode;
  /** Optional action button in the default empty state. */
  emptyAction?: React.ReactNode;
  /** Custom empty node overriding the built-in `EmptyState`. */
  emptyContent?: React.ReactNode;
  /** Vertical gap between items in px (useful when `divided={false}`). Defaults to 0. */
  gap?: number;
  /** Container corner radius in px when `bordered`. Defaults to 8. */
  radius?: number;
}

/**
 * Structured list container supporting bordered kraft surfaces, inset hairline dividers,
 * sticky section headers, interactive rows, loading skeletons, and empty states.
 */
export const List = React.forwardRef<HTMLDivElement, ListProps>(
  (
    {
      bordered = false,
      divided = true,
      interactive = false,
      dense = false,
      stickyHeaders = false,
      header,
      footer,
      loading = false,
      loadingRows = 4,
      empty,
      emptyTitle = '暂无数据',
      emptyDescription,
      emptyAction,
      emptyContent,
      gap = 0,
      radius = 8,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const ctx = React.useMemo(
      () => ({ interactive, dense, stickyHeaders }),
      [interactive, dense, stickyHeaders],
    );
    const hasChildren = React.Children.count(children) > 0;
    const isEmpty = !loading && (empty ?? !hasChildren);

    const rootStyle = {
      '--aui-list-gap': `${gap}px`,
      '--aui-list-radius': `${radius}px`,
      ...style,
    } as React.CSSProperties;

    return (
      <ListContext.Provider value={ctx}>
        <div
          ref={ref}
          data-slot="list"
          data-bordered={bordered ? '' : undefined}
          data-divided={divided ? '' : undefined}
          data-dense={dense ? '' : undefined}
          aria-busy={loading || undefined}
          className={cn('aui-dd aui-list', className)}
          style={rootStyle}
          {...props}
        >
          {header != null ? <div className="aui-list-header">{header}</div> : null}
          {loading ? (
            <div className="aui-list-body" aria-hidden="true">
              {Array.from({ length: loadingRows }, (_, i) => (
                <div key={i} className="aui-list-skeleton-row">
                  <Skeleton.Circle size={dense ? 30 : 38} delay={i * 45} />
                  <div className="min-w-0 flex-1">
                    <Skeleton.Text lines={2} width="48%" lastLineWidth="76%" delay={i * 45 + 30} />
                  </div>
                </div>
              ))}
            </div>
          ) : isEmpty ? (
            <div className="aui-list-empty">
              {emptyContent ?? (
                <EmptyState
                  illustration="empty"
                  sparkle={false}
                  title={emptyTitle}
                  description={emptyDescription}
                  actions={emptyAction}
                />
              )}
            </div>
          ) : (
            <ul role="list" className="aui-list-body">
              {children}
            </ul>
          )}
          {footer != null ? <div className="aui-list-footer">{footer}</div> : null}
        </div>
      </ListContext.Provider>
    );
  },
);
List.displayName = 'List';

export interface ListSectionProps extends Omit<React.HTMLAttributes<HTMLLIElement>, 'title'> {
  /** Section heading shown above its items. */
  title: React.ReactNode;
  /** Trailing info or count on the section header. */
  extra?: React.ReactNode;
  /** Override `List`'s `stickyHeaders` for this section. */
  sticky?: boolean;
  /** Sticky top offset in px. Defaults to 0. */
  stickyOffset?: number;
}

/** A grouped list section with an optional sticky frosted header. */
export const ListSection = React.forwardRef<HTMLLIElement, ListSectionProps>(
  ({ title, extra, sticky, stickyOffset = 0, className, style, children, ...props }, ref) => {
    const ctx = React.useContext(ListContext);
    const isSticky = sticky ?? ctx.stickyHeaders;

    return (
      <li
        ref={ref}
        data-slot="list-section"
        className={cn('aui-list-section', className)}
        style={style}
        {...props}
      >
        <div
          className="aui-list-section-head"
          data-sticky={isSticky ? '' : undefined}
          style={{ '--aui-list-sticky-top': `${stickyOffset}px` } as React.CSSProperties}
        >
          <span>{title}</span>
          {extra != null ? <span>{extra}</span> : null}
        </div>
        <ul role="list" className="aui-list-body">
          {children}
        </ul>
      </li>
    );
  },
);
ListSection.displayName = 'ListSection';

export interface ListItemProps extends Omit<React.HTMLAttributes<HTMLLIElement>, 'title'> {
  /** Leading avatar or icon slot (dead-centered). */
  leading?: React.ReactNode;
  /** Primary row title. */
  title?: React.ReactNode;
  /** Secondary description text below the title. */
  description?: React.ReactNode;
  /** Subtle inline meta next to the title (timestamp, version, role). */
  meta?: React.ReactNode;
  /** Right-aligned supplemental content (numbers, dates, badges). */
  extra?: React.ReactNode;
  /** Trailing action controls. */
  actions?: React.ReactNode;
  /** Enable interactive hover/focus styling. Auto-enabled when `onClick` is provided. */
  interactive?: boolean;
  /** Highlight row with a subtle gold-foil left edge and warm wash. */
  selected?: boolean;
  /** Visually mute and ignore click activation. */
  disabled?: boolean;
  /** Vertical alignment of slots. Defaults to `center`. */
  align?: 'start' | 'center';
}

/** A structured row inside `List` with leading, title, description, meta, extra, and actions slots. */
export const ListItem = React.forwardRef<HTMLLIElement, ListItemProps>(
  (
    {
      leading,
      title,
      description,
      meta,
      extra,
      actions,
      interactive,
      selected = false,
      disabled = false,
      align = 'center',
      className,
      onClick,
      onKeyDown,
      children,
      ...props
    },
    ref,
  ) => {
    const ctx = React.useContext(ListContext);
    const isInteractive = interactive ?? (ctx.interactive || Boolean(onClick));

    const handleClick: React.MouseEventHandler<HTMLLIElement> = (e) => {
      if (disabled) {
        e.preventDefault();
        return;
      }
      onClick?.(e);
    };

    const handleKeyDown: React.KeyboardEventHandler<HTMLLIElement> = (e) => {
      onKeyDown?.(e);
      if (
        !disabled &&
        onClick &&
        e.target === e.currentTarget &&
        (e.key === 'Enter' || e.key === ' ')
      ) {
        e.preventDefault();
        e.currentTarget.click();
      }
    };

    return (
      <li
        ref={ref}
        data-slot="list-item"
        data-align={align}
        data-interactive={isInteractive ? '' : undefined}
        data-selected={selected ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        aria-selected={selected || undefined}
        aria-disabled={disabled || undefined}
        tabIndex={onClick && !disabled ? 0 : undefined}
        onClick={onClick ? handleClick : undefined}
        onKeyDown={onClick ? handleKeyDown : onKeyDown}
        className={cn('aui-list-item', onClick && 'focus-ring', className)}
        {...props}
      >
        {leading != null ? <span className="aui-list-leading">{leading}</span> : null}
        {children != null ? (
          <div className="aui-list-main">{children}</div>
        ) : (
          <div className="aui-list-main">
            {title != null || meta != null ? (
              <div className="aui-list-title-row">
                {title != null ? <span className="aui-list-title">{title}</span> : null}
                {meta != null ? <span className="aui-list-meta">{meta}</span> : null}
              </div>
            ) : null}
            {description != null ? <div className="aui-list-desc">{description}</div> : null}
          </div>
        )}
        {extra != null ? <div className="aui-list-extra">{extra}</div> : null}
        {actions != null ? <div className="aui-list-actions">{actions}</div> : null}
      </li>
    );
  },
);
ListItem.displayName = 'ListItem';
