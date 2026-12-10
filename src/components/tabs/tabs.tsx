import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import { Badge } from '../badge/badge';

type TabsVariant = 'underline' | 'pill';

const TabsVariantContext = React.createContext<TabsVariant>('underline');
const TabsValueContext = React.createContext<string | undefined>(undefined);

export interface TabsProps extends Omit<
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>,
  'value' | 'defaultValue' | 'onValueChange'
> {
  /** Controlled value (the active tab's `value`). */
  value?: string;
  /** Uncontrolled initial value. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /**
   * `underline` (default): a foil underline that stretches like a rubber band; the leading
   * edge moves first and the trailing edge follows. `pill`: a segmented track with a raised
   * thumb that slides.
   */
  variant?: TabsVariant;
}

/**
 * Tabs (Radix Tabs). Arrow keys, Home and End move between tabs. Wrap the panels in
 * `TabsPanels`: they share one grid cell, so the area keeps the height of the tallest panel
 * and never jumps; the new panel slides in from the direction of travel.
 */
export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(
  (
    { value: valueProp, defaultValue, onValueChange, variant = 'underline', className, ...props },
    ref,
  ) => {
    const rootRef = React.useRef<HTMLDivElement>(null);
    const composed = useComposedRefs(ref, rootRef);
    const [value, setValue] = useControllableState({
      value: valueProp,
      defaultValue: defaultValue ?? '',
      onChange: onValueChange,
    });
    const prev = React.useRef(value);

    // Direction of travel: written straight to the root (no re-render), before paint, so the
    // underline delays and the panel slide pick it up in the same frame as the switch.
    React.useLayoutEffect(() => {
      const root = rootRef.current;
      const from = prev.current;
      prev.current = value;
      if (!root || from === value) return;
      const order = Array.from(root.querySelectorAll<HTMLElement>('[role="tab"][data-value]'))
        .filter((t) => t.closest('.aui-tabs') === root)
        .map((t) => t.dataset.value);
      const dir = order.indexOf(value) >= order.indexOf(from) ? 1 : -1;
      root.setAttribute('data-dir', dir > 0 ? 'forward' : 'backward');
      root.style.setProperty('--aui-tabs-dir', String(dir));
    }, [value]);

    return (
      <TabsVariantContext.Provider value={variant}>
        <TabsValueContext.Provider value={value}>
          <TabsPrimitive.Root
            ref={composed}
            value={value}
            onValueChange={setValue}
            data-variant={variant}
            className={cn('aui-tabs', className)}
            {...props}
          />
        </TabsValueContext.Provider>
      </TabsVariantContext.Provider>
    );
  },
);
Tabs.displayName = 'Tabs';

export type TabsListProps = React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>;

/**
 * The row of tabs. Give it an `aria-label`. It measures the active tab only when the value
 * changes or the row resizes, then moves the underline (two registered lengths, `--aui-l`
 * and `--aui-r`) or the thumb with CSS transitions.
 */
export const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(
  ({ className, children, ...props }, ref) => {
    const variant = React.useContext(TabsVariantContext);
    const listRef = React.useRef<HTMLDivElement>(null);
    const composed = useComposedRefs(ref, listRef);
    const indRef = React.useRef<HTMLSpanElement>(null);

    const place = React.useCallback(
      (instant: boolean) => {
        const list = listRef.current;
        const ind = indRef.current;
        if (!list || !ind) return;
        const tab = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]')).find(
          (t) => t.getAttribute('data-state') === 'active',
        );
        if (!tab) {
          ind.style.opacity = '0';
          return;
        }
        ind.style.opacity = '';
        const bar = variant === 'underline' ? (ind.firstElementChild as HTMLElement) : ind;
        if (instant) bar.style.transition = 'none';
        if (variant === 'underline') {
          ind.style.width = `${list.scrollWidth}px`;
          bar.style.setProperty('--aui-l', `${tab.offsetLeft + 8}px`);
          bar.style.setProperty('--aui-r', `${tab.offsetLeft + tab.offsetWidth - 8}px`);
        } else {
          bar.style.width = `${tab.offsetWidth}px`;
          bar.style.transform = `translateX(${tab.offsetLeft}px)`;
        }
        if (instant) {
          void bar.offsetWidth;
          bar.style.transition = '';
        }
      },
      [variant],
    );

    // Re-place whenever a tab's state flips (value changes) — observed, not polled.
    React.useLayoutEffect(() => {
      const list = listRef.current;
      if (!list) return;
      place(true);
      const mo = new MutationObserver(() => place(false));
      mo.observe(list, { attributes: true, subtree: true, attributeFilter: ['data-state'] });
      const ro = new ResizeObserver(() => place(true));
      ro.observe(list);
      return () => {
        mo.disconnect();
        ro.disconnect();
      };
    }, [place]);

    return (
      <TabsPrimitive.List
        ref={composed}
        data-variant={variant}
        className={cn('aui-tabs-list', className)}
        {...props}
      >
        {variant === 'pill' ? (
          <span ref={indRef} className="aui-tabs-thumb" aria-hidden="true" />
        ) : null}
        {children}
        {variant === 'underline' ? (
          <span ref={indRef} className="aui-tabs-ind" aria-hidden="true">
            <span />
          </span>
        ) : null}
      </TabsPrimitive.List>
    );
  },
);
TabsList.displayName = 'TabsList';

export interface TabsTriggerProps extends React.ComponentPropsWithoutRef<
  typeof TabsPrimitive.Trigger
> {
  /** A count shown after the label (pale; gold while the tab is active). */
  count?: number;
  /** Counts above this show as `${countMax}+`. Defaults to 999. */
  countMax?: number;
  /** Leading icon. */
  icon?: React.ReactNode;
}

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ className, count, countMax = 999, icon, children, value, ...props }, ref) => (
    <TabsPrimitive.Trigger
      ref={ref}
      value={value}
      data-value={value}
      className={cn('aui-tabs-trigger', className)}
      {...props}
    >
      {icon}
      {children}
      {count != null ? (
        <Badge count={count} max={countMax} showZero tone="soft" className="aui-tabs-count" />
      ) : null}
    </TabsPrimitive.Trigger>
  ),
);
TabsTrigger.displayName = 'TabsTrigger';

/** Stacks the panels in one grid cell: the area is as tall as the tallest panel. */
export const TabsPanels = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('aui-tabs-panels', className)} {...props} />
  ),
);
TabsPanels.displayName = 'TabsPanels';

export interface TabsContentProps extends React.ComponentPropsWithoutRef<
  typeof TabsPrimitive.Content
> {
  /**
   * Keep inactive panels mounted (hidden) so the panel area keeps a stable height and the
   * exit can fade. Defaults to true.
   */
  keepMounted?: boolean;
}

export const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ className, keepMounted = true, ...props }, ref) => {
    // kept-mounted panels stay in the grid stack for a stable height; hide the inactive ones
    // from assistive tech and from the tab order
    const active = React.useContext(TabsValueContext);
    const inactive = keepMounted && active !== props.value;
    return (
      <TabsPrimitive.Content
        ref={ref}
        forceMount={keepMounted ? true : undefined}
        aria-hidden={inactive || undefined}
        inert={inactive || undefined}
        className={cn('aui-tabs-content', className)}
        {...props}
      />
    );
  },
);
TabsContent.displayName = 'TabsContent';
