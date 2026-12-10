import * as React from 'react';
import { cn } from '../../lib/cn';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../dropdown-menu/dropdown-menu';

export interface BreadcrumbItemData {
  /** Visible text (or an icon). */
  label: React.ReactNode;
  /** Link target. Without it the crumb is a button (use `onSelect`). */
  href?: string;
  /** Icon shown before the label; also used in the collapsed menu. */
  icon?: React.ReactNode;
  /** Accessible name when the label is only an icon (e.g. "Home"). */
  'aria-label'?: string;
  /** Text for the collapsed menu when `label` is not plain text. */
  menuLabel?: string;
}

export interface BreadcrumbSibling {
  value: string;
  label: string;
}

export interface BreadcrumbProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onSelect'> {
  /** The trail, root first. The last item is the current page. */
  items: readonly BreadcrumbItemData[];
  /** Collapse the middle into "…" when there are more items than this. Defaults to 5. */
  maxItems?: number;
  /** Items kept before the "…". Defaults to 1. */
  itemsBeforeCollapse?: number;
  /** Items kept after the "…" (including the current page). Defaults to 2. */
  itemsAfterCollapse?: number;
  /** Called when a crumb or a collapsed menu row is chosen (links still navigate). */
  onSelect?: (item: BreadcrumbItemData, index: number) => void;
  /**
   * Pages at the same level as the current one. The last crumb turns into a menu of radio
   * rows to jump between them.
   */
  siblings?: readonly BreadcrumbSibling[];
  /** The current sibling's value (pair with `siblings`). */
  value?: string;
  onValueChange?: (value: string) => void;
  /** Render links with your router: return an element that receives `href`, `className`… */
  renderLink?: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => React.ReactElement;
  /** Accessible name of the "…" button. Defaults to "Show more levels". */
  ellipsisLabel?: string;
  /** Accessible name of the nav landmark. Defaults to "Breadcrumb". */
  label?: string;
}

const Sep = () => (
  <svg className="aui-bc-sep" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 6l6 6-6 6" />
  </svg>
);
const Chevron = () => (
  <svg className="aui-bc-chev" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

/**
 * A breadcrumb trail. A gold underline draws in under a hovered crumb and the next separator
 * nudges forward. Long trails fold their middle into "…", which opens a menu; with
 * `siblings`, the current page opens a menu of its sibling pages.
 */
export const Breadcrumb = React.forwardRef<HTMLElement, BreadcrumbProps>(
  (
    {
      items,
      maxItems = 5,
      itemsBeforeCollapse = 1,
      itemsAfterCollapse = 2,
      onSelect,
      siblings,
      value,
      onValueChange,
      renderLink,
      ellipsisLabel = 'Show more levels',
      label = 'Breadcrumb',
      className,
      ...props
    },
    ref,
  ) => {
    const n = items.length;
    const collapse = n > maxItems && itemsBeforeCollapse + itemsAfterCollapse < n;
    const head = collapse ? items.slice(0, itemsBeforeCollapse) : items.slice(0, -1);
    const hidden = collapse ? items.slice(itemsBeforeCollapse, n - itemsAfterCollapse) : [];
    const tail = collapse ? items.slice(n - itemsAfterCollapse, -1) : [];
    const current = items[n - 1];

    const link = (item: BreadcrumbItemData, index: number) => {
      const content = (
        <>
          {item.icon}
          {item.label}
        </>
      );
      const common = {
        className: 'aui-bc-link',
        'aria-label': item['aria-label'],
      };
      if (item.href != null) {
        const anchorProps: React.AnchorHTMLAttributes<HTMLAnchorElement> = {
          ...common,
          href: item.href,
          onClick: () => onSelect?.(item, index),
          children: content,
        };
        return renderLink ? renderLink(anchorProps) : <a {...anchorProps} />;
      }
      return (
        <button type="button" {...common} onClick={() => onSelect?.(item, index)}>
          {content}
        </button>
      );
    };

    const crumb = (item: BreadcrumbItemData, index: number, first: boolean) => (
      <li key={index} className="aui-bc-item">
        {first ? null : <Sep />}
        {link(item, index)}
      </li>
    );

    const currentSibling = siblings?.find((s) => s.value === value);
    // the label swaps in with a small rise, but not on first render
    const [firstValue] = React.useState(value);

    return (
      <nav ref={ref} aria-label={label} className={cn('aui-bc', className)} {...props}>
        <ol className="aui-bc-list">
          {head.map((item, i) => crumb(item, i, i === 0))}
          {collapse ? (
            <li className="aui-bc-item">
              <Sep />
              <DropdownMenu>
                <DropdownMenuTrigger className="aui-bc-btn" aria-label={ellipsisLabel}>
                  …
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {hidden.map((item, i) => {
                    const index = itemsBeforeCollapse + i;
                    const text =
                      item.menuLabel ?? (typeof item.label === 'string' ? item.label : '');
                    return (
                      <DropdownMenuItem
                        key={index}
                        icon={item.icon}
                        onSelect={() => {
                          onSelect?.(item, index);
                          if (item.href != null && !renderLink) window.location.assign(item.href);
                        }}
                      >
                        {text}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ) : null}
          {tail.map((item, i) => crumb(item, n - itemsAfterCollapse + i, false))}
          {current ? (
            <li className="aui-bc-item">
              {n > 1 ? <Sep /> : null}
              {siblings?.length ? (
                <DropdownMenu>
                  <DropdownMenuTrigger className="aui-bc-btn aui-bc-current" aria-current="page">
                    {current.icon}
                    <span
                      key={currentSibling?.value ?? 'x'}
                      className="aui-bc-label"
                      data-swap={value !== firstValue ? '' : undefined}
                    >
                      {currentSibling?.label ?? current.label}
                    </span>
                    <Chevron />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuRadioGroup value={value} onValueChange={onValueChange}>
                      {siblings.map((s) => (
                        <DropdownMenuRadioItem key={s.value} value={s.value}>
                          {s.label}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <span className="aui-bc-current" aria-current="page">
                  {current.icon}
                  {current.label}
                </span>
              )}
            </li>
          ) : null}
        </ol>
      </nav>
    );
  },
);
Breadcrumb.displayName = 'Breadcrumb';
