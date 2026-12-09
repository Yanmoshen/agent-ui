import { Slot, Slottable } from '@radix-ui/react-slot';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { ArrowRightIcon, ArrowUpRightIcon } from '../icon/icon';

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /**
   * `default` gold ink, `muted` grey, `external` adds ↗ that nudges up-right and opens in a
   * new tab, `arrow` adds → that nudges right.
   */
  variant?: 'default' | 'muted' | 'external' | 'arrow';
  /** Render the single child (e.g. a router Link) with the link styles. */
  asChild?: boolean;
  /** Screen-reader note for external links. Defaults to "(opens in a new tab)". */
  externalLabel?: string;
}

/** An inline link: on hover a gold underline draws from left to right. */
export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(
  (
    {
      className,
      variant = 'default',
      asChild = false,
      externalLabel = '(opens in a new tab)',
      children,
      target,
      rel,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : 'a';
    const external = variant === 'external';
    const newTab = (target ?? (external ? '_blank' : undefined)) === '_blank';
    return (
      <Comp
        ref={ref}
        data-variant={variant}
        target={target ?? (external ? '_blank' : undefined)}
        rel={rel ?? (newTab ? 'noopener noreferrer' : undefined)}
        className={cn('aui-link focus-ring', className)}
        {...props}
      >
        <Slottable>{children}</Slottable>
        {external ? <ArrowUpRightIcon className="aui-link-icon" /> : null}
        {variant === 'arrow' ? <ArrowRightIcon className="aui-link-icon" /> : null}
        {newTab && externalLabel ? <span className="sr-only"> {externalLabel}</span> : null}
      </Comp>
    );
  },
);
Link.displayName = 'Link';
