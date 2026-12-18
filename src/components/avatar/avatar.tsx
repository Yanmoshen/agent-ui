import * as React from 'react';
import { cn } from '../../lib/cn';
import { Skeleton } from '../skeleton/skeleton';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
export type AvatarShape = 'circle' | 'rounded';
export type AvatarTone = 'kraft' | 'gold' | 'ink' | 'wine' | 'sage';
export type AvatarRing = boolean | 'gold' | 'subtle';
export type AvatarBadgePosition = 'top-right' | 'bottom-right' | 'top-left' | 'bottom-left';
export type AvatarLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error';

export const AVATAR_SIZES: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 52,
  xl: 68,
};

export function resolveAvatarSize(size: AvatarSize = 'md'): number {
  return typeof size === 'number' ? Math.max(16, size) : AVATAR_SIZES[size];
}

const CJK_RE = /[\u4e00-\u9fff\u3400-\u4dbf]/;

/**
 * Extracts crisp fallback initials from a Chinese or Latin name.
 * - Chinese names (≥2 CJK chars): takes the last 2 characters (`林清和` → `清和`, `陈默` → `陈默`).
 * - Latin names: first letter of the first & last word (`Alex Chen` → `AC`), or first 2 letters.
 */
export function getInitials(name: string, maxChars = 2): string {
  const clean = name.trim();
  if (!clean) return '';
  if (CJK_RE.test(clean)) {
    const chars = Array.from(clean.replace(/\s+/g, ''));
    return chars.length <= maxChars ? chars.join('') : chars.slice(-maxChars).join('');
  }
  const parts = clean.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    const first = parts[0]![0] ?? '';
    const last = parts[parts.length - 1]![0] ?? '';
    return `${first}${last}`.slice(0, maxChars).toUpperCase();
  }
  return clean.slice(0, maxChars).toUpperCase();
}

export interface AvatarProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Image URL. Falls back gracefully to `fallback`, `initials`, `name`, or a user icon. */
  src?: string;
  srcSet?: string;
  /** Accessible alt text for the image. Falls back to `name`. */
  alt?: string;
  /** Person or entity name used to derive initials and default accessible label. */
  name?: string;
  /** Explicit fallback initials (overrides initials derived from `name`). */
  initials?: string;
  /** Custom fallback node (e.g. an icon) shown when no image is loaded. */
  fallback?: React.ReactNode;
  /** Size token (`xs` 24, `sm` 32, `md` 40, `lg` 52, `xl` 68) or numeric px. Defaults to `md`. */
  size?: AvatarSize;
  /** `circle` (default) or `rounded`. */
  shape?: AvatarShape;
  /** Corner radius in px for `rounded` shape. Defaults to 8. */
  radius?: number;
  /** Optional outer ring (`true` / `'gold'` for gold foil, `'subtle'` for hairline). Defaults to false. */
  ring?: AvatarRing;
  /** Ring stroke thickness in px. Defaults to 2. */
  ringWidth?: number;
  /** Cutout gap between ring and avatar in px. Defaults to 2. */
  ringGap?: number;
  /** Corner badge slot (e.g. a gold emblem icon or count badge). */
  badge?: React.ReactNode;
  /** Corner position for `badge`. Defaults to `bottom-right`. */
  badgePosition?: AvatarBadgePosition;
  /** Corner badge outward offset in px. Defaults to -2. */
  badgeOffset?: number;
  /** Fallback surface tone. Defaults to `kraft`. */
  tone?: AvatarTone;
  /** Render a warm shimmer skeleton while loading data. Defaults to false. */
  loading?: boolean;
  /** Notifies when image loading transitions between `idle`, `loading`, `loaded`, `error`. */
  onLoadingStatusChange?: (status: AvatarLoadingStatus) => void;
  /** Extra props forwarded to the inner `<img>`. */
  imgProps?: Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'alt'>;
}

const DefaultUserGlyph = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="8.5" r="3.75" />
    <path d="M5.25 19.25a7 7 0 0 1 13.5 0" />
  </svg>
);

/**
 * Tactile user or entity avatar with gold-foil ring option, graceful fallback to initials or
 * centered icon, corner badge slot, and loading/error handling.
 */
export const Avatar = React.forwardRef<HTMLSpanElement, AvatarProps>(
  (
    {
      src,
      srcSet,
      alt,
      name,
      initials: initialsProp,
      fallback,
      size = 'md',
      shape = 'circle',
      radius = 8,
      ring = false,
      ringWidth = 2,
      ringGap = 2,
      badge,
      badgePosition = 'bottom-right',
      badgeOffset = -2,
      tone = 'kraft',
      loading = false,
      onLoadingStatusChange,
      imgProps,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const px = resolveAvatarSize(size);
    const [imgState, setImgState] = React.useState<{
      src: string | undefined;
      status: AvatarLoadingStatus;
    }>(() => ({
      src,
      status: src ? 'loading' : 'idle',
    }));

    const status: AvatarLoadingStatus =
      imgState.src === src ? imgState.status : src ? 'loading' : 'idle';

    const statusCbRef = React.useRef(onLoadingStatusChange);
    React.useLayoutEffect(() => {
      statusCbRef.current = onLoadingStatusChange;
    });

    const imgRef = React.useRef<HTMLImageElement>(null);
    React.useEffect(() => {
      statusCbRef.current?.(status);
    }, [status]);

    React.useEffect(() => {
      if (!src) return;
      const el = imgRef.current;
      if (el && el.complete && el.naturalWidth > 0) {
        queueMicrotask(() => {
          setImgState({ src, status: 'loaded' });
        });
      }
    }, [src]);

    const handleLoad: React.ReactEventHandler<HTMLImageElement> = (e) => {
      setImgState({ src, status: 'loaded' });
      statusCbRef.current?.('loaded');
      imgProps?.onLoad?.(e);
    };

    const handleError: React.ReactEventHandler<HTMLImageElement> = (e) => {
      setImgState({ src, status: 'error' });
      statusCbRef.current?.('error');
      imgProps?.onError?.(e);
    };

    const resolvedRing = ring === true ? 'gold' : ring || undefined;
    const resolvedInitials = initialsProp ?? (name ? getInitials(name) : '');
    const accessibleLabel = alt ?? name;
    const showImg = Boolean(src) && !loading && status !== 'error';
    const showFallback = !loading && (!src || status === 'error' || status === 'loading');

    const rootStyle = {
      '--aui-av-size': `${px}px`,
      '--aui-av-radius': shape === 'circle' ? '9999px' : `${radius}px`,
      '--aui-av-ring': `${ringWidth}px`,
      '--aui-av-gap': `${ringGap}px`,
      '--aui-av-badge-off': `${badgeOffset}px`,
      ...style,
    } as React.CSSProperties;

    return (
      <span
        ref={ref}
        data-slot="avatar"
        data-shape={shape}
        data-tone={tone}
        data-ring={resolvedRing}
        data-status={loading ? 'loading' : status}
        role={!showImg && accessibleLabel ? 'img' : undefined}
        aria-label={!showImg && accessibleLabel ? accessibleLabel : undefined}
        className={cn('aui-dd aui-avatar', className)}
        style={rootStyle}
        {...props}
      >
        <span className="aui-avatar-frame">
          {loading ? (
            <Skeleton
              width="100%"
              height="100%"
              radius={shape === 'circle' ? '9999px' : `${radius}px`}
            />
          ) : (
            <>
              {showFallback ? (
                <span className="aui-avatar-fallback" aria-hidden="true">
                  {fallback ?? (resolvedInitials || <DefaultUserGlyph />)}
                </span>
              ) : null}
              {showImg ? (
                <img
                  {...imgProps}
                  ref={imgRef}
                  src={src}
                  srcSet={srcSet}
                  alt={accessibleLabel ?? ''}
                  onLoad={handleLoad}
                  onError={handleError}
                  className={cn('aui-avatar-img', imgProps?.className)}
                  style={{
                    position: status === 'loaded' ? undefined : 'absolute',
                    inset: status === 'loaded' ? undefined : 0,
                    opacity: status === 'loaded' ? 1 : 0,
                    ...imgProps?.style,
                  }}
                />
              ) : null}
            </>
          )}
        </span>
        {badge != null ? (
          <span className="aui-avatar-badge" data-pos={badgePosition}>
            {badge}
          </span>
        ) : null}
      </span>
    );
  },
);
Avatar.displayName = 'Avatar';
