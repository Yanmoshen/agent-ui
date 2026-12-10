import * as React from 'react';
import { cn } from '../../lib/cn';
import { prefersReducedMotion, useComposedRefs } from '../../lib/compose-refs';

export type AspectRatioFit = 'cover' | 'contain' | 'fill' | 'none';

export interface AspectRatioProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Width ÷ height, e.g. `16 / 9`. Defaults to 1. */
  ratio?: number;
  /**
   * How an `img`, `video`, `svg` or `picture` child fills the box: `cover` crops to fill,
   * `contain` shows it whole (the box's background shows at the edges). Defaults to `cover`.
   */
  fit?: AspectRatioFit;
  /**
   * Keep the box at most this tall (px or a CSS length); it gets narrower instead, so the
   * ratio holds. By default the box is as wide as its parent.
   */
  maxHeight?: number | string;
  /** When `ratio` changes, the box springs to its new size. Defaults to true. */
  animate?: boolean;
  /** Length of that spring, in ms. Defaults to 500. */
  duration?: number;
}

const SPRING = 'cubic-bezier(.34,1.56,.64,1)';
const ID = 'aui-ar';

/**
 * A box that keeps a fixed width-to-height ratio at any width, so images and video are
 * never squashed. Children fill it (`position: absolute; inset: 0`).
 */
export const AspectRatio = React.forwardRef<HTMLDivElement, AspectRatioProps>(
  (
    {
      ratio = 1,
      fit = 'cover',
      maxHeight,
      animate = true,
      duration = 500,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const box = React.useRef<HTMLDivElement>(null);
    const composed = useComposedRefs(ref, box);
    const last = React.useRef<{ w: number; h: number } | null>(null);
    const prevRatio = React.useRef(ratio);

    // remember the size on resize, so a ratio change knows where it starts from
    React.useEffect(() => {
      const el = box.current;
      if (!el || typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(() => {
        if (el.getAnimations?.().some((a) => a.id === ID)) return;
        const r = el.getBoundingClientRect();
        last.current = { w: r.width, h: r.height };
      });
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    React.useLayoutEffect(() => {
      const el = box.current;
      if (!el) return;
      const changed = prevRatio.current !== ratio;
      prevRatio.current = ratio;
      const running = el.getAnimations?.().filter((a) => a.id === ID) ?? [];
      let from = last.current;
      if (running.length) {
        const r = el.getBoundingClientRect();
        from = { w: r.width, h: r.height };
        running.forEach((a) => a.cancel());
      }
      const r = el.getBoundingClientRect();
      const to = { w: r.width, h: r.height };
      last.current = to;
      if (
        !changed ||
        !animate ||
        !from ||
        prefersReducedMotion() ||
        typeof el.animate !== 'function' ||
        (Math.abs(from.w - to.w) < 0.5 && Math.abs(from.h - to.h) < 0.5)
      )
        return;
      const a = el.animate(
        [
          { width: `${from.w}px`, height: `${from.h}px` },
          { width: `${to.w}px`, height: `${to.h}px` },
        ],
        { duration, easing: SPRING },
      );
      a.id = ID;
      a.onfinish = () => {
        const f = el.getBoundingClientRect();
        last.current = { w: f.width, h: f.height };
      };
    }, [ratio, animate, duration]);

    const mh =
      maxHeight === undefined
        ? undefined
        : typeof maxHeight === 'number'
          ? `${maxHeight}px`
          : maxHeight;
    return (
      <div
        ref={composed}
        data-fit={fit}
        className={cn('aui-ar', className)}
        style={
          {
            '--aui-ar-ratio': String(ratio),
            ...(mh ? { width: `min(100%, calc(${mh} * ${ratio}))` } : null),
            ...style,
          } as React.CSSProperties
        }
        {...props}
      >
        <div className="aui-ar-in">{children}</div>
      </div>
    );
  },
);
AspectRatio.displayName = 'AspectRatio';
