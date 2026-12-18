/**
 * Pure zoom, rotation, and pan clamping math for `Lightbox`.
 */

export function clampZoom(zoom: number, minZoom: number, maxZoom: number): number {
  const lo = Math.max(0.1, minZoom);
  const hi = Math.max(lo, maxZoom);
  return Math.round(Math.min(hi, Math.max(lo, zoom)) * 1000) / 1000;
}

export function stepZoom(
  current: number,
  direction: 1 | -1,
  step: number,
  minZoom: number,
  maxZoom: number,
): number {
  return clampZoom(current + direction * step, minZoom, maxZoom);
}

export function normalizeRotation(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function clampPanOffset(
  x: number,
  y: number,
  zoom: number,
  viewportWidth: number,
  viewportHeight: number,
): { x: number; y: number } {
  if (zoom <= 1) return { x: 0, y: 0 };
  const maxX = (viewportWidth * (zoom - 1)) / 2 + viewportWidth * 0.25;
  const maxY = (viewportHeight * (zoom - 1)) / 2 + viewportHeight * 0.25;
  return {
    x: Math.min(maxX, Math.max(-maxX, x)),
    y: Math.min(maxY, Math.max(-maxY, y)),
  };
}
