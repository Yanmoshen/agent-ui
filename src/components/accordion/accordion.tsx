import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import {
  nextAccordionFocusIndex,
  normalizeAccordionValue,
  toggleAccordionValue,
  type AccordionType,
} from './accordion-state';

export type AccordionVariant = 'card' | 'separated' | 'flush';

interface AccordionContextValue {
  openValues: readonly string[];
  toggle: (itemValue: string) => void;
  registerTrigger: (el: HTMLButtonElement | null) => void;
  onTriggerKeyDown: (el: HTMLButtonElement, e: React.KeyboardEvent<HTMLButtonElement>) => void;
}

const AccordionContext = React.createContext<AccordionContextValue | null>(null);

interface AccordionItemContextValue {
  value: string;
  open: boolean;
  disabled: boolean;
  triggerId: string;
  contentId: string;
}

const AccordionItemContext = React.createContext<AccordionItemContextValue | null>(null);

export interface AccordionItemData {
  value: string;
  title: React.ReactNode;
  content: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface AccordionBaseProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange'
> {
  /** Surface style: `card` (default), `separated` (elevated individual cards), or `flush`. */
  variant?: AccordionVariant;
  /** Gap in px between items when `variant="separated"`. Defaults to 10. */
  gap?: number;
  /** Expand/collapse transition duration in ms. Defaults to 280. */
  duration?: number;
  /** Card corner radius in px. Defaults to 8. */
  radius?: number;
  /** Optional data-driven items list (alternative to `<AccordionItem>` children). */
  items?: readonly AccordionItemData[];
}

export interface AccordionSingleProps extends AccordionBaseProps {
  type?: 'single';
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Allow closing the currently expanded item. Defaults to true. */
  collapsible?: boolean;
}

export interface AccordionMultipleProps extends AccordionBaseProps {
  type: 'multiple';
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  collapsible?: boolean;
}

export type AccordionProps = AccordionSingleProps | AccordionMultipleProps;

const ChevronGlyph = () => (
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

/**
 * Tactile collapsible accordion supporting single or multiple open panels, controlled &
 * uncontrolled state, full roving keyboard navigation (ArrowUp/Down/Home/End/Enter/Space),
 * and zero-measurement `grid-template-rows` reveal.
 */
export const Accordion = React.forwardRef<HTMLDivElement, AccordionProps>(
  (
    {
      type = 'single',
      value: valueProp,
      defaultValue,
      onValueChange,
      collapsible = true,
      variant = 'card',
      gap = 10,
      duration = 280,
      radius = 8,
      items,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const controlledArr = React.useMemo(
      () => (valueProp !== undefined ? normalizeAccordionValue(valueProp) : undefined),
      [valueProp],
    );
    const defaultArr = React.useMemo(() => normalizeAccordionValue(defaultValue), [defaultValue]);

    const handleNormalizedChange = React.useCallback(
      (next: string[]) => {
        if (!onValueChange) return;
        if (type === 'multiple') {
          (onValueChange as (v: string[]) => void)(next);
        } else {
          (onValueChange as (v: string) => void)(next[0] ?? '');
        }
      },
      [type, onValueChange],
    );

    const [openValues, setOpenValues] = useControllableState<string[]>({
      value: controlledArr,
      defaultValue: defaultArr,
      onChange: handleNormalizedChange,
    });

    const toggle = React.useCallback(
      (itemValue: string) => {
        const next = toggleAccordionValue(
          openValues,
          itemValue,
          type as AccordionType,
          collapsible,
        );
        if (next.length === openValues.length && next.every((v, i) => v === openValues[i])) {
          return;
        }
        setOpenValues(next);
      },
      [openValues, type, collapsible, setOpenValues],
    );

    const triggersRef = React.useRef<HTMLButtonElement[]>([]);
    const registerTrigger = React.useCallback((el: HTMLButtonElement | null) => {
      if (!el) return;
      if (!triggersRef.current.includes(el)) {
        triggersRef.current.push(el);
      }
      // Keep only connected nodes in DOM order
      triggersRef.current = triggersRef.current
        .filter((n) => n.isConnected)
        .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    }, []);

    const onTriggerKeyDown = React.useCallback(
      (el: HTMLButtonElement, e: React.KeyboardEvent<HTMLButtonElement>) => {
        const list = triggersRef.current.filter((n) => n.isConnected);
        const currentIndex = list.indexOf(el);
        if (currentIndex < 0) return;
        const disabledSet = new Set<number>();
        list.forEach((btn, i) => {
          if (btn.disabled) disabledSet.add(i);
        });
        const nextIdx = nextAccordionFocusIndex(currentIndex, list.length, e.key, disabledSet);
        if (nextIdx != null) {
          e.preventDefault();
          list[nextIdx]?.focus();
        }
      },
      [],
    );

    const ctx = React.useMemo(
      () => ({ openValues, toggle, registerTrigger, onTriggerKeyDown }),
      [openValues, toggle, registerTrigger, onTriggerKeyDown],
    );

    const rootStyle = {
      '--aui-acc-gap': `${gap}px`,
      '--aui-acc-dur': `${duration}ms`,
      '--aui-acc-radius': `${radius}px`,
      ...style,
    } as React.CSSProperties;

    return (
      <AccordionContext.Provider value={ctx}>
        <div
          ref={ref}
          data-slot="accordion"
          data-variant={variant}
          data-type={type}
          className={cn('aui-dd aui-acc', className)}
          style={rootStyle}
          {...props}
        >
          {items
            ? items.map((it) => (
                <AccordionItem key={it.value} value={it.value} disabled={it.disabled}>
                  <AccordionTrigger icon={it.icon}>{it.title}</AccordionTrigger>
                  <AccordionContent>{it.content}</AccordionContent>
                </AccordionItem>
              ))
            : children}
        </div>
      </AccordionContext.Provider>
    );
  },
);
Accordion.displayName = 'Accordion';

export interface AccordionItemProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Unique identifier for this panel within the `Accordion`. */
  value: string;
  /** Disable toggling and skip in keyboard navigation. */
  disabled?: boolean;
}

export const AccordionItem = React.forwardRef<HTMLDivElement, AccordionItemProps>(
  ({ value, disabled = false, className, children, ...props }, ref) => {
    const acc = React.useContext(AccordionContext);
    const baseId = React.useId();
    const open = acc ? acc.openValues.includes(value) : false;

    const itemCtx = React.useMemo<AccordionItemContextValue>(
      () => ({
        value,
        open,
        disabled,
        triggerId: `${baseId}-trigger`,
        contentId: `${baseId}-content`,
      }),
      [value, open, disabled, baseId],
    );

    return (
      <AccordionItemContext.Provider value={itemCtx}>
        <div
          ref={ref}
          data-slot="accordion-item"
          data-state={open ? 'open' : 'closed'}
          data-disabled={disabled ? '' : undefined}
          className={cn('aui-acc-item', className)}
          {...props}
        >
          {children}
        </div>
      </AccordionItemContext.Provider>
    );
  },
);
AccordionItem.displayName = 'AccordionItem';

export interface AccordionTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Optional leading icon rendered dead-center inside a 20px wrapper. */
  icon?: React.ReactNode;
  /** Heading element wrapping the trigger button. Defaults to `h3`. */
  headingAs?: 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'div';
}

export const AccordionTrigger = React.forwardRef<HTMLButtonElement, AccordionTriggerProps>(
  ({ icon, headingAs: Heading = 'h3', className, children, onClick, onKeyDown, ...props }, ref) => {
    const acc = React.useContext(AccordionContext);
    const item = React.useContext(AccordionItemContext);
    const btnRef = React.useRef<HTMLButtonElement>(null);

    const setRef = React.useCallback(
      (node: HTMLButtonElement | null) => {
        btnRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as React.RefObject<HTMLButtonElement | null>).current = node;
        acc?.registerTrigger(node);
      },
      [ref, acc],
    );

    const disabled = props.disabled ?? item?.disabled ?? false;
    const open = item?.open ?? false;

    return (
      <Heading className="aui-acc-header">
        <button
          ref={setRef}
          type="button"
          id={item?.triggerId}
          aria-expanded={open}
          aria-controls={item?.contentId}
          disabled={disabled}
          data-slot="accordion-trigger"
          data-state={open ? 'open' : 'closed'}
          className={cn('aui-acc-trigger', className)}
          onClick={(e) => {
            onClick?.(e);
            if (!e.defaultPrevented && !disabled && item) {
              acc?.toggle(item.value);
            }
          }}
          onKeyDown={(e) => {
            onKeyDown?.(e);
            if (!e.defaultPrevented && btnRef.current) {
              acc?.onTriggerKeyDown(btnRef.current, e);
            }
          }}
          {...props}
        >
          <span className="aui-acc-trigger-main">
            {icon != null ? (
              <span className="aui-acc-trigger-icon" aria-hidden="true">
                {icon}
              </span>
            ) : null}
            <span className="min-w-0 flex-1">{children}</span>
          </span>
          <span className="aui-acc-chev" aria-hidden="true">
            <ChevronGlyph />
          </span>
        </button>
      </Heading>
    );
  },
);
AccordionTrigger.displayName = 'AccordionTrigger';

export type AccordionContentProps = React.HTMLAttributes<HTMLDivElement>;

export const AccordionContent = React.forwardRef<HTMLDivElement, AccordionContentProps>(
  ({ className, children, ...props }, ref) => {
    const item = React.useContext(AccordionItemContext);
    const open = item?.open ?? false;

    return (
      <div
        ref={ref}
        id={item?.contentId}
        role="region"
        aria-labelledby={item?.triggerId}
        data-slot="accordion-content"
        data-state={open ? 'open' : 'closed'}
        inert={!open || undefined}
        className="aui-acc-panel"
        {...props}
      >
        <div className="aui-acc-panel-in">
          <div className={cn('aui-acc-body', className)}>{children}</div>
        </div>
      </div>
    );
  },
);
AccordionContent.displayName = 'AccordionContent';
