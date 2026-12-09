import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../../lib/cn';

const segmentedVariants = cva(
  'relative isolate box-border inline-flex items-stretch rounded-control bg-surface-2 p-[3px] shadow-inset',
  {
    variants: {
      size: {
        sm: 'text-[11px] [--seg-h:22px]',
        md: 'text-xs [--seg-h:26px]',
        lg: 'text-[13px] [--seg-h:32px]',
      },
      fullWidth: {
        true: 'flex w-full',
        false: '',
      },
    },
    defaultVariants: { size: 'md', fullWidth: false },
  },
);

type RootProps = Omit<
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>,
  'orientation' | 'value' | 'defaultValue' | 'onValueChange'
>;

export interface SegmentedControlProps extends RootProps, VariantProps<typeof segmentedVariants> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

const SegmentedContext = React.createContext<{ fullWidth: boolean }>({ fullWidth: false });

/**
 * A row of mutually exclusive options with a sliding thumb (a radio group under the hood:
 * arrow keys move between options, Tab leaves the group).
 */
export const SegmentedControl = React.forwardRef<HTMLDivElement, SegmentedControlProps>(
  (
    {
      className,
      size,
      fullWidth,
      value: valueProp,
      defaultValue,
      onValueChange,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
    const isControlled = valueProp !== undefined;
    const value = isControlled ? valueProp : uncontrolled;

    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const thumbRef = React.useRef<HTMLSpanElement | null>(null);
    const [ready, setReady] = React.useState(false);

    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        rootRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );

    const placeThumb = React.useCallback(() => {
      const root = rootRef.current;
      const thumb = thumbRef.current;
      if (!root || !thumb) return;
      const active = root.querySelector<HTMLElement>('[role="radio"][data-state="checked"]');
      if (!active) {
        thumb.style.opacity = '0';
        return;
      }
      thumb.style.opacity = '1';
      thumb.style.left = `${active.offsetLeft}px`;
      thumb.style.width = `${active.offsetWidth}px`;
    }, []);

    React.useLayoutEffect(() => {
      placeThumb();
    }, [value, placeThumb]);

    React.useEffect(() => {
      // Enable the spring transition only after the first placement, so it does not slide in on mount.
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
      const root = rootRef.current;
      let observer: ResizeObserver | undefined;
      if (root && typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(() => placeThumb());
        observer.observe(root);
      }
      document.fonts?.ready.then(placeThumb).catch(() => undefined);
      return () => {
        cancelAnimationFrame(id);
        observer?.disconnect();
      };
    }, [placeThumb]);

    const handleChange = (next: string) => {
      if (!isControlled) setUncontrolled(next);
      onValueChange?.(next);
    };

    return (
      <SegmentedContext.Provider value={{ fullWidth: Boolean(fullWidth) }}>
        <RadioGroupPrimitive.Root
          ref={setRefs}
          orientation="horizontal"
          loop
          value={value ?? ''}
          onValueChange={handleChange}
          data-slot="segmented-control"
          className={cn(segmentedVariants({ size, fullWidth }), className)}
          {...props}
        >
          <span
            ref={thumbRef}
            aria-hidden="true"
            data-slot="segmented-thumb"
            className={cn(
              'pointer-events-none absolute top-[3px] bottom-[3px] left-[3px] -z-10 w-0 rounded-[6px] bg-thumb opacity-0 shadow-elev-1 inset-shadow-highlight',
              ready &&
                'transition-[left,width] duration-320 ease-spring motion-reduce:transition-none',
            )}
          />
          {children}
        </RadioGroupPrimitive.Root>
      </SegmentedContext.Provider>
    );
  },
);
SegmentedControl.displayName = 'SegmentedControl';

export type SegmentedControlItemProps = React.ComponentPropsWithoutRef<
  typeof RadioGroupPrimitive.Item
>;

export const SegmentedControlItem = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Item>,
  SegmentedControlItemProps
>(({ className, ...props }, ref) => {
  const { fullWidth } = React.useContext(SegmentedContext);
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      data-slot="segmented-item"
      className={cn(
        'relative inline-flex h-(--seg-h) cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border-0 bg-transparent px-[11px] font-aui leading-none font-[550] whitespace-nowrap text-fg-muted outline-none',
        'transition-colors duration-200 hover:text-fg data-[state=checked]:text-fg',
        'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ink',
        'disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-3.5',
        fullWidth && 'flex-1',
        className,
      )}
      {...props}
    />
  );
});
SegmentedControlItem.displayName = 'SegmentedControlItem';
