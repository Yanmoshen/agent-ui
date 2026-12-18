import * as React from 'react';
import { cn } from '../../lib/cn';
import { Tooltip } from '../tooltip/tooltip';
import {
  Avatar,
  resolveAvatarSize,
  type AvatarProps,
  type AvatarRing,
  type AvatarShape,
  type AvatarSize,
} from './avatar';

export interface AvatarGroupItem extends Omit<AvatarProps, 'size' | 'shape' | 'id'> {
  id?: React.Key;
}

export interface AvatarSliceResult<T> {
  visible: T[];
  hidden: T[];
  overflowCount: number;
}

/**
 * Pure overflow slicer for `AvatarGroup`.
 * Returns the visible slice, the hidden items, and the `+N` counter (accounting for optional `total`).
 */
export function sliceAvatarItems<T>(
  items: readonly T[],
  max?: number,
  total?: number,
): AvatarSliceResult<T> {
  const effectiveTotal = Math.max(items.length, total ?? items.length);
  if (max == null || max < 0) {
    return {
      visible: [...items],
      hidden: [],
      overflowCount: Math.max(0, effectiveTotal - items.length),
    };
  }
  const limit = Math.floor(max);
  const visible = items.slice(0, limit);
  const hidden = items.slice(limit);
  const overflowCount = Math.max(0, effectiveTotal - visible.length);
  return { visible, hidden, overflowCount };
}

export interface AvatarGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Data-driven list of avatars. Alternative to passing `<Avatar>` children. */
  items?: readonly AvatarGroupItem[];
  /** Maximum avatars shown before collapsing the rest into a `+N` gold-foil badge. Defaults to 4. */
  max?: number;
  /** Optional total member count override when only a subset is passed in `items`/`children`. */
  total?: number;
  /** Uniform size applied to members and the overflow badge. Defaults to `md`. */
  size?: AvatarSize;
  /** Uniform shape applied to members and the overflow badge. Defaults to `circle`. */
  shape?: AvatarShape;
  /** Corner radius in px for `rounded` shape. Defaults to 8. */
  radius?: number;
  /** Negative inline overlap in px between adjacent avatars. Defaults to ~25% of size. */
  overlap?: number;
  /** Optional ring applied to all member avatars in `items`. */
  ring?: AvatarRing;
  /** Subtle upward hover lift per avatar without shifting neighbours. Defaults to true. */
  hoverLift?: boolean;
  /** Lift distance in px on hover/focus. Defaults to 4. */
  liftDistance?: number;
  /** Show a hover/focus tooltip listing hidden names on the `+N` badge. Defaults to true. */
  showOverflowTooltip?: boolean;
  /** Accessible label generator for the `+N` counter. */
  overflowLabel?: (count: number) => string;
  /** Custom renderer for the overflow counter. */
  renderOverflow?: (count: number, hiddenNames: string[]) => React.ReactNode;
}

/**
 * Overlapping avatar stack with a gold-foil `+N` overflow counter, hover/focus tooltip of hidden
 * members, and smooth hover lift without layout shift.
 */
export const AvatarGroup = React.forwardRef<HTMLDivElement, AvatarGroupProps>(
  (
    {
      items,
      max = 4,
      total,
      size = 'md',
      shape = 'circle',
      radius = 8,
      overlap,
      ring,
      hoverLift = true,
      liftDistance = 4,
      showOverflowTooltip = true,
      overflowLabel = (n) => `还有 ${n} 位成员`,
      renderOverflow,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const px = resolveAvatarSize(size);
    const resolvedOverlap = overlap ?? Math.round(px * 0.25);

    let visibleNodes: React.ReactNode[];
    let hiddenNames: string[];
    let overflowCount: number;

    if (items) {
      const sliced = sliceAvatarItems(items, max, total);
      visibleNodes = sliced.visible.map((item, i) => {
        const { id, ring: itemRing, ...rest } = item;
        return (
          <span key={id ?? item.name ?? i} className="aui-avgroup-item">
            <Avatar size={size} shape={shape} radius={radius} ring={itemRing ?? ring} {...rest} />
          </span>
        );
      });
      hiddenNames = sliced.hidden
        .map((it) => it.name ?? it.alt ?? it.initials ?? '')
        .filter(Boolean);
      overflowCount = sliced.overflowCount;
    } else {
      const childArray = React.Children.toArray(children).filter(React.isValidElement);
      const sliced = sliceAvatarItems(childArray, max, total);
      visibleNodes = sliced.visible.map((child, i) => {
        const el = child as React.ReactElement<AvatarProps>;
        return (
          <span key={el.key ?? i} className="aui-avgroup-item">
            {React.cloneElement(el, {
              size: el.props.size ?? size,
              shape: el.props.shape ?? shape,
              radius: el.props.radius ?? radius,
              ring: el.props.ring ?? ring,
            })}
          </span>
        );
      });
      hiddenNames = sliced.hidden
        .map((child) => {
          const p = (child as React.ReactElement<AvatarProps>).props;
          return p.name ?? p.alt ?? p.initials ?? '';
        })
        .filter(Boolean);
      overflowCount = sliced.overflowCount;
    }

    const overflowBadge =
      overflowCount > 0 ? (
        renderOverflow ? (
          <span className="aui-avgroup-item">{renderOverflow(overflowCount, hiddenNames)}</span>
        ) : showOverflowTooltip && hiddenNames.length > 0 ? (
          <span className="aui-avgroup-item">
            <Tooltip
              delayDuration={180}
              content={
                <div className="aui-avgroup-tip-list">
                  {hiddenNames.map((n, idx) => (
                    <span key={idx}>{n}</span>
                  ))}
                  {overflowCount > hiddenNames.length ? <span>等共 {overflowCount} 位</span> : null}
                </div>
              }
            >
              <button
                type="button"
                className="aui-avgroup-more focus-ring"
                aria-label={overflowLabel(overflowCount)}
              >
                +{overflowCount}
              </button>
            </Tooltip>
          </span>
        ) : (
          <span className="aui-avgroup-item">
            <span className="aui-avgroup-more" aria-label={overflowLabel(overflowCount)}>
              +{overflowCount}
            </span>
          </span>
        )
      ) : null;

    const rootStyle = {
      '--aui-av-size': `${px}px`,
      '--aui-avg-overlap': `${resolvedOverlap}px`,
      '--aui-avg-lift': `${liftDistance}px`,
      '--aui-avg-radius': shape === 'circle' ? '9999px' : `${radius}px`,
      ...style,
    } as React.CSSProperties;

    return (
      <div
        ref={ref}
        role="group"
        data-slot="avatar-group"
        data-lift={hoverLift ? '' : undefined}
        className={cn('aui-dd aui-avgroup', className)}
        style={rootStyle}
        {...props}
      >
        {visibleNodes}
        {overflowBadge}
      </div>
    );
  },
);
AvatarGroup.displayName = 'AvatarGroup';
