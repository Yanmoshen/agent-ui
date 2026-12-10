import * as React from 'react';
import { prefersReducedMotion } from '../../lib/compose-refs';
import { CloseIcon } from '../icon/icon';

/**
 * A chip: plain text plus ×, pale gold, no dot. Shared by MultiSelect and TagInput.
 * New chips pop in; `leaving` plays the exit before the owner removes it.
 */
export function Chip({
  children,
  onRemove,
  removeLabel,
  leaving,
  still,
  selected,
  shake,
  title,
}: {
  children: React.ReactNode;
  onRemove?: () => void;
  removeLabel: string;
  leaving?: boolean;
  /** Skip the entrance pop (chips present on first render). */
  still?: boolean;
  selected?: boolean;
  shake?: 'a' | 'b' | undefined;
  title?: string;
}) {
  return (
    <span
      className="aui-chip"
      title={title}
      data-static={still ? '' : undefined}
      data-leaving={leaving ? '' : undefined}
      data-selected={selected ? '' : undefined}
      data-aui-shake={shake}
    >
      <span className="aui-chip-text">{children}</span>
      {onRemove ? (
        <button
          type="button"
          tabIndex={-1}
          className="aui-chip-x"
          aria-label={removeLabel}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
        >
          <CloseIcon aria-hidden="true" />
        </button>
      ) : null}
    </span>
  );
}

/**
 * Removal with an exit: marks a key as leaving, then commits after the 180ms chip-out
 * animation (at once under reduced motion). Also remembers which keys were there on the
 * first render, so those chips do not pop in on mount.
 */
export function useChipExit(initial: readonly string[]) {
  const [first] = React.useState(() => new Set(initial));
  const [leaving, setLeaving] = React.useState<ReadonlySet<string>>(() => new Set());
  const timers = React.useRef(new Set<ReturnType<typeof setTimeout>>());
  React.useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const remove = React.useCallback(
    (key: string, commit: () => void) => {
      first.delete(key);
      if (prefersReducedMotion()) {
        commit();
        return;
      }
      setLeaving((s) => new Set(s).add(key));
      const t = setTimeout(() => {
        timers.current.delete(t);
        setLeaving((s) => {
          const n = new Set(s);
          n.delete(key);
          return n;
        });
        commit();
      }, 180);
      timers.current.add(t);
    },
    [first],
  );
  return {
    isLeaving: (key: string) => leaving.has(key),
    isStill: (key: string) => first.has(key),
    forget: (key: string) => first.delete(key),
    remove,
  };
}
