import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import { useFieldControlProps } from '../form-field/form-field-context';

type RootProps = Omit<
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>,
  'value' | 'defaultValue' | 'onValueChange'
>;

export interface RadioGroupProps extends RootProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /**
   * `default`: rows with a socket each and one gold bead that rolls to the chosen socket.
   * `card`: selection cards (title, description, price); the chosen card lifts and is
   * edged in gold.
   */
  variant?: 'default' | 'card';
}

const RadioGroupContext = React.createContext<{ variant: 'default' | 'card' }>({
  variant: 'default',
});

/**
 * A set of mutually exclusive options (Radix RadioGroup: arrow keys move the selection,
 * Tab leaves the group). In the default variant a single gold bead rolls from the old
 * socket to the new one and squashes a little as it lands — a transform transition plus a
 * one-shot `scale` animation. The bead is placed by measuring the chosen socket once per
 * change, never during the motion.
 */
export const RadioGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(
  (
    {
      className,
      value: valueProp,
      defaultValue,
      onValueChange,
      variant = 'default',
      orientation = 'vertical',
      disabled,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [value, setValue] = useControllableState({
      value: valueProp,
      defaultValue: defaultValue ?? '',
      onChange: onValueChange,
    });
    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const beadRef = React.useRef<HTMLSpanElement | null>(null);
    const ref = useComposedRefs(forwardedRef, rootRef);
    const field = useFieldControlProps(props, { group: true });
    const squash = React.useRef(0);

    const placeBead = React.useCallback((land: boolean) => {
      const root = rootRef.current;
      const bead = beadRef.current;
      if (!root || !bead) return;
      const socket = root.querySelector<HTMLElement>(
        '[role="radio"][data-state="checked"] .aui-radio-socket',
      );
      if (!socket) {
        bead.removeAttribute('data-placed');
        return;
      }
      const x = `${socket.offsetLeft + 4}px`;
      const y = `${socket.offsetTop + 4}px`;
      const moved =
        bead.style.getPropertyValue('--aui-bead-x') !== x ||
        bead.style.getPropertyValue('--aui-bead-y') !== y;
      bead.style.setProperty('--aui-bead-x', x);
      bead.style.setProperty('--aui-bead-y', y);
      const wasPlaced = bead.hasAttribute('data-placed');
      bead.setAttribute('data-placed', '');
      if (!wasPlaced) {
        // first placement: no roll in from the corner
        requestAnimationFrame(() => bead.setAttribute('data-animate', ''));
      } else if (land && moved) {
        squash.current += 1;
        bead.setAttribute('data-squash', squash.current % 2 ? 'a' : 'b');
      }
    }, []);

    React.useLayoutEffect(() => {
      if (variant === 'default') placeBead(true);
    }, [value, variant, placeBead]);

    React.useEffect(() => {
      const root = rootRef.current;
      if (variant !== 'default' || !root) return;
      let observer: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(() => placeBead(false));
        observer.observe(root);
      }
      document.fonts?.ready.then(() => placeBead(false)).catch(() => undefined);
      return () => observer?.disconnect();
    }, [variant, placeBead]);

    return (
      <RadioGroupContext.Provider value={{ variant }}>
        <RadioGroupPrimitive.Root
          ref={ref}
          value={value}
          onValueChange={setValue}
          orientation={orientation}
          disabled={disabled}
          data-variant={variant}
          data-slot="radio-group"
          className={cn('aui-radio-group', className)}
          {...props}
          {...field}
        >
          {children}
          {variant === 'default' ? (
            <span
              ref={beadRef}
              aria-hidden="true"
              className="aui-radio-bead"
              data-disabled={disabled ? '' : undefined}
            />
          ) : null}
        </RadioGroupPrimitive.Root>
      </RadioGroupContext.Provider>
    );
  },
);
RadioGroup.displayName = 'RadioGroup';

export interface RadioGroupItemProps extends React.ComponentPropsWithoutRef<
  typeof RadioGroupPrimitive.Item
> {
  /** Muted note: at the end of the row, or under the title on a card. */
  description?: React.ReactNode;
  /** Card variant only: the price line. */
  price?: React.ReactNode;
}

/** One option. The children are its label (the card's title in the card variant). */
export const RadioGroupItem = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Item>,
  RadioGroupItemProps
>(({ className, description, price, children, ...props }, ref) => {
  const { variant } = React.useContext(RadioGroupContext);
  if (variant === 'card') {
    return (
      <RadioGroupPrimitive.Item ref={ref} className={cn('aui-radio-card', className)} {...props}>
        <span className="aui-radio-card-check" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M5 12.5l4.5 4.5L19 7" />
          </svg>
        </span>
        <span className="aui-radio-card-title">{children}</span>
        {description != null ? <span className="aui-radio-card-desc">{description}</span> : null}
        {price != null ? <span className="aui-radio-card-price">{price}</span> : null}
      </RadioGroupPrimitive.Item>
    );
  }
  return (
    <RadioGroupPrimitive.Item ref={ref} className={cn('aui-radio', className)} {...props}>
      <span className="aui-radio-socket" aria-hidden="true" />
      <span>{children}</span>
      {description != null ? <span className="aui-radio-desc">{description}</span> : null}
    </RadioGroupPrimitive.Item>
  );
});
RadioGroupItem.displayName = 'RadioGroupItem';
