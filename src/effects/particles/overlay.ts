/*
 * The page-wide particle overlay used by Celebrate, CursorTrail and HoverSplash: one fixed,
 * full-viewport canvas (pointer-events none, aria-hidden) on the shared loop, in viewport
 * coordinates. It is created on first use (or when a component that uses it warms up).
 * A few seconds after the last particle has gone its backing store shrinks to nothing and
 * the resize listener goes; the next burst sizes it again. The CSS size is fixed, so
 * neither costs layout during an effect.
 */
import { Layer, register, warmSprites } from './engine';

let overlay: Layer | undefined;
let sized = false;
let shrinkTimer = 0;

function fit() {
  overlay?.resize(window.innerWidth, window.innerHeight);
}

function create(): Layer {
  const cv = document.createElement('canvas');
  cv.className = 'aui-fx-overlay';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const L = new Layer(cv, { max: 1600 });
  // never sliced: copying a full-viewport back buffer every frame costs more than it saves
  L.budget = Infinity;
  L.resize(0, 0);
  L.onIdle = () => {
    window.clearTimeout(shrinkTimer);
    shrinkTimer = window.setTimeout(() => {
      if (!sized || L.ps.length || L.extras.length) return;
      L.resize(0, 0);
      window.removeEventListener('resize', fit);
      sized = false;
    }, 4000);
  };
  register(L);
  return L;
}

/** The overlay layer, attached to the page and sized to the viewport (browser only). */
export function getOverlay(): Layer {
  overlay ??= create();
  if (overlay.cv && !overlay.cv.isConnected) document.body.appendChild(overlay.cv);
  window.clearTimeout(shrinkTimer);
  if (!sized) {
    fit();
    window.addEventListener('resize', fit);
    sized = true;
  }
  return overlay;
}

/**
 * Prepare the overlay and the page-theme sprites in idle time, so a component's first
 * burst neither builds sprites nor inserts the canvas. Call from an effect.
 */
export function warmOverlay(dark: boolean) {
  if (typeof window === 'undefined') return () => {};
  warmSprites(dark ? 'dark' : 'light');
  const ric = (window as Window & { requestIdleCallback?: Window['requestIdleCallback'] })
    .requestIdleCallback;
  const cic = (window as Window & { cancelIdleCallback?: Window['cancelIdleCallback'] })
    .cancelIdleCallback;
  const run = () => {
    // create and size it once now: the first sizing of a full-viewport canvas (its
    // compositing layer) costs a long-ish task that would otherwise land on the first
    // burst; unused, it shrinks again after the idle delay like after any burst
    const L = (overlay ??= create());
    if (!sized) {
      getOverlay();
      L.draw();
      L.onIdle?.();
    }
  };
  if (ric) {
    const id = ric.call(window, run, { timeout: 2000 });
    return () => cic?.call(window, id);
  }
  const id = window.setTimeout(run, 200);
  return () => window.clearTimeout(id);
}
