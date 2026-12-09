import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../../lib/cn';

export const tagVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-aui text-[11px] leading-[1.5] font-[550] whitespace-nowrap [&_svg]:size-3',
  {
    variants: {
      variant: {
        gold: 'bg-soft text-soft-fg',
        running: 'bg-soft text-soft-fg',
        success: 'bg-success-bg text-success',
        warning: 'bg-warning-bg text-warning',
        danger: 'bg-danger-bg text-danger',
        info: 'bg-info-bg text-info',
        neutral: 'bg-surface-2 text-fg-muted',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);

export interface TagProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof tagVariants> {
  /** Show a leading status dot. Always on for `running`, where it breathes. */
  dot?: boolean;
}

/** A small status pill. */
export const Tag = React.forwardRef<HTMLSpanElement, TagProps>(
  ({ className, variant, dot, children, ...props }, ref) => {
    const running = variant === 'running';
    const showDot = running || dot;
    return (
      <span
        ref={ref}
        data-slot="tag"
        data-variant={variant ?? 'neutral'}
        className={cn(tagVariants({ variant }), className)}
        {...props}
      >
        {showDot ? (
          <span
            aria-hidden="true"
            data-slot="tag-dot"
            className={cn(
              'size-1.5 shrink-0 rounded-full bg-current',
              running && 'animate-ping-gold bg-gold-deep motion-reduce:animate-none',
            )}
          />
        ) : null}
        {children}
      </span>
    );
  },
);
Tag.displayName = 'Tag';
