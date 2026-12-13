/*
 * HoverHighlight's geometry, pure: item boxes in, the pill's clip insets out. Boxes are
 * measured on enter and on resize (never per frame); a hover change only maps a box
 * through `pillInsets` and writes four custom properties.
 */

/** A layout box relative to the group, px. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Clip insets from the group's edges, px. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type Padding = number | { x: number; y: number };

const r2 = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * The pill round `item` (grown by `padding` on each side, negative shrinks it) as clip
 * insets inside a group of `size`, kept inside the group.
 */
export function pillInsets(
  item: Box,
  size: { w: number; h: number },
  padding: Padding = 0,
): Insets {
  const px = typeof padding === 'number' ? padding : padding.x;
  const py = typeof padding === 'number' ? padding : padding.y;
  const W = Math.max(0, size.w),
    H = Math.max(0, size.h);
  const left = clamp(item.x - px, 0, W);
  const top = clamp(item.y - py, 0, H);
  const right = clamp(W - (item.x + item.w + px), 0, W - left);
  const bottom = clamp(H - (item.y + item.h + py), 0, H - top);
  return { top: r2(top), right: r2(right), bottom: r2(bottom), left: r2(left) };
}

/** Index of the item that holds `target` (the item itself or inside it), or -1. */
export function itemIndexOf(target: Node | null, items: readonly Element[]): number {
  if (!target) return -1;
  for (let i = 0; i < items.length; i++) if (items[i]!.contains(target)) return i;
  return -1;
}

/**
 * Which item the pill should sit on: the hovered one, else the focused one, else (with
 * `returnToActive`) the active one; -1 hides it.
 */
export function pillTarget(s: {
  hover: number;
  focus: number;
  active: number;
  returnToActive: boolean;
}): number {
  if (s.hover >= 0) return s.hover;
  if (s.focus >= 0) return s.focus;
  return s.returnToActive ? s.active : -1;
}
