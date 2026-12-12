import * as React from 'react';

export interface MotionGate {
  /** True while a looping animation should run: wanted, on screen, tab visible, motion allowed. */
  running: boolean;
  /** The user asked for reduced motion; show the static final look. */
  reduced: boolean;
  /** The element is at least partly inside the viewport. */
  inView: boolean;
  /** The document (tab) is visible. */
  pageVisible: boolean;
}

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

function readReduced() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(REDUCED_QUERY).matches
  );
}

function readPageVisible() {
  return typeof document === 'undefined' || document.visibilityState !== 'hidden';
}

/**
 * Decides whether a looping effect may animate. It watches the element with an
 * IntersectionObserver, the tab with `visibilitychange` and the OS motion setting with
 * `matchMedia`, and turns `running` off when any of them says stop. With `enabled` false
 * nothing is observed and `running` stays false.
 */
export function useMotionGate(
  ref: React.RefObject<Element | null>,
  enabled = true,
  rootMargin = '0px',
): MotionGate {
  const [inView, setInView] = React.useState(true);
  const [pageVisible, setPageVisible] = React.useState(readPageVisible);
  const [reduced, setReduced] = React.useState(readReduced);

  React.useEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        if (last) setInView(last.isIntersecting);
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, enabled, rootMargin]);

  React.useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;
    const onChange = () => setPageVisible(readPageVisible());
    onChange();
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, [enabled]);

  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(REDUCED_QUERY);
    const onChange = () => setReduced(mql.matches);
    onChange();
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, []);

  return { running: enabled && inView && pageVisible && !reduced, reduced, inView, pageVisible };
}
