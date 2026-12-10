import * as React from 'react';
import * as HoverCardPrimitive from '@radix-ui/react-hover-card';
import { cn } from '../../lib/cn';

export type HoverCardProps = HoverCardPrimitive.HoverCardProps;

/**
 * A card that previews what a link points to (a person, a project). Opens after the pointer
 * rests for 450ms or when the link gets keyboard focus; the pointer can move into the card,
 * and it closes 260ms after leaving both.
 */
export function HoverCard({ openDelay = 450, closeDelay = 260, ...props }: HoverCardProps) {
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

export type HoverCardContentProps = HoverCardPrimitive.HoverCardContentProps;

export const HoverCardContent = React.forwardRef<HTMLDivElement, HoverCardContentProps>(
  ({ className, sideOffset = 8, collisionPadding = 8, ...props }, ref) => (
    <HoverCardPrimitive.Portal>
      <HoverCardPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn('aui-hc', className)}
        {...props}
      />
    </HoverCardPrimitive.Portal>
  ),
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
