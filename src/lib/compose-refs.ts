import * as React from 'react';

type PossibleRef<T> = React.Ref<T> | undefined;

function setRef<T>(ref: PossibleRef<T>, value: T) {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as React.RefObject<T>).current = value;
}

/** One callback ref that sets both refs it is given. */
export function useComposedRefs<T>(a: PossibleRef<T>, b: PossibleRef<T>) {
  return React.useCallback(
    (node: T) => {
      setRef(a, node);
      setRef(b, node);
    },
    [a, b],
  );
}

/** True when the user asked for reduced motion (checked at call time, not subscribed). */
export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
