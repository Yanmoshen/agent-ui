import * as React from 'react';
import { cn } from '../../lib/cn';
import { FormFieldContext, type FormFieldContextValue } from './form-field-context';

export interface FormFieldProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  label?: React.ReactNode;
  /** Adds the gold required mark and aria-required on the control. */
  required?: boolean;
  /** Shows a muted "optional" note after the label; `true` uses `optionalLabel`. */
  optional?: boolean;
  /** Text of the optional note. Default "Optional". */
  optionalLabel?: React.ReactNode;
  /** Helper text on the message line. */
  hint?: React.ReactNode;
  /** Error on the message line; it replaces the hint and marks the control invalid. */
  error?: React.ReactNode;
  /** Draws a check at the end of the field. */
  valid?: boolean;
  /** Something at the right end of the label row, e.g. a FormFieldCounter. */
  counter?: React.ReactNode;
  /** id for the control. Generated when omitted. */
  controlId?: string;
  children: React.ReactNode;
}

const ErrorIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.5M12 16.5v.01" />
  </svg>
);

/**
 * Label, optional required mark, the control, and one message line below it shared by the
 * hint and the error. The line's height is always reserved, so an error appearing never
 * moves anything; it swaps in with a small slide. The control gets `id`,
 * `aria-describedby` and `aria-invalid` automatically: library controls read them from
 * context (even when the focusable element is nested), and a plain element child is
 * given them directly.
 */
export const FormField = React.forwardRef<HTMLDivElement, FormFieldProps>(
  (
    {
      label,
      required = false,
      optional = false,
      optionalLabel = 'Optional',
      hint,
      error,
      valid = false,
      counter,
      controlId,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const base = React.useId();
    const id = controlId ?? `${base}-control`;
    const labelId = `${base}-label`;
    const helpId = `${base}-help`;
    const errId = `${base}-error`;
    const invalid = error != null && error !== false && error !== '';

    // keep the last error text while it fades out
    const [shownError, setShownError] = React.useState(error);
    if (invalid && error !== shownError) setShownError(error);

    const messageId = invalid ? errId : hint != null ? helpId : undefined;
    const ctx: FormFieldContextValue = {
      id,
      labelId,
      messageId,
      invalid,
      valid: valid && !invalid,
      required,
    };

    let control = children;
    if (React.isValidElement(children) && typeof children.type === 'string') {
      const p = children.props as Record<string, unknown>;
      control = React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
        id: p.id ?? id,
        'aria-describedby':
          [p['aria-describedby'], messageId].filter(Boolean).join(' ') || undefined,
        'aria-invalid': p['aria-invalid'] ?? (invalid || undefined),
        'aria-required': p['aria-required'] ?? (required || undefined),
      });
    }

    return (
      <FormFieldContext.Provider value={ctx}>
        <div
          ref={ref}
          data-slot="form-field"
          data-invalid={invalid ? '' : undefined}
          data-valid={ctx.valid ? '' : undefined}
          className={cn('aui-ff', className)}
          {...props}
        >
          {label != null || counter != null ? (
            <div className="aui-ff-top">
              {label != null ? (
                <label id={labelId} htmlFor={id} className="aui-ff-label">
                  {label}
                </label>
              ) : null}
              {required ? (
                <span className="aui-ff-req" aria-hidden="true">
                  *
                </span>
              ) : null}
              {optional && !required ? <span className="aui-ff-opt">{optionalLabel}</span> : null}
              {counter}
            </div>
          ) : null}
          {control}
          <div className="aui-ff-msg">
            <span id={helpId} className="aui-ff-help" aria-hidden={invalid || undefined}>
              {hint}
            </span>
            <span
              id={errId}
              className="aui-ff-err"
              aria-live="polite"
              aria-hidden={!invalid || undefined}
            >
              {invalid || shownError ? <ErrorIcon /> : null}
              <span>{invalid ? error : shownError}</span>
            </span>
          </div>
        </div>
      </FormFieldContext.Provider>
    );
  },
);
FormField.displayName = 'FormField';

export interface FormFieldCounterProps extends React.HTMLAttributes<HTMLSpanElement> {
  value: number;
  max: number;
  /** Turns orange from this share of max. Defaults to 0.8. */
  warnAt?: number;
}

/** "12/16" at the end of the label row; orange when close to the limit, red past it. */
export const FormFieldCounter = ({
  value,
  max,
  warnAt = 0.8,
  className,
  ...props
}: FormFieldCounterProps) => (
  <span
    className={cn('aui-ff-counter', className)}
    data-tone={value > max ? 'over' : value >= Math.ceil(max * warnAt) ? 'near' : undefined}
    {...props}
  >
    {value}/{max}
  </span>
);
