/*
 * Shared pieces of the background effects (batch 8).
 *
 * A background root wraps its content: it is a positioned, isolated box, and the effect
 * lives in an `aria-hidden`, `pointer-events: none` layer behind the content (or over it,
 * for grain), clipped to the root's radius. Looping parts are CSS animations on transform
 * and opacity held by `[data-paused]` (off screen, hidden tab); pointer reactions run on
 * the pointer effects' shared frame loop and write transforms straight onto the moving
 * layers, never custom properties on the root (which would restyle the whole content).
 */
import type * as React from 'react';
import type { HoverElement } from '../hover/shared';

export type BackgroundElement = HoverElement;

export interface BackgroundBaseProps extends React.HTMLAttributes<HTMLElement> {
  /** The root element. Default `div`. */
  as?: BackgroundElement;
}

/** Marks every batch 8 background root (the perf script finds them by it). */
export const FX_BG = 'aui-fx aui-fx-bg';

/** Rounds for style strings. */
export const r2 = (n: number) => Math.round(n * 100) / 100 + 0;

/** A translate3d() for a style string, rounded. */
export const t3 = (x: number, y: number) => `translate3d(${r2(x)}px, ${r2(y)}px, 0)`;

/** The highest opacity the scripts write (see pointer/shared OPAQUE). */
export const OPAQUE = 0.99;
