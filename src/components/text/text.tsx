import { cva } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../../lib/cn';

export const textVariants = cva('m-0 font-aui', {
  variants: {
    size: {
      body: 'text-[14px] leading-[1.75]',
      small: 'text-[12px] leading-[1.6]',
    },
    tone: {
      default: 'text-fg',
      muted: 'text-fg-muted',
      faint: 'text-fg-faint',
    },
  },
  defaultVariants: { size: 'body' },
});

export interface TextProps extends React.HTMLAttributes<HTMLElement> {
  /** body (14px / 1.75) or small (12px). Defaults to body. */
  size?: 'body' | 'small';
  /** Defaults to `default` for body and `muted` for small. */
  tone?: 'default' | 'muted' | 'faint';
  /** Element to render. Defaults to p. */
  as?: 'p' | 'span' | 'div' | 'label' | 'small';
  /** Tabular figures, so changing numbers keep their width. */
  numeric?: boolean;
}

/** Body copy. */
export const Text = React.forwardRef<HTMLElement, TextProps>(
  ({ className, size = 'body', tone, as: Comp = 'p', numeric = false, ...props }, ref) => (
    <Comp
      ref={ref as React.Ref<never>}
      className={cn(
        textVariants({ size, tone: tone ?? (size === 'small' ? 'muted' : 'default') }),
        numeric && 'nums',
        className,
      )}
      {...props}
    />
  ),
);
Text.displayName = 'Text';

/** Bold text (<strong>). */
export const Strong = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, ...props }, ref) => (
    <strong ref={ref} className={cn('font-[650]', className)} {...props} />
  ),
);
Strong.displayName = 'Strong';

/** Emphasis in gold ink, upright (<em>). */
export const Em = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, ...props }, ref) => (
    <em ref={ref} className={cn('font-[550] text-ink not-italic', className)} {...props} />
  ),
);
Em.displayName = 'Em';

/** Struck-through, faded text (<s>). */
export const Strike = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, ...props }, ref) => (
    <s ref={ref} className={cn('text-fg-faint', className)} {...props} />
  ),
);
Strike.displayName = 'Strike';

/** Inline code (<code>). */
export const InlineCode = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, ...props }, ref) => (
    <code
      ref={ref}
      className={cn(
        'rounded-[5px] bg-surface-2 px-[6px] py-[2px] font-aui-mono text-[0.857em] shadow-[0_0_0_1px_var(--color-hair)]',
        className,
      )}
      {...props}
    />
  ),
);
InlineCode.displayName = 'InlineCode';

/** A number in tabular figures, so it never changes width as it updates. */
export const Numeric = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, ...props }, ref) => <span ref={ref} className={cn('nums', className)} {...props} />,
);
Numeric.displayName = 'Numeric';
