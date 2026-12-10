import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { FieldCheck, useFieldControlProps, useFormField } from '../form-field/form-field-context';
import { Kbd } from '../kbd/kbd';
import { fieldBase } from './field-styles';

export const inputVariants = cva(fieldBase, {
  variants: {
    size: {
      sm: 'h-7 px-2.5 text-xs',
      md: 'h-[34px] px-3',
      lg: 'h-10 px-3.5 text-sm',
    },
  },
  defaultVariants: { size: 'md' },
});

export interface InputProps
  extends
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  /** Icon shown inside the field, before the text (e.g. a search glass). */
  startIcon?: React.ReactNode;
  /** Icon or element shown inside the field, after the text. */
  endIcon?: React.ReactNode;
  /** Keyboard shortcut hint shown at the end, e.g. "⌘K". */
  shortcut?: React.ReactNode;
  /** Class name for the wrapper that holds icons and shortcut. */
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      containerClassName,
      size,
      startIcon,
      endIcon,
      shortcut,
      type = 'text',
      spellCheck = false,
      ...props
    },
    ref,
  ) => {
    const field = useFieldControlProps(props);
    // inside a FormField with no end adornment, leave room for its valid check
    const fieldCheck = useFormField() != null && endIcon == null && shortcut == null;
    const hasStart = startIcon != null;
    const hasEnd = endIcon != null || shortcut != null || fieldCheck;

    const input = (
      <input
        ref={ref}
        type={type}
        spellCheck={spellCheck}
        className={cn(
          inputVariants({ size }),
          hasStart && 'pl-8',
          hasEnd && (shortcut != null ? 'pr-11' : 'pr-8'),
          className,
        )}
        {...props}
        {...field}
      />
    );

    if (!hasStart && !hasEnd) return input;

    return (
      <div
        data-slot="input-container"
        className={cn('relative flex items-center', containerClassName)}
      >
        {hasStart ? (
          <span
            aria-hidden="true"
            data-slot="input-start"
            className="pointer-events-none absolute left-2.5 flex text-fg-faint [&_svg]:size-4"
          >
            {startIcon}
          </span>
        ) : null}
        {input}
        {fieldCheck ? <FieldCheck className="aui-input-check" /> : null}
        {hasEnd && !fieldCheck ? (
          <span
            data-slot="input-end"
            className="pointer-events-none absolute right-2 flex items-center gap-1 text-fg-faint [&_svg]:size-4"
          >
            {endIcon}
            {shortcut != null ? (
              <Kbd variant="subtle" aria-hidden="true">
                {shortcut}
              </Kbd>
            ) : null}
          </span>
        ) : null}
      </div>
    );
  },
);
Input.displayName = 'Input';
