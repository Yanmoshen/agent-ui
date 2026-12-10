import * as React from 'react';
import { cn } from '../../lib/cn';

/**
 * What a FormField tells the control inside it. Every form control in the library reads
 * this through `useFieldControlProps`, so a FormField can wire `id`, `aria-describedby`
 * and `aria-invalid` without knowing which control it holds, even when the focusable
 * element is nested (an InputGroup, a NumberInput, an OTP group).
 */
export interface FormFieldContextValue {
  /** id for the focusable control; the label's `htmlFor` points at it. */
  id: string;
  /** id of the visible label, for group controls (radio, toggle, OTP) that use aria-labelledby. */
  labelId: string;
  /** id of the message currently shown under the control (help text or error). */
  messageId: string | undefined;
  invalid: boolean;
  valid: boolean;
  required: boolean;
}

export const FormFieldContext = React.createContext<FormFieldContextValue | null>(null);

/** The surrounding FormField, if any. */
export function useFormField() {
  return React.useContext(FormFieldContext);
}

interface FieldAriaProps {
  id?: string | undefined;
  'aria-describedby'?: string | undefined;
  'aria-invalid'?: React.AriaAttributes['aria-invalid'];
  'aria-labelledby'?: string | undefined;
  'aria-label'?: string | undefined;
  'aria-required'?: React.AriaAttributes['aria-required'];
}

/**
 * Props for the control's focusable element, merged with the surrounding FormField.
 * Explicit props win; describedby ids are joined. `group` controls get aria-labelledby
 * (a <label htmlFor> cannot name a group) instead of an id.
 */
export function useFieldControlProps(
  props: FieldAriaProps,
  { group = false }: { group?: boolean } = {},
): FieldAriaProps {
  const field = React.useContext(FormFieldContext);
  if (!field) return pick(props);
  const describedBy =
    [props['aria-describedby'], field.messageId].filter(Boolean).join(' ') || undefined;
  const out: FieldAriaProps = {
    'aria-describedby': describedBy,
    'aria-invalid': props['aria-invalid'] ?? (field.invalid ? true : undefined),
    'aria-required': props['aria-required'] ?? (field.required ? true : undefined),
  };
  if (group) {
    out.id = props.id;
    out['aria-labelledby'] =
      props['aria-labelledby'] ?? (props['aria-label'] ? undefined : field.labelId);
    out['aria-label'] = props['aria-label'];
  } else {
    out.id = props.id ?? field.id;
    out['aria-labelledby'] = props['aria-labelledby'];
    out['aria-label'] = props['aria-label'];
  }
  return out;
}

function pick(props: FieldAriaProps): FieldAriaProps {
  return {
    id: props.id,
    'aria-describedby': props['aria-describedby'],
    'aria-invalid': props['aria-invalid'],
    'aria-labelledby': props['aria-labelledby'],
    'aria-label': props['aria-label'],
    'aria-required': props['aria-required'],
  };
}

/**
 * The green check drawn at the end of a field when its FormField is `valid`. Field-shaped
 * controls render it in their end slot; outside a FormField it renders nothing.
 */
export function FieldCheck({ className }: { className?: string }) {
  const field = React.useContext(FormFieldContext);
  if (!field) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-on={field.valid ? '' : undefined}
      className={cn('aui-field-check', className)}
    >
      <path d="M5 12.5l4.5 4.5L19 7" pathLength={1} />
    </svg>
  );
}
