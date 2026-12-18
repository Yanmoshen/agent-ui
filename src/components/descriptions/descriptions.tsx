import * as React from 'react';
import { cn } from '../../lib/cn';
import { CopyButton } from '../copy-button/copy-button';

export type DescriptionsColumns = number | Partial<Record<'base' | 'sm' | 'md' | 'lg', number>>;
export type DescriptionsLayout = 'horizontal' | 'vertical';
export type DescriptionsSize = 'sm' | 'md' | 'lg';

export interface DescriptionCopyOptions {
  text?: string;
  label?: string;
  copiedLabel?: string;
  onCopy?: (value: string) => void;
}

export interface DescriptionItemData {
  key?: React.Key;
  label: React.ReactNode;
  value?: React.ReactNode;
  /** Number of grid columns this entry spans, or `'full'` for the whole row. Defaults to 1. */
  span?: number | 'full';
  /** Render an inline icon-only `CopyButton` next to the value. */
  copyable?: boolean | DescriptionCopyOptions;
  /** Format the value in tabular monospace (for order IDs, keys, amounts). */
  mono?: boolean;
  labelClassName?: string;
  valueClassName?: string;
}

export interface DescriptionsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Optional section title. */
  title?: React.ReactNode;
  /** Optional subtitle below `title`. */
  description?: React.ReactNode;
  /** Optional trailing controls in the header. */
  extra?: React.ReactNode;
  /** Data-driven key-value entries. Alternative to `<DescriptionsItem>` children. */
  items?: readonly DescriptionItemData[];
  /** Column count (number or container-responsive object `{ base, sm, md, lg }`). Defaults to 3. */
  columns?: DescriptionsColumns;
  /** Label/value arrangement: `horizontal` (default) or `vertical`. */
  layout?: DescriptionsLayout;
  /** Tactile card-table look with kraft-tinted label cells and hairlines. Defaults to false. */
  bordered?: boolean;
  /** Padding & font density. Defaults to `md`. */
  size?: DescriptionsSize;
  /** Append a colon after labels. Defaults to `!bordered && layout === 'horizontal'`. */
  colon?: boolean;
  /** Fixed label column width (px or CSS length) in horizontal layout. */
  labelWidth?: number | string;
  /** Grid gap in px when unbordered. Defaults to 14. */
  gap?: number;
  /** Container corner radius in px when `bordered`. Defaults to 8. */
  radius?: number;
}

export interface DescriptionsItemProps extends React.HTMLAttributes<HTMLDivElement> {
  label: React.ReactNode;
  span?: number | 'full';
  copyable?: boolean | DescriptionCopyOptions;
  mono?: boolean;
  labelClassName?: string;
  valueClassName?: string;
}

function extractText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return '';
}

function resolveColumnsVars(columns: DescriptionsColumns): Record<string, string | number> {
  if (typeof columns === 'number') {
    const c = Math.max(1, Math.floor(columns));
    return {
      '--aui-desc-cols-base': Math.min(c, 1),
      '--aui-desc-cols-sm': Math.min(c, 2),
      '--aui-desc-cols-md': c,
      '--aui-desc-cols-lg': c,
    };
  }
  const base = Math.max(1, Math.floor(columns.base ?? 1));
  const sm = Math.max(1, Math.floor(columns.sm ?? base));
  const md = Math.max(1, Math.floor(columns.md ?? sm));
  const lg = Math.max(1, Math.floor(columns.lg ?? md));
  return {
    '--aui-desc-cols-base': base,
    '--aui-desc-cols-sm': sm,
    '--aui-desc-cols-md': md,
    '--aui-desc-cols-lg': lg,
  };
}

/** A single semantic `<dt>` / `<dd>` pair inside `Descriptions`. */
export const DescriptionsItem = React.forwardRef<HTMLDivElement, DescriptionsItemProps>(
  (
    {
      label,
      span = 1,
      copyable,
      mono = false,
      labelClassName,
      valueClassName,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const copyOpts = typeof copyable === 'object' ? copyable : undefined;
    const copyValue = copyable ? (copyOpts?.text ?? extractText(children)) : '';

    return (
      <div
        ref={ref}
        data-slot="descriptions-item"
        data-span-full={span === 'full' ? '' : undefined}
        className={cn('aui-desc-item', className)}
        style={
          {
            '--aui-desc-span': span === 'full' ? 99 : Math.max(1, span),
            ...style,
          } as React.CSSProperties
        }
        {...props}
      >
        <dt className={cn('aui-desc-label', labelClassName)}>{label}</dt>
        <dd className={cn('aui-desc-value', valueClassName)} data-mono={mono ? '' : undefined}>
          <span className="aui-desc-value-text">{children}</span>
          {copyable && copyValue ? (
            <CopyButton
              value={copyValue}
              iconOnly
              size="sm"
              variant="ghost"
              label={copyOpts?.label ?? '复制'}
              copiedLabel={copyOpts?.copiedLabel ?? '已复制'}
              onCopy={copyOpts?.onCopy}
            />
          ) : null}
        </dd>
      </div>
    );
  },
);
DescriptionsItem.displayName = 'DescriptionsItem';

/**
 * Responsive key-value detail grid with horizontal/vertical layouts, tactile bordered card-table
 * mode, column spanning, and built-in copyable values.
 */
export const Descriptions = React.forwardRef<HTMLDivElement, DescriptionsProps>(
  (
    {
      title,
      description,
      extra,
      items,
      columns = 3,
      layout = 'horizontal',
      bordered = false,
      size = 'md',
      colon,
      labelWidth,
      gap = 14,
      radius = 8,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const showColon = colon ?? (!bordered && layout === 'horizontal');
    const colVars = resolveColumnsVars(columns);
    const gridStyle = {
      ...colVars,
      '--aui-desc-gap': `${gap}px ${Math.round(gap * 1.4)}px`,
      ...(labelWidth != null
        ? { '--aui-desc-label-w': typeof labelWidth === 'number' ? `${labelWidth}px` : labelWidth }
        : null),
    } as React.CSSProperties;

    return (
      <div
        ref={ref}
        data-slot="descriptions"
        data-layout={layout}
        data-bordered={bordered ? '' : undefined}
        data-size={size}
        data-colon={showColon ? '' : undefined}
        className={cn('aui-dd aui-desc', className)}
        style={{ '--aui-desc-radius': `${radius}px`, ...style } as React.CSSProperties}
        {...props}
      >
        {title != null || description != null || extra != null ? (
          <div className="aui-desc-head">
            <div className="min-w-0">
              {title != null ? <h3 className="aui-desc-title">{title}</h3> : null}
              {description != null ? <p className="aui-desc-subtitle">{description}</p> : null}
            </div>
            {extra != null ? (
              <div className="flex flex-none items-center gap-2">{extra}</div>
            ) : null}
          </div>
        ) : null}
        <dl className="aui-desc-grid" style={gridStyle}>
          {items
            ? items.map((item, idx) => (
                <DescriptionsItem
                  key={item.key ?? idx}
                  label={item.label}
                  span={item.span}
                  copyable={item.copyable}
                  mono={item.mono}
                  labelClassName={item.labelClassName}
                  valueClassName={item.valueClassName}
                >
                  {item.value}
                </DescriptionsItem>
              ))
            : children}
        </dl>
      </div>
    );
  },
);
Descriptions.displayName = 'Descriptions';
