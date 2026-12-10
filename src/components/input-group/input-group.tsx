import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button, type ButtonProps } from '../button/button';
import { FieldCheck, useFieldControlProps } from '../form-field/form-field-context';

const InputGroupContext = React.createContext(false);

export interface InputGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  disabled?: boolean;
}

/**
 * Text, icons, a select or a button fused to the front or back of an input. The pieces
 * share one well and one gold focus halo; addons are split from the input by hairlines
 * (as in ButtonGroup), never borders, and turn pale gold while the group has focus.
 */
export const InputGroup = React.forwardRef<HTMLDivElement, InputGroupProps>(
  ({ className, disabled, children, ...props }, ref) => (
    <InputGroupContext.Provider value={true}>
      <div
        ref={ref}
        data-slot="input-group"
        data-disabled={disabled ? '' : undefined}
        className={cn('aui-field aui-ig', className)}
        {...props}
      >
        {children}
      </div>
    </InputGroupContext.Provider>
  ),
);
InputGroup.displayName = 'InputGroup';

export interface InputGroupAddonProps extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * `default`: a tinted block with a hairline. `bare`: no tint, for an icon.
   * `strong`: a larger, heavier symbol such as ¥.
   */
  variant?: 'default' | 'bare' | 'strong';
}

/** A text, icon or select piece at either end of an InputGroup. */
export const InputGroupAddon = React.forwardRef<HTMLSpanElement, InputGroupAddonProps>(
  ({ className, variant = 'default', ...props }, ref) => (
    <span ref={ref} data-variant={variant} className={cn('aui-ig-addon', className)} {...props} />
  ),
);
InputGroupAddon.displayName = 'InputGroupAddon';

export type InputGroupInputProps = React.InputHTMLAttributes<HTMLInputElement>;

/** The input of an InputGroup: no well of its own. */
export const InputGroupInput = React.forwardRef<HTMLInputElement, InputGroupInputProps>(
  ({ className, type = 'text', ...props }, ref) => {
    const field = useFieldControlProps(props);
    return (
      <>
        <input
          ref={ref}
          type={type}
          spellCheck={false}
          className={cn('aui-field-input aui-ig-input', className)}
          {...props}
          {...field}
        />
        <FieldCheck className="mr-[8px]" />
      </>
    );
  },
);
InputGroupInput.displayName = 'InputGroupInput';

export type InputGroupButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;

/** A gold button fused to the end of an InputGroup. */
export const InputGroupButton = React.forwardRef<HTMLButtonElement, InputGroupButtonProps>(
  ({ className, type = 'button', ...props }, ref) => (
    <button ref={ref} type={type} className={cn('aui-ig-btn', className)} {...props} />
  ),
);
InputGroupButton.displayName = 'InputGroupButton';

export interface CountdownButtonProps extends Omit<ButtonProps, 'onClick' | 'children'> {
  /** Seconds to wait before it can be pressed again. Defaults to 60. */
  seconds?: number;
  /**
   * Sends the code. Return (or resolve to) `false` to skip the countdown, e.g. when the
   * phone number is invalid.
   */
  onSend?: () => void | boolean | Promise<void | boolean>;
  /** Label before the first press. Default "Send code". */
  label?: React.ReactNode;
  /** Label while counting down. Default `Resend in ${s}s`. */
  countdownLabel?: (secondsLeft: number) => React.ReactNode;
  /** Label once the wait is over. Default "Resend". */
  resendLabel?: React.ReactNode;
}

/**
 * The "send code" button: after a press it counts down (60s by default) and then
 * re-enables as "Resend". Inside an InputGroup it is the fused gold button; elsewhere a
 * soft Button. A one-second timer runs only while counting.
 */
export const CountdownButton = React.forwardRef<HTMLButtonElement, CountdownButtonProps>(
  (
    {
      seconds = 60,
      onSend,
      label = 'Send code',
      countdownLabel = (s) => `Resend in ${s}s`,
      resendLabel = 'Resend',
      disabled,
      className,
      variant = 'soft',
      ...props
    },
    ref,
  ) => {
    const inGroup = React.useContext(InputGroupContext);
    const [left, setLeft] = React.useState(0);
    const [sent, setSent] = React.useState(false);
    const [busy, setBusy] = React.useState(false);

    React.useEffect(() => {
      if (left <= 0) return;
      const t = setTimeout(() => setLeft((n) => n - 1), 1000);
      return () => clearTimeout(t);
    }, [left]);

    const press = async () => {
      setBusy(true);
      try {
        const ok = await onSend?.();
        if (ok === false) return;
        setSent(true);
        setLeft(seconds);
      } finally {
        setBusy(false);
      }
    };

    const text = left > 0 ? countdownLabel(left) : sent ? resendLabel : label;
    const off = disabled || busy || left > 0;

    if (inGroup) {
      return (
        <button
          ref={ref}
          type="button"
          disabled={off}
          className={cn('aui-ig-btn', className)}
          onClick={press}
          {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
        >
          {text}
        </button>
      );
    }
    return (
      <Button
        ref={ref}
        variant={variant}
        disabled={off}
        className={cn('min-w-[96px] nums', className)}
        onClick={press}
        {...props}
      >
        {text}
      </Button>
    );
  },
);
CountdownButton.displayName = 'CountdownButton';
