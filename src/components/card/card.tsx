import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../../lib/cn';

export const cardVariants = cva(
  [
    'box-border min-w-0 rounded-card bg-linear-to-b from-surface to-surface-tint p-[18px] text-fg inset-shadow-highlight',
    'transition-[transform,box-shadow] duration-250 ease-smooth motion-reduce:transition-none',
  ],
  {
    variants: {
      elevation: {
        1: 'shadow-elev-1',
        2: 'shadow-elev-2',
        3: 'shadow-elev-3',
      },
      /** Lift slightly on hover (for clickable cards and stat tiles). */
      interactive: {
        true: 'hover:-translate-y-0.5 hover:shadow-elev-3 motion-reduce:hover:translate-y-0',
        false: '',
      },
    },
    defaultVariants: { elevation: 2, interactive: false },
  },
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, elevation, interactive, ...props }, ref) => (
    <div
      ref={ref}
      data-slot="card"
      className={cn(cardVariants({ elevation, interactive }), className)}
      {...props}
    />
  ),
);
Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      data-slot="card-header"
      className={cn('mb-3.5 flex flex-wrap items-center justify-between gap-2', className)}
      {...props}
    />
  ),
);
CardHeader.displayName = 'CardHeader';

export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /** Heading level. Defaults to h3. */
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
}

export const CardTitle = React.forwardRef<HTMLHeadingElement, CardTitleProps>(
  ({ className, as: Tag = 'h3', ...props }, ref) => (
    <Tag
      ref={ref}
      data-slot="card-title"
      className={cn('m-0 text-sm leading-snug font-semibold tracking-[-0.01em]', className)}
      {...props}
    />
  ),
);
CardTitle.displayName = 'CardTitle';

export const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    data-slot="card-description"
    className={cn('m-0 text-xs text-fg-muted', className)}
    {...props}
  />
));
CardDescription.displayName = 'CardDescription';

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} data-slot="card-content" className={cn('min-w-0', className)} {...props} />
  ),
);
CardContent.displayName = 'CardContent';

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      data-slot="card-footer"
      className={cn('mt-4 flex items-center justify-end gap-2', className)}
      {...props}
    />
  ),
);
CardFooter.displayName = 'CardFooter';
