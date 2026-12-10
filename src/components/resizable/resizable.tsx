import * as React from 'react';
import { cn } from '../../lib/cn';
import { prefersReducedMotion } from '../../lib/compose-refs';

export type ResizableDirection = 'horizontal' | 'vertical';

export interface ResizablePanelGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `horizontal`: panels side by side (default). `vertical`: stacked. */
  direction?: ResizableDirection;
  /** Called with every panel's size (percent) whenever the layout changes. */
  onLayout?: (sizes: number[]) => void;
  /** Save the layout to localStorage under this key and restore it next time. */
  autoSaveId?: string;
  /** How far an arrow key moves a handle, in percent. Defaults to 5. */
  keyboardStep?: number;
  /** A collapsible panel snaps shut when dragged below this share of its `minSize`. Defaults to 0.6. */
  collapseThreshold?: number;
  /** Length of the spring when a panel snaps or the layout resets, in ms. Defaults to 400. */
  duration?: number;
}

export interface ResizablePanelProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Starting size in percent. Panels without one share what is left equally. */
  defaultSize?: number;
  /** Smallest size in percent. Defaults to 10. */
  minSize?: number;
  /** Largest size in percent. Defaults to 100. */
  maxSize?: number;
  /** Can be snapped shut (drag below the threshold, or Enter on the handle). */
  collapsible?: boolean;
  /** Size when collapsed, in percent. Defaults to 0. */
  collapsedSize?: number;
}

export interface ResizableHandleProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Show the small grip on the line. Defaults to true. */
  withHandle?: boolean;
}

interface PanelSpec {
  id: string;
  defaultSize?: number;
  min: number;
  max: number;
  collapsible: boolean;
  collapsedSize: number;
}

interface GroupContextValue {
  direction: ResizableDirection;
  sizes: number[];
  specs: PanelSpec[];
  groupId: string;
  startDrag: (handle: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onKey: (handle: number, e: React.KeyboardEvent<HTMLDivElement>) => void;
  reset: () => void;
}

const GroupContext = React.createContext<GroupContextValue | null>(null);
const IndexContext = React.createContext(-1);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number) => Math.round(v * 1000) / 1000;

function defaultSizes(specs: PanelSpec[]) {
  const fixed = specs.reduce((t, s) => t + (s.defaultSize ?? 0), 0);
  const free = specs.filter((s) => s.defaultSize === undefined).length;
  const share = free ? Math.max(0, 100 - fixed) / free : 0;
  return specs.map((s) => s.defaultSize ?? share);
}

function readSaved(key: string | undefined, count: number): number[] | null {
  if (!key || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`aui-resizable:${key}`);
    if (!raw) return null;
    const v = JSON.parse(raw) as unknown;
    if (Array.isArray(v) && v.length === count && v.every((n) => typeof n === 'number')) {
      return v as number[];
    }
  } catch {
    /* storage blocked or bad data: use the defaults */
  }
  return null;
}

function writeSaved(key: string | undefined, sizes: number[]) {
  if (!key || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`aui-resizable:${key}`, JSON.stringify(sizes.map(round)));
  } catch {
    /* storage blocked: the layout just is not remembered */
  }
}

/**
 * Sets the size of panel `i` (and so of panel `i + 1`, which takes the difference) to
 * `want`, within both panels' limits. A collapsible panel snaps shut below
 * `threshold × minSize`, and reopens at `minSize` once dragged back past it.
 */
function resizePair(
  sizes: number[],
  specs: PanelSpec[],
  i: number,
  want: number,
  threshold: number,
): number[] {
  const A = specs[i];
  const B = specs[i + 1];
  if (!A || !B) return sizes;
  const tot = sizes[i]! + sizes[i + 1]!;
  let a: number;
  if (A.collapsible && want < A.min * threshold) a = A.collapsedSize;
  else a = clamp(want, A.min, A.max);
  let b = tot - a;
  if (B.collapsible && b < B.min * threshold) {
    b = B.collapsedSize;
  } else if (b < B.min) {
    b = B.min;
  } else if (b > B.max) {
    b = B.max;
  }
  a = tot - b;
  if (a < 0) {
    a = 0;
    b = tot;
  }
  const next = sizes.slice();
  next[i] = a;
  next[i + 1] = b;
  return next;
}

const isCollapsed = (spec: PanelSpec | undefined, size: number | undefined) =>
  !!spec && spec.collapsible && size !== undefined && Math.abs(size - spec.collapsedSize) < 0.01;

/**
 * Panels whose sizes the user drags (written in-house, no dependency). Put `ResizablePanel`s
 * and `ResizableHandle`s directly inside, alternating; groups nest. Sizes are percentages.
 */
export const ResizablePanelGroup = React.forwardRef<HTMLDivElement, ResizablePanelGroupProps>(
  (
    {
      direction = 'horizontal',
      onLayout,
      autoSaveId,
      keyboardStep = 5,
      collapseThreshold = 0.6,
      duration = 400,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const groupId = React.useId();
    const box = React.useRef<HTMLDivElement | null>(null);
    const setRefs = React.useCallback(
      (n: HTMLDivElement | null) => {
        box.current = n;
        if (typeof ref === 'function') ref(n);
        else if (ref) ref.current = n;
      },
      [ref],
    );

    // Read the panels' props straight from the children (they must be direct children).
    const items = React.Children.toArray(children);
    const specs: PanelSpec[] = [];
    let handles = 0;
    const indexed = items.map((child) => {
      if (!React.isValidElement(child)) return child;
      if (child.type === ResizablePanel) {
        const p = child.props as ResizablePanelProps;
        const index = specs.length;
        specs.push({
          id: p.id ?? `${groupId}-p${index}`,
          defaultSize: p.defaultSize,
          min: p.minSize ?? 10,
          max: p.maxSize ?? 100,
          collapsible: !!p.collapsible,
          collapsedSize: p.collapsedSize ?? 0,
        });
        return (
          <IndexContext.Provider key={child.key ?? index} value={index}>
            {child}
          </IndexContext.Provider>
        );
      }
      if (child.type === ResizableHandle) {
        const index = Math.max(0, specs.length - 1);
        handles += 1;
        return (
          <IndexContext.Provider key={child.key ?? `h${handles}`} value={index}>
            {child}
          </IndexContext.Provider>
        );
      }
      return child;
    });

    const count = specs.length;
    const specsRef = React.useRef(specs);
    React.useLayoutEffect(() => {
      specsRef.current = specs;
    });
    const defaults = React.useRef<number[]>([]);
    defaults.current = defaultSizes(specs);

    const [state, setState] = React.useState(() => ({
      count,
      sizes: readSaved(autoSaveId, count) ?? defaultSizes(specs),
    }));
    // panels added or removed: start over from the defaults
    let sizes = state.sizes;
    if (state.count !== count) {
      sizes = defaultSizes(specs);
      setState({ count, sizes });
    }
    const sizesRef = React.useRef(sizes);
    React.useLayoutEffect(() => {
      sizesRef.current = sizes;
    });

    const [animating, setAnimating] = React.useState(false);
    const animT = React.useRef<number | undefined>(undefined);
    const saved = React.useRef<Record<number, number>>({});
    const onLayoutRef = React.useRef(onLayout);
    React.useLayoutEffect(() => {
      onLayoutRef.current = onLayout;
    });
    React.useEffect(() => () => window.clearTimeout(animT.current), []);

    const commit = React.useCallback(
      (next: number[], opts: { animate?: boolean; save?: boolean } = {}) => {
        const prev = sizesRef.current;
        const s = specsRef.current;
        // remember a panel's size before it collapses, so it can reopen there
        next.forEach((v, k) => {
          if (isCollapsed(s[k], v) && !isCollapsed(s[k], prev[k])) saved.current[k] = prev[k] ?? v;
        });
        const flipped = next.some((v, k) => isCollapsed(s[k], v) !== isCollapsed(s[k], prev[k]));
        if ((opts.animate || flipped) && !prefersReducedMotion()) {
          setAnimating(true);
          window.clearTimeout(animT.current);
          animT.current = window.setTimeout(() => setAnimating(false), duration + 30);
        }
        sizesRef.current = next;
        setState({ count: next.length, sizes: next });
        onLayoutRef.current?.(next.map(round));
        if (opts.save !== false) writeSaved(autoSaveId, next);
      },
      [autoSaveId, duration],
    );

    const startDrag = React.useCallback(
      (i: number, e: React.PointerEvent<HTMLDivElement>) => {
        const group = box.current;
        if (!group || e.button !== 0) return;
        e.preventDefault();
        const handle = e.currentTarget;
        handle.setPointerCapture?.(e.pointerId);
        handle.focus();
        handle.setAttribute('data-dragging', '');
        const horizontal = direction === 'horizontal';
        const r = group.getBoundingClientRect();
        const hs = Array.from(group.children).filter((c) =>
          c.classList.contains('aui-rz-handle'),
        ) as HTMLElement[];
        const gutter = hs.reduce((t, h) => t + (horizontal ? h.offsetWidth : h.offsetHeight), 0);
        const total = Math.max(1, (horizontal ? r.width : r.height) - gutter);
        const p0 = horizontal ? e.clientX : e.clientY;
        const base = sizesRef.current.slice();
        const move = (ev: PointerEvent) => {
          const d = (((horizontal ? ev.clientX : ev.clientY) - p0) / total) * 100;
          commit(resizePair(base, specsRef.current, i, base[i]! + d, collapseThreshold), {
            save: false,
          });
        };
        const up = () => {
          handle.removeEventListener('pointermove', move);
          handle.removeEventListener('pointerup', up);
          handle.removeEventListener('pointercancel', up);
          handle.removeAttribute('data-dragging');
          writeSaved(autoSaveId, sizesRef.current);
        };
        handle.addEventListener('pointermove', move);
        handle.addEventListener('pointerup', up);
        handle.addEventListener('pointercancel', up);
      },
      [direction, commit, collapseThreshold, autoSaveId],
    );

    const toggle = React.useCallback(
      (i: number) => {
        const s = specsRef.current;
        const cur = sizesRef.current;
        const k = s[i]?.collapsible ? i : s[i + 1]?.collapsible ? i + 1 : -1;
        const other = k === i ? i + 1 : i;
        const K = s[k];
        const O = s[other];
        if (k < 0 || !K || !O) return;
        const tot = cur[k]! + cur[other]!;
        let a: number;
        if (isCollapsed(K, cur[k])) {
          a = clamp(saved.current[k] ?? defaults.current[k] ?? K.min, K.min, K.max);
        } else {
          a = K.collapsedSize;
        }
        const b = tot - a;
        if (b < (isCollapsed(O, cur[other]) ? 0 : O.min)) return;
        const next = cur.slice();
        next[k] = a;
        next[other] = b;
        commit(next, { animate: true });
      },
      [commit],
    );

    const onKey = React.useCallback(
      (i: number, e: React.KeyboardEvent<HTMLDivElement>) => {
        const s = specsRef.current;
        const cur = sizesRef.current;
        const A = s[i];
        const B = s[i + 1];
        if (!A || !B) return;
        const horizontal = direction === 'horizontal';
        const back = horizontal ? 'ArrowLeft' : 'ArrowUp';
        const fwd = horizontal ? 'ArrowRight' : 'ArrowDown';
        let want: number | null = null;
        if (e.key === back || e.key === fwd) {
          const d = e.key === fwd ? keyboardStep : -keyboardStep;
          want = cur[i]! + d;
          const tot = cur[i]! + cur[i + 1]!;
          // stepping out of a collapsed panel reopens it at its minimum
          if (d > 0 && isCollapsed(A, cur[i])) want = Math.max(want, A.min);
          if (d < 0 && isCollapsed(B, cur[i + 1])) want = Math.min(want, tot - B.min);
        } else if (e.key === 'Home') {
          want = A.min;
        } else if (e.key === 'End') {
          want = Math.min(A.max, cur[i]! + cur[i + 1]! - B.min);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          toggle(i);
          return;
        }
        if (want === null) return;
        e.preventDefault();
        // from the keyboard, stepping below a collapsible panel's minimum collapses it
        const next = resizePair(cur, s, i, want, 1);
        commit(next, { animate: true });
      },
      [direction, keyboardStep, commit, toggle],
    );

    const reset = React.useCallback(() => {
      saved.current = {};
      commit(defaults.current.slice(), { animate: true });
    }, [commit]);

    // specs are re-read from the children each render; keep them stable by value
    const specsKey = JSON.stringify(specs);
    const stableSpecs = React.useMemo(() => JSON.parse(specsKey) as PanelSpec[], [specsKey]);
    const ctx = React.useMemo<GroupContextValue>(
      () => ({ direction, sizes, specs: stableSpecs, groupId, startDrag, onKey, reset }),
      [direction, sizes, stableSpecs, groupId, startDrag, onKey, reset],
    );

    return (
      <GroupContext.Provider value={ctx}>
        <div
          ref={setRefs}
          data-direction={direction}
          data-animating={animating ? '' : undefined}
          className={cn('aui-rz', className)}
          style={
            {
              '--aui-rz-gutter': `calc(var(--aui-rz-handle) * ${handles})`,
              '--aui-rz-duration': `${duration}ms`,
              ...style,
            } as React.CSSProperties
          }
          {...props}
        >
          {indexed}
        </div>
      </GroupContext.Provider>
    );
  },
);
ResizablePanelGroup.displayName = 'ResizablePanelGroup';

/** One panel of a `ResizablePanelGroup`. */
export const ResizablePanel = React.forwardRef<HTMLDivElement, ResizablePanelProps>(
  (
    {
      defaultSize: _d,
      minSize: _min,
      maxSize: _max,
      collapsible: _c,
      collapsedSize: _cs,
      className,
      style,
      id: _id,
      ...props
    },
    ref,
  ) => {
    const group = React.useContext(GroupContext);
    const index = React.useContext(IndexContext);
    const size = group?.sizes[index] ?? 0;
    const spec = group?.specs[index];
    return (
      <div
        ref={ref}
        id={spec?.id}
        data-panel=""
        data-collapsed={isCollapsed(spec, size) ? '' : undefined}
        className={cn('aui-rz-panel', className)}
        style={
          {
            flexBasis: `calc((100% - var(--aui-rz-gutter)) * ${round(size) / 100})`,
            ...style,
          } as React.CSSProperties
        }
        {...props}
      />
    );
  },
);
ResizablePanel.displayName = 'ResizablePanel';

/**
 * The line between two panels: drag it, double-click to reset the group, or focus it and use
 * the arrow keys (5%), Home / End (the limits) and Enter (collapse or reopen).
 */
export const ResizableHandle = React.forwardRef<HTMLDivElement, ResizableHandleProps>(
  ({ withHandle = true, className, onDoubleClick, onKeyDown, onPointerDown, ...props }, ref) => {
    const group = React.useContext(GroupContext);
    const i = React.useContext(IndexContext);
    if (!group) return null;
    const A = group.specs[i];
    const B = group.specs[i + 1];
    const a = group.sizes[i] ?? 0;
    const tot = a + (group.sizes[i + 1] ?? 0);
    return (
      <div
        ref={ref}
        role="separator"
        tabIndex={0}
        aria-orientation={group.direction === 'horizontal' ? 'vertical' : 'horizontal'}
        aria-controls={A?.id}
        aria-valuenow={Math.round(a)}
        aria-valuemin={A ? Math.round(A.collapsible ? A.collapsedSize : A.min) : 0}
        aria-valuemax={
          A && B
            ? Math.round(Math.min(A.max, tot - (B.collapsible ? B.collapsedSize : B.min)))
            : 100
        }
        data-direction={group.direction}
        data-grip={withHandle ? '' : undefined}
        className={cn('aui-rz-handle', className)}
        onPointerDown={(e) => {
          onPointerDown?.(e);
          if (!e.defaultPrevented) group.startDrag(i, e);
        }}
        onDoubleClick={(e) => {
          onDoubleClick?.(e);
          if (!e.defaultPrevented) group.reset();
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (!e.defaultPrevented) group.onKey(i, e);
        }}
        {...props}
      />
    );
  },
);
ResizableHandle.displayName = 'ResizableHandle';
