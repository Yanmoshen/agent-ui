import * as React from 'react';
import * as HoverCardPrimitive from '@radix-ui/react-hover-card';
import { cn } from '../../lib/cn';

export type HoverCardProps = HoverCardPrimitive.HoverCardProps;

/**
 * Rich preview card triggered on hover or keyboard focus with configurable `openDelay`
 * and `closeDelay`. Stays open while the pointer moves into the card and clamps inside
 * the viewport automatically.
 */
export function HoverCard({ openDelay = 320, closeDelay = 240, ...props }: HoverCardProps) {
  return <HoverCardPrimitive.Root openDelay={openDelay} closeDelay={closeDelay} {...props} />;
}

export interface HoverCardTriggerProps extends HoverCardPrimitive.HoverCardTriggerProps {
  /** Skip the inline gold-highlight link look (for custom triggers). */
  plain?: boolean;
}

export const HoverCardTrigger = React.forwardRef<HTMLAnchorElement, HoverCardTriggerProps>(
  ({ plain, className, ...props }, ref) => (
    <HoverCardPrimitive.Trigger
      ref={ref}
      className={cn(!plain && 'aui-hc-trigger', className)}
      {...props}
    />
  ),
);
HoverCardTrigger.displayName = 'HoverCardTrigger';

export type HoverCardSurface = 'kraft' | 'default';

export interface HoverCardContentProps extends HoverCardPrimitive.HoverCardContentProps {
  /** Card surface style: `kraft` (warm kraft paper + gold accent hairline) or `default`. Defaults to `kraft`. */
  surface?: HoverCardSurface;
  /** Optional custom width (px or CSS length). */
  width?: number | string;
  /** Optional corner radius in px. Defaults to 8 for `kraft` surface, 14 for `default`. */
  radius?: number;
  /** Show subtle gold-foil hairline along the top edge. Defaults to true. */
  goldHairline?: boolean;
}

export const HoverCardContent = React.forwardRef<HTMLDivElement, HoverCardContentProps>(
  (
    {
      className,
      style,
      sideOffset = 8,
      collisionPadding = 12,
      surface = 'kraft',
      width,
      radius,
      goldHairline = true,
      ...props
    },
    ref,
  ) => {
    const resolvedWidth = typeof width === 'number' ? `${width}px` : width;
    const resolvedRadius = radius != null ? `${radius}px` : undefined;
    const mergedStyle: React.CSSProperties = {
      ...(resolvedWidth ? { width: resolvedWidth } : null),
      ...(resolvedRadius ? { borderRadius: resolvedRadius } : null),
      ...style,
    };

    return (
      <HoverCardPrimitive.Portal>
        <HoverCardPrimitive.Content
          ref={ref}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          data-slot="hover-card-content"
          data-surface={surface}
          data-gold-hairline={goldHairline ? '' : undefined}
          className={cn('aui-dd aui-hc', surface === 'kraft' && 'aui-hc-kraft', className)}
          style={mergedStyle}
          {...props}
        />
      </HoverCardPrimitive.Portal>
    );
  },
);
HoverCardContent.displayName = 'HoverCardContent';

/** A foil band across the top of the card; a streak of light sweeps over it on open. */
export const HoverCardCover = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} aria-hidden="true" className={cn('aui-hc-cover', className)} {...props} />
));
HoverCardCover.displayName = 'HoverCardCover';

export interface HoverCardAvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  src?: string;
  alt?: string;
}

/** A round foil avatar that overlaps the cover. Children (an initial) show without `src`. */
export const HoverCardAvatar = React.forwardRef<HTMLSpanElement, HoverCardAvatarProps>(
  ({ src, alt = '', className, children, ...props }, ref) => (
    <span ref={ref} className={cn('aui-hc-avatar', className)} {...props}>
      {src ? <img src={src} alt={alt} /> : children}
    </span>
  ),
);
HoverCardAvatar.displayName = 'HoverCardAvatar';

export const HoverCardBody = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('aui-hc-body', className)} {...props} />
  ),
);
HoverCardBody.displayName = 'HoverCardBody';
