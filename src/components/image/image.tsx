import * as React from 'react';
import { useMotionGate } from '../../effects/use-motion-gate';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { Lightbox, type LightboxItem } from '../lightbox/lightbox';

export type ImageObjectFit = 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
export type ImageCaptionPosition = 'below' | 'overlay';

export interface ImagePreviewConfig {
  /** High-resolution image URL for preview. Defaults to `src`. */
  src?: string;
  title?: React.ReactNode;
  caption?: React.ReactNode;
  /** Optional multi-image gallery passed to `Lightbox`. */
  gallery?: readonly LightboxItem[];
  /** Starting index inside `gallery`. Defaults to 0. */
  index?: number;
}

export interface ImageProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  'children' | 'onLoad' | 'onError'
> {
  src?: string;
  alt: string;
  width?: number | string;
  height?: number | string;
  /** Frame aspect ratio (e.g. `16 / 9`, `'4 / 3'`, `1`). */
  aspectRatio?: number | string;
  /** CSS `object-fit`. Defaults to `cover`. */
  objectFit?: ImageObjectFit;
  /** Corner radius in px. Defaults to 8. */
  radius?: number;
  /** Defer image loading until the element approaches the viewport. Defaults to true. */
  lazy?: boolean;
  /** Subtle transform zoom on hover. Defaults to false. */
  hoverZoom?: boolean;
  /** Hover zoom scale factor when `hoverZoom` is true. Defaults to 1.06. */
  zoomScale?: number;
  /** Click to open fullscreen `Lightbox` preview. Defaults to false. */
  preview?: boolean | ImagePreviewConfig;
  /** Custom loading placeholder (overrides default shimmer skeleton). */
  placeholder?: React.ReactNode;
  /** Custom fallback node when `src` fails to load or is missing. */
  fallback?: React.ReactNode;
  /** Optional caption rendered below or overlaid at the bottom of the frame. */
  caption?: React.ReactNode;
  /** Caption placement: `below` (default) or `overlay`. */
  captionPosition?: ImageCaptionPosition;
  /** Fade-in reveal duration in ms. Defaults to 320. */
  fadeDuration?: number;
  /** Show subtle warm card elevation around the image frame. Defaults to true. */
  bordered?: boolean;
  imgClassName?: string;
  onLoad?: React.ReactEventHandler<HTMLImageElement>;
  onError?: React.ReactEventHandler<HTMLImageElement>;
}

const toCssLength = (v: number | string | undefined): string | undefined =>
  typeof v === 'number' ? `${v}px` : v;

function BrokenImageGlyph() {
  return (
    <svg className="aui-img-fallback-icon" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M4.5 17.5L9.5 12.5L13 16L16 13L19.5 17.5" />
      <path d="M3 3L21 21" />
    </svg>
  );
}

function ZoomPreviewGlyph() {
  return (
    <svg className="aui-img-preview-icon" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="9" cy="9" r="5.5" />
      <path d="M13.2 13.2L17 17M9 6.5v5M6.5 9h5" />
    </svg>
  );
}

/**
 * Lazy-loaded tactile image with off-screen-pausing skeleton placeholder, smooth
 * fade-in reveal, graceful fallback, optional hover zoom, caption slot, and integrated
 * `Lightbox` click-to-preview.
 */
export const Image = React.forwardRef<HTMLElement, ImageProps>(
  (
    {
      src,
      alt,
      width,
      height,
      aspectRatio,
      objectFit = 'cover',
      radius = 8,
      lazy = true,
      hoverZoom = false,
      zoomScale = 1.06,
      preview = false,
      placeholder,
      fallback,
      caption,
      captionPosition = 'below',
      fadeDuration = 320,
      bordered = true,
      imgClassName,
      onLoad,
      onError,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const rootRef = React.useRef<HTMLElement>(null);
    const imgRef = React.useRef<HTMLImageElement>(null);
    const composedRef = useComposedRefs(ref, rootRef);

    const [status, setStatus] = React.useState<'loading' | 'loaded' | 'error'>(
      src ? 'loading' : 'error',
    );
    const [loadedSrc, setLoadedSrc] = React.useState<string | undefined>(src);
    const [previewOpen, setPreviewOpen] = React.useState(false);

    // Reset loading status when `src` changes
    if (src !== loadedSrc) {
      setLoadedSrc(src);
      setStatus(src ? 'loading' : 'error');
    }

    // Track on-screen state so lazy loading activates near viewport and skeleton stops off screen
    const needsGate = status === 'loading' || lazy;
    const gate = useMotionGate(rootRef, needsGate, '120px');

    const [seen, setSeen] = React.useState(!lazy);
    if (!seen && (!lazy || gate.inView)) {
      setSeen(true);
    }
    const activated = !lazy || seen;

    // Handle images already cached in browser memory
    React.useEffect(() => {
      const el = imgRef.current;
      if (!activated || !src || !el || !el.complete) return;
      let cancelled = false;
      queueMicrotask(() => {
        if (cancelled) return;
        if (el.naturalWidth > 0) setStatus('loaded');
        else if (status === 'loading') setStatus('error');
      });
      return () => {
        cancelled = true;
      };
    }, [activated, src, status]);

    const previewConfig = React.useMemo<ImagePreviewConfig | null>(
      () => (preview === true ? {} : preview ? preview : null),
      [preview],
    );
    const canPreview = Boolean(previewConfig && status === 'loaded' && src);

    const lightboxItems: LightboxItem[] = React.useMemo(() => {
      if (!previewConfig) return [];
      if (previewConfig.gallery && previewConfig.gallery.length > 0) {
        return [...previewConfig.gallery];
      }
      const targetSrc = previewConfig.src ?? src ?? '';
      return targetSrc
        ? [
            {
              src: targetSrc,
              alt,
              title: previewConfig.title,
              caption: previewConfig.caption ?? caption,
            },
          ]
        : [];
    }, [previewConfig, src, alt, caption]);

    const frameStyle: React.CSSProperties = {
      width: toCssLength(width),
      height: toCssLength(height),
      aspectRatio: aspectRatio != null ? String(aspectRatio) : undefined,
      '--aui-img-radius': `${radius}px`,
      '--aui-img-fade': `${gate.reduced ? 0 : fadeDuration}ms`,
      '--aui-img-zoom': String(zoomScale),
    } as React.CSSProperties;

    const showSkeleton = status === 'loading' && Boolean(src);
    const skeletonPaused = !gate.running;

    return (
      <figure
        ref={composedRef}
        data-slot="image"
        data-status={status}
        data-bordered={bordered ? '' : undefined}
        data-hover-zoom={hoverZoom ? '' : undefined}
        data-previewable={canPreview ? '' : undefined}
        className={cn('aui-dd aui-img-figure', className)}
        style={{ width: toCssLength(width), ...style }}
        {...props}
      >
        <div
          className="aui-img-frame"
          style={frameStyle}
          role={canPreview ? 'button' : undefined}
          tabIndex={canPreview ? 0 : undefined}
          aria-label={canPreview ? `预览大图：${alt}` : undefined}
          onClick={canPreview ? () => setPreviewOpen(true) : undefined}
          onKeyDown={
            canPreview
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPreviewOpen(true);
                  }
                }
              : undefined
          }
        >
          {showSkeleton ? (
            <div
              className="aui-img-skeleton"
              data-paused={skeletonPaused ? '' : undefined}
              aria-hidden="true"
            >
              {placeholder ?? <span className="aui-img-shimmer" />}
            </div>
          ) : null}

          {status === 'error' ? (
            <div className="aui-img-fallback" role="img" aria-label={alt || '图片加载失败'}>
              {fallback ?? (
                <>
                  <span className="aui-img-fallback-badge">
                    <BrokenImageGlyph />
                  </span>
                  <span className="aui-img-fallback-text">{alt || '图片加载失败'}</span>
                </>
              )}
            </div>
          ) : activated && src ? (
            <img
              ref={imgRef}
              src={src}
              alt={alt}
              loading={lazy ? 'lazy' : 'eager'}
              decoding="async"
              draggable={false}
              className={cn('aui-img-el', status === 'loaded' && 'is-loaded', imgClassName)}
              style={{ objectFit }}
              onLoad={(e) => {
                setStatus('loaded');
                onLoad?.(e);
              }}
              onError={(e) => {
                setStatus('error');
                onError?.(e);
              }}
            />
          ) : null}

          {canPreview ? (
            <span className="aui-img-preview-hint" aria-hidden="true">
              <ZoomPreviewGlyph />
            </span>
          ) : null}

          {caption != null && captionPosition === 'overlay' && status === 'loaded' ? (
            <figcaption className="aui-img-caption is-overlay">{caption}</figcaption>
          ) : null}
        </div>

        {caption != null && captionPosition === 'below' ? (
          <figcaption className="aui-img-caption is-below">{caption}</figcaption>
        ) : null}

        {canPreview && lightboxItems.length > 0 ? (
          <Lightbox
            open={previewOpen}
            onOpenChange={setPreviewOpen}
            items={lightboxItems}
            defaultIndex={previewConfig?.index ?? 0}
          />
        ) : null}
      </figure>
    );
  },
);
Image.displayName = 'Image';
