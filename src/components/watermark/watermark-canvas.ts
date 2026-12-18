/**
 * Offscreen canvas tile renderer for `Watermark`.
 * Generates a single repeating tile data URL once per prop/theme change (zero rAF, zero idle CPU).
 */

export interface WatermarkTileOptions {
  content?: string | readonly string[];
  image?: HTMLImageElement | null;
  width: number;
  height: number;
  rotate: number;
  gap: readonly [number, number];
  opacity: number;
  fontSize: number;
  fontWeight: number | string;
  fontFamily: string;
  color: string;
  lineHeight?: number;
}

export interface WatermarkTileResult {
  dataUrl: string;
  backgroundWidth: number;
  backgroundHeight: number;
}

/** Normalize string or multi-line array into non-empty lines. */
export function normalizeWatermarkLines(content?: string | readonly string[]): string[] {
  if (content == null) return [];
  if (typeof content === 'string') {
    return content
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return content
    .flatMap((line) => line.split('\n'))
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Render a brick-staggered 2×2 repeating watermark tile onto a single offscreen `<canvas>`.
 */
export function renderWatermarkTile(options: WatermarkTileOptions): WatermarkTileResult | null {
  if (typeof document === 'undefined') return null;

  const lines = normalizeWatermarkLines(options.content);
  if (!options.image && lines.length === 0) return null;

  const [gapX, gapY] = options.gap;
  const cellW = Math.max(40, options.width + Math.max(0, gapX));
  const cellH = Math.max(30, options.height + Math.max(0, gapY));
  // 2x2 brick layout so diagonal rows stagger naturally
  const tileW = cellW * 2;
  const tileH = cellH * 2;

  const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(tileW * dpr);
  canvas.height = Math.round(tileH * dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(dpr, dpr);
  ctx.globalAlpha = Math.min(1, Math.max(0, options.opacity));

  const drawSingleMark = (cx: number, cy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((options.rotate * Math.PI) / 180);

    if (options.image && options.image.naturalWidth > 0) {
      const ratio = options.image.naturalWidth / options.image.naturalHeight;
      let drawW = options.width;
      let drawH = options.height;
      if (drawW / drawH > ratio) {
        drawW = drawH * ratio;
      } else {
        drawH = drawW / ratio;
      }
      ctx.drawImage(options.image, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      ctx.font = `${options.fontWeight} ${options.fontSize}px ${options.fontFamily}`;
      ctx.fillStyle = options.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lh = options.lineHeight ?? Math.round(options.fontSize * 1.45);
      const startY = -((lines.length - 1) * lh) / 2;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i]!, 0, startY + i * lh);
      }
    }
    ctx.restore();
  };

  // Top-left and staggered bottom-right positions create seamless diagonal tiling
  drawSingleMark(cellW / 2, cellH / 2);
  drawSingleMark(cellW * 1.5, cellH * 1.5);

  let dataUrl: string;
  try {
    dataUrl = canvas.toDataURL('image/png');
  } catch {
    return null;
  }

  return {
    dataUrl,
    backgroundWidth: tileW,
    backgroundHeight: tileH,
  };
}

/** Detect whether an element currently sits inside a `.dark` or `[data-theme="dark"]` subtree. */
export function isElementInDarkTheme(el: Element | null): boolean {
  if (!el || typeof document === 'undefined') return false;
  const closestThemed = el.closest('.dark, .light, [data-theme="dark"], [data-theme="light"]');
  if (closestThemed) {
    if (
      closestThemed.classList.contains('dark') ||
      closestThemed.getAttribute('data-theme') === 'dark'
    ) {
      return true;
    }
    return false;
  }
  const root = document.documentElement;
  return root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark';
}
