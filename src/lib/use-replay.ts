import * as React from 'react';

/**
 * Replays a one-shot CSS animation (a shake, a pop, a digit roll) without touching layout.
 * Each call flips the returned token between "a" and "b"; the CSS binds two identical
 * keyframes to the two tokens, so switching restarts the animation. No reflow, no timers.
 */
export function useReplay(): [token: 'a' | 'b' | undefined, replay: () => void] {
  const [n, setN] = React.useState(0);
  const replay = React.useCallback(() => setN((v) => v + 1), []);
  return [n === 0 ? undefined : n % 2 ? 'a' : 'b', replay];
}

/** Like useReplay, but keyed: replay(key) flips the token for one item of a list. */
export function useKeyedReplay(): [
  tokenFor: (key: string) => 'a' | 'b' | undefined,
  replay: (key: string) => void,
] {
  const [map, setMap] = React.useState<Record<string, number>>({});
  const replay = React.useCallback(
    (key: string) => setMap((m) => ({ ...m, [key]: (m[key] ?? 0) + 1 })),
    [],
  );
  const tokenFor = (key: string) => {
    const n = map[key] ?? 0;
    return n === 0 ? undefined : n % 2 ? 'a' : 'b';
  };
  return [tokenFor, replay];
}
