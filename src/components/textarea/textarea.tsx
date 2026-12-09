import * as React from 'react';
import { cn } from '../../lib/cn';
import { fieldBase } from '../input/field-styles';

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, rows = 3, ...props }, ref) => (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(
        fieldBase,
        'block min-h-[72px] resize-none px-3 py-[9px] leading-[1.55]',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';
