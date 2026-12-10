import * as React from 'react';
import { cn } from '../../lib/cn';

type Len = number | string;
const px = (v: Len | undefined) => (typeof v === 'number' ? `${v}px` : v);

export interface SkeletonProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Width (px number or any CSS length). Blocks default to 100%. */
  width?: Len;
  /** Height (px number or any CSS length). */
  height?: Len;
  /** Corner radius. */
  radius?: Len;
  /** Shimmer delay in ms, so neighbouring bones sweep one after another. */
  delay?: number;
}

function boneStyle({ width, height, radius, delay }: SkeletonProps, style?: React.CSSProperties) {
  return {
    width: px(width),
    height: px(height),
    borderRadius: px(radius),
    ...(delay ? { '--aui-skel-delay': `${delay}ms` } : null),
    ...style,
  } as React.CSSProperties;
}

/**
 * A placeholder block with a warm shimmer sweeping across. Decorative (`aria-hidden`); put
 * `aria-busy` on the region that is loading, or use `Skeleton.Swap`.
 */
const SkeletonBlock = React.forwardRef<HTMLSpanElement, SkeletonProps>(
  ({ width = '100%', height, radius, delay, className, style, ...props }, ref) => (
    <span
      ref={ref}
      aria-hidden="true"
      data-shape="block"
      className={cn('aui-skel', className)}
      style={boneStyle({ width, height, radius, delay }, style)}
      {...props}
    />
  ),
);
SkeletonBlock.displayName = 'Skeleton';

export interface SkeletonTextProps extends Omit<SkeletonProps, 'height' | 'radius'> {
  /** Number of lines. Defaults to 1. The last of several lines is shorter. */
  lines?: number;
  /** Width of the last line when `lines` > 1. Defaults to 78%. */
  lastLineWidth?: Len;
}

/** One or more 11px text lines. Each line's shimmer starts a little after the one above. */
const SkeletonText = React.forwardRef<HTMLSpanElement, SkeletonTextProps>(
  (
    { lines = 1, width = '100%', lastLineWidth = '78%', delay = 0, className, style, ...props },
    ref,
  ) => {
    if (lines <= 1) {
      return (
        <span
          ref={ref}
          aria-hidden="true"
          data-shape="text"
          className={cn('aui-skel', className)}
          style={boneStyle({ width, delay }, style)}
          {...props}
        />
      );
    }
    return (
      <span
        ref={ref}
        aria-hidden="true"
        className={cn('aui-skel-lines', className)}
        style={style}
        {...props}
      >
        {Array.from({ length: lines }, (_, i) => (
          <span
            key={i}
            data-shape="text"
            className="aui-skel"
            style={boneStyle({
              width: i === lines - 1 ? lastLineWidth : width,
              delay: delay + i * 40,
            })}
          />
        ))}
      </span>
    );
  },
);
SkeletonText.displayName = 'Skeleton.Text';

export interface SkeletonCircleProps extends Omit<SkeletonProps, 'width' | 'height' | 'radius'> {
  /** Diameter. Defaults to 40. */
  size?: Len;
}

/** A round placeholder, e.g. for an avatar. */
const SkeletonCircle = React.forwardRef<HTMLSpanElement, SkeletonCircleProps>(
  ({ size = 40, delay, className, style, ...props }, ref) => (
    <span
      ref={ref}
      aria-hidden="true"
      data-shape="circle"
      className={cn('aui-skel', className)}
      style={boneStyle({ width: size, height: size, delay }, style)}
      {...props}
    />
  ),
);
SkeletonCircle.displayName = 'Skeleton.Circle';

export interface SkeletonSwapProps extends React.HTMLAttributes<HTMLDivElement> {
  /** False: the skeleton shows. True: the content fades in over it. */
  loaded: boolean;
  /** The placeholder, built to the content's shape. */
  skeleton: React.ReactNode;
  /** The real content. It is laid out (hidden) while loading, so the box never changes size. */
  children: React.ReactNode;
}

/**
 * Stacks the skeleton and the content in one grid cell and cross-fades between them, so the
 * box keeps its size through the swap: no jump. The hidden layer is `inert`, and a
 * skeleton that has been swapped out stops shimmering.
 */
const SkeletonSwap = React.forwardRef<HTMLDivElement, SkeletonSwapProps>(
  ({ loaded, skeleton, children, className, ...props }, ref) => (
    <div
      ref={ref}
      aria-busy={!loaded}
      data-loaded={loaded ? '' : undefined}
      className={cn('aui-skel-swap', className)}
      {...props}
    >
      <div data-skeleton="" data-visible={loaded ? undefined : ''} aria-hidden="true" inert>
        {skeleton}
      </div>
      <div data-content="" data-visible={loaded ? '' : undefined} inert={!loaded || undefined}>
        {children}
      </div>
    </div>
  ),
);
SkeletonSwap.displayName = 'Skeleton.Swap';

type SkeletonComponent = typeof SkeletonBlock & {
  Text: typeof SkeletonText;
  Circle: typeof SkeletonCircle;
  Swap: typeof SkeletonSwap;
};

/** Placeholder primitives: `Skeleton` (block), `Skeleton.Text`, `Skeleton.Circle`, `Skeleton.Swap`. */
export const Skeleton = Object.assign(SkeletonBlock, {
  Text: SkeletonText,
  Circle: SkeletonCircle,
  Swap: SkeletonSwap,
}) as SkeletonComponent;

export { SkeletonText, SkeletonCircle, SkeletonSwap };
