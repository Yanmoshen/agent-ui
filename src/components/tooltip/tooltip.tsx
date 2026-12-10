import * as React from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { cn } from '../../lib/cn';
import { prefersReducedMotion, useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';

const InProvider = React.createContext(false);

export interface TooltipProviderProps {
  children: React.ReactNode;
  /** How long the pointer must rest before the first tooltip shows, in ms. Defaults to 500. */
  delayDuration?: number;
  /**
   * After a tooltip closes, neighbors open at once (and the bubble glides over) for this
   * long, in ms. Defaults to 350.
   */
  skipDelayDuration?: number;
  disableHoverableContent?: boolean;
}

/**
 * Shares the warm state between tooltips: wrap a toolbar (or the whole app) in it, and once
 * one tooltip has shown, moving to the next trigger shows its tooltip at once, gliding the
 * bubble across.
 */
export function TooltipProvider({
  delayDuration = 500,
  skipDelayDuration = 350,
  ...props
}: TooltipProviderProps) {
  return (
    <InProvider.Provider value>
      <TooltipPrimitive.Provider
        delayDuration={delayDuration}
        skipDelayDuration={skipDelayDuration}
        {...props}
      />
    </InProvider.Provider>
  );
}

/** Where the last bubble was when it closed, so the next one can glide from there. */
let last: { rect: DOMRect; at: number; el: HTMLElement } | null = null;
const GLIDE_WINDOW = 400;

export interface TooltipProps {
  /** The trigger. It must accept a ref and forward props (an IconButton, a button, a span…). */
  children: React.ReactElement;
  /** What the bubble says. */
  content: React.ReactNode;
  /** A key hint shown in gold after the text, such as "Ctrl B". */
  shortcut?: React.ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Overrides the provider's delay for this tooltip, in ms. */
  delayDuration?: number;
  /** Only show when the trigger's text is cut off (scrollWidth > clientWidth). */
  truncatedOnly?: boolean;
  /** Never show. */
  disabled?: boolean;
  className?: string;
}

/**
 * A small dark bubble that names a control. Shows after the pointer rests for 500ms or on
 * keyboard focus; inside a `TooltipProvider`, neighbors show at once and the bubble glides
 * between them.
 */
export const Tooltip = React.forwardRef<HTMLDivElement, TooltipProps>(
  (
    {
      children,
      content,
      shortcut,
      side = 'top',
      align = 'center',
      sideOffset = 8,
      open: openProp,
      defaultOpen,
      onOpenChange,
      delayDuration,
      truncatedOnly = false,
      disabled = false,
      className,
    },
    ref,
  ) => {
    const inProvider = React.useContext(InProvider);
    const [isOpen, setIsOpen] = useControllableState({
      value: openProp,
      defaultValue: defaultOpen ?? false,
      onChange: onOpenChange,
    });
    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const contentRef = React.useRef<HTMLDivElement>(null);
    const composed = useComposedRefs(ref, contentRef);

    const handleOpenChange = (next: boolean) => {
      if (next) {
        if (disabled) return;
        const t = triggerRef.current;
        if (truncatedOnly && t && t.scrollWidth <= t.clientWidth) return;
      } else {
        const el = contentRef.current;
        const wrapper = el?.parentElement;
        if (el && wrapper) last = { rect: wrapper.getBoundingClientRect(), at: Date.now(), el };
      }
      setIsOpen(next);
    };

    /** Once Radix has placed the new bubble: glide it from where the last one was. */
    const onPlaced = () => {
      const el = contentRef.current;
      const wrapper = el?.parentElement;
      if (!el || !wrapper || !last || last.el === el) return;
      if (Date.now() - last.at > GLIDE_WINDOW || prefersReducedMotion()) return;
      const now = wrapper.getBoundingClientRect();
      const dx = last.rect.left - now.left;
      const dy = last.rect.top - now.top;
      if (Math.hypot(dx, dy) > 400) return;
      el.style.setProperty('--aui-tip-dx', `${dx}px`);
      el.style.setProperty('--aui-tip-dy', `${dy}px`);
      el.setAttribute('data-glide', '');
      if (last.el.isConnected) last.el.setAttribute('data-handoff', '');
    };

    const tooltip = (
      <TooltipPrimitive.Root
        open={disabled ? false : isOpen}
        onOpenChange={handleOpenChange}
        delayDuration={delayDuration}
      >
        <TooltipPrimitive.Trigger asChild ref={triggerRef}>
          {children}
        </TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            ref={composed}
            side={side}
            align={align}
            sideOffset={sideOffset}
            collisionPadding={8}
            className={cn('aui-tip', className)}
            {...({ onPlaced } as object)}
          >
            <span className="aui-tip-text">{content}</span>
            {shortcut ? <kbd className="aui-tip-key">{shortcut}</kbd> : null}
            <TooltipPrimitive.Arrow className="aui-tip-arrow" width={10} height={5} />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    );
    return inProvider ? tooltip : <TooltipProvider>{tooltip}</TooltipProvider>;
  },
);
Tooltip.displayName = 'Tooltip';
