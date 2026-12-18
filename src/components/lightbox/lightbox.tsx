import * as React from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import { resolveCarouselIndex, stepCarouselIndex } from '../carousel/carousel-math';
import { clampPanOffset, clampZoom, normalizeRotation, stepZoom } from './lightbox-math';

export interface LightboxItem {
  src: string;
  alt?: string;
  title?: React.ReactNode;
  caption?: React.ReactNode;
  thumbnail?: string;
}

export interface LightboxProps {
  /** Controlled open state. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Gallery items to display. */
  items: readonly LightboxItem[];
  /** Controlled active index (0-based). */
  index?: number;
  /** Initial active index when uncontrolled. Defaults to 0. */
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Minimum zoom scale. Defaults to 0.5. */
  minZoom?: number;
  /** Maximum zoom scale. Defaults to 4. */
  maxZoom?: number;
  /** Zoom increment per click/key/wheel step. Defaults to 0.35. */
  zoomStep?: number;
  /** Wrap around at ends of gallery. Defaults to true. */
  loop?: boolean;
  /** Show thumbnail strip when multiple items exist. Defaults to true. */
  showThumbnails?: boolean;
  /** Show `1 / N` counter badge. Defaults to true. */
  showCounter?: boolean;
  /** Close overlay when clicking the backdrop outside the image. Defaults to true. */
  closeOnBackdrop?: boolean;
  /** Accessible dialog label. */
  label?: string;
  className?: string;
}

function LightboxIcon({ path }: { path: string }) {
  return (
    <svg className="aui-lb-icon" viewBox="0 0 20 20" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

const ICONS = {
  close: 'M5.5 5.5L14.5 14.5M14.5 5.5L5.5 14.5',
  prev: 'M12.5 4.5L7 10L12.5 15.5',
  next: 'M7.5 4.5L13 10L7.5 15.5',
  zoomIn: 'M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM13 13l3.5 3.5M9 6.5v5M6.5 9h5',
  zoomOut: 'M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM13 13l3.5 3.5M6.5 9h5',
  reset: 'M4.5 10a5.5 5.5 0 1 0 1.4-3.7L4.5 7.5M4.5 4v3.5H8',
  rotate: 'M15.5 10a5.5 5.5 0 1 1-1.6-3.9L15.5 7.5M15.5 4v3.5H12',
};

/**
 * Fullscreen gallery overlay with portal mounting, focus trap & restoration,
 * transform-only zoom/pan/rotation (`user-select: none`), keyboard shortcuts
 * (`Escape`, `ArrowLeft`/`ArrowRight`, `+`/`-`/`0`/`R`), thumbnail strip, and
 * dead-center borderless controls.
 */
export function Lightbox({
  open,
  onOpenChange,
  items,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  minZoom = 0.5,
  maxZoom = 4,
  zoomStep = 0.35,
  loop = true,
  showThumbnails = true,
  showCounter = true,
  closeOnBackdrop = true,
  label = '图片灯箱预览',
  className,
}: LightboxProps) {
  const count = items.length;
  const [rawIndex, setRawIndex] = useControllableState<number>({
    value: indexProp,
    defaultValue: defaultIndex,
    onChange: onIndexChange,
  });
  const activeIndex = resolveCarouselIndex(rawIndex, count, loop);
  const current = items[activeIndex];

  const [zoom, setZoom] = React.useState(1);
  const [rotation, setRotation] = React.useState(0);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const [panning, setPanning] = React.useState(false);

  const dialogRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const panStartRef = React.useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, pointerId: -1, startX: 0, startY: 0, originX: 0, originY: 0 });

  const resetTransform = React.useCallback(() => {
    setZoom(1);
    setRotation(0);
    setPan({ x: 0, y: 0 });
    setPanning(false);
  }, []);

  // Reset transform cleanly during render whenever lightbox opens or switches slide
  const viewKey = open ? activeIndex : -1;
  const [prevViewKey, setPrevViewKey] = React.useState(viewKey);
  if (viewKey !== prevViewKey) {
    setPrevViewKey(viewKey);
    if (open) {
      setZoom(1);
      setRotation(0);
      setPan({ x: 0, y: 0 });
      setPanning(false);
    }
  }

  // Body scroll lock + focus management (move focus in on open, restore on close)
  React.useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const raf = requestAnimationFrame(() => {
      dialogRef.current?.focus();
    });

    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      previousFocus?.focus?.();
    };
  }, [open]);

  const navigate = React.useCallback(
    (delta: number) => {
      const res = stepCarouselIndex(activeIndex, delta, count, loop);
      if (res.changed) setRawIndex(res.index);
    },
    [activeIndex, count, loop, setRawIndex],
  );

  const applyZoom = React.useCallback(
    (nextZoom: number) => {
      const clamped = clampZoom(nextZoom, minZoom, maxZoom);
      setZoom(clamped);
      if (clamped <= 1) setPan({ x: 0, y: 0 });
    },
    [minZoom, maxZoom],
  );

  // Global keyboard shortcuts while open
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onOpenChange(false);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigate(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigate(1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => {
          const nz = stepZoom(z, 1, zoomStep, minZoom, maxZoom);
          if (nz <= 1) setPan({ x: 0, y: 0 });
          return nz;
        });
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setZoom((z) => {
          const nz = stepZoom(z, -1, zoomStep, minZoom, maxZoom);
          if (nz <= 1) setPan({ x: 0, y: 0 });
          return nz;
        });
      } else if (e.key === '0') {
        e.preventDefault();
        resetTransform();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setRotation((r) => normalizeRotation(r + 90));
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange, navigate, zoomStep, minZoom, maxZoom, resetTransform]);

  if (!open || !current || typeof document === 'undefined') return null;

  const canPrev = count > 1 && (loop || activeIndex > 0);
  const canNext = count > 1 && (loop || activeIndex < count - 1);

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
    const dir: 1 | -1 = e.deltaY < 0 ? 1 : -1;
    applyZoom(stepZoom(zoom, dir, zoomStep, minZoom, maxZoom));
  };

  const handlePointerDown: React.PointerEventHandler<HTMLImageElement> = (e) => {
    if (zoom <= 1 || e.button !== 0) return;
    e.preventDefault();
    panStartRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    setPanning(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove: React.PointerEventHandler<HTMLImageElement> = (e) => {
    const ps = panStartRef.current;
    if (!ps.active || ps.pointerId !== e.pointerId) return;
    const dx = e.clientX - ps.startX;
    const dy = e.clientY - ps.startY;
    const rect = stageRef.current?.getBoundingClientRect();
    const clamped = clampPanOffset(
      ps.originX + dx,
      ps.originY + dy,
      zoom,
      rect?.width ?? 900,
      rect?.height ?? 600,
    );
    setPan(clamped);
  };

  const handlePointerUp: React.PointerEventHandler<HTMLImageElement> = (e) => {
    const ps = panStartRef.current;
    if (!ps.active || ps.pointerId !== e.pointerId) return;
    ps.active = false;
    setPanning(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const handleDoubleClick = () => {
    if (zoom > 1) {
      resetTransform();
    } else {
      applyZoom(Math.min(maxZoom, 2));
    }
  };

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      data-slot="lightbox"
      data-zoomed={zoom > 1 ? '' : undefined}
      data-panning={panning ? '' : undefined}
      className={cn('aui-dd aui-lb', className)}
    >
      {/* Top toolbar */}
      <div className="aui-lb-topbar">
        <div className="aui-lb-meta">
          {showCounter && count > 0 ? (
            <span className="aui-lb-counter nums">
              {activeIndex + 1} / {count}
            </span>
          ) : null}
          {current.title != null ? <span className="aui-lb-title">{current.title}</span> : null}
        </div>
        <div className="aui-lb-actions">
          <span className="aui-lb-zoom-readout nums" aria-live="polite">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            className="aui-lb-btn"
            aria-label="缩小"
            disabled={zoom <= minZoom}
            onClick={() => applyZoom(stepZoom(zoom, -1, zoomStep, minZoom, maxZoom))}
          >
            <LightboxIcon path={ICONS.zoomOut} />
          </button>
          <button
            type="button"
            className="aui-lb-btn"
            aria-label="放大"
            disabled={zoom >= maxZoom}
            onClick={() => applyZoom(stepZoom(zoom, 1, zoomStep, minZoom, maxZoom))}
          >
            <LightboxIcon path={ICONS.zoomIn} />
          </button>
          <button
            type="button"
            className="aui-lb-btn"
            aria-label="旋转 90 度"
            onClick={() => setRotation((r) => normalizeRotation(r + 90))}
          >
            <LightboxIcon path={ICONS.rotate} />
          </button>
          <button
            type="button"
            className="aui-lb-btn"
            aria-label="重置视图"
            disabled={zoom === 1 && rotation === 0 && pan.x === 0 && pan.y === 0}
            onClick={resetTransform}
          >
            <LightboxIcon path={ICONS.reset} />
          </button>
          <button
            type="button"
            className="aui-lb-btn is-close"
            aria-label="关闭灯箱"
            onClick={() => onOpenChange(false)}
          >
            <LightboxIcon path={ICONS.close} />
          </button>
        </div>
      </div>

      {/* Main image stage */}
      <div
        ref={stageRef}
        className="aui-lb-stage"
        onWheel={handleWheel}
        onClick={(e) => {
          if (closeOnBackdrop && e.target === e.currentTarget) {
            onOpenChange(false);
          }
        }}
      >
        {count > 1 ? (
          <button
            type="button"
            className="aui-lb-nav is-prev"
            aria-label="上一张"
            disabled={!canPrev}
            onClick={() => navigate(-1)}
          >
            <LightboxIcon path={ICONS.prev} />
          </button>
        ) : null}

        <img
          src={current.src}
          alt={current.alt ?? ''}
          draggable={false}
          className={cn('aui-lb-img', panning && 'is-panning')}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom}) rotate(${rotation}deg)`,
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={handleDoubleClick}
        />

        {count > 1 ? (
          <button
            type="button"
            className="aui-lb-nav is-next"
            aria-label="下一张"
            disabled={!canNext}
            onClick={() => navigate(1)}
          >
            <LightboxIcon path={ICONS.next} />
          </button>
        ) : null}
      </div>

      {/* Bottom caption + thumbnails */}
      {current.caption != null || (showThumbnails && count > 1) ? (
        <div className="aui-lb-footer">
          {current.caption != null ? <div className="aui-lb-caption">{current.caption}</div> : null}
          {showThumbnails && count > 1 ? (
            <div className="aui-lb-thumbs" role="tablist" aria-label="图片缩略图">
              {items.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={`${item.src}-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={item.alt || `查看第 ${idx + 1} 张`}
                    data-active={isActive ? '' : undefined}
                    className="aui-lb-thumb"
                    onClick={() => setRawIndex(idx)}
                  >
                    <img src={item.thumbnail ?? item.src} alt="" draggable={false} />
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
