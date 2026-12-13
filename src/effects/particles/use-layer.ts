/*
 * A component's own particle layer: a canvas inside its root, sized to the root, on the
 * shared loop. Visibility (on screen) comes from the component's useMotionGate; reduced
 * motion freezes the layer (`still`) so the component can draw its final look once.
 */
import * as React from 'react';
import { isDarkAt, Layer, register, unregister, wake, type LayerOptions } from './engine';
import { warmOverlay } from './overlay';

export interface MountedLayer {
  L: Layer;
  /** Apply the motion gate: on screen, reduced motion. */
  gate(inView: boolean, reduced: boolean): void;
  dispose(): void;
}

/** Creates a layer on `canvas`, sized to `root` and kept sized with a ResizeObserver. */
export function mountLayer(
  root: HTMLElement,
  canvas: HTMLCanvasElement | null,
  options: LayerOptions,
  onResize?: (L: Layer, w: number, h: number) => void,
): MountedLayer {
  const L = new Layer(canvas, options);
  L.resize(root.clientWidth, root.clientHeight);
  register(L);
  let ro: ResizeObserver | undefined;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => {
      const w = root.clientWidth,
        h = root.clientHeight;
      if (w === L.w && h === L.h) return;
      L.resize(w, h);
      onResize?.(L, w, h);
      if (L.still) L.draw();
      else {
        L.dirty = true;
        wake();
      }
    });
    ro.observe(root);
  }
  return {
    L,
    gate(inView, reduced) {
      L.visible = inView;
      L.still = reduced;
      wake();
    },
    dispose() {
      ro?.disconnect();
      unregister(L);
    },
  };
}

/** The latest value of `v`, readable from effects and callbacks without re-running them. */
export function useLatest<T>(v: T) {
  const ref = React.useRef(v);
  React.useLayoutEffect(() => {
    ref.current = v;
  });
  return ref;
}

/**
 * Warms the page overlay and the sprites for the theme around `ref` (both themes without
 * one) in idle time after mount.
 */
export function useWarmOverlay(ref?: React.RefObject<Element | null>) {
  React.useEffect(() => {
    const el = ref?.current;
    if (!el) {
      const a = warmOverlay(false),
        b = warmOverlay(true);
      return () => {
        a();
        b();
      };
    }
    return warmOverlay(isDarkAt(el));
  }, [ref]);
}
