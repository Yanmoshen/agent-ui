import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';

interface CollapsibleContextValue {
  open: boolean;
  disabled: boolean;
  toggle: () => void;
  contentId: string;
}

const CollapsibleContext = React.createContext<CollapsibleContextValue | null>(null);

export type CollapsibleSurface = 'none' | 'card';

export interface CollapsibleProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Controlled expanded state. */
  open?: boolean;
  /** Uncontrolled initial expanded state. Defaults to false. */
  defaultOpen?: boolean;
  /** Called whenever the open state toggles. */
  onOpenChange?: (open: boolean) => void;
  /** Disable toggling. Defaults to false. */
  disabled?: boolean;
  /** Transition duration in ms. Defaults to 280. */
  duration?: number;
  /** Optional card container surface (`none` or `card`). Defaults to `none`. */
  surface?: CollapsibleSurface;
  /** Corner radius in px when `surface="card"`. Defaults to 8. */
  radius?: number;
  /**
   * Optional always-visible preview block. When `previewLines` is also provided, the preview
   * clamps to that many lines with a soft fade while collapsed, and reveals fully when expanded.
   */
  preview?: React.ReactNode;
  /** Clamp `preview` to N lines when collapsed (omit for unclamped preview). */
  previewLines?: number;
  /** Custom trigger element or render function `(open) => ReactNode`. */
  trigger?: React.ReactNode | ((open: boolean) => React.ReactNode);
  /** Built-in trigger label when collapsed (used when `CollapsibleTrigger` is not composed). Defaults to `展开全部`. */
  expandLabel?: React.ReactNode;
  /** Built-in trigger label when expanded. Defaults to `收起`. */
  collapseLabel?: React.ReactNode;
  /** Hide the built-in default trigger when composing your own `<CollapsibleTrigger>`. */
  hideDefaultTrigger?: boolean;
}

const ChevronDown = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 6l4 4 4-4" />
  </svg>
);

export interface CollapsibleTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Hide the default rotating chevron. Defaults to false. */
  noChevron?: boolean;
}

/** Accessible toggle button wired to the nearest `Collapsible` (`aria-expanded` / `aria-controls`). */
export const CollapsibleTrigger = React.forwardRef<HTMLButtonElement, CollapsibleTriggerProps>(
  ({ noChevron = false, className, children, onClick, disabled: disabledProp, ...props }, ref) => {
    const ctx = React.useContext(CollapsibleContext);
    const open = ctx?.open ?? false;
    const disabled = disabledProp ?? ctx?.disabled ?? false;

    return (
      <button
        ref={ref}
        type="button"
        aria-expanded={open}
        aria-controls={ctx?.contentId}
        disabled={disabled}
        data-slot="collapsible-trigger"
        data-state={open ? 'open' : 'closed'}
        className={cn('aui-col-trigger', className)}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented && !disabled) {
            ctx?.toggle();
          }
        }}
        {...props}
      >
        <span>{children}</span>
        {noChevron ? null : (
          <span className="aui-col-chev" aria-hidden="true">
            <ChevronDown />
          </span>
        )}
      </button>
    );
  },
);
CollapsibleTrigger.displayName = 'CollapsibleTrigger';

export type CollapsibleContentProps = React.HTMLAttributes<HTMLDivElement>;

/** Animated disclosure panel using `grid-template-rows: 0fr / 1fr` and `inert` when closed. */
export const CollapsibleContent = React.forwardRef<HTMLDivElement, CollapsibleContentProps>(
  ({ className, children, ...props }, ref) => {
    const ctx = React.useContext(CollapsibleContext);
    const open = ctx?.open ?? false;

    return (
      <div
        ref={ref}
        id={ctx?.contentId}
        data-slot="collapsible-content"
        data-state={open ? 'open' : 'closed'}
        inert={!open || undefined}
        className={cn('aui-col-panel', className)}
        {...props}
      >
        <div className="aui-col-panel-in">{children}</div>
      </div>
    );
  },
);
CollapsibleContent.displayName = 'CollapsibleContent';

function hasComposedChild(children: React.ReactNode, target: unknown): boolean {
  let found = false;
  React.Children.forEach(children, (child) => {
    if (React.isValidElement(child) && child.type === target) {
      found = true;
    }
  });
  return found;
}

/**
 * Lightweight expandable/collapsible disclosure block. Works either composably with
 * `<CollapsibleTrigger>` + `<CollapsibleContent>`, or directly with `preview` / `previewLines`
 * and built-in toggle trigger.
 */
export const Collapsible = React.forwardRef<HTMLDivElement, CollapsibleProps>(
  (
    {
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      disabled = false,
      duration = 280,
      surface = 'none',
      radius = 8,
      preview,
      previewLines,
      trigger,
      expandLabel = '展开全部',
      collapseLabel = '收起',
      hideDefaultTrigger = false,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const [open, setOpen] = useControllableState({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
    });
    const contentId = React.useId();

    const toggle = React.useCallback(() => {
      if (disabled) return;
      setOpen(!open);
    }, [disabled, open, setOpen]);

    const ctx = React.useMemo<CollapsibleContextValue>(
      () => ({ open, disabled, toggle, contentId }),
      [open, disabled, toggle, contentId],
    );

    const isComposed =
      hasComposedChild(children, CollapsibleTrigger) ||
      hasComposedChild(children, CollapsibleContent);

    const rootStyle = {
      '--aui-col-dur': `${duration}ms`,
      '--aui-col-radius': `${radius}px`,
      ...style,
    } as React.CSSProperties;

    const clamped = previewLines != null && !open;

    return (
      <CollapsibleContext.Provider value={ctx}>
        <div
          ref={ref}
          data-slot="collapsible"
          data-state={open ? 'open' : 'closed'}
          data-surface={surface}
          className={cn('aui-dd aui-col', className)}
          style={rootStyle}
          {...props}
        >
          {preview != null ? (
            <div
              id={!children ? contentId : undefined}
              className="aui-col-preview"
              data-clamped={clamped ? '' : undefined}
              style={
                previewLines != null
                  ? ({ '--aui-col-lines': previewLines } as React.CSSProperties)
                  : undefined
              }
            >
              {preview}
            </div>
          ) : null}

          {isComposed ? (
            children
          ) : (
            <>
              {children != null ? <CollapsibleContent>{children}</CollapsibleContent> : null}
              {!hideDefaultTrigger ? (
                trigger != null ? (
                  <CollapsibleTrigger noChevron>
                    {typeof trigger === 'function' ? trigger(open) : trigger}
                  </CollapsibleTrigger>
                ) : (
                  <CollapsibleTrigger>{open ? collapseLabel : expandLabel}</CollapsibleTrigger>
                )
              ) : null}
            </>
          )}
        </div>
      </CollapsibleContext.Provider>
    );
  },
);
Collapsible.displayName = 'Collapsible';
