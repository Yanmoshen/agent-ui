import * as React from 'react';
import { useMotionGate } from '../../effects/use-motion-gate';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import {
  getCarouselNavAvailability,
  resolveCarouselIndex,
  resolveSwipeDelta,
  stepCarouselIndex,
} from './carousel-math';

export type CarouselEffect = 'slide' | 'fade';

export interface CarouselProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Slide elements (alternative to `children`). */
  items?: readonly React.ReactNode[];
  /** Slide children. */
  children?: React.ReactNode;
  /** Controlled active slide index (0-based). */
  index?: number;
  /** Initial active slide index. Defaults to 0. */
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Transition mode: `slide` (translate3d) or `fade` (opacity). Defaults to `slide`. */
  effect?: CarouselEffect;
  /** Automatically advance slides. Automatically pauses on hover/focus, off screen, hidden tab & reduced motion. Defaults to false. */
  autoplay?: boolean;
  /** Autoplay interval in ms. Defaults to 4500. */
  interval?: number;
  /** Pause autoplay while pointer hovers the carousel. Defaults to true. */
  pauseOnHover?: boolean;
  /** Pause autoplay while any child inside the carousel has focus. Defaults to true. */
  pauseOnFocus?: boolean;
  /** Wrap around from last slide back to first (and vice versa). Defaults to true. */
  loop?: boolean;
  /** Allow pointer / touch horizontal swipe dragging. Defaults to true. */
  draggable?: boolean;
  /** Fraction of width required to commit a swipe (0.05–0.45). Defaults to 0.18. */
  swipeThreshold?: number;
  /** Show prev/next navigation buttons. Defaults to true. */
  showArrows?: boolean;
  /** Show gold-foil indicator pills. Defaults to true. */
  showIndicators?: boolean;
  /** Optional aspect ratio (e.g. `16 / 9` or `'16 / 9'`). */
  aspectRatio?: number | string;
  /** Fixed viewport height (px or CSS length). */
  height?: number | string;
  /** Outer corner radius in px. Defaults to 8. */
  radius?: number;
  /** Slide / fade transition duration in ms. Defaults to 420. */
  transitionDuration?: number;
  /** Accessible name for the carousel region. */
  label?: string;
}

const toCssLength = (v: number | string | undefined): string | undefined =>
  typeof v === 'number' ? `${v}px` : v;

function ArrowIcon({ direction }: { direction: 'prev' | 'next' }) {
  return (
    <svg className="aui-car-arrow-icon" viewBox="0 0 20 20" aria-hidden="true">
      {direction === 'prev' ? (
        <path d="M12.5 4.5L7 10L12.5 15.5" />
      ) : (
        <path d="M7.5 4.5L13 10L7.5 15.5" />
      )}
    </svg>
  );
}

/**
 * Tactile gold-foil carousel with compositor-only `translate3d` / `opacity` transitions,
 * pointer swipe without text selection, centered borderless controls, gold indicator pills,
 * keyboard navigation, and zero-waste autoplay that pauses on hover, focus, off screen, and
 * under reduced motion.
 */
export const Carousel = React.forwardRef<HTMLDivElement, CarouselProps>(
  (
    {
      items,
      children,
      index: indexProp,
      defaultIndex = 0,
      onIndexChange,
      effect = 'slide',
      autoplay = false,
      interval = 4500,
      pauseOnHover = true,
      pauseOnFocus = true,
      loop = true,
      draggable = true,
      swipeThreshold = 0.18,
      showArrows = true,
      showIndicators = true,
      aspectRatio,
      height,
      radius = 8,
      transitionDuration = 420,
      label = '轮播画廊',
      className,
      style,
      onMouseEnter,
      onMouseLeave,
      onFocus,
      onBlur,
      onKeyDown,
      ...props
    },
    ref,
  ) => {
    const rootRef = React.useRef<HTMLDivElement>(null);
    const stageRef = React.useRef<HTMLDivElement>(null);
    const composedRef = useComposedRefs(ref, rootRef);

    const slides = React.useMemo<React.ReactNode[]>(() => {
      if (items != null) return [...items];
      return React.Children.toArray(children);
    }, [items, children]);

    const count = slides.length;

    const [rawIndex, setRawIndex] = useControllableState<number>({
      value: indexProp,
      defaultValue: defaultIndex,
      onChange: onIndexChange,
    });

    const activeIndex = resolveCarouselIndex(rawIndex, count, loop);

    const [hovered, setHovered] = React.useState(false);
    const [focused, setFocused] = React.useState(false);
    const [dragPx, setDragPx] = React.useState(0);
    const [dragging, setDragging] = React.useState(false);

    const dragStateRef = React.useRef<{
      active: boolean;
      pointerId: number;
      startX: number;
      startY: number;
      locked: boolean;
    }>({ active: false, pointerId: -1, startX: 0, startY: 0, locked: false });

    // MotionGate handles IntersectionObserver (off screen), visibilitychange (hidden tab), and prefers-reduced-motion
    const gate = useMotionGate(rootRef, autoplay && count > 1);
    const isAutoPlaying =
      gate.running && !dragging && !(pauseOnHover && hovered) && !(pauseOnFocus && focused);

    const goTo = React.useCallback(
      (target: number) => {
        if (count <= 0) return;
        const resolved = resolveCarouselIndex(target, count, loop);
        if (resolved !== activeIndex) setRawIndex(resolved);
      },
      [count, loop, activeIndex, setRawIndex],
    );

    const step = React.useCallback(
      (delta: number) => {
        const res = stepCarouselIndex(activeIndex, delta, count, loop);
        if (res.changed) setRawIndex(res.index);
      },
      [activeIndex, count, loop, setRawIndex],
    );

    const activeIndexRef = React.useRef(activeIndex);
    React.useLayoutEffect(() => {
      activeIndexRef.current = activeIndex;
    });

    // Autoplay interval — zero rAF, stops immediately when hovered, focused, off screen, or reduced motion
    React.useEffect(() => {
      if (!isAutoPlaying) return;
      const delay = Math.max(800, interval);
      const id = window.setInterval(() => {
        const res = stepCarouselIndex(activeIndexRef.current, 1, count, loop);
        if (res.changed) {
          activeIndexRef.current = res.index;
          setRawIndex(res.index);
        }
      }, delay);
      return () => window.clearInterval(id);
    }, [isAutoPlaying, interval, count, loop, setRawIndex]);

    const handlePointerDown: React.PointerEventHandler<HTMLDivElement> = (e) => {
      if (!draggable || count <= 1 || e.button !== 0) return;
      // Do not hijack clicks on interactive buttons/links inside slides or nav controls
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('button, a, input, select, textarea, [data-car-control]')) return;

      dragStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        locked: false,
      };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
      const ds = dragStateRef.current;
      if (!ds.active || ds.pointerId !== e.pointerId) return;
      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;
      if (!ds.locked) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          // Vertical scroll gesture; cancel horizontal swipe
          ds.active = false;
          return;
        }
        ds.locked = true;
        setDragging(true);
      }
      // Subtle edge resistance when not looping
      const atEdge =
        !loop && ((activeIndex === 0 && dx > 0) || (activeIndex === count - 1 && dx < 0));
      setDragPx(atEdge ? dx * 0.32 : dx);
    };

    const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
      const ds = dragStateRef.current;
      if (!ds.active || ds.pointerId !== e.pointerId) return;
      const wasLocked = ds.locked;
      const dx = e.clientX - ds.startX;
      ds.active = false;
      ds.locked = false;
      e.currentTarget.releasePointerCapture?.(e.pointerId);
      setDragging(false);
      setDragPx(0);
      if (wasLocked) {
        const width = stageRef.current?.clientWidth ?? 320;
        const delta = resolveSwipeDelta(dx, width, swipeThreshold);
        if (delta !== 0) step(delta);
      }
    };

    const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (e) => {
      onKeyDown?.(e);
      if (e.defaultPrevented || count <= 1) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goTo(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goTo(count - 1);
      }
    };

    const { canPrev, canNext } = getCarouselNavAvailability(activeIndex, count, loop);

    const rootStyle = {
      ...style,
      '--aui-car-radius': `${radius}px`,
      '--aui-car-dur': `${gate.reduced ? 0 : transitionDuration}ms`,
    } as React.CSSProperties;

    const stageStyle: React.CSSProperties = {
      aspectRatio: aspectRatio != null ? String(aspectRatio) : undefined,
      height: toCssLength(height),
    };

    const trackStyle: React.CSSProperties | undefined =
      effect === 'slide'
        ? {
            transform: `translate3d(calc(${-activeIndex * 100}% + ${dragPx}px), 0, 0)`,
          }
        : undefined;

    return (
      <div
        ref={composedRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        data-slot="carousel"
        data-effect={effect}
        data-dragging={dragging ? '' : undefined}
        data-autoplay={isAutoPlaying ? 'running' : autoplay ? 'paused' : 'off'}
        className={cn('aui-dd aui-car', className)}
        style={rootStyle}
        onMouseEnter={(e) => {
          setHovered(true);
          onMouseEnter?.(e);
        }}
        onMouseLeave={(e) => {
          setHovered(false);
          onMouseLeave?.(e);
        }}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setFocused(false);
          }
          onBlur?.(e);
        }}
        onKeyDown={handleKeyDown}
        {...props}
      >
        <div
          ref={stageRef}
          className="aui-car-stage"
          style={stageStyle}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
        >
          <div className={cn('aui-car-track', dragging && 'is-dragging')} style={trackStyle}>
            {slides.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <div
                  key={idx}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`第 ${idx + 1} 张，共 ${count} 张`}
                  aria-hidden={!isActive || undefined}
                  data-active={isActive ? '' : undefined}
                  className="aui-car-slide"
                >
                  {slide}
                </div>
              );
            })}
          </div>

          {showArrows && count > 1 ? (
            <>
              <button
                type="button"
                data-car-control="prev"
                className="aui-car-arrow is-prev"
                aria-label="上一张"
                disabled={!canPrev}
                onClick={() => step(-1)}
              >
                <ArrowIcon direction="prev" />
              </button>
              <button
                type="button"
                data-car-control="next"
                className="aui-car-arrow is-next"
                aria-label="下一张"
                disabled={!canNext}
                onClick={() => step(1)}
              >
                <ArrowIcon direction="next" />
              </button>
            </>
          ) : null}

          {showIndicators && count > 1 ? (
            <div
              className="aui-car-dots"
              role="tablist"
              aria-label="切换轮播页"
              data-car-control="dots"
            >
              {slides.map((_, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`跳转到第 ${idx + 1} 张`}
                    data-active={isActive ? '' : undefined}
                    className="aui-car-dot"
                    onClick={() => goTo(idx)}
                  />
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    );
  },
);
Carousel.displayName = 'Carousel';
