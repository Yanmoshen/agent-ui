import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../button/button';
import { Spinner } from '../spinner/spinner';
import { encodeQRCode, type QRErrorCorrectionLevel } from './qr-encoder';

export type QRCodeDotStyle = 'square' | 'rounded' | 'dots';
export type QRCodeRenderMode = 'svg' | 'canvas';
export type QRCodeStatus = 'active' | 'expired' | 'loading';

export interface QRCodeProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Text or URL to encode (supports full UTF-8 / Chinese strings). */
  value: string;
  /** Rendered width & height of the QR code canvas/SVG in px. Defaults to 180. */
  size?: number;
  /** ISO/IEC 18004 error correction level (`L | M | Q | H`). Defaults to `M` (or `H` when `logo` is set and `level` is omitted). */
  level?: QRErrorCorrectionLevel;
  /** Quiet zone margin in modules around the QR matrix. Defaults to 4. */
  quietZone?: number;
  /** Module shape style: `square`, `rounded`, or `dots`. Defaults to `square`. */
  dotStyle?: QRCodeDotStyle;
  /** Output backend: `svg` (default) or `canvas`. */
  renderAs?: QRCodeRenderMode;
  /** Render QR foreground with a warm metallic gold-foil gradient. Defaults to false. */
  goldFoil?: boolean;
  /** Custom foreground color (ignored when `goldFoil` is true). */
  fgColor?: string;
  /** Custom background color. Defaults to transparent/theme card background. */
  bgColor?: string;
  /** Optional centered logo element (auto-clears a safe backing behind it). */
  logo?: React.ReactNode;
  /** Logo container size ratio relative to `size` (0.14–0.28) or px (> 1). Defaults to 0.22. */
  logoSize?: number;
  /** Status overlay: `active` (default), `expired`, or `loading`. */
  status?: QRCodeStatus;
  /** Custom status caption shown on `expired` / `loading` overlay. */
  statusText?: React.ReactNode;
  /** Label for the refresh action button when `status="expired"`. Defaults to `刷新二维码`. */
  refreshLabel?: string;
  /** Invoked when the user clicks refresh in `expired` status. */
  onRefresh?: () => void;
  /** Wrap QR code in a tactile kraft card frame. Defaults to true. */
  bordered?: boolean;
  /** Card frame corner radius in px. Defaults to 8. */
  radius?: number;
  /** Optional caption shown below the QR code. */
  caption?: React.ReactNode;
  /** Accessible label for the QR code image. */
  label?: string;
}

function isFinderModule(row: number, col: number, size: number): boolean {
  const topLeft = row < 7 && col < 7;
  const topRight = row < 7 && col >= size - 7;
  const bottomLeft = row >= size - 7 && col < 7;
  return topLeft || topRight || bottomLeft;
}

/**
 * Pure TypeScript SVG / Canvas QR code renderer with full UTF-8 / Chinese support,
 * L/M/Q/H error correction, square/rounded/dots styles, gold-foil gradient foreground,
 * centered logo slot, and active/expired/loading status overlays. Zero network calls.
 */
export const QRCode = React.forwardRef<HTMLDivElement, QRCodeProps>(
  (
    {
      value,
      size = 180,
      level: levelProp,
      quietZone = 4,
      dotStyle = 'square',
      renderAs = 'svg',
      goldFoil = false,
      fgColor,
      bgColor,
      logo,
      logoSize = 0.22,
      status = 'active',
      statusText,
      refreshLabel = '刷新二维码',
      onRefresh,
      bordered = true,
      radius = 8,
      caption,
      label,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const level: QRErrorCorrectionLevel = levelProp ?? (logo ? 'H' : 'M');
    const safeQuiet = Math.max(0, Math.floor(quietZone));
    const qr = React.useMemo(() => encodeQRCode(value, level), [value, level]);
    const totalModules = qr.size + safeQuiet * 2;
    const gradId = `aui-qr-foil-${React.useId().replace(/[^\w-]/g, '')}`;
    const canvasRef = React.useRef<HTMLCanvasElement>(null);

    const resolvedLogoPx =
      logoSize <= 1
        ? Math.round(size * Math.min(0.28, Math.max(0.14, logoSize)))
        : Math.round(logoSize);

    // Canvas renderer
    React.useEffect(() => {
      if (renderAs !== 'canvas') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      if (bgColor) {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, size, size);
      }

      if (goldFoil) {
        const g = ctx.createLinearGradient(0, 0, size, size);
        g.addColorStop(0, '#c99426');
        g.addColorStop(0.38, '#e8bc55');
        g.addColorStop(0.65, '#9d6b10');
        g.addColorStop(1, '#d9a23a');
        ctx.fillStyle = g;
      } else {
        const computedFg =
          fgColor ??
          (typeof window !== 'undefined' ? getComputedStyle(canvas).color || '#1c1914' : '#1c1914');
        ctx.fillStyle = computedFg;
      }

      const cell = size / totalModules;
      for (let r = 0; r < qr.size; r++) {
        for (let c = 0; c < qr.size; c++) {
          if (!qr.modules[r]![c]) continue;
          const x = (c + safeQuiet) * cell;
          const y = (r + safeQuiet) * cell;
          const finder = isFinderModule(r, c, qr.size);

          if (dotStyle === 'dots' && !finder) {
            ctx.beginPath();
            ctx.arc(x + cell / 2, y + cell / 2, cell * 0.42, 0, Math.PI * 2);
            ctx.fill();
          } else if (dotStyle === 'rounded' && !finder) {
            const rad = cell * 0.34;
            ctx.beginPath();
            ctx.roundRect?.(x + cell * 0.04, y + cell * 0.04, cell * 0.92, cell * 0.92, rad);
            if (!ctx.roundRect) {
              ctx.rect(x, y, cell, cell);
            }
            ctx.fill();
          } else {
            ctx.fillRect(x, y, cell + 0.25, cell + 0.25);
          }
        }
      }
    }, [renderAs, qr, size, safeQuiet, totalModules, dotStyle, goldFoil, fgColor, bgColor]);

    // Build compact SVG path for square mode (single <path> keeps DOM super light!)
    const svgShapes = React.useMemo(() => {
      if (renderAs !== 'svg') return null;

      if (dotStyle === 'square') {
        let d = '';
        for (let r = 0; r < qr.size; r++) {
          let c = 0;
          while (c < qr.size) {
            if (!qr.modules[r]![c]) {
              c++;
              continue;
            }
            const start = c;
            while (c < qr.size && qr.modules[r]![c]) c++;
            const run = c - start;
            d += `M${start + safeQuiet} ${r + safeQuiet}h${run}v1h-${run}z`;
          }
        }
        return { kind: 'path' as const, d };
      }

      // Separate finder patterns as crisp squares and data modules as rounded rects or circles
      let finderPath = '';
      const dots: Array<{ x: number; y: number }> = [];
      for (let r = 0; r < qr.size; r++) {
        for (let c = 0; c < qr.size; c++) {
          if (!qr.modules[r]![c]) continue;
          const x = c + safeQuiet;
          const y = r + safeQuiet;
          if (isFinderModule(r, c, qr.size)) {
            finderPath += `M${x} ${y}h1v1h-1z`;
          } else {
            dots.push({ x, y });
          }
        }
      }
      return { kind: dotStyle, finderPath, dots };
    }, [renderAs, qr, safeQuiet, dotStyle]);

    const fillValue = goldFoil ? `url(#${gradId})` : (fgColor ?? 'currentColor');

    const rootStyle = {
      ...style,
      '--aui-qr-radius': `${radius}px`,
    } as React.CSSProperties;

    return (
      <div
        ref={ref}
        data-slot="qr-code"
        data-bordered={bordered ? '' : undefined}
        data-gold={goldFoil ? '' : undefined}
        data-status={status}
        data-level={level}
        data-version={qr.version}
        className={cn('aui-dd aui-qr', className)}
        style={rootStyle}
        {...props}
      >
        <div className="aui-qr-stage" style={{ width: size, height: size, background: bgColor }}>
          {renderAs === 'canvas' ? (
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={label ?? `二维码：${value}`}
              className="aui-qr-canvas"
              style={{ width: size, height: size }}
            />
          ) : (
            <svg
              role="img"
              aria-label={label ?? `二维码：${value}`}
              width={size}
              height={size}
              viewBox={`0 0 ${totalModules} ${totalModules}`}
              shapeRendering={dotStyle === 'square' ? 'crispEdges' : 'geometricPrecision'}
              className="aui-qr-svg"
            >
              {goldFoil ? (
                <defs>
                  <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style={{ stopColor: 'var(--aui-qr-foil-1)' }} />
                    <stop offset="38%" style={{ stopColor: 'var(--aui-qr-foil-2)' }} />
                    <stop offset="70%" style={{ stopColor: 'var(--aui-qr-foil-3)' }} />
                    <stop offset="100%" style={{ stopColor: 'var(--aui-qr-foil-4)' }} />
                  </linearGradient>
                </defs>
              ) : null}
              {bgColor ? (
                <rect x="0" y="0" width={totalModules} height={totalModules} fill={bgColor} />
              ) : null}
              {svgShapes?.kind === 'path' ? (
                <path d={svgShapes.d} fill={fillValue} />
              ) : svgShapes ? (
                <>
                  <path d={svgShapes.finderPath} fill={fillValue} />
                  {svgShapes.kind === 'dots'
                    ? svgShapes.dots.map((pt, i) => (
                        <circle key={i} cx={pt.x + 0.5} cy={pt.y + 0.5} r={0.42} fill={fillValue} />
                      ))
                    : svgShapes.dots.map((pt, i) => (
                        <rect
                          key={i}
                          x={pt.x + 0.05}
                          y={pt.y + 0.05}
                          width={0.9}
                          height={0.9}
                          rx={0.34}
                          fill={fillValue}
                        />
                      ))}
                </>
              ) : null}
            </svg>
          )}

          {logo != null ? (
            <div
              className="aui-qr-logo"
              style={{ width: resolvedLogoPx, height: resolvedLogoPx }}
              aria-hidden="true"
            >
              {logo}
            </div>
          ) : null}

          {status !== 'active' ? (
            <div className="aui-qr-overlay" role="status" aria-live="polite">
              {status === 'loading' ? (
                <>
                  <Spinner size="md" />
                  <span className="aui-qr-status-text">{statusText ?? '生成中…'}</span>
                </>
              ) : (
                <>
                  <span className="aui-qr-status-text">{statusText ?? '二维码已过期'}</span>
                  {onRefresh ? (
                    <Button size="sm" variant="solid" onClick={onRefresh}>
                      {refreshLabel}
                    </Button>
                  ) : null}
                </>
              )}
            </div>
          ) : null}
        </div>

        {caption != null ? <div className="aui-qr-caption">{caption}</div> : null}
      </div>
    );
  },
);
QRCode.displayName = 'QRCode';
