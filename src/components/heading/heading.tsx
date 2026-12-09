import { cva } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../../lib/cn';

export const headingVariants = cva('m-0 font-aui leading-[1.25] tracking-[-0.015em] text-fg', {
  variants: {
    level: {
      1: 'text-[30px] font-[750] tracking-[-0.025em]',
      2: 'text-[23px] font-bold',
      3: 'text-[18px] font-[650]',
      4: 'text-[15px] font-[650]',
    },
  },
  defaultVariants: { level: 2 },
});

type Level = 1 | 2 | 3 | 4;

export interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /** Visual size, 1–4 (30 / 23 / 18 / 15 px). Also the element (h1–h4) unless `as` is set. */
  level?: Level;
  /** Render a different heading element while keeping the level's look. */
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  /**
   * Flowing gold-foil text (deeper gold in light, bright foil in dark). This is the one
   * animation in the basics that runs while idle; it stops under reduced motion.
   */
  foil?: boolean;
}

/** A heading in four sizes with tight tracking. */
export const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ className, level = 2, as, foil = false, children, ...props }, ref) => {
    const Comp = as ?? (`h${level}` as const);
    return (
      <Comp ref={ref} className={cn(headingVariants({ level }), className)} {...props}>
        {foil ? <span className="aui-foil-flow">{children}</span> : children}
      </Comp>
    );
  },
);
Heading.displayName = 'Heading';

export type EyebrowProps = React.HTMLAttributes<HTMLParagraphElement>;

/** A small upper-case gold kicker that sits above a heading. */
export const Eyebrow = React.forwardRef<HTMLParagraphElement, EyebrowProps>(
  ({ className, ...props }, ref) => (
    <p
      ref={ref}
      className={cn(
        'm-0 mb-[8px] font-aui text-[11px] leading-none font-[650] tracking-[0.14em] text-ink uppercase',
        className,
      )}
      {...props}
    />
  ),
);
Eyebrow.displayName = 'Eyebrow';
