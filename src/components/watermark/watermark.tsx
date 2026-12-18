import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import {
  isElementInDarkTheme,
  renderWatermarkTile,
  type WatermarkTileResult,
} from './watermark-canvas';

export interface WatermarkProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'content'> {
  /** Single line, multi-line (`\n`), or array of lines to tile. */
  content?: string | readonly string[];
  /** Optional image URL watermark (takes precedence over `content` once loaded). */
  image?: string;
  /** Single mark box width in px. Defaults to 160. */
  width?: number;
  /** Single mark box height in px. Defaults to 72. */
  height?: number;
  /** Rotation angle in degrees. Defaults to -22. */
  rotate?: number;
  /** Horizontal & vertical spacing `[gapX, gapY]` in px. Defaults to `[96, 84]`. */
  gap?: readonly [number, number];
  /** Initial background offset `[offsetX, offsetY]` in px. Defaults to `[0, 0]`. */
  offset?: readonly [number, number];
  /** Watermark opacity (0–1). Defaults to 0.14. */
  opacity?: number;
  /** Font size in px. Defaults to 14. */
  fontSize?: number;
  /** Font weight. Defaults to 500. */
  fontWeight?: number | string;
  /** Font family. Defaults to system + CJK UI stack. */
  fontFamily?: string;
  /** Custom ink color (when omitted, adapts automatically to light/dark themes). */
  color?: string;
  /** CSS z-index of the overlay layer. Defaults to 20. */
  zIndex?: number;
  /** Guard overlay against DOM deletion or style tampering via `MutationObserver` (zero rAF, zero idle CPU). Defaults to true. */
  antiTamper?: boolean;
  children?: React.ReactNode;
}

const DEFAULT_FONT =
  "Inter, ui-sans-serif, system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
const DEFAULT_LIGHT_COLOR = '#5a4318';
const DEFAULT_DARK_COLOR = '#f3d58a';

/**
 * Tiled single/multi-line text or image watermark rendered once onto an offscreen canvas
 * and applied as a `pointer-events: none` layer. Light & dark theme aware with optional
 * MutationObserver anti-tamper guard (zero rAF, zero idle CPU).
 */
export const Watermark = React.forwardRef<HTMLDivElement, WatermarkProps>(
  (
    {
      content = 'agent-ui 机密文档',
      image,
      width = 160,
      height = 72,
      rotate = -22,
      gap = [96, 84],
      offset = [0, 0],
      opacity = 0.14,
      fontSize = 14,
      fontWeight = 500,
      fontFamily = DEFAULT_FONT,
      color,
      zIndex = 20,
      antiTamper = true,
      children,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const composedRef = useComposedRefs(ref, containerRef);
    const overlayRef = React.useRef<HTMLDivElement | null>(null);
    const [isDark, setIsDark] = React.useState(false);
    const [loadedImg, setLoadedImg] = React.useState<HTMLImageElement | null>(null);

    const gapX = gap[0];
    const gapY = gap[1];
    const offsetX = offset[0];
    const offsetY = offset[1];

    // Load optional image watermark
    React.useEffect(() => {
      if (!image || typeof window === 'undefined') {
        setLoadedImg(null);
        return;
      }
      let cancelled = false;
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!cancelled) setLoadedImg(img);
      };
      img.onerror = () => {
        if (!cancelled) setLoadedImg(null);
      };
      img.src = image;
      return () => {
        cancelled = true;
      };
    }, [image]);

    // Detect light/dark theme context once & observe theme class/attribute changes (zero polling)
    React.useEffect(() => {
      const el = containerRef.current;
      if (!el || typeof MutationObserver === 'undefined') return;
      const checkTheme = () => {
        const dark = isElementInDarkTheme(el);
        setIsDark((prev) => (prev === dark ? prev : dark));
      };
      checkTheme();

      const mo = new MutationObserver(checkTheme);
      const targets = new Set<Element>([document.documentElement]);
      let ancestor = el.parentElement;
      while (ancestor && ancestor !== document.documentElement) {
        if (
          ancestor.classList.contains('dark') ||
          ancestor.classList.contains('light') ||
          ancestor.hasAttribute('data-theme')
        ) {
          targets.add(ancestor);
        }
        ancestor = ancestor.parentElement;
      }
      targets.forEach((t) =>
        mo.observe(t, { attributes: true, attributeFilter: ['class', 'data-theme'] }),
      );
      return () => mo.disconnect();
    }, []);

    const effectiveColor = color ?? (isDark ? DEFAULT_DARK_COLOR : DEFAULT_LIGHT_COLOR);

    const contentKey = Array.isArray(content) ? content.join('\u0000') : content;

    const tile: WatermarkTileResult | null = React.useMemo(
      () =>
        renderWatermarkTile({
          content,
          image: loadedImg,
          width,
          height,
          rotate,
          gap: [gapX, gapY],
          opacity,
          fontSize,
          fontWeight,
          fontFamily,
          color: effectiveColor,
        }),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [
        contentKey,
        loadedImg,
        width,
        height,
        rotate,
        gapX,
        gapY,
        opacity,
        fontSize,
        fontWeight,
        fontFamily,
        effectiveColor,
      ],
    );

    // Imperatively manage overlay node + MutationObserver anti-tamper guard
    React.useEffect(() => {
      const host = containerRef.current;
      if (!host) return;

      const buildOverlayCss = (t: WatermarkTileResult | null): string => {
        if (!t) return 'display:none;';
        return [
          'position:absolute',
          'inset:0',
          'width:100%',
          'height:100%',
          `z-index:${zIndex}`,
          'pointer-events:none',
          'user-select:none',
          'background-repeat:repeat',
          `background-position:${offsetX}px ${offsetY}px`,
          `background-size:${t.backgroundWidth}px ${t.backgroundHeight}px`,
          `background-image:url("${t.dataUrl}")`,
          'opacity:1',
          'visibility:visible',
          'display:block',
        ].join(';');
      };

      const expectedCss = buildOverlayCss(tile);

      const createOverlay = (): HTMLDivElement => {
        const div = document.createElement('div');
        div.setAttribute('aria-hidden', 'true');
        div.setAttribute('data-slot', 'watermark-layer');
        div.className = 'aui-wm-layer';
        div.setAttribute('style', expectedCss);
        return div;
      };

      // Clean any previous managed overlay
      if (overlayRef.current && overlayRef.current.parentNode === host) {
        host.removeChild(overlayRef.current);
      }

      const layer = createOverlay();
      overlayRef.current = layer;
      host.appendChild(layer);

      if (!antiTamper || typeof MutationObserver === 'undefined') {
        return () => {
          if (overlayRef.current && overlayRef.current.parentNode === host) {
            host.removeChild(overlayRef.current);
          }
          overlayRef.current = null;
        };
      }

      let restoring = false;
      const observer = new MutationObserver((records) => {
        if (restoring) return;
        const currentLayer = overlayRef.current;
        if (!currentLayer) return;

        let needsReinsert = false;
        let needsRestyle = false;

        for (let i = 0; i < records.length; i++) {
          const rec = records[i]!;
          if (rec.type === 'childList') {
            for (let j = 0; j < rec.removedNodes.length; j++) {
              if (rec.removedNodes[j] === currentLayer) {
                needsReinsert = true;
                break;
              }
            }
          } else if (rec.type === 'attributes' && rec.target === currentLayer) {
            if (currentLayer.getAttribute('style') !== expectedCss) {
              needsRestyle = true;
            }
          }
        }

        if (needsReinsert || needsRestyle) {
          restoring = true;
          observer.disconnect();
          try {
            if (needsReinsert || currentLayer.parentNode !== host) {
              const fresh = createOverlay();
              overlayRef.current = fresh;
              host.appendChild(fresh);
            } else if (needsRestyle) {
              currentLayer.setAttribute('style', expectedCss);
            }
            if (overlayRef.current) {
              observer.observe(host, { childList: true });
              observer.observe(overlayRef.current, {
                attributes: true,
                attributeFilter: ['style', 'class', 'hidden'],
              });
            }
          } finally {
            restoring = false;
          }
        }
      });

      observer.observe(host, { childList: true });
      observer.observe(layer, {
        attributes: true,
        attributeFilter: ['style', 'class', 'hidden'],
      });

      return () => {
        observer.disconnect();
        if (overlayRef.current && overlayRef.current.parentNode === host) {
          host.removeChild(overlayRef.current);
        }
        overlayRef.current = null;
      };
    }, [tile, zIndex, offsetX, offsetY, antiTamper]);

    return (
      <div
        ref={composedRef}
        data-slot="watermark"
        data-anti-tamper={antiTamper ? '' : undefined}
        className={cn('aui-dd aui-wm', className)}
        style={style}
        {...props}
      >
        {children}
      </div>
    );
  },
);
Watermark.displayName = 'Watermark';
